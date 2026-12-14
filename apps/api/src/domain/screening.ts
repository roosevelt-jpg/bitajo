/**
 * Mock sanctions / PEP screening vendor — produces ScreeningHit-shaped matches.
 * Default token lists. Live Youverify screening is wired on the KYC vendor; staff still decides tier.
 */

export type ScreeningListName =
  | "MOCK_OFAC"
  | "MOCK_UN"
  | "MOCK_PEP"
  | "YOUVERIFY_SANCTIONS"
  | "YOUVERIFY_PEP";

export interface ScreeningSubject {
  email: string;
  phone: string;
  fullName?: string;
  countryCode?: string;
}

export interface ScreeningMatch {
  listName: ScreeningListName;
  matchData: Record<string, unknown>;
  severity: "block" | "review";
}

/** Deterministic mock lists — tokens that force hits for tests/demo. */
const OFAC_TOKENS = ["sanction", "ofac-block", "blocked-person"];
const UN_TOKENS = ["un-sanction", "designated"];
const PEP_TOKENS = ["pep-", "minister-", "ambassador-"];

export function runMockScreening(subject: ScreeningSubject): ScreeningMatch[] {
  const hay = `${subject.email} ${subject.phone} ${subject.fullName ?? ""}`.toLowerCase();
  const matches: ScreeningMatch[] = [];

  for (const token of OFAC_TOKENS) {
    if (hay.includes(token)) {
      matches.push({
        listName: "MOCK_OFAC",
        severity: "block",
        matchData: {
          reason: "token_match",
          token,
          vendor: "mock-sanctions",
          subject: { email: subject.email, phone: subject.phone },
        },
      });
      break;
    }
  }

  for (const token of UN_TOKENS) {
    if (hay.includes(token)) {
      matches.push({
        listName: "MOCK_UN",
        severity: "block",
        matchData: {
          reason: "token_match",
          token,
          vendor: "mock-sanctions",
        },
      });
      break;
    }
  }

  for (const token of PEP_TOKENS) {
    if (hay.includes(token)) {
      matches.push({
        listName: "MOCK_PEP",
        severity: "review",
        matchData: {
          reason: "pep_token_match",
          token,
          vendor: "mock-pep",
          note: "Politically exposed person — analyst review required",
        },
      });
      break;
    }
  }

  return matches;
}

export function screeningCleared(matches: ScreeningMatch[]): boolean {
  return matches.length === 0;
}
