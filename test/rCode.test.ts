// rCode (src/rcode): the R code it gives was run in R (oracle/r-code.R), and the values are those of rStats.js. No R
// here: the file of the cases that R ran is made again and compared by its MD5, so a change of the code that is not
// run in R fails.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  binomCI, binomDiffCI, binomRatioCI, coefci, diagnosticTests, esH, esW2, glm, glmAnova, glmPredict, glmResiduals, glmSummary, goodmanKruskalGamma, kappa2,
  kappamFleiss, oddsRatio, polychor, type DiagnosticMeasure, type GlmFormulaResult,
} from "../src/entries/tests.js";
import * as meta from "../src/entries/tests.js";
import * as emmeansEntry from "../src/entries/emmeans.js";
import * as mixedEntry from "../src/entries/mixed.js";
import { manova } from "../src/entries/multivariate.js";
import { clm } from "../src/entries/regression.js";
import { rCode, ref, type RRef } from "../src/entries/r-code.js";
import { R_CODE_FUNCTIONS } from "../src/rcode/index.js";
import { R_CODE_CASES, type RCodeCase, type EmmFunction, rCodeCasesFile, type MetaFunction, type MixedFunction, ROUND_TRIP, type TableFunction } from "./helpers/rCodeCases.js";
import { AREAS } from "./helpers/rcode/index.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (file: string): string => readFileSync(join(root, file), "utf8");

interface Value {
  names: string[];
  coefficients: string[];
  stdError: string[];
  deviance: string;
  nullDeviance: string;
  aic: string;
  dfResidual: string;
  fitted: string[];
}
/** The value of a function of a fit (oracle/r-code.R) */
interface MethodValue {
  names: string[];
  columns: string[];
  table: string[][];
  dispersion: string;
  fit: string[];
  seFit: string[];
  values: string[];
  theta: string[];
  sigma: string;
  logLik: string;
  parts: MethodValue[];
}
const fixture = JSON.parse(read("test/fixtures/r-code.json")) as {
  cases_md5: string;
  round_trip: { numbers: string[]; strings: string[] };
  cases: { id: string; warnings: string[]; value: Value & MethodValue }[];
};

/** Equal to `tolerance` relative to the largest value of the vector, missing values in the same places */
function expectClose(got: readonly number[], expected: readonly string[], tolerance: number, what: string, floor = 0): void {
  const want = expected.map((s) => (s === "NA" ? NaN : Number(s)));
  expect(got.length, `${what}: length`).toBe(want.length);
  const scale = Math.max(floor, ...want.filter(Number.isFinite).map(Math.abs));
  want.forEach((w, i) => {
    const g = got[i]!;
    if (!Number.isFinite(w)) expect(g, `${what}[${i}]`).toBe(w);
    else expect(Math.abs(g - w) / scale, `${what}[${i}]: ${g}, R ${w}`).toBeLessThan(tolerance);
  });
}

/** The arguments with every ref("name") replaced by the fit or the frame of that name */
function resolved({ args, fits = {}, frames = {}, matrices = {}, models = {}, made = {} }: RCodeCase): unknown[] {
  const objects: Record<string, unknown> = {
    ...frames,
    ...matrices,
    ...Object.fromEntries(Object.entries(fits).map(([name, [formula, options]]) => [name, glm(formula, frames.data!, options)])),
  };
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (typeof v !== "object" || v === null) return v;
    if ((v as RRef).kind === "r-expression") return objects[(v as RRef).text];
    return Object.fromEntries(Object.entries(v).map(([k, w]) => [k, walk(w)]));
  };
  for (const [name, { js: [fn, ...given] }] of Object.entries(models)) objects[name] = callAny(fn, walk(given) as unknown[]);
  for (const [name, [fn, ...given]] of Object.entries(made)) objects[name] = callAny(fn, walk(given) as unknown[]);
  return walk(args) as unknown[];
}

const interval = (r: DiagnosticMeasure): number[] => [r.estimate, ...r.confInt];
const kappa = (r: { value: number; statistic?: number; pValue?: number }): number[] => [r.value, r.statistic, r.pValue].filter((v) => v !== undefined);
type Call<F> = F extends (...a: infer A) => unknown ? A : never;
/** The numbers of the effect sizes of tables, in the order of oracle/r-code.R */
const TABLE_VALUES: Record<TableFunction, (args: unknown[]) => number[]> = {
  binomCI: (a) => interval(binomCI(...(a as Call<typeof binomCI>))),
  binomDiffCI: (a) => interval(binomDiffCI(...(a as Call<typeof binomDiffCI>))),
  binomRatioCI: (a) => interval(binomRatioCI(...(a as Call<typeof binomRatioCI>))),
  oddsRatio: (a) => {
    const r = oddsRatio(...(a as Call<typeof oddsRatio>));
    return [...interval(r), r.pValue.midp, r.pValue.fisher, r.pValue.chiSquare];
  },
  diagnosticTests: (a) => {
    const r = diagnosticTests(...(a as Call<typeof diagnosticTests>));
    return [
      r.sensitivity, r.specificity, r.ppv, r.npv, r.lrPos, r.lrNeg, r.accuracy, r.diagnosticOR, r.prevalence, r.apparentPrevalence, r.youden, r.nnd,
    ].flatMap(interval);
  },
  goodmanKruskalGamma: (a) => interval(goodmanKruskalGamma(...(a as Call<typeof goodmanKruskalGamma>))),
  kappa2: (a) => kappa(kappa2(...(a as Call<typeof kappa2>))),
  kappamFleiss: (a) => kappa(kappamFleiss(...(a as Call<typeof kappamFleiss>))),
  polychor: (a) => [polychor(...(a as [number[], number[]])).rho],
  esH: (a) => [esH(...(a as [number, number]))],
  esW2: ([p]) => [esW2(p as number[][])],
};

/** Any function of the cases: the meta-analyses, the estimated marginal means and the models they take */
const library = { ...meta, ...emmeansEntry, ...mixedEntry, manova, clm } as unknown as Record<string, (...a: unknown[]) => Record<string, unknown>>;
const callAny = (fn: string, args: unknown[]): Record<string, unknown> => library[fn]!(...args);
const callMeta = (fn: MetaFunction, args: unknown[]): Record<string, unknown> => (meta[fn] as (...a: unknown[]) => Record<string, unknown>)(...args);
const RMA = ["beta", "se", "zval", "pval", "ci.lb", "ci.ub", "tau2", "se.tau2", "QE", "QEp", "QM", "QMp", "I2", "H2"];
const TABLES = ["beta", "se", "zval", "pval", "ci.lb", "ci.ub", "QE", "QEp", "I2", "H2"];
const POOLED = [
  "TE", "seTE", "TE.common", "seTE.common", "lower.common", "upper.common", "statistic.common", "pval.common", "TE.random", "seTE.random",
  "lower.random", "upper.random", "statistic.random", "pval.random", "lower.predict", "upper.predict", "Q", "df.Q", "pval.Q", "tau2",
  "H", "lower.H", "upper.H", "I2", "lower.I2", "upper.I2",
];
const STEPS = ["TE", "seTE", "lower", "upper", "pval", "tau2", "I2"];
/** The numbers of the meta-analyses, in the order of oracle/r-code.R */
const META_VALUES: Record<MetaFunction, readonly string[]> = {
  escalc: ["yi", "vi"], rma: RMA, metareg: RMA, rmaMh: TABLES, rmaPeto: TABLES, confintRma: ["random"],
  predictRma: ["pred", "se", "ci.lb", "ci.ub", "pi.lb", "pi.ub"], regtest: ["zval", "pval", "est", "ci.lb", "ci.ub"], ranktest: ["tau", "pval"],
  metagen: POOLED, metabin: POOLED, metacont: POOLED, metainc: POOLED, metacor: POOLED, metamean: POOLED, metarate: POOLED, metaprop: POOLED,
  metainf: STEPS, metacum: STEPS, metabias: ["statistic", "pValue"], baujat: ["x", "y"],
};
const metaNumbers = (fn: MetaFunction, result: Record<string, unknown>): number[] =>
  META_VALUES[fn].flatMap((key) => {
    const v = result[key];
    if (fn === "confintRma") {
      const { rows } = v as { rows: Record<string, number>[] };
      return Object.keys(rows[0]!).flatMap((column) => rows.map((row) => row[column]!));
    }
    // (regtest has no estimate for the predictors ni and sqrtni: NULL in R)
    if (fn === "regtest" && Number.isNaN(v)) return [];
    if (typeof v === "object" && v !== null && "rows" in v) return (v.rows as number[][]).flat();
    return v as number | number[];
  });
const isMeta = (c: RCodeCase): c is RCodeCase & { fn: MetaFunction } => Object.hasOwn(META_VALUES, c.fn);
/** The columns of numbers of a grid's summary, or of a summary */
const numbersOf = (x: object): { columns: string[]; table: number[][] } => {
  const { data } = ("data" in x ? x : emmeansEntry.emmSummary(x as emmeansEntry.EmmGrid)) as { data: Record<string, unknown[]> };
  const numeric = Object.entries(data).filter((e): e is [string, number[]] => e[1].every((v) => typeof v === "number"));
  return { columns: numeric.map(([name]) => name), table: numeric.map(([, values]) => values) };
};
const EMM: readonly EmmFunction[] = ["refGrid", "emmeans", "contrast", "pairs", "emmSummary", "emmConfint", "emmTest", "emtrends", "jointTests", "regrid"];
const isEmm = (c: RCodeCase): c is RCodeCase & { fn: EmmFunction } => (EMM as readonly string[]).includes(c.fn);
/** The columns of the tables of the mixed models, in R's order */
const MIXED: Record<MixedFunction, readonly string[]> = {
  lmer: [], glmer: [], lmerPredict: [], glmerPredict: [],
  lmerSummary: ["estimate", "stdError", "df", "tValue", "pValue"],
  glmerSummary: ["estimate", "stdError", "statistic", "pValue"],
  lmerAnova: ["sumSq", "meanSq", "numDF", "denDF", "F", "pValue"],
  glmerAnova: ["npar", "sumSq", "meanSq", "F"],
  lmerContest: ["sumSq", "meanSq", "numDF", "denDF", "F", "pValue"],
  lsMeans: ["estimate", "stdError", "df", "tValue", "lower", "upper", "pValue"],
  ranova: ["npar", "logLik", "AIC", "LRT", "Df", "pValue"],
  lmerStep: [],
  confintLmer: ["lower", "upper"], confintGlmer: ["lower", "upper"],
};
const COMPARED = ["npar", "AIC", "BIC", "logLik", "deviance", "Chisq", "Df", "pValue"];
const isMixed = (c: RCodeCase): c is RCodeCase & { fn: MixedFunction } => Object.hasOwn(MIXED, c.fn);
/** The columns a result has (no df for ddf "lme4", no limits for confint: false) */
const columnsOf = (result: Record<string, unknown>, names: readonly string[]): number[][] => names.map((n) => result[n]).filter((v): v is number[] => Array.isArray(v) && v.length > 0);
const isTable = (c: RCodeCase): c is RCodeCase & { fn: TableFunction } => Object.hasOwn(TABLE_VALUES, c.fn);

const isGlm = (c: RCodeCase): boolean => c.fn === "glm";

describe("rCode against R", () => {
  it("every case has its own name", () => {
    expect(new Set(R_CODE_CASES.map((c) => c.id)).size).toBe(R_CODE_CASES.length);
  });

  it("the code run in R is today's (else: node scripts/r-code-cases.mjs && npm run oracle -- r-code)", () => {
    expect(read("oracle/_r-code-cases.R")).toBe(rCodeCasesFile());
    expect(rCodeCasesFile()).toContain(`cases_md5 <- "${fixture.cases_md5}"`);
    expect(fixture.cases.map((c) => c.id)).toEqual(R_CODE_CASES.map((c) => c.id));
  });

  it.each(R_CODE_CASES.filter((c) => isGlm(c) && c.differs === undefined).map((c) => [c.id, c] as const))("%s", (id, { args }) => {
    const { value } = fixture.cases.find((c) => c.id === id)!;
    const fit = (glm as (...a: unknown[]) => GlmFormulaResult)(...args);
    // both stop by the same rule at the same iteration, so they agree far beyond its epsilon
    const tolerance = 1e-9;
    expect(fit.coefNames).toEqual(value.names);
    expectClose(fit.coefficients, value.coefficients, tolerance, "coefficients");
    expectClose(glmSummary(fit).stdError, value.stdError, tolerance, "stdError");
    expectClose([fit.deviance], [value.deviance], tolerance, "deviance");
    expectClose([fit.nullDeviance], [value.nullDeviance], tolerance, "nullDeviance");
    expectClose([fit.aic], [value.aic], tolerance, "aic");
    expect(fit.dfResidual).toBe(Number(value.dfResidual));
  });

  it.each(R_CODE_CASES.filter((c) => c.differs !== undefined).map((c) => [c.id, c] as const))("%s: differs, and the notes say so", (id, { fn, args, codeArgs, differs }) => {
    const { value } = fixture.cases.find((c) => c.id === id)!;
    const fit = (glm as (...a: unknown[]) => GlmFormulaResult)(...args);
    expect(rCode(fn, codeArgs ?? args).notes.map((n) => n.difference)).toContain(differs);
    expect(fit.warnings).toContain("step size truncated due to increasing deviance");
    expect(fit.coefficients[0]).not.toBeCloseTo(Number(value.coefficients[0]), 6);
    // the fit of rStats.js is as good as R's, but for the tolerance of the iterations, or better
    expect(fit.deviance).toBeLessThan(Number(value.deviance) * (1 + 1e-8));
  });

  it.each(R_CODE_CASES.filter((c) => !isGlm(c) && !isTable(c) && !isMeta(c) && !isEmm(c) && !isMixed(c)).map((c) => [c.id, c] as const))("%s", (id, c) => {
    const { value } = fixture.cases.find((f) => f.id === id)!;
    const args = resolved(c) as [never, never];
    const tolerance = 1e-9;
    const expectTable = (got: number[][]): void => {
      expect(got.length).toBe(value.table.length);
      value.table.forEach((column, j) => expectClose(got[j]!, column, tolerance, `column ${j}`));
    };
    switch (c.fn) {
      case "glmSummary": {
        const s = glmSummary(...args);
        expectTable([(args[0] as GlmFormulaResult).coefficients, s.stdError, s.statistic, s.pValue]);
        expectClose([s.dispersion], [value.dispersion], tolerance, "dispersion");
        break;
      }
      case "glmAnova": {
        const a = glmAnova(...args);
        expect(a.colNames).toEqual(value.columns);
        expect(a.rowNames).toEqual(value.names);
        expectTable(a.colNames.map((_, j) => a.table.map((row) => row[j]!)));
        break;
      }
      case "glmPredict": {
        const p = glmPredict(...args);
        expectClose(p.fit, value.fit, tolerance, "fit");
        expectClose(p.seFit, value.seFit, tolerance, "seFit");
        break;
      }
      case "glmResiduals":
        expectClose(glmResiduals(...args), value.values, tolerance, "residuals");
        break;
      case "coefci": {
        const ci = coefci(...args);
        expect(ci.names).toEqual(value.names);
        expect(ci.colNames).toEqual(value.columns);
        expectTable([ci.lower, ci.upper]);
        break;
      }
      default:
        throw new Error(`no comparison for ${c.fn}`);
    }
  });

  it.each(R_CODE_CASES.filter(isTable).map((c) => [c.id, c] as const))("%s", (id, c) => {
    const { value } = fixture.cases.find((f) => f.id === id)!;
    const want = value.values.map((s) => (s === "NA" ? NaN : Number(s.replace("Inf", "Infinity"))));
    const got = TABLE_VALUES[c.fn](resolved(c));
    expect(got.length).toBe(want.length);
    // every number by itself (they are of different kinds); 1e-15 for a limit of 0 that R rounds
    want.forEach((w, i) => {
      if (!Number.isFinite(w)) expect(got[i], `[${i}]`).toBe(w);
      else expect(Math.abs(got[i]! - w), `[${i}]: ${got[i]}, R ${w}`).toBeLessThanOrEqual(1e-9 * Math.abs(w) + 1e-15);
    });
  });

  it.each(R_CODE_CASES.filter(isMeta).map((c) => [c.id, c] as const))("%s", (id, c) => {
    const { value } = fixture.cases.find((f) => f.id === id)!;
    const want = value.values.map((s) => (s === "NA" ? NaN : Number(s.replace("Inf", "Infinity"))));
    const got = metaNumbers(c.fn, callMeta(c.fn, resolved(c)));
    expect(got.length).toBe(want.length);
    want.forEach((w, i) => {
      if (!Number.isFinite(w)) expect(got[i], `[${i}]`).toBe(w);
      else expect(Math.abs(got[i]! - w), `[${i}]: ${got[i]}, R ${w}`).toBeLessThanOrEqual(1e-9 * Math.abs(w) + 1e-13);
    });
  });

  it.each(R_CODE_CASES.filter(isEmm).map((c) => [c.id, c] as const))("%s", (id, c) => {
    const { value } = fixture.cases.find((f) => f.id === id)!;
    const { tolerance = 1e-9 } = c;
    const result = callAny(c.fn, resolved(c));
    const grids = "contrasts" in result ? (Object.values(result) as object[]) : [result];
    const got = grids.map(numbersOf);
    // (simple = "each" is a list of grids in R, one grid here: its rows are theirs, one part after the other)
    const parts = value.parts ?? [value];
    const want = parts.length === got.length ? parts : [{ columns: parts[0]!.columns, table: parts[0]!.table.map((_, j) => parts.flatMap((p) => p.table[j]!)) }];
    const joint = c.fn === "jointTests" || (c.args[1] as { joint?: boolean } | undefined)?.joint === true;
    const random = JSON.stringify([c.args, c.made]).includes('"mvt"');
    want.forEach(({ columns, table }, p) => {
      expect(got[p]!.columns).toEqual(columns);
      table.forEach((column, j) => {
        const name = columns[j]!;
        const df1 = joint ? got[p]!.table[columns.indexOf("df1")]! : [];
        expect(got[p]!.table[j]!.length).toBe(column.length);
        column.forEach((s, i) => {
          const w = s === "NA" ? NaN : Number(s.replace("Inf", "Infinity"));
          const g = got[p]!.table[j]![i]!;
          if (!Number.isFinite(w)) return expect(g, `${name}[${i}]`).toBe(w);
          // the distribution of Tukey is computed to fewer digits in R, "mvt" with random numbers; joint tests are rounded
          const isLimit = /CL$|^p\.value$/.test(name);
          const relative = isLimit ? Math.max(tolerance, 1e-6) : tolerance;
          const rounding = !joint ? 0 : name === "F.ratio" ? 5e-4 : name === "Chisq" ? 5e-4 * df1[i]! : name === "df2" ? 5e-3 : 0;
          const absolute = random && isLimit ? 5e-3 : rounding * (1 + 1e-9);
          expect(Math.abs(g - w), `${name}[${i}]: ${g}, R ${w}`).toBeLessThanOrEqual(relative * Math.abs(w) + absolute + 1e-13);
        });
      });
    });
  });

  it.each(R_CODE_CASES.filter(isMixed).map((c) => [c.id, c] as const))("%s", (id, c) => {
    const { value } = fixture.cases.find((f) => f.id === id)!;
    const tolerance = c.tolerance!;
    const args = resolved(c);
    const result = callAny(c.fn, args);
    const expectTable = (got: number[][], want: string[][]): void => {
      expect(got.length).toBe(want.length);
      want.forEach((column, j) => expectClose(got[j]!, column, tolerance, `column ${j}`, 1e-4)); // (the floor: p-values of 1e-11)
    };
    if (c.fn === "lmer" || c.fn === "glmer") {
      const fit = result as unknown as mixedEntry.LmerResult & mixedEntry.GlmerResult;
      expect(fit.fixefNames).toEqual(value.names);
      const se = value.stdError.map(Number);
      // (an estimate near 0: on the scale of its standard error)
      value.coefficients.forEach((b, i) => expect(Math.abs(fit.fixef[i]! - Number(b)) / (Math.abs(Number(b)) + se[i]!), `${value.names[i]}: ${fit.fixef[i]}, R ${b}`).toBeLessThan(tolerance));
      se.forEach((s, i) => expect(Math.abs(fit.coefTable.stdError[i]! / s - 1), `se ${i}`).toBeLessThan(tolerance));
      expectClose(fit.theta, value.theta, tolerance, "theta", 1e-4);
      if (c.fn === "lmer") expectClose([fit.sigma], [value.sigma], tolerance, "sigma");
      // (the quadrature of R leaves out a constant: D0557)
      if (((c.args[2] as { nAGQ?: number } | undefined)?.nAGQ ?? 1) <= 1) expectClose([fit.logLik], [value.logLik], tolerance, "logLik");
    } else if (c.fn === "lmerPredict" || c.fn === "glmerPredict") {
      const { fit, seFit } = result as { fit: number[]; seFit?: number[] };
      expectClose(fit, value.fit ?? value.values, tolerance, "fit");
      if (seFit !== undefined) expectClose(seFit, value.seFit, tolerance, "seFit");
    } else if (c.fn === "lmerStep") {
      const { random, fixed } = result as unknown as mixedEntry.LmerStepResult;
      const names = [["eliminated", "npar", "logLik", "AIC", "LRT", "Df", "pValue"], ["eliminated", "sumSq", "meanSq", "numDF", "denDF", "F", "pValue"]];
      [random, fixed].forEach((table, i) => expectTable(columnsOf(table as unknown as Record<string, unknown>, names[i]!), value.parts[i]!.table));
    } else {
      const names = Array.isArray(args[0]) ? COMPARED : result.joint === false ? MIXED.lsMeans : MIXED[c.fn];
      if (c.fn === "confintLmer" || c.fn === "confintGlmer" || (c.args[1] as { names?: string[] } | undefined)?.names !== undefined) expect(result.names).toEqual(value.names);
      expectTable(columnsOf(result, names), value.table);
    }
  });

  it("numbers and strings read back in R as the same values", () => {
    fixture.round_trip.numbers.forEach((s, i) => expect(Object.is(Number(s), ROUND_TRIP.numbers[i]), `${s}: ${ROUND_TRIP.numbers[i]}`).toBe(true));
    expect(fixture.round_trip.strings).toEqual(ROUND_TRIP.strings.map((s) => Buffer.from(s, "utf8").toString("hex")));
  });
});

describe("the table of rCode", () => {
  it("has every public function in its table", async () => {
    const missing: string[] = [];
    const files = readdirSync(new URL("../src/entries/", import.meta.url));
    for (const file of files) {
      const entry = (await import(`../src/entries/${file.replace(/\.ts$/, "")}.ts`)) as Record<string, unknown>;
      for (const [name, value] of Object.entries(entry)) if (typeof value === "function" && !Object.hasOwn(R_CODE_FUNCTIONS, name)) missing.push(name);
    }
    expect(files.length).toBeGreaterThan(10);
    expect(missing).toEqual([]);
  });

  it("knows every option of its functions, and has a case in R for each one it writes", () => {
    const dir = mkdtempSync(join(tmpdir(), "r-code-"));
    try {
      const file = join(dir, "table.json");
      execFileSync(process.execPath, [join(root, "scripts/option-keys.mjs"), "--table", file], { cwd: root, stdio: "pipe" });
      const table = JSON.parse(readFileSync(file, "utf8")) as {
        functions: { name: string; byPosition: Record<string, { keys: string[]; nested?: Record<string, string[]> }> }[];
      };
      // (all at once: a function that differs does not hide the others)
      const problems: string[] = [];
      for (const [name, { options, arity, optionsAt, data = [] }] of Object.entries(R_CODE_FUNCTIONS)) {
        const known = new Set<string>();
        for (const { keys, nested = {} } of Object.entries(table.functions.find((f) => f.name === name)?.byPosition ?? {}).filter(([at]) => !data.includes(Number(at))).map(([, keys]) => keys)) {
          for (const key of [...keys, ...Object.entries(nested).flatMap(([path, inner]) => inner.map((k) => `${path}.${k}`))]) known.add(key);
        }
        const given = Object.keys(options);
        const absent = [...known].filter((k) => !given.includes(k));
        const extra = given.filter((k) => !known.has(k));
        if (absent.length > 0) problems.push(`${name} does not know: ${absent.join(", ")}`);
        if (extra.length > 0) problems.push(`${name} has no option: ${extra.join(", ")}`);

        const used = new Set<string>();
        const collect = (o: unknown, path: string): void => {
          if (typeof o !== "object" || o === null || Array.isArray(o)) return;
          for (const [k, v] of Object.entries(o)) {
            used.add(path + k);
            collect(v, `${path}${k}.`);
          }
        };
        for (const c of [...R_CODE_CASES, ...AREAS.flatMap((area) => area.cases)]) if (c.fn === name) collect(c.args[optionsAt?.(c.args) ?? arity - 1], "");
        const without = given.filter((k) => options[k] === "written" && !used.has(k));
        if (without.length > 0) problems.push(`${name} without a case of: ${without.join(", ")}`);
      }
      expect(problems.join("\n")).toBe("");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it("names differences that are in the list", () => {
    const ids = new Set(readdirSync(join(root, "differences/entries")).flatMap((f) => read(`differences/entries/${f}`).match(/"id": "D\d+"/g) ?? []));
    const named = readdirSync(join(root, "src/rcode")).flatMap((f) => read(`src/rcode/${f}`).match(/difference: "(D\d+)"/g) ?? []);
    expect(named.length).toBeGreaterThan(0);
    for (const n of named) expect(ids, n).toContain(n.replace("difference", '"id"'));
  });
});

describe("rCode without code", () => {
  const data = ref("data");
  const refused = (args: unknown[], name = "glm"): string => {
    const r = rCode(name, args);
    expect(r).toMatchObject({ setup: [], call: null, packages: [], notes: [] });
    expect(r.unsupported.length).toBeGreaterThan(0);
    const { code, option } = r.unsupported[0]!;
    return option === undefined ? code : `${code} ${option}`;
  };

  it("says why", () => {
    expect(refused([], "noSuchFunction")).toBe("function");
    expect(refused([], "toString")).toBe("function");
    expect(refused([[1, 2, 3], [0, 1, 1]])).toBe("form");
    expect(refused(["y ~ x", data, {}, 1])).toBe("form");
    expect(refused(["y ~ x", data, ref("o")])).toBe("form");
    expect(refused(["y ~ ", data])).toBe("formula");
    expect(refused(["y ~ system(x)", data])).toBe("formula");
    expect(refused(["y ~ strata(x)", data])).toBe("formula");
    expect(refused(["y ~ x", data, { famly: "poisson" }])).toBe("option famly");
    expect(refused(["y ~ x", data, { intercept: false }])).toBe("option intercept");
    expect(refused(["y ~ x", data, { weights: null }])).toBe("value weights");
    expect(refused(["y ~ x", data, { family: "normal" }])).toBe("value family");
    expect(refused(["y ~ x", data, { family: "poisson", link: { power: 2 } }])).toBe("value link");
    expect(refused(["y ~ x", data, { family: { family: "quasi", link: "cauchit" } }])).toBe("value family.link");
    expect(refused(["y ~ x", data, { family: { family: "negative.binomial", theta: 2, thetaEstimated: true } }])).toBe("option family.thetaEstimated");
    expect(refused(["y ~ x", data, { family: { family: "negative.binomial", theta: Infinity } }])).toBe("value family.theta");
    expect(refused(["y ~ x", ref("subset(d, x > 1)"), { levels: { y: ["a", "b"] } }])).toBe("form levels");
    expect(refused(["y ~ x", { y: [1, 2] }])).toBe("value");
    expect(refused(["y ~ g", { y: [1, 2], g: ["a\0", "b"] }])).toBe("value");
  });

  it("says why, for the functions of a fit", () => {
    const fit = ref("fit");
    expect(refused([fit], "glmConfint")).toBe("different-in-r");
    expect(rCode("glmConfint", [fit]).unsupported[0]!.difference).toBe("D0514");
    expect(refused([{ coefficients: [1, 2] }], "glmSummary")).toBe("form");
    expect(refused([[]], "glmAnova")).toBe("form");
    expect(refused([[fit, {}]], "glmAnova")).toBe("form");
    expect(refused([fit, { test: "Wald" }], "glmAnova")).toBe("value test");
    expect(refused([fit, { newdata: ref("d"), newoffset: [1] }], "glmPredict")).toBe("option newoffset");
    expect(refused([fit, { newdata: [[1, 2]] }], "glmPredict")).toBe("form newdata");
    expect(refused([fit, { type: "terms" }], "glmPredict")).toBe("value type");
    expect(refused([fit, { dispersion: "1" }], "glmSummary")).toBe("value dispersion");
    expect(refused([fit, "partial"], "glmResiduals")).toBe("value type");
    expect(refused([fit, { vcov: () => [[1]] }], "coefci")).toBe("option vcov");
    expect(rCode("coefci", [fit, { vcov: ref("v") }]).call).toBe("lmtest::coefci(fit, vcov. = v)");
    expect(refused([fit, { parm: [0, "age"] }], "coefci")).toBe("value parm");
    expect(refused([fit, { parm: -1 }], "coefci")).toBe("value parm");
  });

  it("says why, for the effect sizes of tables", () => {
    const tab = ref("tab");
    const two = [[5, 3], [2, 8]];
    const difference = (name: string, ...args: unknown[]): string | undefined => {
      expect(refused(args, name)).toMatch(/^different-in-r/);
      return rCode(name, args).unsupported[0]!.difference;
    };
    expect(difference("binomCI", 5, 10, { method: "midp" })).toBe("D0062");
    expect(difference("binomCI", 5, 10, { confLevel: 0.4 })).toBe("D0487");
    expect(difference("binomDiffCI", 5, 10, 3, 10, { method: "mn" })).toBe("D0064");
    expect(difference("binomDiffCI", 5, 10, 3, 10, { method: "mee" })).toBe("D0064");
    expect(difference("binomDiffCI", 5, 10, 3, 10, { method: "score", confLevel: 0.4 })).toBe("D0487");
    expect(difference("binomDiffCI", 5, 10, 3, 10, { method: "score", confLevel: 0.7, sides: "left" })).toBe("D0487");
    expect(difference("binomRatioCI", 5, 10, 3, 10, { method: "koop" })).toBe("D0065");
    expect(difference("binomRatioCI", 5, 10, 3, 10, { sides: "left" })).toBe("D0487");
    expect(difference("oddsRatio", tab)).toBe("D0066");
    expect(difference("oddsRatio", tab, { method: "fisher" })).toBe("D0061");
    expect(difference("oddsRatio", tab, { method: "score" })).toBe("D0068");
    expect(difference("diagnosticTests", [[5, 0], [2, 8]], { method: "jeffreys" })).toBe("D0502");
    expect(difference("kappa2", tab, { levels: { ratings: ["a", "b"] } })).toBe("D1492");
    expect(difference("kappa2", [[1, 1], [2, 1], [NaN, 2]])).toBe("D1682");
    expect(difference("esW2", [[0.5, 0], [0.5, 0]])).toBe("D1312");
    expect(refused([tab, { ML: true }], "polychor")).toBe("different-in-r ML");
    expect(refused([ref("x"), ref("y"), { stdErr: true }], "polychor")).toBe("different-in-r stdErr");
    expect(refused([tab, { prevalence: 0.1 }], "diagnosticTests")).toBe("option prevalence");
    expect(refused([5, 10, { method: "w" }], "binomCI")).toBe("value method");
    expect(refused([5, 10, { method: ref("m") }], "binomCI")).toBe("value method");
    expect(refused([5, 10, 3, 10, { sides: "left", confLevel: 0.4 }], "binomDiffCI")).toBe("value confLevel");
    expect(refused([5, 10, { confLevel: 95 }], "binomCI")).toBe("value confLevel");
    expect(refused([11, 10], "binomCI")).toBe("value");
    expect(refused([5.5, 10], "binomCI")).toBe("value");
    expect(refused([[...two, [1, 1]], { method: "wald" }], "oddsRatio")).toBe("form");
    expect(refused([[[1, 2], [3]]], "goodmanKruskalGamma")).toBe("form");
    expect(refused([[[1, -2], [3, 4]]], "goodmanKruskalGamma")).toBe("value");
    expect(refused([[["a", "b"], ["b", "b"]]], "kappa2")).toBe("value");
    expect(refused([[[1, 2], [2, NaN]]], "kappamFleiss")).toBe("value");
    expect(refused([[1, 2], [1]], "polychor")).toBe("form");
    expect(refused([two, { ML: false }, {}], "polychor")).toBe("form");
    expect(refused([two, { MLE: true }], "polychor")).toBe("option MLE");
    expect(refused([0.5, 1.5], "esH")).toBe("value");
  });

  it("notes for the effect sizes of tables, and R expressions for their arguments", () => {
    const notes = (name: string, ...args: unknown[]): string[] => rCode(name, args).notes.map((n) => n.difference ?? n.code);
    expect(notes("oddsRatio", ref("tab"), { method: "wald" })).toEqual(["different-in-r", "D1764"]);
    expect(notes("diagnosticTests", ref("tab"), { method: "jeffreys" })).toEqual(["D0502", "D0502"]);
    expect(notes("diagnosticTests", ref("tab"))).toEqual(["D0502"]);
    expect(notes("diagnosticTests", [[6, 2], [3, 1]])).toEqual(["D0502"]);
    expect(notes("diagnosticTests", [[6, 2], [3, 8]])).toEqual([]);
    expect(notes("kappa2", ref("d"), { weight: "equal" })).toEqual(["D1682", "D0450", "different-in-r"]);
    expect(notes("kappa2", [[1, 2], [2, 2], [3, 1]], { weight: "equal" })).toEqual(["different-in-r"]);
    expect(notes("kappamFleiss", ref("d"), { exact: true })).toEqual(["D1323"]);
    expect(notes("esW2", ref("p"))).toEqual(["D1312"]);
    expect(rCode("binomCI", [ref("sum(x)"), ref("length(x)")])).toMatchObject({ call: 'DescTools::BinomCI(sum(x), length(x), method = "wilson")', packages: ["DescTools"] });
    expect(rCode("polychor", [ref("d$a"), ref("d$b")]).call).toBe("polycor::polychor(d$a, d$b)");
    expect(rCode("diagnosticTests", [ref("tab")]).call).toBe('epiR::epi.tests(as.table(tab), method = "exact")');
    expect(rCode("goodmanKruskalGamma", [ref("tab")]).call).toBe("DescTools::GoodmanKruskalGamma(tab, conf.level = 0.95)");
  });

  it("says why, for the meta-analyses", () => {
    const y = [0.1, 0.3, 0.2], v = [0.01, 0.02, 0.03], fit = ref("fit");
    const difference = (name: string, ...args: unknown[]): string | undefined => {
      expect(refused(args, name)).toMatch(/^different-in-r/);
      return rCode(name, args).unsupported[0]!.difference;
    };
    expect(difference("trimfill", fit)).toBe("D0829");
    expect(difference("rma", y, v, { method: "GENQM", weights: v })).toBe("D1055");
    expect(difference("rma", y, v, { mods: [1, 2, 3], intercept: false })).toBe("D1518");
    expect(difference("rma", y, v, { mods: "~ x - 1", data: { x: [1, 2, 3] } })).toBe("D1518");
    expect(difference("rma", y, v, { method: "PM", control: { tol: 1e-3 } })).toBe("D0666");
    expect(difference("confintRma", fit, { type: "GENQ" })).toBe("D1055");
    expect(refused([y], "rma")).toBe("form");
    expect(refused([y, [0.1]], "rma")).toBe("value");
    expect(refused([y, v, { method: "REM" }], "rma")).toBe("value method");
    expect(refused([y, v, { control: { tolerance: 1 } }], "rma")).toBe("option control.tolerance");
    expect(refused([y, v, { control: { maxiter: "9" } }], "rma")).toBe("value control.maxiter");
    expect(refused([y, v, { mods: "~ x" }], "rma")).toBe("form data");
    expect(refused([y, v, { mods: "y ~ x", data: { y, x: v } }], "rma")).toBe("formula");
    expect(refused([y, v, { mods: "~ .", data: { x: v } }], "rma")).toBe("formula mods");
    expect(refused([y, v, { mods: "~ x + offset(z)", data: { x: v, z: v } }], "rma")).toBe("formula mods");
    expect(refused([y, v, { mods: { rows: [[1], [2], [3]] } }], "rma")).toBe("form mods");
    expect(refused([{ beta: 1 }], "confintRma")).toBe("form");
    expect(refused(["SMDH", {}], "escalc")).toBe("value");
    expect(refused([y], "ranktest")).toBe("form");
    expect(refused([{ ai: y, to: ["all", "some"] }], "rmaMh")).toBe("value to");
    expect(refused([y, v, { methodTau: ref("m") }], "metagen")).toBe("value methodTau");
    expect(refused([y, [0.1]], "metagen")).toBe("value");
    expect(refused([y, v, y, v, { method: "Peto" }], "metabin")).toBe("value method");
    expect(refused([fit, { methodTau: "DL" }], "metainf")).toBe("option methodTau");
    expect(refused([fit, { method: "Harbord" }], "metabias")).toBe("option counts");
    expect(refused([fit, { counts: { e1: y, n1: y, e2: y, n2: y } }], "metabias")).toBe("option method");
    expect(refused([fit], "metareg")).toBe("form");
    expect(refused([{ TE: y }], "baujat")).toBe("form");
  });

  it("the code of the meta-analyses: the tolerance follows the variances, R expressions stay names", () => {
    const notes = (name: string, ...args: unknown[]): string[] => rCode(name, args).notes.map((n) => n.difference ?? n.code);
    const call = (name: string, ...args: unknown[]): string | null => rCode(name, args).call;
    expect(call("metagen", ref("te"), ref("se"), { sm: "OR" })).toBe('meta::metagen(te, se, sm = "OR", control = list(threshold = 1e-12 * median(se^2, na.rm = TRUE), maxiter = 1000))');
    expect(call("metagen", [100, 200, 300], [10, 20, 30])).toBe("meta::metagen(c(100, 200, 300), c(10, 20, 30), control = list(threshold = 4e-10, maxiter = 1000))");
    expect(call("metagen", ref("te"), ref("se"), { methodTau: "DL" })).toBe('meta::metagen(te, se, method.tau = "DL")');
    expect(call("rma", ref("es"), { method: "PM" })).toBe('metafor::rma(es$yi, es$vi, method = "PM", control = list(tol = 1e-12 * median(es$vi, na.rm = TRUE)))');
    expect(call("rma", ref("yi"), ref("vi"))).toBe("metafor::rma(yi, vi)");
    expect(call("metareg", ref("fit"), ref("dose"))).toBe("meta::metareg(fit, ~ dose)");
    expect(rCode("metareg", [ref("fit"), [1, 2, 3]])).toMatchObject({ setup: ["moderators <- c(1, 2, 3)"], call: "meta::metareg(fit, ~ moderators)", packages: ["meta"] });
    expect(notes("metagen", ref("te"), ref("se"))).toEqual(["D0668", "D0829"]);
    expect(notes("metagen", ref("te"), ref("se"), { methodTau: "DL" })).toEqual(["D0668"]);
    expect(notes("rma", ref("yi"), ref("vi"))).toEqual(["D0806"]);
    expect(notes("rma", ref("yi"), ref("vi"), { method: "DL" })).toEqual([]);
    expect(notes("rma", ref("yi"), ref("vi"), { method: "DL", mods: "~ g", data: ref("d") })).toEqual(["D0450"]);
    expect(notes("metabias", ref("fit"), { method: "Thompson" })).toEqual(["D0806"]);
  });

  it("says why, for the estimated marginal means", () => {
    const fit = ref("fit"), emm = ref("emm");
    const difference = (name: string, ...args: unknown[]): string | undefined => {
      expect(refused(args, name)).toMatch(/^different-in-r/);
      return rCode(name, args).unsupported[0]!.difference;
    };
    for (const method of ["trt.vs.ctrl", "trt.vs.ctrl1", "trt.vs.ctrlk", "dunnett"]) expect(difference("contrast", emm, method)).toBe("D0836");
    expect(difference("pairs", emm, { adjust: "dunnettx" })).toBe("D0836");
    expect(difference("emmSummary", emm, { adjust: "dunnettx" })).toBe("D0836");
    expect(difference("emmeans", fit, "dunnett ~ A")).toBe("D0836");
    expect(difference("emmeans", fit, "A", { offset: 1, regrid: "response" })).toBe("D1549");
    expect(difference("refGrid", fit, { biasAdjust: true, sigma: 1, regrid: "response" })).toBe("D1560");
    expect(difference("emmeans", fit, "A", { offset: 1, mode: "latent" })).toBe("D1633");
    expect(difference("emtrends", fit, "A", { var: "x", offset: 1 })).toBe("D1538");
    expect(difference("contrast", emm, "revpairwise", { reverse: true })).toBe("D1539");
    expect(difference("contrast", emm, undefined, { interaction: ["pairwise", "poly"], reverse: true })).toBe("D1539");
    expect(difference("emmTest", emm, { joint: true, df: 9 })).toBe("D1542");
    for (const option of ["regrid", "nesting", "counterfactuals"]) expect(refused([fit, { [option]: "response" }], "jointTests")).toBe(`option ${option}`);
    expect(refused([fit, { mode: "prob" }], "jointTests")).toBe("option mode");
    expect(refused([fit, "A", { var: "x", counterfactuals: "A" }], "emtrends")).toBe("option counterfactuals");
    expect(refused([fit, "A", {}], "emtrends")).toBe("value var");
    expect(refused([{ grid: {} }, "A"], "emmeans")).toBe("form");
    expect(refused([fit], "emmeans")).toBe("form");
    expect(refused([fit, "means ~ A"], "emmeans")).toBe("formula");
    expect(refused([fit, "~ A | B | C"], "emmeans")).toBe("formula");
    expect(refused([fit, "~ log(x)"], "emmeans")).toBe("formula");
    expect(refused([fit, "A", { covReduce: Math.max }], "emmeans")).toBe("value covReduce");
    expect(refused([fit, "A", { at: { x: { from: 1 } } }], "emmeans")).toBe("value at");
    expect(refused([fit, "A", { weights: "show.levels" }], "emmeans")).toBe("value weights");
    expect(refused([fit, "A", { by: null }], "emmeans")).toBe("value by");
    expect(refused([emm, "tukey"], "contrast")).toBe("value");
    expect(refused([emm, { p: ["a"] }], "contrast")).toBe("value");
    expect(refused([emm, { adjust: "HSD" }], "pairs")).toBe("value adjust");
    expect(refused([emm, { interaction: "pairwise" }], "pairs")).toBe("option interaction");
    expect(refused([emm, { infer: [true] }], "emmSummary")).toBe("value infer");
    expect(refused([emm, { side: 3 }], "emmSummary")).toBe("value side");
    expect(refused([emm, { infer: true }], "emmConfint")).toBe("option infer");
    expect(refused([emm, { transform: "cauchit" }], "regrid")).toBe("value transform");
    expect(refused([fit, "A ~ B", { by: "C" }], "emmipData")).toBe("option by");
    expect(refused([fit, "A ~ B | C | D"], "emmipData")).toBe("formula");
  });

  it("checks every string that goes into the code as a formula", () => {
    const m = [[1, 2, 3], [2, 1, 4], [3, 3, 1], [4, 2, 2]], fit = ref("fit"), d = ref("d");
    const cases: [string, unknown[]][] = [
      ["mauchlyTest", [m, { M: '~ 1); system("id"); (1' }]], ["mauchlyTest", [m, { X: '~ 1); system("id"); (1' }]],
      ["btm", [d, { outcome: "o", player1: "a", player2: "b", formula: '~ ..); system("id"); (1' }]],
      ["loglm", ['~ a); system("id"); (1', d]], ["loglm", ["~ a), print(1", d]],
      ["clmNominalTest", [fit, { scope: ['x)); system("id")'] }]], ["clmScaleTest", [fit, { scope: ["x y"] }]],
      ["nls", ["y ~ a*x), print(1", d, { start: { a: 1 } }]], ["nls", ["y ~ a*x, subset = x > 2", d, { start: { a: 1 } }]], ["getInitial", ["y ~ x), print(1", d]],
      ["simulateLmer", [fit, { reForm: "~ (1|g)) + q(" }]], ["clm", ["y ~ x", d, { scale: "~ x), print(1" }]],
    ];
    for (const [name, args] of cases) expect(rCode(name, args).unsupported[0]?.code, `${name} ${JSON.stringify(args.at(-1))}`).toBe("formula");
  });

  it("keeps an R expression together inside a larger one", () => {
    const rest = ref("1 - alpha"), x = [1.2, 2.3, 3.1, 4.8], y = [2.2, 3.9, 3.3, 4.1];
    expect(rCode("brunnerMunzelTest", [x, y, { confLevel: rest }]).call).toMatch(/alpha = 1 - \(1 - alpha\)\)$/);
    expect(rCode("mcreg", [x, y, { confLevel: rest }]).call).toContain("alpha = 1 - (1 - alpha)");
    expect(rCode("parcsine", [ref("x"), { a: ref("m - s"), b: ref("m + s") }]).call).toBe("pbeta((x - (m - s)) / ((m + s) - (m - s)), 0.5, 0.5)");
    expect(rCode("grad", [ref("function(x, r = 2) sum(x^r)"), [1, 2], { eps: 1e-4 }]).call).toBe("numDeriv::grad(function(x, r = 2) sum(x^r), c(1, 2), method.args = list(eps = 0.0001))");
    expect(rCode("predictRmaMv", [ref("update(fit)"), { robust: ref("rob"), level: 90 }]).call).toBe("predict(rob, level = 90)");
  });

  it("an abbreviated choice is the choice in full, also for what is refused with it", () => {
    expect(refused([0.5, 0.6, 0.1, { type: "equa", power: 0.8, r: 2 }], "epiSsequb")).toBe("different-in-r r");
    expect(refused([ref("r"), "best", { bestPolicy: "om" }], "ciCoords")).toBe("different-in-r bestPolicy");
    expect(refused([[1, 2, 3], [2, 3, 4], { ses: "logo" }], "wilcoxTOST")).toBe("different-in-r ses");
    expect(rCode("rank", [[1, 2, 2], { tiesMethod: "r" }]).notes.map((n) => n.code)).toEqual(["random"]);
  });

  it("labels: an empty string is one of them, but not among numbers; the order is that of rStats.js", () => {
    expect(rCode("kruskalTest", [[1, 2, 3], ["a", "", "B"]]).call).toBe('kruskal.test(c(1, 2, 3), factor(c("a", "", "B"), levels = c("", "B", "a")))');
    expect(rCode("kruskalTest", [[1, 2, 3], [2, "", 1]]).call).toBe("kruskal.test(c(1, 2, 3), factor(c(2, NA, 1)))");
    expect(rCode("naOmit", [{ a: [1, "", null], b: ["x", "", "z"] }]).call).toBe('na.omit(data.frame(a = c(1, NA, NA), b = c("x", NA, "z")))');
    const net = (t: string[]) => rCode("netmeta", [[1, 2, 1.5], [1, 1, 1], [t[0], t[1], t[0]], [t[1], t[2], t[2]], ["s1", "s2", "s3"]]).notes.map((n) => n.code);
    expect(net(["a", "b", "c"])).not.toContain("level-order");
    expect(net(["a", "B", "c"])).toContain("level-order");
  });

  it("always says why there is no code", () => {
    for (const [name, args] of [["anova", []], ["getInitial", ["y ~ SSlogis(x, a, b, c)"]], ["sample", [new Float64Array([5])]], ["merge", [{ id: [1], "row.names": [2] }, { id: [1] }]], ["survreg", ["Surv(t, s) ~ 1", ref("d"), { dist: "t", df: 4, parms: 4 }]]] as const) {
      const { call, unsupported } = rCode(name, [...args]);
      expect([call, unsupported.length], name).toEqual([null, 1]);
    }
  });

  it("says why, for the functions of 1.51.1", () => {
    const fit = ref("fit"), x = [1.2, 2.3, 3.1, 4.8], y = [2.2, 3.9, 3.3, 4.1];
    // R has nothing equivalent
    for (const [name, args] of [["sobelTest", [fit, fit, {}]], ["histPlotData", [x]], ["format", [fit]], ["rCode", ["glm", []]]] as const) expect(refused([...args], name)).toBe("not-in-r");
    // R's result differs whatever the data
    expect(refused([x, y, { lagMax: 1, demean: false }], "ccf")).toBe("different-in-r demean");
    expect(refused([x, { type: "partial", demean: false }], "acf")).toBe("different-in-r demean");
    expect(refused([fit], "free1wayConfint")).toBe("different-in-r test");
    expect(refused([fit, { alternative: "less" }], "free1waySummary")).toBe("different-in-r alternative");
    expect(refused([[3, 5, 2, 8], { type: "p", sizes: 50, confidenceLevel: 0.99 }], "qcc")).toBe("different-in-r confidenceLevel");
    // settings R does not take there
    expect(refused([fit, { reverse: false }], "concordance")).toBe("option reverse");
    expect(refused([fit, { ncontrols: 30 }], "powerRocTest")).toBe("option ncontrols");
    expect(refused([fit, { nFreq: 5, frequency: 4 }], "specAr")).toBe("option frequency");
    expect(refused([[x, y], { sizes: 1 }], "cusum")).toBe("option sizes");
    expect(refused([x, [1, 0, 1, 1], [[1], [2], [3], [5]], { time2: y }], "survreg")).toBe("option time2");
    expect(refused([0.5, { a: 1, b: 1 }], "parcsine")).toBe("value a");
    // what cannot be written: functions of JavaScript, the bytes of a file, results
    expect(refused([[1], (v: number[]) => v[0]! ** 2], "optim").length).toBeGreaterThan(0);
    expect(refused([new Uint8Array([1, 2])], "readSav")).toBe("form");
    expect(refused([ref('"a.xpt"'), { encoding: "SJIS" }], "readXpt")).toBe("option encoding");
    expect(refused([ref('"a.sav"'), { encoding: "auto" }], "readSav")).toBe("not-in-r encoding");
    // options of another style are left out, as rStats.js does
    expect(rCode("classIntervals", [x, 2, { style: "equal", type: 6, iterBase: 5 }]).call).not.toMatch(/type|iter/);
  });

  it("notes for the estimated marginal means, and the names of R", () => {
    const emm = ref("emm");
    const notes = (name: string, ...args: unknown[]): string[] => rCode(name, args).notes.map((n) => n.difference ?? n.option ?? n.code);
    const call = (name: string, ...args: unknown[]): string | null => rCode(name, args).call;
    expect(notes("contrast", emm, "consec")).toEqual(["adjust"]);
    expect(notes("contrast", emm, "consec", { adjust: "holm" })).toEqual([]);
    expect(notes("contrast", emm, "eff", { adjust: "scheffe" })).toEqual(["adjust"]);
    expect(notes("contrast", emm, "consec", { simple: "each", combine: true })).toEqual([]);
    expect(notes("emmSummary", emm)).toEqual(["D0836"]);
    expect(notes("emmSummary", emm, { side: ">" })).toEqual([]);
    expect(notes("emmSummary", emm, { by: null, adjust: "tukey" })).toEqual(["D1634", "by"]);
    expect(notes("emmTest", emm, { joint: true })).toEqual(["D0842", "joint"]);
    expect(notes("emmeans", ref("fit"), "A")).toEqual(["lmerDf"]);
    expect(notes("emmeans", ref("fit"), "A", { df: 10 })).toEqual([]);
    expect(rCode("emmeans", [ref("fit"), "A", { lmerDf: "satterthwaite" }]).packages.sort()).toEqual(["emmeans", "lmerTest"]);
    expect(call("emmeans", ref("fit"), "pairwise ~ A*B | C")).toBe("emmeans::emmeans(fit, pairwise ~ A * B | C)");
    expect(call("emmeans", ref("fit"), "群")).toBe('emmeans::emmeans(fit, "群")');
    expect(call("contrast", emm, "pairwise", { reverse: true })).toBe("pairs(emm, reverse = TRUE)");
    expect(call("emmTest", emm, { side: "<", adjust: "dunnettx" })).toBe('emmeans::test(emm, adjust = "dunnettx", side = "<")');
    expect(call("regrid", emm, { transform: "identity" })).toBe('emmeans::regrid(emm, transform = "response")');
    expect(call("pairs", emm, { by: null })).toBe("pairs(emm, by = NULL)");
  });

  it("says why, for the mixed models", () => {
    const fit = ref("fit");
    const why = (name: string, ...args: unknown[]): string => {
      const { call, unsupported } = rCode(name, args);
      expect(call).toBeNull();
      return `${unsupported[0]!.code} ${unsupported[0]!.option ?? ""}`.trim();
    };
    const f = "y ~ x + (1 | g)";
    expect(why("lmer", "y ~ x", ref("d"))).toBe("formula");
    expect(why("lmer", f, ref("d"), { subset: [0.5] })).toBe("value subset");
    expect(why("lmer", f, ref("d"), { control: ref("ctrl") })).toBe("value control");
    expect(why("lmer", f, ref("d"), { control: { tolPwrss: 1e-9 } })).toBe("option control.tolPwrss");
    expect(why("lmer", f, ref("d"), { control: { "check.rankX": 1 } })).toBe("value control.check.rankX");
    expect(why("glmer", f, ref("d"))).toBe("value family");
    expect(why("glmer", f, ref("d"), { family: "quasipoisson" })).toBe("value family");
    expect(why("glmer", f, ref("d"), { family: "Gamma", nAGQ: 5 })).toBe("different-in-r nAGQ");
    expect(why("glmer", f, ref("d"), { family: "poisson", nAGQ: 1.5 })).toBe("value nAGQ");
    expect(why("lmerAnova", fit, { refit: false })).toBe("option refit");
    expect(why("lmerAnova", [fit, fit], { type: "II" })).toBe("option type");
    expect(why("lmerAnova", [fit])).toBe("form");
    expect(why("glmerAnova", fit, { names: ["a"] })).toBe("option names");
    expect(why("lmerContest", fit, [[0, 1]], { joint: false, rhs: [1] })).toBe("value rhs");
    expect(why("lmerContest", fit, [])).toBe("form");
    expect(why("lmerStep", fit, { alphaFixed: 2 })).toBe("value alphaFixed");
    expect(why("lmerPredict", fit, { newoffset: [1] })).toBe("option newoffset");
    expect(why("lmerPredict", fit, { seFit: true, reForm: "~(1 | g)" })).toBe("different-in-r seFit");
    expect(why("lmerPredict", fit, { seFit: true, randomOnly: true })).toBe("different-in-r seFit");
    expect(why("glmerPredict", fit, { randomOnly: true, reForm: "~ 0" })).toBe("different-in-r randomOnly");
    expect(why("glmerPredict", fit, { reForm: "(1 | g)" })).toBe("value reForm");
    for (const name of ["confintLmer", "confintGlmer"]) {
      expect(why(name, fit)).toBe("different-in-r method");
      expect(why(name, fit, { method: "profile" })).toBe("different-in-r method");
      expect(why(name, fit, { method: "Wald", parm: 1.5 })).toBe("value parm");
    }
  });

  it("notes for the mixed models, and R expressions for their arguments", () => {
    const of = (name: string, ...args: unknown[]): (string | undefined)[] => rCode(name, args).notes.map((n) => n.difference ?? n.option ?? n.code);
    const fit = ref("fit");
    const lmer = rCode("lmer", ["y ~ A + x + (x | g)", ref("d"), { levels: { A: ["b", "a"] }, weights: "w" }]);
    expect(lmer.setup).toEqual(['d$A <- factor(d$A, levels = c("b", "a"))']);
    expect(lmer.packages).toEqual(["lme4", "lmerTest"]);
    expect(lmer.call).toBe('lmerTest::lmer(y ~ A + x + (x | g), data = d, weights = w, control = lme4::lmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-10, maxfun = 1e5)))');
    expect(lmer.notes.find((n) => n.code === "level-order")?.variables).toEqual(["x"]); // (not the grouping factor)
    expect(of("glmer", "z ~ (1 | g)", ref("d"), { family: "binomial", nAGQ: 5, levels: { z: ["n", "y"] } })).toEqual(["D0557", "D0555"]);
    expect(rCode("glmer", ["z ~ (1 | g)", ref("d"), { family: ref("poisson"), start: ref("s") }]).call).toContain("family = poisson, start = s, control = ");
    expect(of("lmerSummary", fit, { ddf: "Kenward-Roger" })).toEqual(["D1570"]);
    expect(rCode("lmerSummary", [fit, { ddf: "Kenward-Roger" }]).packages).toEqual(["lmerTest", "pbkrtest"]);
    expect(of("lmerPredict", fit, { seFit: true })).toEqual(["D0565"]);
    expect(of("lmerPredict", fit, { seFit: true, reForm: false })).toEqual([]);
    expect(of("lmerPredict", fit, { newdata: { x: [1] } })).toContain("D0565");
    expect(of("confintLmer", fit, { method: "boot" })).toEqual(["seed", "D1568"]);
    expect(of("confintGlmer", fit, { method: "boot", seed: 1 })).toEqual(["seed", "D1051"]);
    expect(rCode("lmerContest", [fit, ref("L"), { rhs: ref("r") }]).call).toBe("lmerTest::contest(fit, L = L, rhs = r)");
  });

  it("notes what the code does not show", () => {
    const codes = (args: unknown[]): string[] => rCode("glm", args).notes.map((n) => n.difference ?? n.code);
    expect(codes(["y ~ g + log(x)", data, { family: "binomial" }])).toEqual(["D0450", "string-response", "D0104", "D0087"]);
    expect(rCode("glm", ["y ~ g + log(x)", data]).notes[0]!.variables).toEqual(["g"]);
    expect(codes(["y ~ g", data, { levels: { g: ["b", "a"] } }])).toEqual([]);
    expect(codes(["y ~ g", { y: [1, 2, 3], g: ["b", "a", "b"] }])).toEqual([]);
    expect(codes(["y ~ log(x)", data, { weights: "w" }])).toEqual(["D0101"]);
    expect(codes(["y ~ log(x)", data, { family: { family: "quasi", link: "logit", variance: "mu(1-mu)" } }])).toEqual(["D0087"]);
    expect(codes(["y ~ log(x)", data, { link: "log" }])).toEqual(["D0087"]);
  });

  describe("what R would read as something else", () => {
    const fit = ref("fit"), d = ref("d");
    const refused = (name: string, ...args: unknown[]): string => {
      const { call, unsupported } = rCode(name, args);
      expect(call).toBeNull();
      return unsupported[0]!.code;
    };

    it("a string is never code: reForm", () => {
      for (const reForm of ["~0); INJECTED <<- 1; (1", "~0 # x", "~(1 | g)\n; x"]) {
        for (const name of ["lmerPredict", "glmerPredict"]) expect(refused(name, fit, { reForm })).toBe("formula");
      }
      expect(rCode("lmerPredict", [fit, { reForm: " ~\u00a0(1 | g)" }]).call).toBe("predict(fit, re.form = ~ (1 | g))");
    });

    it.each(["TRUE", "FALSE", "NULL", "NA", "NaN", "Inf", "if", "in", "function", "..1"])("the reserved word %s as a column of a formula", (word) => {
      expect(refused("glm", `y ~ x + ${word}`, d)).toBe("formula");
      expect(refused("glm", `y ~ x + ${word}`, { y: [1, 2], x: [1, 3], [word]: [2, 1] })).toBe("formula");
      expect(refused("lmer", `y ~ x + (1 | ${word})`, d)).toBe("formula");
      expect(refused("rma", [1, 2], [1, 1], { mods: `~ ${word}`, data: d })).toBe("formula");
      expect(refused("emmeans", fit, `~ ${word}`)).toBe("formula");
      expect(refused("emmeans", fit, "g", { covReduce: { x: `x ~ ${word}` } })).toBe("formula");
    });

    it("a call among the groups whose variable is not in the model frame", () => {
      expect(refused("lmer", "y ~ x + (1 | factor(n))", d)).toBe("different-in-r");
      expect(refused("lmer", "y ~ x + I(n^2) + (1 | factor(n))", d)).toBe("different-in-r");
      expect(rCode("lmer", ["y ~ x + n + (1 | factor(n))", d]).call).toContain("(1 | factor(n))");
    });

    it("characters that R's parser refuses", () => {
      expect(rCode("glm", ["y ~\u00a0x", d]).call).toBe("glm(y ~ x, data = d)");
      expect(rCode("metagen", [ref("te"), ref("se"), { studlab: ["a\u202eb", "c\u2066"] }]).call).toContain('studlab = c("a\\u202eb", "c\\u2066")');
      expect(refused("glm", "y ~ x", d, { weights: "w\u0001" })).toBe("value");
      expect(refused("glm", "y ~ x", d, { weights: "w\u202e" })).toBe("value");
      expect(refused("glm", "y ~ x", d, { weights: "..1" })).toBe("value");
    });

    it("an empty array, positions below 0, columns of unequal lengths or mixed values", () => {
      expect(refused("coefci", fit, { parm: [] })).toBe("value");
      expect(refused("lsMeans", fit, { which: [] })).toBe("value");
      expect(refused("confintLmer", fit, { method: "Wald", parm: [] })).toBe("value");
      expect(refused("confintLmer", fit, { method: "Wald", parm: -1 })).toBe("value");
      expect(refused("glmPredict", fit, { newdata: { x: [] } })).toBe("value");
      expect(refused("glmPredict", fit, { newdata: { x: [1, 2], z: [1] } })).toBe("value");
      expect(refused("glm", "y ~ x", { y: [1, 2, 3], x: [1, 2] })).toBe("value");
      expect(refused("glm", "y ~ x", { y: [1, 2, 3], x: ["a", 1, "b"] })).toBe("value");
    });

    it("an expression of several names in the tolerance", () => {
      expect(rCode("metacont", [ref("N - nC"), ref("m1"), ref("s1"), ref("d$n"), ref("m2"), ref("s2")]).call).toContain("median(s1^2 / (N - nC) + s2^2 / d$n, na.rm = TRUE)");
    });

    it("values that are no strings, and names that are numbers", () => {
      for (const naAction of [Object.create(null), [Symbol("a")], 1]) expect(refused("glm", "y ~ x", d, { naAction })).toBe("value");
      expect(refused("emmeans", fit, "g", { covKeep: "x" })).toBe("value");
      expect(refused("emmeans", fit, "g", { covKeep: ["4"] })).toBe("different-in-r");
      expect(rCode("emmeans", [fit, "g", { covKeep: ["x", 3] }]).call).toBe('emmeans::emmeans(fit, "g", cov.keep = c("x", "3"))');
    });

    it("notes: columns given by ref, new data, tau2Max, a variable of the setup", () => {
      const notes = (name: string, ...args: unknown[]): string[] => rCode(name, args).notes.map((n) => [n.code, n.option, ...(n.variables ?? [])].filter((v) => v !== undefined).join(" "));
      const columns = { y: ref("d$y"), g: ref("d$g") };
      expect(notes("glm", "y ~ g", columns)).toEqual(["level-order g"]);
      expect(notes("glm", "y ~ g", columns, { levels: { g: ["b", "a"] } })).toEqual([]);
      expect(notes("glm", "y ~ g", columns, { family: "binomial" }).slice(0, 2)).toEqual(["level-order g", "string-response y"]);
      expect(notes("glmPredict", fit, { newdata: { b: ["TRUE", "FALSE"], g: ["a", "b"] } })).toContain("factor-column newdata b");
      expect(notes("rma", [1, 2, 3], [1, 1, 1], { method: "PM", control: { tau2Max: 9 } })).toContain("different-in-r control.tau2Max");
      expect(notes("metareg", fit, [1, 2, 3])).toContain("overwrites moderators");
      expect(notes("metareg", fit, ref("x"))).not.toContain("overwrites moderators");
    });
  });

  it("ref: an expression as it is, also from a copy; not an empty one", () => {
    expect(rCode("glm", ["y ~ log(x)", JSON.parse(JSON.stringify(ref("subset(d, x > 1)")))]).call).toBe("glm(y ~ log(x), data = subset(d, x > 1))");
    expect(() => ref(" ")).toThrow(TypeError);
  });
});
