export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="loading-block panel" role="status" aria-live="polite">
      <div className="spinner" aria-hidden />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  detail,
}: {
  title: string;
  detail?: string;
}) {
  return (
    <div className="empty panel" role="status">
      <strong style={{ color: "var(--text)" }}>{title}</strong>
      {detail ? <p className="muted" style={{ margin: 0, maxWidth: 320 }}>{detail}</p> : null}
    </div>
  );
}

export function StatusMessage({
  kind,
  children,
}: {
  kind: "error" | "ok" | "info";
  children: React.ReactNode;
}) {
  const cls =
    kind === "error" ? "status status-error" : kind === "ok" ? "status status-ok" : "status status-info";
  return (
    <div className={cls} role={kind === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}

export function SuccessMark({ label }: { label: string }) {
  return (
    <div className="stack" style={{ placeItems: "center", textAlign: "center", padding: "1rem 0" }}>
      <div className="success-check" aria-hidden>
        ✓
      </div>
      <p style={{ margin: 0, fontWeight: 600 }}>{label}</p>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  country,
}: {
  title: string;
  subtitle?: string;
  country?: string;
}) {
  return (
    <header className="stack" style={{ gap: "0.35rem", paddingTop: "0.35rem" }}>
      <div className="row" style={{ alignItems: "baseline" }}>
        <h1 style={{ margin: 0, fontSize: "1.55rem", fontWeight: 600 }}>{title}</h1>
        {country ? <span className="badge">{country}</span> : null}
      </div>
      {subtitle ? <p className="muted" style={{ margin: 0, lineHeight: 1.45 }}>{subtitle}</p> : null}
    </header>
  );
}
