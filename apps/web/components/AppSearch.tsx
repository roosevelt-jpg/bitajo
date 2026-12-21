"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, loadUserId } from "@/lib/api";
import { tr } from "@/lib/i18n";

type Hit = { href: string; title: string; detail: string; kind: string };

const PAGES: Hit[] = [
  { href: "/home", title: "Home", detail: "Balances and quick actions", kind: "Page" },
  { href: "/deposit", title: "Wallets", detail: "Add money and receive", kind: "Page" },
  { href: "/convert", title: "WorldWallet", detail: "Buy, sell and convert currencies", kind: "Page" },
  { href: "/p2p", title: "P2P market", detail: "Escrow exchange between members", kind: "Page" },
  { href: "/send", title: "People", detail: "Send, request, split, recurring", kind: "Page" },
  { href: "/get-paid", title: "Get paid", detail: "Receive client payments and cash out locally", kind: "Page" },
  { href: "/salary", title: "Salary in", detail: "Get paid into Sawa", kind: "Page" },
  { href: "/history", title: "Transactions", detail: "Receipts and statements", kind: "Page" },
  { href: "/cards", title: "Cards", detail: "Limits, freeze, merchant blocks", kind: "Page" },
  { href: "/gift-cards", title: "Gift cards", detail: "Buy or sell gift cards", kind: "Page" },
  { href: "/bills", title: "Bills and airtime", detail: "Airtime, data, electricity, cable", kind: "Page" },
  { href: "/subscriptions", title: "Subscriptions", detail: "Track and cancel recurring bills", kind: "Page" },
  { href: "/savings", title: "Pots", detail: "Goal vaults with auto-save", kind: "Page" },
  { href: "/usd", title: "USD account", detail: "Dollar receive details", kind: "Page" },
  { href: "/portal", title: "Business", detail: "Merchant API keys and pay links", kind: "Page" },
  { href: "/support", title: "Support", detail: "Assistant and tickets", kind: "Page" },
  { href: "/security", title: "Settings", detail: "Profile, PIN, theme, language", kind: "Page" },
  { href: "/kyc", title: "Verification", detail: "Limits and identity", kind: "Page" },
  { href: "/referrals", title: "Rewards", detail: "Invite friends", kind: "Page" },
];

export function AppSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [tx, setTx] = useState<Hit[]>([]);
  const [wallets, setWallets] = useState<Hit[]>([]);

  useEffect(() => {
    const userId = loadUserId();
    if (!userId) return;
    void Promise.all([
      api.getBalances(userId).catch(() => null),
      api.history(userId).catch(() => null),
    ]).then(([balances, history]) => {
      if (balances?.balances) {
        setWallets(
          balances.balances.map((row) => ({
            href: "/deposit",
            title: row.assetCode,
            detail: `Balance ${row.available}`,
            kind: "Wallet",
          })),
        );
      }
      if (history?.items) {
        setTx(
          history.items.slice(0, 20).map((item) => ({
            href: "/history",
            title: `${item.type} ${item.status}`,
            detail: `${item.assetCode} · ${new Date(item.createdAt).toLocaleString()}`,
            kind: "Transaction",
          })),
        );
      }
    });
  }, []);

  const hits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 1) return [];
    const pool = [...PAGES, ...wallets, ...tx];
    return pool
      .filter((hit) => `${hit.title} ${hit.detail} ${hit.kind}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query, tx, wallets]);

  return (
    <div className="search" style={{ position: "relative", flex: 1 }}>
      <input
        aria-label="Search"
        placeholder={tr("app.search.placeholder")}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && hits[0]) {
            event.preventDefault();
            router.push(hits[0].href);
            setOpen(false);
          }
        }}
      />
      {open && query.trim() ? (
        <div
          className="card"
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            right: 0,
            zIndex: 50,
            padding: 8,
            maxHeight: 320,
            overflow: "auto",
          }}
        >
          {hits.length === 0 ? (
            <p className="small muted" style={{ margin: 8 }}>
              No matches for “{query.trim()}”
            </p>
          ) : (
            hits.map((hit) => (
              <Link
                key={`${hit.kind}-${hit.href}-${hit.title}-${hit.detail}`}
                href={hit.href}
                className="li"
                style={{ textDecoration: "none", color: "inherit", borderRadius: 10 }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setOpen(false);
                  setQuery("");
                }}
              >
                <div className="grow">
                  <div className="t">{hit.title}</div>
                  <div className="s">
                    {hit.kind} · {hit.detail}
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
