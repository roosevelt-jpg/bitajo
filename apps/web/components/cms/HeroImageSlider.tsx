"use client";

import { useEffect, useState } from "react";
import {
  HeroProductPhone,
  inferHeroMockup,
  type HeroMockupKind,
} from "./HeroProductScreens";

export type HeroSlide = {
  src?: string;
  alt: string;
  caption?: string;
  href?: string;
  /** Product surface mockup — preferred over placeholder image src. */
  mockup?: HeroMockupKind | string;
};

export function HeroImageSlider({
  slides,
  intervalMs = 4500,
}: {
  slides: HeroSlide[];
  intervalMs?: number;
}) {
  const resolved = slides
    .map((slide) => {
      const mockup = inferHeroMockup(slide);
      const hasSrc = typeof slide.src === "string" && slide.src.length > 0;
      if (!mockup && !hasSrc) return null;
      return { ...slide, mockup, hasSrc };
    })
    .filter(Boolean) as Array<HeroSlide & { mockup: HeroMockupKind | null; hasSrc: boolean }>;

  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (resolved.length <= 1) return;
    const id = window.setInterval(() => {
      setIdx((i) => (i + 1) % resolved.length);
    }, Math.max(2500, intervalMs));
    return () => window.clearInterval(id);
  }, [resolved.length, intervalMs]);

  if (resolved.length === 0) {
    return (
      <div className="hero-slider empty hero-slider-mockups">
        <HeroProductPhone kind="wallet" />
      </div>
    );
  }

  const current = resolved[idx] ?? resolved[0]!;
  const useMockups = resolved.some((s) => s.mockup);

  return (
    <div
      className={`hero-slider rise-in ${useMockups ? "hero-slider-mockups" : ""}`}
      aria-roledescription="carousel"
      aria-label="Product highlights"
    >
      {resolved.map((slide, i) => (
        <div
          key={`${slide.mockup ?? slide.src}-${i}`}
          className={`hero-slide ${i === idx ? "on" : ""}`}
          aria-hidden={i !== idx}
        >
          {slide.mockup ? (
            <HeroProductPhone kind={slide.mockup} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={slide.src} alt={slide.alt || "BITAJO"} />
          )}
          {slide.caption ? <div className="hero-slide-caption">{slide.caption}</div> : null}
        </div>
      ))}
      {resolved.length > 1 ? (
        <div className="hero-slider-dots" role="tablist">
          {resolved.map((slide, i) => (
            <button
              key={`${slide.mockup ?? slide.src}-${i}-dot`}
              type="button"
              className={i === idx ? "on" : undefined}
              aria-label={`Show slide ${i + 1}`}
              onClick={() => setIdx(i)}
            />
          ))}
        </div>
      ) : null}
      <span className="sr-only">
        Slide {idx + 1} of {resolved.length}: {current.alt}
      </span>
    </div>
  );
}
