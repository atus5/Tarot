import Image from "next/image";
import type { DrawnCard, Reading } from "@/lib/readings";
import type { FollowUpAnswer } from "./follow-up-answer";

type ResultCard = Pick<DrawnCard, "id" | "nameVi" | "position" | "orientation" | "imagePath"> & {
  meaning: string;
};

export type FollowUpResult = {
  reply: string;
  explanation?: string[];
  cards: ResultCard[];
  connection?: string;
  steps?: string[];
  reflection?: string;
  onDevice: boolean;
};

export function makeFollowUpResult(
  answer: FollowUpAnswer,
  reading: Reading,
  clarifier: DrawnCard | undefined,
  onDevice: boolean,
): FollowUpResult {
  // An empty list from the answer explicitly leaves the cards out of an urgent support reply.
  const opened = clarifier ? [...reading.cards, clarifier] : reading.cards;
  const cards = answer.cardNotes?.length === 0 ? [] : opened.map((card) => {
    const { id, nameVi, position, orientation, imagePath } = card;
    const note = answer.cardNotes?.find((entry) => entry.id === id) ?? (clarifier?.id === id ? answer.clarifierNote : undefined);
    const meaning = note?.text ?? (answer.concern === "moving-on" ? card.followUp?.movingOn : undefined)
      ?? card.interpretation.split("\n\n")[0];
    return { id, nameVi, position, orientation, imagePath, meaning };
  });
  return { reply: answer.reply, explanation: answer.explanation, cards, connection: answer.connection,
    steps: answer.steps, reflection: answer.reflection, onDevice };
}

export function FollowUpResultBody({ result }: { result: FollowUpResult }) {
  return (
    <div className="follow-up-result-body">
      {result.onDevice && <p className="follow-up-result-label">Gợi ý từ bộ bài trên thiết bị</p>}
      <p className="follow-up-result-lead">{result.reply}</p>
      {!!result.explanation?.length && (
        <section className="follow-up-result-section follow-up-result-explanation" aria-labelledby="follow-up-explanation-title">
          <h2 id="follow-up-explanation-title">Hiểu rõ hơn chuyện của bạn</h2>
          {result.explanation.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </section>
      )}
      {result.cards.length > 0 && (
        <section className="follow-up-result-section" aria-labelledby="follow-up-cards-title">
          <h2 id="follow-up-cards-title">Các lá đã lật</h2>
          <ul className="follow-up-result-cards">
            {result.cards.map((card) => (
              <li key={card.id} className="follow-up-result-card">
                <div className="follow-up-result-art">
                  <Image src={card.imagePath} alt="" fill unoptimized sizes="(max-width: 480px) 55px, 96px"
                    className={card.orientation === "REVERSED" ? "card-art-reversed" : undefined} />
                </div>
                <div>
                  <p className="follow-up-result-position">{card.position}</p>
                  <h3>{card.nameVi}</h3>
                  <span className="follow-up-result-direction">
                    {card.orientation === "REVERSED" ? "Chiều ngược" : "Chiều xuôi"}
                  </span>
                </div>
                <p className="follow-up-result-meaning">{card.meaning}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {result.connection && (
        <section className="follow-up-result-section">
          <h2>Đọc các lá cùng nhau</h2>
          <p>{result.connection}</p>
        </section>
      )}
      {!!result.steps?.length && (
        <section className="follow-up-result-section">
          <h2>Việc bạn có thể thử hôm nay</h2>
          <ol className="follow-up-result-steps">
            {result.steps.map((step, index) => <li key={index}>{step}</li>)}
          </ol>
        </section>
      )}
      {result.reflection && <p className="follow-up-result-reflection">{result.reflection}</p>}
    </div>
  );
}
