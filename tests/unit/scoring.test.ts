import { describe, expect, it } from "vitest";
import { grade, scoreCategories, topFixes, totalScore } from "../../src/scoring.js";
import { checks } from "../../src/checks/index.js";
import type { ReportedCheck } from "../../src/types.js";

function allWithStatus(status: ReportedCheck["status"]): ReportedCheck[] {
  return checks.map((c) => ({
    id: c.id,
    category: c.category,
    title: c.title,
    status,
    message: "m",
    fix: `fix ${c.id}`,
  }));
}

describe("scoring", () => {
  it("scores 100 when everything passes", () => {
    const cats = scoreCategories(allWithStatus("pass"));
    expect(totalScore(cats)).toBe(100);
    expect(cats.map((c) => c.max)).toEqual([30, 25, 25, 20]);
  });

  it("scores 0 when everything fails", () => {
    expect(totalScore(scoreCategories(allWithStatus("fail")))).toBe(0);
  });

  it("scores 50 when everything warns", () => {
    expect(totalScore(scoreCategories(allWithStatus("warn")))).toBe(50);
  });
});

describe("grade", () => {
  it("maps the PRD bands", () => {
    expect(grade(95)).toBe("A");
    expect(grade(90)).toBe("A");
    expect(grade(85)).toBe("B");
    expect(grade(72)).toBe("C");
    expect(grade(60)).toBe("D");
    expect(grade(59)).toBe("F");
  });
});

describe("topFixes", () => {
  it("orders fails in heavier categories before lighter ones, then warns", () => {
    const reported: ReportedCheck[] = [
      { id: "D5", category: "answerability", title: "", status: "fail", message: "", fix: "d-fail" },
      { id: "A2", category: "crawler-access", title: "", status: "fail", message: "", fix: "a-fail" },
      { id: "B3", category: "structured-data", title: "", status: "warn", message: "", fix: "b-warn" },
      { id: "C1", category: "extractability", title: "", status: "pass", message: "" },
    ];
    expect(topFixes(reported)).toEqual(["a-fail", "d-fail", "b-warn"]);
  });

  it("caps at five fixes", () => {
    expect(topFixes(allWithStatus("fail"))).toHaveLength(5);
  });
});
