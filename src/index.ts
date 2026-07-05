import { z } from "zod";
import { checks } from "./checks/index.js";
import { buildContext } from "./fetcher.js";
import { grade, scoreCategories, topFixes, totalScore } from "./scoring.js";
import { AuditError, type AuditOptions, type AuditResult, type ReportedCheck } from "./types.js";

const optionsSchema = z.object({
  timeoutMs: z.number().int().positive().max(600000).optional(),
});

export type {
  AuditOptions,
  AuditResult,
  CategoryScore,
  Check,
  CheckResult,
  CheckStatus,
  PageContext,
  ReportedCheck,
} from "./types.js";
export { AuditError } from "./types.js";
export { checks, categories } from "./checks/index.js";
export { renderJson } from "./reporters/json.js";
export { renderMarkdown } from "./reporters/markdown.js";
export { renderTerminal } from "./reporters/terminal.js";

/** Run the full audit against a URL. Usable as a library. */
export async function audit(url: string, options: AuditOptions = {}): Promise<AuditResult> {
  const parsed = optionsSchema.safeParse(options);
  if (!parsed.success) {
    throw new AuditError(`Invalid options: ${parsed.error.issues.map((i) => i.message).join(", ")}`);
  }
  const ctx = await buildContext(url, parsed.data);

  const reported: ReportedCheck[] = checks.map((check) => ({
    id: check.id,
    category: check.category,
    title: check.title,
    ...check.run(ctx),
  }));

  const categoryScores = scoreCategories(reported);
  const score = totalScore(categoryScores);

  return {
    url: ctx.inputUrl,
    finalUrl: ctx.finalUrl,
    fetchedAt: new Date().toISOString(),
    score,
    grade: grade(score),
    categories: categoryScores,
    checks: reported,
    topFixes: topFixes(reported),
  };
}
