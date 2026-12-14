import { HeroProductPhone } from "./HeroProductScreens";
import { BjCard } from "@/components/ui/BjCard";

export function PhoneMockup() {
  return <HeroProductPhone kind="wallet" />;
}

export function VirtualCardsVisual() {
  return (
    <div style={{ display: "grid", gap: 18, justifyItems: "center" }}>
      <BjCard
        theme="cobalt"
        label="Virtual"
        pan="5399 8812 4410 2041"
        bal="$248.10"
        name="AMA MENSAH"
        style={{ maxWidth: 380 }}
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
