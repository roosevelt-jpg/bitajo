"use client";

import { useEffect, useState } from "react";

export type HeroSlide = {
  src: string;
  alt: string;
  caption?: string;
  href?: string;
};

export function HeroImageSlider({
  slides,
  intervalMs = 4500,
}: {
  slides: HeroSlide[];
  intervalMs?: number;
}) {
  const safe = slides.filter((s) => typeof s.src === "string" && s.src.length > 0);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (safe.length <= 1) return;
    const id = window.setInterval(() => {
      setIdx((i) => (i + 1) % safe.length);
    }, Math.max(2500, intervalMs));
    return () => window.clearInterval(id);
  }, [safe.length, intervalMs]);

  if (safe.length === 0) {
    return (
      <div className="hero-slider empty">
        <div className="hero-slide-fallback">BITAJO</div>
      </div>
    );
  }

  const current = safe[idx] ?? safe[0]!;

  return (
    <div className="hero-slider rise-in" aria-roledescription="carousel" aria-label="Product highlights">
      {safe.map((slide, i) => (
        <div
          key={`${slide.src}-${i}`}
          className={`hero-slide ${i === idx ? "on" : ""}`}
          aria-hidden={i !== idx}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.src} alt={slide.alt || "BITAJO"} />
          {slide.caption ? <div className="hero-slide-caption">{slide.caption}</div> : null}
        </div>
      ))}
      {safe.length > 1 ? (
        <div className="hero-slider-dots" role="tablist">
          {safe.map((slide, i) => (
            <button
              key={slide.src + i}
              type="button"
              className={i === idx ? "on" : undefined}
              aria-label={`Show slide ${i + 1}`}
              onClick={() => setIdx(i)}
            />
          ))}
        </div>
      ) : null}
      <span className="sr-only">
        Slide {idx + 1} of {safe.length}: {current.alt}
      </span>
    </div>
  );
}
