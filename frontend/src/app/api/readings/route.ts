import { defaultReadingSpread, isReadingSpread, topicLabels } from "@/lib/readings";
import type { GuidanceParts, Reading, ReadingSpread, ReadingTopic } from "@/lib/readings";
import { apiError, forwardReading, isReadingId, publicSpreadCards, readReadingRequest } from "./reading-api";

function publicGuidanceParts(parts: GuidanceParts | undefined): GuidanceParts | undefined {
  if (parts === undefined) return undefined;
  if (!parts || typeof parts !== "object" || Array.isArray(parts)) {
    throw new Error("Invalid reading guidance parts");
  }

  const { firstFocus, action, lastFocus } = parts;
  if ([firstFocus, action, lastFocus].some((part) => typeof part !== "string" || !part.trim())) {
    throw new Error("Invalid reading guidance parts");
  }
  return { firstFocus, action, lastFocus };
}

function publicReading(payload: Reading, topic: ReadingTopic, spread: ReadingSpread): Reading {
  const { readingId, cards, summary, guidance, guidanceParts } = payload;
  if (!isReadingId(readingId) || payload.topic !== topic || payload.spread !== spread || typeof summary !== "string") {
    throw new Error("Invalid reading response");
  }
  if (guidance !== undefined && (typeof guidance !== "string" || !guidance.trim())) {
    throw new Error("Invalid reading guidance");
  }

  return { readingId, topic, spread, cards: publicSpreadCards(cards, spread), summary, guidance,
    guidanceParts: publicGuidanceParts(guidanceParts ?? undefined) };
}

export async function POST(request: Request) {
  const payload = await readReadingRequest(request, ["topic", "spread"], "Lượt trải chỉ nhận mã chủ đề và kiểu trải.");
  if (payload instanceof Response) return payload;

  const { topic } = payload;
  if (typeof topic !== "string" || !Object.hasOwn(topicLabels, topic)) {
    return apiError(400, "INVALID_TOPIC", "Hãy chọn Tổng quan, Tình cảm hoặc Công việc.");
  }

  const spread = payload.spread === undefined ? defaultReadingSpread : payload.spread;
  if (!isReadingSpread(spread)) {
    return apiError(400, "INVALID_SPREAD", "Hãy chọn Một lá, Ba lá hoặc Nhịp tuần.");
  }

  return forwardReading(request, "/api/readings", { topic, spread },
    (value) => publicReading(value as Reading, topic as ReadingTopic, spread));
}
