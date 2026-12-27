// rCode (src/rcode): the R code it gives was run in R (oracle/r-code.R), and the values are those of rStats.js. No R
// here: the file of the cases that R ran is made again and compared by its MD5, so a change of the code that is not
// run in R fails.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { coefci, glm, glmAnova, glmPredict, glmResiduals, glmSummary, type GlmFormulaResult } from "../src/entries/tests.js";
import { rCode, ref, type RRef } from "../src/entries/r-code.js";
import { R_CODE_FUNCTIONS } from "../src/rcode/index.js";
import { R_CODE_CASES, type RCodeCase, rCodeCasesFile, ROUND_TRIP } from "./helpers/rCodeCases.js";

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
}
const fixture = JSON.parse(read("test/fixtures/r-code.json")) as {
  cases_md5: string;
  round_trip: { numbers: string[]; strings: string[] };
  cases: { id: string; warnings: string[]; value: Value & MethodValue }[];
};

/** Equal to `tolerance` relative to the largest value of the vector, missing values in the same places */
function expectClose(got: readonly number[], expected: readonly string[], tolerance: number, what: string): void {
  const want = expected.map((s) => (s === "NA" ? NaN : Number(s)));
  expect(got.length, `${what}: length`).toBe(want.length);
  const scale = Math.max(...want.filter(Number.isFinite).map(Math.abs));
  want.forEach((w, i) => {
    const g = got[i]!;
    if (!Number.isFinite(w)) expect(g, `${what}[${i}]`).toBe(w);
    else expect(Math.abs(g - w) / scale, `${what}[${i}]: ${g}, R ${w}`).toBeLessThan(tolerance);
  });
}

/** The arguments with every ref("name") replaced by the fit or the frame of that name */
function resolved({ args, fits = {}, frames = {} }: RCodeCase): unknown[] {
  const objects: Record<string, unknown> = {
    ...frames,
    ...Object.fromEntries(Object.entries(fits).map(([name, [formula, options]]) => [name, glm(formula, frames.data!, options)])),
  };
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (typeof v !== "object" || v === null) return v;
    if ((v as RRef).kind === "r-expression") return objects[(v as RRef).text];
    return Object.fromEntries(Object.entries(v).map(([k, w]) => [k, walk(w)]));
  };
  return walk(args) as unknown[];
}

const isGlm = (c: RCodeCase): boolean => c.fn === "glm";

describe("rCode against R", () => {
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

  it.each(R_CODE_CASES.filter((c) => !isGlm(c)).map((c) => [c.id, c] as const))("%s", (id, c) => {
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

  it("numbers and strings read back in R as the same values", () => {
    fixture.round_trip.numbers.forEach((s, i) => expect(Object.is(Number(s), ROUND_TRIP.numbers[i]), `${s}: ${ROUND_TRIP.numbers[i]}`).toBe(true));
    expect(fixture.round_trip.strings).toEqual(ROUND_TRIP.strings.map((s) => Buffer.from(s, "utf8").toString("hex")));
  });
});

describe("the table of rCode", () => {
  it("knows every option of its functions, and has a case in R for each one it writes", () => {
    const dir = mkdtempSync(join(tmpdir(), "r-code-"));
    try {
      const file = join(dir, "table.json");
      execFileSync(process.execPath, [join(root, "scripts/option-keys.mjs"), "--table", file], { cwd: root, stdio: "pipe" });
      const table = JSON.parse(readFileSync(file, "utf8")) as {
        functions: { name: string; byPosition: Record<string, { keys: string[]; nested?: Record<string, string[]> }> }[];
      };
      for (const [name, { options, arity }] of Object.entries(R_CODE_FUNCTIONS)) {
        const { keys, nested = {} } = table.functions.find((f) => f.name === name)!.byPosition[arity - 1]!;
        const known = [...keys, ...Object.entries(nested).flatMap(([path, inner]) => inner.map((k) => `${path}.${k}`))];
        expect(Object.keys(options).sort()).toEqual(known.sort());

        const used = new Set<string>();
        const collect = (o: unknown, path: string): void => {
          if (typeof o !== "object" || o === null || Array.isArray(o)) return;
          for (const [k, v] of Object.entries(o)) {
            used.add(path + k);
            collect(v, `${path}${k}.`);
          }
        };
        for (const c of R_CODE_CASES) if (c.fn === name) collect(c.args[arity - 1], "");
        const written = Object.keys(options).filter((k) => options[k] === "written");
        expect(written.filter((k) => !used.has(k)), `options of ${name} without a case`).toEqual([]);
      }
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
    expect(refused([], "lm")).toBe("function");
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
    expect(refused([fit, { vcov: [[1]] }], "coefci")).toBe("option vcov");
    expect(refused([fit, { parm: [0, "age"] }], "coefci")).toBe("value parm");
    expect(refused([fit, { parm: -1 }], "coefci")).toBe("value parm");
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

  it("ref: an expression as it is, also from a copy; not an empty one", () => {
    expect(rCode("glm", ["y ~ log(x)", JSON.parse(JSON.stringify(ref("subset(d, x > 1)")))]).call).toBe("glm(y ~ log(x), data = subset(d, x > 1))");
    expect(() => ref(" ")).toThrow(TypeError);
  });
});
