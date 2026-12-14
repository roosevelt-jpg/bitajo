export type CountryChoice = "NG" | "GH";

/** Ghana / Cedis is the default display market until the user picks otherwise. */
export const DEFAULT_COUNTRY: CountryChoice = "GH";

const KEY = "bitajo_country";

export function saveCountry(code: CountryChoice) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, code);
}

export function loadCountry(): CountryChoice | null {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(KEY);
  return v === "NG" || v === "GH" ? v : null;
}
