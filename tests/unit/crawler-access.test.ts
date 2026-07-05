import { describe, expect, it } from "vitest";
import { crawlerAccessChecks } from "../../src/checks/crawler-access.js";
import { fixture, makeCtx } from "../helpers/ctx.js";

const byId = (id: string) => crawlerAccessChecks.find((c) => c.id === id)!;
const html = "<html><body><p>hi</p></body></html>";

describe("A1 robots.txt exists", () => {
  it("passes when present", () => {
    const r = byId("A1").run(makeCtx(html, { robotsTxt: fixture("robots-allow.txt") }));
    expect(r.status).toBe("pass");
  });
  it("fails when missing", () => {
    expect(byId("A1").run(makeCtx(html)).status).toBe("fail");
  });
});

describe("A2-A5 AI bots allowed", () => {
  const blocked = { robotsTxt: fixture("robots-block-ai.txt") };
  const allowed = { robotsTxt: fixture("robots-allow.txt") };

  for (const id of ["A2", "A3", "A4", "A5"]) {
    it(`${id} passes when allowed`, () => {
      expect(byId(id).run(makeCtx(html, allowed)).status).toBe("pass");
    });
    it(`${id} fails when blocked`, () => {
      expect(byId(id).run(makeCtx(html, blocked)).status).toBe("fail");
    });
  }

  it("passes with no robots.txt at all", () => {
    expect(byId("A2").run(makeCtx(html)).status).toBe("pass");
  });
});

describe("A6 CCBot", () => {
  it("warns instead of failing when blocked", () => {
    const r = byId("A6").run(makeCtx(html, { robotsTxt: fixture("robots-block-ai.txt") }));
    expect(r.status).toBe("warn");
  });
  it("passes when allowed", () => {
    const r = byId("A6").run(makeCtx(html, { robotsTxt: fixture("robots-allow.txt") }));
    expect(r.status).toBe("pass");
  });
});

describe("A7 blanket disallow", () => {
  it("fails on Disallow: / for *", () => {
    const r = byId("A7").run(makeCtx(html, { robotsTxt: fixture("robots-blanket.txt") }));
    expect(r.status).toBe("fail");
  });
  it("passes on targeted blocks only", () => {
    const r = byId("A7").run(makeCtx(html, { robotsTxt: fixture("robots-block-ai.txt") }));
    expect(r.status).toBe("pass");
  });
});

describe("A8/A9 llms.txt", () => {
  it("A8 passes when llms.txt exists", () => {
    expect(byId("A8").run(makeCtx(html, { llmsTxt: fixture("llms-valid.txt") })).status).toBe(
      "pass",
    );
  });
  it("A8 fails when missing", () => {
    expect(byId("A8").run(makeCtx(html)).status).toBe("fail");
  });
  it("A9 passes on a valid file", () => {
    expect(byId("A9").run(makeCtx(html, { llmsTxt: fixture("llms-valid.txt") })).status).toBe(
      "pass",
    );
  });
  it("A9 warns when the summary is missing", () => {
    expect(byId("A9").run(makeCtx(html, { llmsTxt: fixture("llms-no-summary.txt") })).status).toBe(
      "warn",
    );
  });
  it("A9 fails on unstructured text", () => {
    expect(byId("A9").run(makeCtx(html, { llmsTxt: fixture("llms-invalid.txt") })).status).toBe(
      "fail",
    );
  });
});

describe("A10 sitemap", () => {
  it("passes when /sitemap.xml was found", () => {
    expect(byId("A10").run(makeCtx(html, { sitemapFound: true })).status).toBe("pass");
  });
  it("passes when robots.txt declares a sitemap", () => {
    const r = byId("A10").run(makeCtx(html, { robotsTxt: fixture("robots-allow.txt") }));
    expect(r.status).toBe("pass");
  });
  it("fails with neither", () => {
    expect(byId("A10").run(makeCtx(html)).status).toBe("fail");
  });
});
