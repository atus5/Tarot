import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { followUpHistoryAnswerLimit, followUpHistoryLimit, followUpQuestionLimit, requestFollowUp } from "@/lib/follow-up";
import type { FollowUpTurn } from "@/lib/follow-up";
import { drawClarifier } from "@/lib/readings";
import type { DrawnCard, Reading } from "@/lib/readings";
import type { ReadingCheckpoint } from "./checkpoints";
import { answerFollowUp, withGeneratedAnswer } from "./follow-up-answer";
import type { Clarification, FollowUpAnswer } from "./follow-up-answer";
import { FollowUpResultBody, makeFollowUpResult } from "./follow-up-result";
import type { FollowUpResult } from "./follow-up-result";
import type { QuestionConcern } from "./question-guidance";

type ClarifierState =
  | { step: "idle" }
  | { step: "drawing" | "failed" | "expired"; intent: Clarification }
  | { step: "drawn"; intent: Clarification; card: DrawnCard };

function previousAnswerText(answer: FollowUpAnswer) {
  const ending = answer.reflection ? "\n" + answer.reflection : "";
  const main = [answer.reply, answer.connection, ...(answer.steps ?? [])].filter(Boolean).join("\n");
  return main.slice(0, followUpHistoryAnswerLimit - ending.length) + ending;
}

const clarifierQuestions = {
  card: "Gợi ý của lá mới có thể giúp bạn hiểu thêm ý nghĩa của lá vừa hỏi.",
  "next-step": "Khi cân nhắc bước tiếp theo, hãy để ý gợi ý nào vừa sức với bạn hôm nay.",
  question: "Bạn có thể dùng gợi ý của lá mới để nhìn lại điều còn băn khoăn.",
};

function ClarifierResult({ card, anchor, intent }: { card: DrawnCard; anchor: DrawnCard; intent: Clarification }) {
  const reversed = card.orientation === "REVERSED";
  const [meaning, takeaway] = card.interpretation.split("\n\n");
  const note = (intent.concern === "moving-on" ? card.followUp?.movingOn : undefined) ?? takeaway;
  return (
    <section className="clarifier-result" aria-labelledby="clarifier-title">
      <h3 id="clarifier-title">Lá làm rõ</h3>
      <div className="clarifier-card">
        <Image src={card.imagePath} alt="" width={96} height={144} unoptimized
          className={reversed ? "clarifier-image card-art-reversed" : "clarifier-image"} />
        <h4>{card.nameVi} · {reversed ? "chiều ngược" : "chiều xuôi"}</h4>
        <div>
          <p>{meaning}</p>
          {note && <p>{note}</p>}
        </div>
      </div>
      <p className="clarifier-connection">
        Đọc lá này cùng <strong>{anchor.nameVi}</strong> ở vị trí “{anchor.position}”. {clarifierQuestions[intent.focus]}
      </p>
    </section>
  );
}

export function ReadingFollowUp({ reading, concern, selected, remoteFollowUpAvailable, checkpoint, onCheckpointChange }: {
  reading: Reading;
  concern?: QuestionConcern;
  selected: DrawnCard | null;
  remoteFollowUpAvailable: boolean;
  checkpoint: ReadingCheckpoint;
  onCheckpointChange: (checkpoint: ReadingCheckpoint) => void;
}) {
  const questionDraft = useRef<HTMLTextAreaElement>(null);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const focusNextQuestion = useRef(false);
  const clarifierArea = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const pendingFollowUp = useRef<AbortController | null>(null);
  const conversation = useRef<FollowUpTurn[]>([]);
  const [completed, setCompleted] = useState<{ answer: FollowUpAnswer; result: FollowUpResult } | null>(null);
  const [clarifier, setClarifier] = useState<ClarifierState>({ step: "idle" });
  const [replying, setReplying] = useState(false);
  const showForm = checkpoint === "followUp";

  useEffect(() => {
    const draft = questionDraft.current;
    function clearConversation() {
      if (draft) draft.value = "";
      conversation.current = [];
      pendingFollowUp.current?.abort();
      pendingFollowUp.current = null;
    }
    function leavePage() {
      clearConversation();
      setCompleted(null);
      setReplying(false);
    }
    window.addEventListener("pagehide", leavePage);
    return () => {
      window.removeEventListener("pagehide", leavePage);
      clearConversation();
      pending.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (checkpoint !== "followUp" && checkpoint !== "answer") return;
    window.scrollTo({ top: 0, behavior: "instant" });
    if (checkpoint === "answer") {
      resultHeading.current?.focus({ preventScroll: true });
    } else {
      const target = focusNextQuestion.current ? questionDraft.current : questionHeading.current;
      target?.focus();
      focusNextQuestion.current = false;
    }
  }, [checkpoint]);

  useEffect(() => {
    if (clarifier.step === "drawn") clarifierArea.current?.scrollIntoView({ block: "nearest" });
  }, [clarifier.step]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const draft = questionDraft.current;
    if (!draft || pendingFollowUp.current) return;

    const question = draft.value.trim();
    if (!question) {
      draft.value = "";
      draft.reportValidity();
      return;
    }
    if (remoteFollowUpAvailable && question.length > followUpQuestionLimit) {
      draft.setCustomValidity(`Câu hỏi chỉ dài tối đa ${followUpQuestionLimit} ký tự.`);
      draft.reportValidity();
      return;
    }
    draft.value = "";

    const openedCard = clarifier.step === "drawn" ? clarifier.card : undefined;
    const fallback = answerFollowUp(question, reading, concern, selected, completed?.answer, openedCard);
    onCheckpointChange("answer");
    if (remoteFollowUpAvailable) {
      void askFollowUp(question, fallback, openedCard);
    } else {
      showAnswer(fallback, openedCard, true);
    }
  }

  function showAnswer(answer: FollowUpAnswer, openedCard: DrawnCard | undefined, onDevice: boolean) {
    const result = makeFollowUpResult(answer, reading, openedCard, onDevice);
    setCompleted({ answer, result });
    setReplying(false);
  }

  async function askFollowUp(question: string, fallback: FollowUpAnswer, openedCard?: DrawnCard) {
    const controller = new AbortController();
    pendingFollowUp.current = controller;
    setReplying(true);

    let result = fallback;
    let onDevice = false;
    try {
      const generated = await requestFollowUp({
        readingId: reading.readingId,
        question,
        history: conversation.current,
        initialConcern: concern,
        focusedCardId: fallback.cardId,
        clarifierShown: Boolean(openedCard),
        consent: true,
      }, controller.signal);
      result = withGeneratedAnswer(fallback, generated, reading, openedCard);
    } catch {
      onDevice = true;
    } finally {
      if (pendingFollowUp.current === controller) pendingFollowUp.current = null;
    }
    if (controller.signal.aborted) return;

    conversation.current = [...conversation.current, { question, answer: previousAnswerText(result) }].slice(-followUpHistoryLimit);
    showAnswer(result, openedCard, onDevice);
  }

  function sendWithEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }

  async function revealClarifier(intent: Clarification) {
    if (pending.current || clarifier.step === "drawn" || clarifier.step === "expired") return;

    const controller = new AbortController();
    pending.current = controller;
    setClarifier({ step: "drawing", intent });
    try {
      const card = await drawClarifier(reading.readingId, controller.signal);
      if (controller.signal.aborted) return;
      if (card && reading.cards.some(({ id }) => id === card.id)) throw new Error("Duplicate clarifier");
      setClarifier(card ? { step: "drawn", intent, card } : { step: "expired", intent });
    } catch {
      if (!controller.signal.aborted) setClarifier({ step: "failed", intent });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  const offer = clarifier.step === "idle" ? completed?.answer.clarification : clarifier.intent;
  const resultIncludesClarifier = clarifier.step === "drawn"
    && completed?.result.cards.some(({ id }) => id === clarifier.card.id);

  function continueConversation() {
    focusNextQuestion.current = true;
    onCheckpointChange("followUp");
  }

  const clarification = offer && !replying && (
    <div className="clarifier-area" ref={clarifierArea}>
      <div aria-live="polite" aria-atomic="true">
        {clarifier.step === "drawn" && (
          <ClarifierResult card={clarifier.card} intent={clarifier.intent}
            anchor={reading.cards.find(({ id }) => id === offer.anchorId) ?? reading.cards[2]} />
        )}
        {clarifier.step === "failed" && <p className="form-note">Mình chưa kết nối được với bàn bài. Bạn có thể thử lại.</p>}
        {clarifier.step === "expired" && <p className="form-note">Lượt này đã hết hiệu lực để rút thêm. Bạn vẫn có thể hỏi về ba lá đã lật.</p>}
      </div>
      {clarifier.step === "idle" && <p className="form-note">Nếu vẫn còn một điểm chưa rõ, bạn có thể rút thêm một lá cho câu vừa hỏi.</p>}
      {clarifier.step !== "drawn" && clarifier.step !== "expired" && (
        <button className="button button-outline" type="button" disabled={clarifier.step === "drawing"}
          onClick={() => void revealClarifier(offer)}>
          {clarifier.step === "drawing" ? "Đang rút lá…" : clarifier.step === "failed" ? "Thử rút lại" : "Rút 1 lá làm rõ"}
        </button>
      )}
    </div>
  );

  return (
    <>
      <div className={showForm ? "reading-checkpoint-arrival" : undefined} hidden={!showForm}>
          <button className="exit-button follow-up-back" type="button" onClick={() => onCheckpointChange("summary")}>
            <span aria-hidden="true">←</span> Quay lại tổng kết
          </button>
        <section className="reading-surface follow-up-result-surface" aria-labelledby="follow-up-title">
          <h1 className="display-title" id="follow-up-title" tabIndex={-1} ref={questionHeading}>Hỏi tiếp về lượt trải</h1>
          <form className="follow-up-form" onSubmit={submit} autoComplete="off">
            <label className="form-label" htmlFor="follow-up-question">Bạn muốn hỏi thêm điều gì?</label>
            <textarea
              className="reading-question-input"
              id="follow-up-question"
              ref={questionDraft}
              rows={2}
              required
              readOnly={replying}
              maxLength={remoteFollowUpAvailable ? followUpQuestionLimit : undefined}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="send"
              onKeyDown={sendWithEnter}
              onInput={(event) => event.currentTarget.setCustomValidity("")}
            />
            <div className="follow-up-form-actions">
              <button className="button button-outline" type="submit" disabled={replying}>
                Xem câu trả lời
              </button>
              {completed && !replying && (
                <button className="exit-button" type="button" onClick={() => onCheckpointChange("answer")}>Xem lại gợi ý</button>
              )}
            </div>
          </form>
          {showForm && clarification}
        </section>
      </div>
      {checkpoint === "answer" && (
        <div className="reading-checkpoint-arrival">
          <button className="exit-button follow-up-back" type="button" onClick={() => onCheckpointChange("summary")}>
            <span aria-hidden="true">←</span> Quay lại lượt trải
          </button>
          <article className="reading-surface follow-up-result-surface">
            <h1 className="display-title" id="follow-up-result-title" tabIndex={-1} ref={resultHeading}>Gợi ý trả lời</h1>
            {replying || !completed ? (
              <div role="status">
                <p className="sr-only">Đang tải lời gợi ý.</p>
                <div className="follow-up-loader" aria-hidden="true">
                  {reading.cards.map((card) => (
                    <span className="follow-up-loader-card" key={card.id}>
                      <span className="card-float">
                        <span className="card-inner">
                          <span className="card-side card-back">
                            <Image src="/cards/back.webp" alt="" fill unoptimized loading="eager" />
                          </span>
                          <span className="card-side card-front">
                            <Image src={card.imagePath} alt="" fill unoptimized loading="eager"
                              className={card.orientation === "REVERSED" ? "card-art card-art-reversed" : "card-art"} />
                          </span>
                        </span>
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <FollowUpResultBody result={completed.result} />
                {completed.result.cards.length > 0 && !resultIncludesClarifier && clarification}
                <div className="follow-up-result-actions">
                  <button className="button button-gold" type="button" onClick={continueConversation}>
                    Trò chuyện tiếp <span aria-hidden="true">→</span>
                  </button>
                </div>
              </>
            )}
          </article>
        </div>
      )}
    </>
  );
}
