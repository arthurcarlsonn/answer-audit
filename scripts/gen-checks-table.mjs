// Regenerates the checks table in README.md from the compiled check registry,
// so the docs can never drift from the code. Run: npm run build && npm run gen:checks
import { readFileSync, writeFileSync } from "node:fs";
import { checks, categories } from "../dist/index.js";

const BEGIN = "<!-- checks-table:begin -->";
const END = "<!-- checks-table:end -->";

const label = (id) => categories.find((c) => c.id === id).label;

const rows = checks.map((c) => `| ${c.id} | ${label(c.category)} | ${c.title} |`).join("\n");
const table = `${BEGIN}\n| ID | Category | Check |\n|---|---|---|\n${rows}\n${END}`;

const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const pattern = new RegExp(`${BEGIN}[\\s\\S]*?${END}`);
if (!pattern.test(readme)) {
  console.error("README.md is missing the checks-table markers.");
  process.exit(1);
}
writeFileSync(new URL("../README.md", import.meta.url), readme.replace(pattern, table));
console.log(`README.md checks table regenerated (${checks.length} checks).`);
