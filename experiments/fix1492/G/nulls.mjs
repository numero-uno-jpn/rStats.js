// One element of each numeric vector (or matrix) of each valid call set to null and to NaN: the results must be the same
// or both errors. "" likewise. node nulls.mjs <bundle> <calls.json> <calls-extra.json>
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [bundle, ...files] = process.argv.slice(2);
const m = await import(pathToFileURL(bundle).href);
const own = (await import("../../../test/fix1492-args-own-calls.ts")).default(m);
const decode = (v) => Array.isArray(v) ? v.map(decode) : v === null || typeof v !== "object" ? v : "$num" in v ? (v.$num === "-0" ? -0 : Number(v.$num)) : "$undefined" in v ? undefined : "$typed" in v ? globalThis[v.$typed].from(v.values.map(decode)) : "$call" in v ? m[v.$call](...v.args.map(decode)) : Object.fromEntries(Object.entries(v).map(([k, w]) => [k, decode(w)]));
const calls = {};
for (const f of files) for (const e of JSON.parse(readFileSync(f, "utf8")).functions) (calls[e.name] ??= []).push(...(e.calls ?? []).map((c) => () => c.args.map(decode)));
for (const [n, l] of Object.entries(own)) (calls[n] ??= []).push(...l.map((a) => () => a.map((v) => (typeof v === "function" && v.length === 0 ? v() : v))));
const slow = /^(qmvnorm|confintGlmer|confintLmer|dunnettTest|glhtDunnett|kwManyOneConoverTest|bootMer\w+)$/;
const plain = (v) => v !== null && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype;
// numeric vectors of the decoded arguments (not results of the library given back: objects with "warnings" or "method")
function places(v, path, out, depth) {
  if (Array.isArray(v)) {
    if (v.length >= 3 && v.every((e) => typeof e === "number")) out.push(path);
    else if (depth < 3) v.forEach((e, i) => (Array.isArray(e) || plain(e)) && i < 1 && places(e, [...path, i], out, depth + 1));
  } else if (plain(v) && !("warnings" in v) && !("coefficients" in v) && depth < 3) for (const k of Object.keys(v)) places(v[k], [...path, k], out, depth + 1);
  return out;
}
const ser = (name, args) => { try { m.setSeed(1); return JSON.stringify(m[name](...args), (k, v) => typeof v === "function" ? "fn" : typeof v === "number" && !Number.isFinite(v) ? String(v) : v) ?? "undefined"; } catch (e) { return `E:${e.message}`; } };
const found = {}; let tried = 0;
for (const [name, list] of Object.entries(calls)) {
  if (slow.test(name)) continue;
  for (const make of list) {
    let args; try { args = make(); } catch { continue; }
    const all = places(args, [], [], 0);
    if (!all.length || ser(name, make()).startsWith("E:")) continue;
    for (const path of all) {
      const key = `${name} ${path.join(".")}`;
      if (found[key]) continue;
      const set = (value) => { const a = make(); let at = a; for (const k of path.slice(0, -1)) at = at[k]; const v = at[path.at(-1)].slice(); v[1] = value; at[path.at(-1)] = v; return a; };
      let nan; try { nan = ser(name, set(NaN)); } catch { continue; }
      tried++;
      for (const value of [null, ""]) {
        const r = ser(name, set(value));
        // (an output that repeats the data keeps the null or "" it was given)
        const norm = (s) => s.replace(/null|""|"NaN"/g, "?");
        if (norm(r) !== norm(nan) && !(r.startsWith("E:") && nan.startsWith("E:"))) { found[key] = { value: JSON.stringify(value), r: r.slice(0, 80), nan: nan.slice(0, 80) }; break; }
      }
    }
  }
}
console.log(`${tried} vectors, ${Object.keys(found).length} differ`);
for (const [k, v] of Object.entries(found)) console.log(k, v.value, "|", v.r, "| NaN:", v.nan);
