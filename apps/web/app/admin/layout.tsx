"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api, loadUserId } from "@/lib/api";
import { readOpsStaffKey } from "@/lib/cms/ops-key";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const userId = loadUserId();
    if (!userId && !readOpsStaffKey()) {
      router.replace("/login");
      return;
    }
    void (async () => {
      if (readOpsStaffKey()) {
        try {
          const me = await api.opsMe();
          if (me.role) {
            setAllowed(true);
            return;
          }
        } catch {
          // fall through to the signed-in staff role
        }
      }
      if (!userId) {
        router.replace("/login");
        return;
      }
      try {
        const profile = await api.profile(userId);
        if (!profile.staffRole) {
          router.replace("/home");
          return;
        }
        setAllowed(true);
      } catch {
        router.replace("/home");
      }
    })();
  }, [router]);

  if (!allowed) return <p style={{ padding: 24 }}>Checking staff access…</p>;
  return children;
}
