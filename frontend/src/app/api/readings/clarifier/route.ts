import { clarifierFanSize, maxClarifiers } from "@/lib/readings";
import type { PickedClarifiers, ReadingClarifier } from "@/lib/readings";
import { apiError, forwardReading, isReadingId, publicDrawnCard, readReadingRequest } from "../reading-api";

const invalidMessage = "Lựa chọn lá làm rõ chưa hợp lệ.";

export async function POST(request: Request) {
  const payload = await readReadingRequest(request, ["readingId", "slots"], invalidMessage);
  if (payload instanceof Response) return payload;

  if (!isReadingId(payload.readingId)) {
    return apiError(400, "INVALID_REQUEST", invalidMessage);
  }

  const readingId = payload.readingId.toLowerCase();
  const slots = payload.slots;
  if (slots !== undefined) {
    if (!Array.isArray(slots) || !slots.length || !slots.every((slot) =>
      Number.isInteger(slot) && slot >= 1 && slot <= clarifierFanSize) || new Set(slots).size !== slots.length) {
      return apiError(400, "INVALID_REQUEST", invalidMessage);
    }
    if (slots.length > maxClarifiers) return apiError(409, "CLARIFIER_LIMIT", "Mỗi lượt được bốc thêm tối đa 3 lá.");
    return forwardReading(request, "/api/readings/clarifier", { readingId, slots }, (value) => {
      const result = value as PickedClarifiers;
      if (result.readingId !== readingId || !Array.isArray(result.cards) || result.cards.length !== slots.length) {
        throw new Error("Invalid clarifier selection");
      }
      const cards = result.cards.map(publicDrawnCard);
      if (cards.some((card) => card.position !== "Lá làm rõ") || new Set(cards.map((card) => card.id)).size !== cards.length) {
        throw new Error("Invalid clarifier cards");
      }
      return { readingId, cards } satisfies PickedClarifiers;
    });
  }
  return forwardReading(request, "/api/readings/clarifier", { readingId }, (value) => {
    const { readingId: returnedId, card } = value as ReadingClarifier;
    if (returnedId !== readingId || card.position !== "Lá làm rõ") {
      throw new Error("Invalid reading clarifier");
    }
    return { readingId, card: publicDrawnCard(card) } satisfies ReadingClarifier;
  });
}
