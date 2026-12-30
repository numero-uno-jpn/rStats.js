// Runs the contract audit (test/helpers/contract.ts) over the fuzz test files, one vitest per file, each under a time
// limit (its process group killed when over: a call that never returns leaves its case in <file>.jsonl.progress):
//
//   node scripts/contract-run.mjs <out dir> [--n <cases per function>] [--jobs <k>] [--timeout <s>] [test files ...]
//
// default: every test/fuzz135-*.test.ts and test/fuzz1351-*.test.ts, 10 cases per function, 2 at a time, 600 s.
// Writes <out dir>/<test file>.jsonl (the findings) and <out dir>/status.tsv (file, status, seconds, the case left in
// progress on a timeout). Files already in status.tsv are skipped (a rerun continues). Read the findings with
// node scripts/contract-summary.mjs <out dir>/*.jsonl.
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const outDir = resolve(args[0]);
const n = opt("--n", "10");
const jobs = Number(opt("--jobs", 2));
const timeout = Number(opt("--timeout", 600));
const named = args.slice(1).filter((a, i, all) => !a.startsWith("--") && !(i > 0 && all[i - 1].startsWith("--")));
const tests = named.length ? named : readdirSync(`${root}test`).filter((f) => /^fuzz135(1)?-.*\.test\.ts$/.test(f)).sort().map((f) => `test/${f}`);
mkdirSync(outDir, { recursive: true });
const statusFile = `${outDir}/status.tsv`;
const done = new Set(existsSync(statusFile) ? readFileSync(statusFile, "utf8").split("\n").map((l) => l.split("\t")[0]) : []);
const queue = tests.filter((t) => !done.has(t));

// (the property large: a stack of 200 kB holds about 24,000 arguments, the default one 124,000)
const small = process.env.CONTRACT_ONLY === "large" ? ["--pool=forks", "--execArgv=--stack-size=200"] : [];

function runOne(test) {
  return new Promise((done) => {
    const out = `${outDir}/${basename(test, ".test.ts")}.jsonl`;
    const start = Date.now();
    const child = spawn(process.execPath, [`${root}node_modules/vitest/vitest.mjs`, "run", test, ...small], {
      cwd: root,
      env: { ...process.env, FUZZ_CONTRACT: out, FUZZ_CONTRACT_N: n },
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let text = "";
    child.stdout.on("data", (d) => (text = (text + d).slice(-4000)));
    child.stderr.on("data", (d) => (text = (text + d).slice(-4000)));
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {}
    }, timeout * 1000);
    child.on("exit", (code) => {
      clearTimeout(timer);
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {}
      const secs = Math.round((Date.now() - start) / 1000);
      const progress = existsSync(`${out}.progress`) ? readFileSync(`${out}.progress`, "utf8").trim() : "";
      const status = timedOut ? "timeout" : code === 0 ? "ok" : "fail";
      const failLine = status === "fail" ? (text.replace(/\x1b\[[0-9;]*m/g, "").split("\n").find((l) => /Error|FAIL|×/.test(l)) ?? "").trim().slice(0, 200) : "";
      appendFileSync(statusFile, `${test}\t${status}\t${secs}\t${status === "timeout" ? progress : failLine}\n`);
      console.log(`${status.padEnd(8)}${String(secs).padStart(5)}s ${test}`);
      done();
    });
  });
}

async function worker() {
  while (queue.length) await runOne(queue.shift());
}
await Promise.all(Array.from({ length: jobs }, worker));
const lines = readFileSync(statusFile, "utf8").trim().split("\n").map((l) => l.split("\t"));
const count = (s) => lines.filter((l) => l[1] === s).length;
console.log(`\n${lines.length} files: ok ${count("ok")}, fail ${count("fail")}, timeout ${count("timeout")}`);
