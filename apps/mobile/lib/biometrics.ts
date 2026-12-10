import * as LocalAuthentication from "expo-local-authentication";
import {
  isBiometricUnlockEnabled,
  loadSecureSession,
  setBiometricUnlockEnabled,
} from "./secure-session";

export async function biometricsAvailable(): Promise<{
  hardware: boolean;
  enrolled: boolean;
}> {
  const hardware = await LocalAuthentication.hasHardwareAsync();
  const enrolled = hardware
    ? await LocalAuthentication.isEnrolledAsync()
    : false;
  return { hardware, enrolled };
}

export async function enableBiometricUnlock(): Promise<boolean> {
  const { hardware, enrolled } = await biometricsAvailable();
  if (!hardware || !enrolled) return false;
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: "Enable Bitajo biometric unlock",
    cancelLabel: "Cancel",
    disableDeviceFallback: false,
  });
  if (!result.success) return false;
  await setBiometricUnlockEnabled(true);
  return true;
}

export async function unlockWithBiometrics(): Promise<{
  accessToken: string;
  userId: string;
} | null> {
  if (!(await isBiometricUnlockEnabled())) return null;
  const { hardware, enrolled } = await biometricsAvailable();
  if (!hardware || !enrolled) return null;

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: "Unlock Bitajo",
    cancelLabel: "Use password",
    disableDeviceFallback: false,
  });
  if (!result.success) return null;

  const session = await loadSecureSession();
  if (!session) return null;
  return { accessToken: session.accessToken, userId: session.userId };
}

/** Face ID / device auth for sensitive actions (card PAN, etc.). */
export async function authenticateSensitive(
  promptMessage = "Confirm it's you",
): Promise<boolean> {
  const { hardware, enrolled } = await biometricsAvailable();
  if (!hardware || !enrolled) {
    // Dev / simulator: allow through so flows remain testable.
    return true;
  }
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: "Cancel",
    disableDeviceFallback: false,
  });
  return result.success;
}
