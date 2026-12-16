import { redirect } from "next/navigation";
import { getSessionSubscriberId } from "@/lib/auth";
import { findSubscriberById } from "@/lib/db";
import { fetchAllMemberFeeds } from "@/lib/sharkbot";
import RecentSignals from "./recent-signals";
import TelegramPanel from "./telegram-panel";

const ACTIVE_STATUSES = new Set(["trialing", "active"]);

export default async function DashboardPage() {
  const subscriberId = await getSessionSubscriberId();
  if (!subscriberId) {
    redirect("/login");
  }

  const subscriber = await findSubscriberById(subscriberId!);
  if (!subscriber) {
    redirect("/login");
  }

  if (!ACTIVE_STATUSES.has(subscriber!.subscription_status)) {
    // No active trial/subscription — send them to pay before seeing data.
    redirect("/signup");
  }

  const feeds = await fetchAllMemberFeeds();

  return (
    <main className="page" style={{ alignItems: "stretch", maxWidth: 960, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
        <h1 style={{ fontSize: 24 }}>SharkBot Alerts</h1>
        <form action="/api/auth/logout" method="post">
          <button type="submit" style={{ background: "transparent", border: "1px solid rgba(255,255,255,.16)", color: "#eef1fb" }}>
            Log out
          </button>
        </form>
      </div>

      <div className="panel" style={{ maxWidth: "none", marginBottom: 24 }}>
        <p className="muted" style={{ margin: 0 }}>
          Status: <strong style={{ color: "#00f08a" }}>{subscriber!.subscription_status}</strong>
        </p>
      </div>

      <TelegramPanel subscriber={subscriber!} />

      <RecentSignals />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
        {(["BTC", "ETH", "SOL"] as const).map((asset) => {
          const feed = feeds[asset] as any;
          return (
            <div className="panel" key={asset} style={{ maxWidth: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ fontSize: 16 }}>{asset}</h2>
                <span className="muted">{feed?.status ?? "—"}</span>
              </div>
              {feed?.error ? (
                <p className="error">{feed.error}</p>
              ) : (
                <>
                  <p style={{ margin: "8px 0 0", fontSize: 14 }}>{feed?.signal?.label}</p>
                  <p className="muted" style={{ margin: "6px 0 0" }}>{feed?.message}</p>
                </>
              )}
            </div>
          );
        })}
      </div>

      <p className="muted" style={{ marginTop: 24 }}>
        Placeholder view of the live feed — swap in the real alert cards /
        candlestick chart / win-rate history layout next.
      </p>
    </main>
  );
}
