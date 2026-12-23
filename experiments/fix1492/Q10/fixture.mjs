// OLD=<bundle of 1.49.1> node fixture.mjs > test/fixtures/fix1492-q10-loess.json: where 1.49.1 is off by more than 0.9 % of
// the range of y (fitted values, then predictions), and its first 5 fitted values for the kinds whose bits are kept
import { cases, exactLocal } from "../../../test/helpers/loessKinds.ts";
const O = await import(process.env.OLD); O.setWarningHandler(() => {}); const out = {};
for (const list of Object.values(cases())) for (const c of list) { const f = O.loess(c.x, c.y, { ...c.options, statistics: "none" }), v = [...f.fitted, ...O.predictLoess(f, c.at).fit], R = Math.max(...c.y) - Math.min(...c.y);
  out[c.name] = { off: [...c.x, ...c.at].flatMap((x0, i) => { const e = exactLocal(c, x0); return e.growth <= 100 && !(Math.abs(v[i] - e.value) <= 0.009 * R) ? [i] : []; }), ...(/^(ordinary|exponential|lognormal,|two groups, gap 100,|1\/u|two predictors,? (direct|skewed))/.test(c.name) ? { first: f.fitted.slice(0, 5).map((u) => +u.toPrecision(14)) } : {}) }; }
console.log("{\n" + Object.entries(out).map(([k, v]) => JSON.stringify(k) + ": " + JSON.stringify(v)).join(",\n") + "\n}");
