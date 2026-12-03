// Profile intervals of glmer fits with nAGQ > 1 (1.35.0) against R's default profile (oracle/mixedprofileagq.R).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { confintGlmer, type MixedConfintOptions } from "../src/models/mixedConfint.js";
import { glmer, type GlmerResult } from "../src/models/glmer.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { qnorm } from "../src/distributions/normal.js";
import { num } from "./helpers/fixture.js";

interface AgqCall {
  opts: { level?: number; parm?: string | number | (string | number)[]; signames?: boolean };
  warnings: string[];
  error?: string;
  value?: { rowNames: string[]; lower: string[]; upper: string[] };
}
interface AgqCase {
  id: string;
  formula: string;
  family: "binomial" | "poisson";
  nAGQ: number;
  data: Record<string, string[]>;
  theta: string[];
  fixef: string[];
  stdError: string[];
  calls: AgqCall[];
}
const fixture = JSON.parse(readFileSync(new URL("./fixtures/mixedProfileAgq.json", import.meta.url), "utf8")) as { cases: AgqCase[] };

function dataOf(c: AgqCase): DataFrame {
  const out: DataFrame = {};
  for (const [name, values] of Object.entries(c.data)) {
    out[name] = name === "herd" || name === "g" || name === "period" ? values : values.map(num);
  }
  return out;
}

/** The fit with R's estimates: the profile is centred at R's (θ̂, β̂), as R's is; the deviance is rStats.js's. */
function referenceFit(c: AgqCase): GlmerResult {
  const fit = glmer(c.formula, dataOf(c), {
    family: c.family,
    nAGQ: c.nAGQ,
    ...(c.data.period === undefined ? {} : { levels: { period: ["1", "2", "3", "4"] } }),
  });
  fit.fixef = c.fixef.map(num);
  fit.coefTable.stdError = c.stdError.map(num);
  fit.varCorr[0]!.sd = [num(c.theta[0]!)];
  return fit;
}

// NEW-mixed-1 (R inaccurate): R's endpoints are interpolated in its profile table; rStats.js's are the roots of the
// signed likelihood root to 2e-10. The differences (up to 1.7e-4 relative, also for nAGQ = 1) are R's: offset refits in
// R with a tight bobyqa give ζ = 1.96019 at R's period2 upper endpoint of cbpp (nAGQ = 1) and 1.95995 at rStats.js's,
// −1.960003 / 1.959937 at R's x endpoints of the nAGQ = 3 Bernoulli fit and −1.9599626 / 1.9599631 at rStats.js's
// (experiments/feat135-mixed-agq-probe1.txt, probe2.txt). The test below checks rStats.js's ζ independently.
const TOLERANCE = 2e-4;

describe("confintGlmer: profile intervals with nAGQ > 1", () => {
  for (const c of fixture.cases) {
    it(`${c.id} (nAGQ = ${c.nAGQ})`, () => {
      const fit = referenceFit(c);
      const mismatches: string[] = [];
      for (const call of c.calls) {
        const got = confintGlmer(fit, call.opts as MixedConfintOptions);
        const r = call.value!;
        expect(got.names).toEqual(r.rowNames);
        for (let i = 0; i < r.rowNames.length; i++) {
          for (const [side, a, e] of [["lower", got.lower[i]!, num(r.lower[i]!)], ["upper", got.upper[i]!, num(r.upper[i]!)]] as const) {
            const rel = Math.abs(a - e) / Math.max(1e-300, Math.abs(e));
            if (!(rel <= TOLERANCE)) mismatches.push(`${JSON.stringify(call.opts)} ${r.rowNames[i]} ${side}: R ${e}, got ${a} (rel ${rel.toExponential(2)})`);
          }
        }
      }
      expect(mismatches, mismatches.join("\n")).toEqual([]);
    }, 300_000);
  }
});

describe("confintGlmer: ζ at the profile endpoints by offset refits", () => {
  // The fixed effect held at an endpoint by an offset, the other parameters refitted by glmer (another code path than
  // the profile's minimisation; both exact optima): the likelihood-ratio root must be ±z. (R's offset refits of the
  // Laplace fit are off by 1.5e-5 in ζ at both rStats.js's endpoint and R's: lme4's Laplace deviance is not evaluated
  // at the exact mode, D0555; experiments/feat135-mixed-agq-probe3.txt)
  const z = qnorm(0.975) as number;
  const cases: [string, string, (d: DataFrame) => number[], string][] = [
    ["bernoulli-agq3", "x", (d) => d.x as number[], "y ~ 1 + (1 | g)"],
    ["poisson-agq7", "x", (d) => d.x as number[], "y ~ 1 + (1 | g)"],
    ["cbpp-laplace", "period2", (d) => (d.period as string[]).map((p) => (p === "2" ? 1 : 0)), "cbind(incidence, failures) ~ p3 + p4 + (1 | herd)"],
    ["cbpp-agq5", "period2", (d) => (d.period as string[]).map((p) => (p === "2" ? 1 : 0)), "cbind(incidence, failures) ~ p3 + p4 + (1 | herd)"],
  ];
  for (const [id, name, column, reduced] of cases) {
    it(`${id}: ${name}`, () => {
      const c = fixture.cases.find((k) => k.id === id)!;
      const data = dataOf(c);
      data.p3 = (data.period as string[] | undefined)?.map((p) => (p === "3" ? 1 : 0)) ?? [];
      data.p4 = (data.period as string[] | undefined)?.map((p) => (p === "4" ? 1 : 0)) ?? [];
      const options = { family: c.family, nAGQ: c.nAGQ, ...(c.data.period === undefined ? {} : { levels: { period: ["1", "2", "3", "4"] } }) };
      const fit = glmer(c.formula, data, options);
      const ci = confintGlmer(fit, { parm: name });
      const at = fit.fixefNames.indexOf(name);
      const col = column(data);
      for (const [endpoint, sign] of [[ci.lower[0]!, -1], [ci.upper[0]!, 1]] as const) {
        const held = glmer(reduced, data, { family: c.family, nAGQ: c.nAGQ, offset: col.map((v) => v * endpoint) });
        const zeta = Math.sign(endpoint - fit.fixef[at]!) * Math.sqrt(-2 * held.logLik + 2 * fit.logLik);
        expect(Math.abs(zeta - sign * z)).toBeLessThan(1e-8);
      }
    }, 120_000);
  }
});
