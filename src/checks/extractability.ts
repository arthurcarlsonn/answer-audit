import type { Check, CheckResult } from "../types.js";

export const extractabilityChecks: Check[] = [
  {
    id: "C1",
    category: "extractability",
    title: "Title tag",
    run(ctx): CheckResult {
      const title = ctx.$("head title").first().text().trim();
      if (!title) {
        return {
          status: "fail",
          message: "No <title> tag",
          fix: "Add a descriptive <title> of 10-70 characters",
        };
      }
      if (title.length < 10 || title.length > 70) {
        return {
          status: "warn",
          message: `Title is ${title.length} characters (target 10-70)`,
          fix: "Rewrite the <title> to 10-70 characters",
        };
      }
      return { status: "pass", message: "Title tag present and well-sized" };
    },
  },
  {
    id: "C2",
    category: "extractability",
    title: "Meta description",
    run(ctx): CheckResult {
      const desc = (ctx.$('meta[name="description"]').attr("content") ?? "").trim();
      if (!desc) {
        return {
          status: "fail",
          message: "No meta description",
          fix: "Add a meta description of 50-160 characters summarizing the page",
        };
      }
      if (desc.length < 50 || desc.length > 160) {
        return {
          status: "warn",
          message: `Meta description is ${desc.length} characters (target 50-160)`,
          fix: "Rewrite the meta description to 50-160 characters",
        };
      }
      return { status: "pass", message: "Meta description present and well-sized" };
    },
  },
  {
    id: "C3",
    category: "extractability",
    title: "Single H1",
    run(ctx): CheckResult {
      const count = ctx.$("h1").length;
      if (count === 1) return { status: "pass", message: "Exactly one h1" };
      if (count === 0) {
        return {
          status: "fail",
          message: "No h1 element",
          fix: "Add a single h1 stating what this page is about",
        };
      }
      return {
        status: "warn",
        message: `${count} h1 elements found`,
        fix: "Keep exactly one h1; demote the others to h2",
      };
    },
  },
  {
    id: "C4",
    category: "extractability",
    title: "Heading hierarchy",
    run(ctx): CheckResult {
      const levels: number[] = [];
      ctx.$("h1, h2, h3, h4, h5, h6").each((_, el) => {
        levels.push(Number((el as { tagName: string }).tagName.slice(1)));
      });
      if (levels.length === 0) {
        return {
          status: "warn",
          message: "No headings found",
          fix: "Structure the page content with h1-h3 headings",
        };
      }
      for (let i = 1; i < levels.length; i++) {
        const prev = levels[i - 1]!;
        const cur = levels[i]!;
        if (cur - prev > 1) {
          return {
            status: "warn",
            message: `Heading jump from h${prev} to h${cur}`,
            fix: "Avoid skipping heading levels; step down one level at a time",
          };
        }
      }
      return { status: "pass", message: "Heading hierarchy has no jumps" };
    },
  },
  {
    id: "C5",
    category: "extractability",
    title: "Canonical",
    run(ctx): CheckResult {
      const href = (ctx.$('link[rel="canonical"]').attr("href") ?? "").trim();
      if (!href) {
        return {
          status: "fail",
          message: "No canonical link",
          fix: 'Add <link rel="canonical" href="https://..."> with the absolute URL',
        };
      }
      if (!/^https?:\/\//i.test(href)) {
        return {
          status: "warn",
          message: "Canonical link is not an absolute URL",
          fix: "Use an absolute https URL in the canonical link",
        };
      }
      return { status: "pass", message: "Canonical link present and absolute" };
    },
  },
  {
    id: "C6",
    category: "extractability",
    title: "Text ratio",
    run(ctx): CheckResult {
      const clone = ctx.$.root().clone();
      clone.find("script, style, noscript, svg, template").remove();
      const text = clone.text().replace(/\s+/g, " ").trim();
      const htmlBytes = Buffer.byteLength(ctx.html, "utf8");
      const ratio = htmlBytes === 0 ? 0 : Buffer.byteLength(text, "utf8") / htmlBytes;
      const pct = (ratio * 100).toFixed(1);
      if (ratio >= 0.1) {
        return { status: "pass", message: `Text ratio is ${pct}%` };
      }
      if (ratio < 0.04) {
        return {
          status: "fail",
          message: `Text ratio is ${pct}% — likely client-side rendered`,
          fix: "Server-render or pre-render the page so AI crawlers see real content",
        };
      }
      return {
        status: "warn",
        message: `Text ratio is ${pct}% (target >= 10%)`,
        fix: "Reduce markup overhead or inline scripts so content dominates the HTML",
      };
    },
  },
  {
    id: "C7",
    category: "extractability",
    title: "Semantic landmarks",
    run(ctx): CheckResult {
      if (ctx.$("main, article").length > 0) {
        return { status: "pass", message: "main or article landmark present" };
      }
      return {
        status: "fail",
        message: "No main or article element",
        fix: "Wrap the primary content in a <main> or <article> element",
      };
    },
  },
  {
    id: "C8",
    category: "extractability",
    title: "Image alt coverage",
    run(ctx): CheckResult {
      const imgs = ctx.$("img");
      if (imgs.length === 0) {
        return { status: "pass", message: "No images to describe" };
      }
      let withAlt = 0;
      imgs.each((_, el) => {
        if ((ctx.$(el).attr("alt") ?? "").trim()) withAlt++;
      });
      const coverage = withAlt / imgs.length;
      const pct = Math.round(coverage * 100);
      if (coverage >= 0.8) {
        return { status: "pass", message: `${pct}% of images have alt text` };
      }
      const result: CheckResult = {
        status: coverage >= 0.5 ? "warn" : "fail",
        message: `Only ${pct}% of images have alt text (target >= 80%)`,
        fix: "Add descriptive alt attributes to your images",
      };
      return result;
    },
  },
  {
    id: "C9",
    category: "extractability",
    title: "html lang attribute",
    run(ctx): CheckResult {
      const lang = (ctx.$("html").attr("lang") ?? "").trim();
      if (lang) return { status: "pass", message: `html lang="${lang}"` };
      return {
        status: "fail",
        message: "html element has no lang attribute",
        fix: 'Add lang to the html element, e.g. <html lang="en">',
      };
    },
  },
];
