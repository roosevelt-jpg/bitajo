/**
 * Screenshot / screen-record guard for sensitive surfaces (card PAN).
 * Uses expo-screen-capture when installed; otherwise a no-op so Expo Go still runs.
 */

type CaptureMod = {
  preventScreenCaptureAsync?: () => Promise<void>;
  allowScreenCaptureAsync?: () => Promise<void>;
};

function loadMod(): CaptureMod | null {
  try {
    // Optional peer — not required in Expo Go / typecheck without the package.
    return require("expo-screen-capture") as CaptureMod;
  } catch {
    return null;
  }
}

export async function preventScreenCapture(): Promise<boolean> {
  const mod = loadMod();
  if (!mod?.preventScreenCaptureAsync) return false;
  await mod.preventScreenCaptureAsync();
  return true;
}

export async function allowScreenCapture(): Promise<void> {
  const mod = loadMod();
  if (!mod?.allowScreenCaptureAsync) return;
  await mod.allowScreenCaptureAsync();
}
