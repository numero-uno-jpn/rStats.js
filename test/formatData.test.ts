// format() shows the user's data with its own column names (1.44.2): the results of the readers of /io and of the data
// frame functions carry a mark (non-enumerable, under Symbol.for("rstats.js:data")), and their columns are neither
// translated ("df" was 自由度 in Japanese) nor split into words ("Sepal.Length" was "sepal length") nor printed as
// p-values (a column "p"). The mark does not change equality, JSON or the keys.
import { describe, expect, it } from "vitest";
import { format, localeJa } from "../src/entries/format.js";
import { localeDe } from "../src/entries/locales.js";
import { aggregate, cbind, fromRows, merge, pivotLonger, rbind, split, subset, toRows } from "../src/index.js";
import { readCsv } from "../src/entries/io.js";

const ja = { locale: localeJa() };
const rows = [{ df: 1, mean: 2.5, p: 0.00001, "Sepal.Length": 3 }, { df: 2, mean: 3.5, p: 0.5, "Sepal.Length": 4 }];

describe("the data's column names in format()", () => {
  it("fromRows: the names as they are, in every language", () => {
    const d = fromRows(rows);
    for (const o of [{}, ja, { locale: localeDe() }]) {
      const s = format(d, o);
      expect(s.split("\n")[0]).toMatch(/^\s*df\s+mean\s+p\s+Sepal\.Length$/);
      // (a column "p" is a number, not a p-value: no "< 0.001")
      expect(s).not.toMatch(/</);
    }
  });
  it("the mark is invisible to equality, JSON and the keys", () => {
    const d = fromRows(rows);
    expect(d).toEqual({ df: [1, 2], mean: [2.5, 3.5], p: [0.00001, 0.5], "Sepal.Length": [3, 4] });
    expect(Object.keys(d)).toEqual(["df", "mean", "p", "Sepal.Length"]);
    expect(JSON.stringify(d)).toBe('{"df":[1,2],"mean":[2.5,3.5],"p":[0.00001,0.5],"Sepal.Length":[3,4]}');
  });
  it("readCsv, merge, subset, rbind, cbind, aggregate, split, pivotLonger, toRows", () => {
    const head = (x: unknown) => format(x, ja);
    expect(head(readCsv("df,mean,Sepal.Length\n1,2,3\n4,5,6\n"))).toMatch(/df\s+mean\s+Sepal\.Length/);
    const a = fromRows([{ id: 1, df: 3 }, { id: 2, df: 4 }]);
    const b = fromRows([{ id: 1, mean: 5 }, { id: 2, mean: 6 }]);
    expect(head(merge(a, b))).toMatch(/id\s+df\s+mean/);
    expect(head(subset(a, [true, false]))).toMatch(/id\s+df/);
    expect(head(rbind(a, a))).toMatch(/id\s+df/);
    expect(head(aggregate("df ~ id", a, (v: number[]) => v.length))).toMatch(/id\s+df/);
    expect(head([...split(a, a.id as number[]).values()][0])).toMatch(/id\s+df/);
    expect(head(pivotLonger(a, { cols: ["df"] }))).toMatch(/id\s+name\s+value/);
    expect(head(toRows(a))).toMatch(/id\s+df/);
    for (const x of [merge(a, b), subset(a, [true, false]), rbind(a, a), cbind(a, fromRows([{ mean: 5 }, { mean: 6 }])), toRows(a)]) expect(head(x)).not.toMatch(/自由度|平均/);
  });
  it("a result's own properties are still translated", () => {
    expect(format({ estimate: 1.5, df: 3 }, ja)).toMatch(/自由度/);
  });
});
