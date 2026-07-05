#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { Command } from "commander";
import { audit } from "./index.js";
import { renderJson } from "./reporters/json.js";
import { renderMarkdown } from "./reporters/markdown.js";
import { renderTerminal } from "./reporters/terminal.js";
import { AuditError } from "./types.js";

declare const __PKG_VERSION__: string | undefined;
const VERSION = typeof __PKG_VERSION__ === "string" ? __PKG_VERSION__ : "dev";

const program = new Command();

program
  .name("answer-audit")
  .description("Grade how ready a website is to be found, parsed, and cited by AI answer engines.")
  .version(VERSION)
  .argument("<url>", "URL to audit (https assumed when protocol is missing)")
  .option("--json", "print machine-readable JSON to stdout")
  .option("--md <file>", "write a Markdown report to a file")
  .option("--min-score <n>", "exit with code 2 when the score is below n", parseFloat)
  .option("--timeout <ms>", "fetch timeout in milliseconds", parseFloat, 15000)
  .option("--quiet", "print only the score line")
  .option("--no-color", "disable colored output")
  .showHelpAfterError()
  .action(async (url: string, opts) => {
    try {
      const result = await audit(url, { timeoutMs: opts.timeout });

      if (opts.md) {
        writeFileSync(opts.md, renderMarkdown(result), "utf8");
      }

      if (opts.json) {
        process.stdout.write(renderJson(result) + "\n");
      } else {
        const color = opts.color !== false && process.env.NO_COLOR === undefined;
        process.stdout.write(
          renderTerminal(result, { color, quiet: Boolean(opts.quiet), version: VERSION }) + "\n",
        );
      }

      if (typeof opts.minScore === "number" && !Number.isNaN(opts.minScore)) {
        if (result.score < opts.minScore) process.exitCode = 2;
      }
    } catch (err) {
      const message = err instanceof AuditError ? err.message : `Unexpected error: ${String(err)}`;
      process.stderr.write(`answer-audit: ${message}\n`);
      process.exitCode = 1;
    }
  });

program.parseAsync().catch((err) => {
  process.stderr.write(`answer-audit: ${String(err)}\n`);
  process.exitCode = 1;
});
