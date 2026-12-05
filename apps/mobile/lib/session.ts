import { setSession as setMemorySession, clearMemorySession, getUserId } from "./api";
import {
  clearSecureSession,
  loadSecureSession,
  saveSecureSession,
} from "./secure-session";

export async function bootstrapSession(): Promise<string | null> {
  const saved = await loadSecureSession();
  if (!saved) return null;
  setMemorySession(saved.accessToken, saved.userId, saved.refreshToken ?? undefined);
  return saved.userId;
}

export async function establishSession(input: {
  accessToken: string;
  refreshToken?: string;
  userId: string;
}) {
  setMemorySession(input.accessToken, input.userId, input.refreshToken);
  await saveSecureSession(input);
}

export async function endSession() {
  clearMemorySession();
  await clearSecureSession();
}

export { getUserId };

export function userIdFromToken(token: string): string | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]!));
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}
