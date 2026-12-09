import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import type { DrawnCard, Reading } from "@/lib/readings";
import { answerFollowUp } from "./follow-up-answer";
import type { QuestionConcern } from "./question-guidance";

export function ReadingFollowUp({ reading, concern, selected }: {
  reading: Reading;
  concern?: QuestionConcern;
  selected: DrawnCard | null;
}) {
  const questionDraft = useRef<HTMLTextAreaElement>(null);
  const answerHeading = useRef<HTMLHeadingElement>(null);
  const [answer, setAnswer] = useState<ReturnType<typeof answerFollowUp> | null>(null);

  useEffect(() => {
    const draft = questionDraft.current;
    function clearDraft() {
      if (draft) draft.value = "";
    }
    window.addEventListener("pagehide", clearDraft);
    return () => {
      window.removeEventListener("pagehide", clearDraft);
      clearDraft();
    };
  }, []);

  useEffect(() => {
    if (answer) answerHeading.current?.scrollIntoView({ block: "nearest" });
  }, [answer]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const draft = questionDraft.current;
    if (!draft) return;

    const question = draft.value.trim();
    draft.value = "";
    if (!question) {
      draft.reportValidity();
      return;
    }

    setAnswer(answerFollowUp(question, reading, concern, selected, answer ?? undefined));
  }

  function sendWithEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }

  return (
    <section className="reading-surface reading-result" aria-labelledby="follow-up-title">
      <h2 id="follow-up-title">Hỏi tiếp về lượt trải</h2>
      <form className="follow-up-form" onSubmit={submit} autoComplete="off">
        <label className="form-label" htmlFor="follow-up-question">Bạn muốn hỏi thêm điều gì?</label>
        <textarea
          className="reading-question-input"
          id="follow-up-question"
          ref={questionDraft}
          rows={2}
          required
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby="follow-up-privacy"
          placeholder="Mình nên mở lời thế nào?"
          enterKeyHint="send"
          onKeyDown={sendWithEnter}
        />
        <p className="form-note" id="follow-up-privacy">Câu hỏi được xử lý ngay trong trình duyệt.</p>
        <button className="button button-outline" type="submit">Xem gợi ý trả lời</button>
      </form>
      <div aria-live="polite" aria-atomic="true">
        {answer && (
          <div className="follow-up-answer">
            <h3 ref={answerHeading}>Gợi ý trả lời</h3>
            <p>{answer.reply}</p>
            {answer.cardNotes && (
              <ul className="follow-up-cards" aria-label="Gợi ý từ ba lá đã lật">
                {answer.cardNotes.map((note) => (
                  <li key={note.id}>
                    <h4>{note.name} · {note.direction}</h4>
                    <span>{note.position}</span>
                    <p>{note.text}</p>
                  </li>
                ))}
              </ul>
            )}
            {answer.reflection && <p>{answer.reflection}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
