import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { readingCardBack, readingSpreads, topicLabels } from "@/lib/readings";
import type { DrawnCard, Reading } from "@/lib/readings";
import { readingPaths } from "./checkpoints";
import type { ReadingCheckpoint } from "./checkpoints";
import { guidanceForQuestion } from "./question-guidance";
import type { QuestionConcern } from "./question-guidance";
import { ReadingFollowUp } from "./reading-follow-up";

type OpenCards = {
  revealOrder: number[];
  simultaneousFrom?: number;
  selected: number | null;
};

function orientationLabel(card: DrawnCard) {
  return card.orientation === "REVERSED" ? "Chiều ngược" : "Chiều xuôi";
}

function CardTile({
  card, revealLabel, selected, onChoose, onFlipEnd,
}: {
  card: DrawnCard;
  revealLabel?: string;
  selected: boolean;
  onChoose: () => void;
  onFlipEnd?: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const revealed = revealLabel !== undefined;

  return (
    <li className="tarot-slot">
      <button
        type="button"
        className="tarot-card"
        aria-label={revealed ? `${card.position}, ${card.nameVi}, ${orientationLabel(card)}, ${revealLabel}` : card.position}
        aria-pressed={revealed ? selected : undefined}
        aria-controls="reading-result"
        onClick={onChoose}
      >
        <span className="tarot-card-visual" aria-hidden="true">
          <span className="card-float">
            <span className={revealed ? "card-inner card-inner-open" : "card-inner"} onTransitionEnd={(event) => {
              if (event.target === event.currentTarget && event.propertyName === "transform") onFlipEnd?.();
            }}>
              <span className="card-side card-back">
                <Image src={readingCardBack} alt="" fill unoptimized loading="eager" />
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
        </span>
        <span className="slot-label" aria-hidden="true">{card.position}</span>
        <span className="reveal-tag" data-open={revealed} aria-hidden="true">{revealLabel ?? "Lật lá"}</span>
      </button>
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
  const [{ revealOrder, simultaneousFrom, selected }, setOpen] = useState<OpenCards>({ revealOrder: [], selected: null });
  const [flip, setFlip] = useState<"revealing" | "turning" | "finished">("revealing");
  const screenHeading = useRef<HTMLHeadingElement>(null);
  const { count, name, tableTitle } = readingSpreads[reading.spread];
  const allOpen = revealOrder.length === count;
  const revealLabels = new Map(revealOrder.map((slot, index) => {
    const simultaneous = simultaneousFrom !== undefined && index >= simultaneousFrom;
    return [slot, count === 1 ? "Đã lật" : simultaneous ? "Lật cùng lúc" : `Lật thứ ${index + 1}`];
  }));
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
    setOpen((previous) => {
      if (previous.selected === index) return previous;
      return {
        ...previous,
        revealOrder: previous.revealOrder.includes(index) ? previous.revealOrder : [...previous.revealOrder, index],
        selected: index,
      };
    });
  }

  function revealNext() {
    setOpen((previous) => {
      const nextIndex = reading.cards.findIndex((_, index) => !previous.revealOrder.includes(index));
      if (nextIndex < 0) return previous;
      return { revealOrder: [...previous.revealOrder, nextIndex], selected: nextIndex };
    });
  }

  function revealAll() {
    setOpen((previous) => {
      const hidden = reading.cards.map((_, index) => index).filter((index) => !previous.revealOrder.includes(index));
      const lastHiddenIndex = hidden.at(-1);
      if (lastHiddenIndex === undefined) return previous;
      return {
        revealOrder: [...previous.revealOrder, ...hidden],
        simultaneousFrom: hidden.length > 1 ? previous.revealOrder.length : undefined,
        selected: lastHiddenIndex,
      };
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
          {reading.spread === "THREE" ? topicLabels[reading.topic] : `${name} · ${topicLabels[reading.topic]}`}
          <span aria-hidden="true">✦</span>
        </p>
        <h1 className="display-title reading-title" id="reading-title" tabIndex={-1} ref={screenHeading}>
          {tableTitle}
        </h1>
        <p id="reading-table-instructions">
          {allOpen ? "Chọn lá để xem lại lời giải." : count === 1 ? "Chọn lá úp để xem lời giải."
            : "Bài đã được chia sẵn. Chọn các lá úp theo thứ tự bạn muốn."}
        </p>
      </header>
      <ol className="tarot-grid" data-card-count={count} aria-describedby="reading-table-instructions">
        {reading.cards.map((card, index) => (
          <CardTile
            key={card.id}
            card={card}
            revealLabel={revealLabels.get(index)}
            selected={selected === index}
            onChoose={() => choose(index)}
            onFlipEnd={lastCardFlipping && index === revealOrder.at(-1) ? () => setFlip("turning") : undefined}
          />
        ))}
      </ol>

      <div className="table-actions">
        {flip === "finished" ? (
          <button className="button button-gold" type="button" onClick={() => onCheckpointChange("summary")}>
            Về tổng kết <span aria-hidden="true">→</span>
          </button>
        ) : (
          <div className="table-reveal-actions">
            <button type="button" className={`button ${count === 1 ? "button-gold" : "button-outline"} flip-button`}
              onClick={revealNext} aria-controls="reading-result" aria-disabled={allOpen}>
              {count === 1 && <span aria-hidden="true" className="button-star">✦</span>}
              {allOpen ? `Đã lật ${count}/${count} lá` : count === 1 ? "Lật lá bài"
                : revealOrder.length ? "Lật lá tiếp theo" : "Lật lá đầu tiên"}
            </button>
            {count > 1 && (
              <button type="button" className="button button-outline" onClick={revealAll}
                aria-controls="reading-result" aria-disabled={allOpen}>
                Lật tất cả
              </button>
            )}
          </div>
        )}
        <p className="flip-progress">
          <span aria-hidden="true" className="progress-dots">
            {reading.cards.map((card, index) => (
              <span key={card.id} data-revealed={revealLabels.has(index)} />
            ))}
          </span>
          <span>{revealOrder.length}/{count} lá đã lật</span>
        </p>
      </div>

      <p role="status" className="sr-only">
        {active ? `${revealOrder.length} lá đã lật. ${active.position}, ${active.nameVi}, ${orientationLabel(active)}.` : ""}
        {(lastCardFlipping || turning) && " Đang mở tổng kết lượt trải."}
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
            <span aria-hidden="true">←</span> {count === 1 ? "Xem lại lá bài" : count === 3 ? "Xem lại ba lá" : `Xem lại ${count} lá`}
          </button>
          <section className="reading-surface reading-result" aria-labelledby="reading-title">
            <h1 className="display-title reading-summary-title" id="reading-title" tabIndex={-1} ref={screenHeading}>
              {reading.spread === "THREE" ? "Tổng kết ba lá" : `Tổng kết · ${name}`}
            </h1>
            <ol className="reading-summary" data-card-count={count}>
              {reading.cards.map((card, index) => (
                <li key={card.id}>
                  <div className="reading-summary-card">
                    <div className="reading-summary-art">
                      <Image src={card.imagePath} alt="" fill unoptimized
                        className={card.orientation === "REVERSED" ? "card-art card-art-reversed" : "card-art"} />
                    </div>
                    <div>
                      <p className="reading-summary-position">{card.position}</p>
                      <h3>{card.nameVi}</h3>
                      <p className="reading-summary-direction">{orientationLabel(card)}</p>
                      {count > 1 && <span className="reveal-tag" data-open="true">{revealLabels.get(index)}</span>}
                    </div>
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
