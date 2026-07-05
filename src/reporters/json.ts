import type { AuditResult } from "../types.js";

export function renderJson(result: AuditResult): string {
  return JSON.stringify(
    {
      url: result.url,
      finalUrl: result.finalUrl,
      fetchedAt: result.fetchedAt,
      score: result.score,
      grade: result.grade,
      categories: result.categories.map((c) => ({
        id: c.id,
        label: c.label,
        score: c.score,
        max: c.max,
      })),
      checks: result.checks.map((c) => ({
        id: c.id,
        category: c.category,
        status: c.status,
        message: c.message,
        ...(c.fix ? { fix: c.fix } : {}),
      })),
      topFixes: result.topFixes,
    },
    null,
    2,
  );
}
