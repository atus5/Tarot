import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { topicLabels } from "@/lib/readings";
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

export function ReadingTable({ reading, concern, remoteFollowUpAvailable, showFollowUpResult, onFollowUpResultChange }: {
  reading: Reading;
  concern?: QuestionConcern;
  remoteFollowUpAvailable: boolean;
  showFollowUpResult: boolean;
  onFollowUpResultChange: (show: boolean) => void;
}) {
  const [{ revealed, selected }, setOpen] = useState<OpenCards>({ revealed: [], selected: null });
  const [screen, setScreen] = useState<"table" | "turn" | "summary" | "review">("table");
  const screenHeading = useRef<HTMLHeadingElement>(null);
  const allOpen = revealed.length === reading.cards.length;
  const lastCardFlipping = allOpen && screen === "table";
  const turning = screen === "turn";
  const showSummary = screen === "summary" && !showFollowUpResult;
  const active = selected === null ? null : reading.cards[selected];
  const guidance = showSummary ? guidanceForQuestion(reading, concern) : undefined;

  useEffect(() => {
    if (!lastCardFlipping && !turning) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nextScreen = lastCardFlipping && !reduced ? "turn" : "summary";
    const delay = reduced ? 0 : lastCardFlipping ? 1000 : 500;
    // Finish each step even if the browser cancels its transition or animation event.
    const timer = window.setTimeout(() => {
      setScreen((previous) => previous === screen ? nextScreen : previous);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [lastCardFlipping, screen, turning]);

  useEffect(() => {
    if (screen !== "summary" && screen !== "review") return;
    screenHeading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [screen]);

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

  const table = screen !== "summary" && (
    <div className={turning ? "reading-table-turn" : undefined} onAnimationEnd={(event) => {
      if (turning && event.target === event.currentTarget) setScreen("summary");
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
            onFlipEnd={lastCardFlipping && index === revealed.at(-1) ? () => setScreen("turn") : undefined}
          />
        ))}
      </ol>

      <div className="table-actions">
        {screen === "review" ? (
          <button className="button button-gold" type="button" onClick={() => setScreen("summary")}>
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
    <div className={showSummary ? "reading-summary-arrival" : undefined}>
      {table}
      {showSummary && (
        <>
          <button className="exit-button follow-up-back" type="button" onClick={() => setScreen("review")}>
            <span aria-hidden="true">←</span> Xem lại ba lá
          </button>
          <section className="reading-surface reading-result" aria-labelledby="reading-title">
            <h1 className="display-title reading-summary-title" id="reading-title" tabIndex={-1} ref={screenHeading}>
              Tổng kết ba lá
            </h1>
            <ul className="reading-summary">
              {reading.summary.split("\n\n").map((item) => {
                const [label, takeaway] = item.split("\n");
                return <li key={label}><h3>{label}</h3><p>{takeaway}</p></li>;
              })}
            </ul>
            {guidance && (
              <div className="reading-guidance">
                <h3>Gợi ý sau trải bài</h3>
                {guidance.split("\n\n").map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </div>
            )}
          </section>
        </>
      )}
      {allOpen && <ReadingFollowUp reading={reading} concern={concern} selected={active} remoteFollowUpAvailable={remoteFollowUpAvailable}
        showForm={showSummary} showResult={showFollowUpResult} onResultChange={onFollowUpResultChange} />}
    </div>
  );
}
