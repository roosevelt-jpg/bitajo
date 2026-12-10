import Link from "next/link";

export const metadata = { title: "Media library" };

const SEEDED = [
  { key: "home.hero.phone", folder: "marketing", note: "Hero phone mockup" },
  { key: "card.hero.visual", folder: "cards", note: "Virtual card visual" },
  { key: "coin.btc", folder: "coins", note: "BTC asset art" },
  { key: "coin.usdt", folder: "coins", note: "USDT asset art" },
  { key: "giftcard.amazon", folder: "giftcards", note: "Amazon gift card" },
];

export default function AdminMediaPage() {
  return (
    <div className="cms-admin">
      <aside className="side">
        <Link href="/" className="logo" style={{ color: "#fff", padding: "6px 10px 18px" }}>
          bitajo
        </Link>
        <p className="grp" style={{ fontSize: 12, color: "#6c7390", padding: "8px 12px" }}>
          Website content
        </p>
        <Link href="/admin/content">Pages</Link>
        <Link href="/admin/content/globals">Globals</Link>
        <Link href="/admin/content/strings">UI strings</Link>
        <Link href="/admin/content/media" className="on">
          Media
        </Link>
        <Link href="/">View site</Link>
      </aside>
      <div className="body">
        <div className="pagettl">
          <div>
            <h1>Media library</h1>
            <p>
              Seeded asset keys from the prototype. Upload/replace/version restore wires to Prisma{" "}
              <code>MediaAsset</code> + storage adapter next.
            </p>
          </div>
          <button className="btn btn-primary" type="button" disabled>
            Upload (soon)
          </button>
        </div>
        <div className="grid3">
          {SEEDED.map((a) => (
            <div key={a.key} className="card soft stackv" style={{ gap: 8 }}>
              <div
                style={{
                  aspectRatio: "16/10",
                  borderRadius: 12,
                  background: "var(--brand-soft)",
                  display: "grid",
                  placeItems: "center",
                  color: "var(--brand)",
                  fontWeight: 700,
                }}
              >
                {a.folder}
              </div>
              <code style={{ fontSize: 13 }}>{a.key}</code>
              <span className="small muted">{a.note}</span>
              <span className="pill">Seeded</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
