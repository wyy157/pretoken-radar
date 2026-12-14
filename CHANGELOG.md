# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-14

### Added

- CLI (`bin/pretoken-radar.ts`) ranking pre-token DeFi protocols from the
  DefiLlama public API, with `--input` offline snapshots, `--top`,
  `--min-tvl`, `--category`, `--chain`, `--format json|csv|md`, `--out`,
  and `--now` for reproducible runs.
- Transparent scoring model (`docs/model.md`):
  `score = 0.65·logTVL + 0.15·growth + 0.20·age`,
  `implied = TVL × 0.3·10^score`.
- Per-protocol research checklist (official-link verification, audits,
  open-source status, fake-claim warnings) in Markdown and JSON reports.
- Static dashboard generator: sortable, filterable HTML/CSS/JS board with
  score breakdowns, written by `--out`.
- Sample snapshot (`examples/sample-snapshot.json`) and a `node:test` suite
  covering scoring, filtering, report formats, and the CLI.
- GitHub Actions CI (Node 22) and a daily data-refresh workflow.
- English and Chinese READMEs, contributing guide, and security policy.
