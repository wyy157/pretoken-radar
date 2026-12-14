import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ageYears,
  clamp,
  multipleForScore,
  rankProtocols,
  scoreComponents,
  scoreProtocol,
} from "../src/score.ts";
import type { Protocol } from "../src/types.ts";

const NOW = new Date("2026-01-01T00:00:00Z");

function protocol(overrides: Partial<Protocol> = {}): Protocol {
  return {
    name: "Test Protocol",
    slug: "test-protocol",
    symbol: "-",
    tvl: 100_000_000,
    change7d: 0,
    chains: ["Ethereum"],
    category: "Lending",
    listedAt: Math.floor(NOW.getTime() / 1000) - 2 * 365.25 * 24 * 3600,
    audits: "1",
    openSource: true,
    url: "https://example.com",
    twitter: "testprotocol",
    geckoId: null,
    mcap: null,
    ...overrides,
  };
}

test("clamp bounds values", () => {
  assert.equal(clamp(5, 0, 1), 1);
  assert.equal(clamp(-5, 0, 1), 0);
  assert.equal(clamp(0.5, 0, 1), 0.5);
});

test("tvl component maps $1M to 0 and $1B to 1 on a log scale", () => {
  assert.equal(scoreComponents(protocol({ tvl: 1_000_000 }), NOW).tvl, 0);
  assert.equal(scoreComponents(protocol({ tvl: 1_000_000_000 }), NOW).tvl, 1);
  // $100M is two of the three log decades between $1M and $1B.
  assert.ok(Math.abs(scoreComponents(protocol({ tvl: 100_000_000 }), NOW).tvl - 2 / 3) < 1e-9);
  // Below the floor and above the ceiling clamp.
  assert.equal(scoreComponents(protocol({ tvl: 10_000 }), NOW).tvl, 0);
  assert.equal(scoreComponents(protocol({ tvl: 50_000_000_000 }), NOW).tvl, 1);
});

test("growth component clamps to [-30%, +60%] and treats missing as 0%", () => {
  assert.equal(scoreComponents(protocol({ change7d: -30 }), NOW).growth, 0);
  assert.equal(scoreComponents(protocol({ change7d: -90 }), NOW).growth, 0);
  assert.equal(scoreComponents(protocol({ change7d: 60 }), NOW).growth, 1);
  assert.equal(scoreComponents(protocol({ change7d: 500 }), NOW).growth, 1);
  assert.ok(Math.abs(scoreComponents(protocol({ change7d: null }), NOW).growth - 1 / 3) < 1e-9);
});

test("age component caps at four years and missing dates score 0", () => {
  const tenYearsAgo = Math.floor(NOW.getTime() / 1000) - 10 * 365.25 * 24 * 3600;
  assert.equal(scoreComponents(protocol({ listedAt: tenYearsAgo }), NOW).age, 1);
  assert.equal(scoreComponents(protocol({ listedAt: null }), NOW).age, 0);
  assert.ok(Math.abs((ageYears(protocol().listedAt, NOW) ?? 0) - 2) < 0.01);
  assert.equal(ageYears(null, NOW), null);
});

test("score is the weighted sum and multiple spans 0.3x to 3x", () => {
  const p = protocol();
  const c = scoreComponents(p, NOW);
  const expected = 0.65 * c.tvl + 0.15 * c.growth + 0.2 * c.age;
  assert.ok(Math.abs(scoreProtocol(p, NOW) - expected) < 1e-12);
  assert.equal(multipleForScore(0), 0.3);
  assert.ok(Math.abs(multipleForScore(1) - 3) < 1e-12);
});

test("ranking is by implied value, deterministic, with sequential ranks", () => {
  const big = protocol({ name: "Big", slug: "big", tvl: 900_000_000 });
  const small = protocol({ name: "Small", slug: "small", tvl: 5_000_000 });
  const ranked = rankProtocols([small, big], NOW);
  assert.deepEqual(
    ranked.map((p) => [p.rank, p.name]),
    [
      [1, "Big"],
      [2, "Small"],
    ],
  );
  assert.ok(ranked[0]!.impliedValue > ranked[1]!.impliedValue);
  assert.ok(ranked[0]!.checklist.length > 0);
  // Same input, same output.
  assert.deepEqual(rankProtocols([small, big], NOW), ranked);
});
