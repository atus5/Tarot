"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

const slides = [
  {
    lines: ["Hôm nay bạn", "muốn nhìn rõ", "điều gì?"],
    desktopLines: 3,
    description: "Rút ba lá Tarot và dành một khoảng lặng cho điều đang ở trong tâm trí bạn.",
  },
  {
    lines: ["Có điều gì", "bạn vẫn còn", "để ngỏ?"],
    desktopLines: 3,
    description: "Một lời chưa nói, một chuyện chưa yên. Bạn muốn bắt đầu từ đâu cũng được.",
  },
  {
    lines: ["Lúc này,", "bạn muốn", "đi về đâu?"],
    desktopLines: 2,
    description: "Có hai lối đi trước mắt. Điều gì ở mỗi lựa chọn khiến bạn bận lòng?",
  },
] as const;
const slideDuration = 5_000;
const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(onChange: () => void) {
  const preference = window.matchMedia(motionQuery);
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

function getReducedMotion() {
  return window.matchMedia(motionQuery).matches;
}

function getServerMotion() {
  return false;
}

export function HomeHero({ children, season }: { children: ReactNode; season: string }) {
  const reducedMotion = useSyncExternalStore(subscribeToMotion, getReducedMotion, getServerMotion);
  const [{ index, hasChanged }, setSlide] = useState({ index: 0, hasChanged: false });
  const timerPosition = useRef({ index: 0, remaining: slideDuration });

  useEffect(() => {
    if (reducedMotion) return;

    const position = timerPosition.current;
    let remaining = position.index === index ? position.remaining : slideDuration;
    let deadline = 0;
    let timer: number | undefined;

    function pauseTimer() {
      if (timer === undefined) return;
      window.clearTimeout(timer);
      timer = undefined;
      remaining = Math.max(0, deadline - performance.now());
    }

    function syncTimer() {
      if (document.hidden) {
        pauseTimer();
        return;
      }
      if (timer !== undefined) return;

      deadline = performance.now() + remaining;
      timer = window.setTimeout(() => {
        timer = undefined;
        if (document.hidden) {
          remaining = 0;
          return;
        }
        setSlide({ index: (index + 1) % slides.length, hasChanged: true });
      }, remaining);
    }

    document.addEventListener("visibilitychange", syncTimer);
    syncTimer();
    return () => {
      document.removeEventListener("visibilitychange", syncTimer);
      pauseTimer();
      timerPosition.current = { index, remaining };
    };
  }, [index, reducedMotion]);

  return (
    <div className="hero-text" data-changed={hasChanged}>
      <p className="eyebrow hero-eyebrow">
        <span>Trải bài Tarot</span>
        <span className="hero-season"><span className="noel-pixel-flake" aria-hidden="true" />{season}</span>
      </p>
      <span className="hero-celestial" aria-hidden="true" />
      <h1 id="home-title" className="display-title hero-title">
        {slides.map(({ lines: [first, second, emphasis], desktopLines }, slideIndex) => (
          <span
            className="hero-variant"
            key={first}
            data-desktop-lines={desktopLines}
            data-current={index === slideIndex}
            aria-hidden={index !== slideIndex}
          >
            <span>{first}</span>{" "}
            <span>{second}</span>{" "}
            <em>{emphasis}</em>
          </span>
        ))}
      </h1>
      <div className="hero-description" id="home-description">
        {slides.map(({ description }, slideIndex) => (
          <p className="hero-variant" key={description} data-current={index === slideIndex} aria-hidden={index !== slideIndex}>
            {description}
          </p>
        ))}
      </div>
      {children}
    </div>
  );
}
