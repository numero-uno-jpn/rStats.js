// The lines and functions of src/ that the tests never run (1.35.1, briefs/check-1.35.1.ja.md section 2.1, for the
// comparisons with R; 1.44.x, the debugging stage, for the whole suite and the page on reliability):
//
//   node scripts/fuzz-branches.mjs [--all] [--out <file>] [test files ...]
//
// default tests: test/fuzz135-*.test.ts and test/fuzz1351-*.test.ts, written to briefs/check-1.35.1/branches.json;
// --all: every test file (test/**/*.test.ts), written to briefs/debug/coverage.json.
//
// runs the tests with V8's block coverage (scripts/fuzz-branches.config.mjs and scripts/fuzz-branches-setup.mjs; the
// inspector of each worker, no coverage package; each worker reduces its coverage to lines with
// scripts/coverage-lines.mjs), merges the workers (a line is covered, a function called, when any worker ran it) and
// writes, per area (the entry of src/entries/ that exports from the file, else the area of most exports of its folder,
// else "internal"), the files loaded and not loaded, the lines mapped and covered, the functions and those never called,
// and per file the runs of uncovered lines ("blocks") and the functions never called, with their lines in src/. A file
// of src/ that no test loaded has no counts (listed as not loaded). Prints the counts per area. The fixtures are read
// as the tests read them (FUZZ_FROM_EXPERIMENTS passes through).
//
// Needs Node 22.18 or later (loads a .ts helper).

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { collectFunctions } from "../test/helpers/docComments.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

function main() {
  const args = process.argv.slice(2);
  const all = args.includes("--all");
  const o = args.indexOf("--out");
  const out = o >= 0 ? args[o + 1] : all ? "briefs/debug/coverage.json" : "briefs/check-1.35.1/branches.json";
  const named = args.filter((a, i) => a !== "--all" && a !== "--out" && (o < 0 || i !== o + 1));
  const tests = named.length
    ? named
    : all
      ? []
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
    // merge the workers
    const files = new Map(); // file -> { mapped, covered, fns: Map(key -> [called, line, name]) }
    for (const f of readdirSync(dir)) {
      for (const s of JSON.parse(readFileSync(join(dir, f), "utf8"))) {
        const file = decodeURIComponent(s.url.replace(/^file:\/\//, "")).slice(root.length).replace(/\?.*$/, "");
        if (file.startsWith("src/entries/")) continue;
        let m = files.get(file);
        if (!m) files.set(file, (m = { mapped: new Set(), covered: new Set(), fns: new Map() }));
        for (const l of s.mapped) m.mapped.add(l);
        for (const l of s.covered) m.covered.add(l);
        for (const [start, end, called, line, name] of s.fns) {
          const key = `${start} ${end}`;
          const prev = m.fns.get(key);
          if (!prev) m.fns.set(key, [called, line, name]);
          else if (called) prev[0] = 1;
        }
      }
    }
    const areas = {};
    const blank = () => ({ filesLoaded: 0, filesNotLoaded: 0, linesMapped: 0, linesCovered: 0, lineCoverage: 0, functions: 0, functionsNeverCalled: 0, blocksNeverRun: 0 });
    const byFile = {};
    for (const [file, m] of [...files].sort((a, b) => a[0].localeCompare(b[0]))) {
      const a = (areas[area(file)] ??= blank());
      a.filesLoaded++;
      a.linesMapped += m.mapped.size;
      a.linesCovered += m.covered.size;
      // the runs of uncovered lines (lines that are not mapped do not break a run)
      const blocks = [];
      let startLine;
      let lastLine;
      for (const l of [...m.mapped].sort((x, y) => x - y)) {
        if (m.covered.has(l)) {
          if (startLine !== undefined) blocks.push(startLine === lastLine ? `${startLine}` : `${startLine}-${lastLine}`);
          startLine = undefined;
        } else {
          startLine ??= l;
          lastLine = l;
        }
      }
      if (startLine !== undefined) blocks.push(startLine === lastLine ? `${startLine}` : `${startLine}-${lastLine}`);
      const never = [...m.fns.values()].filter((f) => !f[0]).sort((x, y) => x[1] - y[1]).map((f) => `${f[1]} ${f[2]}`);
      a.functions += m.fns.size;
      a.functionsNeverCalled += never.length;
      a.blocksNeverRun += blocks.length;
      if (blocks.length || never.length) {
        byFile[file] = { lines: `${m.covered.size}/${m.mapped.size}`, blocks, functionsNeverCalled: never };
      }
    }
    const srcFiles = (d) =>
      readdirSync(`${root}${d}`, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? srcFiles(`${d}/${e.name}`) : e.name.endsWith(".ts") ? [`${d}/${e.name}`] : []));
    const notLoaded = srcFiles("src").filter((file) => !files.has(file) && !file.startsWith("src/entries/"));
    for (const file of notLoaded) (areas[area(file)] ??= blank()).filesNotLoaded++;
    for (const a of Object.values(areas)) a.lineCoverage = a.linesMapped ? Math.round((1000 * a.linesCovered) / a.linesMapped) / 10 : 0;
    const total = blank();
    for (const a of Object.values(areas)) for (const k of Object.keys(total)) if (k !== "lineCoverage") total[k] += a[k];
    total.lineCoverage = total.linesMapped ? Math.round((1000 * total.linesCovered) / total.linesMapped) / 10 : 0;
    mkdirSync(dirname(`${root}${out}`), { recursive: true });
    writeFileSync(
      `${root}${out}`,
      `${JSON.stringify({ generatedBy: "scripts/fuzz-branches.mjs", tests: tests.length ? tests : "all", run: summaryLine, total, areas, notLoaded, files: byFile }, null, 1)}\n`,
    );
    const pad = (s, n) => String(s).padStart(n);
    const head = `${"area".padEnd(14)}${pad("files", 7)}${pad("notLoaded", 11)}${pad("lines", 9)}${pad("covered%", 10)}${pad("fns", 7)}${pad("fnsNever", 10)}${pad("blocks", 8)}`;
    const row = (name, a) =>
      `${name.padEnd(14)}${pad(a.filesLoaded, 7)}${pad(a.filesNotLoaded, 11)}${pad(a.linesMapped, 9)}${pad(a.lineCoverage, 10)}${pad(a.functions, 7)}${pad(a.functionsNeverCalled, 10)}${pad(a.blocksNeverRun, 8)}`;
    const lines = [`${tests.length || "all"} test files (${summaryLine || `exit ${run.status}`}); written ${out}`, "", head];
    for (const [name, a] of Object.entries(areas).sort()) lines.push(row(name, a));
    lines.push(row("TOTAL", total));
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
