import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { followUpHistoryAnswerLimit, followUpHistoryLimit, followUpQuestionLimit, requestFollowUp } from "@/lib/follow-up";
import type { FollowUpTurn } from "@/lib/follow-up";
import { drawClarifier } from "@/lib/readings";
import type { DrawnCard, Reading } from "@/lib/readings";
import { answerFollowUp, withGeneratedAnswer } from "./follow-up-answer";
import type { Clarification, FollowUpAnswer } from "./follow-up-answer";
import type { QuestionConcern } from "./question-guidance";

type ClarifierState =
  | { step: "idle" }
  | { step: "drawing" | "failed" | "expired"; intent: Clarification }
  | { step: "drawn"; intent: Clarification; card: DrawnCard };

type PendingFollowUp = { controller: AbortController; fallback: FollowUpAnswer };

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

export function ReadingFollowUp({ reading, concern, selected, geminiAvailable }: {
  reading: Reading;
  concern?: QuestionConcern;
  selected: DrawnCard | null;
  geminiAvailable: boolean;
}) {
  const questionDraft = useRef<HTMLTextAreaElement>(null);
  const answerHeading = useRef<HTMLHeadingElement>(null);
  const clarifierArea = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const pendingFollowUp = useRef<PendingFollowUp | null>(null);
  const conversation = useRef<FollowUpTurn[]>([]);
  const [answer, setAnswer] = useState<FollowUpAnswer | null>(null);
  const [clarifier, setClarifier] = useState<ClarifierState>({ step: "idle" });
  const [useGemini, setUseGemini] = useState(false);
  const [replyStatus, setReplyStatus] = useState<"idle" | "generating" | "fallback">("idle");

  useEffect(() => {
    const draft = questionDraft.current;
    function clearConversation() {
      if (draft) draft.value = "";
      conversation.current = [];
      pendingFollowUp.current?.controller.abort();
      pendingFollowUp.current = null;
    }
    function leavePage() {
      clearConversation();
      setAnswer(null);
      setUseGemini(false);
      setReplyStatus("idle");
    }
    window.addEventListener("pagehide", leavePage);
    return () => {
      window.removeEventListener("pagehide", leavePage);
      clearConversation();
      pending.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (answer) answerHeading.current?.scrollIntoView({ block: "nearest" });
  }, [answer]);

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
    if (useGemini && question.length > followUpQuestionLimit) {
      draft.setCustomValidity(`Câu hỏi gửi Gemini chỉ dài tối đa ${followUpQuestionLimit} ký tự.`);
      draft.reportValidity();
      return;
    }
    draft.value = "";

    const openedCard = clarifier.step === "drawn" ? clarifier.card : undefined;
    const fallback = answerFollowUp(question, reading, concern, selected, answer ?? undefined, openedCard);
    if (useGemini) {
      void askGemini(question, fallback, openedCard);
    } else {
      setReplyStatus("idle");
      setAnswer(fallback);
    }
  }

  async function askGemini(question: string, fallback: FollowUpAnswer, openedCard?: DrawnCard) {
    const controller = new AbortController();
    pendingFollowUp.current = { controller, fallback };
    setReplyStatus("generating");

    let result = fallback;
    let status: "idle" | "fallback" = "idle";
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
      status = "fallback";
    } finally {
      if (pendingFollowUp.current?.controller === controller) pendingFollowUp.current = null;
    }
    if (controller.signal.aborted) return;

    conversation.current = [...conversation.current, { question, answer: previousAnswerText(result) }].slice(-followUpHistoryLimit);
    setAnswer(result);
    setReplyStatus(status);
  }

  function setGeminiMode(enabled: boolean) {
    questionDraft.current?.setCustomValidity("");
    if (!enabled) {
      const request = pendingFollowUp.current;
      request?.controller.abort();
      pendingFollowUp.current = null;
      conversation.current = [];
      if (request) setAnswer(request.fallback);
      setReplyStatus("idle");
    }
    setUseGemini(enabled);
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

  const offer = clarifier.step === "idle" ? answer?.clarification : clarifier.intent;
  const replying = replyStatus === "generating";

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
          readOnly={replying}
          maxLength={useGemini ? followUpQuestionLimit : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={useGemini ? "follow-up-privacy gemini-privacy" : "follow-up-privacy"}
          placeholder="Mình vẫn nhớ người ấy quá…"
          enterKeyHint="send"
          onKeyDown={sendWithEnter}
          onInput={(event) => event.currentTarget.setCustomValidity("")}
        />
        <p className="form-note" id="follow-up-privacy">
          {useGemini ? "Bạn có thể tâm sự hoặc hỏi thêm về những lá đã lật."
            : "Bạn có thể tâm sự hoặc hỏi cụ thể hơn. Nội dung được xử lý ngay trong trình duyệt."}
        </p>
        {geminiAvailable && (
          <div className="follow-up-opt-in">
            <label className="form-label">
              <input type="checkbox" checked={useGemini} aria-describedby="gemini-privacy"
                onChange={(event) => setGeminiMode(event.currentTarget.checked)} />
              Dùng Gemini để hỏi sâu hơn
            </label>
            <p className="form-note" id="gemini-privacy">
              Khi bật, câu hỏi ở đây, tối đa ba lượt hỏi đáp gần nhất ở chế độ này và các lá đã lật được gửi tới Google Gemini.
              Bạn có thể bỏ tên thật và thông tin nhận dạng trước khi gửi.
            </p>
          </div>
        )}
        <button className="button button-outline" type="submit" disabled={replying}>
          {replying ? "Đang soạn gợi ý…" : useGemini ? "Hỏi Gemini" : "Xem gợi ý trả lời"}
        </button>
      </form>
      {replyStatus === "fallback" && <p className="form-note" role="status">Gemini tạm thời chưa sẵn sàng. Dưới đây là gợi ý từ bộ bài trên thiết bị.</p>}
      <div aria-live="polite" aria-atomic="true" aria-busy={replying}>
        {answer && (
          <div className="follow-up-answer">
            <h3 ref={answerHeading}>Gợi ý trả lời</h3>
            <p>{answer.reply}</p>
            {!!answer.cardNotes?.length && (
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
            {answer.clarifierNote && (
              <div className="follow-up-detail">
                <h4>{answer.clarifierNote.position} · {answer.clarifierNote.name} · {answer.clarifierNote.direction}</h4>
                <p>{answer.clarifierNote.text}</p>
              </div>
            )}
            {answer.connection && (
              <div className="follow-up-detail">
                <h4>Đọc ba lá cùng nhau</h4>
                <p>{answer.connection}</p>
              </div>
            )}
            {answer.steps && (
              <div className="follow-up-detail">
                <h4>Việc bạn có thể thử hôm nay</h4>
                <ol>
                  {answer.steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
              </div>
            )}
            {answer.reflection && <p className="follow-up-reflection">{answer.reflection}</p>}
          </div>
        )}
      </div>
      {offer && (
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
            <button className="button button-outline" type="button" disabled={clarifier.step === "drawing" || replying}
              onClick={() => void revealClarifier(offer)}>
              {clarifier.step === "drawing" ? "Đang rút lá…" : clarifier.step === "failed" ? "Thử rút lại" : "Rút 1 lá làm rõ"}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
