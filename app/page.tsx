// Public marketing page. Ported from the Claude Design artifact draft —
// same copy, same dark navy/mint visual identity. Kept as raw HTML/CSS
// (rather than converted to JSX style objects) to stay a faithful, easy-to-diff
// copy of the design; the inline <style> only applies while this route is
// mounted, so it doesn't leak into /login, /signup or /dashboard.

import { fetchRecentAlerts, fetchTrackRecord, type RecentAlert, type TrackRecord } from "@/lib/sharkbot";

function fmtRate(rate: number | null): string {
  return rate === null ? "—" : (rate * 100).toFixed(1);
}

// Without this, Next can prerender the page once at build time and freeze
// the signal feed at whatever it fetched then — this forces a fresh render
// (and a fresh fetchRecentAlerts call) on every request.
export const dynamic = "force-dynamic";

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
  NOT_REACHED: "#ff6f87",
  STOPPED_EARLY: "#ffb020",
  UNCONFIRMED: "#6b7286",
  NOT_RECORDED: "#6b7286",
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

// Builds the "LIVE SIGNAL FEED" panel rows as an HTML string. The data here
// is entirely server-controlled (asset/side/status are a closed vocabulary
// from the bot's own API, never free-text user input), so interpolating it
// directly into the template is safe — nothing here is end-user-submitted.
function renderSignalRows(alerts: RecentAlert[]): string {
  if (!alerts.length) {
    return `<p style="font-size: 14px; color: #8b93a7; padding: 28px; margin: 0; text-align: center;">No recorded calls in the last 24 hours yet — check back soon.</p>`;
  }
  return alerts
    .map((alert, i) => {
      const border = i === alerts.length - 1 ? "" : "border-bottom: 1px solid rgba(255,255,255,.06);";

      // A call still open right now is the free, live edge the product sells —
      // show that one's happening without revealing which asset/direction it
      // is. Only completed calls get their full details on the public page.
      if (alert.status === "LIVE") {
        return `
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 16px 22px; ${border}">
            <div style="display: flex; align-items: center; gap: 12px; min-width: 0;">
              <span class="mono" style="font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: 5px; color: #5fb4ff; background: rgba(95,180,255,.1); flex-shrink: 0;">PENDING</span>
              <span style="font-size: 13px; color: #8b93a7;">Call in progress — sign in to see it live</span>
            </div>
            <span style="font-size: 16px; flex-shrink: 0;">🔒</span>
          </div>`;
      }

      const sideColor = alert.side === "UP" ? "#00f08a" : "#ff6f87";
      const sideBg = alert.side === "UP" ? "rgba(0,240,138,.1)" : "rgba(255,111,135,.1)";
      const statusColor = STATUS_COLOR[alert.targetStatus];
      const statusLabel = STATUS_LABEL[alert.targetStatus]
        + (alert.targetStatus === "REACHED" && alert.targetGrossPercent !== null
          ? ` (+${alert.targetGrossPercent.toFixed(1)}%)`
          : "");
      return `
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 16px 22px; ${border}">
          <div style="display: flex; align-items: center; gap: 12px; min-width: 0;">
            <span class="mono" style="font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: 5px; color: ${sideColor}; background: ${sideBg}; flex-shrink: 0;">${alert.asset} ${alert.side}</span>
            <span style="font-size: 13px; color: #8b93a7; white-space: nowrap;">${timeAgo(alert.createdAt)}</span>
          </div>
          <span class="mono" style="font-size: 13px; font-weight: 600; color: ${statusColor}; text-align: right; flex-shrink: 0;">${statusLabel}</span>
        </div>`;
    })
    .join("");
}

const styles = `
  .lp { background: #090b11; color: #eef1fb; font-family: 'Inter', system-ui, sans-serif; }
  .lp h1, .lp h2, .lp h3 { font-family: 'Space Grotesk', system-ui, sans-serif; margin: 0; }
  .lp .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }
  .lp a { text-decoration: none; }
  .lp .btn-primary { background: #00f08a; color: #06110c; font-weight: 700; }
  .lp .btn-primary:hover { background: #30f7a6; }
  .lp .btn-ghost { border: 1px solid rgba(255,255,255,.16); color: #eef1fb; }
  .lp .btn-ghost:hover { border-color: rgba(0,240,138,.55); color: #00f08a; }
  .lp .nav-link { color: #8b93a7; }
  .lp .nav-link:hover { color: #eef1fb; }
  .lp .panel { background: #10131c; border: 1px solid rgba(255,255,255,.08); }
  .lp .chip { border: 1px solid rgba(0,240,138,.35); color: #00f08a; background: rgba(0,240,138,.07); }
  @media (max-width: 680px) {
    .lp .grid-3 { grid-template-columns: 1fr !important; }
  }
`;

function bodyHtml(signalFeedHtml: string, trackRecord: TrackRecord) {
  const { byAsset, periodLabel } = trackRecord;
  return `
<div style="width: 100%; max-width: 100%; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; background: #090b11;">

<!-- NAV -->
<div style="width: 100%; box-sizing: border-box; border-bottom: 1px solid rgba(255,255,255,.08); position: sticky; top: 0; background: rgba(9,11,17,.92); backdrop-filter: blur(8px); z-index: 10;">
  <div style="max-width: 1180px; margin: 0 auto; box-sizing: border-box; padding: 18px 32px; display: flex; flex-wrap: wrap; gap: 20px; align-items: center; justify-content: space-between;">
    <a href="/" style="display: flex; align-items: center; gap: 10px; text-decoration: none;">
      <svg width="26" height="26" viewBox="0 0 28 26" fill="none" aria-hidden="true">
        <path d="M5 19 C7.5 10 11 4 15 2 C14 6.5 15 11 18.5 14.8 C20.5 17 23 18.5 25.5 19.2 C21 20.3 16 19.8 12.5 21.3 C10 22.4 7.5 22.3 4.5 21.6 C3.5 21.3 3.8 20.8 5 19 Z" fill="#00f08a"/>
        <path d="M2 23.5 C 5.5 22.3 9 22.3 12.5 23.5" stroke="#6b7286" strokeWidth="1.4" fill="none" strokeLinecap="round"/>
      </svg>
      <span class="mono" style="font-size: 15px; font-weight: 700; letter-spacing: .02em; color: #eef1fb;">SHARKBOT ALERTS</span>
    </a>
    <div style="display: flex; gap: 28px; align-items: center; flex-wrap: wrap;">
      <a href="#how" class="nav-link mono" style="font-size: 12px; letter-spacing: .04em;">HOW IT WORKS</a>
      <a href="#track-record" class="nav-link mono" style="font-size: 12px; letter-spacing: .04em;">TRACK RECORD</a>
      <a href="#pricing" class="nav-link mono" style="font-size: 12px; letter-spacing: .04em;">PRICING</a>
      <a href="/login" class="nav-link mono" style="font-size: 12px; letter-spacing: .04em;">LOG IN</a>
      <a href="/signup" class="btn-primary mono" style="padding: 10px 18px; font-size: 12px; letter-spacing: .03em; border-radius: 3px;">START FREE TRIAL</a>
    </div>
  </div>
</div>

<!-- HERO -->
<div style="max-width: 1180px; width: 100%; box-sizing: border-box; padding: 88px 32px 64px; display: flex; flex-wrap: wrap; gap: 56px; align-items: center;">
  <div style="flex: 999 1 460px; min-width: 0; display: flex; flex-direction: column; gap: 26px;">
    <span class="chip mono" style="width: fit-content; padding: 6px 12px; font-size: 11px; letter-spacing: .08em; border-radius: 3px;">SCALP SIGNALS · BTC · ETH · SOL</span>
    <h1 style="font-size: 52px; line-height: 1.05; letter-spacing: -.02em; color: #f6f7fc;">Strike fast. In, out, gone.</h1>
    <p style="font-size: 17px; line-height: 1.6; color: #a7adc2; max-width: 46ch; margin: 0;">SharkBot scalps 15-minute Kalshi windows on BTC, ETH and SOL the way a shark feeds — a fast strike, a short hold, a clean exit. It scores probability, edge and timeframe alignment continuously and tells you the instant a setup clears the bar, so you're in and out before the move is over.</p>
    <div style="display: flex; gap: 14px; flex-wrap: wrap;">
      <a href="/signup" class="btn-primary" style="padding: 14px 26px; font-size: 15px; border-radius: 4px;">Start 7-day free trial</a>
      <a href="#track-record" class="btn-ghost" style="padding: 14px 26px; font-size: 15px; border-radius: 4px;">See the track record</a>
    </div>
    <p class="mono" style="font-size: 11px; color: #6b7286; letter-spacing: .02em; margin: 0;">No card charged until day 8. Cancel anytime. Signals only — not financial advice.</p>
  </div>
  <div style="flex: 1 1 360px; min-width: 300px;">
    <div class="panel" style="border-radius: 10px; padding: 26px; display: flex; flex-direction: column; gap: 18px;">
      <div class="mono" style="font-size: 11px; color: #6b7286; letter-spacing: .08em;">SCALP TARGET HIT RATE · ${periodLabel.toUpperCase()} / ASSET</div>
      <div class="grid-3" style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px;">
        <div style="display: flex; flex-direction: column; gap: 6px; min-width: 0;">
          <span class="mono" style="font-size: 11px; color: #6b7286;">BTC</span>
          <span class="mono" style="font-size: 30px; font-weight: 700; color: #00f08a;">${fmtRate(byAsset.BTC.target.rate)}%</span>
          <span class="mono" style="font-size: 11px; color: #6b7286;">${fmtRate(byAsset.BTC.final.rate)}% final direction</span>
        </div>
        <div style="display: flex; flex-direction: column; gap: 6px;">
          <span class="mono" style="font-size: 11px; color: #6b7286;">ETH</span>
          <span class="mono" style="font-size: 30px; font-weight: 700; color: #00f08a;">${fmtRate(byAsset.ETH.target.rate)}%</span>
          <span class="mono" style="font-size: 11px; color: #6b7286;">${fmtRate(byAsset.ETH.final.rate)}% final direction</span>
        </div>
        <div style="display: flex; flex-direction: column; gap: 6px;">
          <span class="mono" style="font-size: 11px; color: #6b7286;">SOL</span>
          <span class="mono" style="font-size: 30px; font-weight: 700; color: #00f08a;">${fmtRate(byAsset.SOL.target.rate)}%</span>
          <span class="mono" style="font-size: 11px; color: #6b7286;">${fmtRate(byAsset.SOL.final.rate)}% final direction</span>
        </div>
      </div>
      <div style="height: 1px; background: rgba(255,255,255,.08);"></div>
      <p style="font-size: 13px; color: #8b93a7; line-height: 1.5; margin: 0;">Scalp target hit = SharkBot's exit target was reached before expiry. Final direction = the contract settled the way SharkBot called, at expiry. Real results, not a simulation. Past performance never guarantees future results.</p>
    </div>
  </div>
</div>

<!-- HOW IT WORKS -->
<div id="how" style="max-width: 1180px; width: 100%; box-sizing: border-box; padding: 60px 32px;">
  <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 40px;">
    <span class="mono" style="font-size: 11px; color: #00f08a; letter-spacing: .1em;">HOW IT WORKS</span>
    <h2 style="font-size: 32px; color: #f6f7fc; letter-spacing: -.01em;">Three steps, every fifteen minutes.</h2>
  </div>
  <div class="grid-3" style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px;">
    <div class="panel" style="border-radius: 10px; padding: 28px; display: flex; flex-direction: column; gap: 12px;">
      <span class="mono" style="font-size: 12px; color: #00f08a;">01</span>
      <h3 style="font-size: 18px; color: #f6f7fc;">It searches the waters</h3>
      <p style="font-size: 14px; color: #8b93a7; line-height: 1.6; margin: 0;">Every open Kalshi window gets scored continuously — model probability, real edge against the market price, agreement across timeframes — while SharkBot searches the waters for the next setup worth a strike.</p>
    </div>
    <div class="panel" style="border-radius: 10px; padding: 28px; display: flex; flex-direction: column; gap: 12px;">
      <span class="mono" style="font-size: 12px; color: #00f08a;">02</span>
      <h3 style="font-size: 18px; color: #f6f7fc;">An alert fires</h3>
      <p style="font-size: 14px; color: #8b93a7; line-height: 1.6; margin: 0;">Once a setup clears the bar, you get it instantly — side, confidence, and the contract — on the dashboard and wherever you asked to be pinged.</p>
    </div>
    <div class="panel" style="border-radius: 10px; padding: 28px; display: flex; flex-direction: column; gap: 12px;">
      <span class="mono" style="font-size: 12px; color: #00f08a;">03</span>
      <h3 style="font-size: 18px; color: #f6f7fc;">You scalp it</h3>
      <p style="font-size: 14px; color: #8b93a7; line-height: 1.6; margin: 0;">These are scalp calls — fast in, fast out, no long holds. SharkBot never touches your money; every alert is a read, not an order. It's built to be selective, not constant — act on the setups you like, not every single one.</p>
    </div>
  </div>
</div>

<!-- TRACK RECORD -->
<div id="track-record" style="max-width: 1180px; width: 100%; box-sizing: border-box; padding: 60px 32px;">
  <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 40px;">
    <span class="mono" style="font-size: 11px; color: #00f08a; letter-spacing: .1em;">TRACK RECORD</span>
    <h2 style="font-size: 32px; color: #f6f7fc; letter-spacing: -.01em;">Real trades, not a demo account.</h2>
    <p style="font-size: 15px; color: #8b93a7; max-width: 60ch; margin: 6px 0 0;">Pulled directly from the live signal history — the same numbers shown on the bot's own dashboard, updated as every contract settles. Two rates, because they answer different questions.</p>
  </div>
  <div class="grid-3" style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px;">
    <div class="panel" style="border-radius: 10px; padding: 30px; display: flex; flex-direction: column; gap: 16px;">
      <span class="mono" style="font-size: 13px; color: #6b7286; letter-spacing: .06em;">BTC</span>
      <div>
        <div class="mono" style="font-size: 44px; font-weight: 700; color: #f6f7fc; line-height: 1;">${fmtRate(byAsset.BTC.target.rate)}<span style="font-size: 22px; color: #6b7286;">%</span></div>
        <span style="font-size: 12px; color: #00f08a;">Scalp target hit</span>
        <span style="font-size: 13px; color: #8b93a7; display: block;">${byAsset.BTC.target.hits} hit / ${byAsset.BTC.target.missed} missed, ${periodLabel}</span>
      </div>
      <div style="height: 1px; background: rgba(255,255,255,.08);"></div>
      <div>
        <div class="mono" style="font-size: 22px; font-weight: 700; color: #c7cbdb;">${fmtRate(byAsset.BTC.final.rate)}<span style="font-size: 13px; color: #6b7286;">%</span></div>
        <span style="font-size: 12px; color: #6b7286;">Final direction</span>
        <span style="font-size: 13px; color: #8b93a7; display: block;">${byAsset.BTC.final.wins} wins / ${byAsset.BTC.final.losses} losses, ${periodLabel}</span>
      </div>
    </div>
    <div class="panel" style="border-radius: 10px; padding: 30px; display: flex; flex-direction: column; gap: 16px;">
      <span class="mono" style="font-size: 13px; color: #6b7286; letter-spacing: .06em;">ETH</span>
      <div>
        <div class="mono" style="font-size: 44px; font-weight: 700; color: #f6f7fc; line-height: 1;">${fmtRate(byAsset.ETH.target.rate)}<span style="font-size: 22px; color: #6b7286;">%</span></div>
        <span style="font-size: 12px; color: #00f08a;">Scalp target hit</span>
        <span style="font-size: 13px; color: #8b93a7; display: block;">${byAsset.ETH.target.hits} hit / ${byAsset.ETH.target.missed} missed, ${periodLabel}</span>
      </div>
      <div style="height: 1px; background: rgba(255,255,255,.08);"></div>
      <div>
        <div class="mono" style="font-size: 22px; font-weight: 700; color: #c7cbdb;">${fmtRate(byAsset.ETH.final.rate)}<span style="font-size: 13px; color: #6b7286;">%</span></div>
        <span style="font-size: 12px; color: #6b7286;">Final direction</span>
        <span style="font-size: 13px; color: #8b93a7; display: block;">${byAsset.ETH.final.wins} wins / ${byAsset.ETH.final.losses} losses, ${periodLabel}</span>
      </div>
    </div>
    <div class="panel" style="border-radius: 10px; padding: 30px; display: flex; flex-direction: column; gap: 16px;">
      <span class="mono" style="font-size: 13px; color: #6b7286; letter-spacing: .06em;">SOL</span>
      <div>
        <div class="mono" style="font-size: 44px; font-weight: 700; color: #f6f7fc; line-height: 1;">${fmtRate(byAsset.SOL.target.rate)}<span style="font-size: 22px; color: #6b7286;">%</span></div>
        <span style="font-size: 12px; color: #00f08a;">Scalp target hit</span>
        <span style="font-size: 13px; color: #8b93a7; display: block;">${byAsset.SOL.target.hits} hit / ${byAsset.SOL.target.missed} missed, ${periodLabel}</span>
      </div>
      <div style="height: 1px; background: rgba(255,255,255,.08);"></div>
      <div>
        <div class="mono" style="font-size: 22px; font-weight: 700; color: #c7cbdb;">${fmtRate(byAsset.SOL.final.rate)}<span style="font-size: 13px; color: #6b7286;">%</span></div>
        <span style="font-size: 12px; color: #6b7286;">Final direction</span>
        <span style="font-size: 13px; color: #8b93a7; display: block;">${byAsset.SOL.final.wins} wins / ${byAsset.SOL.final.losses} losses, ${periodLabel}</span>
      </div>
    </div>
  </div>
  <p style="font-size: 12px; color: #6b7286; max-width: 70ch; margin: 16px 0 0; line-height: 1.6;"><strong style="color: #8b93a7;">Scalp target hit</strong> = SharkBot's exit target was reached before the contract expired — the number that matters for how this bot is actually traded. <strong style="color: #8b93a7;">Final direction</strong> = whether the contract settled the way SharkBot called at expiry, 15 minutes later, whether or not you'd already exited.</p>
</div>

<!-- LIVE SIGNAL FEED -->
<div id="live-feed" style="max-width: 1180px; width: 100%; box-sizing: border-box; padding: 20px 32px 60px;">
  <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 32px;">
    <span class="mono" style="font-size: 11px; color: #00f08a; letter-spacing: .1em;">LIVE SIGNAL FEED</span>
    <h2 style="font-size: 32px; color: #f6f7fc; letter-spacing: -.01em;">The last 5 calls, as they happened.</h2>
    <p style="font-size: 15px; color: #8b93a7; max-width: 60ch; margin: 6px 0 0;">Pulled straight from the live bot, all three assets — not cherry-picked, not a highlight reel. A call still in progress shows as pending until it's yours to see.</p>
  </div>
  <div class="panel" style="border-radius: 10px; overflow: hidden;">
    ${signalFeedHtml}
  </div>
</div>

<!-- WHAT YOU GET -->
<div style="max-width: 1180px; width: 100%; box-sizing: border-box; padding: 60px 32px;">
  <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 40px;">
    <span class="mono" style="font-size: 11px; color: #00f08a; letter-spacing: .1em;">WHAT'S INCLUDED</span>
    <h2 style="font-size: 32px; color: #f6f7fc; letter-spacing: -.01em;">A dashboard, and a signal that finds you.</h2>
  </div>
  <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px;">
    <div class="panel" style="border-radius: 10px; padding: 32px; display: flex; flex-direction: column; gap: 14px;">
      <h3 style="font-size: 20px; color: #f6f7fc;">Live dashboard</h3>
      <p style="font-size: 14px; color: #8b93a7; line-height: 1.7; margin: 0;">Every open alert, candlestick price action, and your personal win-rate history in one view — check it whenever you want a read on the market.</p>
    </div>
    <div class="panel" style="border-radius: 10px; padding: 32px; display: flex; flex-direction: column; gap: 14px;">
      <h3 style="font-size: 20px; color: #f6f7fc;">Instant alerts</h3>
      <p style="font-size: 14px; color: #8b93a7; line-height: 1.7; margin: 0;">Telegram, SMS or email — pick where SharkBot pings you the moment a setup clears, so you're never stuck refreshing a tab.</p>
    </div>
  </div>
</div>

<!-- PRICING -->
<div id="pricing" style="max-width: 1180px; width: 100%; box-sizing: border-box; padding: 60px 32px 20px; display: flex; flex-direction: column; align-items: center;">
  <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 40px; text-align: center;">
    <span class="mono" style="font-size: 11px; color: #00f08a; letter-spacing: .1em;">PRICING</span>
    <h2 style="font-size: 32px; color: #f6f7fc; letter-spacing: -.01em;">One plan. Everything included.</h2>
  </div>
  <div class="panel" style="border-radius: 14px; padding: 44px; max-width: 420px; width: 100%; box-sizing: border-box; display: flex; flex-direction: column; gap: 22px; border-color: rgba(0,240,138,.3);">
    <div style="display: flex; align-items: baseline; gap: 8px;">
      <span class="mono" style="font-size: 48px; font-weight: 700; color: #f6f7fc;">$49</span>
      <span style="font-size: 15px; color: #8b93a7;">/ month</span>
    </div>
    <p style="font-size: 13px; color: #00f08a; margin: 0;">7-day free trial — cancel anytime</p>
    <div style="height: 1px; background: rgba(255,255,255,.08);"></div>
    <div style="display: flex; flex-direction: column; gap: 12px;">
      <div style="display: flex; gap: 10px; align-items: flex-start;"><span style="color: #00f08a;">✓</span><span style="font-size: 14px; color: #c7cbdb;">BTC, ETH and SOL alerts, around the clock</span></div>
      <div style="display: flex; gap: 10px; align-items: flex-start;"><span style="color: #00f08a;">✓</span><span style="font-size: 14px; color: #c7cbdb;">Live dashboard with full alert history</span></div>
      <div style="display: flex; gap: 10px; align-items: flex-start;"><span style="color: #00f08a;">✓</span><span style="font-size: 14px; color: #c7cbdb;">Telegram, SMS or email delivery</span></div>
      <div style="display: flex; gap: 10px; align-items: flex-start;"><span style="color: #00f08a;">✓</span><span style="font-size: 14px; color: #c7cbdb;">Cancel anytime, no contract</span></div>
    </div>
    <a href="/signup" class="btn-primary" style="padding: 15px; text-align: center; border-radius: 6px; font-size: 15px; margin-top: 6px;">Start free trial</a>
    <p style="font-size: 11px; color: #6b7286; line-height: 1.5; margin: 0; text-align: center;">Trading involves risk of loss. Not financial advice — see full disclosure below.</p>
  </div>
</div>

<!-- RISK DISCLAIMER -->
<div style="max-width: 1180px; width: 100%; box-sizing: border-box; padding: 40px 32px;">
  <div style="border: 1px solid rgba(255,111,135,.25); background: rgba(255,111,135,.05); border-radius: 10px; padding: 24px 28px; display: flex; flex-direction: column; gap: 10px;">
    <p class="mono" style="font-size: 11px; color: #ff6f87; letter-spacing: .06em; margin: 0;">RISK DISCLOSURE</p>
    <p style="font-size: 13px; color: #a7adc2; line-height: 1.6; margin: 0;">SharkBot Alerts provides informational signals only. Nothing on this site is investment, financial or trading advice, and we do not execute trades, place orders or manage funds on your behalf — every decision is yours.</p>
    <p style="font-size: 13px; color: #a7adc2; line-height: 1.6; margin: 0;">Kalshi event contracts carry real financial risk, including loss of your full stake. SharkBot's calls are scalp-style — built for fast, short-duration entries and exits — and actual results depend on your own timing, slippage and available liquidity, which can differ from the signal.</p>
    <p style="font-size: 13px; color: #a7adc2; line-height: 1.6; margin: 0;">Win rates shown reflect past signal performance only and are not a promise, guarantee or prediction of future results. Individual results will vary. You must be of legal age and eligible to trade on Kalshi in your jurisdiction. Only trade with money you can afford to lose.</p>
    <p style="font-size: 13px; color: #a7adc2; line-height: 1.6; margin: 0;">An alert is not a recommendation to act on every window. Overtrading — taking every signal regardless of size, conviction or your own limits — increases fees, slippage and risk, and can erode any edge a strategy has. Trade selectively and size positions responsibly.</p>
  </div>
</div>

<!-- TERMS OF SERVICE -->
<div id="terms" style="max-width: 1180px; width: 100%; box-sizing: border-box; padding: 60px 32px 10px;">
  <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 36px;">
    <span class="mono" style="font-size: 11px; color: #00f08a; letter-spacing: .1em;">TERMS OF SERVICE</span>
    <h2 style="font-size: 32px; color: #f6f7fc; letter-spacing: -.01em;">The fine print, in plain terms.</h2>
  </div>
  <div class="panel" style="border-radius: 10px; padding: 36px 40px; display: flex; flex-direction: column; gap: 28px; max-width: 860px;">
    <div>
      <h3 style="font-size: 16px; color: #f6f7fc; margin: 0 0 8px;">1. The service</h3>
      <p style="font-size: 14px; color: #a7adc2; line-height: 1.7; margin: 0;">SharkBot Alerts provides automated trade alerts for Bitcoin, Ethereum and Solana prediction markets on Kalshi, plus access to a dashboard of signal history and performance. The service is informational only — it does not place trades, manage funds, custody assets, or act as your broker, financial advisor or investment manager.</p>
    </div>
    <div>
      <h3 style="font-size: 16px; color: #f6f7fc; margin: 0 0 8px;">2. Not financial advice</h3>
      <p style="font-size: 14px; color: #a7adc2; line-height: 1.7; margin: 0;">Nothing provided through the service — alerts, dashboard data, win-rate statistics or any other content — is financial, investment, trading, legal or tax advice. You're solely responsible for your own trading decisions, and past performance shown on the dashboard never guarantees future results.</p>
    </div>
    <div>
      <h3 style="font-size: 16px; color: #f6f7fc; margin: 0 0 8px;">3. Eligibility</h3>
      <p style="font-size: 14px; color: #a7adc2; line-height: 1.7; margin: 0;">You must be at least 18 years old and legally permitted to trade on Kalshi in your jurisdiction to use the service.</p>
    </div>
    <div>
      <h3 style="font-size: 16px; color: #f6f7fc; margin: 0 0 8px;">4. Subscription, billing and trial</h3>
      <p style="font-size: 14px; color: #a7adc2; line-height: 1.7; margin: 0;">The service is billed at $49/month. New subscribers get a 7-day free trial, and your card isn't charged until the trial ends. Cancel before then to avoid being charged, or any time after to stop future billing. Cancellation takes effect at the end of the current billing period — no partial-month refunds for mid-cycle cancellations.</p>
    </div>
    <div>
      <h3 style="font-size: 16px; color: #f6f7fc; margin: 0 0 8px;">5. No guarantee of profit</h3>
      <p style="font-size: 14px; color: #a7adc2; line-height: 1.7; margin: 0;">Trading involves substantial risk of loss. We make no representation or warranty that using the service will result in profit or avoid loss — you accept full responsibility for your trading outcomes.</p>
    </div>
    <div>
      <h3 style="font-size: 16px; color: #f6f7fc; margin: 0 0 8px;">6. Acceptable use</h3>
      <p style="font-size: 14px; color: #a7adc2; line-height: 1.7; margin: 0;">You agree not to resell, redistribute or share alert content or service access with anyone outside your own account.</p>
    </div>
    <div>
      <h3 style="font-size: 16px; color: #f6f7fc; margin: 0 0 8px;">7. Limitation of liability</h3>
      <p style="font-size: 14px; color: #a7adc2; line-height: 1.7; margin: 0;">To the maximum extent permitted by law, SharkBot Alerts and its operator aren't liable for trading losses, lost profits or damages arising from your use of, or inability to use, the service.</p>
    </div>
    <div>
      <h3 style="font-size: 16px; color: #f6f7fc; margin: 0 0 8px;">8. Changes and termination</h3>
      <p style="font-size: 14px; color: #a7adc2; line-height: 1.7; margin: 0;">We may modify these terms, or suspend or discontinue the service, at any time. Material changes will be posted on this page.</p>
    </div>
    <div>
      <h3 style="font-size: 16px; color: #f6f7fc; margin: 0 0 8px;">9. Governing law</h3>
      <p style="font-size: 14px; color: #a7adc2; line-height: 1.7; margin: 0;">These terms are governed by the laws of the State of Florida, without regard to conflict-of-law principles.</p>
    </div>
    <p class="mono" style="font-size: 11px; color: #6b7286; margin: 4px 0 0;">Last updated December 2026</p>
  </div>
</div>

<!-- REFUND POLICY -->
<div id="refund" style="max-width: 1180px; width: 100%; box-sizing: border-box; padding: 40px 32px 60px;">
  <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 36px;">
    <span class="mono" style="font-size: 11px; color: #00f08a; letter-spacing: .1em;">REFUND POLICY</span>
    <h2 style="font-size: 32px; color: #f6f7fc; letter-spacing: -.01em;">Try it free. Cancel anytime.</h2>
  </div>
  <div class="panel" style="border-radius: 10px; padding: 36px 40px; max-width: 860px;">
    <p style="font-size: 14px; color: #a7adc2; line-height: 1.7; margin: 0;">SharkBot Alerts offers a 7-day free trial so you can evaluate the service before being charged. Because of this, subscription payments are non-refundable once billed. You can cancel any time to stop future charges — cancellation takes effect at the end of the current billing period, and you keep access through that period's end. If you believe you were charged in error, such as a billing glitch or a duplicate charge, contact us and we'll review it case by case.</p>
  </div>
</div>

<!-- FOOTER -->
<div style="width: 100%; box-sizing: border-box; border-top: 1px solid rgba(255,255,255,.08); margin-top: 20px;">
  <div style="max-width: 1180px; margin: 0 auto; box-sizing: border-box; padding: 32px; display: flex; flex-wrap: wrap; gap: 16px; align-items: center; justify-content: space-between;">
    <div style="display: flex; flex-direction: column; gap: 4px;">
      <span class="mono" style="font-size: 12px; color: #6b7286;">© 2026 SharkBot Alerts</span>
      <span style="font-size: 11px; color: #6b7286;">An alert and information service — not a broker-dealer or investment advisor.</span>
    </div>
    <div style="display: flex; gap: 22px;">
      <a href="#how" class="nav-link mono" style="font-size: 12px;">HOW IT WORKS</a>
      <a href="#pricing" class="nav-link mono" style="font-size: 12px;">PRICING</a>
      <a href="#terms" class="nav-link mono" style="font-size: 12px;">TERMS</a>
      <a href="#refund" class="nav-link mono" style="font-size: 12px;">REFUND POLICY</a>
    </div>
  </div>
</div>

</div>
`;
}

export default async function Home() {
  const [{ alerts }, trackRecord] = await Promise.all([fetchRecentAlerts(5), fetchTrackRecord()]);
  const signalFeedHtml = renderSignalRows(alerts);

  return (
    <div className="lp">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600;700&display=swap"
        rel="stylesheet"
      />
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      <div dangerouslySetInnerHTML={{ __html: bodyHtml(signalFeedHtml, trackRecord) }} />
    </div>
  );
}
