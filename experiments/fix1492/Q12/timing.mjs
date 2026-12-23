// LIB=<bundle.sh's file> node timing.mjs: median milliseconds of loess with its statistics, 1.49.1 / before this block / now
const R = "/private/tmp/claude-501/s/026722924481/scratchpad/r14/lib/";
const libs = [await import(R + "old.mjs"), await import(R + "new.mjs"), await import(process.env.LIB)];
let s = 1; const u = () => (s = (s * 48271) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const rep = (n, g) => Array.from({ length: n }, (_, i) => g(i));
const sets = { "uniform 100": rep(100, u), "uniform 300": rep(300, u), "uniform 800": rep(800, u), "doses 300": rep(300, (i) => i % 7), "lognormal 300": rep(300, () => Math.exp(2 * z())), "gap 300": rep(300, (i) => u() + (i % 2) * 500), "two predictors 150": rep(150, () => [u(), z()]) };
for (const [k, x] of Object.entries(sets)) for (const degree of [1, 2]) {
  const y = x.map(() => z()), ms = libs.map((m) => { const t = rep(7, () => { const a = performance.now(); m.loess(x, y, { degree }); return performance.now() - a; }).sort((a, b) => a - b); return t[3].toFixed(1); });
  console.log(k, "degree", degree, ms.join(" / "));
}
