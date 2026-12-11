import { VirtualCardFace } from "@/components/ui/VirtualCardFace";
import { HeroProductPhone } from "./HeroProductScreens";

const CARDHOLDER = "JULIAN HARTWELL";

export function PhoneMockup() {
  return <HeroProductPhone kind="wallet" />;
}

export function VirtualCardsVisual() {
  return (
    <div className="vcards-stage">
      <VirtualCardFace
        variant="premium"
        network="visa"
        pan="4111 •••• •••• 2041"
        holder={CARDHOLDER}
        expiry="08/28"
        tier="Premium"
        chipId="stageChipPremium"
        style={{ transform: "rotate(-6deg)" }}
      />
      <VirtualCardFace
        variant="metal"
        network="mastercard"
        pan="5399 •••• •••• 7720"
        holder={CARDHOLDER}
        expiry="11/29"
        tier="Silver"
        chipId="stageChipMetal"
        className="vcards-offset"
      />
    </div>
  );
}
