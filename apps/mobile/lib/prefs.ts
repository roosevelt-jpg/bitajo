import { kvGet, kvSet } from "@/lib/kv";

const HIDE_BALANCES = "hide-balances";

let hideBalances = false;
const listeners = new Set<() => void>();

export function areBalancesHidden(): boolean {
  return hideBalances;
}

export function subscribePrefs(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function hydratePrefs(): Promise<void> {
  const raw = await kvGet(HIDE_BALANCES);
  hideBalances = raw === "1";
  listeners.forEach((l) => l());
}

export async function setHideBalances(next: boolean): Promise<void> {
  hideBalances = next;
  await kvSet(HIDE_BALANCES, next ? "1" : "0");
  listeners.forEach((l) => l());
}
