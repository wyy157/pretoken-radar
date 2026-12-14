import { readFile } from "node:fs/promises";
import type { RawProtocol } from "./types.ts";

export const DEFILLAMA_PROTOCOLS_URL = "https://api.llama.fi/protocols";

type FetchImpl = typeof fetch;

/** Fetch the live protocol list from the DefiLlama public API. */
export async function fetchProtocols(
  fetchImpl: FetchImpl = fetch,
  url: string = DEFILLAMA_PROTOCOLS_URL,
): Promise<RawProtocol[]> {
  const response = await fetchImpl(url, {
    headers: { accept: "application/json", "user-agent": "pretoken-radar/0.1.0" },
  });
  if (!response.ok) {
    throw new Error(`DefiLlama API request failed: HTTP ${response.status} ${response.statusText}`);
  }
  const data: unknown = await response.json();
  return asProtocolArray(data, url);
}

/**
 * Load an offline snapshot from disk. Accepts either a bare JSON array of
 * protocol records (the DefiLlama response shape) or an object with a
 * `protocols` array.
 */
export async function loadSnapshot(path: string): Promise<RawProtocol[]> {
  const text = await readFile(path, "utf8");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Snapshot is not valid JSON: ${path}`);
  }
  return asProtocolArray(data, path);
}

function asProtocolArray(data: unknown, source: string): RawProtocol[] {
  if (Array.isArray(data)) return data as RawProtocol[];
  if (
    data !== null &&
    typeof data === "object" &&
    Array.isArray((data as { protocols?: unknown }).protocols)
  ) {
    return (data as { protocols: RawProtocol[] }).protocols;
  }
  throw new Error(`Expected a JSON array of protocols from ${source}`);
}
