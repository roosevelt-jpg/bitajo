"use client";

import { useEffect, useRef, useState } from "react";

const SCREENS = [
  { src: "/signup?preview=screens", title: "Create account", body: "Email, phone and a verified device." },
  { src: "/home?preview=screens", title: "Home wallet", body: "USD, crypto and local cash in one view." },
  { src: "/send?preview=screens", title: "Send money", body: "Live transfer status as it settles." },
  { src: "/cards?preview=screens", title: "Cards", body: "Virtual colours and a physical multi-currency card." },
];

function ScaledAppFrame({ src, title }: { src: string; title: string }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ scale: 0.55, height: 844 });

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const update = () => {
      const scale = viewport.clientWidth / 390;
      setFrame({ scale, height: Math.max(640, Math.round(viewport.clientHeight / scale)) });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="app-screen-phone">
      <div className="app-screen-viewport" ref={viewportRef}>
        <iframe
          src={src}
          title={title}
          tabIndex={-1}
          loading="lazy"
          style={{ height: frame.height, transform: `scale(${frame.scale})` }}
        />
      </div>
    </div>
  );
}

function ScreenLinks() {
  const [paths, setPaths] = useState<string[]>([]);

  useEffect(() => {
    const root = document.getElementById("app-screens");
    if (!root) return;

    const draw = () => {
      const phones = [...root.querySelectorAll<HTMLElement>(".app-screen-phone")];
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
        <h2>{heading ?? "The app, screen by screen"}</h2>
        {body ? (
          <p className="muted" style={{ marginTop: 8, maxWidth: "52ch" }}>
            {body}
          </p>
        ) : null}
        <div className="app-screens" id="app-screens">
          <ScreenLinks />
          {SCREENS.map((screen, index) => (
            <figure key={screen.src} data-step={index + 1}>
              <span className="app-screens-step">{index + 1}</span>
              <ScaledAppFrame src={screen.src} title={screen.title} />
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
