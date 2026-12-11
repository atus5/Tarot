"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const musicPreferenceKey = "la-va-trang:music";

export function ThemeMusic({ src }: { src: string }) {
  const track = useRef<HTMLAudioElement>(null);
  const control = useRef<HTMLButtonElement>(null);
  const autoplay = useRef<AbortController | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  const play = useCallback((audio: HTMLAudioElement, automatic = false) => {
    if (audio.error) audio.load();
    void audio.play().catch((error: unknown) => {
      if (error instanceof DOMException && (
        error.name === "AbortError" || (automatic && error.name === "NotAllowedError")
      )) return;
      setFailed(true);
    });
  }, []);

  useEffect(() => {
    const audio = track.current;
    if (!audio) return;

    let startAutomatically = true;
    try {
      startAutomatically = sessionStorage.getItem(musicPreferenceKey) !== "off";
    } catch {
      // Storage may be unavailable in some browser modes.
    }

    const attempt = new AbortController();
    autoplay.current = attempt;
    const playAfterClick = (event: MouseEvent) => {
      const button = control.current;
      if (!event.isTrusted || (button && event.composedPath().includes(button))) return;
      attempt.abort();
      if (audio.paused) play(audio);
    };

    if (startAutomatically) {
      document.addEventListener("click", playAfterClick, { capture: true, signal: attempt.signal });
      play(audio, true);
    }

    return () => {
      attempt.abort();
      audio.pause();
    };
  }, [play, src]);

  function togglePlayback() {
    const audio = track.current;
    if (!audio) return;

    autoplay.current?.abort();
    const shouldPause = !audio.paused;
    try {
      sessionStorage.setItem(musicPreferenceKey, shouldPause ? "off" : "on");
    } catch {
      // The user can still turn the music on and off.
    }

    if (shouldPause) {
      audio.pause();
      return;
    }

    setFailed(false);
    play(audio);
  }

  return (
    <div className="theme-music">
      <button className="theme-music-toggle" type="button" ref={control} aria-pressed={playing} onClick={togglePlayback}>
        <span aria-hidden="true">♫</span>
        Nhạc nền
      </button>
      {failed && <span className="theme-music-status" role="status">Chưa phát được nhạc.</span>}
      <audio
        ref={track}
        src={src}
        preload="none"
        loop
        onPlay={() => {
          autoplay.current?.abort();
          setFailed(false);
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
    </div>
  );
}
