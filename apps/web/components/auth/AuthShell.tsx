import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Icon";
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
      <aside
        className="authside"
        aria-hidden
        style={{
          backgroundImage: "url(/auth/side-panel.jpg)",
        }}
      >
        <div className="authside-overlay" />
        <div className="authside-content">
          <Logo light />
          <div>
            <h2 style={{ color: "#fff", fontSize: "clamp(28px, 3vw, 40px)" }}>
              {t("auth.side.headline")}
            </h2>
            <p style={{ marginTop: 14, opacity: 0.92, maxWidth: "32ch" }}>
              {t("auth.side.body")}
            </p>
          </div>
          <p className="small" style={{ opacity: 0.78 }}>
            Licensed partners · KYC verified · 2FA
          </p>
        </div>
      </aside>
    </div>
  );
}
