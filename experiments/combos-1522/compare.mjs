// node compare.mjs <bundle of rStats.js> : the same combinations as combos.R, against its output combos.txt
import { readFileSync } from "node:fs";
const R = await import(process.argv[2]);
const y = [5.1, 4.8, 5.6, 6.2, 5.9, 5.3, 4.9, 5.7, 6.4, 6.1, 5.5, 5.2, 5.8, 6.6, 6.3, 5.4, 5, 5.9, 6.5, 6, 5.6, 5.1, 5.4, 6.1];
const z = [0.3, 1.1, 0.7, 1.9, 1.2, 0.4, 0.8, 1.5, 1.7, 0.9, 0.2, 1.3, 1.4, 1.8, 0.6, 0.5, 1, 1.6, 1.2, 0.1, 0.9, 0.4, 1.1, 1.5];
let n = 0, same = 0;
for (const line of readFileSync(new URL("./combos.txt", import.meta.url), "utf8").trim().split("\n")) {
  const t = line.trim().split(/\s+/), A = t[0] === "A", k = A ? 4 : 6, id = t.slice(0, k), want = t.slice(k);
  const o = A ? { order: [+id[3], 0, 1], includeMean: id[2] === "TRUE", method: id[1] }
    : { order: [1, +id[5], 0], kappa: +id[2], transformPars: id[3] === "TRUE", method: "ML",
      ...(id[1] === "1" ? { init: [0.3, ...(id[5] === "0" ? [5.5] : []), ...(id[4] === "1" ? [0.1] : [])] } : {}), ...(id[4] === "1" ? { xreg: [z] } : {}) };
  let got; try { const f = R.arima(y, o); got = [f.loglik, ...f.coef]; } catch (e) { got = ["error"]; console.log(e.message); }
  n++;
  const ok = got.length === want.length && Math.abs(got[0] - want[0]) < 1e-5 && got.every((v, i) => Math.abs(v - want[i]) < 2e-3);
  if (ok) same++; else console.log(line, "| rStats.js", got.join(" "));
}
console.log(`${same} of ${n} the same`);
