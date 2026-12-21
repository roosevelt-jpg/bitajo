"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Icon";
import { VirtualCardsVisual } from "@/components/cms/PhoneMockup";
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
        <div className="authside-content">
          <VirtualCardsVisual actions={false} />
          <div>
            <h2 style={{ color: "#fff", maxWidth: "14ch" }}>Get paid in dollars. Spend in cedis.</h2>
            <p style={{ marginTop: 14, opacity: 0.85, maxWidth: "40ch" }}>{t("auth.side.body")}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
