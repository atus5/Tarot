import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { followUpHistoryAnswerLimit, followUpHistoryLimit, followUpQuestionLimit, requestFollowUp } from "@/lib/follow-up";
import type { FollowUpTurn } from "@/lib/follow-up";
import { drawClarifier, readingCardBack, readingSpreads, topicLabels } from "@/lib/readings";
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
  const explanation = answer.explanation?.join("\n").slice(0, 500);
  const main = [answer.reply, explanation, answer.connection, ...(answer.steps ?? [])].filter(Boolean).join("\n");
  return main.slice(0, followUpHistoryAnswerLimit - ending.length) + ending;
}

const clarifierQuestions = {
  card: "Gợi ý của lá mới có thể giúp bạn hiểu thêm ý nghĩa của lá vừa hỏi.",
  "next-step": "Khi cân nhắc bước tiếp theo, hãy để ý gợi ý nào vừa sức với bạn hôm nay.",
  question: "Bạn có thể dùng gợi ý của lá mới để nhìn lại điều còn băn khoăn.",
};

const questionStarters = [
  { label: "Hiểu cả lượt trải", question: "Cả lượt trải gợi ý điều gì?" },
  { label: "Bước tiếp theo", question: "Mình nên bắt đầu từ đâu?" },
  { label: "Điều cần chú ý", question: "Mình cần chú ý điều gì trong tình huống này?" },
];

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
  const insertedQuestion = useRef("");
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
  const [questionNotice, setQuestionNotice] = useState("");
  const showForm = checkpoint === "followUp";

  useEffect(() => {
    const draft = questionDraft.current;
    function clearConversation() {
      if (draft) draft.value = "";
      insertedQuestion.current = "";
      conversation.current = [];
      pendingFollowUp.current?.abort();
      pendingFollowUp.current = null;
    }
    function leavePage() {
      clearConversation();
      setCompleted(null);
      setReplying(false);
      setQuestionNotice("");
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
    insertedQuestion.current = "";
    setQuestionNotice("");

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

  function fillQuestion(question: string) {
    const draft = questionDraft.current;
    if (!draft || draft.readOnly) return;

    const previousLength = draft.value.endsWith(insertedQuestion.current) ? insertedQuestion.current.length : 0;
    const draftText = draft.value.slice(0, draft.value.length - previousLength).trimEnd();
    const value = draftText ? `${draftText}\n${question}` : question;

    if (draft.maxLength >= 0 && value.length > draft.maxLength) {
      setQuestionNotice("Bạn có thể rút ngắn câu hỏi hiện tại để chèn gợi ý.");
      draft.focus();
      return;
    }

    draft.value = value;
    insertedQuestion.current = question;
    draft.setCustomValidity("");
    setQuestionNotice("");
    draft.focus();
    draft.setSelectionRange(value.length, value.length);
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
  const openedCards = clarifier.step === "drawn" ? [...reading.cards, clarifier.card] : reading.cards;

  function continueConversation() {
    focusNextQuestion.current = true;
    onCheckpointChange("followUp");
  }

  const clarification = offer && !replying && (
    <div className="clarifier-area" ref={clarifierArea}>
      <div aria-live="polite" aria-atomic="true">
        {clarifier.step === "drawn" && (
          <ClarifierResult card={clarifier.card} intent={clarifier.intent}
            anchor={reading.cards.find(({ id }) => id === offer.anchorId) ?? reading.cards.at(-1) ?? reading.cards[0]} />
        )}
        {clarifier.step === "failed" && <p className="form-note">Mình chưa kết nối được với bàn bài. Bạn có thể thử lại.</p>}
        {clarifier.step === "expired" && <p className="form-note">Lượt này đã hết hiệu lực để rút thêm. Bạn vẫn có thể hỏi về lượt trải.</p>}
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
        <div className="follow-up-composition">
          <section className="reading-surface follow-up-compose" aria-labelledby="follow-up-title">
            <header className="follow-up-compose-heading">
              <span className="brand-mark" aria-hidden="true"><span>✦</span></span>
              <h1 className="display-title" id="follow-up-title" tabIndex={-1} ref={questionHeading}>Hỏi tiếp về lượt trải</h1>
              <p>Bạn có thể hỏi về ý nghĩa của một lá hoặc cách áp dụng lời giải vào chuyện của mình.</p>
            </header>
            <form className="follow-up-form" onSubmit={submit} autoComplete="off">
              <div>
                <label className="form-label" htmlFor="follow-up-question">Bạn muốn hỏi thêm điều gì?</label>
                <textarea
                  className="reading-question-input"
                  id="follow-up-question"
                  ref={questionDraft}
                  rows={3}
                  required
                  readOnly={replying}
                  maxLength={remoteFollowUpAvailable ? followUpQuestionLimit : undefined}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="send"
                  onKeyDown={sendWithEnter}
                  onInput={(event) => {
                    insertedQuestion.current = "";
                    setQuestionNotice("");
                    event.currentTarget.setCustomValidity("");
                  }}
                />
                <p className="follow-up-question-notice" role="status">{questionNotice}</p>
              </div>
              <fieldset className="follow-up-starters" disabled={replying}>
                <legend>Gợi ý câu hỏi</legend>
                <div className="follow-up-starter-options">
                  {questionStarters.map(({ label, question }) => (
                    <button className="follow-up-starter" key={question} type="button" onClick={() => fillQuestion(question)}>
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="follow-up-form-actions">
                <button className="button button-gold" type="submit" disabled={replying}>
                  Xem câu trả lời <span className="button-arrow" aria-hidden="true">→</span>
                </button>
                {completed && !replying && (
                  <button className="exit-button" type="button" onClick={() => onCheckpointChange("answer")}>Xem lại gợi ý</button>
                )}
              </div>
            </form>
            {showForm && clarification}
          </section>
          {showForm && (
            <aside className="reading-surface follow-up-card-panel" aria-labelledby="follow-up-spread-title">
              <div className="follow-up-card-panel-heading">
                <h2 id="follow-up-spread-title">Các lá đã lật</h2>
                <p>{readingSpreads[reading.spread].name} · {topicLabels[reading.topic]}</p>
              </div>
              <p className="follow-up-card-panel-hint">Chọn một lá để điền câu hỏi về lá đó.</p>
              <ul className="follow-up-spread-cards">
                {openedCards.map((card) => {
                  const reversed = card.orientation === "REVERSED";
                  const direction = reversed ? "Chiều ngược" : "Chiều xuôi";
                  const question = clarifier.step === "drawn" && clarifier.card.id === card.id
                    ? "Lá làm rõ có ý nghĩa gì trong lượt trải này?"
                    : `Lá ${card.nameVi} ở vị trí ${card.position.toLowerCase()} có ý nghĩa gì?`;
                  return (
                    <li key={card.id}>
                      <button
                        className="follow-up-spread-card"
                        type="button"
                        disabled={replying}
                        aria-label={`Hỏi về ${card.nameVi}, ${card.position}, ${direction}`}
                        onClick={() => fillQuestion(question)}
                      >
                        <span className="follow-up-spread-art" aria-hidden="true">
                          <Image src={card.imagePath} alt="" fill unoptimized
                            className={reversed ? "card-art card-art-reversed" : "card-art"} />
                        </span>
                        <span className="follow-up-spread-card-copy" aria-hidden="true">
                          <span className="follow-up-spread-position">{card.position}</span>
                          <span className="follow-up-spread-name">{card.nameVi}</span>
                          <span className="follow-up-spread-direction">{direction}</span>
                        </span>
                        <span className="follow-up-spread-arrow" aria-hidden="true">↖</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>
          )}
        </div>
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
                <div className="follow-up-loader" data-card-count={reading.cards.length} aria-hidden="true">
                  {reading.cards.map((card) => (
                    <span className="follow-up-loader-card" key={card.id}>
                      <span className="card-float">
                        <span className="card-inner">
                          <span className="card-side card-back">
                            <Image src={readingCardBack} alt="" fill unoptimized loading="eager" />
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
