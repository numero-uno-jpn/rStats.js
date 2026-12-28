// node r-summary.mjs <folder with n11.json .. n15.json and r/out*.csv>: the log-likelihoods beside forecast's
import { readFileSync } from "node:fs";
const S = process.argv[2], a = [11, 12, 13, 14, 15].flatMap((p) => JSON.parse(readFileSync(`${S}/n${p}.json`, "utf8"))), c = { n: 0, noFitInR: 0, negativeMeanInR: 0 }, count = (k) => ({ RhigherBy1e3: 0, RhigherBy025: 0, RlowerBy1e3: 0, RlowerBy025: 0, k }), now = count("now"), trial = count("trial"), left = [];
for (let p = 0; p < 4; p++) for (const l of readFileSync(`${S}/r/out${p}.csv`, "utf8").trim().split("\n").slice(1)) {
  const [id, ll, least] = l.replaceAll('"', "").split(","), e = a[+id], r = +ll; c.n++;
  if (!Number.isFinite(r)) { c.noFitInR++; continue; } if (e.spec.error === "M" && !(+least > 0)) { c.negativeMeanInR++; continue; }
  for (const [o, v] of [[now, e.now], [trial, e.trial]]) { const d = r - v; if (d > 1e-3) o.RhigherBy1e3++; if (d > 0.25) o.RhigherBy025++; if (d < -1e-3) o.RlowerBy1e3++; if (d < -0.25) o.RlowerBy025++; }
  if (r - e.trial > 1e-3) left.push([e.model, e.kind, e.m, r, e.trial, e.now]);
}
console.log(c, now, trial, left);
