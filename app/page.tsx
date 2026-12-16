import Link from "next/link";

// Placeholder landing page. The real marketing page (hero, track record,
// pricing, disclosures) lives for now as a Claude Design artifact — port its
// content here, or keep that page as the public marketing site and have this
// root route redirect straight to /login once DNS is wired up.
export default function Home() {
  return (
    <main className="page">
      <div className="panel" style={{ maxWidth: 560, textAlign: "center", gap: 20 }}>
        <h1 style={{ fontSize: 28 }}>SharkBot Alerts</h1>
        <p className="muted">
          Live scalp signal alerts for BTC, ETH and SOL on Kalshi, plus a dashboard
          with full alert history.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <Link href="/signup">
            <button>Start 7-day free trial</button>
          </Link>
          <Link href="/login" className="muted" style={{ alignSelf: "center" }}>
            Log in
          </Link>
        </div>
      </div>
    </main>
  );
}
