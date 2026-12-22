// A1 item 7, D0135: the Heywood cases of fuzz1351-tests-omega (rStats.js's smallest u2 below 0.006, R without error or
// warning); prints the first few cases' correlation matrices, rStats.js's and R's u2 (for 03-omega-kkt.R)
import { omega } from "../../../src/entries/tests.js";
import { cor } from "../../../src/index.js";
import { cases, nums } from "../../w147/w3/fx.mjs";
const matrix = (v: unknown): number[][] => (v as unknown[]).map((r) => nums(r));
const out: unknown[] = [];
cases("fuzz1351-tests-omega").forEach((c, i) => {
  if (c.r.error !== undefined || c.r.warnings.length > 0) return;
  const x = c.input.x === null || c.input.x === undefined ? null : matrix(c.input.x);
  const o: Record<string, unknown> = {};
  if (c.opts.nfactors !== undefined) o.nfactors = c.opts.nfactors;
  if (c.opts.covmat !== undefined) o.covmat = matrix(c.opts.covmat);
  let r;
  try { r = omega(x, o); } catch { return; }
  const k = r.slNames.indexOf("u2");
  const u2 = r.sl.map((row) => row[k]!);
  if (Math.min(...u2) >= 0.006) return;
  const R = o.covmat !== undefined ? o.covmat as number[][] : cor(x!, undefined, { use: "pairwise.complete.obs" }) as number[][];
  const rv = c.r.value as Record<string, unknown>;
  out.push({ index: i, nfactors: c.opts.nfactors ?? 3, R, u2, omegaH: r.omegaH, rOmegaH: rv.omegaH });
});
console.log(JSON.stringify({ count: out.length, cases: out.slice(0, 4) }));
