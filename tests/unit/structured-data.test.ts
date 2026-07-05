import { describe, expect, it } from "vitest";
import { structuredDataChecks } from "../../src/checks/structured-data.js";
import { ctxFromFixture, makeCtx } from "../helpers/ctx.js";

const byId = (id: string) => structuredDataChecks.find((c) => c.id === id)!;

const perfect = () => ctxFromFixture("perfect.html");
const broken = () => ctxFromFixture("broken.html");

describe("B1 JSON-LD present", () => {
  it("passes on the perfect fixture", () => {
    expect(byId("B1").run(perfect()).status).toBe("pass");
  });
  it("fails when the only block is invalid", () => {
    expect(byId("B1").run(broken()).status).toBe("fail");
  });
});

describe("B2 JSON-LD syntax", () => {
  it("passes when all blocks parse", () => {
    expect(byId("B2").run(perfect()).status).toBe("pass");
  });
  it("fails when a block has a syntax error", () => {
    expect(byId("B2").run(broken()).status).toBe("fail");
  });
  it("warns when there are no blocks at all", () => {
    expect(byId("B2").run(makeCtx("<html><body></body></html>")).status).toBe("warn");
  });
});

describe("B3 site identity", () => {
  it("passes with Organization name, url, and logo (via @graph)", () => {
    expect(byId("B3").run(perfect()).status).toBe("pass");
  });
  it("warns when the logo is missing", () => {
    const html = `<html><head><script type="application/ld+json">
      {"@type":"Organization","name":"X","url":"https://x.example"}
    </script></head><body></body></html>`;
    expect(byId("B3").run(makeCtx(html)).status).toBe("warn");
  });
  it("fails with no identity schema", () => {
    expect(byId("B3").run(broken()).status).toBe("fail");
  });
});

describe("B4 page-type schema", () => {
  it("passes when a Product is in the graph", () => {
    expect(byId("B4").run(perfect()).status).toBe("pass");
  });
  it("fails with no page-type schema", () => {
    expect(byId("B4").run(broken()).status).toBe("fail");
  });
});

describe("B5 schema completeness", () => {
  it("passes when Product and FAQPage are complete", () => {
    expect(byId("B5").run(perfect()).status).toBe("pass");
  });
  it("warns when Product offers lack availability", () => {
    const html = `<html><head><script type="application/ld+json">
      {"@type":"Product","name":"X","offers":{"price":"9.99"}}
    </script></head><body></body></html>`;
    const r = byId("B5").run(makeCtx(html));
    expect(r.status).toBe("warn");
    expect(r.message).toContain("availability");
  });
  it("warns when an Article lacks datePublished", () => {
    const html = `<html><head><script type="application/ld+json">
      {"@type":"Article","headline":"X","author":{"@type":"Person","name":"A"}}
    </script></head><body></body></html>`;
    expect(byId("B5").run(makeCtx(html)).status).toBe("warn");
  });
  it("warns when an FAQPage has fewer than two questions", () => {
    const html = `<html><head><script type="application/ld+json">
      {"@type":"FAQPage","mainEntity":[{"@type":"Question","name":"Q?"}]}
    </script></head><body></body></html>`;
    expect(byId("B5").run(makeCtx(html)).status).toBe("warn");
  });
  it("fails with nothing to evaluate", () => {
    expect(byId("B5").run(broken()).status).toBe("fail");
  });
});
