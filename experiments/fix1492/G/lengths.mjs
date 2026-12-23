// Shortens each vector argument of each valid call by one element and lists the calls that still return
// (node lengths.mjs <bundle> <calls.json> <calls-extra.json>)
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [bundle, ...files] = process.argv.slice(2);
const m = await import(pathToFileURL(bundle).href);
const decode = (v) => Array.isArray(v) ? v.map(decode) : v === null || typeof v !== "object" ? v : "$num" in v ? (v.$num === "-0" ? -0 : Number(v.$num)) : "$undefined" in v ? undefined : "$typed" in v ? globalThis[v.$typed].from(v.values.map(decode)) : "$call" in v ? m[v.$call](...v.args.map(decode)) : Object.fromEntries(Object.entries(v).map(([k, w]) => [k, decode(w)]));
const calls = {};
for (const f of files) for (const e of JSON.parse(readFileSync(f, "utf8")).functions) (calls[e.name] ??= []).push(...(e.calls ?? []).map((c) => c.args));
const slow = /^(qmvnorm|confintGlmer|confintLmer|dunnettTest|glhtDunnett|kwManyOneConoverTest|bootMer\w+)$/;
const atom = (v) => v === null || typeof v !== "object" || "$num" in v;
const isVector = (v) => (Array.isArray(v) && v.length >= 3 && v.every(atom)) || (v && typeof v === "object" && "$typed" in v && v.values.length >= 3);
const isMatrix = (v) => Array.isArray(v) && v.length >= 3 && v.every((r) => Array.isArray(r) && r.every(atom) && r.length === v[0].length);
// every place of a vector in the encoded arguments: [path, "vector" | "rows"]
function places(v, path, out) {
  if (isVector(v)) out.push([path, "vector"]);
  else if (isMatrix(v)) out.push([path, "rows"]);
  else if (v && typeof v === "object" && !("$call" in v)) for (const k of Object.keys(v)) places(v[k], [...path, Array.isArray(v) ? +k : k], out);
  return out;
}
const shorten = (args, path) => {
  const copy = structuredClone(args); let at = copy;
  for (const k of path.slice(0, -1)) at = at[k];
  const last = path.at(-1); const v = at[last];
  at[last] = v.$typed ? { $typed: v.$typed, values: v.values.slice(0, -1) } : v.slice(0, -1);
  return copy;
};
const run = (n, args) => { try { m.setSeed(1); const r = m[n](...args.map(decode)); return JSON.stringify(r, (k, v) => typeof v === "function" ? "fn" : v) ?? "undefined"; } catch (e) { return `E:${e.message}`; } };
const found = {}; let tried = 0;
for (const [name, list] of Object.entries(calls)) {
  if (slow.test(name)) continue;
  for (const args of list) {
    const all = places(args, [], []);
    // (only where another vector or a matrix of the same length stays: a pair that no longer matches)
    const len = (p) => { let at = args; for (const k of p) at = at[k]; return at.$typed ? at.values.length : at.length; };
    if (all.length < 2 || run(name, args).startsWith("E:")) continue;
    for (const [path, kind] of all) {
      const n = len(path);
      if (!all.some(([q]) => q !== path && len(q) === n)) continue;
      tried++;
      const r = run(name, shorten(args, path));
      if (!r.startsWith("E:")) (found[`${name} ${path.join(".")}`] ??= { n, out: r.slice(0, 90), args: JSON.stringify(args).slice(0, 220) });
    }
  }
}
console.log(`${tried} shortened calls, ${Object.keys(found).length} places still return`);
for (const [k, v] of Object.entries(found)) console.log(k, v.n, "|", v.args, "|", v.out);
// Per-observation options: given with one element fewer than the data (a call that returns with n - 1 values and with n)
if (process.env.TABLE) {
  const table = JSON.parse(readFileSync(process.env.TABLE, "utf8")).functions;
  const KEYS = /^(weights|offset|subset|group|groups|strata|cluster|clusters|status|id|waves|block|blocks|entry|exposure|by|event|time|time0|etype|w|fweights)$/;
  const lengthOf = (args) => {
    for (const a of args) {
      if (isVector(a)) return a.$typed ? a.values.length : a.length;
      if (isMatrix(a)) return a.length;
      if (a && typeof a === "object" && !Array.isArray(a) && !("$call" in a)) for (const v of Object.values(a)) if (isVector(v)) return v.length;
    }
  };
  console.log("OPTIONS");
  const done = new Set();
  for (const fn of table) {
    if (slow.test(fn.name)) continue;
    for (const [p, pos] of Object.entries(fn.byPosition)) for (const key of pos.keys) {
      if (!KEYS.test(key) || !pos.kinds?.[key]?.includes("array")) continue;
      let status = "no call";
      for (const args of calls[fn.name] ?? []) {
        const n = lengthOf(args);
        if (!n || run(fn.name, args).startsWith("E:")) continue;
        const values = /status|event/.test(key) ? (i) => i % 2 : /group|strata|cluster|id|block|waves|by/.test(key) ? (i) => `g${i % 2}` : key === "subset" ? (i) => i : (i) => 1 + (i % 3) * 0.5;
        const make = (k) => { const a = structuredClone(args); while (a.length < +p) a.push({ $undefined: 1 }); a[+p] = { ...(a[+p] ?? {}), [key]: Array.from({ length: k }, (_, i) => values(i)) }; return a; };
        if (key !== "subset" && run(fn.name, make(n)).startsWith("E:")) { status = "full length refused: " + run(fn.name, make(n)).slice(0, 90); continue; }
        const r = run(fn.name, make(n - 1)); const r2 = key === "subset" ? "" : run(fn.name, make(n + 1));
        status = r.startsWith("E:") && (key === "subset" || r2.startsWith("E:")) ? "refused" : `RETURNS n=${n} ${r.startsWith("E:") ? "(n+1)" : "(n-1)"} ${JSON.stringify(args).slice(0, 150)}`;
        break;
      }
      if (!done.has(`${fn.name} ${key}`)) { done.add(`${fn.name} ${key}`); console.log(`${fn.name} ${p} ${key}: ${status}`); }
    }
  }
}
