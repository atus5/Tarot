import Image from "next/image";
import Link from "next/link";
import { HomeHero } from "./home-hero";

export default function HomePage() {
  return (
    <main id="noi-dung" className="home-main" tabIndex={-1}>
      <section className="home-hero" aria-labelledby="home-title">
        <HomeHero>
          <div className="hero-actions">
            <Link className="button button-gold" href="/trai-bai?che-do=tong-quan">
              <span aria-hidden="true" className="button-star">✦</span>
              Rút 3 lá
            </Link>
            <Link className="button button-outline" href="/trai-bai">
              Mình có một câu hỏi
              <span aria-hidden="true" className="button-arrow">↗</span>
            </Link>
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
    </main>
  );
}
