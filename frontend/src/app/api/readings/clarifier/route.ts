import type { ReadingClarifier } from "@/lib/readings";
import { apiError, forwardReading, isReadingId, publicDrawnCard, readReadingRequest } from "../reading-api";

const invalidMessage = "Lá làm rõ chỉ cần mã lượt trải.";

export async function POST(request: Request) {
  const payload = await readReadingRequest(request, ["readingId"], invalidMessage);
  if (payload instanceof Response) return payload;

  if (!isReadingId(payload.readingId)) {
    return apiError(400, "INVALID_REQUEST", invalidMessage);
  }

  const readingId = payload.readingId.toLowerCase();
  return forwardReading(request, "/api/readings/clarifier", { readingId }, (value) => {
    const { readingId: returnedId, card } = value as ReadingClarifier;
    if (returnedId !== readingId || card.position !== "Lá làm rõ") {
      throw new Error("Invalid reading clarifier");
    }
    return { readingId, card: publicDrawnCard(card) } satisfies ReadingClarifier;
  });
}
