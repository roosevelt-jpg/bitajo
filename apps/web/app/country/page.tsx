"use client";

import { useRouter } from "next/navigation";
import { saveCountry, type CountryChoice } from "@/lib/country";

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
    <main className="shell" style={{ padding: "1.5rem 0" }}>
      <p className="brand" style={{ fontSize: "1.45rem" }}>
        Bitajo
      </p>
      <section className="rise stack" style={{ marginTop: "2.25rem" }}>
        <h1 style={{ margin: 0, fontSize: "1.7rem" }}>Where do you live?</h1>
        <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>
          Launch markets only. Your country locks KYC, phone prefix, and home currency.
        </p>
        <div className="stack" role="list">
          {options.map((o) => (
            <button
              key={o.code}
              type="button"
              className="panel"
              role="listitem"
              onClick={() => choose(o.code)}
              aria-label={`Select ${o.title}`}
              style={{
                textAlign: "left",
                cursor: "pointer",
                color: "inherit",
                display: "grid",
                gap: "0.3rem",
                minHeight: 88,
              }}
            >
              <strong style={{ fontSize: "1.15rem" }}>
                {o.title} · {o.code}
              </strong>
              <span className="muted">
                Phone {o.phone} · Home currency {o.fiat}
              </span>
              <span className="muted" style={{ fontSize: "0.85rem" }}>
                {o.hint}
              </span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
