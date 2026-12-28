// node again.mjs <in.json> <out.json>: the trial again on the series of compare.mjs, whose values of 1.51.1 stay
import { readFileSync, writeFileSync } from "node:fs";
import { COARSE, FINE, profileFit } from "./profile.ts";
const f = (v: { lik: number } | null): number | null => (v && Number.isFinite(v.lik) ? -v.lik / 2 : null);
const set = process.argv[4] === "coarse" ? COARSE : FINE;
const rows = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as any[];
for (const e of rows) {
  const y = e.y.map((v: number | null) => v ?? NaN), t0 = performance.now(), b = profileFit(y, e.spec, set);
  e.ms[1] = performance.now() - t0; e.dense = Math.max(e.dense ?? -Infinity, e.trial ?? -Infinity); e.trial = f(b); e.par[1] = b?.par;
}
writeFileSync(process.argv[3]!, JSON.stringify(rows));
