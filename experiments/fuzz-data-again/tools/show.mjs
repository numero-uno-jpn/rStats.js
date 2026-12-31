import { makeCase, scripts } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
for (const id of process.argv.slice(2)) { const [f, s] = id.split("#"); const t = scripts(makeCase(f, parseInt(s), s.endsWith("p"))).r; console.log("### " + id + "\n" + t.split("\n").map((l) => l.slice(0, 230)).join("\n")); }
