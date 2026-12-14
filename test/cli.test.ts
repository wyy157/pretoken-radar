import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { main, parseArgs } from "../src/cli.ts";

const SAMPLE = new URL("../examples/sample-snapshot.json", import.meta.url).pathname;

test("parseArgs applies defaults", () => {
  const options = parseArgs([]);
  assert.equal(options.top, 50);
  assert.equal(options.minTvl, 1_000_000);
  assert.equal(options.format, "md");
  assert.equal(options.input, null);
});

test("parseArgs accepts space and equals forms", () => {
  const options = parseArgs([
    "--input",
    "snap.json",
    "--top=20",
    "--min-tvl",
    "5000000",
    "--category",
    "Lending",
    "--chain=Ethereum",
    "--format",
    "json",
    "--out",
    "out",
    "--now",
    "2026-01-01",
  ]);
  assert.equal(options.input, "snap.json");
  assert.equal(options.top, 20);
  assert.equal(options.minTvl, 5_000_000);
  assert.equal(options.category, "Lending");
  assert.equal(options.chain, "Ethereum");
  assert.equal(options.format, "json");
  assert.equal(options.out, "out");
  assert.equal(options.now.toISOString(), "2026-01-01T00:00:00.000Z");
});

test("parseArgs rejects invalid values", () => {
  assert.throws(() => parseArgs(["--top", "0"]), /positive integer/);
  assert.throws(() => parseArgs(["--top", "abc"]), /positive integer/);
  assert.throws(() => parseArgs(["--min-tvl", "-1"]), /non-negative/);
  assert.throws(() => parseArgs(["--format", "yaml"]), /json, csv, md/);
  assert.throws(() => parseArgs(["--now", "not-a-date"]), /valid date/);
  assert.throws(() => parseArgs(["--nope"]), /Unknown argument/);
  assert.throws(() => parseArgs(["--top"]), /Missing value/);
});

test("main runs end-to-end on the sample snapshot", async () => {
  let stdout = "";
  let stderr = "";
  const code = await main(
    ["--input", SAMPLE, "--format", "json", "--now", "2026-01-01"],
    {
      stdout: (t) => (stdout += t),
      stderr: (t) => (stderr += t),
    },
  );
  assert.equal(code, 0, stderr);
  const report = JSON.parse(stdout);
  assert.equal(report.totalScanned, 8);
  // 8 sample records minus the tokenized protocol and the CEX.
  assert.equal(report.count, 6);
  assert.equal(report.protocols[0].name, "Sample Lending Protocol");
});

test("main writes a dashboard and report with --out", async () => {
  const dir = await mkdtemp(join(tmpdir(), "pretoken-radar-"));
  let stderr = "";
  const code = await main(
    ["--input", SAMPLE, "--format", "md", "--out", dir, "--now", "2026-01-01"],
    { stdout: () => {}, stderr: (t) => (stderr += t) },
  );
  assert.equal(code, 0, stderr);
  const files = (await readdir(dir)).sort();
  assert.deepEqual(files, ["app.js", "data.js", "index.html", "report.md", "styles.css"]);
  const dataJs = await readFile(join(dir, "data.js"), "utf8");
  assert.match(dataJs, /__PRETOKEN_DATA__/);
  assert.match(dataJs, /Sample Lending Protocol/);
  const reportMd = await readFile(join(dir, "report.md"), "utf8");
  assert.match(reportMd, /Research checklists/);
});

test("main reports a missing snapshot as an error, not a crash", async () => {
  let stderr = "";
  const code = await main(["--input", "/nonexistent/snapshot.json"], {
    stdout: () => {},
    stderr: (t) => (stderr += t),
  });
  assert.equal(code, 1);
  assert.match(stderr, /Error:/);
});
