import { HeroProductPhone } from "./HeroProductScreens";
import { BjCard } from "@/components/ui/BjCard";

export function PhoneMockup() {
  return <HeroProductPhone kind="wallet" />;
}

const DECK = [
  {
    theme: "cobalt" as const,
    label: "Cobalt · KYC L1",
    pan: "5399 8812 4410 2041",
    bal: "$248.10",
  },
  {
    theme: "aurora" as const,
    label: "Physical multi-currency",
    pan: "5399 8812 4410 4419",
    bal: "$2,400.00",
  },
  {
    theme: "metal" as const,
    label: "Metal · KYC L2",
    pan: "5399 8812 4410 8821",
    bal: "$1,040.00",
  },
];

export function VirtualCardsVisual() {
  return (
    <div className="card-deck-wrap">
      <div className="card-deck" role="img" aria-label="Sawa Cobalt, physical, and Metal USD cards stacked">
        <div className="card-deck-sizer" aria-hidden />
        {DECK.map((card, index) => (
          <div key={card.theme} className={`card-deck-slot card-deck-slot-${index + 1}`}>
            <BjCard
              theme={card.theme}
              label={card.label}
              pan={card.pan}
              bal={card.bal}
              name="AMA MENSAH"
              flipped={false}
            />
          </div>
        ))}
      </div>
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
    </div>
  );
}
