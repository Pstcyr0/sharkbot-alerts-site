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
