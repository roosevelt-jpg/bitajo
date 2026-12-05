import * as SecureStore from "expo-secure-store";

const KEY = "bitajo_country";

export type LaunchCountry = "NG" | "GH";

export async function saveCountry(code: LaunchCountry) {
  await SecureStore.setItemAsync(KEY, code);
}

export async function loadCountry(): Promise<LaunchCountry> {
  try {
    const v = await SecureStore.getItemAsync(KEY);
    return v === "GH" ? "GH" : "NG";
  } catch {
    return "NG";
  }
}

export function phonePrefix(code: LaunchCountry) {
  return code === "GH" ? "+233" : "+234";
}

export function homeFiat(code: LaunchCountry) {
  return code === "GH" ? "GHS" : "NGN";
}
