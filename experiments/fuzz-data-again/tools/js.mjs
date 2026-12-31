// what rStats.js gives for a case: T=<folder of next.mjs> [OLD=<another bundle>] node js.mjs 'clm#2400000123' ...
import { inspect } from "node:util";
import { makeCase, scripts } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
const libs = [["next", `${process.env.T}/next.mjs`], ...(process.env.OLD ? [["old", process.env.OLD]] : [])];
for (const id of process.argv.slice(2)) {
  const [f, s] = id.split("#"), t = scripts(makeCase(f, parseInt(s), s.endsWith("p"))).js;
  const code = t.slice(t.indexOf("const d = ")).replace(/console\.log\(([^\n]*)\);?\s*$/, "return [$1];");
  for (const [l, p] of libs) {
    const R = await import(p);
    try { console.log("####", id, l, inspect(new Function("R", code)(R), { depth: 6, breakLength: 200, maxArrayLength: 12 }).slice(0, 1500)); }
    catch (e) { console.log("####", id, l, String(e).slice(0, 300)); }
  }
}
