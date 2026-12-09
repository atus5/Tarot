import { topicLabels } from "@/lib/readings";
import type { GuidanceParts, Reading, ReadingTopic } from "@/lib/readings";
import { apiError, forwardReading, publicDrawnCard, readReadingRequest } from "./reading-api";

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

function publicReading(payload: Reading, topic: ReadingTopic): Reading {
  const { readingId, cards, summary, guidance, guidanceParts } = payload;
  if (typeof readingId !== "string" || payload.topic !== topic ||
      !Array.isArray(cards) || cards.length !== 3 || typeof summary !== "string") {
    throw new Error("Invalid reading response");
  }
  if (guidance !== undefined && (typeof guidance !== "string" || !guidance.trim())) {
    throw new Error("Invalid reading guidance");
  }

  const publicCards = cards.map(publicDrawnCard) as Reading["cards"];

  if (new Set(publicCards.map((card) => card.id)).size !== 3) throw new Error("Duplicate reading cards");
  return { readingId, topic, cards: publicCards, summary, guidance, guidanceParts: publicGuidanceParts(guidanceParts) };
}

export async function POST(request: Request) {
  const payload = await readReadingRequest(request, ["topic"], "Lượt trải chỉ nhận mã chủ đề.");
  if (payload instanceof Response) return payload;

  const { topic } = payload;
  if (typeof topic !== "string" || !Object.hasOwn(topicLabels, topic)) {
    return apiError(400, "INVALID_TOPIC", "Hãy chọn Tổng quan, Tình cảm hoặc Công việc.");
  }

  return forwardReading(request, "/api/readings", { topic }, (value) => publicReading(value as Reading, topic as ReadingTopic));
}
