export const readingPaths = {
  entry: "/trai-bai",
  cards: "/lat-bai",
  summary: "/tong-ket",
  followUp: "/hoi-tiep",
  answer: "/cau-tra-loi",
} as const;

export type ReadingCheckpoint = keyof typeof readingPaths;

const checkpoints = Object.keys(readingPaths) as ReadingCheckpoint[];

export function readingCheckpoint(path: string) {
  return checkpoints.find((checkpoint) => readingPaths[checkpoint] === path);
}
