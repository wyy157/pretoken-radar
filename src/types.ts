/** Raw protocol record as returned by the DefiLlama public API. */
export interface RawProtocol {
  name?: unknown;
  slug?: unknown;
  symbol?: unknown;
  tvl?: unknown;
  change_7d?: unknown;
  chains?: unknown;
  category?: unknown;
  listedAt?: unknown;
  audits?: unknown;
  openSource?: unknown;
  url?: unknown;
  twitter?: unknown;
  gecko_id?: unknown;
  mcap?: unknown;
  [key: string]: unknown;
}

/** Normalized protocol record used throughout the pipeline. */
export interface Protocol {
  name: string;
  slug: string;
  symbol: string | null;
  tvl: number;
  change7d: number | null;
  chains: string[];
  category: string;
  listedAt: number | null; // epoch seconds
  audits: string | null;
  openSource: boolean | null;
  url: string | null;
  twitter: string | null;
  geckoId: string | null;
  mcap: number | null;
}

export interface ScoreComponents {
  /** log10(TVL) normalized between $1M (0) and $1B (1). */
  tvl: number;
  /** 7-day TVL change clamped to [-30%, +60%] and normalized to [0, 1]. */
  growth: number;
  /** Years listed without a token, capped at 4, normalized to [0, 1]. */
  age: number;
}

export interface RankedProtocol extends Protocol {
  rank: number;
  score: number;
  components: ScoreComponents;
  multiple: number;
  impliedValue: number;
  ageYears: number | null;
  checklist: string[];
}

export interface FilterOptions {
  minTvl?: number;
  category?: string;
  chain?: string;
}

export type ReportFormat = "json" | "csv" | "md";
