import { describe, expect, it } from "vitest";
import { inspectLlmsTxt } from "../../src/llmstxt.js";
import { fixture } from "../helpers/ctx.js";

describe("inspectLlmsTxt", () => {
  it("accepts a valid file with title, summary, and links", () => {
    const info = inspectLlmsTxt(fixture("llms-valid.txt"));
    expect(info).toEqual({ hasH1: true, hasLink: true, hasSummary: true });
  });

  it("flags a missing blockquote summary", () => {
    const info = inspectLlmsTxt(fixture("llms-no-summary.txt"));
    expect(info.hasH1).toBe(true);
    expect(info.hasLink).toBe(true);
    expect(info.hasSummary).toBe(false);
  });

  it("rejects plain text with no structure", () => {
    const info = inspectLlmsTxt(fixture("llms-invalid.txt"));
    expect(info.hasH1).toBe(false);
    expect(info.hasLink).toBe(false);
  });
});
