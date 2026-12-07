"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { drawReading, topicLabels } from "@/lib/readings";
import type { Reading, ReadingTopic } from "@/lib/readings";
import { ReadingTable } from "./reading-table";

const topics = ["GENERAL", "LOVE", "WORK"] as const;

type Session =
  | { step: "question" | "drawing" | "failed" | "ended" }
  | { step: "spread"; reading: Reading };

export function ReadingSession({ automatic }: { automatic: boolean }) {
  const router = useRouter();
  const questionDraft = useRef<HTMLTextAreaElement>(null);
  const [topic, setTopic] = useState<ReadingTopic>("GENERAL");
  const [session, setSession] = useState<Session>({ step: automatic ? "drawing" : "question" });
  const pending = useRef<AbortController | null>(null);

  const start = useCallback(async (nextTopic: ReadingTopic) => {
    if (pending.current) return;

    const controller = new AbortController();
    pending.current = controller;
    setSession({ step: "drawing" });
    try {
      const reading = await drawReading(nextTopic, controller.signal);
      if (!controller.signal.aborted) setSession({ step: "spread", reading });
    } catch {
      if (!controller.signal.aborted) setSession({ step: "failed" });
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
    if (questionDraft.current) questionDraft.current.value = "";
    void start(topic);
  }

  function endSession() {
    pending.current?.abort();
    pending.current = null;
    setTopic("GENERAL");
    setSession({ step: "ended" });
    router.replace("/");
  }

  const isQuestion = session.step === "question";
  const displayedTopic = session.step === "spread" ? session.reading.topic : topic;

  return (
    <main id="noi-dung" className="reading-shell" aria-labelledby="reading-title" tabIndex={-1}>
      {session.step !== "ended" && (
        <>
          <header className="reading-intro">
            <p className="eyebrow inline-flex items-center gap-3">
              <span aria-hidden="true">✦</span>
              {isQuestion ? "Trải bài Tarot" : topicLabels[displayedTopic]}
              <span aria-hidden="true">✦</span>
            </p>
            <h1 className="display-title reading-title" id="reading-title">
              {isQuestion ? "Bạn muốn hỏi điều gì?" : "Ba lá dành cho bạn"}
            </h1>
            {isQuestion && <p>Chọn một chủ đề và viết câu hỏi nếu bạn muốn.</p>}
            {session.step === "spread" && <p>Chọn một lá bất kỳ hoặc lật lần lượt.</p>}
          </header>

          {isQuestion && (
            <form className="reading-surface question-form" onSubmit={submit} autoComplete="off">
              <div>
                <label htmlFor="reading-question" className="form-label">
                  Câu hỏi của bạn <span>(không bắt buộc)</span>
                </label>
                <textarea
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
                  Câu hỏi chỉ dùng để bạn suy nghĩ và được xóa khỏi ô nhập khi bắt đầu trải.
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
              <button className="button button-gold" type="button" onClick={() => void start(topic)}>
                Thử lại
              </button>
            </div>
          )}

          {session.step === "spread" && (
            <ReadingTable key={session.reading.readingId} reading={session.reading} />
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
