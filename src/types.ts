import type { CheerioAPI } from "cheerio";

export type CheckStatus = "pass" | "warn" | "fail";

export type CategoryId =
  | "crawler-access"
  | "structured-data"
  | "extractability"
  | "answerability";

export interface CategoryDef {
  id: CategoryId;
  label: string;
  weight: number;
}

export interface CheckResult {
  status: CheckStatus;
  message: string;
  fix?: string;
}

export interface Check {
  id: string;
  category: CategoryId;
  title: string;
  run(ctx: PageContext): CheckResult;
}

export interface ReportedCheck extends CheckResult {
  id: string;
  category: CategoryId;
  title: string;
}

export interface CategoryScore {
  id: CategoryId;
  label: string;
  score: number;
  max: number;
}

export interface AuditResult {
  url: string;
  finalUrl: string;
  fetchedAt: string;
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  categories: CategoryScore[];
  checks: ReportedCheck[];
  topFixes: string[];
}

export interface PageContext {
  inputUrl: string;
  finalUrl: string;
  status: number;
  html: string;
  $: CheerioAPI;
  robotsTxt: string | null;
  llmsTxt: string | null;
  sitemapFound: boolean;
  timing: { totalMs: number };
}

export interface AuditOptions {
  timeoutMs?: number | undefined;
}

/** Raised for user-facing failures (bad URL, unreachable site). Never a stack trace. */
export class AuditError extends Error {}
