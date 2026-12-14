import assert from "node:assert/strict";
import { test } from "node:test";
import { filterProtocols, isPreToken, normalizeProtocol, normalizeProtocols } from "../src/parse.ts";

const base = {
  name: "Example",
  slug: "example",
  symbol: "-",
  tvl: 50_000_000,
  change_7d: 3.5,
  chains: ["Ethereum", "Base"],
  category: "Dexs",
  listedAt: 1672531200,
  audits: "2",
  openSource: true,
  url: "https://example.com",
  twitter: "example",
  gecko_id: null,
  mcap: null,
};

test("normalizeProtocol maps DefiLlama fields", () => {
  const p = normalizeProtocol(base);
  assert.ok(p);
  assert.equal(p.name, "Example");
  assert.equal(p.change7d, 3.5);
  assert.deepEqual(p.chains, ["Ethereum", "Base"]);
  assert.equal(p.geckoId, null);
});

test("normalizeProtocol rejects records without a name or positive TVL", () => {
  assert.equal(normalizeProtocol({ ...base, name: "" }), null);
  assert.equal(normalizeProtocol({ ...base, tvl: 0 }), null);
  assert.equal(normalizeProtocol({ ...base, tvl: "not-a-number" }), null);
  assert.equal(normalizeProtocols([base, { name: "Broken" }]).length, 1);
});

test("isPreToken requires no symbol, no gecko id, and no market cap", () => {
  const p = normalizeProtocol(base)!;
  assert.equal(isPreToken(p), true);
  assert.equal(isPreToken({ ...p, symbol: "" as unknown as null }), true);
  assert.equal(isPreToken({ ...p, symbol: null }), true);
  assert.equal(isPreToken({ ...p, symbol: "EXM" }), false);
  assert.equal(isPreToken({ ...p, geckoId: "example-token" }), false);
  assert.equal(isPreToken({ ...p, mcap: 1_000_000 }), false);
});

test("filterProtocols excludes CEXes and applies min-tvl/category/chain", () => {
  const list = normalizeProtocols([
    base,
    { ...base, name: "Exchange", slug: "exchange", category: "CEX", tvl: 9_000_000_000 },
    { ...base, name: "Lender", slug: "lender", category: "Lending", chains: ["Arbitrum"] },
    { ...base, name: "Tiny", slug: "tiny", tvl: 500_000 },
    { ...base, name: "Tokenized", slug: "tokenized", symbol: "TOK", gecko_id: "tok", mcap: 10 },
  ]);

  assert.deepEqual(
    filterProtocols(list).map((p) => p.name),
    ["Example", "Lender", "Tiny"],
  );
  assert.deepEqual(
    filterProtocols(list, { minTvl: 1_000_000 }).map((p) => p.name),
    ["Example", "Lender"],
  );
  assert.deepEqual(
    filterProtocols(list, { category: "lending" }).map((p) => p.name),
    ["Lender"],
  );
  assert.deepEqual(
    filterProtocols(list, { chain: "base" }).map((p) => p.name),
    ["Example", "Tiny"],
  );
});
