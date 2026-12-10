/**
 * Small key-value cache for CMS content + prefs.
 *
 * AsyncStorage today (works in Expo Go). For production EAS builds, replace
 * `backend` with a thin MMKV adapter:
 *
 *   import { MMKV } from "react-native-mmkv";
 *   const store = new MMKV();
 *   const backend = {
 *     getItem: async (k: string) => store.getString(k) ?? null,
 *     setItem: async (k: string, v: string) => { store.set(k, v); },
 *   };
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "bitajo:";

type KvBackend = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

const backend: KvBackend = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
};

export async function kvGet(key: string): Promise<string | null> {
  try {
    return await backend.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export async function kvSet(key: string, value: string): Promise<void> {
  try {
    await backend.setItem(PREFIX + key, value);
  } catch {
    // ignore quota / unavailable store
  }
}

export async function kvGetJson<T>(key: string): Promise<T | null> {
  const raw = await kvGet(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function kvSetJson(key: string, value: unknown): Promise<void> {
  await kvSet(key, JSON.stringify(value));
}
