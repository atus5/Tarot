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
