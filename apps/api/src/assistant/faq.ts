export type FaqEntry = {
  question: string;
  answer: string;
  href?: string;
};

export const SAWA_FAQS: FaqEntry[] = [
  {
    question: "How long does a naira payout take?",
    answer:
      "Most payouts reach Nigerian banks in about 5 minutes. Some banks take up to 30 minutes at busy times.",
    href: "/withdraw",
  },
  {
    question: "What do I need to verify my account?",
    answer:
      "Your BVN or NIN, a government ID and a selfie. Higher limits ask for proof of address.",
    href: "/kyc",
  },
  {
    question: "What are the fees?",
    answer:
      "Trades include a small spread shown in the rate. Network fees for crypto withdrawals are shown before you confirm. See pricing.",
    href: "/convert",
  },
  {
    question: "Which networks do you support for USDT?",
    answer: "TRC20, ERC20, BEP20 and Solana. Always match the network when sending.",
    href: "/deposit",
  },
  {
    question: "I sent crypto on the wrong network. What now?",
    answer:
      "Contact support with the transaction hash. Some networks can be recovered for a fee; others cannot.",
    href: "/support",
  },
  {
    question: "Why is my withdrawal pending?",
    answer:
      "Large or first-time withdrawals may be reviewed. You'll get a notification once it's approved, usually within 30 minutes.",
    href: "/history",
  },
  {
    question: "How do I raise my limits?",
    answer: "Go to Settings, then Verification, and complete the next tier.",
    href: "/kyc",
  },
  {
    question: "Can I reverse a transfer to the wrong bank account?",
    answer:
      "Bank transfers are final. Contact support right away and we'll ask the receiving bank to return it.",
    href: "/support",
  },
  {
    question: "How do I add money?",
    answer:
      "Open Wallets or Add money. You can receive local currency to your account details, or receive crypto on the network shown for that asset.",
    href: "/deposit",
  },
  {
    question: "How do I send money?",
    answer:
      "Open Send, choose the person or bank details, enter the amount, and confirm with your PIN. The receipt stays in Transactions.",
    href: "/send",
  },
  {
    question: "How do I buy, sell, or swap?",
    answer:
      "Open Buy, sell and swap. Pick the asset you pay with and the asset you want. The rate and the amount you receive are shown before you confirm.",
    href: "/convert",
  },
  {
    question: "How do virtual cards work?",
    answer:
      "Cards need identity verification. A virtual USD card can be issued for online payments. The full card number is never stored in the app. You can freeze the card from the Cards page.",
    href: "/cards",
  },
  {
    question: "How do gift cards work?",
    answer:
      "On Gift cards you can sell a card for local currency or buy a brand when that brand is available. The face value and the amount you receive are shown before you submit.",
    href: "/gift-cards",
  },
  {
    question: "How do bills and airtime work?",
    answer:
      "Open Bills and airtime, choose the biller, enter the account or phone number, and confirm the amount. The payment appears in Transactions.",
    href: "/bills",
  },
  {
    question: "How does savings work?",
    answer:
      "Open Savings to start a plan. You choose the amount and how often it runs. You can pause or cancel the plan from the same page.",
    href: "/savings",
  },
  {
    question: "What is the USD account?",
    answer:
      "The USD account page shows your dollar receive details after the account is ready. Incoming dollars stay in the USD wallet until you convert or send them.",
    href: "/usd",
  },
  {
    question: "How do I hold both naira and cedis?",
    answer:
      "On Home, use the cross-hold option. Local deposits stay in your home currency, and you can hold the other local currency after you opt in.",
    href: "/home",
  },
  {
    question: "How do I set a PIN or authenticator?",
    answer:
      "Open Settings. You can set a 6-digit transaction PIN and enroll an authenticator for withdrawals and new devices.",
    href: "/security",
  },
  {
    question: "How do I change my profile photo?",
    answer: "Open Settings, choose a photo, and save it. The photo appears in the account header.",
    href: "/security",
  },
  {
    question: "How do referrals work?",
    answer:
      "Open Rewards and share your invite link. The reward is paid after the invited person completes a qualifying first trade.",
    href: "/referrals",
  },
  {
    question: "How do I get a statement?",
    answer:
      "Open Transactions to see deposits, payouts, transfers, and trades. The assistant can also read your recent activity and point you to the receipt.",
    href: "/history",
  },
  {
    question: "How do I contact a person?",
    answer:
      "Ask the assistant to talk to a person. It sends the conversation to support, and a person replies on the ticket.",
    href: "/support",
  },
];

export function tokenize(question: string): string[] {
  return question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3);
}

export function matchFaqs(question: string): Array<FaqEntry & { score: number }> {
  const tokens = tokenize(question);
  if (!tokens.length) return [];
  return SAWA_FAQS.map((faq) => {
    const questionHay = faq.question.toLowerCase();
    const answerHay = faq.answer.toLowerCase();
    const score = tokens.reduce((sum, token) => {
      if (questionHay.includes(token)) return sum + 2;
      if (answerHay.includes(token)) return sum + 1;
      return sum;
    }, 0);
    return { ...faq, score };
  })
    .filter((faq) => faq.score > 0)
    .sort((a, b) => b.score - a.score);
}
