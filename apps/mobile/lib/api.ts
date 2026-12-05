const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";

let accessToken: string | null = null;
let userId: string | null = null;

export function setSession(token: string, id: string) {
  accessToken = token;
  userId = id;
}

export function getUserId() {
  return userId;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await fetch(`${API_URL}/v1${path}`, { ...init, headers });
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body?.message ?? res.statusText);
  }
  return body as T;
}

export const mobileApi = {
  login: (email: string, password: string, deviceFingerprint: string) =>
    request<{ accessToken: string; refreshToken: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, deviceFingerprint }),
    }),
  balances: (id: string) =>
    request<{
      homeFiat: string;
      balances: Array<{ assetCode: string; available: number }>;
    }>(`/wallets/${id}`),
};
