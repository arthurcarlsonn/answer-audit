import { describe, expect, it } from "vitest";
import { answerabilityChecks } from "../../src/checks/answerability.js";
import { ctxFromFixture, makeCtx } from "../helpers/ctx.js";

const byId = (id: string) => answerabilityChecks.find((c) => c.id === id)!;
const perfect = () => ctxFromFixture("perfect.html");
const broken = () => ctxFromFixture("broken.html");

describe("D1 FAQ content", () => {
  it("passes with FAQPage schema", () => {
    expect(byId("D1").run(perfect()).status).toBe("pass");
  });
  it("passes with two question headings and no schema", () => {
    const html = "<body><h2>How does it work?</h2><h2>What does it cost?</h2></body>";
    expect(byId("D1").run(makeCtx(html)).status).toBe("pass");
  });
  it("fails with neither", () => {
    expect(byId("D1").run(broken()).status).toBe("fail");
  });
});

describe("D2 visible dates", () => {
  it("passes via schema or time element", () => {
    expect(byId("D2").run(perfect()).status).toBe("pass");
  });
  it("passes on a date pattern near the top", () => {
    const html = "<body><p>Updated 2026-05-01</p><p>content</p></body>";
    expect(byId("D2").run(makeCtx(html)).status).toBe("pass");
  });
  it("fails with no date signals", () => {
    expect(byId("D2").run(broken()).status).toBe("fail");
  });
});

describe("D3 attribution", () => {
  it("passes via Organization identity", () => {
    expect(byId("D3").run(perfect()).status).toBe("pass");
  });
  it("passes via a byline class", () => {
    const html = '<body><span class="byline">Jane Doe</span></body>';
    expect(byId("D3").run(makeCtx(html)).status).toBe("pass");
  });
  it("fails with no attribution", () => {
    expect(byId("D3").run(broken()).status).toBe("fail");
  });
});

describe("D4 contact/about", () => {
  it("passes when an about link exists", () => {
    expect(byId("D4").run(perfect()).status).toBe("pass");
  });
  it("matches on link text too", () => {
    const html = '<body><a href="/x">Get in contact</a></body>';
    expect(byId("D4").run(makeCtx(html)).status).toBe("pass");
  });
  it("fails without any", () => {
    expect(byId("D4").run(broken()).status).toBe("fail");
  });
});

describe("D5 https", () => {
  it("passes on https", () => {
    expect(byId("D5").run(perfect()).status).toBe("pass");
  });
  it("fails on http", () => {
    expect(byId("D5").run(makeCtx("<body></body>", { finalUrl: "http://x.example/" })).status).toBe(
      "fail",
    );
  });
});
