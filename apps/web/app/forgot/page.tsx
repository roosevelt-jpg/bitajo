"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { StatusMessage } from "@/components/ui";
import { t } from "@/lib/cms/ui-strings";

export default function ForgotPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSent(true);
  }

  return (
    <AuthShell>
      <form className="formbox" onSubmit={onSubmit}>
        <Link href="/login" className="backlink">
          ← Back to log in
        </Link>
        <div>
          <h2>{t("auth.forgot.title")}</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            {t("auth.forgot.lead")}
          </p>
        </div>
        <label className="f">
          Email address
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </label>
        {sent ? (
          <StatusMessage kind="ok">
            If an account exists for {email}, a reset code is on the way.
          </StatusMessage>
        ) : null}
        <button className="btn btn-primary btn-block" style={{ minHeight: 52 }} type="submit">
          {t("auth.forgot.submit")}
        </button>
      </form>
    </AuthShell>
  );
}
