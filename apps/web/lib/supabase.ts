/**
 * Browser Supabase Auth client for customer login/signup.
 * Fail-closed without NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY.
 * Magic link / email OTP: use signInWithMagicLink when product enables it.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getAuthEmailRedirectTo } from "@/lib/site-url";

let browserClient: SupabaseClient | null = null;

export function isSupabaseAuthEnabled(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && anon);
}

export function getSupabaseBrowserClient(): SupabaseClient {
  if (!isSupabaseAuthEnabled()) {
    throw new Error(
      "Supabase Auth is not configured (set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY)",
    );
  }
  if (browserClient) return browserClient;
  browserClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim(),
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
    },
  );
  return browserClient;
}

export async function signUpWithPassword(input: {
  email: string;
  password: string;
  /** Override email confirm redirect; defaults to production site /auth/callback. */
  emailRedirectTo?: string;
}) {
  const supabase = getSupabaseBrowserClient();
  const emailRedirectTo =
    input.emailRedirectTo ?? getAuthEmailRedirectTo("/auth/callback");
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo,
    },
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function signInWithPassword(input: {
  email: string;
  password: string;
}) {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });
  if (error) throw new Error(error.message);
  return data;
}

/** Reserved for magic-link / email OTP (not enabled in UI yet). */
export async function signInWithMagicLink(email: string, redirectTo?: string) {
  const supabase = getSupabaseBrowserClient();
  const emailRedirectTo = redirectTo ?? getAuthEmailRedirectTo("/auth/callback");
  const { data, error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo },
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function signOutSupabase() {
  if (!isSupabaseAuthEnabled()) return;
  const supabase = getSupabaseBrowserClient();
  await supabase.auth.signOut();
}
