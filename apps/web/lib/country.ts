export type CountryChoice = "NG" | "GH";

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
