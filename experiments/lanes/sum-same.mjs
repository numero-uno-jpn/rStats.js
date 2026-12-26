// mean and sum before and after the cut-in-two sum (splitSum): the same bits, and the correctly rounded value by BigInt.
// node sum-same.mjs <bundle before> <bundle after> [seconds] [seed]
import { pathToFileURL } from "node:url";
const [, , a, b, seconds = "25", seed = "5"] = process.argv;
const A = await import(pathToFileURL(a).href), B = await import(pathToFileURL(b).href);
let u = +seed; const r = () => { u = (Math.imul(u, 1664525) + 1013904223) >>> 0; return u / 2 ** 32; };
const fine = () => r() + r() * 2 ** -32; const g = () => Math.sqrt(-2 * Math.log(fine() + 1e-12)) * Math.cos(6.283185307 * fine());
const K = {
  integers: () => Math.floor(r() * 100), normal: g, "mean 50": () => 50 + 3 * g(), "1 decimal": () => Math.round(500 + 30 * g()) / 10, mixed: () => r() < 0.5 ? Math.floor(r() * 100) : 100 * fine(),
  "wide range": () => g() * 10 ** (r() * 30 - 15), "one huge": () => r() < 0.002 ? 1e15 * g() : g(), "+1e9": () => 1e9 + g(), "powers of 2": () => (r() < 0.5 ? -1 : 1) * 2 ** Math.floor(r() * 80 - 40), "near ties": () => 1 + Math.floor(r() * 3) * 2 ** -52,
  bands: () => [1e20, 1e3, 1e-10, -1e20, -1e3][Math.floor(r() * 5)], constant: () => 0.1, zeros: () => r() < 0.5 ? 0 : -0, tiny: () => g() * 1e-300, subnormal: () => Math.floor(r() * 9) * 5e-324, huge: () => g() * 1e307, "all exponents": () => g() * 2 ** (r() * 2000 - 1000),
  missing: () => r() < 0.01 ? NaN : g(), infinite: () => r() < 0.003 ? (r() < 0.5 ? Infinity : -Infinity) : g(), text: () => r() < 0.01 ? "3" : 1, empty: () => r() < 0.01 ? "" : g(), none: () => r() < 0.01 ? undefined : g(), nul: () => r() < 0.01 ? null : g(),
};
const forms = { array: (x) => x, sparse: (x) => { const y = x.slice(); delete y[Math.floor(r() * y.length)]; return y; }, float64: (x) => Float64Array.from(x), float32: (x) => Float32Array.from(x), cancelling: (x) => typeof x[0] === "number" ? [...x, ...x.map((v) => -v), 1e-9] : x };
const buf = new DataView(new ArrayBuffer(8)); const Z = 1074n;
const big = (v) => { if (v === 0) return 0n; buf.setFloat64(0, v); const w = buf.getBigUint64(0), e = Number((w >> 52n) & 2047n), f = w & (2n ** 52n - 1n); const m = e === 0 ? f << 1n : (f | 2n ** 52n) << BigInt(e); return (w >> 63n ? -m : m) >> 1n; }; // v = big 2^-1074
const near = (num, den) => { const neg = num < 0n; if (neg) num = -num; if (num === 0n) return 0; let e = Math.max(num.toString(2).length - den.toString(2).length - 53, 0), N = num, D = den << BigInt(e); let q = N / D; if (q >= 2n ** 53n) { e++; D <<= 1n; q = N / D; } const rem = 2n * (N - q * D); if (rem > D || (rem === D && (q & 1n))) q++; const v = Number(q) * 2 ** (e - 1074 > -1022 ? e - 1074 : 0) * (e - 1074 > -1022 ? 1 : 2 ** (e - 1000) * 2 ** -74); return neg ? -v : v; };
const get = (M, f, x, o) => { try { return M[f](x, o); } catch (e) { return `error ${e.message}`; } };
const T = Date.now(); let sets = 0, bad = 0, wrong = 0, exact = 0;
while (Date.now() - T < seconds * 1000) for (const k in K) for (const form in forms) {
  if (form !== "array" && r() < 0.7) continue;
  const n = [1, 7, 63, 64, 65, 66, 67][Math.floor(r() * 7)] * (r() < 0.5 ? 1 : 0) || 64 + Math.floor(r() ** 4 * 30000); const x = forms[form](Array.from({ length: n }, K[k])); sets++;
  for (const f of ["mean", "sum"]) for (const o of [{}, { naRm: true }]) { const p = get(A, f, x, o), q = get(B, f, x, o); if (!Object.is(p, q)) { if (bad++ < 5) console.log("DIFFERENT", f, k, form, n, p, q); } }
  if (n < 3000 && x.every(Number.isFinite) && form !== "sparse") { let t = 0n; for (const v of x) t += big(v); const s = near(t, 1n), m = near(t, BigInt(x.length)); if (Number.isFinite(s) && Math.abs(m) > 1e-290) { exact++; if (B.sum(x) !== s || B.mean(x) !== m) { if (wrong++ < 5) console.log("NOT ROUNDED", k, form, n, B.sum(x), s, B.mean(x), m); } } }
}
console.log(`${sets} data sets, ${bad} different; ${exact} against the exact value, ${wrong} not correctly rounded`);
