import { topicLabels } from "@/lib/readings";
import type { Reading, ReadingTopic } from "@/lib/readings";

const maxBodyBytes = 1024;
const timeoutMs = 5_000;
const readingsPerMinute = 60;
const noStore = { "Cache-Control": "no-store" };

let readingsInWindow = 0;
let windowEndsAt = 0;

function apiError(status: number, code: string, message: string, headers: Record<string, string> = {}) {
  return Response.json({ code, message }, { status, headers: { ...headers, ...noStore } });
}

function invalidRequest() {
  return apiError(400, "INVALID_REQUEST", "Lượt trải chỉ nhận mã chủ đề.");
}

function bodyTooLarge() {
  return apiError(413, "BODY_TOO_LARGE", "Dữ liệu lượt trải vượt quá giới hạn.");
}

async function readJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > maxBodyBytes) return bodyTooLarge();

  const reader = request.body?.getReader();
  if (!reader) return invalidRequest();

  const bytes = new Uint8Array(maxBodyBytes);
  let length = 0;
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    void reader.cancel().catch(() => {});
  }, timeoutMs);

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (timedOut) return apiError(408, "REQUEST_TIMEOUT", "Dữ liệu lượt trải đến quá chậm.");
      if (done) break;
      if (length + value.byteLength > bytes.length) {
        void reader.cancel().catch(() => {});
        return bodyTooLarge();
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length)));
  } catch {
    return invalidRequest();
  } finally {
    clearTimeout(timeout);
    reader.releaseLock();
  }
}

function reserveReading() {
  const now = Date.now();
  if (now >= windowEndsAt) {
    readingsInWindow = 0;
    windowEndsAt = now + 60_000;
  }
  if (readingsInWindow >= readingsPerMinute) return Math.ceil((windowEndsAt - now) / 1000);
  readingsInWindow++;
  return 0;
}

function backendReadingUrl() {
  const origin = new URL(process.env.TAROT_API_ORIGIN || "http://localhost:8080");
  if (!["http:", "https:"].includes(origin.protocol) || origin.username || origin.password ||
      origin.pathname !== "/" || origin.search || origin.hash) {
    throw new Error("Invalid reading service origin");
  }
  return new URL("/api/readings", origin);
}

function publicReading(payload: Reading, topic: ReadingTopic): Reading {
  const { readingId, cards, summary } = payload;
  if (typeof readingId !== "string" || payload.topic !== topic ||
      !Array.isArray(cards) || cards.length !== 3 || typeof summary !== "string") {
    throw new Error("Invalid reading response");
  }

  // Expose the fields this screen uses even if the upstream DTO gains more data.
  const publicCards = cards.map(({ id, nameVi, position, orientation, imagePath, interpretation }) => {
    if ([id, nameVi, position, imagePath, interpretation].some((value) => typeof value !== "string") ||
        (orientation !== "UPRIGHT" && orientation !== "REVERSED") ||
        !/^\/cards\/[\w-]+\.(?:webp|avif|png|jpe?g)$/i.test(imagePath)) {
      throw new Error("Invalid reading card");
    }
    return { id, nameVi, position, orientation, imagePath, interpretation };
  }) as Reading["cards"];

  if (new Set(publicCards.map((card) => card.id)).size !== 3) throw new Error("Duplicate reading cards");
  return { readingId, topic, cards: publicCards, summary };
}

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return apiError(403, "CROSS_ORIGIN_REQUEST", "Hãy mở Lá & Trăng để trải bài.");
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return apiError(415, "INVALID_CONTENT_TYPE", "Lượt trải chỉ nhận dữ liệu JSON.");
  }

  const payload = await readJson(request);
  if (payload instanceof Response) return payload;
  if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
      Object.keys(payload).some((key) => key !== "topic")) {
    return invalidRequest();
  }

  const { topic } = payload as { topic?: unknown };
  if (typeof topic !== "string" || !Object.hasOwn(topicLabels, topic)) {
    return apiError(400, "INVALID_TOPIC", "Hãy chọn Tổng quan, Tình cảm hoặc Công việc.");
  }

  const retryAfter = reserveReading();
  if (retryAfter) {
    return apiError(429, "READING_LIMIT", "Bạn hãy thử lại sau ít giây.", { "Retry-After": String(retryAfter) });
  }

  try {
    const response = await fetch(backendReadingUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(timeoutMs)]),
    });
    if (!response.ok) throw new Error("Reading request failed");
    const reading = publicReading(await response.json(), topic as ReadingTopic);
    return Response.json(reading, { headers: noStore });
  } catch {
    return apiError(502, "READING_UNAVAILABLE", "Mình chưa kết nối được với bàn bài.");
  }
}
