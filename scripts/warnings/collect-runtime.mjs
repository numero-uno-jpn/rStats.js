import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync, readdirSync, unlinkSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";

const output = resolve(process.argv[2] ?? "experiments/w147/a/runtime-warning-capture.jsonl");
mkdirSync(dirname(output), { recursive: true });
const outputDirectory = dirname(output);
const outputName = basename(output);
const workerPrefix = `${outputName}.`;
for (const name of readdirSync(outputDirectory)) {
  if (name.startsWith(workerPrefix) && name.endsWith(".jsonl")) unlinkSync(resolve(outputDirectory, name));
}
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
const captureFiles = [output, ...readdirSync(outputDirectory)
  .filter((name) => name.startsWith(workerPrefix) && name.endsWith(".jsonl"))
  .map((name) => resolve(outputDirectory, name))];
const records = captureFiles.flatMap((path) => readFileSync(path, "utf8").split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line)));
const unique = new Map();
for (const item of records) unique.set(JSON.stringify([item.source, item.message]), item);
const compareText = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const ordered = [...unique.values()].sort((a, b) => compareText(String(a.source), String(b.source)) || compareText(String(a.message), String(b.message)));
writeFileSync(output, ordered.map((item) => JSON.stringify(item)).join("\n") + (ordered.length ? "\n" : ""), "utf8");
for (const path of captureFiles.slice(1)) unlinkSync(path);
process.stdout.write(`Captured ${records.length} warning emissions (${ordered.length} distinct source/message pairs).\n`);
process.stdout.write(`Capture: ${output}\n`);
const validation = run(["test", "--", "test/warningAudit.validate.test.ts"], { RSTATS_WARNING_AUDIT_VALIDATE: "1" });
if (build.status !== 0 || full.status !== 0 || docs.status !== 0 || validation.status !== 0) process.exitCode = 1;
