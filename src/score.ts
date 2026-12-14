import { buildChecklist } from "./checklist.ts";
import type { Protocol, RankedProtocol, ScoreComponents } from "./types.ts";

/**
 * Transparent scoring model (see docs/model.md):
 *
 *   score   = 0.65 * tvlNorm + 0.15 * growthNorm + 0.20 * ageNorm
 *   multiple = 0.3 * 10^score            (range 0.3x .. 3x)
 *   implied  = TVL * multiple
 *
 * tvlNorm:    log10(TVL) mapped from [$1M, $1B] to [0, 1], clamped.
 * growthNorm: 7-day TVL change clamped to [-30%, +60%], mapped to [0, 1].
 *             A missing change is treated as 0%.
 * ageNorm:    years since listing, capped at 4, divided by 4.
 *             A missing listing date scores 0.
 */
export const WEIGHTS = { tvl: 0.65, growth: 0.15, age: 0.2 } as const;
export const TVL_FLOOR = 1_000_000;
export const TVL_CEILING = 1_000_000_000;
export const GROWTH_MIN = -30;
export const GROWTH_MAX = 60;
export const AGE_CAP_YEARS = 4;

const SECONDS_PER_YEAR = 365.25 * 24 * 60 * 60;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function ageYears(listedAt: number | null, now: Date): number | null {
  if (listedAt === null || listedAt <= 0) return null;
  const years = (now.getTime() / 1000 - listedAt) / SECONDS_PER_YEAR;
  return Math.max(0, years);
}

export function scoreComponents(p: Protocol, now: Date): ScoreComponents {
  const logTvl = Math.log10(Math.max(p.tvl, 1));
  const tvl = clamp(
    (logTvl - Math.log10(TVL_FLOOR)) / (Math.log10(TVL_CEILING) - Math.log10(TVL_FLOOR)),
    0,
    1,
  );

  const growthPct = clamp(p.change7d ?? 0, GROWTH_MIN, GROWTH_MAX);
  const growth = (growthPct - GROWTH_MIN) / (GROWTH_MAX - GROWTH_MIN);

  const years = ageYears(p.listedAt, now);
  const age = years === null ? 0 : Math.min(years, AGE_CAP_YEARS) / AGE_CAP_YEARS;

  return { tvl, growth, age };
}

export function scoreProtocol(p: Protocol, now: Date): number {
  const c = scoreComponents(p, now);
  return WEIGHTS.tvl * c.tvl + WEIGHTS.growth * c.growth + WEIGHTS.age * c.age;
}

export function multipleForScore(score: number): number {
  return 0.3 * 10 ** score;
}

/**
 * Rank protocols by implied value, descending. Ties break on TVL, then name,
 * so the output is fully deterministic for a given input and `now`.
 */
export function rankProtocols(list: Protocol[], now: Date = new Date()): RankedProtocol[] {
  const scored = list.map((p) => {
    const components = scoreComponents(p, now);
    const score =
      WEIGHTS.tvl * components.tvl +
      WEIGHTS.growth * components.growth +
      WEIGHTS.age * components.age;
    const multiple = multipleForScore(score);
    return {
      ...p,
      rank: 0,
      score,
      components,
      multiple,
      impliedValue: p.tvl * multiple,
      ageYears: ageYears(p.listedAt, now),
      checklist: buildChecklist(p),
    } satisfies RankedProtocol;
  });

  scored.sort(
    (a, b) =>
      b.impliedValue - a.impliedValue || b.tvl - a.tvl || a.name.localeCompare(b.name),
  );
  scored.forEach((p, i) => {
    p.rank = i + 1;
  });
  return scored;
}
