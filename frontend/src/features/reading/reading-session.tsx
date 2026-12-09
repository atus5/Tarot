"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { drawReading, topicLabels } from "@/lib/readings";
import type { Reading, ReadingTopic } from "@/lib/readings";
import { identifyQuestionConcern } from "./question-guidance";
import type { QuestionConcern } from "./question-guidance";
import { ReadingTable } from "./reading-table";

const topics = ["GENERAL", "LOVE", "WORK"] as const;

type Session =
  | { step: "question" | "drawing" | "ended" }
  | { step: "failed"; concern?: QuestionConcern }
  | { step: "spread"; reading: Reading; concern?: QuestionConcern };

export function ReadingSession({ automatic, remoteFollowUpAvailable }: { automatic: boolean; remoteFollowUpAvailable: boolean }) {
  const router = useRouter();
  const questionDraft = useRef<HTMLTextAreaElement>(null);
  const [topic, setTopic] = useState<ReadingTopic>("GENERAL");
  const [session, setSession] = useState<Session>({ step: automatic ? "drawing" : "question" });
  const [showFollowUpResult, setShowFollowUpResult] = useState(false);
  const pending = useRef<AbortController | null>(null);

  const start = useCallback(async (nextTopic: ReadingTopic, concern?: QuestionConcern) => {
    if (pending.current) return;

    const controller = new AbortController();
    pending.current = controller;
    setShowFollowUpResult(false);
    setSession({ step: "drawing" });
    try {
      const reading = await drawReading(nextTopic, controller.signal);
      if (controller.signal.aborted) return;
      setSession({ step: "spread", reading, concern });
    } catch {
      if (!controller.signal.aborted) setSession({ step: "failed", concern });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }, []);

  useEffect(() => {
    const draft = questionDraft.current;
    function clearDraft() {
      if (draft) draft.value = "";
    }
    window.addEventListener("pagehide", clearDraft);
    let mounted = true;
    if (automatic) {
      // React's development effect rehearsal cleans up before this task can start.
      queueMicrotask(() => {
        if (mounted) void start("GENERAL");
      });
    }
    return () => {
      window.removeEventListener("pagehide", clearDraft);
      clearDraft();
      mounted = false;
      pending.current?.abort();
      pending.current = null;
    };
  }, [automatic, start]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const draft = questionDraft.current;
    const concern = draft ? identifyQuestionConcern(draft.value) : undefined;
    if (draft) draft.value = "";
    void start(topic, concern);
  }

  function endSession() {
    pending.current?.abort();
    pending.current = null;
    setTopic("GENERAL");
    setSession({ step: "ended" });
    router.replace("/");
  }

  const isQuestion = session.step === "question";
  const isFollowUpResult = session.step === "spread" && showFollowUpResult;

  return (
    <main id="noi-dung" className={isFollowUpResult ? "reading-shell follow-up-result-page" : "reading-shell"}
      aria-labelledby={isFollowUpResult ? "follow-up-result-title" : "reading-title"} tabIndex={-1}>
      {session.step !== "ended" && (
        <>
          {session.step !== "spread" && <header className="reading-intro">
            <p className="eyebrow inline-flex items-center gap-3">
              <span aria-hidden="true">✦</span>
              {isQuestion ? "Trải bài Tarot" : topicLabels[topic]}
              <span aria-hidden="true">✦</span>
            </p>
            <h1 className="display-title reading-title" id="reading-title">
              {isQuestion ? "Bạn muốn hỏi điều gì?" : "Ba lá dành cho bạn"}
            </h1>
            {isQuestion && <p>Chọn một chủ đề và viết câu hỏi nếu bạn muốn.</p>}
          </header>}

          {isQuestion && (
            <form className="reading-surface question-form" onSubmit={submit} autoComplete="off">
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
                  Máy chủ chỉ nhận chủ đề bạn chọn.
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

              <button className="button button-gold" type="submit">
                <span aria-hidden="true" className="button-star">✦</span>
                Trải 3 lá
              </button>
            </form>
          )}

          {session.step === "drawing" && (
            <div className="reading-surface draw-message" role="status">
              <span aria-hidden="true" className="draw-symbol">✧</span>
              <button className="button button-gold" type="button" disabled>Đang rút bài…</button>
            </div>
          )}

          {session.step === "failed" && (
            <div className="reading-surface draw-message">
              <div role="alert">
                <h2>Mình chưa kết nối được với bàn bài</h2>
                <p>Bạn có thể thử lại để rút ba lá.</p>
              </div>
              <button className="button button-gold" type="button" onClick={() => void start(topic, session.concern)}>
                Thử lại
              </button>
            </div>
          )}

          {session.step === "spread" && (
            <ReadingTable key={session.reading.readingId} reading={session.reading} concern={session.concern}
              remoteFollowUpAvailable={remoteFollowUpAvailable} showFollowUpResult={isFollowUpResult}
              onFollowUpResultChange={setShowFollowUpResult} />
          )}

          {!isQuestion && (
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
