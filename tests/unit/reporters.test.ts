import { describe, expect, it } from "vitest";
import { renderJson } from "../../src/reporters/json.js";
import { renderMarkdown } from "../../src/reporters/markdown.js";
import { renderTerminal } from "../../src/reporters/terminal.js";
import type { AuditResult } from "../../src/types.js";

const result: AuditResult = {
  url: "glowlab.example",
  finalUrl: "https://glowlab.example/",
  fetchedAt: "2026-07-04T12:00:00.000Z",
  score: 72,
  grade: "C",
  categories: [
    { id: "crawler-access", label: "AI Crawler Access", score: 21, max: 30 },
    { id: "structured-data", label: "Structured Data", score: 18, max: 25 },
    { id: "extractability", label: "Content Extractability", score: 20, max: 25 },
    { id: "answerability", label: "Answerability & Trust", score: 13, max: 20 },
  ],
  checks: [
    {
      id: "A2",
      category: "crawler-access",
      title: "GPTBot allowed",
      status: "fail",
      message: "GPTBot is blocked in robots.txt",
      fix: "Allow GPTBot in robots.txt",
    },
    {
      id: "C1",
      category: "extractability",
      title: "Title tag",
      status: "pass",
      message: "Title tag present and well-sized",
    },
  ],
  topFixes: ["Allow GPTBot in robots.txt"],
};

describe("renderJson", () => {
  it("matches the JSON output spec (snapshot)", () => {
    expect(renderJson(result)).toMatchSnapshot();
  });
  it("emits parseable JSON with the PRD fields", () => {
    const parsed = JSON.parse(renderJson(result));
    expect(parsed.score).toBe(72);
    expect(parsed.grade).toBe("C");
    expect(parsed.categories[0]).toEqual({
      id: "crawler-access",
      label: "AI Crawler Access",
      score: 21,
      max: 30,
    });
    expect(parsed.checks[0].fix).toContain("GPTBot");
  });
});

describe("renderTerminal", () => {
  it("includes score, bars, and flagged checks", () => {
    const out = renderTerminal(result, { color: false, version: "1.0.0" });
    expect(out).toContain("Score: 72/100 (C)");
    expect(out).toContain("AI Crawler Access");
    expect(out).toContain("█");
    expect(out).toContain("FAIL  A2");
    expect(out).toContain("Top fixes");
  });
  it("prints only the score line in quiet mode", () => {
    const out = renderTerminal(result, { color: false, quiet: true });
    expect(out).toBe("Score: 72/100 (C)");
  });
  it("emits no ANSI codes when color is off", () => {
    const out = renderTerminal(result, { color: false });
    // eslint-disable-next-line no-control-regex
    expect(out).not.toMatch(/\[/);
  });
});

describe("renderMarkdown", () => {
  it("renders a shareable report", () => {
    const out = renderMarkdown(result);
    expect(out).toContain("# AEO audit: https://glowlab.example/");
    expect(out).toContain("**Score: 72/100 (C)**");
    expect(out).toContain("| ❌ | A2 |");
    expect(out).toContain("## Top fixes");
  });
});
