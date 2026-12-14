"use client";

import { useState } from "react";
import { LogoMark } from "@/components/ui/Icon";

type Wallet = { assetCode: string; available: number };

export function WalletBalanceCard({
  wallets,
  hidden,
  format,
}: {
  wallets: Wallet[];
  hidden: boolean;
  format: (amount: number, max?: number) => string;
}) {
  const [flipped, setFlipped] = useState(false);
  const primary = wallets[0];

  return (
    <button
      type="button"
      className={`bjcard walletcard${flipped ? " flipped" : ""}`}
      data-theme="cobalt"
      onClick={() => setFlipped((value) => !value)}
      aria-label={flipped ? "Show total balance" : "Show each wallet balance"}
      style={{ maxWidth: "none", width: "100%", border: 0, padding: 0, background: "transparent", cursor: "pointer", textAlign: "left" }}
    >
      <div className="flip">
        <div className="face front">
          <div className="top">
            <span className="brandmk">
              <LogoMark size={22} /> sawa
            </span>
            <span className="lbl">Wallets</span>
          </div>
          <div className="mid">
            <div>
              <small style={{ opacity: 0.75 }}>Total balance</small>
              <div className="bal" style={{ fontSize: "8cqw", marginTop: "1.5cqw" }}>
                {hidden ? "••••" : primary ? `${format(primary.available)} ${primary.assetCode}` : "0.00"}
              </div>
            </div>
          </div>
          <div className="bot">
            <div className="meta">
              <small>Tap to flip</small>
              <b>{wallets.length} {wallets.length === 1 ? "wallet" : "wallets"}</b>
            </div>
          </div>
        </div>
        <div className="face back">
          <div className="row2">
            <span className="brandmk">
              <LogoMark size={18} /> sawa
            </span>
            <span>Each currency</span>
          </div>
          <div className="walletrows">
            {wallets.map((wallet) => (
              <div key={wallet.assetCode}>
                <span>{wallet.assetCode}</span>
                <b>{hidden ? "••••" : format(wallet.available)}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </button>
  );
}
