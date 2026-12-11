"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { defaultReadingSpread, drawReading, readingSpreads, topicLabels } from "@/lib/readings";
import type { Reading, ReadingSpread, ReadingTopic } from "@/lib/readings";
import { readingCheckpoint, readingPaths } from "./checkpoints";
import type { ReadingCheckpoint } from "./checkpoints";
import { identifyQuestionConcern } from "./question-guidance";
import type { QuestionConcern } from "./question-guidance";
import { QuestionSetup } from "./question-setup";
import { ReadingHome } from "./reading-home";
import { ReadingTable } from "./reading-table";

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
  const readingMain = useRef<HTMLElement>(null);
  const questionDraft = useRef<HTMLTextAreaElement>(null);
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
    readingMain.current?.focus({ preventScroll: true });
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
  const readingClass = isQuestion ? "reading-shell question-page"
    : activeScreen === "followUp" ? "reading-shell follow-up-question-page"
    : activeScreen === "answer" ? "reading-shell follow-up-result-page" : "reading-shell";
  return (
    <main id="noi-dung" className={showHome ? "home-main home-christmas" : readingClass} ref={readingMain}
      aria-labelledby={showHome ? "home-title" : screenTitles[activeScreen]} tabIndex={-1}>
      {showHome && <ReadingHome onDraw={() => void start("GENERAL", defaultReadingSpread)}
        onAsk={() => openQuestion(defaultReadingSpread)} onChooseSpread={openQuestion} />}
      {isQuestion && (
        <button className="button button-outline question-back-button" type="button" onClick={showHomepage}>
          <span className="question-back-icon" aria-hidden="true">←</span>
          Quay lại trang chủ
        </button>
      )}
      {(!showHome || session.step === "spread") && (
        <>
          {checkpoint !== "entry" && session.step !== "spread" && (
            <header className="reading-intro">
              <p className="eyebrow inline-flex items-center gap-3">
                <span aria-hidden="true">✦</span>{topicLabels[topic]}<span aria-hidden="true">✦</span>
              </p>
              <h1 className="display-title reading-title" id="reading-title">{readingSpreads[spread].tableTitle}</h1>
            </header>
          )}
          {isQuestion && (
            <QuestionSetup spread={spread} topic={topic} onSpreadChange={setSpread} onTopicChange={setTopic}
              questionRef={questionDraft} onSubmit={submit} drawing={session.step === "drawing"} />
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
