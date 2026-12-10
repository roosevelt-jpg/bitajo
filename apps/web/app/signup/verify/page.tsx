"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { t } from "@/lib/cms/ui-strings";

export default function VerifyPage() {
  const router = useRouter();
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);

  function setDigit(i: number, v: string) {
    const d = v.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = d;
    setDigits(next);
    if (d && i < 5) {
      const el = document.getElementById(`otp-${i + 1}`);
      el?.focus();
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    router.push("/security?onboard=1");
  }

  return (
    <AuthShell>
      <form className="formbox" onSubmit={onSubmit}>
        <div className="progress">
          <i style={{ width: "30%" }} />
        </div>
        <Link href="/signup" className="backlink">
          ← Back
        </Link>
        <div>
          <h2>{t("auth.verify.title")}</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            {t("auth.verify.lead")}
          </p>
        </div>
        <div className="otp">
          {digits.map((d, i) => (
            <input
              key={i}
              id={`otp-${i}`}
              inputMode="numeric"
              aria-label={`Digit ${i + 1}`}
              value={d}
              maxLength={1}
              onChange={(e) => setDigit(i, e.target.value)}
              required
            />
          ))}
        </div>
        <button className="btn btn-primary btn-block" style={{ minHeight: 52 }} type="submit">
          {t("auth.verify.submit")}
        </button>
        <p className="small muted" style={{ textAlign: "center" }}>
          {t("auth.verify.resend")}
        </p>
      </form>
    </AuthShell>
  );
}
