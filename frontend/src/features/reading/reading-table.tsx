import Image from "next/image";
import { useState } from "react";
import type { DrawnCard, Reading } from "@/lib/readings";
import { guidanceForQuestion } from "./question-guidance";
import type { QuestionConcern } from "./question-guidance";
import { ReadingFollowUp } from "./reading-follow-up";

type OpenCards = {
  revealed: number[];
  selected: number | null;
};

function orientationLabel(card: DrawnCard) {
  return card.orientation === "REVERSED" ? "Chiều ngược" : "Chiều xuôi";
}

function CardTile({
  card, revealed, selected, onChoose,
}: {
  card: DrawnCard;
  revealed: boolean;
  selected: boolean;
  onChoose: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <li className="tarot-slot">
      <button
        type="button"
        className="tarot-card"
        aria-label={revealed ? `${card.position}, ${card.nameVi}, ${orientationLabel(card)}` : card.position}
        aria-pressed={revealed ? selected : undefined}
        aria-controls="reading-result"
        onClick={onChoose}
      >
        <span className="card-float" aria-hidden="true">
          <span className={revealed ? "card-inner card-inner-open" : "card-inner"}>
            <span className="card-side card-back">
              <Image src="/cards/back.webp" alt="" fill unoptimized loading="eager" />
            </span>
            <span className="card-side card-front">
              {revealed && (
                imageFailed ? (
                  <span className="card-fallback">{card.nameVi}</span>
                ) : (
                  <Image
                    src={card.imagePath}
                    alt=""
                    fill
                    unoptimized
                    loading="eager"
                    className={card.orientation === "REVERSED" ? "card-art card-art-reversed" : "card-art"}
                    onError={() => setImageFailed(true)}
                  />
                )
              )}
            </span>
          </span>
        </span>
      </button>
      <span className="slot-label" aria-hidden="true">{card.position}</span>
    </li>
  );
}

export function ReadingTable({ reading, concern, geminiAvailable }: {
  reading: Reading;
  concern?: QuestionConcern;
  geminiAvailable: boolean;
}) {
  const [{ revealed, selected }, setOpen] = useState<OpenCards>({ revealed: [], selected: null });
  const allOpen = revealed.length === reading.cards.length;
  const active = selected === null ? null : reading.cards[selected];
  const guidance = allOpen ? guidanceForQuestion(reading, concern) : undefined;

  function choose(index: number) {
    setOpen((previous) => ({
      revealed: previous.revealed.includes(index) ? previous.revealed : [...previous.revealed, index],
      selected: index,
    }));
  }

  function revealNext() {
    setOpen((previous) => {
      const nextIndex = reading.cards.findIndex((_, index) => !previous.revealed.includes(index));
      if (nextIndex < 0) return previous;
      return { revealed: [...previous.revealed, nextIndex], selected: nextIndex };
    });
  }

  return (
    <>
      <ol className="tarot-grid">
        {reading.cards.map((card, index) => (
          <CardTile
            key={card.id}
            card={card}
            revealed={revealed.includes(index)}
            selected={selected === index}
            onChoose={() => choose(index)}
          />
        ))}
      </ol>

      <div className="table-actions">
        <button
          type="button"
          className="button button-gold flip-button"
          onClick={revealNext}
          aria-controls="reading-result"
          aria-disabled={allOpen}
        >
          <span aria-hidden="true" className="button-star">✦</span>
          {allOpen ? "Đã lật đủ 3 lá" : revealed.length ? "Lật lá tiếp theo" : "Lật lá đầu tiên"}
        </button>
        <p className="flip-progress">
          <span aria-hidden="true" className="progress-dots">
            {reading.cards.map((card, index) => (
              <span key={card.id} data-revealed={revealed.includes(index)} />
            ))}
          </span>
          <span>{revealed.length}/{reading.cards.length} lá đã lật</span>
        </p>
      </div>

      <p role="status" className="sr-only">
        {active ? `${revealed.length} lá đã lật. ${active.position}, ${active.nameVi}, ${orientationLabel(active)}.` : ""}
        {allOpen && " Tổng kết ba lá ở bên dưới."}
      </p>
      <section className="reading-surface reading-result" id="reading-result" aria-labelledby="result-title">
        {active && <p className="eyebrow result-position">{active.position}</p>}
        <h2 id="result-title">{active?.nameVi ?? "Lời giải"}</h2>
        {active ? (
          <>
            <p className="orientation-label">
              <span aria-hidden="true">{active.orientation === "REVERSED" ? "↓" : "↑"}</span>
              {orientationLabel(active)}
            </p>
            <div className="interpretation">
              {active.interpretation.split("\n\n").map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
          </>
        ) : (
          <p className="result-empty">Khi bạn lật lá đầu tiên, lời giải sẽ hiện ở đây.</p>
        )}
      </section>
      {allOpen && (
        <section className="reading-surface reading-result" aria-labelledby="summary-title">
          <h2 id="summary-title">Tổng kết ba lá</h2>
          <ul className="reading-summary">
            {reading.summary.split("\n\n").map((item) => {
              const [label, takeaway] = item.split("\n");
              return <li key={label}><h3>{label}</h3><p>{takeaway}</p></li>;
            })}
          </ul>
          {guidance && (
            <div className="reading-guidance">
              <h3>Gợi ý sau trải bài</h3>
              <p>{guidance}</p>
            </div>
          )}
        </section>
      )}
      {allOpen && <ReadingFollowUp reading={reading} concern={concern} selected={active} geminiAvailable={geminiAvailable} />}
    </>
  );
}
