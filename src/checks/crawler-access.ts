import { inspectLlmsTxt } from "../llmstxt.js";
import { hasBlanketDisallow, isAllowed, parseRobots } from "../robots.js";
import type { Check, CheckResult, PageContext } from "../types.js";

function botCheck(
  id: string,
  title: string,
  agents: string[],
  botLabel: string,
  why: string,
  blockedStatus: "fail" | "warn" = "fail",
): Check {
  return {
    id,
    category: "crawler-access",
    title,
    run(ctx: PageContext): CheckResult {
      if (ctx.robotsTxt === null) {
        return { status: "pass", message: `No robots.txt, so ${botLabel} is not blocked` };
      }
      const robots = parseRobots(ctx.robotsTxt);
      const blocked = agents.some((a) => !isAllowed(robots, a, "/"));
      if (blocked) {
        return {
          status: blockedStatus,
          message: `${botLabel} is blocked in robots.txt`,
          fix: `Allow ${botLabel} in robots.txt (User-agent: ${agents[0]} / Allow: /) so ${why}`,
        };
      }
      return { status: "pass", message: `${botLabel} is allowed in robots.txt` };
    },
  };
}

export const crawlerAccessChecks: Check[] = [
  {
    id: "A1",
    category: "crawler-access",
    title: "robots.txt exists",
    run(ctx) {
      if (ctx.robotsTxt === null) {
        return {
          status: "fail",
          message: "No robots.txt found",
          fix: "Serve a robots.txt at /robots.txt so crawlers know your policy",
        };
      }
      return { status: "pass", message: "robots.txt found and parseable" };
    },
  },
  botCheck("A2", "GPTBot allowed", ["GPTBot"], "GPTBot", "ChatGPT can read your pages"),
  botCheck(
    "A3",
    "ClaudeBot allowed",
    ["ClaudeBot", "anthropic-ai"],
    "ClaudeBot",
    "Claude can read your pages",
  ),
  botCheck(
    "A4",
    "PerplexityBot allowed",
    ["PerplexityBot"],
    "PerplexityBot",
    "Perplexity can read your pages",
  ),
  botCheck(
    "A5",
    "Google-Extended allowed",
    ["Google-Extended"],
    "Google-Extended",
    "Gemini can use your pages",
  ),
  botCheck(
    "A6",
    "CCBot allowed",
    ["CCBot"],
    "CCBot",
    "Common Crawl (used to train many models) can read your pages",
    "warn",
  ),
  {
    id: "A7",
    category: "crawler-access",
    title: "No blanket disallow",
    run(ctx) {
      if (ctx.robotsTxt === null) {
        return { status: "pass", message: "No robots.txt, so nothing is blanket-blocked" };
      }
      if (hasBlanketDisallow(parseRobots(ctx.robotsTxt))) {
        return {
          status: "fail",
          message: "robots.txt disallows the entire site for all user agents",
          fix: "Remove 'Disallow: /' under 'User-agent: *' in robots.txt",
        };
      }
      return { status: "pass", message: "No blanket 'Disallow: /' for all agents" };
    },
  },
  {
    id: "A8",
    category: "crawler-access",
    title: "llms.txt present",
    run(ctx) {
      if (ctx.llmsTxt === null) {
        return {
          status: "fail",
          message: "No llms.txt found at /llms.txt",
          fix: "Add an llms.txt file describing your brand and key pages for AI engines",
        };
      }
      return { status: "pass", message: "llms.txt found" };
    },
  },
  {
    id: "A9",
    category: "crawler-access",
    title: "llms.txt valid",
    run(ctx) {
      if (ctx.llmsTxt === null) {
        return {
          status: "fail",
          message: "No llms.txt to validate",
          fix: "Add an llms.txt file: an H1 title, a blockquote summary, and Markdown links",
        };
      }
      const info = inspectLlmsTxt(ctx.llmsTxt);
      if (!info.hasH1 || !info.hasLink) {
        return {
          status: "fail",
          message: "llms.txt is missing an H1 title line or Markdown links",
          fix: "Start llms.txt with '# Your brand' and list key pages as Markdown links",
        };
      }
      if (!info.hasSummary) {
        return {
          status: "warn",
          message: "llms.txt has no blockquote summary",
          fix: "Add a '> one-line summary' blockquote under the H1 in llms.txt",
        };
      }
      return { status: "pass", message: "llms.txt has a title, summary, and links" };
    },
  },
  {
    id: "A10",
    category: "crawler-access",
    title: "Sitemap discoverable",
    run(ctx) {
      if (ctx.sitemapFound) {
        return { status: "pass", message: "sitemap.xml found" };
      }
      if (ctx.robotsTxt !== null && parseRobots(ctx.robotsTxt).sitemaps.length > 0) {
        return { status: "pass", message: "Sitemap declared in robots.txt" };
      }
      return {
        status: "fail",
        message: "No sitemap found at /sitemap.xml or declared in robots.txt",
        fix: "Publish a sitemap.xml and declare it in robots.txt with a 'Sitemap:' line",
      };
    },
  },
];
