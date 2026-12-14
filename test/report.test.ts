import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatPct,
  formatReport,
  formatUsd,
  toCsvReport,
  toJsonReport,
  toMarkdownReport,
} from "../src/report.ts";
import { rankProtocols } from "../src/score.ts";
import type { Protocol } from "../src/types.ts";

const NOW = new Date("2026-01-01T00:00:00Z");
const META = { generatedAt: NOW.toISOString(), source: "test", totalScanned: 3 };

function protocol(name: string, overrides: Partial<Protocol> = {}): Protocol {
  return {
    name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    symbol: "-",
    tvl: 100_000_000,
    change7d: 5,
    chains: ["Ethereum"],
    category: "Lending",
    listedAt: 1640995200,
    audits: "1",
    openSource: true,
    url: "https://example.com",
    twitter: null,
    geckoId: null,
    mcap: null,
    ...overrides,
  };
}

const ranked = rankProtocols(
  [protocol("Alpha"), protocol("Beta, Inc.", { tvl: 20_000_000, change7d: null })],
  NOW,
);

test("formatUsd and formatPct render compact values", () => {
  assert.equal(formatUsd(2_500_000_000), "$2.50B");
  assert.equal(formatUsd(12_300_000), "$12.30M");
  assert.equal(formatUsd(45_000), "$45.00K");
  assert.equal(formatPct(3.26), "+3.3%");
  assert.equal(formatPct(-1.24), "-1.2%");
  assert.equal(formatPct(null), "n/a");
});

test("JSON report carries meta, disclaimer, and checklists", () => {
  const parsed = JSON.parse(toJsonReport(ranked, META));
  assert.equal(parsed.tool, "pretoken-radar");
  assert.equal(parsed.count, 2);
  assert.match(parsed.disclaimer, /not financial advice/);
  assert.equal(parsed.protocols[0].rank, 1);
  assert.ok(Array.isArray(parsed.protocols[0].checklist));
});

test("CSV report escapes commas and ends with a newline", () => {
  const csv = toCsvReport(ranked);
  assert.ok(csv.startsWith("rank,name,slug,"));
  assert.match(csv, /"Beta, Inc\."/);
  assert.ok(csv.endsWith("\n"));
  assert.equal(csv.trim().split("\n").length, 3);
});

test("Markdown report has a table and per-protocol checklists", () => {
  const md = toMarkdownReport(ranked, META);
  assert.match(md, /# Pre-token protocol radar/);
  assert.match(md, /\| 1 \| \[Alpha\]\(https:\/\/example\.com\)/);
  assert.match(md, /## Research checklists/);
  assert.match(md, /fake claim/);
});

test("formatReport dispatches on format", () => {
  assert.ok(formatReport(ranked, "json", META).startsWith("{"));
  assert.ok(formatReport(ranked, "csv", META).startsWith("rank,"));
  assert.ok(formatReport(ranked, "md", META).startsWith("#"));
});
