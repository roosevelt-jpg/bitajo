/**
 * Small key-value cache for CMS content.
 * AsyncStorage today; swap the backend to MMKV when EAS/dev builds are standard.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "bitajo:";

export async function kvGet(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export async function kvSet(key: string, value: string): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFIX + key, value);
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
