import { router } from "expo-router";
import * as Linking from "expo-linking";

/** Map sawa:// and https://sawamoney.com URLs onto Expo Router paths. */
export function routeFromDeepLink(url: string): string | null {
  try {
    const parsed = Linking.parse(url);
    const path = (parsed.path ?? "").replace(/^\//, "");

    if (path.startsWith("receipt/")) return `/receipt/${path.slice("receipt/".length)}`;
    if (path.startsWith("r/") && path.length > 2) {
      const code = path.slice(2);
      // short receipt refs look like BTJ-…; otherwise treat as referral
      if (code.toUpperCase().startsWith("BTJ")) return `/receipt/${code}`;
      return "/referrals";
    }
    if (path.startsWith("paylink") || path === "paylinks") return "/paylinks";
    if (path.startsWith("asset/")) return `/${path}`;
    if (path.startsWith("receive/")) return `/${path}`;
    if (path.startsWith("invite/")) return "/referrals";
    if (path === "pair" || path.startsWith("pair")) {
      const id = String(parsed.queryParams?.id ?? "");
      const s = String(parsed.queryParams?.s ?? "");
      const p = String(parsed.queryParams?.p ?? "login");
      return `/pair?id=${encodeURIComponent(id)}&s=${encodeURIComponent(s)}&p=${encodeURIComponent(p)}`;
    }

    if (path.startsWith("giftcards/")) return `/${path}`;

    const simple = [
      "buy",
      "sell",
      "swap",
      "send",
      "send-tag",
      "send-bank",
      "send-crypto",
      "scan",
      "usd-account",
      "markets",
      "savings",
      "cards",
      "card-create",
      "card-fund",
      "card-settings",
      "gift-cards",
      "bills",
      "airtime",
      "data",
      "electricity",
      "cable-tv",
      "betting",
      "internet",
      "deposit-ngn",
      "kyc-intro",
      "kyc-bvn",
      "kyc-id",
      "kyc-selfie",
      "kyc-pending",
      "history",
      "notifications",
      "support",
      "usd",
    ];
    if (simple.includes(path)) return `/${path}`;
    return null;
  } catch {
    return null;
  }
}

export function openDeepLink(url: string) {
  const dest = routeFromDeepLink(url);
  if (dest) router.push(dest as never);
}

export function attachDeepLinkListeners(): () => void {
  const sub = Linking.addEventListener("url", ({ url }) => openDeepLink(url));
  void Linking.getInitialURL().then((url) => {
    if (url) openDeepLink(url);
  });
  return () => sub.remove();
}
