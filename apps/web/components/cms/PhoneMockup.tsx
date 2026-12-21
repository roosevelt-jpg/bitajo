import { HeroProductPhone } from "./HeroProductScreens";
import { BjCard } from "@/components/ui/BjCard";

export function PhoneMockup() {
  return <HeroProductPhone kind="wallet" />;
}

export function VirtualCardsVisual() {
  return (
    <div style={{ display: "grid", gap: 12, justifyItems: "center" }}>
      <BjCard
        theme="cobalt"
        label="Cobalt · KYC L1"
        pan="5399 8812 4410 2041"
        bal="$248.10"
        name="AMA MENSAH"
        style={{ maxWidth: 320 }}
      />
      <BjCard
        theme="metal"
        label="Metal · KYC L2"
        pan="5399 8812 4410 8821"
        bal="$1,040.00"
        name="AMA MENSAH"
        style={{ maxWidth: 320 }}
      />
      <BjCard
        theme="aurora"
        label="Physical multi-currency"
        pan="5399 8812 4410 4419"
        bal="$2,400.00"
        name="AMA MENSAH"
        style={{ maxWidth: 320 }}
      />
      <div className="ractions">
        <span>
          <span className="rb" style={{ background: "rgb(255 255 255/.6)" }}>
            Details
          </span>
        </span>
        <span>
          <span className="rb" style={{ background: "rgb(255 255 255/.6)" }}>
            Freeze
          </span>
        </span>
        <span>
          <span className="rb" style={{ background: "rgb(255 255 255/.6)" }}>
            Top up
          </span>
        </span>
      </div>
    </div>
  );
}
