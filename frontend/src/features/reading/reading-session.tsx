"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { defaultReadingSpread, drawReading, readingSpreadChoices, readingSpreads, topicLabels } from "@/lib/readings";
import type { Reading, ReadingSpread, ReadingTopic } from "@/lib/readings";
import { readingCheckpoint, readingPaths } from "./checkpoints";
import type { ReadingCheckpoint } from "./checkpoints";
import { identifyQuestionConcern } from "./question-guidance";
import type { QuestionConcern } from "./question-guidance";
import { ReadingHome } from "./reading-home";
import { ReadingTable } from "./reading-table";

const topics = ["GENERAL", "LOVE", "WORK"] as const;
const screenTitles = {
  entry: "reading-title",
  cards: "reading-title",
  summary: "reading-title",
  followUp: "follow-up-title",
  answer: "follow-up-result-title",
};

function openCheckpoint(checkpoint: ReadingCheckpoint) {
  const path = readingPaths[checkpoint];
  if (window.location.pathname !== path) window.history.pushState(null, "", path);
}

type Session =
  | { step: "idle" | "drawing" }
  | { step: "failed"; concern?: QuestionConcern }
  | { step: "spread"; reading: Reading; concern?: QuestionConcern };

export function ReadingSession({ remoteFollowUpAvailable }: { remoteFollowUpAvailable: boolean }) {
  const checkpoint = readingCheckpoint(usePathname()) ?? "entry";
  const [asking, setAsking] = useState(false);
  const questionDraft = useRef<HTMLTextAreaElement>(null);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const [topic, setTopic] = useState<ReadingTopic>("GENERAL");
  const [spread, setSpread] = useState<ReadingSpread>(defaultReadingSpread);
  const [session, setSession] = useState<Session>({ step: "idle" });
  const pending = useRef<AbortController | null>(null);
  const showHome = checkpoint === "entry" && !asking;
  const isQuestion = checkpoint === "entry" && asking;

  async function start(nextTopic: ReadingTopic, nextSpread: ReadingSpread, concern?: QuestionConcern) {
    if (pending.current) return;

    const controller = new AbortController();
    pending.current = controller;
    setTopic(nextTopic);
    setSpread(nextSpread);
    setAsking(false);
    setSession({ step: "drawing" });
    openCheckpoint("cards");
    try {
      const reading = await drawReading(nextTopic, nextSpread, controller.signal);
      if (controller.signal.aborted) return;
      setSession({ step: "spread", reading, concern });
    } catch {
      if (!controller.signal.aborted) setSession({ step: "failed", concern });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  useEffect(() => {
    function clearDraft() {
      if (questionDraft.current) questionDraft.current.value = "";
    }
    function resetRestoredPage(event: PageTransitionEvent) {
      if (!event.persisted) return;
      pending.current?.abort();
      pending.current = null;
      setTopic("GENERAL");
      setSpread(defaultReadingSpread);
      setAsking(false);
      setSession({ step: "idle" });
      window.history.replaceState(null, "", readingPaths.entry);
    }
    window.addEventListener("pagehide", clearDraft);
    window.addEventListener("pageshow", resetRestoredPage);
    return () => {
      window.removeEventListener("pagehide", clearDraft);
      window.removeEventListener("pageshow", resetRestoredPage);
      clearDraft();
      pending.current?.abort();
      pending.current = null;
    };
  }, []);

  useEffect(() => {
    if (checkpoint !== "entry" && session.step === "idle") {
      window.history.replaceState(null, "", readingPaths.entry);
    }
  }, [checkpoint, session.step]);

  useEffect(() => {
    if (!isQuestion) return;
    questionHeading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [isQuestion]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const draft = questionDraft.current;
    const concern = draft ? identifyQuestionConcern(draft.value) : undefined;
    if (draft) draft.value = "";
    void start(topic, spread, concern);
  }

  function openQuestion(nextSpread: ReadingSpread) {
    setTopic("GENERAL");
    setSpread(nextSpread);
    setAsking(true);
  }

  function showHomepage() {
    setAsking(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function endSession() {
    pending.current?.abort();
    pending.current = null;
    setTopic("GENERAL");
    setSpread(defaultReadingSpread);
    setSession({ step: "idle" });
    window.history.replaceState(null, "", readingPaths.entry);
    showHomepage();
  }

  const activeScreen = session.step === "spread" ? checkpoint : "entry";
  const readingClass = activeScreen === "followUp" ? "reading-shell follow-up-question-page"
    : activeScreen === "answer" ? "reading-shell follow-up-result-page" : "reading-shell";
  const intro = (
    <header className="reading-intro">
      <p className="eyebrow inline-flex items-center gap-3">
        <span aria-hidden="true">✦</span>
        {isQuestion ? "Trải bài Tarot" : topicLabels[topic]}
        <span aria-hidden="true">✦</span>
      </p>
      <h1 className="display-title reading-title" id="reading-title" ref={questionHeading} tabIndex={-1}>
        {isQuestion ? "Bạn muốn hỏi điều gì?" : readingSpreads[spread].tableTitle}
      </h1>
      {isQuestion && <p>Chọn kiểu trải, chủ đề và viết câu hỏi nếu bạn muốn.</p>}
    </header>
  );

  return (
    <main id="noi-dung" className={showHome ? "home-main home-christmas" : readingClass}
      aria-labelledby={showHome ? "home-title" : screenTitles[activeScreen]} tabIndex={-1}>
      {showHome && <ReadingHome onDraw={() => void start("GENERAL", defaultReadingSpread)}
        onAsk={() => openQuestion(defaultReadingSpread)} onChooseSpread={openQuestion} />}
      {(!showHome || session.step === "spread") && (
        <>
          {checkpoint !== "entry" && session.step !== "spread" && intro}
          {isQuestion && (
            <div className="reading-checkpoint-arrival">
              {intro}
              <button className="exit-button follow-up-back" type="button" onClick={showHomepage}>
                <span aria-hidden="true">←</span> Quay lại trang chủ
              </button>
              <form className="reading-surface question-form" onSubmit={submit} autoComplete="off">
                <fieldset>
                  <legend className="form-label">Kiểu trải</legend>
                  <div className="spread-options">
                    {readingSpreadChoices.map((option) => (
                      <label key={option} className="topic-option spread-option">
                        <input type="radio" name="spread" value={option} checked={spread === option}
                          onChange={() => setSpread(option)} />
                        <span>{readingSpreads[option].name}</span>
                      </label>
                    ))}
                  </div>
                  <p className="form-note">{readingSpreads[spread].description}</p>
                </fieldset>
                <div>
                  <label htmlFor="reading-question" className="form-label">
                    Câu hỏi của bạn
                  </label>
                  <textarea
                    className="reading-question-input"
                    id="reading-question"
                    ref={questionDraft}
                    rows={3}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-describedby="question-privacy"
                    placeholder="Điều gì đang ở trong tâm trí bạn?"
                  />
                  <p className="form-note" id="question-privacy">
                    Trình duyệt dùng câu hỏi để điều chỉnh gợi ý và xóa nội dung khi bạn bắt đầu trải.
                    Máy chủ chỉ nhận chủ đề và kiểu trải bạn chọn.
                  </p>
                </div>

                <fieldset>
                  <legend className="form-label">Chủ đề</legend>
                  <div className="topic-options">
                    {topics.map((option) => (
                      <label key={option} className="topic-option">
                        <input
                          type="radio"
                          name="topic"
                          value={option}
                          checked={topic === option}
                          onChange={() => setTopic(option)}
                        />
                        <span>{topicLabels[option]}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <button className="button button-gold" type="submit" disabled={session.step === "drawing"}>
                  <span aria-hidden="true" className="button-star">✦</span>
                  Trải {readingSpreads[spread].count} lá
                </button>
              </form>
            </div>
          )}

          {checkpoint !== "entry" && session.step === "drawing" && (
            <div className="reading-surface draw-message" role="status">
              <span aria-hidden="true" className="draw-symbol">✧</span>
              <p>Đang chia bài…</p>
            </div>
          )}

          {checkpoint !== "entry" && session.step === "failed" && (
            <div className="reading-surface draw-message">
              <div role="alert">
                <h2>Mình chưa kết nối được với bàn bài</h2>
                <p>Bạn có thể thử lại để rút {readingSpreads[spread].count} lá.</p>
              </div>
              <button className="button button-gold" type="button" onClick={() => void start(topic, spread, session.concern)}>
                Thử lại
              </button>
            </div>
          )}

          {session.step === "spread" && (
            <ReadingTable key={session.reading.readingId} reading={session.reading} concern={session.concern}
              remoteFollowUpAvailable={remoteFollowUpAvailable} checkpoint={checkpoint}
              onCheckpointChange={openCheckpoint} />
          )}

          {checkpoint !== "entry" && (
            <div className="end-session">
              <button className="exit-button" onClick={endSession} type="button">
                <span aria-hidden="true">←</span> Kết thúc lượt xem
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
