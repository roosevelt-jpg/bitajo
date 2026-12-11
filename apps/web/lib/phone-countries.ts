import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

export type PhoneCountry = {
  iso: CountryCode;
  name: string;
  dialCode: string;
  callingCode: string;
};

const DISPLAY = new Intl.DisplayNames(["en"], { type: "region" });

/** Prefer launch markets at the top of the picker. */
const PINNED: CountryCode[] = ["NG", "GH"];

let cache: PhoneCountry[] | null = null;

export function listPhoneCountries(): PhoneCountry[] {
  if (cache) return cache;
  const all = getCountries().map((iso) => {
    const callingCode = getCountryCallingCode(iso);
    return {
      iso,
      name: DISPLAY.of(iso) ?? iso,
      dialCode: `+${callingCode}`,
      callingCode,
    };
  });
  all.sort((a, b) => {
    const ai = PINNED.indexOf(a.iso);
    const bi = PINNED.indexOf(b.iso);
    if (ai !== -1 || bi !== -1) {
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    }
    return a.name.localeCompare(b.name);
  });
  cache = all;
  return all;
}

export function findPhoneCountry(iso: string): PhoneCountry | undefined {
  return listPhoneCountries().find((c) => c.iso === iso);
}

export function defaultPhoneIso(homeCountry?: string | null): CountryCode {
  if (homeCountry === "NG" || homeCountry === "GH") return homeCountry;
  return "NG";
}

/**
 * Remove a leading dial code from the input when the prefix addon already shows it
 * (fixes the old "+233" / "+234" duplication).
 */
export function stripDialCodePrefix(value: string, dialCode: string): string {
  let v = value.trim();
  if (!v) return "";
  const code = dialCode.replace(/\s/g, "");
  const bare = code.replace(/^\+/, "");
  if (v.startsWith(code)) v = v.slice(code.length);
  else if (v.startsWith(`+${bare}`)) v = v.slice(bare.length + 1);
  else if (v.startsWith(`00${bare}`)) v = v.slice(2 + bare.length);
  return v.replace(/^[\s\-()]+/, "");
}

/** Build E.164 from selected ISO + national number digits. Falls back to concatenation. */
export function toE164(iso: CountryCode, national: string): string {
  const cleaned = national.replace(/[^\d]/g, "");
  if (!cleaned) return `+${getCountryCallingCode(iso)}`;
  const parsed = parsePhoneNumberFromString(cleaned, iso);
  if (parsed) return parsed.format("E.164");
  return `+${getCountryCallingCode(iso)}${cleaned}`;
}

export function filterPhoneCountries(query: string): PhoneCountry[] {
  const q = query.trim().toLowerCase();
  if (!q) return listPhoneCountries();
  const qDigits = q.replace(/[^\d+]/g, "");
  return listPhoneCountries().filter((c) => {
    if (c.name.toLowerCase().includes(q)) return true;
    if (c.iso.toLowerCase().includes(q)) return true;
    if (
      qDigits &&
      (c.dialCode.includes(qDigits) || c.callingCode.includes(qDigits.replace(/^\+/, "")))
    ) {
      return true;
    }
    return false;
  });
}
