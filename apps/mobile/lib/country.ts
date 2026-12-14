import * as SecureStore from "expo-secure-store";

const KEY = "bitajo_country";

export type LaunchCountry = "NG" | "GH";

/** Ghana / Cedis is the default display market until the user picks otherwise. */
export const DEFAULT_COUNTRY: LaunchCountry = "GH";

export async function saveCountry(code: LaunchCountry) {
  await SecureStore.setItemAsync(KEY, code);
}

export async function loadCountry(): Promise<LaunchCountry> {
  try {
    const v = await SecureStore.getItemAsync(KEY);
    if (v === "NG" || v === "GH") return v;
    return DEFAULT_COUNTRY;
  } catch {
    return DEFAULT_COUNTRY;
  }
}

export function phonePrefix(code: LaunchCountry) {
  return code === "GH" ? "+233" : "+234";
}

export function homeFiat(code: LaunchCountry) {
  return code === "NG" ? "NGN" : "GHS";
}
