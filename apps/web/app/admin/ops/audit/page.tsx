"use client";

import { useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

export default function AdminAuditPage() {
  const [items, setItems] = useState<
    Array<{ id: string; action: string; entityType: string; createdAt: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api
      .opsAudit()
      .then((r) => setItems(r.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminChrome
      title="Audit log"
      subtitle="Every staff action returned by /ops/audit."
      active="/admin/ops/audit"
    >
      {loading ? <LoadingBlock label="Loading audit…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      {!loading && !error ? (
        <div className="tablewrap">
          <table className="stack">
            <thead>
              <tr>
                <th>Time</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Id</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id}>
                  <td data-l="Time">{new Date(row.createdAt).toLocaleString()}</td>
                  <td data-l="Action">{row.action}</td>
                  <td data-l="Entity">{row.entityType}</td>
                  <td data-l="Id">
                    <code>{row.id}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </AdminChrome>
  );
}
