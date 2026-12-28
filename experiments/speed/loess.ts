// node loess.mjs <seconds>: loess, rq and cmdscale against the source before (built from NOW and OLD)
import * as N from "NOW"; import * as O from "OLD"; N.setWarningHandler(() => {}); O.setWarningHandler(() => {});
N.setSeed(3); const u = () => N.runif(1)[0]!, pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!; const worst: Record<string, [number, string]> = {}, count: Record<string, number> = {}, odd: string[] = [], times: Record<string, [number, number]> = {};
const leaves = (v: any, out: number[] = []): number[] => { if (typeof v === "number") out.push(v); else if (v && typeof v === "object") for (const k of Object.keys(v)) leaves(v[k], out); return out; };
const run = (what: string, label: string, f: (L: any) => any) => {
  let a: any, b: any, ea = "", eb = ""; const t0 = performance.now(); try { a = f(N); } catch (e) { ea = (e as Error).message; } const t1 = performance.now(); try { b = f(O); } catch (e) { eb = (e as Error).message; } const t2 = performance.now();
  count[what] = (count[what] ?? 0) + 1; const t = (times[what] ??= [0, 0]); t[0] += t1 - t0; t[1] += t2 - t1; if (ea !== eb) { odd.push(what + " " + label + ": " + ea + " | " + eb); return; } if (ea) return;
  const x = leaves(a), y = leaves(b); if (x.length !== y.length) { odd.push(what + " length " + label); return; }
  x.forEach((v, i) => { const d = Object.is(v, y[i]!) || v === y[i] ? 0 : Math.abs(v - y[i]!) / Math.max(1e-8, Math.abs(y[i]!)); if (!(d <= (worst[what]?.[0] ?? 0))) worst[what] = [d, label + " leaf " + i + " " + v + " " + y[i]]; });
};
const until = Date.now() + 1000 * Number(process.argv[2]);
while (Date.now() < until) {
  const n = pick([8, 15, 40, 150, 400]), x = Array.from(N.runif(n), (v) => pick([1, 1, 1, 0]) ? v * 10 : Math.round(v * 10)), y = x.map((v) => Math.sin(v) + N.rnorm(1)[0]! / 3), o: any = { span: pick([0.2, 0.4, 0.75, 1, 1.5]), degree: pick([0, 1, 2]), family: pick(["gaussian", "symmetric"]) };
  if (u() < 0.2) o.weights = Array.from(N.runif(n));
  run("loess", JSON.stringify({ n, ...o, weights: !!o.weights }), (L) => { const f = L.loess(x, y, o); return [f.fitted, f.enp, f.s, f.oneDelta, f.twoDelta, f.traceHat]; });
  const m = pick([8, 20, 100]), p = pick([1, 2, 4]), tied = u() < 0.4, X = Array.from({ length: p }, () => Array.from(N.rnorm(m), (v) => tied ? Math.round(v * 2) : v)), Y = Array.from(N.rnorm(m), (v, i) => { const w = v + X[0]![i]!; return tied ? Math.round(w) : w; }), d: any = { y: Y }; X.forEach((c, i) => (d["x" + i] = c));
  const tau = pick([0.1, 0.25, 0.5, 0.9]); run("rq", [m, p, tied, tau].join(), (L) => L.rq("y ~ " + X.map((_, i) => "x" + i).join(" + "), d, { tau }).coefficients);
  const k = pick([5, 12, 40]), P = Array.from({ length: k }, () => Array.from(N.rnorm(4))); run("cmdscale", String(k), (L) => { const f = L.cmdscale(L.dist(P), { k: 2, eig: true }); return Array.isArray(f) ? f.map((r: number[]) => r.map(Math.abs)) : [f.points.map((r: number[]) => r.map(Math.abs)), f.eig.map((e: number) => Math.abs(e) < 1e-9 ? 0 : e)]; });
}
console.log(count, "ms now/before", Object.fromEntries(Object.entries(times).map(([k, [a, b]]) => [k, [(a / count[k]!).toFixed(2), (b / count[k]!).toFixed(2)].join("/")]))); console.log(worst); console.log(odd.length, odd.slice(0, 6));
