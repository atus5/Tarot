import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent, KeyboardEvent } from "react";
import { followUpHistoryAnswerLimit, followUpHistoryLimit, followUpQuestionLimit, requestFollowUp } from "@/lib/follow-up";
import type { FollowUpTurn } from "@/lib/follow-up";
import { maxClarifiers, pickClarifiers, readingCardBack, readingSpreads, topicLabels } from "@/lib/readings";
import type { DrawnCard, Reading } from "@/lib/readings";
import type { ReadingCheckpoint } from "./checkpoints";
import { answerFollowUp, withGeneratedAnswer } from "./follow-up-answer";
import type { Clarification, FollowUpAnswer } from "./follow-up-answer";
import { FollowUpResultBody, makeFollowUpResult } from "./follow-up-result";
import type { FollowUpResult } from "./follow-up-result";
import type { QuestionConcern } from "./question-guidance";
import { ClarifierPicker, ClarifierReveal } from "./clarifier-picker";
import type { PickRound } from "./clarifier-picker";
import { checkClarifierCount, requestedClarifiers } from "./clarifier-request";

function previousAnswerText(answer: FollowUpAnswer) {
  const ending = answer.reflection ? "\n" + answer.reflection : "";
  const explanation = answer.explanation?.join("\n").slice(0, 500);
  const main = [answer.reply, explanation, answer.connection, ...(answer.steps ?? [])].filter(Boolean).join("\n");
  return main.slice(0, followUpHistoryAnswerLimit - ending.length) + ending;
}

const questionStarters = [
  { label: "Hiểu cả lượt trải", question: "Cả lượt trải gợi ý điều gì?" },
  { label: "Bước tiếp theo", question: "Mình nên bắt đầu từ đâu?" },
  { label: "Điều cần chú ý", question: "Mình cần chú ý điều gì trong tình huống này?" },
];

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
  const awaitingQuantity = useRef(false);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const focusNextQuestion = useRef(false);
  const pending = useRef<AbortController | null>(null);
  const pendingFollowUp = useRef<AbortController | null>(null);
  const conversation = useRef<FollowUpTurn[]>([]);
  const [completed, setCompleted] = useState<{ answer: FollowUpAnswer; result: FollowUpResult } | null>(null);
  const [opened, setOpened] = useState<{ slots: number[]; cards: DrawnCard[] }>({ slots: [], cards: [] });
  const [round, setRound] = useState<PickRound | null>(null);
  const [atDeck, setAtDeck] = useState(false);
  const [deckClosed, setDeckClosed] = useState(false);
  const [replying, setReplying] = useState(false);
  const [questionNotice, setQuestionNotice] = useState("");
  const showForm = checkpoint === "followUp";
  const limit = Math.min(maxClarifiers, reading.cards.length);
  const remaining = limit - opened.cards.length;
  const openedCards = [...reading.cards, ...opened.cards];

  useEffect(() => {
    const draft = questionDraft.current;
    function clearConversation() {
      if (draft) draft.value = "";
      insertedQuestion.current = "";
      awaitingQuantity.current = false;
      conversation.current = [];
      pendingFollowUp.current?.abort();
      pendingFollowUp.current = null;
      pending.current?.abort();
      pending.current = null;
    }
    function leavePage() {
      clearConversation();
      setCompleted(null);
      setReplying(false);
      setQuestionNotice("");
      setOpened({ slots: [], cards: [] });
      setRound(null);
      setAtDeck(false);
    }
    window.addEventListener("pagehide", leavePage);
    return () => {
      window.removeEventListener("pagehide", leavePage);
      clearConversation();
    };
  }, []);

  useEffect(() => {
    if (checkpoint !== "followUp" && checkpoint !== "answer") return;
    window.scrollTo({ top: 0, behavior: "instant" });
    if (checkpoint === "answer") {
      resultHeading.current?.focus({ preventScroll: true });
    } else if (!atDeck) {
      const target = focusNextQuestion.current ? questionDraft.current : questionHeading.current;
      target?.focus();
      focusNextQuestion.current = false;
    }
  }, [checkpoint, atDeck]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const draft = questionDraft.current;
    if (!draft || pendingFollowUp.current || pending.current || atDeck) return;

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
    const requested = requestedClarifiers(question, awaitingQuantity.current);
    awaitingQuantity.current = false;
    if (requested !== null) {
      const decision = checkClarifierCount(requested, readingSpreads[reading.spread].name, limit, remaining, deckClosed);
      if (typeof decision === "string") {
        setQuestionNotice(decision);
        awaitingQuantity.current = !deckClosed && remaining > 0;
        draft.focus();
        return;
      }
      if (round?.phase === "failed") {
        setQuestionNotice(`Bạn đã chọn ${round.count} lá ở lần trước. Bấm “Mở lại các lá đã chọn” để nhận đúng kết quả đó.`);
        return;
      }
      draft.value = "";
      insertedQuestion.current = "";
      beginPick(decision, completed?.answer.clarification);
      return;
    }
    draft.value = "";
    insertedQuestion.current = "";
    setQuestionNotice("");

    const fallback = answerFollowUp(question, reading, concern, selected, completed?.answer, opened.cards);
    onCheckpointChange("answer");
    if (remoteFollowUpAvailable) {
      void askFollowUp(question, fallback);
    } else {
      showAnswer(fallback, true);
    }
  }

  function showAnswer(answer: FollowUpAnswer, onDevice: boolean) {
    const result = makeFollowUpResult(answer, reading, opened.cards, onDevice);
    setCompleted({ answer, result });
    setReplying(false);
  }

  async function askFollowUp(question: string, fallback: FollowUpAnswer) {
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
        clarifierShown: opened.cards.length > 0,
        clarifierCount: opened.cards.length,
        consent: true,
      }, controller.signal);
      result = withGeneratedAnswer(fallback, generated, reading, opened.cards);
    } catch {
      onDevice = true;
    } finally {
      if (pendingFollowUp.current === controller) pendingFollowUp.current = null;
    }
    if (controller.signal.aborted) return;

    conversation.current = [...conversation.current, { question, answer: previousAnswerText(result) }].slice(-followUpHistoryLimit);
    showAnswer(result, onDevice);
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

  function beginPick(count: number, intent?: Clarification) {
    if (pending.current || pendingFollowUp.current || deckClosed || count > remaining) return;
    awaitingQuantity.current = false;
    if (round?.phase !== "failed") setRound({ count, slots: [], phase: "choosing", intent });
    setQuestionNotice("");
    setAtDeck(true);
    if (!showForm) onCheckpointChange("followUp");
  }

  async function confirmPick(batch: PickRound) {
    if (pending.current || batch.slots.length !== batch.count) return;
    const controller = new AbortController();
    pending.current = controller;
    const slots = [...opened.slots, ...batch.slots];
    setRound({ ...batch, phase: "saving" });
    try {
      const result = await pickClarifiers(reading.readingId, slots, controller.signal);
      if (controller.signal.aborted) return;
      if (result.status !== "ok") {
        setRound({ ...batch, phase: result.status });
        setDeckClosed(true);
        return;
      }
      const allIds = [...reading.cards, ...result.cards].map((card) => card.id);
      if (new Set(allIds).size !== allIds.length ||
          opened.cards.some((card, index) => card.id !== result.cards[index].id)) throw new Error("Inconsistent selection");
      const cards = result.cards.slice(opened.cards.length);
      setOpened({ slots, cards: result.cards });
      setRound({ ...batch, phase: "revealing", cards });
      conversation.current = [...conversation.current, {
        question: `Bốc thêm ${batch.count} lá làm rõ.`,
        answer: "Bạn vừa bốc thêm " + cards.map((card) => card.nameVi +
          (card.orientation === "REVERSED" ? " (chiều ngược)" : " (chiều xuôi)")).join(", ") + ".",
      }].slice(-followUpHistoryLimit);
    } catch {
      if (!controller.signal.aborted) setRound({ ...batch, phase: "failed" });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  function chooseSlot(slot: number) {
    if (pending.current || !round || round.phase !== "choosing" || opened.slots.includes(slot)) return;
    if (round.slots.includes(slot)) {
      setRound({ ...round, slots: round.slots.filter((picked) => picked !== slot) });
      return;
    }
    const batch = { ...round, slots: [...round.slots, slot] };
    if (batch.slots.length === batch.count) void confirmPick(batch);
    else setRound(batch);
  }

  const showClarifierDetails = useCallback(() => {
    setRound((current) => current?.phase === "revealing" ? { ...current, phase: "details" } : current);
  }, []);

  function continueConversation() {
    if (round?.phase !== "failed") setRound(null);
    setAtDeck(false);
    focusNextQuestion.current = true;
    if (!showForm) onCheckpointChange("followUp");
  }

  const offer = completed?.answer.clarification;
  const clarification = (offer || round?.phase === "failed") && remaining > 0 && !deckClosed && !replying && (
    <div className="clarifier-area">
      <button className="button button-outline" type="button"
        onClick={() => beginPick(1, offer)}>
        {round?.phase === "failed" ? "Mở lại các lá đã chọn" : "Rút 1 lá làm rõ"}
      </button>
    </div>
  );

  return (
    <>
      {showForm && atDeck && round && round.phase !== "details" && (
        <ClarifierPicker round={round} used={opened.slots} onPick={chooseSlot}
          onRetry={() => void confirmPick(round)} onBack={continueConversation} onViewed={showClarifierDetails} />
      )}
      {showForm && atDeck && round?.phase === "details" && (
        <ClarifierReveal cards={round.cards} intent={round.intent}
          anchor={reading.cards.find((card) => card.id === round.intent?.anchorId)} onContinue={continueConversation} />
      )}
      <div className={showForm ? "reading-checkpoint-arrival" : undefined} hidden={!showForm || atDeck}>
        <button className="exit-button follow-up-back" type="button" onClick={() => onCheckpointChange("summary")}>
          <span aria-hidden="true">←</span> Quay lại tổng kết
        </button>
        <div className="follow-up-composition">
          <section className="reading-surface follow-up-compose" aria-labelledby="follow-up-title">
            <header className="follow-up-compose-heading">
              <span className="brand-mark" aria-hidden="true"><span>✦</span></span>
              <h1 className="display-title" id={atDeck ? undefined : "follow-up-title"} tabIndex={-1} ref={questionHeading}>Hỏi tiếp về lượt trải</h1>
              <p>Bạn có thể hỏi về các lá đã lật.
                {remaining > 0 && !deckClosed && ` Để bốc thêm, hãy nhắn “Bốc thêm ${Math.min(2, remaining)} lá”. Bạn còn ${remaining}/${limit} lá làm rõ.`}</p>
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
                  const question = `Lá ${card.nameVi} ở vị trí ${card.position.toLowerCase()} có ý nghĩa gì?`;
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
                <div className="follow-up-loader" data-card-count={openedCards.length} aria-hidden="true">
                  {openedCards.map((card, index) => (
                    <span className="follow-up-loader-card" key={card.id} style={{ "--card-index": index } as CSSProperties}>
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
                <p className="follow-up-loader-count">
                  <span className="sr-only">Đang tải lời gợi ý. </span>{openedCards.length} lá đã lật
                </p>
              </div>
            ) : (
              <>
                <FollowUpResultBody result={completed.result} />
                {completed.result.cards.length > 0 && clarification}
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
