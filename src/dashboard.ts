import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DISCLAIMER, type ReportMeta } from "./report.ts";
import type { RankedProtocol } from "./types.ts";

const TEMPLATES_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "templates");

/** Serialize the ranked board as the dashboard's embedded data file. */
export function dashboardDataJs(ranked: RankedProtocol[], meta: ReportMeta): string {
  const payload = {
    generatedAt: meta.generatedAt,
    source: meta.source,
    totalScanned: meta.totalScanned,
    disclaimer: DISCLAIMER,
    protocols: ranked.map((p) => ({
      rank: p.rank,
      name: p.name,
      slug: p.slug,
      category: p.category,
      chains: p.chains,
      tvl: p.tvl,
      change7d: p.change7d,
      ageYears: p.ageYears,
      score: p.score,
      components: p.components,
      multiple: p.multiple,
      impliedValue: p.impliedValue,
      url: p.url,
      twitter: p.twitter,
      checklist: p.checklist,
    })),
  };
  // Escape "</" so a protocol name can never break out of the script tag.
  return `window.__PRETOKEN_DATA__ = ${JSON.stringify(payload).replace(/<\//g, "<\\/")};\n`;
}

/**
 * Write a self-contained static dashboard (index.html + styles.css + app.js
 * + data.js) into `outDir`. No network or build step is needed to view it.
 */
export async function writeDashboard(
  ranked: RankedProtocol[],
  meta: ReportMeta,
  outDir: string,
): Promise<string[]> {
  await mkdir(outDir, { recursive: true });
  const written: string[] = [];
  for (const file of ["index.html", "styles.css", "app.js"]) {
    const target = join(outDir, file);
    await copyFile(join(TEMPLATES_DIR, file), target);
    written.push(target);
  }
  const dataPath = join(outDir, "data.js");
  await writeFile(dataPath, dashboardDataJs(ranked, meta), "utf8");
  written.push(dataPath);
  return written;
}
