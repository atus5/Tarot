import Image from "next/image";
import type { CSSProperties, FormEventHandler, RefObject } from "react";
import { readingCardBack, readingSpreadChoices, readingSpreads, topicLabels } from "@/lib/readings";
import type { ReadingSpread, ReadingTopic } from "@/lib/readings";
import styles from "./question-setup.module.css";

// The center card stays on top as the outer cards open to either side.
const fanCards = [
  { src: readingCardBack, slot: 0 },
  { src: "/art/noel-tarot-fir.webp", slot: -1 },
  { src: "/art/noel-tarot-snowflake.webp", slot: 1 },
  { src: readingCardBack, slot: -2 },
];

const topics = ["GENERAL", "LOVE", "WORK"] as const;
const topicCues = {
  GENERAL: {
    symbol: "✧",
    prompt: "Mình nên dành sức cho điều gì lúc này?",
    threeCardPreview: "Nhìn lại quá khứ, hiểu hiện tại và cân nhắc hướng đi sắp tới.",
  },
  LOVE: {
    symbol: "♡",
    prompt: "Làm sao để mình nói ra điều còn giữ trong lòng?",
    threeCardPreview: "Nhìn vào điều bạn mong muốn, điều cần làm rõ và bước tiếp theo trong tình cảm.",
  },
  WORK: {
    symbol: "",
    prompt: "Mình nên cân nhắc điều gì trước khi đổi việc?",
    threeCardPreview: "Tìm điểm tựa trong công việc, điều cần chú ý và hướng đi tiếp theo.",
  },
} satisfies Record<ReadingTopic, { symbol: string; prompt: string; threeCardPreview: string }>;

const spreadPreviews = readingSpreadChoices.flatMap((spread) =>
  spread === "THREE" ? topics.map((topic) => topicCues[topic].threeCardPreview) : [readingSpreads[spread].description]);

function CardFan({ count }: { count: number }) {
  return (
    <div className={styles.fan} aria-hidden="true">
      <span className={styles.starlight} />
      {fanCards.map(({ src, slot }, index) => {
        const visible = index < count;
        const offset = visible ? slot + (count % 2 === 0 ? 0.5 : 0) : 0;
        return (
          <Image key={slot} className={styles.fanCard} data-visible={visible}
            src={src} alt="" width={384} height={672} loading="eager" unoptimized draggable={false}
            style={{ "--offset": offset, "--rise": Math.abs(offset), zIndex: fanCards.length - index } as CSSProperties} />
        );
      })}
    </div>
  );
}

function SpreadGlyph({ count }: { count: number }) {
  return (
    <span className={styles.glyph} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className={styles.glyphCard}
          style={{ "--offset": index - (count - 1) / 2 } as CSSProperties} />
      ))}
    </span>
  );
}

type QuestionSetupProps = {
  spread: ReadingSpread;
  topic: ReadingTopic;
  onSpreadChange: (spread: ReadingSpread) => void;
  onTopicChange: (topic: ReadingTopic) => void;
  questionRef: RefObject<HTMLTextAreaElement | null>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  drawing: boolean;
};

export function QuestionSetup({
  spread, topic, onSpreadChange, onTopicChange, questionRef, onSubmit, drawing,
}: QuestionSetupProps) {
  const { count, description } = readingSpreads[spread];
  const preview = spread === "THREE" ? topicCues[topic].threeCardPreview : description;

  return (
    <div className={`reading-checkpoint-arrival ${styles.setup}`}>
      <header className={styles.scene}>
        <div className={styles.sceneHeading}>
          <p className={styles.eyebrow}><span aria-hidden="true">✦</span> Trải bài Tarot</p>
          <h1 id="reading-title" className={styles.title}>Bạn muốn hỏi <em>điều gì?</em></h1>
        </div>
        <CardFan count={count} />
        <div className={styles.caption}>
          {spreadPreviews.map((text) => (
            <p key={text} aria-hidden={text !== preview} id={text === preview ? "spread-description" : undefined}>{text}</p>
          ))}
        </div>
      </header>

      <form className={styles.form} onSubmit={onSubmit} autoComplete="off">
        <fieldset aria-describedby="spread-description">
          <legend className={styles.label}>Kiểu trải</legend>
          <div className={styles.choices}>
            {readingSpreadChoices.map((option) => (
              <label key={option} className={styles.spreadChoice}>
                <input className={styles.radio} type="radio" name="spread" value={option}
                  checked={spread === option} onChange={() => onSpreadChange(option)} />
                <SpreadGlyph count={readingSpreads[option].count} />
                <span>{readingSpreads[option].name}</span>
                <span className={styles.check} aria-hidden="true" />
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={styles.label}>Chủ đề</legend>
          <div className={styles.choices}>
            {topics.map((option) => (
              <label key={option} className={styles.topicChoice}>
                <input className={styles.radio} type="radio" name="topic" value={option}
                  checked={topic === option} onChange={() => onTopicChange(option)} />
                <span className={styles.topicIcon} data-topic={option} aria-hidden="true">{topicCues[option].symbol}</span>
                <span>{topicLabels[option]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className={styles.editor}>
          <label htmlFor="reading-question" className={styles.label}>Câu hỏi của bạn</label>
          <textarea className={styles.input} id="reading-question" ref={questionRef} rows={3}
            autoComplete="off" autoCorrect="off" spellCheck={false} placeholder={topicCues[topic].prompt}
            aria-describedby="question-hint" />
          <p className={styles.hint} id="question-hint">Bạn có thể để trống và rút bài theo chủ đề.</p>
        </div>

        <button className={styles.draw} type="submit" disabled={drawing}>
          <span className="home-draw-icon" aria-hidden="true">✦</span>Trải {count} lá
        </button>
      </form>
    </div>
  );
}
