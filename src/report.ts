import type { RankedProtocol, ReportFormat } from "./types.ts";

export const DISCLAIMER =
  "Research tool only — not financial advice. Rankings come from a transparent " +
  "heuristic over public DefiLlama data; a listed protocol may never launch a token. " +
  "Verify every link against official sources and beware fake claim sites.";

export interface ReportMeta {
  generatedAt: string;
  source: string;
  totalScanned: number;
}

export function formatUsd(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(2)}K`;
  return `$${value.toFixed(0)}`;
}

export function formatPct(value: number | null): string {
  if (value === null) return "n/a";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function toJsonReport(ranked: RankedProtocol[], meta: ReportMeta): string {
  return JSON.stringify(
    {
      tool: "pretoken-radar",
      generatedAt: meta.generatedAt,
      source: meta.source,
      totalScanned: meta.totalScanned,
      count: ranked.length,
      disclaimer: DISCLAIMER,
      protocols: ranked.map((p) => ({
        rank: p.rank,
        name: p.name,
        slug: p.slug,
        category: p.category,
        chains: p.chains,
        tvl: round(p.tvl, 2),
        change7d: p.change7d === null ? null : round(p.change7d, 2),
        ageYears: p.ageYears === null ? null : round(p.ageYears, 2),
        score: round(p.score, 4),
        components: {
          tvl: round(p.components.tvl, 4),
          growth: round(p.components.growth, 4),
          age: round(p.components.age, 4),
        },
        multiple: round(p.multiple, 4),
        impliedValue: round(p.impliedValue, 2),
        url: p.url,
        twitter: p.twitter,
        checklist: p.checklist,
      })),
    },
    null,
    2,
  );
}

function csvCell(value: string | number | null): string {
  const text = value === null ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsvReport(ranked: RankedProtocol[]): string {
  const header = [
    "rank",
    "name",
    "slug",
    "category",
    "chains",
    "tvl_usd",
    "change_7d_pct",
    "age_years",
    "score",
    "multiple",
    "implied_value_usd",
    "url",
  ];
  const rows = ranked.map((p) =>
    [
      p.rank,
      p.name,
      p.slug,
      p.category,
      p.chains.join(";"),
      round(p.tvl, 2),
      p.change7d === null ? null : round(p.change7d, 2),
      p.ageYears === null ? null : round(p.ageYears, 2),
      round(p.score, 4),
      round(p.multiple, 4),
      round(p.impliedValue, 2),
      p.url,
    ]
      .map(csvCell)
      .join(","),
  );
  return [header.join(","), ...rows].join("\n") + "\n";
}

function mdCell(text: string): string {
  return text.replace(/\|/g, "\\|");
}

export function toMarkdownReport(ranked: RankedProtocol[], meta: ReportMeta): string {
  const lines: string[] = [
    "# Pre-token protocol radar",
    "",
    `Generated ${meta.generatedAt} from ${meta.source}. ` +
      `Scanned ${meta.totalScanned} protocols, ranked ${ranked.length} pre-token candidates.`,
    "",
    `> ${DISCLAIMER}`,
    "",
    "| Rank | Protocol | Category | Chains | TVL | 7d | Age | Score | Multiple | Implied value |",
    "| ---: | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];

  for (const p of ranked) {
    const name = p.url ? `[${mdCell(p.name)}](${p.url})` : mdCell(p.name);
    lines.push(
      `| ${p.rank} | ${name} | ${mdCell(p.category)} | ${mdCell(p.chains.join(", ") || "—")} ` +
        `| ${formatUsd(p.tvl)} | ${formatPct(p.change7d)} ` +
        `| ${p.ageYears === null ? "n/a" : `${p.ageYears.toFixed(1)}y`} ` +
        `| ${p.score.toFixed(3)} | ${p.multiple.toFixed(2)}x | ${formatUsd(p.impliedValue)} |`,
    );
  }

  lines.push("", "## Research checklists", "");
  for (const p of ranked) {
    lines.push(`### ${p.rank}. ${p.name}`, "");
    for (const step of p.checklist) lines.push(`- [ ] ${step}`);
    lines.push("");
  }

  return lines.join("\n");
}

export function formatReport(
  ranked: RankedProtocol[],
  format: ReportFormat,
  meta: ReportMeta,
): string {
  switch (format) {
    case "json":
      return toJsonReport(ranked, meta) + "\n";
    case "csv":
      return toCsvReport(ranked);
    case "md":
      return toMarkdownReport(ranked, meta);
  }
}
