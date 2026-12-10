import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { LEGAL_DOCS } from "./seed/pages";

export type FaqItem = {
  id: string;
  category: string;
  question: string;
  answer: string;
  order: number;
  visible: boolean;
  showOnHome: boolean;
};

export type HelpCategory = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  iconKey: string;
  order: number;
};

export type LegalDoc = {
  slug: string;
  title: string;
  version: string;
  effectiveAt: string;
  status: "DRAFT" | "PUBLISHED";
  sections: Array<{ heading: string; body: string }>;
};

type CollectionsFile = {
  faqs: FaqItem[];
  helpCategories: HelpCategory[];
  legal: Record<string, LegalDoc>;
};

const DATA_DIR = path.join(process.cwd(), ".data", "cms");
const STORE_PATH = path.join(DATA_DIR, "collections.json");

function defaults(): CollectionsFile {
  return {
    faqs: [
      {
        id: "faq_home_1",
        category: "payouts",
        question: "How long does a naira payout take?",
        answer:
          "Most payouts reach Nigerian banks in about 5 minutes. Some banks take up to 30 minutes at busy times.",
        order: 10,
        visible: true,
        showOnHome: true,
      },
      {
        id: "faq_home_2",
        category: "kyc",
        question: "What do I need to verify my account?",
        answer:
          "Your BVN or NIN, a government ID and a selfie. Higher limits ask for proof of address.",
        order: 20,
        visible: true,
        showOnHome: true,
      },
      {
        id: "faq_home_3",
        category: "fees",
        question: "What are the fees?",
        answer:
          "Trades include a small spread shown in the rate. Network fees for crypto withdrawals are shown before you confirm. See pricing.",
        order: 30,
        visible: true,
        showOnHome: true,
      },
      {
        id: "faq_home_4",
        category: "crypto",
        question: "Which networks do you support for USDT?",
        answer: "TRC20, ERC20, BEP20 and Solana. Always match the network when sending.",
        order: 40,
        visible: true,
        showOnHome: true,
      },
      {
        id: "faq_help_1",
        category: "crypto",
        question: "I sent crypto on the wrong network. What now?",
        answer:
          "Contact support with the transaction hash. Some networks can be recovered for a fee; others cannot.",
        order: 50,
        visible: true,
        showOnHome: false,
      },
      {
        id: "faq_help_2",
        category: "payouts",
        question: "Why is my withdrawal pending?",
        answer:
          "Large or first-time withdrawals may be reviewed. You'll get a notification once it's approved, usually within 30 minutes.",
        order: 60,
        visible: true,
        showOnHome: false,
      },
      {
        id: "faq_help_3",
        category: "kyc",
        question: "How do I raise my limits?",
        answer: "Go to Settings, then Verification, and complete the next tier.",
        order: 70,
        visible: true,
        showOnHome: false,
      },
      {
        id: "faq_help_4",
        category: "payouts",
        question: "Can I reverse a transfer to the wrong bank account?",
        answer:
          "Bank transfers are final. Contact support right away and we'll ask the receiving bank to return it.",
        order: 80,
        visible: true,
        showOnHome: false,
      },
    ],
    helpCategories: [
      {
        id: "hc_1",
        slug: "account",
        title: "Account and verification",
        subtitle: "KYC tiers, BVN, limits",
        iconKey: "user",
        order: 10,
      },
      {
        id: "hc_2",
        slug: "trading",
        title: "Trading",
        subtitle: "Rates, networks, deposits",
        iconKey: "swap",
        order: 20,
      },
      {
        id: "hc_3",
        slug: "withdrawals",
        title: "Withdrawals",
        subtitle: "Bank payouts, delays",
        iconKey: "send",
        order: 30,
      },
      {
        id: "hc_4",
        slug: "cards",
        title: "Cards",
        subtitle: "Funding, declines, freeze",
        iconKey: "card",
        order: 40,
      },
      {
        id: "hc_5",
        slug: "gift-cards",
        title: "Gift cards",
        subtitle: "Rates, rejections",
        iconKey: "gift",
        order: 50,
      },
      {
        id: "hc_6",
        slug: "security",
        title: "Security",
        subtitle: "2FA, PIN, lost phone",
        iconKey: "shield",
        order: 60,
      },
    ],
    legal: Object.fromEntries(
      Object.values(LEGAL_DOCS).map((d) => [
        d.slug,
        {
          slug: d.slug,
          title: d.title,
          version: "1.0",
          effectiveAt: "2026-01-01",
          status: "PUBLISHED" as const,
          sections: d.sections,
        },
      ]),
    ),
  };
}

export function readCollections(): CollectionsFile {
  try {
    if (!existsSync(STORE_PATH)) return defaults();
    const parsed = JSON.parse(readFileSync(STORE_PATH, "utf8")) as Partial<CollectionsFile>;
    const base = defaults();
    return {
      faqs: parsed.faqs ?? base.faqs,
      helpCategories: parsed.helpCategories ?? base.helpCategories,
      legal: { ...base.legal, ...(parsed.legal ?? {}) },
    };
  } catch {
    return defaults();
  }
}

export function writeCollections(data: CollectionsFile) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf8");
}

export function listFaqs(opts?: { homeOnly?: boolean; visibleOnly?: boolean }): FaqItem[] {
  return readCollections()
    .faqs.filter((f) => {
      if (opts?.visibleOnly !== false && !f.visible) return false;
      if (opts?.homeOnly && !f.showOnHome) return false;
      return true;
    })
    .sort((a, b) => a.order - b.order);
}

export function listHelpCategories(): HelpCategory[] {
  return readCollections()
    .helpCategories.slice()
    .sort((a, b) => a.order - b.order);
}

export function getLegalDoc(slug: string): LegalDoc | null {
  return readCollections().legal[slug] ?? null;
}

export function listLegalDocs(): LegalDoc[] {
  return Object.values(readCollections().legal).sort((a, b) => a.title.localeCompare(b.title));
}
