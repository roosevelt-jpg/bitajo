/**
 * Key-value cache for CMS content + prefs.
 * Prefers MMKV in native/EAS builds; falls back to AsyncStorage (Expo Go / web).
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "bitajo:";

type KvBackend = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

function createBackend(): KvBackend {
  try {
    // Optional native module — require keeps Expo Go usable without MMKV.
    const { MMKV } = require("react-native-mmkv") as {
      MMKV: new (opts?: { id?: string }) => {
        getString: (k: string) => string | undefined;
        set: (k: string, v: string) => void;
      };
    };
    const store = new MMKV({ id: "bitajo" });
    return {
      getItem: async (key) => store.getString(key) ?? null,
      setItem: async (key, value) => {
        store.set(key, value);
      },
    };
  } catch {
    return {
      getItem: (key) => AsyncStorage.getItem(key),
      setItem: (key, value) => AsyncStorage.setItem(key, value),
    };
  }
}

const backend = createBackend();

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
