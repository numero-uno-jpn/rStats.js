import { tTest } from "../src/index.js";
import { num } from "./helpers/fixture.js";
import { arg, defined, htestSuite } from "./helpers/htest.js";
import { farValue, near } from "./helpers/farData.js";

htestSuite({
  name: "tTest",
  call: (a) =>
    tTest(
      arg.vec(a.x)!,
      arg.vec(a.y),
      defined({
        alternative: arg.str<"two.sided" | "less" | "greater">(a.alternative),
        mu: arg.num(a.mu),
        paired: arg.bool(a.paired),
        varEqual: arg.bool(a.varEqual),
        confLevel: arg.num(a.confLevel),
      }),
    ),
  tolerance: 1e-12,
  // Interval endpoints are mu + (t ± q) * standard error. Large mu causes cancellation, so measure relative to |mu|
  floor: { confInt: (c) => Math.abs(num(c.expected.nullValue as string)) },
  // R forms the interval as mu + (t ± q) stdErr, which is NaN for an infinite mu; rStats.js takes the interval about the
  // estimate there (and where R's form cancels)
  knownDifference: (args, field, expected, actual) => {
    if (field === "confInt" && Number.isNaN(expected) && !Number.isFinite(arg.num(args.mu) ?? 0)) return "R's interval is NaN for an infinite mu";
    // data of 1e8 and spreads of 1e-3: the same data less their first value (exact) give the true t, p and interval
    const x = arg.vec(args.x)!, y = arg.vec(args.y), mu = arg.num(args.mu) ?? 0;
    const o = arg.bool(args.paired) === true ? undefined : farValue(y === undefined ? [x, [mu]] : [x, y]);
    if (o === undefined || !["statistic", "pValue", "confInt"].includes(field)) return undefined;
    const r = tTest(x.map((v) => v - o), y?.map((v) => v - o), defined({
      alternative: arg.str<"two.sided" | "less" | "greater">(args.alternative), mu: y === undefined ? mu - o : mu,
      varEqual: arg.bool(args.varEqual), confLevel: arg.num(args.confLevel),
    }));
    const back = y === undefined ? o : 0;
    const right = [r[field as "statistic" | "pValue" | "confInt"]].flat().map((v) => (field === "confInt" ? v + back : v));
    // (a p of 1e-105 relative to itself)
    const u = field === "pValue" ? right[0]! : 1;
    return right.some((v) => near(actual / u, v / u) && !near(expected / u, v / u, 1e-13)) ? "R rounds the means of data far from 0 before it subtracts them (D1710)" : undefined;
  },
  // R's variances of data around 1e-200 underflow to 0 (it stops with "data are essentially constant"), and those of
  // widely spread data around 1e300 overflow to Inf (it reports a standard error of Inf). rStats.js scales the data by
  // a power of 2 first, so these cases are compared with its result for the data scaled by 2^600 or 2^-600 (exact),
  // with the values in units scaled back. For nearly constant data around 1e300 that is R's own "essentially constant"
  substitute: (c) => {
    // A standard error of 0 (samples of zeros, zero differences) is "data are essentially constant" also when the mean
    // is 0; R's guard is 0 < 0 there and it returns t NaN or ±Inf (#314)
    if (c.expected.stdErr === "0") {
      return { expected: { error: "data are essentially constant" }, reason: "R returns NaN or ±Inf for a standard error of 0 with mean 0 (#314)" };
    }
    const x = arg.vec(c.args.x)!;
    const y = arg.vec(c.args.y);
    const all = [...x, ...(y ?? [])];
    let e: number;
    if (c.expected.error === "data are essentially constant" && all.every((v) => Math.abs(v) < 1e-150)) e = 600;
    else if (c.expected.stdErr === "Inf" && all.some((v) => Math.abs(v) > 1e150)) e = -600;
    else return undefined;
    const f = 2 ** e;
    const mu = arg.num(c.args.mu);
    const reason = `R's variance ${e > 0 ? "underflows for data around 1e-200" : "overflows for data around 1e300"} (compared with the data scaled by 2^${e})`;
    let r: ReturnType<typeof tTest>;
    try {
      r = tTest(
        x.map((v) => v * f),
        y?.map((v) => v * f),
        defined({
          alternative: arg.str<"two.sided" | "less" | "greater">(c.args.alternative),
          mu: mu === undefined ? undefined : mu * f,
          paired: arg.bool(c.args.paired),
          varEqual: arg.bool(c.args.varEqual),
          confLevel: arg.num(c.args.confLevel),
        }),
      );
    } catch (err) {
      return { expected: { error: (err as Error).message }, reason };
    }
    const back = (v: number | number[]): string | string[] => (typeof v === "number" ? String(v / f) : v.map((w) => String(w / f)));
    return {
      expected: {
        // (without the counts of dataUsage, 1.46.0: not a value of R's)
        ...(({ dataUsage: _, ...o }) => o)(r),
        statistic: String(r.statistic),
        parameter: String(r.parameter),
        pValue: String(r.pValue),
        confLevel: String(r.confLevel),
        confInt: back(r.confInt),
        estimate: back(r.estimate),
        nullValue: back(r.nullValue),
        stdErr: back(r.stdErr),
        stdError: back(r.stdError),
      },
      reason,
    };
  },
});
