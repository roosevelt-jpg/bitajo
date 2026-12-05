import type { Metadata } from "next";
import { MarketingLanding } from "@/components/marketing/MarketingLanding";

export const metadata: Metadata = {
  title: "Bitajo — Send, receive & manage money | NG + GH",
  description:
    "Get paid in USD, trade crypto, buy & sell gift cards, pay bills, and withdraw to Nigerian and Ghanaian banks — one Bitajo wallet.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Bitajo — The modern way to move money",
    description:
      "Nigeria and Ghana wallets with NGN, GHS, USD, crypto, cards, and gift cards.",
    url: "https://bitajo.app",
    siteName: "Bitajo",
    type: "website",
  },
};

export default function LandingPage() {
  return <MarketingLanding />;
}
