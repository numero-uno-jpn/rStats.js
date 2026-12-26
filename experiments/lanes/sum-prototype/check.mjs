import * as F from "./sums.mjs"; import { kinds, r, g } from "./data.mjs";
const lib = await import(process.env.RSTATS_BUNDLE);
const K = { ...kinds, "mean 0": () => g() + r() * 1e-9, "wide range": () => g() * 10 ** (r() * 30 - 15), "one huge": () => r() < 0.002 ? 1e15 * g() : g(), "+1e9": () => 1e9 + g(), "big integers": () => Math.floor(r() * 2 ** 31), negative: () => -Math.floor(r() * 9) };
// exact: every value here is a multiple of 2^-160 (checked)
const S = 160n; const buf = new DataView(new ArrayBuffer(8));
const big = (v) => { if (v === 0) return 0n; buf.setFloat64(0, v); const b = buf.getBigUint64(0), e = Number((b >> 52n) & 2047n), m = (b & (2n ** 52n - 1n)) | (2n ** 52n), sh = BigInt(e - 1075) + S; if (sh < 0n) throw new Error("scale"); return (b >> 63n ? -1n : 1n) * (m << sh); };
const near = (num, den) => { // num / den / 2^S rounded to the nearest double, ties to even
  if (num === 0n) return 0; const neg = num < 0n; if (neg) num = -num; let e = num.toString(2).length - den.toString(2).length - 53; let N = num, D = den; if (e > 0) D <<= BigInt(e); else N <<= BigInt(-e);
  let q = N / D; if (q >= 2n ** 53n) { e++; D <<= 1n; q = N / D; } else if (q < 2n ** 52n) { e--; N <<= 1n; q = N / D; } const rem = 2n * (N - q * D); if (rem > D || (rem === D && q & 1n)) q++; const v = Number(q) * 2 ** e / 2 ** Number(S); return neg ? -v : v; };
const out = {}; const T = Date.now(); let sets = 0;
while (Date.now() - T < 40000) for (const k in K) { const n = 64 + Math.floor(r() * (r() < 0.1 ? 20000 : 1500)); const x = Array.from({ length: n }, K[k]); let t; try { t = x.reduce((a, v) => a + big(v), 0n); } catch { continue; } sets++;
  const sum = near(t, 1n), mean = near(t, BigInt(n)); const o = (out[k] ??= { sets: 0, libMeanWrong: 0 }); o.sets++; if (lib.mean(x) !== mean) o.libMeanWrong++;
  for (const f of ["now", "each", "four", "digits", "plain"]) { const p = (o[f] ??= { wrong: 0, back: 0, wrongUnflagged: 0 }); const s = F[f](x); if (s === undefined) { p.back++; continue; } const wrong = s.hi !== sum;
    // may round otherwise: the bound reaches half the gap around hi (a quarter gap below a power of 2 taken as the gap)
    const gap = 2 ** (Math.floor(Math.log2(Math.abs(s.hi) || 1e-300)) - 53); const flagged = s.lost > 0 && Math.abs(s.lo) + s.lost >= gap / 2 && !(Math.abs(s.lo) + s.lost < gap && Math.log2(Math.abs(s.hi)) % 1 !== 0); if (wrong) p.wrong++; if (flagged) p.back++; else if (wrong) p.wrongUnflagged++; } }
console.log(sets, "data sets; columns: sum not correctly rounded / sent back to the exact path / wrong and not sent back");
for (const [k, o] of Object.entries(out)) console.log(k.padEnd(14), "sets", o.sets, "| library mean wrong", o.libMeanWrong, "|", ["now", "each", "four", "digits", "plain"].map((f) => `${f} ${o[f].wrong}/${o[f].back}/${o[f].wrongUnflagged}`).join(" | "));
