// The misses of measure.ts, by rmaMv's own likelihood at the certified point, and the fit started from there
import { readFileSync, writeFileSync } from "node:fs";
import { rmaMv } from "../../src/entries/tests.js";
const kept: unknown[] = [];
for (const f of process.argv.slice(3)) for (const e of JSON.parse(readFileSync(f, "utf8")).filter((r: any) => r.best > r.ll + 2e-3)) {
  const { a, b, y, v } = e.data, o = { random: ["~ 1 | a", "~ 1 | b", "~ 1 | w"], data: { a, b, w: a.map((_: string, i: number) => `r${i}`) } };
  const ll = (more: object): any => { const r = rmaMv(y, v, { ...o, ...more } as never); return [r["fit.stats"].REML.ll, r.beta?.[0] ?? (r as any).b?.[0], r.se?.[0], r.sigma2]; };
  const own = ll({}), fixed = ll({ sigma2: e.at }), from = ll({ control: { "sigma2.init": e.at } });
  console.log(JSON.stringify({ own, fixed, from })); kept.push({ ...e.data, fitted: own, certified: from });
}
writeFileSync(process.argv[2]!, JSON.stringify(kept));
