import { categories } from "./checks/index.js";
import type { AuditResult, CategoryScore, ReportedCheck } from "./types.js";

const POINTS = { pass: 1, warn: 0.5, fail: 0 } as const;

export function scoreCategories(checks: ReportedCheck[]): CategoryScore[] {
  return categories.map((cat) => {
    const own = checks.filter((c) => c.category === cat.id);
    const earned = own.reduce((sum, c) => sum + POINTS[c.status], 0);
    const score = own.length === 0 ? 0 : (earned / own.length) * cat.weight;
    return { id: cat.id, label: cat.label, score: round1(score), max: cat.weight };
  });
}

export function totalScore(categoryScores: CategoryScore[]): number {
  return Math.round(categoryScores.reduce((sum, c) => sum + c.score, 0));
}

export function grade(score: number): AuditResult["grade"] {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

/**
 * Top fixes: fails in the highest-weight categories first, then warns,
 * preserving registry order inside each bucket. Up to 5.
 */
export function topFixes(checks: ReportedCheck[], limit = 5): string[] {
  const weightOf = (id: string) => categories.find((c) => c.id === id)?.weight ?? 0;
  const pick = (status: "fail" | "warn") =>
    checks
      .filter((c) => c.status === status && c.fix)
      .sort((a, b) => weightOf(b.category) - weightOf(a.category));
  return [...pick("fail"), ...pick("warn")].slice(0, limit).map((c) => c.fix!);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
