"use client";

import { useEffect, useState } from "react";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";

export default function WithdrawPage() {
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  useEffect(() => setCountry(loadCountry() ?? "NG"), []);
  const fiat = country === "NG" ? "NGN" : "GHS";

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise" style={{ maxWidth: 560, display: "grid", gap: "1rem", paddingBottom: "3rem" }}>
        <h1 style={{ marginBottom: 0 }}>Withdraw</h1>
        <p className="muted">
          Local {fiat} bank payout with name enquiry. Step-up MFA required for high-risk amounts.
        </p>
        <form className="panel" style={{ display: "grid", gap: "1rem" }} onSubmit={(e) => e.preventDefault()}>
          <div className="field">
            <label htmlFor="bank">Bank code</label>
            <input id="bank" placeholder={country === "NG" ? "058" : "GCB"} />
          </div>
          <div className="field">
            <label htmlFor="acct">Account number</label>
            <input id="acct" />
          </div>
          <div className="field">
            <label htmlFor="amount">Amount ({fiat})</label>
            <input id="amount" inputMode="decimal" />
          </div>
          <button className="btn" type="submit">
            Continue
          </button>
        </form>
      </section>
    </main>
  );
}
