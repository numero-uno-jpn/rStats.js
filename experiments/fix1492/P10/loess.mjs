// TS8: shift invariance of loess with few distinct x. TS=<bundle of /smoothing> node loess.mjs
import { L, U, G, seed, f6 } from "./util.mjs";
seed(52); const H = { sets: 0, shifted: 0, far: 0, farAt0: 0 }; let shown = 0;
for (let i = 0; i < 400; i++) {
  const x = Array.from({ length: 30 }, () => Math.floor(U() * 11)), y = x.map((v) => +(Math.sin(v) + 0.3 * G()).toFixed(2)); y[4] = 30;
  const o = { span: 0.5, degree: 2, family: "symmetric" }, a = L.loess(x, y, o), b = L.loess(x, y.map((v) => v + 2000), o);
  H.sets++; if (b.fitted.some((v, j) => Math.abs(v - 2000 - a.fitted[j]) > 1e-6)) H.shifted++;
  const far = (f, k) => f.fitted.findIndex((v, j) => j !== 4 && Math.abs(v - k - y[j]) > 5);
  if (far(b, 2000) >= 0) H.far++; const w = far(a, 0); if (w >= 0) { H.farAt0++; if (shown++ < 3) console.log("x", x[w], "outlier at", x[4], "fit", f6(a.fitted[w]), "y", f6(y.filter((_, j) => x[j] === x[w])), JSON.stringify([...new Set(x)].sort((p, q) => p - q)), f6([...new Set(x)].sort((p, q) => p - q).map((v) => a.fitted[x.indexOf(v)]))); }
}
console.log(H);
