import { describe, expect, it } from "vitest";
import { extractabilityChecks } from "../../src/checks/extractability.js";
import { ctxFromFixture, makeCtx } from "../helpers/ctx.js";

const byId = (id: string) => extractabilityChecks.find((c) => c.id === id)!;
const perfect = () => ctxFromFixture("perfect.html");
const broken = () => ctxFromFixture("broken.html");
const spa = () => ctxFromFixture("spa.html");

describe("C1 title", () => {
  it("passes on a well-sized title", () => {
    expect(byId("C1").run(perfect()).status).toBe("pass");
  });
  it("fails when missing", () => {
    expect(byId("C1").run(broken()).status).toBe("fail");
  });
  it("warns when too short", () => {
    expect(byId("C1").run(makeCtx("<html><head><title>Hi</title></head></html>")).status).toBe(
      "warn",
    );
  });
});

describe("C2 meta description", () => {
  it("passes on the perfect fixture", () => {
    expect(byId("C2").run(perfect()).status).toBe("pass");
  });
  it("fails when missing", () => {
    expect(byId("C2").run(broken()).status).toBe("fail");
  });
  it("warns when too short", () => {
    const html = '<html><head><meta name="description" content="short"></head></html>';
    expect(byId("C2").run(makeCtx(html)).status).toBe("warn");
  });
});

describe("C3 single H1", () => {
  it("passes with exactly one", () => {
    expect(byId("C3").run(perfect()).status).toBe("pass");
  });
  it("fails with zero", () => {
    expect(byId("C3").run(broken()).status).toBe("fail");
  });
  it("warns with several", () => {
    expect(byId("C3").run(makeCtx("<body><h1>a</h1><h1>b</h1></body>")).status).toBe("warn");
  });
});

describe("C4 heading hierarchy", () => {
  it("passes without jumps", () => {
    expect(byId("C4").run(perfect()).status).toBe("pass");
  });
  it("warns on a jump (h2 to h5 in broken fixture)", () => {
    expect(byId("C4").run(broken()).status).toBe("warn");
  });
});

describe("C5 canonical", () => {
  it("passes on an absolute canonical", () => {
    expect(byId("C5").run(perfect()).status).toBe("pass");
  });
  it("fails when missing", () => {
    expect(byId("C5").run(broken()).status).toBe("fail");
  });
  it("warns on a relative canonical", () => {
    const html = '<html><head><link rel="canonical" href="/page"></head></html>';
    expect(byId("C5").run(makeCtx(html)).status).toBe("warn");
  });
});

describe("C6 text ratio", () => {
  it("passes on the perfect fixture", () => {
    expect(byId("C6").run(perfect()).status).toBe("pass");
  });
  it("fails on the SPA fixture with a client-side rendering hint", () => {
    const r = byId("C6").run(spa());
    expect(r.status).toBe("fail");
    expect(r.message).toContain("client-side rendered");
  });
});

describe("C7 landmarks", () => {
  it("passes with a main element", () => {
    expect(byId("C7").run(perfect()).status).toBe("pass");
  });
  it("fails without main or article", () => {
    expect(byId("C7").run(broken()).status).toBe("fail");
  });
});

describe("C8 image alt coverage", () => {
  it("passes at full coverage", () => {
    expect(byId("C8").run(perfect()).status).toBe("pass");
  });
  it("fails at zero coverage", () => {
    expect(byId("C8").run(broken()).status).toBe("fail");
  });
  it("passes with no images", () => {
    expect(byId("C8").run(makeCtx("<body><p>text</p></body>")).status).toBe("pass");
  });
  it("warns between 50% and 80%", () => {
    const html = '<body><img src="a" alt="a"><img src="b" alt="b"><img src="c"></body>';
    expect(byId("C8").run(makeCtx(html)).status).toBe("warn");
  });
});

describe("C9 html lang", () => {
  it("passes when set", () => {
    expect(byId("C9").run(perfect()).status).toBe("pass");
  });
  it("fails when absent", () => {
    expect(byId("C9").run(broken()).status).toBe("fail");
  });
});
