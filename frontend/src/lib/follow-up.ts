export const followUpQuestionLimit = 1200;
export const followUpHistoryLimit = 3;
export const followUpHistoryAnswerLimit = 1500;

export type FollowUpTurn = {
  question: string;
  answer: string;
};

export type FollowUpRequest = {
  readingId: string;
  question: string;
  history: FollowUpTurn[];
  initialConcern?: string;
  focusedCardId?: string;
  clarifierShown: boolean;
  clarifierCount?: number;
  consent: true;
};

export type GeneratedFollowUp = {
  opening: string;
  explanation?: string[];
  cardNotes: string[];
  synthesis: string;
  steps: string[];
  nextQuestion: string;
  clarifierNote?: string;
  clarifierNotes?: string[];
};

export async function requestFollowUp(data: FollowUpRequest, signal: AbortSignal): Promise<GeneratedFollowUp> {
  const response = await fetch("/api/readings/follow-up", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
  });
  if (!response.ok) throw new Error("Lời gợi ý chưa sẵn sàng");
  return response.json() as Promise<GeneratedFollowUp>;
}
