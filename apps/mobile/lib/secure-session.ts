import * as SecureStore from "expo-secure-store";

const ACCESS_KEY = "bitajo_access_token";
const REFRESH_KEY = "bitajo_refresh_token";
const USER_KEY = "bitajo_user_id";
const BIOMETRIC_KEY = "bitajo_biometric_enabled";

export async function saveSecureSession(input: {
  accessToken: string;
  refreshToken?: string;
  userId: string;
}) {
  await SecureStore.setItemAsync(ACCESS_KEY, input.accessToken);
  await SecureStore.setItemAsync(USER_KEY, input.userId);
  if (input.refreshToken) {
    await SecureStore.setItemAsync(REFRESH_KEY, input.refreshToken);
  }
}

export async function loadSecureSession(): Promise<{
  accessToken: string;
  refreshToken: string | null;
  userId: string;
} | null> {
  const accessToken = await SecureStore.getItemAsync(ACCESS_KEY);
  const userId = await SecureStore.getItemAsync(USER_KEY);
  if (!accessToken || !userId) return null;
  const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY);
  return { accessToken, refreshToken, userId };
}

export async function clearSecureSession() {
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
  await SecureStore.deleteItemAsync(USER_KEY);
}

export async function setBiometricUnlockEnabled(enabled: boolean) {
  await SecureStore.setItemAsync(BIOMETRIC_KEY, enabled ? "1" : "0");
}

export async function isBiometricUnlockEnabled(): Promise<boolean> {
  return (await SecureStore.getItemAsync(BIOMETRIC_KEY)) === "1";
}
