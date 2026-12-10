"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { loadUserId } from "@/lib/api";
import { Icon } from "@/components/ui/Icon";
import { t } from "@/lib/cms/ui-strings";

export default function WelcomePage() {
  const router = useRouter();
  const [name, setName] = useState("");

  useEffect(() => {
    if (!loadUserId()) router.replace("/login");
    try {
      const raw = localStorage.getItem("bitajo.profile");
      if (raw) {
        const p = JSON.parse(raw) as { first?: string };
        if (p.first) setName(p.first);
      }
    } catch {
      /* ignore */
    }
  }, [router]);

  return (
    <AuthShell>
      <div className="formbox" style={{ textAlign: "center", justifyItems: "center" }}>
        <span className="stamp" style={{ width: 96, height: 96 }}>
          <Icon name="check" className="i lg" />
        </span>
        <h2>
          {t("auth.welcome.title")}
          {name ? `, ${name}` : ""}
        </h2>
        <p className="muted">{t("auth.welcome.lead")}</p>
        <div className="grid2" style={{ width: "100%", gap: 12 }}>
          <Link
            href="/deposit"
            className="card soft"
            style={{ textDecoration: "none", color: "inherit", textAlign: "left" }}
          >
            <Icon name="receive" />
            <b style={{ display: "block", marginTop: 8 }}>Deposit crypto</b>
          </Link>
          <Link
            href="/usd"
            className="card soft"
            style={{ textDecoration: "none", color: "inherit", textAlign: "left" }}
          >
            <Icon name="building" />
            <b style={{ display: "block", marginTop: 8 }}>Get USD details</b>
          </Link>
        </div>
        <Link href="/home" className="btn btn-primary btn-block" style={{ minHeight: 52 }}>
          {t("auth.welcome.cta")}
        </Link>
      </div>
    </AuthShell>
  );
}
