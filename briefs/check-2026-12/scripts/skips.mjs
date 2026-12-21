import { readFileSync } from "node:fs";
const s = readFileSync("/Users/umetaninaoyuki/repos/EMUYN/rStats.js/test/thresholds.test.ts", "utf8").split("\n");
const out = [];
s.forEach((l, i) => {
  if (!/^\s*skip:/.test(l)) return;
  // search back for where:
  let j = i; while (j > 0 && !/^\s*where:/.test(s[j])) j--;
  const block = []; for (let k = j; k < s.length; k++) { block.push(s[k]); if (k > i && /^\s*(cases|\},?$)/.test(s[k])) break; }
  const txt = block.join("\n");
  const where = (txt.match(/where:\s*"([^"]+)"/) || [])[1];
  const cond = (txt.match(/condition:\s*([\s\S]*?),\n\s*(skip|cases|kind)/) || [])[1];
  const skip = (txt.match(/skip:\s*([\s\S]*?)(,\n\s*\w+:|,?\n\s*\},?)/) || [])[1];
  out.push({ line: i + 1, where, cond: cond?.replace(/\s+/g, " "), skip: skip?.replace(/\s+/g, " ") });
});
for (const o of out) console.log(`L${o.line} | ${o.where} | ${o.cond} | ${o.skip}`);
console.log(out.length);
