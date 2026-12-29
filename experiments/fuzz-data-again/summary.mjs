// node summary.mjs <out.json> ...: where the new version is below or above the old one
import { readFileSync } from "node:fs";
for (const p of process.argv.slice(2)) {
  const r = JSON.parse(readFileSync(p)), T = p.includes("omega") ? [1e-6, 1e-4, 1e-3] : [1e-3, 0.01, 0.25], ok = r.filter((e) => Number.isFinite(e.old) && Number.isFinite(e.now)), n = (f) => T.map((t) => ok.filter((e) => f(e) > t).length).join(" ");
  const err = (k) => r.filter((e) => e[k] !== undefined).length, ms = (k) => (r.reduce((s, e) => s + e[k], 0) / r.length).toFixed(1);
  console.log(`== ${p.split("/").pop()}: ${r.length} data sets, both ${ok.length}; more than ${T.join(" ")} below: ${n((e) => e.old - e.now)} | above: ${n((e) => e.now - e.old)} | errors ${err("oldError")} -> ${err("nowError")} | not finite ${r.filter((e) => e.old !== undefined && !Number.isFinite(e.old)).length} -> ${r.filter((e) => e.now !== undefined && !Number.isFinite(e.now)).length} | ms ${ms("oldMs")} -> ${ms("nowMs")}, longest ${Math.max(...r.map((e) => e.nowMs)).toFixed(0)}`);
  for (const e of ok.filter((e) => e.old - e.now > T[0]).sort((a, b) => b.old - b.now - a.old + a.now).slice(0, 8)) console.log("  below", e.seed, e.kind, e.q.join("+") || "plain", e.old, e.now, JSON.stringify([e.oldPar, e.nowPar].map((v) => v.map((x) => (typeof x === "number" ? Number(x.toPrecision(4)) : x)))));
  const only = r.filter((e) => (e.oldError === undefined) !== (e.nowError === undefined)); for (const e of only.slice(0, 5)) console.log("  error in one", e.seed, e.kind, e.q.join("+"), e.oldError ?? "old fits", "/", e.nowError ?? "new fits");
}
