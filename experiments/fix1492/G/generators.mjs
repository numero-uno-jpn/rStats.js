// Every r* generator of the library with a parameter given as an object or a string: node generators.mjs <bundle>
import { pathToFileURL } from "node:url";
const m = await import(pathToFileURL(process.argv[2]).href);
const cases = { rnorm: [], runif: [], rbinom: [10, 0.5], rpois: [3], rexp: [], rbeta: [2, 3], rt: [5], rchisq: [3], rf: [2, 5], rweibull: [2, 1], rlogis: [], rcauchy: [], rgeom: [0.3], rhyper: [5, 5, 3], rlnorm: [], rnbinom: [3, 0.5], rsignrank: [10], rwilcox: [5, 5], rgamma: [2, 1], rmultinom: [3, [0.5, 0.5]] };
const others = Object.keys(m).filter((n) => /^r[a-z]+$/.test(n) && typeof m[n] === "function" && !(n in cases) && typeof m[`d${n.slice(1)}`] === "function");
for (const n of others) cases[n] = [1, 1, 1].slice(0, Math.max(0, m[n].length - 2));
const silent = [];
for (const [n, a] of Object.entries(cases)) {
  const tries = { object: a.length ? a.map(() => ({ a: 1 })) : [{ mean: {} }], string: a.map(String) };
  for (const [k, args] of Object.entries(tries)) {
    if (!args.length) continue;
    args.forEach((bad, i) => {
      const call = a.slice(); call[i] = bad;
      try { const r = m[n](2, ...(a.length ? call : [bad])); silent.push(`${n} ${k} ${i}: ${JSON.stringify(r)}`); } catch (e) { if (!(e instanceof TypeError) && !(e instanceof RangeError)) silent.push(`${n} ${k} ${i}: ${e.message}`); }
    });
  }
}
console.log(Object.keys(cases).length, "generators:", Object.keys(cases).join(" "));
console.log(silent.join("\n") || "all refused");
