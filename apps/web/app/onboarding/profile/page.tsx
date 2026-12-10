"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { loadCountry } from "@/lib/country";
import { loadUserId } from "@/lib/api";
import { t } from "@/lib/cms/ui-strings";

export default function ProfileOnboardingPage() {
  const router = useRouter();
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [dob, setDob] = useState("");
  const [tag, setTag] = useState("");
  const [country, setCountry] = useState("NG");

  useEffect(() => {
    if (!loadUserId()) router.replace("/login");
    setCountry(loadCountry() ?? "NG");
  }, [router]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      localStorage.setItem(
        "bitajo.profile",
        JSON.stringify({ first, last, dob, tag, country }),
      );
    } catch {
      /* ignore */
    }
    router.push("/onboarding/goals");
  }

  return (
    <AuthShell>
      <form className="formbox" onSubmit={onSubmit}>
        <div className="progress">
          <i style={{ width: "60%" }} />
        </div>
        <div>
          <h2>{t("auth.profile.title")}</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            {t("auth.profile.lead")}
          </p>
        </div>
        <div className="grid2" style={{ gap: 12 }}>
          <label className="f">
            First name
            <input value={first} onChange={(e) => setFirst(e.target.value)} required />
          </label>
          <label className="f">
            Last name
            <input value={last} onChange={(e) => setLast(e.target.value)} required />
          </label>
        </div>
        <label className="f">
          Date of birth
          <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} required />
        </label>
        <label className="f">
          Country
          <select value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="NG">Nigeria</option>
            <option value="GH">Ghana</option>
          </select>
        </label>
        <label className="f">
          Choose your @tag
          <div className="inputgrp">
            <span className="addon">@</span>
            <input value={tag} onChange={(e) => setTag(e.target.value.replace(/[^a-z0-9_]/gi, "").toLowerCase())} required />
          </div>
        </label>
        <button className="btn btn-primary btn-block" style={{ minHeight: 52 }} type="submit">
          {t("auth.profile.submit")}
        </button>
      </form>
    </AuthShell>
  );
}
