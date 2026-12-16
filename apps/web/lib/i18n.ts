import { loadLocale, type AppLocale } from "@/lib/prefs";
import { t as cmsT } from "@/lib/cms/ui-strings";

const DICT: Record<AppLocale, Record<string, string>> = {
  en: {},
  fr: {
    "app.search.placeholder": "Rechercher actifs, transactions, personnes",
    "app.home.assets": "Vos actifs",
    "app.home.rates": "Cours du jour",
    "app.home.add": "Ajouter",
    "app.home.cashout": "Retirer",
    "app.home.send": "Envoyer",
    Home: "Accueil",
    Wallets: "Portefeuilles",
    "Buy, sell and swap": "Acheter, vendre et échanger",
    Send: "Envoyer",
    Receive: "Recevoir",
    Transactions: "Transactions",
    Support: "Assistance",
    Settings: "Paramètres",
    Verification: "Vérification",
    Account: "Compte",
    Chat: "Discussion",
    "Close chat": "Fermer",
  },
  ha: {
    "app.search.placeholder": "Nemo kadarori, ma'amaloli, mutane",
    "app.home.assets": "Kadarorin ku",
    "app.home.rates": "Farashin yau",
    "app.home.add": "Ƙara kuɗi",
    "app.home.cashout": "Fitar da kuɗi",
    "app.home.send": "Aika",
    Home: "Gida",
    Wallets: "Wallets",
    Send: "Aika",
    Receive: "Karɓa",
    Support: "Taimako",
    Settings: "Saiti",
    Account: "Asusu",
    Chat: "Hira",
  },
  tw: {
    "app.search.placeholder": "Hwehwɛ sika, dwumadi, nnipa",
    "app.home.assets": "Wo nneɛma",
    "app.home.rates": "Nnɛ rates",
    "app.home.add": "Fa sika ka ho",
    "app.home.cashout": "Yi sika",
    "app.home.send": "Mane",
    Home: "Fie",
    Wallets: "Wallets",
    Send: "Mane",
    Receive: "Gye",
    Support: "Mmoa",
    Settings: "Nhyehyɛe",
    Account: "Akonta",
    Chat: "Nkɔmmɔ",
  },
};

/** CMS string with optional locale overlay for the signed-in shell. */
export function tr(key: string, fallback?: string): string {
  const locale = typeof window === "undefined" ? "en" : loadLocale();
  const local = DICT[locale]?.[key];
  if (local) return local;
  try {
    return cmsT(key);
  } catch {
    return fallback ?? key;
  }
}

export function trLabel(label: string): string {
  const locale = typeof window === "undefined" ? "en" : loadLocale();
  return DICT[locale]?.[label] ?? label;
}
