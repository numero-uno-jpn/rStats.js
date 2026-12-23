// A typed array as a later argument whose position may also hold the options (review 4, ranks R6): the functions read
// it as data, as they read a plain array. The cases are the positions found in the table of scripts/option-keys.mjs
// (a union of an options object and an array). Types that do not declare typed arrays are cast: JavaScript users pass
// them.
import { describe, expect, it } from "vitest";
import {
  chisqTest, concordance, cor, cov, coxph, frdAllPairsConoverTest, frdManyOneNemenyiTest, mcnemarTest, onewayTest,
  pageTest, polychor, propTest, propTrendTest, regtest, rma, roc, rocTest, survfit, survfitCoxph, survreg, TukeyHSD,
  tTest, wilcoxTest, zTest,
} from "../src/index.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = (...args: any[]) => any;

const x = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8];
const y = [2, 7, 1, 8, 2, 8, 1, 8, 2, 8, 4, 5];
const g = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];
const b = [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4];
const two = [1, 2, 1, 2, 1, 1, 2, 2, 1, 1, 2, 1];
const other = [1, 2, 2, 2, 1, 1, 1, 2, 1, 2, 2, 1];
const status = [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0];
const vi = [0.2, 0.5, 0.25, 0.4, 0.3, 0.45, 0.35, 0.5, 0.2, 0.3, 0.6, 0.25];
const columns = x.map((v, i) => [v, y[i]!]);

/** name, function, arguments, positions given as typed arrays */
const cases: [string, Any, unknown[], number[]][] = [
  ["chisqTest of two factors", chisqTest as Any, [two, other], [1]],
  ["chisqTest of two factors, both typed", chisqTest as Any, [two, other], [0, 1]],
  ["mcnemarTest", mcnemarTest as Any, [two, other], [0, 1]],
  ["onewayTest", onewayTest as Any, [x, g], [1]],
  ["pageTest", pageTest as Any, [x, g, b], [1, 2]],
  ["TukeyHSD", TukeyHSD as Any, [x, g], [1]],
  ["frdAllPairsConoverTest", frdAllPairsConoverTest as Any, [x, g, b], [1, 2]],
  ["frdManyOneNemenyiTest", frdManyOneNemenyiTest as Any, [x, g, b], [1, 2]],
  ["survfit", survfit as Any, [x, status], [1]],
  ["survfitCoxph", survfitCoxph as Any, [x, status, y.map((v) => [v])], [1]],
  ["coxph", coxph as Any, [x, status, y.map((v) => [v])], [1]],
  ["survreg", survreg as Any, [x, status, y.map((v) => [v])], [1]],
  ["concordance", concordance as Any, [x, status, y], [1, 2]],
  ["polychor", polychor as Any, [two, other], [1]],
  ["rma", rma as Any, [x, vi], [1]],
  ["regtest", regtest as Any, [x, vi], [1]],
  ["roc", roc as Any, [status, y], [1]],
  ["rocTest", rocTest as Any, [status, y, x], [1, 2]],
  ["cov", cov as Any, [x, y], [1]],
  ["cor", cor as Any, [x, y], [1]],
  ["cov of a matrix with options", cov as Any, [columns], []],
  ["tTest", tTest as Any, [x, y], [1]],
  ["wilcoxTest", wilcoxTest as Any, [x, y], [1]],
  ["zTest", zTest as Any, [x, y, { sigmaX: 2, sigmaY: 3 }], [1]],
  ["propTest", propTest as Any, [[3, 5], [10, 12]], [1]],
  ["propTrendTest", propTrendTest as Any, [[3, 5, 7], [10, 12, 9], [1, 2, 4]], [2]],
];

/** What the call gives, without the functions and the record of the data used */
const shown = (call: () => unknown): string => {
  let r: unknown;
  try {
    r = call();
  } catch (e) {
    return `error: ${(e as Error).message}`;
  }
  return JSON.stringify(r, (k, v) => (k === "dataUsage" ? undefined : typeof v === "number" && !Number.isFinite(v) ? String(v) : ArrayBuffer.isView(v) ? Array.from(v as unknown as number[]) : v));
};

describe.each([Int32Array, Float64Array])("typed arrays in the place of data (%o)", (Typed) => {
  it.each(cases)("%s", (_name, f, args, at) => {
    const plain = shown(() => f(...args));
    // (Int32Array cannot hold the decimals of vi)
    const typed = args.map((a, i) => (at.includes(i) ? ((a as number[]).every(Number.isInteger) ? Typed : Float64Array).from(a as number[]) : a));
    expect(shown(() => f(...typed))).toBe(plain);
  });
});
