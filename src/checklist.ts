import type { Protocol } from "./types.ts";

/**
 * A due-diligence research checklist for one protocol. This is deliberately
 * framed as verification work, not as instructions for chasing rewards:
 * pretoken-radar is a research tool, and every claim in a report should be
 * checked against primary sources before anyone acts on it.
 */
export function buildChecklist(p: Protocol): string[] {
  const steps: string[] = [];

  steps.push(
    p.url
      ? `Verify the official site (${p.url}) from a second independent source before trusting any link.`
      : "Find the official site from a second independent source; no URL is recorded in the data.",
  );

  steps.push(
    p.twitter
      ? `Confirm announcements only on the official account (@${p.twitter.replace(/^@/, "")}); ignore impersonators and unsolicited DMs.`
      : "Confirm announcements only through official channels; ignore impersonators and unsolicited DMs.",
  );

  const auditCount = p.audits === null ? null : Number(p.audits);
  if (auditCount !== null && Number.isFinite(auditCount) && auditCount > 0) {
    steps.push(
      `Read the ${auditCount} recorded audit report(s) and check what was in scope and whether findings were fixed.`,
    );
  } else {
    steps.push("No audits are recorded in the data — treat contract risk as unverified.");
  }

  steps.push(
    p.openSource === true
      ? "Review the public source code and recent commit activity before trusting the contracts."
      : "Source code is not recorded as open — you cannot independently review the contracts.",
  );

  steps.push(
    `Sanity-check the TVL figure and its trend on DefiLlama; a single snapshot can be gamed or stale.`,
  );

  steps.push(
    "Never follow a token-claim link from search ads, DMs, or reply threads — fake claim sites are the most common way users lose funds. A real launch is announced on the official site first.",
  );

  steps.push(
    "This ranking is a research starting point, not financial advice. A protocol may never launch a token.",
  );

  return steps;
}
