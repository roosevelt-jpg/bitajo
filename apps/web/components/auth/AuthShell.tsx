"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Icon";
import { BjCard } from "@/components/ui/BjCard";
import { Icon } from "@/components/ui/Icon";
import { t } from "@/lib/cms/ui-strings";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="authwrap">
      <div className="authmain">
        <div className="row between">
          <Logo />
          <Link href="/help" className="btn btn-ghost btn-sm">
            {t("auth.help")}
          </Link>
        </div>
        {children}
      </div>
      <aside className="authside" aria-hidden>
        <Logo light />
        <div className="authside-content" style={{ justifyContent: "center" }}>
          <BjCard
            theme="metal"
            label="USD"
            pan="5399 8812 4410 2041"
            bal="$4,286.40"
            name="AMA MENSAH"
            style={{ transform: "rotate(-5deg)", maxWidth: 340 }}
          />
          <div className="floatcard" style={{ position: "static", width: "max-content", maxWidth: "100%" }}>
            <span className="stamp" style={{ width: 36, height: 36 }}>
              <Icon name="check" />
            </span>
            <div>
              <b>GH₵4,820 paid to GCB Bank</b>
              <div className="muted small">3 minutes after selling 500 USDT</div>
            </div>
          </div>
          <div>
            <h2 style={{ color: "#fff", maxWidth: "14ch" }}>Get paid in dollars. Spend in cedis.</h2>
            <p style={{ marginTop: 14, opacity: 0.85, maxWidth: "40ch" }}>{t("auth.side.body")}</p>
          </div>
        </div>
        <p className="small" style={{ opacity: 0.7 }}>
          Sample figures for illustration.
        </p>
      </aside>
    </div>
  );
}
