"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { api, loadUserId } from "@/lib/api";

type Item = {
  id: string;
  title: string;
  detail: string;
  href: string;
  createdAt: string;
  read: boolean;
};

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  async function load() {
    const userId = loadUserId();
    if (!userId) {
      setItems([]);
      setUnread(0);
      return;
    }
    try {
      const data = await api.notifications(userId);
      setItems(data.items);
      setUnread(data.unread);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load notifications");
    }
  }

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (!next) return;
    await load();
    const userId = loadUserId();
    if (!userId) return;
    try {
      await api.markNotificationsRead(userId);
      setUnread(0);
      setItems((current) => current.map((item) => ({ ...item, read: true })));
    } catch {
      /* badge stays until the next successful open */
    }
  }

  return (
    <div ref={box} style={{ position: "relative" }}>
      <button
        type="button"
        className="iconbtn"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => void toggle()}
      >
        <Icon name="bell" />
        {unread > 0 ? (
          <span
            style={{
              position: "absolute",
              top: 4,
              right: 4,
              minWidth: 16,
              height: 16,
              padding: "0 4px",
              borderRadius: 999,
              background: "var(--down)",
              color: "#fff",
              fontSize: 10,
              fontWeight: 700,
              lineHeight: "16px",
            }}
          >
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div
          className="card"
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 8px)",
            width: "min(320px, calc(100vw - 24px))",
            zIndex: 50,
            boxShadow: "var(--shadow)",
          }}
        >
          <div className="row between" style={{ marginBottom: 8 }}>
            <strong>Notifications</strong>
            <Link href="/history" className="small" onClick={() => setOpen(false)}>
              Activity
            </Link>
          </div>
          {error ? <p className="small" style={{ margin: 0 }}>{error}</p> : null}
          {!error && items.length === 0 ? (
            <p className="small muted" style={{ margin: 0 }}>
              No account activity yet. Deposits, transfers, and support replies will show here.
            </p>
          ) : null}
          <div className="stackv" style={{ gap: 6, maxHeight: 320, overflow: "auto" }}>
            {items.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setOpen(false)}
                style={{ textDecoration: "none", color: "inherit", padding: "6px 0", borderBottom: "1px solid var(--line)" }}
              >
                <div style={{ fontWeight: item.read ? 500 : 700, fontSize: 13 }}>{item.title}</div>
                <div className="small muted">{item.detail}</div>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
