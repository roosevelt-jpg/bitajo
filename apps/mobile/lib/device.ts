import * as SecureStore from "expo-secure-store";

const KEY = "bitajo_device_fingerprint";

function randomId() {
  return `expo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Stable device fingerprint for auth binding (SecureStore). */
export async function getDeviceFingerprint(): Promise<string> {
  try {
    const existing = await SecureStore.getItemAsync(KEY);
    if (existing) return existing;
    const next = randomId();
    await SecureStore.setItemAsync(KEY, next);
    return next;
  } catch {
    return randomId();
  }
}
