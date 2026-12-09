export const topicLabels = {
  GENERAL: "Tổng quan",
  LOVE: "Tình cảm",
  WORK: "Công việc",
};

export type ReadingTopic = keyof typeof topicLabels;
export type CardOrientation = "UPRIGHT" | "REVERSED";

export type DrawnCard = {
  id: string;
  nameVi: string;
  position: string;
  orientation: CardOrientation;
  imagePath: string;
  interpretation: string;
  followUp?: {
    focus: string;
    movingOn: string;
  };
};

export type GuidanceParts = {
  firstFocus: string;
  action: string;
  lastFocus: string;
};

export type Reading = {
  readingId: string;
  topic: ReadingTopic;
  cards: [DrawnCard, DrawnCard, DrawnCard];
  summary: string;
  guidance?: string;
  guidanceParts?: GuidanceParts;
};

export type ReadingClarifier = {
  readingId: string;
  card: DrawnCard;
};

export async function drawReading(topic: ReadingTopic, signal: AbortSignal): Promise<Reading> {
  const response = await fetch("/api/readings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic }),
    cache: "no-store",
    signal,
  });
  if (!response.ok) {
    throw new Error("Lượt trải chưa sẵn sàng");
  }
  return response.json() as Promise<Reading>;
}

export async function drawClarifier(readingId: string, signal: AbortSignal): Promise<DrawnCard | null> {
  const response = await fetch("/api/readings/clarifier", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ readingId }),
    cache: "no-store",
    signal,
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Lá làm rõ chưa sẵn sàng");
  const clarifier: ReadingClarifier = await response.json();
  return clarifier.card;
}
