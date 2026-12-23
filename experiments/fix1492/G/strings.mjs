// Every option whose type is a union of string literals, given an unknown string, in every fixture call of its function:
// node strings.mjs <bundle> <table.json> <calls.json> <calls-extra.json> [name-regex]
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [bundle, tablePath, ...files] = process.argv.slice(2);
const m = await import(pathToFileURL(bundle).href);
const table = JSON.parse(readFileSync(tablePath, "utf8")).functions;
const decode = (v) => Array.isArray(v) ? v.map(decode) : v === null || typeof v !== "object" ? v : "$num" in v ? (v.$num === "-0" ? -0 : Number(v.$num)) : "$undefined" in v ? undefined : "$typed" in v ? globalThis[v.$typed].from(v.values.map(decode)) : "$call" in v ? m[v.$call](...v.args.map(decode)) : Object.fromEntries(Object.entries(v).map(([k, w]) => [k, decode(w)]));
const calls = {};
for (const f of files.slice(0, 2)) for (const e of JSON.parse(readFileSync(f, "utf8")).functions) (calls[e.name] ??= []).push(...(e.calls ?? []));
const own = (await import("../../../test/fix1492-args-own-calls.ts")).default(m);
for (const [n, l] of Object.entries(own)) (calls[n] ??= []).push(...l.map((a) => ({ own: a })));
// (a function in an argument of the own calls that takes no parameter makes the value anew)
const argsOf = (c) => c.own ? c.own.map((v) => (typeof v === "function" && v.length === 0 ? v() : v)) : c.args.map(decode);
const slow = /^(qmvnorm|confintGlmer|confintLmer|dunnettTest|glhtDunnett|kwManyOneConoverTest)$/;
const attempt = (name, args) => { try { m.setSeed(1); const r = m[name](...args); return { ok: true, r }; } catch (e) { return { ok: false, e: e.message }; } };
const emit = {};
let pairs = 0; const silent = [], refused = [], nocall = [], open = [];
for (const fn of table) {
  if (slow.test(fn.name)) continue;
  for (const [p, pos] of Object.entries(fn.byPosition)) {
    for (const [key, values] of Object.entries(pos.values ?? {})) {
      if (!values.some((v) => typeof v === "string")) continue;
      if (pos.kinds?.[key]?.includes("string")) open.push(`${fn.name}.${key}`);
      pairs++;
      const path = key.split(".");
      let base = 0, bad = 0, example;
      for (const c of calls[fn.name] ?? []) {
        let args;
        try { args = argsOf(c); } catch (e) { example ??= "setup: " + e.message.slice(0, 90); continue; }
        while (args.length < +p) args.push(undefined);
        const o = args[+p];
        if (o !== undefined && (typeof o !== "object" || o === null || Array.isArray(o))) continue;
        if (!attempt(fn.name, argsOf(c)).ok) continue;
        let copy = { ...(o ?? {}) };
        let at = copy;
        for (const k of path.slice(0, -1)) at = at[k] = { ...(typeof at[k] === "object" && !Array.isArray(at[k]) ? at[k] : {}) };
        at[path.at(-1)] = "banana";
        args[+p] = copy;
        base++;
        const r = attempt(fn.name, args);
        if (!r.ok) emit[`${fn.name} ${p} ${key}`] ??= c;
        if (r.ok) { bad++; example ??= JSON.stringify(o ?? {}).slice(0, 80); } else example ??= r.e.slice(0, 110);
      }
      const id = `${fn.name} ${p} ${key} [${values.join("|")}]`;
      if (process.env.PREFIX && (bad || !base)) {
        const ser = (r) => r.ok ? JSON.stringify(r.r, (k, v) => typeof v === "function" ? "fn" : typeof v === "number" && !Number.isFinite(v) ? String(v) : v) : "E " + r.e;
        const strs = values.filter((v) => typeof v === "string");
        const results = new Set(); let differ = [];
        for (const c of calls[fn.name] ?? []) for (const v of strs) {
          const run = (val) => { let args; try { args = argsOf(c); } catch { return undefined; } while (args.length < +p) args.push(undefined); const o = args[+p]; if (o !== undefined && (typeof o !== "object" || o === null || Array.isArray(o))) return undefined; const copy = { ...(o ?? {}) }; let at = copy; for (const k of path.slice(0, -1)) at = at[k] = { ...(at[k] ?? {}) }; at[path.at(-1)] = val; args[+p] = copy; return attempt(fn.name, args); };
          const full = run(v); if (!full?.ok) continue;
          results.add(ser(full));
          let n = 1; while (n < v.length && strs.some((w) => w !== v && w.startsWith(v.slice(0, n)))) n++;
          if (n < v.length) { const part = run(v.slice(0, n)); if (ser(part) !== ser(full)) differ.push(v.slice(0, n) + (part?.ok ? "!SILENT" : "")); else differ.push("=" + v.slice(0, n)); }
        }
        console.log(`PREFIX ${fn.name} ${p} ${key}: distinct ${results.size}; differ ${[...new Set(differ)].join(",")}`);
      }
      if (!base) nocall.push(`${id} ${example ?? ""}`);
      else if (bad) silent.push(`${id} silent ${bad}/${base} ${example}`);
      else refused.push(`${id} E ${example}`);
    }
  }
}
console.log(`${pairs} options; refused ${refused.length}, silent ${silent.length}, no call ${nocall.length}, any string ${open.length}`);
console.log("SILENT\n" + silent.join("\n"));
console.log("NOCALL\n" + nocall.join("\n"));
console.log("ANY\n" + open.join(" "));
console.log("REFUSED\n" + refused.join("\n"));
if (process.env.EMIT) (await import("node:fs")).writeFileSync(process.env.EMIT, JSON.stringify(Object.fromEntries(Object.entries(emit).filter(([, c]) => !c.own).map(([k, c]) => [k, c.args]))));
