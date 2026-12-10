"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { loadUserId } from "@/lib/api";
import { t } from "@/lib/cms/ui-strings";

const GOALS = [
  { id: "convert", title: "Convert crypto to naira", sub: "Sell USDT, BTC and more" },
  { id: "usd", title: "Receive USD from abroad", sub: "Freelance and remote income" },
  { id: "card", title: "Pay online with a USD card", sub: "Subscriptions, ads, shopping" },
  { id: "gift", title: "Sell gift cards", sub: "Amazon, Apple, Steam" },
  { id: "save", title: "Save in dollars", sub: "Vaults and auto-save" },
];

export default function GoalsOnboardingPage() {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>(["convert", "card"]);

  useEffect(() => {
    if (!loadUserId()) router.replace("/login");
  }, [router]);

  function toggle(id: string) {
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      localStorage.setItem("bitajo.goals", JSON.stringify(picked));
    } catch {
      /* ignore */
    }
    router.push("/kyc?onboard=1");
  }

  return (
    <AuthShell>
      <form className="formbox" onSubmit={onSubmit}>
        <div className="progress">
          <i style={{ width: "75%" }} />
        </div>
        <div>
          <h2>{t("auth.goals.title")}</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            {t("auth.goals.lead")}
          </p>
        </div>
        <div className="stackv" style={{ gap: 10 }}>
          {GOALS.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`choice${picked.includes(g.id) ? " on" : ""}`}
              onClick={() => toggle(g.id)}
              style={{ width: "100%", textAlign: "left", font: "inherit", color: "inherit" }}
            >
              <span className="avatar">{g.title.slice(0, 1)}</span>
              <div>
                <b>{g.title}</b>
                <div className="small muted">{g.sub}</div>
              </div>
            </button>
          ))}
        </div>
        <button
          className="btn btn-primary btn-block"
          style={{ minHeight: 52 }}
          type="submit"
          disabled={picked.length === 0}
        >
          {t("auth.goals.submit")}
        </button>
      </form>
    </AuthShell>
  );
}
