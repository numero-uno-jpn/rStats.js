// Data far from 0 against their spread: the same data plus an exact offset give the same statistics.
//   node compare.mjs write cases.json      the cases (data on a grid of 2^-12 plus an offset)
//   Rscript fits.R < cases.json > r.json       R on the offset data (far) and on the data less the offset (home)
//   node compare.mjs check cases.json r.json old.mjs new.mjs
import { readFileSync, writeFileSync } from "node:fs";
const [mode, casesPath, rPath, ...libs] = process.argv.slice(2);
if (mode === "write") {
  let s = 20261226; const u = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const cases = [];
  for (const e of [0, 14, 17, 20, 24, 27, 30, 34]) for (let k = 0; k < 40; k++) {
    const groups = Array.from({ length: 2 + (k % 3) }, (_, i) => Array.from({ length: 4 + Math.floor(u() * 6) }, () => Math.round((i * u() + 3 * u()) * 4096) / 4096));
    cases.push({ e, offset: e === 0 ? 0 : 2 ** e, groups });
  }
  writeFileSync(casesPath, JSON.stringify(cases));
} else {
  const cases = JSON.parse(readFileSync(casesPath)), r = JSON.parse(readFileSync(rPath));
  const rel = (a, b) => (a === b ? 0 : Math.abs(a - b) / Math.max(1e-3, Math.abs(b)));
  const calls = {
    oneway: (R, g) => R.onewayTest(g, { varEqual: true }).statistic, welch: (R, g) => R.onewayTest(g).statistic,
    tWelch: (R, g) => R.tTest(g[0], g[1]).statistic, tEqual: (R, g) => R.tTest(g[0], g[1], { varEqual: true }).statistic,
    tukey: (R, g) => R.TukeyHSD(g).pAdj,
    pairwise: (R, g) => R.pairwiseTTest(g.flat(), g.flatMap((v, i) => v.map(() => i + 1)), { pAdjustMethod: "none" }).pValue.flat().filter((v) => v !== null && Number.isFinite(v)),
    wilks: (R, g) => { const y = g.flat(), y2 = y.map((v, i) => v + ((i * 7) % 5)); return R.manovaSummary(R.manova("cbind(a, b) ~ g", { a: y, b: y2, g: g.flatMap((v, i) => v.map(() => "g" + i)) })).Wilks.values[0][1]; },
  };
  const M = []; for (const l of libs) M.push(await import(l));
  for (const [name, f] of Object.entries(calls)) {
    console.log(name);
    for (const e of [...new Set(cases.map((c) => c.e))]) {
      const w = [0, ...libs.map(() => 0)]; let n = 0;
      cases.forEach((c, i) => {
        if (c.e !== e) return;
        const home = [r[i].home[name]].flat(), far = [r[i].far[name]].flat(), y = c.groups.map((g) => g.map((v) => v + c.offset));
        if (home.some((v) => typeof v !== "number")) return; n++;
        const d = (a) => (a.length === home.length ? Math.max(...a.map((v, k) => rel(v, home[k]))) : Infinity);
        w[0] = Math.max(w[0], d(far)); M.forEach((R, k) => { w[k + 1] = Math.max(w[k + 1], d([f(R, y)].flat())); });
      });
      console.log(`  offset 2^${e} n ${n} | R ${w[0].toExponential(1)} | ${w.slice(1).map((v) => v.toExponential(1)).join(" | ")}`);
    }
  }
}
