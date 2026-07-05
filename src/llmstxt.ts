/**
 * llms.txt validator. The convention: an H1 title line, an optional
 * blockquote summary, and Markdown link lists pointing at key pages.
 */

export interface LlmsTxtInfo {
  hasH1: boolean;
  hasLink: boolean;
  hasSummary: boolean;
}

const H1_RE = /^#\s+\S/;
const LINK_RE = /\[[^\]]+\]\([^)]+\)/;
const SUMMARY_RE = /^>\s*\S/m;

export function inspectLlmsTxt(text: string): LlmsTxtInfo {
  const lines = text.split(/\r?\n/);
  const firstContent = lines.find((l) => l.trim().length > 0) ?? "";
  return {
    hasH1: H1_RE.test(firstContent.trim()),
    hasLink: LINK_RE.test(text),
    hasSummary: SUMMARY_RE.test(text),
  };
}
