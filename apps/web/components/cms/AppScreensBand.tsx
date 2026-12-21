"use client";

import { HeroProductPhone } from "./HeroProductScreens";

const SCREENS = [
  { kind: "signup" as const, title: "Create account", body: "Email, phone and a verified device." },
  { kind: "wallet" as const, title: "Home wallet", body: "USD, crypto and local cash in one view." },
  { kind: "send" as const, title: "Send money", body: "Live transfer status as it settles." },
  { kind: "card" as const, title: "Cards", body: "Virtual colours and a physical multi-currency card." },
];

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
        <div className="app-screens">
          {SCREENS.map((screen) => (
            <figure key={screen.kind}>
              <HeroProductPhone kind={screen.kind} />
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
