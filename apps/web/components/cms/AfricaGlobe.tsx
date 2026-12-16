"use client";

import { useEffect, useState } from "react";

const HOTSPOTS = [
  { code: "NG", label: "Nigeria", x: 48, y: 42 },
  { code: "GH", label: "Ghana", x: 42, y: 44 },
  { code: "KE", label: "Kenya", x: 62, y: 52 },
  { code: "ZA", label: "South Africa", x: 54, y: 78 },
  { code: "UG", label: "Uganda", x: 60, y: 48 },
  { code: "RW", label: "Rwanda", x: 58, y: 50 },
] as const;

const CORRIDORS = [
  "Lagos → Accra",
  "Nairobi → Johannesburg",
  "London → Lagos",
  "Dubai → Accra",
  "Toronto → Lagos",
  "NYC → Nairobi",
] as const;

/** Animated rotating globe focused on Africa — marketing conversion visual. */
export function AfricaGlobe({
  eyebrow,
  heading,
  body,
}: {
  eyebrow?: string;
  heading?: string;
  body?: string;
}) {
  const [corridorIdx, setCorridorIdx] = useState(0);
  const [activeHotspot, setActiveHotspot] = useState(0);

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const a = window.setInterval(
      () => setCorridorIdx((i) => (i + 1) % CORRIDORS.length),
      2800,
    );
    const b = window.setInterval(
      () => setActiveHotspot((i) => (i + 1) % HOTSPOTS.length),
      2200,
    );
    return () => {
      window.clearInterval(a);
      window.clearInterval(b);
    };
  }, []);

  return (
    <div className="globe-band">
      <div className="wrap globe-layout">
        <div className="globe-copy rise-in">
          {eyebrow ? <span className="pill lime">{eyebrow}</span> : null}
          <h2 style={{ marginTop: eyebrow ? 16 : 0 }}>{heading}</h2>
          {body ? <p className="lead muted">{body}</p> : null}
          <div className="globe-corridor" aria-live="polite">
            <span className="globe-corridor-dot" />
            <span className="num">{CORRIDORS[corridorIdx]}</span>
          </div>
          <ul className="globe-stats">
            <li>
              <b>190+</b>
              <span>countries can join</span>
            </li>
            <li>
              <b>6</b>
              <span>African rails live / expanding</span>
            </li>
            <li>
              <b>$</b>
              <span>USD + crypto first</span>
            </li>
          </ul>
        </div>

        <div className="globe-stage" aria-hidden="true">
          <div className="globe-orbit">
            <div className="globe-sphere">
              <div className="globe-grid" />
              <div className="globe-land">
                <svg viewBox="0 0 200 220" className="africa-sil">
                  <path
                    d="M98 18c8 2 18 8 22 18 6 14 2 22-4 30 8 6 14 14 12 28-2 12-10 18-8 28 4 10 14 12 16 22 2 12-6 22-16 28-8 4-18 8-28 6-14-2-22-12-28-22-4-8-14-10-18-20-4-12 2-22 8-28-6-10-8-22-2-32 6-10 16-14 26-16 4-8 10-14 14-22z"
                    fill="currentColor"
                  />
                </svg>
              </div>
              {HOTSPOTS.map((h, i) => (
                <span
                  key={h.code}
                  className={`globe-pin${i === activeHotspot ? " on" : ""}`}
                  style={{ left: `${h.x}%`, top: `${h.y}%` }}
                  title={h.label}
                >
                  <span className="globe-pin-ring" />
                  <span className="globe-pin-core" />
                  <span className="globe-pin-label">{h.code}</span>
                </span>
              ))}
            </div>
          </div>
          <div className="globe-shadow" />
        </div>
      </div>
    </div>
  );
}
