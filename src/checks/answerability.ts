import { extractJsonLd, findByType } from "../jsonld.js";
import type { Check, CheckResult } from "../types.js";

const DATE_RE =
  /\b(\d{4}-\d{2}-\d{2}|(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2},?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/i;

export const answerabilityChecks: Check[] = [
  {
    id: "D1",
    category: "answerability",
    title: "FAQ content",
    run(ctx): CheckResult {
      const data = extractJsonLd(ctx.$);
      if (findByType(data, "FAQPage").length > 0) {
        return { status: "pass", message: "FAQPage schema present" };
      }
      let questionHeadings = 0;
      ctx.$("h1, h2, h3, h4, h5, h6").each((_, el) => {
        if (ctx.$(el).text().trim().endsWith("?")) questionHeadings++;
      });
      if (questionHeadings >= 2) {
        return { status: "pass", message: `${questionHeadings} question-style headings found` };
      }
      if (questionHeadings === 1) {
        return {
          status: "warn",
          message: "Only one question-style heading found",
          fix: "Add an FAQ section answering the questions buyers actually ask",
        };
      }
      return {
        status: "fail",
        message: "No FAQ schema or question-style headings",
        fix: "Add an FAQ section (and FAQPage schema) answering common buyer questions",
      };
    },
  },
  {
    id: "D2",
    category: "answerability",
    title: "Visible dates",
    run(ctx): CheckResult {
      const data = extractJsonLd(ctx.$);
      const dated = data.nodes.some(
        (n) => typeof n["datePublished"] === "string" || typeof n["dateModified"] === "string",
      );
      if (dated) return { status: "pass", message: "datePublished/dateModified in schema" };
      if (ctx.$("time").length > 0) {
        return { status: "pass", message: "time element present" };
      }
      // Strip tags with spaces so adjacent blocks do not fuse into one token.
      const topText = ctx.html
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .slice(0, 2000);
      if (DATE_RE.test(topText)) {
        return { status: "pass", message: "Date pattern found near the top of the content" };
      }
      return {
        status: "fail",
        message: "No publish or modified date is visible",
        fix: "Expose datePublished/dateModified in schema or a visible date on the page",
      };
    },
  },
  {
    id: "D3",
    category: "answerability",
    title: "Attribution",
    run(ctx): CheckResult {
      const data = extractJsonLd(ctx.$);
      if (data.nodes.some((n) => n["author"] !== undefined)) {
        return { status: "pass", message: "Author present in schema" };
      }
      if (findByType(data, "Organization", "WebSite").length > 0) {
        return { status: "pass", message: "Organization identity present" };
      }
      const byline =
        ctx.$('[rel="author"], .author, .byline').length > 0 ||
        /\bby\s+[A-Z][a-z]+(\s+[A-Z][a-z]+)?\b/.test(ctx.$("body").text().slice(0, 3000));
      if (byline) return { status: "pass", message: "Byline found on the page" };
      return {
        status: "fail",
        message: "No author, byline, or organization identity found",
        fix: "Add an author byline or an Organization schema so engines can attribute content",
      };
    },
  },
  {
    id: "D4",
    category: "answerability",
    title: "Contact/About discoverable",
    run(ctx): CheckResult {
      const re = /about|contact|support/i;
      let found = false;
      ctx.$("a").each((_, el) => {
        if (found) return;
        const href = ctx.$(el).attr("href") ?? "";
        const text = ctx.$(el).text();
        if (re.test(href) || re.test(text)) found = true;
      });
      if (found) return { status: "pass", message: "About/contact/support link found" };
      return {
        status: "fail",
        message: "No about, contact, or support link found",
        fix: "Link to an About or Contact page so engines can verify who is behind the site",
      };
    },
  },
  {
    id: "D5",
    category: "answerability",
    title: "HTTPS",
    run(ctx): CheckResult {
      if (ctx.finalUrl.startsWith("https://")) {
        return { status: "pass", message: "Served over https" };
      }
      return {
        status: "fail",
        message: "Final URL is not https",
        fix: "Serve the site over https and redirect http traffic",
      };
    },
  },
];
