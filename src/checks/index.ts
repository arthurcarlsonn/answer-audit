import type { CategoryDef, Check } from "../types.js";
import { answerabilityChecks } from "./answerability.js";
import { crawlerAccessChecks } from "./crawler-access.js";
import { extractabilityChecks } from "./extractability.js";
import { structuredDataChecks } from "./structured-data.js";

export const categories: CategoryDef[] = [
  { id: "crawler-access", label: "AI Crawler Access", weight: 30 },
  { id: "structured-data", label: "Structured Data", weight: 25 },
  { id: "extractability", label: "Content Extractability", weight: 25 },
  { id: "answerability", label: "Answerability & Trust", weight: 20 },
];

export const checks: Check[] = [
  ...crawlerAccessChecks,
  ...structuredDataChecks,
  ...extractabilityChecks,
  ...answerabilityChecks,
];
