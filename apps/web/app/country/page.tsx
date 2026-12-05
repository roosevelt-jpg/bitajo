"use client";

import { useRouter } from "next/navigation";
import { saveCountry, type CountryChoice } from "@/lib/country";

const options: Array<{ code: CountryChoice; title: string; phone: string; fiat: string }> = [
  { code: "NG", title: "Nigeria", phone: "+234", fiat: "NGN" },
  { code: "GH", title: "Ghana", phone: "+233", fiat: "GHS" },
];

export default function CountryPage() {
  const router = useRouter();

  function choose(code: CountryChoice) {
    saveCountry(code);
    router.push("/signup");
  }

  return (
    <main className="shell" style={{ padding: "2.5rem 0" }}>
      <p className="brand" style={{ fontSize: "1.5rem" }}>
        Bitajo
      </p>
      <section className="rise" style={{ marginTop: "3rem", maxWidth: 640 }}>
        <h1 style={{ marginTop: 0 }}>Where do you live?</h1>
        <p className="muted">
          Launch markets only. Your country locks KYC, phone prefix, and home currency.
        </p>
        <div style={{ display: "grid", gap: "0.85rem", marginTop: "1.5rem" }}>
          {options.map((o) => (
            <button
              key={o.code}
              type="button"
              className="panel"
              onClick={() => choose(o.code)}
              style={{
                textAlign: "left",
                cursor: "pointer",
                color: "inherit",
                display: "grid",
                gap: "0.25rem",
              }}
            >
              <strong style={{ fontSize: "1.15rem" }}>
                {o.title} · {o.code}
              </strong>
              <span className="muted">
                Phone {o.phone} · Home currency {o.fiat}
              </span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
