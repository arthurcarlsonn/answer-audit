import { createColors } from "picocolors";
import type { AuditResult } from "../types.js";

const BAR_WIDTH = 14;

export interface TerminalOptions {
  color?: boolean;
  quiet?: boolean;
  version?: string;
}

export function renderTerminal(result: AuditResult, options: TerminalOptions = {}): string {
  const pc = createColors(options.color ?? true);
  const lines: string[] = [];

  const scoreLine = `Score: ${pc.bold(`${result.score}/100`)} (${result.grade})`;
  if (options.quiet) return scoreLine;

  lines.push(pc.bold(`answer-audit v${options.version ?? "1.0.0"}`));
  lines.push(`Audited ${pc.cyan(result.finalUrl)}`);
  lines.push("");
  lines.push(scoreLine);
  lines.push("");

  const labelWidth = Math.max(...result.categories.map((c) => c.label.length)) + 2;
  for (const cat of result.categories) {
    const filled = Math.round((cat.score / cat.max) * BAR_WIDTH);
    const bar =
      pc.blue("█".repeat(filled)) + pc.dim("░".repeat(Math.max(0, BAR_WIDTH - filled)));
    const nums = `${Math.round(cat.score)}/${cat.max}`.padStart(5);
    lines.push(`${cat.label.padEnd(labelWidth)}${nums}  ${bar}`);
  }
  lines.push("");

  const flagged = result.checks.filter((c) => c.status !== "pass");
  for (const check of flagged) {
    const tag =
      check.status === "fail" ? pc.red("FAIL") : pc.yellow("WARN");
    lines.push(`${tag}  ${check.id.padEnd(3)} ${check.message}`);
  }
  if (flagged.length === 0) {
    lines.push(pc.green("All checks passed."));
  }

  if (result.topFixes.length > 0) {
    lines.push("");
    lines.push(pc.bold("Top fixes"));
    result.topFixes.forEach((fix, i) => lines.push(`${i + 1}. ${fix}`));
  }

  lines.push("");
  lines.push(pc.dim("Run with --md report.md to export a shareable report."));
  return lines.join("\n");
}
