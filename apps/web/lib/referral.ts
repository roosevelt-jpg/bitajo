const REF_KEY = "sawa_referral_code";

/** Persist invite code from /r/[code] or ?ref= so signup can apply it. */
export function saveReferralCode(code: string) {
  if (typeof window === "undefined") return;
  const cleaned = code.trim();
  if (!cleaned) return;
  window.localStorage.setItem(REF_KEY, cleaned);
}

export function loadReferralCode(): string | null {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(REF_KEY);
  return v?.trim() ? v.trim() : null;
}

export function clearReferralCode() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(REF_KEY);
}

/** Public invite URL: https://sawamoney.com/r/CODE */
export function referralInviteUrl(code: string, origin?: string): string {
  const base = (origin ?? (typeof window !== "undefined" ? window.location.origin : "")).replace(
    /\/$/,
    "",
  );
  return `${base}/r/${encodeURIComponent(code.trim())}`;
}
