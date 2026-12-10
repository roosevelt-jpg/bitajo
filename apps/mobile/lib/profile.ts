import { kvGetJson, kvSetJson } from "./kv";

export type UserProfile = {
  firstName: string;
  lastName: string;
  dob: string;
  tag: string;
  email: string;
  phone: string;
};

const KEY = "user.profile";

const EMPTY: UserProfile = {
  firstName: "",
  lastName: "",
  dob: "",
  tag: "",
  email: "",
  phone: "",
};

let cache: UserProfile | null = null;

export async function loadProfile(): Promise<UserProfile> {
  if (cache) return cache;
  const stored = await kvGetJson<UserProfile>(KEY);
  cache = { ...EMPTY, ...(stored ?? {}) };
  return cache;
}

export async function saveProfile(patch: Partial<UserProfile>): Promise<UserProfile> {
  const next = { ...(await loadProfile()), ...patch };
  cache = next;
  await kvSetJson(KEY, next);
  return next;
}

export function profileDisplayName(p: UserProfile): string {
  const full = `${p.firstName} ${p.lastName}`.trim();
  if (full) return full;
  if (p.tag) return `@${p.tag.replace(/^@/, "")}`;
  if (p.email) return p.email.split("@")[0] ?? p.email;
  return "";
}

export function profileInitials(p: UserProfile): string {
  const a = p.firstName.trim().charAt(0);
  const b = p.lastName.trim().charAt(0);
  if (a || b) return `${a}${b}`.toUpperCase() || "?";
  const tag = p.tag.replace(/^@/, "").trim();
  if (tag.length >= 2) return tag.slice(0, 2).toUpperCase();
  if (p.email) return p.email.slice(0, 2).toUpperCase();
  return "?";
}
