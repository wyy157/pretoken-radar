# Scoring model

pretoken-radar ranks pre-token protocols with one documented formula. There
are no hardcoded protocol names, no hidden boosts, and no fitted parameters:
given the same snapshot and the same reference date, anyone gets the same
board. This document is the contract — if the code and this file ever
disagree, that is a bug.

## Who is on the board

A protocol is a candidate when DefiLlama's public API records:

- `symbol` is `"-"` or empty (no token symbol),
- no `gecko_id` (not listed on CoinGecko),
- no positive `mcap` (no market cap),

and its category is not `CEX`. `--min-tvl`, `--category`, and `--chain`
filter further.

## The formula

```
score        = 0.65 * tvlNorm + 0.15 * growthNorm + 0.20 * ageNorm
multiple     = 0.3 * 10^score
impliedValue = TVL * multiple
```

| Component | Definition | Rationale |
| --- | --- | --- |
| `tvlNorm` | `log10(TVL)` mapped from [$1M, $1B] to [0, 1], clamped | TVL is the strongest public proxy for real usage and economic weight; the log scale keeps a $5B protocol from drowning out everything else. |
| `growthNorm` | 7-day TVL change clamped to [-30%, +60%], mapped to [0, 1]; missing = 0% | Momentum matters, but weekly TVL is noisy and gameable, so it gets the smallest weight and hard clamps. |
| `ageNorm` | Years since `listedAt`, capped at 4, divided by 4; missing = 0 | A protocol that has operated for years without a token is a different research candidate from one launched last month. The cap stops age from dominating. |

The multiple ranges from 0.3x (score 0) to 3x (score 1). Protocols are
sorted by `impliedValue` descending; ties break on TVL, then name, so output
is deterministic.

## Worked example

A protocol with $100M TVL, +15% over 7 days, listed 2 years ago:

```
tvlNorm    = (log10(1e8) - 6) / (9 - 6) = 2/3        ≈ 0.667
growthNorm = (15 - (-30)) / (60 - (-30)) = 45/90      = 0.500
ageNorm    = 2 / 4                                    = 0.500
score      = 0.65*0.667 + 0.15*0.5 + 0.20*0.5         ≈ 0.608
multiple   = 0.3 * 10^0.608                           ≈ 1.22x
implied    = $100M * 1.22                             ≈ $122M
```

## Limitations — read before trusting a rank

- **TVL is not value.** It can be inflated by incentives, double-counted
  across protocols, or simply stale. The model treats it as a usage proxy,
  nothing more.
- **Pre-token is an observation, not a promise.** Many protocols never launch
  a token; some launch one the week after you read the report. The filter
  only reflects what the public data records today.
- **Missing data scores as neutral-to-zero**, not as "unknown": a missing
  7-day change counts as 0%, a missing listing date counts as age 0. Young
  or poorly documented protocols are therefore understated.
- **One snapshot, one moment.** A single run says nothing about trends.
  Re-run with saved snapshots (`--input`, `--now`) to compare boards over
  time instead of over-reading one ranking.
- **Wrapped assets and bridges dominate the top.** Custodial wrappers and
  canonical bridges carry enormous TVL and often have no token symbol
  recorded, so they rank highly despite not being typical pre-token research
  candidates. Use `--category` to focus the board; a curated exclusion list
  is on the roadmap, and it will be documented here before it ships.
- **No safety signal in the score.** Audit count and open-source status
  appear in the research checklist, deliberately not in the formula — a high
  rank must never be mistaken for "safe".
- **Weights are judgment calls.** 0.65/0.15/0.20 is a transparent prior, not
  a fitted optimum. Changing it changes the board; that is exactly why it is
  documented here and covered by tests.

## Changing the model

Open an issue first. A model change must update this file, `src/score.ts`,
and `test/score.test.ts` in the same pull request, and explain what the
change does to a fixed sample board (`examples/sample-snapshot.json`).
