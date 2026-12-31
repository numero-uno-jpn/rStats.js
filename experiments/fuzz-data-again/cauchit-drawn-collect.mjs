const [,, from, sec] = process.argv; const { writeFileSync } = await import("node:fs"); const R = await import("/private/tmp/claude-501/s/181374235427/scratchpad/gv/lib.mjs"); R.setWarningHandler(() => {});
let sd = +from; const u = () => { sd = (Math.imul(sd, 1103515245) + 12345) >>> 0 & 0x7fffffff; return (sd >>> 8) / 8388608; }, cz = () => Math.tan(Math.PI * (u() * 0.998 + 0.001 - 0.5)), z = () => Math.sqrt(-2 * Math.log(u() + 1e-9)) * Math.cos(2 * Math.PI * u());
const names = ["cur", "logit4_10", "own4_10", "del1", "resid", "partial", "boot10", "boot20", "boot40", "boot20own"], fitN = {}, hit = {}, best0 = {}; names.forEach((k) => { hit[k] = 0; fitN[k] = 0; }); const saved = []; let n = 0, hard = 0; const end = Date.now() + 1000 * sec;
while (Date.now() < end) {
  const N = 6 + Math.floor(u() * 45), G = 1 + Math.floor(u() * 4), K = 1 + Math.floor(u() * 2), g = [], X = Array.from({ length: K }, () => []), y = [], w = []; const b = [z(), z(), z()], ge = [0, z(), z(), z()], wt = u() < 0.3, out = u() < 0.15;
  for (let i = 0; i < N; i++) { g.push("abcd"[Math.floor(u() * G)]); for (let k = 0; k < K; k++) X[k].push(+(z() * (out && i === 0 ? 20 : 1)).toFixed(2)); const e = b[2] * 0.5 + ge["abcd".indexOf(g[i])] + X.reduce((s, c, k) => s + b[k] * c[i], 0); y.push(u() < 1 / (1 + Math.exp(-e)) ? 1 : 0); w.push(wt ? 1 + Math.floor(u() * 4) : 1); }
  if (new Set(y).size < 2) continue; const d = { y, w, g, x1: X[0], ...(K > 1 ? { x2: X[1] } : {}) }, f = "y ~ x1" + (K > 1 ? " + x2" : "") + (new Set(g).size > 1 ? " + g" : ""), o = { family: "binomial", link: "cauchit", weights: w };
  const fit = (q) => { try { const m = R.glm(f, d, { ...o, ...q }); return m.converged && !m.coefficients.some(Number.isNaN) ? m : undefined; } catch { return undefined; } };
  const a = fit({}); if (!a || Math.max(...a.coefficients.map(Math.abs)) > 1e4) continue; n++;
  globalThis.__nohigh = true;
  const raw = (q) => { try { return R.glm(f, d, { ...o, ...q }).coefficients.map((v) => (Number.isNaN(v) ? 0 : v)); } catch { return undefined; } };
  const L = raw({ link: "logit" }); let best = a.deviance; for (let k = 0; k < 24; k++) { const s0 = k % 2 && L ? L : a.coefficients, h = fit({ start: s0.map((v) => v + cz() * Math.max(0.5, Math.abs(v))) }); if (h && h.deviance < best) best = h.deviance; }
  globalThis.__nohigh = false; if (a.deviance - best > 1e-3) { hard++; saved.push({ d, f, w, best }); } }
writeFileSync("/private/tmp/claude-501/s/181374235427/scratchpad/gv/hard-" + from + ".json", JSON.stringify({ n, saved })); process.exit(0);
