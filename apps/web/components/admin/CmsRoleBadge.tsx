"use client";

import { useEffect, useState } from "react";
import { cmsFetch } from "@/lib/cms/cms-fetch";
import type { CmsCapability, StaffRoleName } from "@/lib/cms/cms-auth";

type Me = {
  role: StaffRoleName;
  label: string;
  via: string;
  capabilities: CmsCapability[];
  authConfigured: boolean;
  error?: string;
};

export function useCmsMe() {
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await cmsFetch("/api/cms/me");
        const data = (await res.json()) as Me;
        if (!res.ok) throw new Error(data.error ?? "Unauthorized");
        if (!cancelled) {
          setMe(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setMe(null);
          setError(err instanceof Error ? err.message : "Unauthorized");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { me, error, can: (cap: CmsCapability) => Boolean(me?.capabilities.includes(cap)) };
}

export function CmsRoleBadge() {
  const { me, error } = useCmsMe();
  if (error) {
    return (
      <p className="grp" style={{ fontSize: 11, color: "#f59e0b", padding: "4px 12px" }}>
        Set ops key on /ops
      </p>
    );
  }
  if (!me) return null;
  return (
    <p className="grp" style={{ fontSize: 11, color: "#9aa3bf", padding: "4px 12px" }}>
      {me.label}
      {me.via === "dev_open" ? " · dev open" : ""}
    </p>
  );
}
