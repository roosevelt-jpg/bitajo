"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { saveReferralCode } from "@/lib/referral";

/** Short invite link → stash code → signup with ?ref= prefilled. */
export default function ReferralLandingPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();

  useEffect(() => {
    const raw = params?.code ?? "";
    const code = decodeURIComponent(Array.isArray(raw) ? raw[0] : raw).trim();
    if (code) {
      saveReferralCode(code);
      router.replace(`/signup?ref=${encodeURIComponent(code)}`);
      return;
    }
    router.replace("/signup");
  }, [params, router]);

  return (
    <main className="band" style={{ minHeight: "50vh" }}>
      <div className="wrap" style={{ textAlign: "center" }}>
        <p className="muted">Opening your invite…</p>
      </div>
    </main>
  );
}
