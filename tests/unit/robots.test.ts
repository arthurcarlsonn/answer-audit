import { describe, expect, it } from "vitest";
import { hasBlanketDisallow, isAllowed, parseRobots } from "../../src/robots.js";
import { fixture } from "../helpers/ctx.js";

describe("parseRobots", () => {
  it("parses user-agent groups and sitemaps", () => {
    const robots = parseRobots(fixture("robots-allow.txt"));
    expect(robots.groups.length).toBeGreaterThan(1);
    expect(robots.sitemaps).toEqual(["https://glowlab.example/sitemap.xml"]);
  });

  it("groups stacked user-agent lines together", () => {
    const robots = parseRobots("User-agent: GPTBot\nUser-agent: CCBot\nDisallow: /\n");
    expect(robots.groups).toHaveLength(1);
    expect(robots.groups[0]!.userAgents).toEqual(["gptbot", "ccbot"]);
  });

  it("ignores comments and blank lines", () => {
    const robots = parseRobots("# hello\n\nUser-agent: * # inline\nDisallow: /admin\n");
    expect(robots.groups[0]!.rules).toEqual([{ type: "disallow", path: "/admin" }]);
  });
});

describe("isAllowed", () => {
  it("blocks agents disallowed from /", () => {
    const robots = parseRobots(fixture("robots-block-ai.txt"));
    expect(isAllowed(robots, "GPTBot", "/")).toBe(false);
    expect(isAllowed(robots, "ClaudeBot", "/")).toBe(false);
  });

  it("allows agents with no matching group", () => {
    const robots = parseRobots("User-agent: BadBot\nDisallow: /\n");
    expect(isAllowed(robots, "GPTBot", "/")).toBe(true);
  });

  it("falls back to the wildcard group", () => {
    const robots = parseRobots(fixture("robots-blanket.txt"));
    expect(isAllowed(robots, "GPTBot", "/")).toBe(false);
  });

  it("treats an empty Disallow as allow-all", () => {
    const robots = parseRobots("User-agent: *\nDisallow:\n");
    expect(isAllowed(robots, "GPTBot", "/")).toBe(true);
  });

  it("prefers the longer match, allow wins ties", () => {
    const robots = parseRobots("User-agent: *\nDisallow: /\nAllow: /\n");
    expect(isAllowed(robots, "anything", "/")).toBe(true);
  });
});

describe("hasBlanketDisallow", () => {
  it("detects Disallow: / under *", () => {
    expect(hasBlanketDisallow(parseRobots(fixture("robots-blanket.txt")))).toBe(true);
  });

  it("does not flag targeted blocks", () => {
    expect(hasBlanketDisallow(parseRobots(fixture("robots-block-ai.txt")))).toBe(false);
  });
});
