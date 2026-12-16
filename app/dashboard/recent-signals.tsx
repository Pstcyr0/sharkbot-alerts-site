import { fetchRecentAlerts, type RecentAlert } from "@/lib/sharkbot";

const STATUS_LABEL: Record<RecentAlert["targetStatus"], string> = {
  REACHED: "Target reached",
  TRACKING: "Tracking",
  NOT_REACHED: "Not reached",
  STOPPED_EARLY: "Stopped early",
  UNCONFIRMED: "Unconfirmed",
  NOT_RECORDED: "No target recorded",
};

const STATUS_COLOR: Record<RecentAlert["targetStatus"], string> = {
  REACHED: "#00f08a",
  TRACKING: "#5fb4ff",
  NOT_REACHED: "#ff6b6b",
  STOPPED_EARLY: "#ffb020",
  UNCONFIRMED: "rgba(238,241,251,.55)",
  NOT_RECORDED: "rgba(238,241,251,.55)",
};

function timeAgo(iso: string) {
  const ms = Date.now() - Date.parse(iso);
  if (!Number.isFinite(ms) || ms < 0) return "just now";
  const mins = Math.round(ms / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export default async function RecentSignals() {
  const { alerts, error } = await fetchRecentAlerts(5);

  return (
    <div className="panel" style={{ maxWidth: "none", marginBottom: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h2 style={{ fontSize: 16, margin: 0 }}>Last 5 signals</h2>
        <span className="muted" style={{ fontSize: 12 }}>All assets</span>
      </div>

      {error ? (
        <p className="error" style={{ margin: 0 }}>{error}</p>
      ) : alerts.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>No recorded calls in the last 24 hours yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {alerts.map((alert) => (
            <div
              key={alert.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                padding: "10px 12px",
                borderRadius: 8,
                background: "rgba(255,255,255,.03)",
                border: "1px solid rgba(255,255,255,.08)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "2px 7px",
                    borderRadius: 5,
                    color: alert.side === "UP" ? "#00f08a" : "#ff6b6b",
                    background: alert.side === "UP" ? "rgba(0,240,138,.12)" : "rgba(255,107,107,.12)",
                    flexShrink: 0,
                  }}
                >
                  {alert.asset} {alert.side}
                </span>
                <span className="muted" style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {timeAgo(alert.createdAt)}
                  {alert.entryCents !== null ? ` · entry ${alert.entryCents.toFixed(0)}c` : ""}
                </span>
              </div>
              <span style={{ fontSize: 12, fontWeight: 600, color: STATUS_COLOR[alert.targetStatus], flexShrink: 0 }}>
                {STATUS_LABEL[alert.targetStatus]}
                {alert.targetStatus === "REACHED" && alert.targetGrossPercent !== null
                  ? ` (+${alert.targetGrossPercent.toFixed(1)}%)`
                  : ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
