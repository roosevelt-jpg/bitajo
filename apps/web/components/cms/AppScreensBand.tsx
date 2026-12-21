"use client";

import { useEffect, useState } from "react";
import { ScaledAppFrame } from "./ScaledAppFrame";

const SCREENS = [
  {
    src: "/signup?preview=screens",
    title: "Create account",
    body: "Email, phone and a verified device.",
    motion: [
      "Verify phone, then bind",
      "Email stays on this phone",
      "Continue when code arrives",
    ],
  },
  {
    src: "/home?preview=screens",
    title: "Home wallet",
    body: "USD, crypto and local cash in one view.",
  },
  {
    src: "/send?preview=screens",
    title: "Send money",
    body: "Live transfer status as it settles.",
    motion: [
      "Sending to Ama · now",
      "Settling · MTN MoMo",
      "Delivered · ₵250",
    ],
  },
  {
    src: "/cards?preview=screens",
    title: "Cards",
    body: "Virtual colours and a physical multi-currency card.",
    motion: [
      "Netflix · Today · USD",
      "Apple.com · Yesterday",
      "Card ready to use",
    ],
  },
];

function ScreenLinks() {
  const [paths, setPaths] = useState<string[]>([]);

  useEffect(() => {
    const root = document.getElementById("app-screens");
    if (!root) return;

    const draw = () => {
      const phones = [...root.querySelectorAll<HTMLElement>(".app-screen-device")];
      const box = root.getBoundingClientRect();
      const next: string[] = [];
      for (let i = 0; i < phones.length - 1; i += 1) {
        const from = phones[i]!.getBoundingClientRect();
        const to = phones[i + 1]!.getBoundingClientRect();
        const sameRow = Math.abs(from.top - to.top) < 24;
        if (sameRow) {
          const y1 = from.top - box.top + from.height / 2;
          const y2 = to.top - box.top + to.height / 2;
          const x1 = from.right - box.left;
          const x2 = to.left - box.left;
          const mid = (x1 + x2) / 2;
          next.push(`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`);
        } else {
          const x1 = from.left - box.left + from.width / 2;
          const y1 = from.bottom - box.top;
          const x2 = to.left - box.left + to.width / 2;
          const y2 = to.top - box.top;
          const mid = (y1 + y2) / 2;
          next.push(`M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`);
        }
      }
      setPaths(next);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(root);
    window.addEventListener("resize", draw);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", draw);
    };
  }, []);

  return (
    <svg className="app-screens-link" aria-hidden>
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export function AppScreensBand({
  heading,
  body,
}: {
  heading?: string;
  body?: string;
}) {
  return (
    <div className="band" style={{ background: "var(--surface)" }}>
      <div className="wrap">
        <h2>{heading ?? "The app"}</h2>
        {body ? (
          <p className="muted" style={{ marginTop: 8, maxWidth: "52ch" }}>
            {body}
          </p>
        ) : null}
        <div className="app-screens" id="app-screens">
          <ScreenLinks />
          {SCREENS.map((screen) => (
            <figure key={screen.src}>
              <ScaledAppFrame src={screen.src} title={screen.title} motion={screen.motion} />
              <figcaption>
                <b>{screen.title}</b>
                <span>{screen.body}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
