import { readingSpreads } from "@/lib/readings";
import type { DrawnCard, Reading, ReadingSpread } from "@/lib/readings";

type ReadingPath = "/api/readings" | "/api/readings/clarifier" | "/api/readings/context";

const timeoutMs = 5_000;
const requestsPerMinute = 60;
const noStore = { "Cache-Control": "no-store" };
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

let requestsInWindow = 0;
let windowEndsAt = 0;

export function apiError(status: number, code: string, message: string, headers: Record<string, string> = {}) {
  return Response.json({ code, message }, { status, headers: { ...headers, ...noStore } });
}

function bodyTooLarge() {
  return apiError(413, "BODY_TOO_LARGE", "Dữ liệu lượt trải vượt quá giới hạn.");
}

async function readJson(request: Request, invalidRequest: () => Response, maxBodyBytes: number): Promise<unknown> {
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

export function isReadingId(value: unknown): value is string {
  return typeof value === "string" && uuid.test(value);
}

export async function readReadingRequest(
  request: Request,
  fields: readonly string[],
  invalidMessage: string,
  maxBodyBytes = 1024,
) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return apiError(403, "CROSS_ORIGIN_REQUEST", "Hãy mở Lá & Trăng để trải bài.");
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return apiError(415, "INVALID_CONTENT_TYPE", "Lượt trải chỉ nhận dữ liệu JSON.");
  }

  const invalidRequest = () => apiError(400, "INVALID_REQUEST", invalidMessage);
  const payload = await readJson(request, invalidRequest, maxBodyBytes);
  if (payload instanceof Response) return payload;
  if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
      Object.keys(payload).some((key) => !fields.includes(key))) {
    return invalidRequest();
  }
  return payload as Record<string, unknown>;
}

function reserveRequest() {
  const now = Date.now();
  if (now >= windowEndsAt) {
    requestsInWindow = 0;
    windowEndsAt = now + 60_000;
  }
  if (requestsInWindow >= requestsPerMinute) return Math.ceil((windowEndsAt - now) / 1000);
  requestsInWindow++;
  return 0;
}

function backendReadingUrl(path: ReadingPath) {
  const origin = new URL(process.env.TAROT_API_ORIGIN || "http://localhost:8080");
  if (!["http:", "https:"].includes(origin.protocol) || origin.username || origin.password ||
      origin.pathname !== "/" || origin.search || origin.hash) {
    throw new Error("Invalid reading service origin");
  }
  return new URL(path, origin);
}

export function fetchReading(request: Request, path: ReadingPath, data: Record<string, string | number[]>) {
  return fetch(backendReadingUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(timeoutMs)]),
  });
}

export async function forwardReading(
  request: Request,
  path: ReadingPath,
  data: Record<string, string | number[]>,
  toPublicResponse: (payload: unknown) => unknown,
) {
  const retryAfter = reserveRequest();
  if (retryAfter) {
    return apiError(429, "READING_LIMIT", "Bạn hãy thử lại sau ít giây.", { "Retry-After": String(retryAfter) });
  }

  try {
    const response = await fetchReading(request, path, data);
    if (path === "/api/readings/clarifier" && response.status === 404) {
      return apiError(404, "READING_EXPIRED", "Lượt này đã hết hiệu lực để rút thêm lá.");
    }
    if (path === "/api/readings/clarifier" && response.status === 409) {
      const { code } = await response.json();
      return code === "CLARIFIER_LIMIT"
        ? apiError(409, "CLARIFIER_LIMIT", "Số lá bạn chọn vượt quá giới hạn của lượt trải.")
        : apiError(409, "CLARIFIER_SELECTION", "Các lá đã bốc trong lượt này đã được ghi nhận.");
    }
    if (!response.ok) throw new Error("Reading request failed");
    return Response.json(toPublicResponse(await response.json()), { headers: noStore });
  } catch {
    return apiError(502, "READING_UNAVAILABLE", "Mình chưa kết nối được với bàn bài.");
  }
}

function publicCardFollowUp(followUp: DrawnCard["followUp"]): DrawnCard["followUp"] {
  if (followUp === undefined) return undefined;
  if (!followUp || typeof followUp !== "object" || Array.isArray(followUp)) {
    throw new Error("Invalid card follow-up");
  }
  const { focus, movingOn } = followUp;
  if ([focus, movingOn].some((phrase) => typeof phrase !== "string" || !phrase.trim())) {
    throw new Error("Invalid card follow-up");
  }
  return { focus, movingOn };
}

export function publicDrawnCard(card: DrawnCard): DrawnCard {
  const { id, nameVi, position, orientation, imagePath, interpretation, followUp } = card;
  if ([id, nameVi, position, imagePath, interpretation].some((value) => typeof value !== "string" || !value.trim()) ||
      (orientation !== "UPRIGHT" && orientation !== "REVERSED") ||
      !/^\/cards\/[\w-]+\.(?:webp|avif|png|jpe?g)$/i.test(imagePath)) {
    throw new Error("Invalid reading card");
  }
  return { id, nameVi, position, orientation, imagePath, interpretation, followUp: publicCardFollowUp(followUp) };
}

export function publicSpreadCards(cards: unknown, spread: ReadingSpread): Reading["cards"] {
  const { count } = readingSpreads[spread];
  if (!Array.isArray(cards) || cards.length !== count) throw new Error("Invalid reading card count");
  const [first, ...rest] = cards.map(publicDrawnCard);
  if (new Set([first.id, ...rest.map((card) => card.id)]).size !== count) throw new Error("Duplicate reading cards");
  return [first, ...rest];
}
