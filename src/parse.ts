import type { FilterOptions, Protocol, RawProtocol } from "./types.ts";

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function asNumber(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

function asBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
}

/** Normalize one raw DefiLlama record; returns null for unusable records. */
export function normalizeProtocol(raw: RawProtocol): Protocol | null {
  const name = asString(raw.name);
  const tvl = asNumber(raw.tvl);
  if (!name || tvl === null || tvl <= 0) return null;

  const chains = Array.isArray(raw.chains)
    ? raw.chains.filter((c): c is string => typeof c === "string" && c.trim() !== "")
    : [];

  return {
    name,
    slug: asString(raw.slug) ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    symbol: asString(raw.symbol),
    tvl,
    change7d: asNumber(raw.change_7d),
    chains,
    category: asString(raw.category) ?? "Unknown",
    listedAt: asNumber(raw.listedAt),
    audits: asString(raw.audits),
    openSource: asBoolean(raw.openSource),
    url: asString(raw.url),
    twitter: asString(raw.twitter),
    geckoId: asString(raw.gecko_id),
    mcap: asNumber(raw.mcap),
  };
}

export function normalizeProtocols(rawList: RawProtocol[]): Protocol[] {
  const out: Protocol[] = [];
  for (const raw of rawList) {
    const p = normalizeProtocol(raw);
    if (p) out.push(p);
  }
  return out;
}

/**
 * A protocol counts as pre-token when DefiLlama records no token symbol
 * ("-" or empty) and there is no CoinGecko id or market cap attached.
 */
export function isPreToken(p: Protocol): boolean {
  const noSymbol = p.symbol === null || p.symbol.trim() === "" || p.symbol.trim() === "-";
  const noMarketData = p.geckoId === null && (p.mcap === null || p.mcap <= 0);
  return noSymbol && noMarketData;
}

const EXCLUDED_CATEGORIES = new Set(["cex"]);

/** Keep pre-token protocols matching the user's filters. CEXes are excluded. */
export function filterProtocols(list: Protocol[], options: FilterOptions = {}): Protocol[] {
  const minTvl = options.minTvl ?? 0;
  const category = options.category?.trim().toLowerCase();
  const chain = options.chain?.trim().toLowerCase();

  return list.filter((p) => {
    if (!isPreToken(p)) return false;
    if (EXCLUDED_CATEGORIES.has(p.category.trim().toLowerCase())) return false;
    if (p.tvl < minTvl) return false;
    if (category && p.category.trim().toLowerCase() !== category) return false;
    if (chain && !p.chains.some((c) => c.trim().toLowerCase() === chain)) return false;
    return true;
  });
}
