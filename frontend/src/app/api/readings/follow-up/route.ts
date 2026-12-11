import { stepForConcern } from "@/features/reading/question-guidance";
import type { QuestionConcern } from "@/features/reading/question-guidance";
import { followUpHistoryAnswerLimit, followUpHistoryLimit, followUpQuestionLimit } from "@/lib/follow-up";
import type { FollowUpTurn } from "@/lib/follow-up";
import { isReadingSpread, maxClarifiers, topicLabels } from "@/lib/readings";
import type { DrawnCard, ReadingTopic } from "@/lib/readings";
import { apiError, fetchReading, isReadingId, publicDrawnCard, publicSpreadCards, readReadingRequest } from "../reading-api";
import { geminiConfiguration, generateFollowUp } from "./gemini";

export const runtime = "nodejs";

const fields = ["readingId", "question", "history", "initialConcern", "focusedCardId", "clarifierShown", "clarifierCount", "consent"];
const invalidMessage = "Nội dung hỏi tiếp chưa hợp lệ.";
const unavailableMessage = "Tạm thời chưa lấy được gợi ý trả lời.";
const callsByReading = new Map<string, number>();
let rateWindowEndsAt = 0;
let callsInWindow = 0;
let activeCalls = 0;

function readText(value: unknown, limit: number) {
  if (typeof value !== "string" || value.length > limit) return null;
  return value.trim() || null;
}

function readHistory(value: unknown): FollowUpTurn[] | null {
  if (!Array.isArray(value) || value.length > followUpHistoryLimit) return null;

  const history = [];
  for (const turn of value) {
    if (!turn || typeof turn !== "object" || Array.isArray(turn) ||
        Object.keys(turn).some((key) => key !== "question" && key !== "answer")) return null;
    const question = readText(turn.question, followUpQuestionLimit);
    const answer = readText(turn.answer, followUpHistoryAnswerLimit);
    if (!question || !answer) return null;
    history.push({ question, answer });
  }
  return history;
}

function redact(text: string, key: string) {
  return text.replaceAll(key, "[đã ẩn]")
    .replace(/https?:\/\/[^\s<>]+|\bwww\.[^\s<>]+/gi, "[liên kết]")
    .replace(/\b[A-Z0-9_.%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[email]")
    .replace(/(?<![\p{L}\p{N}])(?:\+?84|0)(?:[\s().-]*\d){8,10}(?![\p{L}\p{N}])/gu, "[số điện thoại]")
    .replace(/(?<![\p{L}\p{N}])\d{9,18}(?![\p{L}\p{N}])/gu, "[số định danh]");
}

function allowCall(readingId: string) {
  const now = Date.now();
  if (now >= rateWindowEndsAt) {
    rateWindowEndsAt = now + 60_000;
    callsInWindow = 0;
    callsByReading.clear();
  }
  const readingCalls = callsByReading.get(readingId) ?? 0;
  if (activeCalls >= 3) return 5;
  if (callsInWindow >= 15 || readingCalls >= 5) return Math.ceil((rateWindowEndsAt - now) / 1000);
  callsInWindow++;
  callsByReading.set(readingId, readingCalls + 1);
  return 0;
}

export async function POST(request: Request) {
  const payload = await readReadingRequest(request, fields, invalidMessage, 32 * 1024);
  if (payload instanceof Response) return payload;
  if (payload.consent !== true) {
    return apiError(400, "CONSENT_REQUIRED", "Hãy gửi câu hỏi từ mục Hỏi tiếp về lượt trải.");
  }

  const question = readText(payload.question, followUpQuestionLimit);
  const history = readHistory(payload.history);
  const visibleCount = payload.clarifierCount === undefined ? (payload.clarifierShown ? 1 : 0) : payload.clarifierCount;
  const initialHint = typeof payload.initialConcern === "string"
    ? stepForConcern(payload.initialConcern as QuestionConcern) : undefined;
  if (!isReadingId(payload.readingId) || !question || !history || typeof payload.clarifierShown !== "boolean" ||
      typeof visibleCount !== "number" || !Number.isInteger(visibleCount) || visibleCount < 0 ||
      visibleCount > maxClarifiers || (visibleCount > 0) !== payload.clarifierShown ||
      (payload.initialConcern !== undefined && !initialHint) ||
      (payload.focusedCardId !== undefined &&
        (typeof payload.focusedCardId !== "string" || !/^[a-z0-9-]{1,48}$/.test(payload.focusedCardId)))) {
    return apiError(400, "INVALID_REQUEST", invalidMessage);
  }

  const config = geminiConfiguration();
  if (!config) return apiError(503, "FOLLOW_UP_UNAVAILABLE", unavailableMessage);

  const readingId = payload.readingId.toLowerCase();
  try {
    const response = await fetchReading(request, "/api/readings/context", { readingId });
    if (response.status === 404) {
      return apiError(404, "READING_EXPIRED", "Lượt trải này đã hết hiệu lực hỏi tiếp.");
    }
    if (!response.ok) throw new Error("Reading context unavailable");

    const { topic, spread, cards, clarifier, clarifiers } = await response.json() as {
      topic: ReadingTopic;
      spread: unknown;
      cards: unknown;
      clarifier: DrawnCard | null;
      clarifiers?: DrawnCard[];
    };
    if (typeof topic !== "string" || !Object.hasOwn(topicLabels, topic) || !isReadingSpread(spread)) {
      throw new Error("Invalid reading context");
    }
    const spreadCards = publicSpreadCards(cards, spread);
    const opened = clarifiers ?? (clarifier ? [clarifier] : []);
    if (!Array.isArray(opened) || opened.length > Math.min(maxClarifiers, spreadCards.length) || opened.length < visibleCount) {
      throw new Error("Invalid clarifiers");
    }

    const retryAfter = allowCall(readingId);
    if (retryAfter) {
      return apiError(429, "FOLLOW_UP_LIMIT", "Bạn có thể hỏi tiếp sau ít giây.", { "Retry-After": String(retryAfter) });
    }
    activeCalls++;
    try {
      const answer = await generateFollowUp({
        topic,
        spread,
        cards: spreadCards,
        clarifiers: opened.slice(0, visibleCount).map(publicDrawnCard),
        initialHint,
        focusedCardId: payload.focusedCardId,
        question: redact(question, config.key),
        history: history.map((turn) => ({
          question: redact(turn.question, config.key),
          answer: redact(turn.answer, config.key),
        })),
      }, config, request.signal);
      return Response.json(answer, { headers: { "Cache-Control": "no-store" } });
    } finally {
      activeCalls--;
    }
  } catch {
    return apiError(503, "FOLLOW_UP_UNAVAILABLE", unavailableMessage);
  }
}
