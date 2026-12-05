"use client";

import { useState } from "react";

const ITEMS = [
  {
    q: "How long do deposits and crypto transfers take?",
    a: "Local NGN and GHS virtual-account deposits usually credit after the partner bank confirms. Crypto withdrawals depend on network confirmations — we show status in History.",
  },
  {
    q: "Can I buy and sell gift cards?",
    a: "Yes. Buy from the catalog with your wallet balance (Reloadly when live). Sell submits a reviewable order; settlement credits after fraud checks clear.",
  },
  {
    q: "How do I fund my wallet?",
    a: "Deposit via your local virtual account, receive USD on your Bitajo USD account, convert supported crypto, or settle gift-card sells. Then spend, send, or withdraw.",
  },
  {
    q: "Can I receive USD directly?",
    a: "Yes. Generate USD receive details in the app for ACH/wire-style inbound (mock until live rails). Convert to NGN or GHS when you need local cash.",
  },
  {
    q: "Is my account safe?",
    a: "Bitajo uses MFA/TOTP, transaction PINs, device binding, encrypted transport, and ledger-backed balances. Enable biometrics for unlock on supported phones.",
  },
  {
    q: "Do you support businesses?",
    a: "Yes. Create an organization, complete KYB, mint API keys, register webhooks, and create checkout sessions for customers.",
  },
] as const;

export function MarketingFaq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="mkt-faq">
      {ITEMS.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} className={`mkt-faq-item${isOpen ? " is-open" : ""}`}>
            <button
              type="button"
              className="mkt-faq-q"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : i)}
            >
              <span>{item.q}</span>
              <span className="mkt-faq-icon" aria-hidden>
                {isOpen ? "−" : "+"}
              </span>
            </button>
            {isOpen ? <p className="mkt-faq-a">{item.a}</p> : null}
          </div>
        );
      })}
    </div>
  );
}
