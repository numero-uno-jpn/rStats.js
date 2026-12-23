// The smallest calls of the findings (findings.md): node experiments/fix1492/K/repro.mjs [--rev commit] [--bundle file] [id ...]
// Each entry gives [what the call returns, what it must return]; "WRONG" when they differ, "ok" once repaired.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { makeBundle } from "../K/bundle.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)), argv = process.argv.slice(2), take = (n) => { const i = argv.indexOf(`--${n}`); return i < 0 ? undefined : argv.splice(i, 2)[1]; };
const rev = take("rev"), bundle = take("bundle") ?? makeBundle(resolve(HERE, "../../.."), join(tmpdir(), `rstats-K-repro-${rev ?? "now"}`), rev), m = await import(resolve(bundle)); m.setWarningHandler?.(() => {});
// data by a fixed recurrence
let u = 5; const R = () => (u = (u * 16807) % 2147483647) / 2147483647, N = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const n = 60, x = Array.from({ length: n }, () => Math.round((30 + 8 * N()) * 10) / 10), G = x.map((_, i) => "123"[i % 3]), s = x.map((_, i) => `s${Math.floor(i / 6)}`), e = {};
const y = x.map((v, i) => Math.round((20 + 0.4 * v + 2 * (G[i] === "2") + 3 * N() + 4 * (e[s[i]] ??= N())) * 10) / 10), b = y.map((v) => v > 34 ? 1 : 0), w = x.map(() => 1 + Math.floor(R() * 4)), o = y.map((v) => v < 32 ? "o1" : v < 37 ? "o2" : "o3");
const A = { y, b, o, s, G, G2: x }, B = { y, b, o, s, G, X: x }, both = (f) => [f(A, "G2"), f(B, "X")], add = (v, k) => v.map((t) => t + k), mul = (v, k) => v.map((t) => t * k), put = (v, i, t) => { const c = [...v]; c[i] = t; return c; }, drop = (v, i) => v.filter((_, k) => k !== i);
for (const k of [0,45000,2.46e6]) for (const sc of [{}, {scale:"~ X"}]) { try { const f=m.clm("o ~ G + X",{...B,X:add(x,k)},sc); console.log(k, sc.scale, m.clmScaleTest(f).values.map(r=>r[1]), m.clmConvergence(f).coefficients.stdErr.slice(2)) } catch(e) { console.log(k,sc.scale,e.message) } }
