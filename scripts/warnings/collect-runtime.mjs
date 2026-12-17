import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const output = resolve(process.argv[2] ?? "experiments/w147/a/runtime-warning-capture.jsonl");
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, "", "utf8");
const env = { ...process.env, RSTATS_WARNING_AUDIT_PATH: output };
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const run = (args, extra = {}) => spawnSync(npm, args, {
  cwd: process.cwd(),
  env: { ...env, ...extra },
  stdio: "inherit",
  shell: process.platform === "win32",
});
const build = run(["run", "build"]);
const full = run(["test"]);
const docs = build.status === 0
  ? spawnSync(process.execPath, ["scripts/warnings/collect-tsdoc.mjs"], {
      cwd: process.cwd(), env, stdio: "inherit",
    })
  : { status: 1 };
const lines = readFileSync(output, "utf8").split(/\r?\n/).filter(Boolean);
const unique = new Set(lines.map((line) => {
  const item = JSON.parse(line);
  return JSON.stringify([item.source, item.message]);
}));
process.stdout.write(`Captured ${lines.length} warning emissions (${unique.size} distinct source/message pairs).\n`);
process.stdout.write(`Capture: ${output}\n`);
const validation = run(["test", "--", "test/warningAudit.validate.test.ts"], { RSTATS_WARNING_AUDIT_VALIDATE: "1" });
if (build.status !== 0 || full.status !== 0 || docs.status !== 0 || validation.status !== 0) process.exitCode = 1;
