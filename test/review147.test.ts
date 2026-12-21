// The faults that the independent review of 1.47.0 (anthropic/claude-haiku-5.5 on the change from 1.46.0, the reports
// experiments/review147-haiku-diff*-diff.md) found, checked by Claude and fixed (experiments/w147-log.md, session 90).
import { describe, expect, it } from "vitest";
import { format, toBlocks, translateWarning, type FormatLocale } from "../src/entries/format.js";
import { rlm } from "../src/entries/regression.js";

const de: FormatLocale = { tag: "de", labels: {}, messages: {}, terms: {} };
const tableColumns = (x: object): unknown[] =>
  toBlocks(x as never).filter((b) => b.type === "table").map((b) => (b as { columns: unknown }).columns);

describe("1.47.0's review", () => {
  it("format keeps one column of an alias pair declared both ways (stdError and stdErr), the first", () => {
    expect(tableColumns({ estimate: [1, 2], stdError: [0.5, 0.6], stdErr: [0.5, 0.6] })).toEqual([[{ label: "estimate" }, { label: "stdError" }]]);
    expect(tableColumns({ estimate: [1, 2], stdErr: [0.5, 0.6], stdError: [0.5, 0.6] })).toEqual([[{ label: "estimate" }, { label: "stdErr" }]]);
    // a one-way alias is still the one left out, wherever it stands
    expect(tableColumns({ PVAL: [0.1, 0.2], pValue: [0.1, 0.2] })).toEqual([[{ label: "pValue" }]]);
  });

  it("a counted wrapper around an uncatalogued warning is left unchanged as a whole", () => {
    expect(translateWarning("2 warning(s): some unknown text", de)).toBe("2 warning(s): some unknown text");
    expect(translateWarning("2 warning(s): NaNs produced", de)).not.toBe("2 warning(s): NaNs produced");
  });

  it("a placeholder's value is not scanned for a later placeholder", () => {
    expect(translateWarning("column a{lines}: 1 value is not numeric (3): read as NA", de)).toContain("Spalte a{lines}:");
  });

  it("a column of numbers named as a list of messages stays a column; the user's lists stay lists", () => {
    expect(format({ x: [1, 2, 3], notes: [4, 5, 6] })).toContain("notes");
    expect(format({ x: [1, 2, 3], warnings: ["w1"] })).toContain("- w1");
  });

  it("metainf's layout without k (a result of 1.46.0) shows the heterogeneity", () => {
    const x = { action: "omit", studlab: ["a", "b"], TE: [0.1, 0.2], seTE: [0.1, 0.1], lower: [0, 0], upper: [0.3, 0.4], pval: [0.1, 0.2], tau2: [0.05, 0.06], I2: [0.5, 0.6] };
    const cells = (toBlocks(x as never).find((b) => b.type === "table") as { cells: string[][] }).cells;
    expect(cells[0]!.slice(4)).toEqual(["0.05", "0.2236", "50%"]);
  });

  it("rlm with a column above 2^1023 in magnitude: the scale stays finite", () => {
    const y = [1, 2, 3, 4, 5];
    const big = rlm("y ~ x", { y, x: [1.5e308, 1.6e308, 1.5e308, 1.7e308, 1.6e308] });
    const unit = rlm("y ~ x", { y, x: [1.5, 1.6, 1.5, 1.7, 1.6] });
    const b = big.coefficients as Record<string, number>, u = unit.coefficients as Record<string, number>;
    expect(b["(Intercept)"]).toBeCloseTo(u["(Intercept)"]!, 12);
    expect(b.x! * 1e308).toBeCloseTo(u.x!, 12);
  });
});
