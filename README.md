# pretoken-radar

[![CI](https://github.com/wyy157/pretoken-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/wyy157/pretoken-radar/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22-brightgreen.svg)](https://nodejs.org)

A transparent, reproducible research tool that ranks **pre-token DeFi
protocols** — protocols with no token recorded in public data — from the
[DefiLlama public API](https://api.llama.fi/protocols).

Zero dependencies. Node.js ≥ 22 runs the TypeScript sources directly; there
is no build step and nothing to install.

> **Research tool only — not financial advice.** The ranking is a heuristic
> over public data. A listed protocol may never launch a token, TVL can be
> gamed or stale, and fake token-claim sites are a common way users lose
> funds. Every report ships with a per-protocol verification checklist; use it.

[中文说明](README.zh-CN.md)

## Features

- **Live or offline**: fetch the current DefiLlama protocol list, or replay a
  saved JSON snapshot for fully reproducible runs.
- **Transparent model**: one documented formula, no hardcoded protocol names,
  every number traceable to the source data (see [docs/model.md](docs/model.md)).
- **Filters**: `--min-tvl`, `--category`, `--chain`, `--top`.
- **Three report formats**: Markdown (with research checklists), JSON, CSV.
- **Static dashboard**: `--out` writes a self-contained HTML/CSS/JS board
  with sorting, search, category/chain filters, score breakdowns, and the
  research checklist per protocol. No network needed to view it.
- **Tested**: `node:test` suite covering scoring, filtering, formatting, and
  the CLI, run in CI on every push.

## Quick start

```sh
git clone https://github.com/wyy157/pretoken-radar.git
cd pretoken-radar

# Rank the top 20 pre-token protocols from live data
node bin/pretoken-radar.ts --top 20

# Offline, reproducible run on the bundled sample snapshot
node bin/pretoken-radar.ts --input examples/sample-snapshot.json --format json

# Filtered report plus a static dashboard in ./out
node bin/pretoken-radar.ts --category Lending --chain Ethereum --out out
```

Or via npm scripts: `npm start -- --top 20`, `npm run report`, `npm test`.

## How it works

1. **Fetch** — `GET https://api.llama.fi/protocols` (or `--input <snapshot>`).
2. **Filter** — keep protocols with no token symbol (`"-"` or empty), no
   CoinGecko id, and no market cap; centralized exchanges are excluded.
3. **Score** — a weighted sum of three normalized components:

   ```
   score = 0.65 * tvlNorm + 0.15 * growthNorm + 0.20 * ageNorm

   tvlNorm    = log10(TVL) mapped from [$1M, $1B] to [0, 1], clamped
   growthNorm = 7-day TVL change clamped to [-30%, +60%], mapped to [0, 1]
   ageNorm    = years since listing, capped at 4, divided by 4
   ```

4. **Rank** — `impliedValue = TVL * 0.3 * 10^score` (a 0.3x–3x multiple),
   sorted descending with deterministic tie-breaking.

The full rationale, worked example, and limitations are in
[docs/model.md](docs/model.md).

## CLI reference

```
--input <path>     Read an offline JSON snapshot instead of the live API
--top <n>          Number of protocols to rank (default: 50)
--min-tvl <usd>    Minimum TVL in USD (default: 1000000)
--category <name>  Only this DefiLlama category (e.g. Dexs, Lending)
--chain <name>     Only protocols deployed on this chain (e.g. Ethereum)
--format <fmt>     Output format: json | csv | md (default: md)
--out <dir>        Also write a static dashboard and report file to <dir>
--now <iso-date>   Reference date for age scoring (default: today)
-h, --help         Show help
-v, --version      Show the version
```

## Data source

All data comes from the [DefiLlama](https://defillama.com) public API
(`https://api.llama.fi/protocols`): name, symbol, TVL, 7-day TVL change,
chains, category, listing date, audit count, open-source flag, and official
links. pretoken-radar adds no data of its own and makes no claim about any
protocol's future plans. A scheduled GitHub Actions workflow refreshes a
daily report from the same source.

## Safety

- Verify official links from a second independent source; the URLs in the
  data are only as trustworthy as the upstream listing.
- Never follow a token-claim link from search ads, DMs, or reply threads.
  Real launches are announced on the official site first.
- Check audit scope and whether findings were fixed; "audited" alone means
  little.
- This tool ranks research candidates. It does not predict airdrops, token
  launches, or prices, and nothing here is financial advice.

## Roadmap

- [ ] Historical snapshots and rank-movement tracking between runs
- [ ] Additional public signals (e.g. fee revenue) behind explicit flags,
      with the model doc updated first
- [ ] Dashboard publishing via GitHub Pages from the daily refresh
- [ ] Snapshot diffing: newly pre-token, newly tokenized, delisted

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
Model changes must update [docs/model.md](docs/model.md) and the tests in the
same pull request, so the ranking stays auditable.

## License

[MIT](LICENSE) © 2026 Yiyang Wang
