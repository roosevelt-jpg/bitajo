"use client";

import { useEffect, useState } from "react";

export const LIVE_TX_LINES = [
  "GH₵7,700 sent · MTN MoMo · just now",
  "$120.00 received · USD account · 1 min ago",
  "0.012 ETH bought · Market · 2 min ago",
  "₦48,200 paid · DSTV · 3 min ago",
];

export const LIVE_TX_FEED = [
  { title: "GH₵7,700 sent", sub: "MTN MoMo · just now" },
  { title: "$120.00 received", sub: "USD account · 1 min ago" },
  { title: "0.012 ETH bought", sub: "Market · 2 min ago" },
  { title: "₦48,200 paid", sub: "DSTV · 3 min ago" },
];

function useMotionIndex(length: number, intervalMs: number) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((value) => (value + 1) % length), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs, length]);

  return index;
}

export function LivePhoneMotion({ lines }: { lines: string[] }) {
  const index = useMotionIndex(lines.length, 2400);
  const line = lines[index] ?? lines[0] ?? "";

  return (
    <div className="phone-live-motion" aria-hidden>
      <span className="phone-live-line" key={line}>
        {line}
      </span>
    </div>
  );
}

export function LivePhoneFeed() {
  const index = useMotionIndex(LIVE_TX_FEED.length, 2200);
  const current = LIVE_TX_FEED[index] ?? LIVE_TX_FEED[0]!;

  return (
    <div className="phone-live-feed" aria-hidden>
      <div className="hero-tx" key={current.title}>
        <b>{current.title}</b>
        <div className="muted">{current.sub}</div>
      </div>
    </div>
  );
}
