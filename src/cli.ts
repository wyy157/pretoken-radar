import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { writeDashboard } from "./dashboard.ts";
import { DEFILLAMA_PROTOCOLS_URL, fetchProtocols, loadSnapshot } from "./fetch.ts";
import { filterProtocols, normalizeProtocols } from "./parse.ts";
import { formatReport, type ReportMeta } from "./report.ts";
import { rankProtocols } from "./score.ts";
import type { ReportFormat } from "./types.ts";

export const VERSION = "0.1.0";

export interface CliOptions {
  input: string | null;
  top: number;
  minTvl: number;
  category: string | undefined;
  chain: string | undefined;
  format: ReportFormat;
  out: string | null;
  now: Date;
  help: boolean;
  version: boolean;
}

export const USAGE = `pretoken-radar ${VERSION}
Rank pre-token DeFi protocols from public DefiLlama data with a transparent,
reproducible scoring model. Research tool only — not financial advice.

Usage:
  pretoken-radar [options]

Options:
  --input <path>     Read an offline JSON snapshot instead of the live API
  --top <n>          Number of protocols to rank (default: 50)
  --min-tvl <usd>    Minimum TVL in USD (default: 1000000)
  --category <name>  Only this DefiLlama category (e.g. Dexs, Lending)
  --chain <name>     Only protocols deployed on this chain (e.g. Ethereum)
  --format <fmt>     Output format: json | csv | md (default: md)
  --out <dir>        Also write a static dashboard and report file to <dir>
  --now <iso-date>   Reference date for age scoring (default: today)
  -h, --help         Show this help
  -v, --version      Show the version

Examples:
  pretoken-radar --top 20
  pretoken-radar --input examples/sample-snapshot.json --format json
  pretoken-radar --category Lending --chain Ethereum --out out
`;

const FORMATS: ReportFormat[] = ["json", "csv", "md"];

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    input: null,
    top: 50,
    minTvl: 1_000_000,
    category: undefined,
    chain: undefined,
    format: "md",
    out: null,
    now: new Date(),
    help: false,
    version: false,
  };

  const takeValue = (flag: string, index: number): string => {
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) {
      throw new Error(`Missing value for ${flag}`);
    }
    return value;
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] as string;
    const [flag, inline] = arg.includes("=") ? arg.split(/=(.*)/s, 2) : [arg, undefined];
    const value = (): string => {
      if (inline !== undefined && inline !== "") return inline;
      const v = takeValue(flag as string, i);
      i++;
      return v;
    };

    switch (flag) {
      case "-h":
      case "--help":
        options.help = true;
        break;
      case "-v":
      case "--version":
        options.version = true;
        break;
      case "--input":
        options.input = value();
        break;
      case "--top": {
        const n = Number(value());
        if (!Number.isInteger(n) || n <= 0) throw new Error("--top must be a positive integer");
        options.top = n;
        break;
      }
      case "--min-tvl": {
        const n = Number(value());
        if (!Number.isFinite(n) || n < 0) throw new Error("--min-tvl must be a non-negative number");
        options.minTvl = n;
        break;
      }
      case "--category":
        options.category = value();
        break;
      case "--chain":
        options.chain = value();
        break;
      case "--format": {
        const f = value().toLowerCase() as ReportFormat;
        if (!FORMATS.includes(f)) throw new Error("--format must be one of: json, csv, md");
        options.format = f;
        break;
      }
      case "--out":
        options.out = value();
        break;
      case "--now": {
        const date = new Date(value());
        if (Number.isNaN(date.getTime())) throw new Error("--now must be a valid date");
        options.now = date;
        break;
      }
      default:
        throw new Error(`Unknown argument: ${arg}\n\n${USAGE}`);
    }
  }
  return options;
}

export interface CliIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

const defaultIo: CliIo = {
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
};

export async function main(argv: string[], io: CliIo = defaultIo): Promise<number> {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    io.stderr(`${error instanceof Error ? error.message : String(error)}\n`);
    return 2;
  }

  if (options.help) {
    io.stdout(USAGE);
    return 0;
  }
  if (options.version) {
    io.stdout(`${VERSION}\n`);
    return 0;
  }

  try {
    const raw = options.input
      ? await loadSnapshot(options.input)
      : await fetchProtocols();
    const protocols = normalizeProtocols(raw);
    const candidates = filterProtocols(protocols, {
      minTvl: options.minTvl,
      category: options.category,
      chain: options.chain,
    });
    const ranked = rankProtocols(candidates, options.now).slice(0, options.top);

    const meta: ReportMeta = {
      generatedAt: options.now.toISOString(),
      source: options.input ?? DEFILLAMA_PROTOCOLS_URL,
      totalScanned: raw.length,
    };
    const report = formatReport(ranked, options.format, meta);
    io.stdout(report);

    if (options.out) {
      await mkdir(options.out, { recursive: true });
      const reportPath = join(options.out, `report.${options.format}`);
      await writeFile(reportPath, report, "utf8");
      const files = await writeDashboard(ranked, meta, options.out);
      io.stderr(
        `Wrote ${reportPath} and dashboard (${files.join(", ")}) — ` +
          `${ranked.length} protocols ranked from ${raw.length} scanned.\n`,
      );
    }
    return 0;
  } catch (error) {
    io.stderr(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
}
