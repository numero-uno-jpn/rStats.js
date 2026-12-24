// node typed-arrays.mjs <bundle> <calls.json> <calls-extra.json> [out.json]: every call of the fixtures again with one
// numeric array as a typed array (a matrix as an array of Float64Array rows); the results must be equal bit for bit
import { readFileSync, writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const m = await import(pathToFileURL(process.argv[2]).href);
const enc = (k, v) => k === "dataUsage" ? v : typeof v === "number" ? (Number.isFinite(v) && !Object.is(v, -0) ? v : `#${Object.is(v, -0) ? "-0" : v}`) : ArrayBuffer.isView(v) ? Array.from(v) : v instanceof Map ? [...v] : typeof v === "function" ? "fn" : v;
const decode = (v) => Array.isArray(v) ? v.map(decode) : v === null || typeof v !== "object" ? v : "$num" in v ? (v.$num === "-0" ? -0 : Number(v.$num)) : "$undefined" in v ? undefined : "$typed" in v ? globalThis[v.$typed].from(v.values.map(decode)) : "$call" in v ? m[v.$call](...v.args.map(decode)) : Object.fromEntries(Object.entries(v).map(([k, w]) => [k, decode(w)]));
const run = (n, args) => { try { m.setSeed?.(1); return String(JSON.stringify(m[n](...args), enc)); } catch (e) { return `E:${e?.constructor?.name}: ${e?.message}`; } };
const isNums = (a) => Array.isArray(a) && a.length > 0 && a.every((x) => typeof x === "number");
const isMat = (a) => Array.isArray(a) && a.length > 0 && a.every(isNums);
const plain = (v) => Array.isArray(v) ? v.every((x) => typeof x !== "object" || x === null || Array.isArray(x) || Object.getPrototypeOf(x) === Object.prototype) : false;
// the places of numeric arrays and matrices: path lists
function places(v, path, out, depth) {
  if (depth > 6 || v === null || typeof v !== "object" || ArrayBuffer.isView(v)) return out;
  if (isNums(v)) { out.push([path, "vec"]); return out; }
  if (isMat(v)) { out.push([path, "mat"]); return out; }
  if (Array.isArray(v)) v.forEach((x, i) => places(x, [...path, i], out, depth + 1));
  else if (Object.getPrototypeOf(v) === Object.prototype) for (const k of Object.keys(v)) places(v[k], [...path, k], out, depth + 1);
  return out;
}
const at = (v, path, f) => { if (!path.length) return f(v); const [k, ...rest] = path; const c = Array.isArray(v) ? v.slice() : { ...v }; c[k] = at(v[k], rest, f); return c; };
const slow = /^(qmvnorm|confintGlmer|confintLmer|dunnettTest|glhtDunnett|kwManyOneConoverTest)$/;
const bad = new Map(); let n = 0;
for (const file of process.argv.slice(3, 5)) for (const e of JSON.parse(readFileSync(file, "utf8")).functions) {
  if (slow.test(e.name)) continue;
  (e.calls ?? []).forEach((c, i) => {
    let args; try { args = c.args.map(decode); } catch { return; }
    const base = run(e.name, args);
    if (base.startsWith("E:")) return;
    // (not inside a result of the library, made by $call or given back with its dataUsage: a fit is not edited by hand)
    const ofResult = (path) => { let r = c.args; for (const k of path) { if (r && typeof r === "object" && ("$call" in r || "dataUsage" in r || "formulaInfo" in r || "residualInputs" in r || "qr" in r)) return true; if (r && "$typed" in r) return true; r = r?.[k]; } return false; };
    for (const [path, kind] of args.flatMap((a, j) => places(a, [j], [], 0))) {
      if (ofResult(path)) continue;
      const types = kind === "mat" ? ["rows"] : ["f64"];
      const vals = path.reduce((v, k) => v[k], args);
      if (kind === "vec" && vals.every((x) => Number.isInteger(x) && Math.abs(x) < 2 ** 31 && !Object.is(x, -0))) types.push("i32");
      for (const t of types) {
        const changed = at(args, path, (v) => t === "rows" ? v.map((r) => Float64Array.from(r)) : (t === "f64" ? Float64Array : Int32Array).from(v));
        n++;
        const got = run(e.name, changed);
        if (got !== base) { const key = e.name; const rec = bad.get(key) ?? { name: key, cases: [] }; bad.set(key, rec); if (!rec.cases.some((x) => x.path === path.join(".") && x.t === t)) rec.cases.push({ i, path: path.join("."), t, got: got.startsWith("E:") ? got.slice(0, 140) : /"#NaN"/.test(got) && !/"#NaN"/.test(base) ? "NaN" : "differs" }); }
      }
    }
  });
}
console.log(n, "variants;", bad.size, "functions differ");
for (const r of bad.values()) console.log(r.name, r.cases.slice(0, 6).map((c) => `${c.path}:${c.t}:${c.got}`).join(" | "));
if (process.argv[5]) writeFileSync(process.argv[5], JSON.stringify([...bad.values()]));
