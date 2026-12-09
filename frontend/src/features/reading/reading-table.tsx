import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { topicLabels } from "@/lib/readings";
import type { DrawnCard, Reading } from "@/lib/readings";
import { readingPaths } from "./checkpoints";
import type { ReadingCheckpoint } from "./checkpoints";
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
  card, revealed, selected, onChoose, onFlipEnd,
}: {
  card: DrawnCard;
  revealed: boolean;
  selected: boolean;
  onChoose: () => void;
  onFlipEnd?: () => void;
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
          <span className={revealed ? "card-inner card-inner-open" : "card-inner"} onTransitionEnd={(event) => {
            if (event.target === event.currentTarget && event.propertyName === "transform") onFlipEnd?.();
          }}>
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

export function ReadingTable({ reading, concern, remoteFollowUpAvailable, checkpoint, onCheckpointChange }: {
  reading: Reading;
  concern?: QuestionConcern;
  remoteFollowUpAvailable: boolean;
  checkpoint: ReadingCheckpoint;
  onCheckpointChange: (checkpoint: ReadingCheckpoint) => void;
}) {
  const [{ revealed, selected }, setOpen] = useState<OpenCards>({ revealed: [], selected: null });
  const [flip, setFlip] = useState<"revealing" | "turning" | "finished">("revealing");
  const screenHeading = useRef<HTMLHeadingElement>(null);
  const allOpen = revealed.length === reading.cards.length;
  const showCards = checkpoint === "cards";
  const lastCardFlipping = showCards && allOpen && flip === "revealing";
  const turning = showCards && flip === "turning";
  const showSummary = checkpoint === "summary";
  const active = selected === null ? null : reading.cards[selected];
  const guidance = showSummary ? guidanceForQuestion(reading, concern) : undefined;
  const takeaways = reading.summary.split("\n\n").map((item) => item.split("\n")[1]);

  const finishTurn = useCallback(() => {
    if (window.location.pathname !== readingPaths.cards) return;
    setFlip("finished");
    onCheckpointChange("summary");
  }, [onCheckpointChange]);

  useEffect(() => {
    if (!lastCardFlipping && !turning) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = reduced ? 0 : lastCardFlipping ? 1000 : 500;
    // Finish each step even if the browser cancels its transition or animation event.
    const timer = window.setTimeout(() => {
      if (turning || reduced) finishTurn();
      else setFlip("turning");
    }, delay);
    return () => window.clearTimeout(timer);
  }, [finishTurn, lastCardFlipping, turning]);

  useEffect(() => {
    if (checkpoint !== "summary" && checkpoint !== "cards") return;
    screenHeading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [checkpoint]);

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

  const table = showCards && (
    <div className={turning ? "reading-table-turn" : "reading-checkpoint-arrival"} onAnimationEnd={(event) => {
      if (turning && event.target === event.currentTarget && event.animationName === "reading-table-turn") {
        finishTurn();
      }
    }}>
      <header className="reading-intro">
        <p className="eyebrow inline-flex items-center gap-3">
          <span aria-hidden="true">✦</span>
          {topicLabels[reading.topic]}
          <span aria-hidden="true">✦</span>
        </p>
        <h1 className="display-title reading-title" id="reading-title" tabIndex={-1} ref={screenHeading}>
          Ba lá dành cho bạn
        </h1>
        <p>{allOpen ? "Chọn một lá để xem lại lời giải." : "Chọn một lá bất kỳ hoặc lật lần lượt."}</p>
      </header>
      <ol className="tarot-grid">
        {reading.cards.map((card, index) => (
          <CardTile
            key={card.id}
            card={card}
            revealed={revealed.includes(index)}
            selected={selected === index}
            onChoose={() => choose(index)}
            onFlipEnd={lastCardFlipping && index === revealed.at(-1) ? () => setFlip("turning") : undefined}
          />
        ))}
      </ol>

      <div className="table-actions">
        {flip === "finished" ? (
          <button className="button button-gold" type="button" onClick={() => onCheckpointChange("summary")}>
            Về tổng kết <span aria-hidden="true">→</span>
          </button>
        ) : (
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
        )}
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
        {(lastCardFlipping || turning) && " Đang mở tổng kết ba lá."}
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
    </div>
  );

  return (
    <div>
      {table}
      {showSummary && (
        <div className="reading-checkpoint-arrival">
          <button className="exit-button follow-up-back" type="button" onClick={() => onCheckpointChange("cards")}>
            <span aria-hidden="true">←</span> Xem lại ba lá
          </button>
          <section className="reading-surface reading-result" aria-labelledby="reading-title">
            <h1 className="display-title reading-summary-title" id="reading-title" tabIndex={-1} ref={screenHeading}>
              Tổng kết ba lá
            </h1>
            <ol className="reading-summary">
              {reading.cards.map((card, index) => (
                <li key={card.id}>
                  <div className="reading-summary-card">
                    <div className="reading-summary-art">
                      <Image src={card.imagePath} alt="" fill unoptimized
                        className={card.orientation === "REVERSED" ? "card-art card-art-reversed" : "card-art"} />
                    </div>
                    <p className="reading-summary-position">{card.position}</p>
                    <h3>{card.nameVi}</h3>
                    <p className="reading-summary-direction">{orientationLabel(card)}</p>
                    <p className="reading-summary-takeaway">
                      {takeaways[index] ?? card.interpretation.split("\n\n")[0]}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            {guidance && (
              <div className="reading-guidance">
                <h2>Trải bài</h2>
                {guidance.split("\n\n").map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </div>
            )}
          </section>
          <div className="reading-summary-actions">
            <button className="button button-follow-up" type="button" onClick={() => onCheckpointChange("followUp")}>
              <span className="brand-mark follow-up-emblem" aria-hidden="true"><span /></span>
              Hỏi tiếp về lượt trải <span aria-hidden="true" className="button-arrow">→</span>
            </button>
          </div>
        </div>
      )}
      {allOpen && <ReadingFollowUp reading={reading} concern={concern} selected={active} remoteFollowUpAvailable={remoteFollowUpAvailable}
        checkpoint={checkpoint} onCheckpointChange={onCheckpointChange} />}
    </div>
  );
}
