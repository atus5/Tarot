import Image from "next/image";
import type { CSSProperties } from "react";
import { HomeHero } from "@/app/home-hero";
import { readingCardBack, readingSpreadChoices, readingSpreads } from "@/lib/readings";
import type { ReadingSpread } from "@/lib/readings";

const deckCards = [
  { motif: "fir", src: "/art/noel-tarot-fir.webp" },
  { motif: "moon", src: readingCardBack },
  { motif: "snowflake", src: "/art/noel-tarot-snowflake.webp" },
];
const snowPositions = [2, 6, 11, 16, 21, 24, 29, 33, 38, 42, 47, 51, 55, 59, 64, 69, 73, 78, 81, 85, 88, 92, 96, 99];

function ChristmasSnowfall() {
  return (
    <div className="christmas-snowfall" aria-hidden="true">
      {snowPositions.map((left, index) => {
        const crystal = index % 2 === 0;
        const duration = 10 + (index * 7) % 12;
        const size = crystal ? 9 + (index % 5) * 2 : 3 + index % 3;
        const style = {
          "--snow-left": `${left}%`,
          "--snow-size": `${size}px`,
          "--snow-duration": `${duration}s`,
          "--snow-delay": `${-((index * 13 + 6) % duration)}s`,
          "--snow-drift": index % 4 < 2 ? "24px" : "-28px",
        } as CSSProperties;

        return (
          <span className={crystal ? "christmas-flake noel-pixel-flake" : "christmas-flake"}
            key={left} style={style} />
        );
      })}
    </div>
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
        <ChristmasSnowfall />
        <HomeHero season="Mùa Noel">
          <div className="hero-actions">
            <button className="button button-gold" type="button" onClick={onDraw}>
              <span aria-hidden="true" className="button-star">✦</span>
              Rút 3 lá
            </button>
            <button className="button button-outline" type="button" onClick={onAsk}>
              Mình có một câu hỏi
              <span aria-hidden="true" className="button-arrow">↗</span>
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
              {deckCards.map(({ motif, src }) => (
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
                <span className="spread-preview" aria-hidden="true">
                  {Array.from({ length: count }, (_, index) => <span key={index}>✦</span>)}
                </span>
                <span className="home-spread-name">{name}</span>
                <span className="home-spread-count">{count} lá <span aria-hidden="true">↗</span></span>
                <span className="home-spread-description">{description}</span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
