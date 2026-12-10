export const readingCardBack = "/art/noel-tarot-moon.webp";

export const topicLabels = {
  GENERAL: "Tổng quan",
  LOVE: "Tình cảm",
  WORK: "Công việc",
};

export type ReadingTopic = keyof typeof topicLabels;

export const readingSpreads = {
  ONE: {
    name: "Một lá",
    count: 1,
    description: "Một lời nhắc cho điều bạn đang nghĩ tới.",
    tableTitle: "Lá bài dành cho bạn",
    actionIndex: 0,
  },
  THREE: {
    name: "Ba lá",
    count: 3,
    description: "Nhìn một chuyện qua ba vị trí theo chủ đề bạn chọn.",
    tableTitle: "Ba lá dành cho bạn",
    actionIndex: 1,
  },
  WEEKLY: {
    name: "Nhịp tuần",
    count: 4,
    description: "Nhìn trước cơ hội, thử thách và việc nên ưu tiên trong tuần.",
    tableTitle: "Bàn bài của tuần",
    actionIndex: 3,
  },
} as const;

export type ReadingSpread = keyof typeof readingSpreads;

export const defaultReadingSpread: ReadingSpread = "THREE";
export const readingSpreadChoices = Object.keys(readingSpreads) as ReadingSpread[];

export function isReadingSpread(value: unknown): value is ReadingSpread {
  return typeof value === "string" && Object.hasOwn(readingSpreads, value);
}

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
  spread: ReadingSpread;
  cards: [DrawnCard, ...DrawnCard[]];
  summary: string;
  guidance?: string;
  guidanceParts?: GuidanceParts;
};

export type ReadingClarifier = {
  readingId: string;
  card: DrawnCard;
};

export async function drawReading(topic: ReadingTopic, spread: ReadingSpread, signal: AbortSignal): Promise<Reading> {
  const response = await fetch("/api/readings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(spread === defaultReadingSpread ? { topic } : { topic, spread }),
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
