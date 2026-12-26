// survfit's option cluster against r3.json (R): the largest relative differences
import { readFileSync } from "node:fs";
import { survfit } from "../../src/entries/tests.js";
const here = new URL(".", import.meta.url).pathname;
const [head, ...lines] = readFileSync(here + "data.csv", "utf8").trim().split("\n").map((l) => l.split(","));
const num = (k: string) => lines.map((l) => Number(l[head!.indexOf(k)]));
const r = JSON.parse(readFileSync(here + "r3.json", "utf8"));
const months = num("months"), died = num("died"), treat = num("treat"), L = r.long;
const kna = r.k.slice(); kna[3] = NaN; kna[89] = NaN;
const g = { group: treat };
const calls: Record<string, () => any> = {
  one: () => survfit(months, died, { cluster: r.k }), two: () => survfit(months, died, { ...g, cluster: r.k }), name: () => survfit(months, died, { ...g, cluster: r.k.map((k: number) => "c" + k) }),
  tied: () => survfit(r.m5, died, { ...g, cluster: r.k }), weighted: () => survfit(months, died, { ...g, cluster: r.k, weights: r.w }),
  ctype2: () => survfit(r.m5, died, { ...g, cluster: r.k, ctype: 2 }), stype2: () => survfit(r.m5, died, { ...g, cluster: r.k, stype: 2 }),
  stype2ctype2: () => survfit(r.m5, died, { ...g, cluster: r.k, stype: 2, ctype: 2 }), plain: () => survfit(months, died, { ...g, cluster: r.k, confType: "plain" }),
  pairs: () => survfit(months, died, { ...g, cluster: r.pair }), robust: () => survfit(months, died, { ...g, robust: true }), missing: () => survfit(months, died, { ...g, cluster: kna }),
  single: () => survfit(months, died, { cluster: months.map(() => 1) }),
  counting: () => survfit(L.months, L.died, { start: L.tstart, id: L.id, cluster: L.k, group: L.treat }), countingNoId: () => survfit(L.months, L.died, { start: L.tstart, cluster: L.k, group: L.treat }),
  formula: () => survfit("Surv(months, died) ~ treat", { months, died, treat, k: r.k }, { cluster: "k" }),
  robustFALSE: () => survfit(months, died, { ...g, cluster: r.k, robust: false }),
};
for (const [k, f] of Object.entries(calls)) {
  const R = r[k === "formula" ? "two" : k];
  let fit; try { fit = f(); } catch (e) { console.log(k, "ERROR", (e as Error).message, "| R:", R.error ?? "value", R.warnings); continue; }
  if (R.error) { console.log(k, "R error", R.error); continue; }
  const v = R.value, out = [];
  for (const [a, b, name] of [[fit.time, v.time, "time"], [fit.surv, v.surv, "surv"], [fit.stdErr, v.se, "se"], [fit.stdChaz, v.seh, "seh"], [fit.lower, v.lower, "lower"], [fit.upper, v.upper, "upper"], [fit.table.table.flat(), v.table.flat(), "table"]] as any) {
    if (a.length !== b.length) { out.push(`${name} length ${a.length} ${b.length}`); continue; }
    let worst = 0; a.forEach((q: number, i: number) => { const z = Number(b[i]); if (Number.isNaN(z) && Number.isNaN(q)) return; const d = Math.abs(q - z) / Math.max(1e-12, Math.abs(z)); if (!(d <= worst)) worst = d; });
    out.push(`${name} ${worst.toExponential(1)}`);
  }
  console.log(k, out.join(" "), R.warnings.length ? R.warnings : "");
}
