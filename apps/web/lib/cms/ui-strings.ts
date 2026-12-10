const STRINGS: Record<string, { value: string; description?: string }> = {
  "auth.login.title": { value: "Welcome back", description: "Login heading" },
  "auth.login.lead": { value: "Log in to your BITAJO account." },
  "auth.login.submit": { value: "Log in" },
  "auth.login.forgot": { value: "Forgot?" },
  "auth.login.new": { value: "New to BITAJO?" },
  "auth.login.create": { value: "Create an account" },
  "auth.signup.title": { value: "Create your account" },
  "auth.signup.lead": { value: "Free to open. No monthly fees." },
  "auth.signup.submit": { value: "Create account" },
  "auth.signup.haveAccount": { value: "Already have an account?" },
  "auth.signup.login": { value: "Log in" },
  "auth.side.headline": { value: "Your dollars, crypto and naira in one app." },
  "auth.side.body": {
    value: "Get paid globally, convert at clear rates, and cash out to local banks in minutes.",
  },
  "auth.help": { value: "Help" },
};

/** CMS UiString helper — falls back to defaultValue. */
export function t(key: string): string {
  return STRINGS[key]?.value ?? key;
}
