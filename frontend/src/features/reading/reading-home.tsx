import Image from "next/image";
import { HomeHero } from "@/app/home-hero";

export function ReadingHome({ onDraw, onAsk }: { onDraw: () => void; onAsk: () => void }) {
  return (
    <>
      <section className="home-hero" aria-labelledby="home-title">
        <HomeHero>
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
              src="/art/deck.webp"
              alt="Ba lá Tarot khắc vàng với vầng trăng lưỡi liềm và nhành lá"
              width={1056}
              height={1056}
              preload
              unoptimized
              className="deck-art"
            />
            <div className="deck-hover" aria-hidden="true">
              {["left", "right", "center"].map((card) => (
                <span key={card} className={`deck-card deck-card-${card}`}>
                  <span className="deck-card-hit" />
                  <span className="deck-card-art" />
                </span>
              ))}
            </div>
          </div>
        </figure>
      </section>
      <div className="home-ornament" aria-hidden="true"><span>✦</span></div>
    </>
  );
}
