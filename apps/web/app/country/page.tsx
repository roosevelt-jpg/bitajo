"use client";

import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { saveCountry, type CountryChoice } from "@/lib/country";
import { t } from "@/lib/cms/ui-strings";

const options: Array<{
  code: CountryChoice;
  title: string;
  phone: string;
  fiat: string;
  hint: string;
}> = [
  {
    code: "NG",
    title: "Nigeria",
    phone: "+234",
    fiat: "NGN",
    hint: "NIN/BVN KYC · Naira virtual account",
  },
  {
    code: "GH",
    title: "Ghana",
    phone: "+233",
    fiat: "GHS",
    hint: "Ghana Card KYC · Cedi deposit rail",
  },
];

export default function CountryPage() {
  const router = useRouter();

  function choose(code: CountryChoice) {
    saveCountry(code);
    router.push("/signup");
  }

  return (
    <AuthShell>
      <div className="formbox">
        <div>
          <h2>{t("auth.country.title")}</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            {t("auth.country.lead")}
          </p>
        </div>
        <div className="stackv" style={{ gap: 10 }} role="list">
          {options.map((o) => (
            <button
              key={o.code}
              type="button"
              className="choice"
              role="listitem"
              onClick={() => choose(o.code)}
              aria-label={`Select ${o.title}`}
              style={{ width: "100%", textAlign: "left", font: "inherit", color: "inherit" }}
            >
              <span className="avatar avatar-flag" aria-hidden>
                <CountryFlag iso={o.code} title={o.title} className="choice-flag" />
              </span>
              <div>
                <b>
                  {o.title} · {o.code}
                </b>
                <div className="small muted">
                  Default phone {o.phone} · Home currency {o.fiat}
                </div>
                <div className="small muted">{o.hint}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}
