import { describe, expect, it } from "vitest";
import { clogit, concordance, coxph, coxphResiduals, crr, cuminc, survdiff, survfit, survreg, survSplit, tmerge, type DataFrame } from "../src/index.js";
import { tobit } from "../src/models/tobit.js";
import { coxme } from "../src/models/coxme.js";

// Every column a survival function takes, by name in a formula, in an option or as an array: a blank cell of a data file
// ("" among numbers) is missing, as null, NaN and undefined are, and its row is left out as if it were not in the data.
const n = 48;
let seed = 11;
const next = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
const col = (f: (i: number) => number): number[] => Array.from({ length: n }, (_, i) => f(i));
const base: Record<string, number[]> = {
  x: col(() => Math.round(200 * next()) / 100),
  z: col((i) => i % 2),
  g: col((i) => i % 3),
  id: col((i) => 1 + Math.floor(i / 2)),
  w: col((i) => 1 + (i % 4) / 2),
};
base.time = col((i) => Math.round(1000 * (0.1 - Math.log(next()) * Math.exp(-0.5 * base.x![i]! + 0.3 * base.z![i]!))) / 1000);
base.start = col((i) => Math.round(400 * base.time![i]! * next()) / 1000);
base.status = col(() => (next() < 0.7 ? 1 : 0));
base.cause = col((i) => (base.status![i] === 0 ? 0 : next() < 0.6 ? 1 : 2));
base.y = col((i) => Math.round(100 * (base.x![i]! + base.z![i]! + 2 * next() - 1.4)) / 100);

type Data = Record<string, number[]>;
const X = (d: Data): number[][] => d.x!.map((v, i) => [v, d.z![i]!]);
const F = (d: Data): DataFrame => d as DataFrame;

const calls: [string, readonly string[], (d: Data) => unknown][] = [
  ["coxph formula", ["time", "status", "x", "z", "w", "g"], (d) => coxph("Surv(time, status) ~ x + z + strata(g)", F(d), { weights: "w" })],
  ["coxph formula, weights array", ["w"], (d) => coxph("Surv(time, status) ~ x", F(d), { weights: d.w! })],
  ["coxph formula, cluster()", ["id"], (d) => coxph("Surv(time, status) ~ x + z + cluster(id)", F(d))],
  ["coxph formula, id column", ["id", "x"], (d) => coxph("Surv(time, status) ~ x + z", F(d), { id: "id", robust: true })],
  ["coxph formula, id array", ["id", "x"], (d) => coxph("Surv(time, status) ~ x + z", F(d), { id: d.id!, robust: true })],
  ["coxph start-stop", ["start", "time", "status", "id"], (d) => coxph("Surv(start, time, status) ~ x + z", F(d), { id: "id", robust: true })],
  ["coxph frailty", ["g", "x"], (d) => coxph("Surv(time, status) ~ x + frailty(g)", F(d))],
  ["coxph tt", ["x", "time"], (d) => coxph("Surv(time, status) ~ z + tt(x)", F(d), { tt: (v, t) => Array.from(v as number[], (a, i) => a * Math.log((t as number[])[i]! + 1)) })],
  ["coxph matrix", ["time", "status", "w", "id", "g"], (d) => coxph(d.time!, d.status!, X(d), { weights: d.w!, id: d.id!, strata: d.g!, robust: true })],
  ["coxph matrix, cluster and start", ["start", "id"], (d) => coxph(d.time!, d.status!, X(d), { start: d.start!, cluster: d.id! })],
  ["coxphResiduals collapse", ["id"], (d) => coxphResiduals(coxph("Surv(time, status) ~ x + z", F(d), { id: "id" }), { type: "dfbeta", collapse: true })],
  ["survreg formula", ["time", "status", "x", "w", "g", "id"], (d) => survreg("Surv(time, status) ~ x + strata(g) + cluster(id)", F(d), { weights: "w" })],
  ["survreg matrix", ["time", "status", "w", "g", "id"], (d) => survreg(d.time!, d.status!, X(d), { weights: d.w!, strata: d.g!, cluster: d.id! })],
  ["survfit formula", ["time", "status", "w", "g"], (d) => survfit("Surv(time, status) ~ g", F(d), { weights: "w" })],
  ["survfit formula, weights array", ["w"], (d) => survfit("Surv(time, status) ~ g", F(d), { weights: d.w! })],
  ["survfit formula, id column", ["id", "start", "w"], (d) => survfit("Surv(start, time, status) ~ 1", F(d), { id: "id", weights: "w", robust: true })],
  ["survfit formula, id array", ["id"], (d) => survfit("Surv(start, time, status) ~ 1", F(d), { id: d.id! })],
  ["survfit arrays", ["time", "status", "w", "g", "id"], (d) => survfit(d.time!, d.status!, { start: d.start!, weights: d.w!, group: d.g!, id: d.id! })],
  ["survdiff", ["time", "status", "g"], (d) => survdiff(d.time!, d.status!, d.g!)],
  ["concordance", ["time", "status", "x", "w", "g"], (d) => concordance(d.time!, d.status!, d.x!, { weights: d.w!, strata: d.g! })],
  ["tobit", ["y", "x", "w"], (d) => tobit("y ~ x + z", F(d), { weights: "w" })],
  ["coxme", ["time", "status", "x", "g", "w"], (d) => coxme("Surv(time, status) ~ x + (1 | g)", F(d), { weights: "w" })],
  ["clogit", ["status", "g"], (d) => clogit(d.status!, X(d), d.g!)],
  ["crr", ["time", "cause", "x", "g"], (d) => crr(d.time!, d.cause!, X(d), { cengroup: d.g! })],
  ["cuminc", ["time", "cause", "g", "z"], (d) => cuminc(d.time!, d.cause!, { group: d.g!, strata: d.z! })],
];
/** The numbers of a result, without what refers to the rows of the input (cuminc warns that a case was left out) */
const skip = /^(rows|dataUsage|naAction|naActionInfo|formulaInfo|survInfo|residualInputs|coxFrame|formulaParts|nMissing|nInput|dropped|coxZphData|warnings)$/;
const numbers = (v: unknown, out: unknown[] = []): unknown[] => {
  if (Array.isArray(v)) v.forEach((u) => numbers(u, out));
  else if (typeof v === "object" && v !== null) for (const [k, u] of Object.entries(v)) if (!skip.test(k)) numbers(u, out);
  if (typeof v === "number" || typeof v === "string") out.push(v);
  return out;
};
const row = 7;
const without: Data = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v.filter((_, i) => i !== row)]));
const blanks: [string, unknown][] = [['""', ""], ["null", null], ["NaN", NaN], ["undefined", undefined]];
const withBlank = (d: Data, column: string, value: unknown, at = row): Data => ({ ...d, [column]: d[column]!.map((v, i) => (i === at ? (value as number) : v)) });

describe.each(calls)("a blank cell in %s", (_name, columns, call) => {
  const want = numbers(call(without));
  it.each(columns.flatMap((c) => blanks.map(([label, v]) => [c, label, v] as const)))("column %s: %s is the row left out", (c, _label, v) => {
    expect(numbers(call(withBlank(base, c, v)))).toEqual(want);
  });
});

describe("survSplit: blank cells", () => {
  const split = (d: Data): DataFrame => survSplit("Surv(start, time, status) ~ x", F(d), { cut: [0.5, 1], episode: "e" });
  it.each(["start", "time", "status"])("column %s: a blank is null", (c) => {
    const want = split(withBlank(base, c, null));
    for (const [, v] of blanks) {
      const got = split(withBlank(base, c, v));
      expect(got.status).toEqual(want.status);
      expect(got.e).toEqual(want.e);
      // (a missing time is copied as it was given)
      const cells = (d: DataFrame): unknown[] => Array.from(d.time as ArrayLike<unknown>, (t) => (typeof t === "number" && !Number.isNaN(t) ? t : null));
      expect(cells(got)).toEqual(cells(want));
    }
  });
});

describe("tmerge: blank cells", () => {
  const people = { id: [1, 2, 3], entry: [0, 1, 0], end: [10, 12, 9], died: [1, 0, 1] } as unknown as Data;
  const lab = { id: [1, 1, 2, 2, 3], day: [3, 6, 4, 8, 5], v: [2, 5, 3, 7, 4] } as unknown as Data;
  const first = (d: Data): DataFrame => tmerge(F(d), F(d), { id: "id", tstart: "entry", tstop: "end", ops: { death: { type: "event", time: "end", value: "died" } } });
  const labRow = 3;
  const labWithout: Data = Object.fromEntries(Object.entries(lab).map(([k, v]) => [k, v.filter((_, i) => i !== labRow)]));
  it.each(["tdc", "cumtdc", "event", "cumevent"] as const)("%s: a blank time, id or value", (type) => {
    const run = (d: Data, naRm = true): DataFrame => tmerge(first(people), F(d), { id: "id", naRm, ops: { v: { type, time: "day", value: "v" } } });
    for (const c of ["id", "day", "v"]) {
      const want = run(withBlank(lab, c, null, labRow)),
        kept = run(withBlank(lab, c, null, labRow), false);
      if (c !== "v" || type === "tdc" || type === "cumtdc") expect(want).toEqual(run(labWithout));
      for (const [, v] of blanks) {
        expect(run(withBlank(lab, c, v, labRow))).toEqual(want);
        expect(run(withBlank(lab, c, v, labRow), false)).toEqual(kept);
      }
    }
  });
  it("the value of an event in the first call, and a missing start", () => {
    for (const [, v] of blanks) {
      expect(first(withBlank(people, "died", v, 1)).death).toEqual([1, NaN, 1]);
      expect(() => first(withBlank(people, "entry", v, 1))).toThrow(/not positive/);
    }
  });
  it("text values keep the empty string (no event)", () => {
    const d = { id: [1, 2, 3], day: [10, 12, 9], what: ["relapse", "", "death"] } as unknown as DataFrame;
    expect(tmerge(first(people), d, { id: "id", ops: { what: { type: "event", time: "day", value: "what" } } }).what).toEqual(["relapse", "", "death"]);
  });
});

describe("the rows of collapse: true are in the order of the numeric ids", () => {
  const ids = col((i) => [2, 10, 1, 11, 100, 3][i % 6]!);
  const d: Data = { ...base, id: ids };
  const want = coxphResiduals(coxph("Surv(time, status) ~ x + z", F(d)), { type: "dfbeta", collapse: ids });
  it.each([
    ["id column", () => coxph("Surv(time, status) ~ x + z", F(d), { id: "id" })],
    ["id array", () => coxph("Surv(time, status) ~ x + z", F(d), { id: ids })],
    ["cluster()", () => coxph("Surv(time, status) ~ x + z + cluster(id)", F(d))],
    ["matrix, id", () => coxph(d.time!, d.status!, X(d), { id: ids })],
    ["matrix, cluster", () => coxph(d.time!, d.status!, X(d), { cluster: ids })],
  ] as const)("%s", (_n, fit) => {
    const got = coxphResiduals(fit(), { type: "dfbeta", collapse: true });
    expect(got.length).toBe(6);
    got.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(want[i]![j]!, 10)));
  });
  it("text ids: the same order in the formula and the matrix form", () => {
    const text = ids.map((v) => `p${v}`);
    const a = coxphResiduals(coxph("Surv(time, status) ~ x + z", { ...d, id: text } as DataFrame, { id: "id" }), { type: "dfbeta", collapse: true });
    const b = coxphResiduals(coxph(d.time!, d.status!, X(d), { id: text }), { type: "dfbeta", collapse: true });
    a.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(b[i]![j]!, 10)));
  });
});
