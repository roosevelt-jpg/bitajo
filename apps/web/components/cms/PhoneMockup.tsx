"use client";

import { BjCard } from "@/components/ui/BjCard";
import { LivePhoneFeed } from "./LivePhoneMotion";
import { PhoneDevice } from "./PhoneDevice";
import { ScaledAppViewport } from "./ScaledAppFrame";

export function PhoneMockup() {
  return (
    <PhoneDevice label="Sawa home screen open on a phone, with the bottom menu">
      <ScaledAppViewport src="/home?preview=screens" title="Sawa home" loading="eager" />
      <LivePhoneFeed />
    </PhoneDevice>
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
