// The branches of src/ that the comparisons with R on random and real inputs never pass (1.35.1,
// briefs/check-1.35.1.ja.md section 2.1; an aid to the coverage list, not a condition of the release):
//
//   node scripts/fuzz-branches.mjs [test files ...]     (default: test/fuzz135-*.test.ts and test/fuzz1351-*.test.ts)
//
// runs the tests with V8's block coverage (scripts/fuzz-branches.config.mjs and scripts/fuzz-branches-setup.mjs; the
// inspector of each worker, no coverage package), merges the workers and writes briefs/check-1.35.1/branches.json with,
// per area (the entry of src/entries/ that exports from the file, else the area of most exports of its folder, else
// "internal"), the files loaded, the functions never called and the blocks never run in a called function, each with its
// line in src/ (from the inline source map of the transformed module), and prints the counts. A file of src/ that no
// test loaded has no counts (listed as not loaded per area). The fixtures are read as the tests read them
// (FUZZ_FROM_EXPERIMENTS passes through).
//
// Needs Node 22.18 or later (loads a .ts helper).

import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { collectFunctions } from "../test/helpers/docComments.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = "briefs/check-1.35.1/branches.json";

const B64 = new Map([..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"].map((c, i) => [c, i]));
/** The segments of a source map's mappings per generated line: [column, source, line, column] (absolute) */
function decodeMappings(mappings) {
  const lines = [];
  let src = 0;
  let line = 0;
  let col = 0;
  for (const text of mappings.split(";")) {
    const segs = [];
    let gen = 0;
    for (const seg of text.split(",")) {
      if (seg === "") continue;
      const v = [];
      let shift = 0;
      let value = 0;
      for (const c of seg) {
        const d = B64.get(c);
        value += (d & 31) << shift;
        if (d & 32) shift += 5;
        else {
          v.push(value & 1 ? -(value >>> 1) : value >>> 1);
          value = 0;
          shift = 0;
        }
      }
      gen += v[0];
      if (v.length >= 4) {
        src += v[1];
        line += v[2];
        col += v[3];
        segs.push([gen, src, line, col]);
      }
    }
    lines.push(segs);
  }
  return lines;
}

/** offset in the transformed source -> line (1-based) in the original, by the inline source map */
function lineMapper(source) {
  // (the module runner wraps the module on its first line and closes it after the map: the map's lines are the lines)
  const m = [...source.matchAll(/\/\/# sourceMappingURL=data:application\/json;(?:charset=utf-8;)?base64,([A-Za-z0-9+/=]+)/g)].at(-1);
  const starts = [0];
  for (let i = 0; i < source.length; i++) if (source[i] === "\n") starts.push(i + 1);
  const map = m ? decodeMappings(JSON.parse(Buffer.from(m[1], "base64").toString("utf8")).mappings) : undefined;
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    if (map === undefined) return lo + 1;
    const col = offset - starts[lo];
    // the last segment at or before the column, else the first segment of an earlier line
    for (let l = lo; l >= 0; l--) {
      const segs = map[l] ?? [];
      const seg = l === lo ? segs.filter((s) => s[0] <= col).at(-1) : segs.at(-1);
      if (seg) return seg[2] + 1;
    }
    return undefined;
  };
}

function main() {
  const args = process.argv.slice(2);
  const tests = args.length
    ? args
    : readdirSync(`${root}test`).filter((f) => /^fuzz135(1)?-.*\.test\.ts$/.test(f)).sort().map((f) => `test/${f}`);
  const dir = mkdtempSync(join(tmpdir(), "fuzz-branches-"));
  try {
    const run = spawnSync(process.execPath, [`${root}node_modules/vitest/vitest.mjs`, "run", "--config", "scripts/fuzz-branches.config.mjs", ...tests], {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, FUZZ_BRANCHES_DIR: dir },
      maxBuffer: 1 << 28,
    });
    const summaryLine = (run.stdout ?? "").split("\n").filter((l) => /Test Files|Tests /.test(l)).join("; ").replace(/\x1b\[[0-9;]*m/g, "").trim();
    // the files of src/ and their area
    const areaOf = new Map();
    const folder = new Map();
    for (const f of collectFunctions(root)) {
      if (!areaOf.has(f.file)) areaOf.set(f.file, f.entry);
      const d = dirname(f.file);
      const c = folder.get(d) ?? {};
      c[f.entry] = (c[f.entry] ?? 0) + 1;
      folder.set(d, c);
    }
    const area = (file) => {
      if (areaOf.has(file)) return areaOf.get(file);
      const c = folder.get(dirname(file));
      return c ? Object.entries(c).sort((a, b) => b[1] - a[1])[0][0] : "internal";
    };
    // merge the workers: a block is open when no worker ran it
    const ran = new Set();
    const zero = new Map();
    const loaded = new Set();
    for (const f of readdirSync(dir)) {
      for (const script of JSON.parse(readFileSync(join(dir, f), "utf8"))) {
        const file = decodeURIComponent(script.url.replace(/^file:\/\//, "")).slice(root.length).replace(/\?.*$/, "");
        loaded.add(file);
        const line = lineMapper(script.source);
        for (const fn of script.functions) {
          fn.ranges.forEach((r, i) => {
            const key = `${file} ${r.startOffset} ${r.endOffset}`;
            if (r.count > 0) ran.add(key);
            else if (!zero.has(key)) zero.set(key, { file, line: line(r.startOffset), kind: i === 0 ? "function" : "block", name: fn.functionName || undefined });
          });
        }
      }
    }
    const open = [...zero].filter(([k]) => !ran.has(k)).map(([, v]) => v);
    const areas = {};
    const blank = () => ({ filesLoaded: 0, functionsNeverCalled: 0, blocksNeverRun: 0, filesNotLoaded: 0 });
    for (const file of loaded) (areas[area(file)] ??= blank()).filesLoaded++;
    const srcFiles = (d) =>
      readdirSync(`${root}${d}`, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? srcFiles(`${d}/${e.name}`) : e.name.endsWith(".ts") ? [`${d}/${e.name}`] : []));
    for (const file of srcFiles("src")) if (!loaded.has(file) && !file.startsWith("src/entries/")) (areas[area(file)] ??= blank()).filesNotLoaded++;
    const byFile = {};
    for (const b of open.sort((a, b) => a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0))) {
      const a = (areas[area(b.file)] ??= blank());
      if (b.kind === "function") a.functionsNeverCalled++;
      else a.blocksNeverRun++;
      (byFile[b.file] ??= []).push(`${b.line ?? "?"}${b.kind === "function" ? ` function ${b.name ?? "(anonymous)"}` : ""}`);
    }
    writeFileSync(`${root}${OUT}`, `${JSON.stringify({ generatedBy: "scripts/fuzz-branches.mjs", tests, run: summaryLine, areas, files: byFile }, null, 1)}\n`);
    const pad = (s, n) => String(s).padStart(n);
    const lines = [`${tests.length} test files (${summaryLine || `exit ${run.status}`}); written ${OUT}`, "", `${"area".padEnd(14)}${pad("loaded", 8)}${pad("notLoaded", 11)}${pad("fnsNeverCalled", 16)}${pad("blocksNeverRun", 16)}`];
    for (const [name, a] of Object.entries(areas).sort()) lines.push(`${name.padEnd(14)}${pad(a.filesLoaded, 8)}${pad(a.filesNotLoaded, 11)}${pad(a.functionsNeverCalled, 16)}${pad(a.blocksNeverRun, 16)}`);
    console.log(lines.join("\n"));
    if (run.status !== 0) {
      console.log(`\nthe tests failed (exit ${run.status}): the counts are those of the runs that finished`);
      process.exitCode = 1;
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

main();
