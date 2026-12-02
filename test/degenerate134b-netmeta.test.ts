// netmeta and its functions on degenerate networks against R (1.34.0, X3b; experiments/degenerate134b-netmeta.R,
// experiments/check134-X3b-log.md): a tree (Q with 0 df), two treatments, equal effects, a loop, a disconnected
// network, a standard error of 0; netsplit without indirect evidence; netrank of two treatments; decompDesign of a
// tree; netconnection of one comparison; pairwise with no events or a standard deviation of 0.
import { describe, it } from "vitest";
import { decompDesign, netconnection, netmeta, netrank, netsplit, pairwise, type NetmetaResult, type TreatmentMatrix } from "../src/meta/netmeta.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134b-netmeta";
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
/** A treatment matrix as R's as.vector (by columns). */
const cm = (m: TreatmentMatrix): number[] => m.values[0]!.flatMap((_, j) => m.values.map((r) => r[j]!));
type Net = [number[], number[], string[], string[], string[]];
const nw = (n: Net): NetmetaResult => netmeta(...n, { referenceGroup: "A" });
const nv = (f: NetmetaResult): Fields => ({
  TE_common: cm(f["TE.common"]), seTE_common: cm(f["seTE.common"]), TE_random: cm(f["TE.random"]), seTE_random: cm(f["seTE.random"]),
  Q: f.Q, df_Q: f["df.Q"], pval_Q: f["pval.Q"], tau2: f.tau2, I2: f.I2, lower_I2: f["lower.I2"], upper_I2: f["upper.I2"],
  lower_predict: cm(f["lower.predict"]), upper_predict: cm(f["upper.predict"]), warnings: f.warnings,
});
const TREE: Net = [[0.2, 0.5, 0.3], [0.1, 0.2, 0.15], ["A", "A", "B"], ["B", "C", "D"], ["s1", "s2", "s3"]];
const LOOP: Net = [[0.2, 0.5, 0.4], [0.1, 0.2, 0.15], ["A", "A", "B"], ["B", "C", "C"], ["s1", "s2", "s3"]];
const EQUAL: Net = [[0.2, 0.2, 0.5, 0.5], [0.1, 0.2, 0.15, 0.1], ["A", "A", "A", "A"], ["B", "B", "C", "C"], ["s1", "s2", "s3", "s4"]];
const TWO: Net = [[0.3], [0.1], ["A"], ["B"], ["s1"]];
const TWO_STUDIES: Net = [[0.3, 0.3], [0.1, 0.2], ["A", "A"], ["B", "B"], ["s1", "s2"]];
add("netmeta.tree", () => nv(nw(TREE)));
add("netmeta.two", () => nv(nw(TWO)));
add("netmeta.two_studies", () => nv(nw(TWO_STUDIES)));
add("netmeta.equal", () => nv(nw(EQUAL)));
add("netmeta.loop", () => nv(nw(LOOP)));
add("netmeta.consistent_loop", () => nv(nw([[0.2, 0.5, 0.3], [0.1, 0.2, 0.15], ["A", "A", "B"], ["B", "C", "C"], ["s1", "s2", "s3"]])));
add("netmeta.disconnected", () => nv(nw([[0.2, 0.5], [0.1, 0.2], ["A", "C"], ["B", "D"], ["s1", "s2"]])));
add("netmeta.se0", () => nv(nw([[0.2, 0.5, 0.4], [0, 0.2, 0.15], ["A", "A", "B"], ["B", "C", "C"], ["s1", "s2", "s3"]])));

const nsAll = (n: Net): Fields => {
  const s = netsplit(nw(n));
  const o: Fields = { prop_common: s["prop.common"], warnings: s.warnings };
  for (const part of ["direct.random", "indirect.random", "compare.random", "direct.common", "indirect.common"] as const) {
    for (const f of ["TE", "seTE", "z", "p"] as const) o[`${part.replace(".", "_")}_${f}`] = s[part][f];
  }
  return o;
};
add("netsplit.tree", () => nsAll(TREE));
add("netsplit.loop", () => nsAll(LOOP));
add("netsplit.two_studies", () => nsAll(TWO_STUDIES));

const rank = (f: NetmetaResult, random: boolean): number[] => { const p = netrank(f, { random }); return f.trts.map((t) => p[t]!); };
add("netrank.two", () => ({ P_common: rank(nw(TWO), false), warnings: [] }));
add("netrank.zero_effect", () => ({ P_common: rank(nw([[0, 0], [0.1, 0.2], ["A", "A"], ["B", "C"], ["s1", "s2"]]), false), warnings: [] }));
add("netrank.tree", () => ({ P_random: rank(nw(TREE), true), warnings: [] }));

const dv = (n: Net): Fields => { const q = decompDesign(nw(n))["Q.decomp"]; return { Q: q.Q, df: q.df, pval: q.pval, warnings: [] }; };
add("decomp.tree", () => dv(TREE), { tol: 1e-9 });
add("decomp.loop", () => dv(LOOP), { tol: 1e-9 });
add("decomp.equal", () => dv(EQUAL), { tol: 1e-9 });

const ncv = (t1: string[], t2: string[], st: string[]): Fields => {
  const c = netconnection(t1, t2, st);
  return { n_subnets: c["n.subnets"], k: c.k, n: c.n, D: cm(c.D), warnings: [] };
};
add("netconnection.one", () => ncv(["A"], ["B"], ["s1"]));
add("netconnection.disconnected", () => ncv(["A", "C"], ["B", "D"], ["s1", "s2"]));

const pwv = (data: Parameters<typeof pairwise>[0], sm: "OR" | "RR" | "RD" | "MD"): Fields => {
  const p = pairwise(data, { sm });
  return { TE: p.TE, seTE: p.seTE, warnings: (p as { warnings?: string[] }).warnings ?? [] };
};
const P = { treat: ["A", "B"], studlab: ["p1", "p1"], n: [20, 20] };
add("pairwise.zero_arm", () => pwv({ ...P, event: [0, 5] }, "OR"));
add("pairwise.zero_both", () => pwv({ ...P, event: [0, 0] }, "OR"));
add("pairwise.all_both", () => pwv({ ...P, event: [20, 20] }, "RR"));
add("pairwise.zero_rd", () => pwv({ ...P, event: [0, 0] }, "RD"));
add("pairwise.sd0", () => pwv({ ...P, mean: [5, 4], sd: [0, 0] }, "MD"));

const KNOWN: Record<string, string> = {
  "pairwise.all_both":
    "a risk ratio of two arms with only events: R's standard error 0.0494 (its correction of the all-event arms, not found from the output of one case), rStats.js 0 (reported, X3b)",
};

describe("netmeta on degenerate networks against R (experiments/degenerate134b-netmeta.R)", () => {
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
