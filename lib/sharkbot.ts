// Thin client for the existing Sharkbot bot's member-facing API.
// This site never duplicates trading logic — it only reads the same data the
// bot's own member dashboard already serves.
//
// Confirmed against worker/index.ts (Dec 2026): GET /api/member-feed?asset=BTC|ETH|SOL
// (defaults to BTC if omitted), no auth header, one asset's feed per call.
// This fetch runs server-side (Next.js Server Component / Route Handler), so
// CORS is never a concern — the worker sets no CORS headers at all.

const ASSETS = ["BTC", "ETH", "SOL"] as const;
export type Asset = (typeof ASSETS)[number];

export async function fetchMemberFeed(asset: Asset) {
  const base = process.env.SHARKBOT_API_BASE;
  if (!base) {
    throw new Error("SHARKBOT_API_BASE is not configured.");
  }
  const res = await fetch(`${base}/api/member-feed?asset=${asset}`, {
    // Always get fresh data — this is a live trading dashboard.
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Sharkbot API returned ${res.status} for ${asset}`);
  }
  return res.json();
}

export async function fetchAllMemberFeeds() {
  const entries = await Promise.all(
    ASSETS.map(async (asset) => {
      try {
        return [asset, await fetchMemberFeed(asset)] as const;
      } catch (err) {
        return [asset, { error: err instanceof Error ? err.message : "Failed to load" }] as const;
      }
    })
  );
  return Object.fromEntries(entries) as Record<Asset, unknown>;
}

// Live win-rate summary per asset, from the bot's own settlement records —
// used for the landing page's "Track Record" section so it never drifts from
// what the bot has actually done. `/api/member-performance` buckets by
// Eastern calendar day; `range=week` gives the last 7 days ending yesterday.
// Also needs the OAI-Sites-Authorization bypass header for the same reason
// as fetchRecentAlerts (see below): the Site's platform-level bot gate 401s
// plain server-to-server requests.
//
// Two different rates are both worth showing, and they read very differently:
// - `final`  — did the contract settle in the direction SharkBot called, at
//              expiry (15 min later)? This is the "directional" win rate.
// - `target` — did the trade hit SharkBot's actual scalp exit target before
//              expiry? This is the "scalp" win rate, and the one that matches
//              how the product is actually used (fast in, fast out — you
//              exit at the target, you don't hold to expiry).
export type AssetTrackRecord = {
  final: { wins: number; losses: number; rate: number | null };
  target: { hits: number; missed: number; rate: number | null };
};
export type TrackRecord = {
  byAsset: Record<Asset, AssetTrackRecord>;
  periodLabel: string;
  error?: string;
};

const EMPTY_ASSET_RECORD: AssetTrackRecord = {
  final: { wins: 0, losses: 0, rate: null },
  target: { hits: 0, missed: 0, rate: null },
};

export async function fetchTrackRecord(): Promise<TrackRecord> {
  const fallback: TrackRecord = {
    byAsset: { BTC: EMPTY_ASSET_RECORD, ETH: EMPTY_ASSET_RECORD, SOL: EMPTY_ASSET_RECORD },
    periodLabel: "last 7 days",
  };
  const base = process.env.SHARKBOT_API_BASE;
  if (!base) {
    return { ...fallback, error: "SHARKBOT_API_BASE is not configured." };
  }
  const bypassToken = process.env.SITES_BYPASS_TOKEN;
  try {
    const res = await fetch(`${base}/api/member-performance?range=week`, {
      cache: "no-store",
      headers: bypassToken ? { "OAI-Sites-Authorization": `Bearer ${bypassToken}` } : undefined,
    });
    if (!res.ok) {
      console.error(`[fetchTrackRecord] ${res.status} from ${base}/api/member-performance?range=week`);
      return { ...fallback, error: `Sharkbot API returned ${res.status} for track record` };
    }
    const data = (await res.json()) as {
      period?: { label?: string };
      modes?: Array<{
        id: string;
        byAsset: Record<
          string,
          {
            final: { wins: number; losses: number; rate: number | null };
            target: { hits: number; missed: number; rate: number | null };
          }
        >;
      }>;
    };
    const standard = data.modes?.find((m) => m.id === "standard");
    if (!standard) {
      return { ...fallback, error: "Sharkbot API response did not include standard-mode results." };
    }
    const byAsset = Object.fromEntries(
      ASSETS.map((asset) => {
        const summary = standard.byAsset[asset];
        return [
          asset,
          {
            final: {
              wins: summary?.final?.wins ?? 0,
              losses: summary?.final?.losses ?? 0,
              rate: summary?.final?.rate ?? null,
            },
            target: {
              hits: summary?.target?.hits ?? 0,
              missed: summary?.target?.missed ?? 0,
              rate: summary?.target?.rate ?? null,
            },
          },
        ];
      })
    ) as Record<Asset, AssetTrackRecord>;
    return { byAsset, periodLabel: data.period?.label?.toLowerCase() ?? "last 7 days" };
  } catch (err) {
    console.error(`[fetchTrackRecord] fetch to ${base}/api/member-performance threw:`, err);
    return { ...fallback, error: err instanceof Error ? err.message : "Failed to load track record" };
  }
}

// A recent-signal record, as the bot's `/api/member-alerts` route returns it
// (worker/member-alert-details.ts's `MemberAlert` shape). Kept loose/partial
// here since this site only ever reads it, never writes it.
export type RecentAlert = {
  id: string;
  asset: "BTC" | "ETH" | "SOL";
  side: "UP" | "DOWN";
  ticker: string;
  createdAt: string;
  closeTime: string;
  status: "LIVE" | "ENDED" | string;
  entryCents: number | null;
  targetCents: number | null;
  targetGrossPercent: number | null;
  targetStatus: "NOT_RECORDED" | "REACHED" | "UNCONFIRMED" | "STOPPED_EARLY" | "NOT_REACHED" | "TRACKING";
  exitBidCents: number | null;
  exitAt: string | null;
};

// GET /api/member-alerts — up to 12 of the bot's most recent recorded calls
// across all three assets (not filtered by `asset`), newest first. The route
// itself needs no app-level auth, but the Site is hosted behind ChatGPT
// Sites' platform-level bot gate ("petbouncer"), which 401s any
// server-to-server request lacking this header — same token the monitor
// services use (Railway var SITES_BYPASS_TOKEN) as
// `OAI-Sites-Authorization: Bearer <token>`. A real browser passes the gate's
// challenge automatically, which is why this only fails for server-side
// fetches, not when loaded in a browser. Confirmed against
// worker/index.ts's memberAlertsResponse() and railway-monitor/index.ts's use
// of SITES_BYPASS_TOKEN (Dec 2026).
export async function fetchRecentAlerts(limit = 5): Promise<{ alerts: RecentAlert[]; error?: string }> {
  const base = process.env.SHARKBOT_API_BASE;
  if (!base) {
    return { alerts: [], error: "SHARKBOT_API_BASE is not configured." };
  }
  const bypassToken = process.env.SITES_BYPASS_TOKEN;
  if (!bypassToken) {
    console.error("[fetchRecentAlerts] SITES_BYPASS_TOKEN is not set — the Site's bot gate will 401 every request.");
  }
  try {
    const res = await fetch(`${base}/api/member-alerts`, {
      cache: "no-store",
      headers: bypassToken ? { "OAI-Sites-Authorization": `Bearer ${bypassToken}` } : undefined,
    });
    if (!res.ok) {
      const bodyText = await res.text().catch(() => "");
      console.error(`[fetchRecentAlerts] ${res.status} from ${base}/api/member-alerts :: ${bodyText.slice(0, 300)}`);
      return { alerts: [], error: `Sharkbot API returned ${res.status} for recent alerts` };
    }
    const data = (await res.json()) as { alerts?: RecentAlert[] };
    // Includes the currently-open contract (status "LIVE") if there is one —
    // callers decide whether to show it in full (paid dashboard) or redacted
    // (public landing page, which shouldn't leak a free live signal).
    return { alerts: (data.alerts ?? []).slice(0, limit) };
  } catch (err) {
    console.error(`[fetchRecentAlerts] fetch to ${base}/api/member-alerts threw:`, err);
    return { alerts: [], error: err instanceof Error ? err.message : "Failed to load recent alerts" };
  }
}
