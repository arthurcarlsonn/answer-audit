import { extractJsonLd, findByType } from "../jsonld.js";
import type { Check, CheckResult } from "../types.js";

const PAGE_TYPES = ["Product", "Article", "BlogPosting", "NewsArticle", "FAQPage"];

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v : null;
}

function get(node: Record<string, unknown>, key: string): unknown {
  return node[key];
}

export const structuredDataChecks: Check[] = [
  {
    id: "B1",
    category: "structured-data",
    title: "JSON-LD present",
    run(ctx): CheckResult {
      const data = extractJsonLd(ctx.$);
      if (data.blocks - data.parseErrors > 0) {
        return { status: "pass", message: `${data.blocks} JSON-LD block(s) found` };
      }
      return {
        status: "fail",
        message: "No parseable JSON-LD found",
        fix: "Add JSON-LD structured data in a script[type=application/ld+json] tag",
      };
    },
  },
  {
    id: "B2",
    category: "structured-data",
    title: "No JSON-LD syntax errors",
    run(ctx): CheckResult {
      const data = extractJsonLd(ctx.$);
      if (data.blocks === 0) {
        return {
          status: "warn",
          message: "No JSON-LD blocks to validate",
          fix: "Add JSON-LD structured data so answer engines can parse your page",
        };
      }
      if (data.parseErrors > 0) {
        return {
          status: "fail",
          message: `${data.parseErrors} JSON-LD block(s) failed to parse`,
          fix: "Fix the JSON syntax errors in your ld+json blocks (validator.schema.org)",
        };
      }
      return { status: "pass", message: "All JSON-LD blocks parse cleanly" };
    },
  },
  {
    id: "B3",
    category: "structured-data",
    title: "Site identity schema",
    run(ctx): CheckResult {
      const data = extractJsonLd(ctx.$);
      const identity = findByType(data, "Organization", "WebSite").find(
        (n) => str(get(n, "name")) && str(get(n, "url")),
      );
      if (!identity) {
        return {
          status: "fail",
          message: "No Organization or WebSite schema with name and url",
          fix: "Add an Organization (or WebSite) JSON-LD node with name, url, and logo",
        };
      }
      const hasLogo =
        str(get(identity, "logo")) !== null ||
        (typeof get(identity, "logo") === "object" && get(identity, "logo") !== null);
      if (!hasLogo) {
        return {
          status: "warn",
          message: "Identity schema found but has no logo",
          fix: "Add a logo property to your Organization/WebSite schema",
        };
      }
      return { status: "pass", message: "Site identity schema with name, url, and logo" };
    },
  },
  {
    id: "B4",
    category: "structured-data",
    title: "Page-type schema",
    run(ctx): CheckResult {
      const data = extractJsonLd(ctx.$);
      const found = findByType(data, ...PAGE_TYPES);
      if (found.length === 0) {
        return {
          status: "fail",
          message: "No Product, Article, or FAQPage schema found",
          fix: "Add the JSON-LD type matching this page (Product, Article, or FAQPage)",
        };
      }
      return { status: "pass", message: "Page-type schema found" };
    },
  },
  {
    id: "B5",
    category: "structured-data",
    title: "Schema completeness",
    run(ctx): CheckResult {
      const data = extractJsonLd(ctx.$);

      const products = findByType(data, "Product");
      const articles = findByType(data, "Article", "BlogPosting", "NewsArticle");
      const faqs = findByType(data, "FAQPage");
      if (products.length === 0 && articles.length === 0 && faqs.length === 0) {
        return {
          status: "fail",
          message: "No page-type schema to evaluate for completeness",
          fix: "Add a Product, Article, or FAQPage schema with its required fields",
        };
      }

      const missing: string[] = [];
      for (const p of products) {
        const offersRaw = get(p, "offers");
        const offers = (Array.isArray(offersRaw) ? offersRaw[0] : offersRaw) as
          | Record<string, unknown>
          | undefined;
        if (!offers || typeof offers !== "object") {
          missing.push("Product offers");
          continue;
        }
        if (get(offers, "price") === undefined && get(offers, "lowPrice") === undefined) {
          missing.push("Product offers.price");
        }
        if (get(offers, "availability") === undefined) {
          missing.push("Product offers.availability");
        }
      }
      for (const a of articles) {
        if (!str(get(a, "datePublished"))) missing.push("Article datePublished");
        if (get(a, "author") === undefined) missing.push("Article author");
      }
      for (const f of faqs) {
        const main = get(f, "mainEntity");
        const questions = Array.isArray(main) ? main : main ? [main] : [];
        if (questions.length < 2) missing.push("FAQPage needs >= 2 Question nodes");
      }

      if (missing.length > 0) {
        return {
          status: "warn",
          message: `Schema is missing: ${missing.join(", ")}`,
          fix: `Complete your schema: add ${missing.join(", ")}`,
        };
      }
      return { status: "pass", message: "Page-type schema has its key fields" };
    },
  },
];
