import Image from "next/image";
import type { CSSProperties } from "react";
import { HomeHero } from "@/app/home-hero";
import { readingCardBack, readingSpreadChoices, readingSpreads } from "@/lib/readings";
import type { ReadingSpread } from "@/lib/readings";

const deckArt = {
  fir: "/art/noel-tarot-fir.webp",
  moon: readingCardBack,
  snowflake: "/art/noel-tarot-snowflake.webp",
};
const spreadMotifs = {
  ONE: "moon",
  THREE: "fir",
  WEEKLY: "snowflake",
} satisfies Record<ReadingSpread, keyof typeof deckArt>;

function SpreadPreview({ count, src }: { count: number; src: string }) {
  const stackSize = 8;
  const extraCards = stackSize - count;

  return (
    <span className="spread-preview" aria-hidden="true"
      style={{ "--card-back": `url("${src}")`, "--stack-size": stackSize } as CSSProperties}>
      {Array.from({ length: extraCards }, (_, layer) => (
        <span className="spread-stack-card" key={layer} style={{ "--layer": layer } as CSSProperties} />
      ))}
      {Array.from({ length: count }, (_, index) => (
        <Image key={extraCards + index} src={src} alt="" width={384} height={672} unoptimized draggable={false}
          style={{
            "--fan-offset": index - (count - 1) / 2,
            "--deal-index": count - 1 - index,
            "--layer": extraCards + index,
          } as CSSProperties} />
      ))}
    </span>
  );
}

export function ReadingHome({ onDraw, onAsk, onChooseSpread }: {
  onDraw: () => void;
  onAsk: () => void;
  onChooseSpread: (spread: ReadingSpread) => void;
}) {
  return (
    <>
      <section className="home-hero" aria-labelledby="home-title">
        <HomeHero season="Mùa Noel">
          <div className="hero-actions">
            <button className="button button-gold" type="button" onClick={onDraw}>
              <span aria-hidden="true" className="home-draw-icon">✦</span>
              Rút 3 lá
            </button>
            <button className="button button-outline" type="button" onClick={onAsk}>
              <span aria-hidden="true" className="home-question-icon" />
              Mình có một câu hỏi
            </button>
          </div>
        </HomeHero>
        <figure className="deck-frame relative m-0">
          <div className="deck-stage">
            <Image
              src="/art/noel-pixel-forest.webp"
              alt=""
              width={1200}
              height={1200}
              preload
              unoptimized
              className="deck-background"
            />
            <div role="img" aria-label="Ba lá Tarot Noel hình cây thông, trăng khuyết và bông tuyết bên người tuyết pixel">
              {Object.entries(deckArt).map(([motif, src]) => (
                <span key={motif} className={`deck-card deck-card-${motif}`} aria-hidden="true">
                  <Image src={src} alt="" width={384} height={672}
                    loading="eager" unoptimized className="deck-card-art" />
                </span>
              ))}
              <span className="noel-pet" aria-hidden="true">
                <span className="noel-pet-facing">
                  <Image src="/art/noel-snowman-pixel.png" alt="" width={44} height={64}
                    loading="eager" unoptimized className="noel-pet-art" />
                </span>
              </span>
            </div>
          </div>
        </figure>
      </section>
      <div className="home-ornament" aria-hidden="true"><span className="noel-pixel-flake" /></div>
      <section className="home-spreads" aria-labelledby="home-spreads-title">
        <h2 className="display-title" id="home-spreads-title">Chọn kiểu trải bài</h2>
        <div className="home-spread-options">
          {readingSpreadChoices.map((spread) => {
            const { name, count, description } = readingSpreads[spread];
            return (
              <button className="home-spread-option" type="button" key={spread} onClick={() => onChooseSpread(spread)}>
                <SpreadPreview count={count} src={deckArt[spreadMotifs[spread]]} />
                <span className="home-spread-name">{name}</span>
                <span className="home-spread-count">{count} lá</span>
                <span className="home-spread-description">{description}</span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
