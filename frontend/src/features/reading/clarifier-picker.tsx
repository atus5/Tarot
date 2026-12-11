import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { clarifierFanSize, readingCardBack } from "@/lib/readings";
import type { DrawnCard } from "@/lib/readings";
import type { Clarification } from "./follow-up-answer";
import styles from "./clarifier-picker.module.css";

export type PickRound = {
  count: number;
  slots: number[];
  intent?: Clarification;
} & (
  | { phase: "choosing" | "saving" | "failed" | "expired" | "conflict" }
  | { phase: "revealing"; cards: DrawnCard[] }
  | { phase: "details"; cards: DrawnCard[] }
);

const faceUpHoldMs = 2000;
const direction = (card: DrawnCard) => card.orientation === "REVERSED" ? "ngược" : "xuôi";

export function ClarifierPicker({ round, used, onPick, onRetry, onBack, onViewed }: {
  round: Exclude<PickRound, { phase: "details" }>;
  used: number[];
  onPick: (slot: number) => void;
  onRetry: () => void;
  onBack: () => void;
  onViewed: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const fan = useRef<HTMLDivElement>(null);
  const [artwork, setArtwork] = useState<Record<string, "ready" | "failed">>({});
  const [faceUp, setFaceUp] = useState(false);
  const [shuffling, setShuffling] = useState(() =>
    round.phase === "choosing" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    heading.current?.focus();
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finish = () => setShuffling(false);
    const changed = () => { if (media.matches) finish(); };
    const timer = window.setTimeout(finish, 1020);
    media.addEventListener("change", changed);
    return () => { window.clearTimeout(timer); media.removeEventListener("change", changed); };
  }, []);

  const revealing = round.phase === "revealing";
  const readyToTurn = revealing && round.cards.every((card) => artwork[card.id]);
  useEffect(() => {
    if (!readyToTurn || !fan.current) return;
    let active = true;
    const turns = Array.from(fan.current.querySelectorAll('[data-face="turning"]'))
      .flatMap((element) => element.getAnimations());
    // Reduced motion has no running turns. A preference change can also cancel one mid-flip.
    void Promise.allSettled(turns.map((turn) => turn.finished)).then(() => {
      if (active) setFaceUp(true);
    });
    return () => { active = false; };
  }, [readyToTurn]);

  useEffect(() => {
    if (!faceUp) return;
    let timer: number | undefined;
    let remaining = faceUpHoldMs;
    let started = 0;
    function updateVisibility() {
      if (timer !== undefined) {
        window.clearTimeout(timer);
        remaining -= performance.now() - started;
        timer = undefined;
      }
      if (!document.hidden) {
        started = performance.now();
        timer = window.setTimeout(onViewed, Math.max(0, remaining));
      }
    }
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, [faceUp, onViewed]);

  function settleArtwork(id: string, state: "ready" | "failed") {
    setArtwork((current) => current[id] === state ? current : { ...current, [id]: state });
  }

  const choosing = round.phase === "choosing";
  const busy = round.phase === "saving" || revealing;
  const messages = {
    choosing: shuffling ? "Đang tráo bài…" : `Đã chọn ${round.slots.length}/${round.count} lá. ${round.slots.length ? "Chọn lá tiếp theo hoặc chạm lại để bỏ chọn." : "Chạm vào lá úp bạn muốn bốc."}`,
    saving: "Đang mở những lá bạn vừa chọn…",
    revealing: "Đang lật bài…",
    failed: "Bàn bài chưa phản hồi. Bạn có thể thử lại đúng các vị trí vừa chọn.",
    expired: "Lượt trải đã hết hiệu lực bốc thêm. Bạn vẫn có thể xem các lá đã lật.",
    conflict: "Lựa chọn trên bàn đã thay đổi. Bạn vẫn có thể hỏi về những lá đã mở.",
  };
  return (
    <section className={`reading-surface ${styles.panel}`} aria-labelledby="follow-up-title"
      data-count={round.count} style={{ "--pick-count": round.count } as CSSProperties}>
      <h1 id="follow-up-title" className="display-title" tabIndex={-1} ref={heading}>
        {revealing ? "Lá bạn vừa bốc" : `Chọn ${round.count} lá làm rõ`}
      </h1>
      <div className={styles.fan} ref={fan} data-shuffling={shuffling} data-revealing={revealing}>
        {Array.from({ length: clarifierFanSize }, (_, index) => {
          const slot = index + 1;
          const picked = round.slots.indexOf(slot);
          const unavailable = picked < 0 && used.includes(slot);
          const card = revealing && picked >= 0 ? round.cards[picked] : undefined;
          const face = card && readyToTurn ? (faceUp ? "up" : "turning") : "down";
          return (
            <button className={styles.slot} type="button" key={slot}
              style={{
                "--offset": index - (clarifierFanSize - 1) / 2,
                "--packet": index % 2 ? 1 : -1,
                "--pick-offset": picked - (round.count - 1) / 2,
                "--order": Math.max(0, picked),
              } as CSSProperties}
              disabled={unavailable || !choosing || shuffling} aria-pressed={picked >= 0}
              aria-label={card && faceUp ? `Vị trí ${slot}, ${card.nameVi}, chiều ${direction(card)}`
                : `Vị trí ${slot}${unavailable ? ", đã bốc trước đó" : picked >= 0 ? ", đã chọn" : ""}`}
              data-used={unavailable} onClick={() => onPick(slot)}>
              <span className={styles.back} aria-hidden="true">
                <span className={styles.turner} data-face={face}>
                  <span className="card-side card-back">
                    <Image src={readingCardBack} alt="" fill unoptimized loading="eager" draggable={false} />
                  </span>
                  {card && (
                    <span className={`card-side card-front ${styles.front}`}>
                      {artwork[card.id] === "failed" ? <span className="card-fallback">{card.nameVi}</span> : (
                        <Image src={card.imagePath} alt="" fill unoptimized loading="eager" draggable={false}
                          className={card.orientation === "REVERSED" ? "card-art-reversed" : undefined}
                          onLoad={() => settleArtwork(card.id, "ready")} onError={() => settleArtwork(card.id, "failed")} />
                      )}
                    </span>
                  )}
                </span>
                {picked >= 0 && !revealing && <span className={styles.mark}>{picked + 1}</span>}
              </span>
            </button>
          );
        })}
      </div>
      <div className={styles.status} role="status" aria-atomic="true">
        {revealing && faceUp ? (
          <ul className={styles.captions}>
            {round.cards.map((card) => (
              <li key={card.id}><strong>{card.nameVi}</strong> <span>{direction(card)}</span></li>
            ))}
          </ul>
        ) : messages[round.phase]}
      </div>
      {!busy && <div className={styles.actions}>
        {round.phase === "failed" && <button className="button button-gold" type="button" onClick={onRetry}>Thử mở lại</button>}
        <button className="button button-outline" type="button" onClick={onBack}>Quay lại trò chuyện</button>
      </div>}
    </section>
  );
}

export function ClarifierReveal({ cards, anchor, intent, onContinue }: {
  cards: DrawnCard[];
  anchor?: DrawnCard;
  intent?: Clarification;
  onContinue: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return (
    <section className={`reading-surface ${styles.panel} ${styles.details}`} aria-labelledby="follow-up-title">
      <h1 id="follow-up-title" className="display-title" tabIndex={-1} ref={heading}>Lá làm rõ của bạn</h1>
      {anchor && <p className="clarifier-connection">Đọc cùng <strong>{anchor.nameVi}</strong> ở vị trí “{anchor.position}”.</p>}
      <ol className={styles.results}>
        {cards.map((card, index) => {
          const reversed = card.orientation === "REVERSED";
          const [meaning, takeaway] = card.interpretation.split("\n\n");
          return (
            <li className="clarifier-card" key={card.id} style={{ "--order": index } as CSSProperties}>
              <Image src={card.imagePath} alt="" width={96} height={160} unoptimized
                className={reversed ? "clarifier-image card-art-reversed" : "clarifier-image"} />
              <h2>{card.nameVi} <small>· {reversed ? "Chiều ngược" : "Chiều xuôi"}</small></h2>
              <div><p>{meaning}</p><p>{(intent?.concern === "moving-on" ? card.followUp?.movingOn : undefined) ?? takeaway}</p></div>
            </li>
          );
        })}
      </ol>
      <div className={styles.actions}><button className="button button-gold" type="button" onClick={onContinue}>Trò chuyện tiếp</button></div>
    </section>
  );
}
