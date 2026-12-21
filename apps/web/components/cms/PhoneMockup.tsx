"use client";

import { BjCard } from "@/components/ui/BjCard";
import { ScaledAppViewport } from "./ScaledAppFrame";

export function PhoneMockup() {
  return (
    <div
      className="hero-device"
      role="img"
      aria-label="Sawa home screen open on a phone, with the bottom menu"
    >
      <span className="hero-device-key hero-device-silent" aria-hidden />
      <span className="hero-device-key hero-device-volup" aria-hidden />
      <span className="hero-device-key hero-device-voldown" aria-hidden />
      <span className="hero-device-key hero-device-power" aria-hidden />
      <div className="hero-device-rail">
        <div className="hero-device-screen">
          <ScaledAppViewport src="/home?preview=screens" title="Sawa home" loading="eager" />
          <span className="hero-device-island" aria-hidden />
        </div>
      </div>
    </div>
  );
}

const DECK = [
  {
    theme: "cobalt" as const,
    label: "Cobalt",
    pan: "5399 8812 4410 2041",
  },
  {
    theme: "ink" as const,
    label: "Physical",
    pan: "5399 8812 4410 4419",
  },
  {
    theme: "metal" as const,
    label: "Metal",
    pan: "5399 8812 4410 8821",
  },
];

export function VirtualCardsVisual({ actions = true }: { actions?: boolean }) {
  return (
    <div className="card-deck-wrap">
      <div className="card-deck" role="img" aria-label="Sawa Cobalt, physical, and Metal cards stacked">
        <div className="card-deck-sizer" aria-hidden />
        {DECK.map((card, index) => (
          <div key={card.theme} className={`card-deck-slot card-deck-slot-${index + 1}`}>
            <BjCard
              theme={card.theme}
              label={card.label}
              pan={card.pan}
              name="AMA MENSAH"
              flipped={false}
            />
          </div>
        ))}
      </div>
      {actions ? (
      <div className="ractions card-deck-actions">
        <span>
          <span className="rb">Details</span>
        </span>
        <span>
          <span className="rb">Freeze</span>
        </span>
        <span>
          <span className="rb">Top up</span>
        </span>
      </div>
      ) : null}
    </div>
  );
}
