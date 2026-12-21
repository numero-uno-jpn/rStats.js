import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
const ROOT = "/Users/umetaninaoyuki/repos/EMUYN/rStats.js";
const s = readFileSync(ROOT + "/test/thresholds.test.ts", "utf8").split("\n");
s.forEach((l, i) => {
  if (!/^\s*skip:/.test(l)) return;
  let j = i; while (j > 0 && !/^\s*where:/.test(s[j])) j--;
  const block = s.slice(j, i).join(" ").replace(/\s+/g, " ");
  const where = block.match(/where:\s*"([^"]+)"/)[1];
  const cond = (block.match(/condition:\s*("(?:[^"\\]|\\.)*"(?:\s*\+\s*"(?:[^"\\]|\\.)*")*)/) || [])[1];
  // first file:line
  let file = null; const parts = [];
  for (const seg of where.split(/[;,]\s*/)) { const m = seg.match(/^(?:([\w/]+\.ts):)?(\d+)/) || seg.match(/^:(\d+)/); const mm = seg.match(/([\w/]+\.ts):(\d+)/); if (mm) { file = mm[1]; parts.push([file, +mm[2]]); } else { const m2 = seg.match(/:(\d+)/); if (m2 && file) parts.push([file, +m2[1]]); } }
  console.log(`\n### L${i + 1} ${where}\n cond: ${cond}`);
  for (const [f, ln] of parts.slice(0, 3)) {
    let src = ""; try { src = execSync(`git -C ${ROOT} show HEAD:src/${f}`, { encoding: "utf8", maxBuffer: 1e8 }); } catch { console.log("  MISSING FILE", f); continue; }
    const lines = src.split("\n"); console.log(`  ${f}:${ln}: ${(lines[ln - 1] ?? "<beyond EOF>").trim().slice(0, 170)}`);
  }
});
