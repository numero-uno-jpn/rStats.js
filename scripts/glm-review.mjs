// An outsourced review of one part of src by GLM-5.3 Flash on OpenRouter (1.44.3, the user's decision of 2026-12-13:
// the remaining areas are reviewed by this model only). The model reads the source and proposes findings with a
// script that shows each; the scripts run here, confined by Node's permission model (read access to dist and to their
// own folder only: no writes, no child processes; macOS's sandbox-exec denies the network); R code it proposes runs only after
// scripts/r-experiment-check.mjs passes, in the oracle image without network. The outputs go back to the model, which
// judges each finding (and may correct a script once). The report: experiments/review1443-glm-<part>.md (+ .json).
//
//   node scripts/glm-review.mjs --list                 the parts (briefs/debug/glm-parts.json)
//   node scripts/glm-review.mjs <part> [--no-r]        review one part
//
// Clean room: the model gets only this repository's TypeScript and is told not to use or recall R's source code.
// The key is read from ~/.config/openrouter/key and never printed.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, appendFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const MODEL = process.argv.includes("--model") ? process.argv[process.argv.indexOf("--model") + 1] : "z-ai/glm-5.3-flash";
// (--model: GLM-5.3 Flash was the only model allowed from 1.44.3; anthropic/claude-haiku-5.5 for 1.47.0, the user's decision of
// 2026-12-20. --report <prefix>: the report's name experiments/<prefix>-<part>.md, default review1443-glm)
const REPORT = process.argv.includes("--report") ? process.argv[process.argv.indexOf("--report") + 1] : "review1443-glm";
const ROOT = resolve(import.meta.dirname, "..");
const PARTS = JSON.parse(readFileSync(join(ROOT, "briefs/debug/glm-parts.json"), "utf8"));
const args = process.argv.slice(2);
if (args[0] === "--list" || args.length === 0) {
  for (const [k, v] of Object.entries(PARTS.parts)) console.log(k.padEnd(16), v.files.length, "files");
  process.exit(0);
}
const part = args[0];
// (--prompt <name>: briefs/debug/glm-review-prompt-<name>.md, the report experiments/review1443-glm-<part>-<name>.md)
const promptName = args.includes("--prompt") ? args[args.indexOf("--prompt") + 1] : undefined;
const tag = promptName ? `${part}-${promptName}` : part;
const useR = !args.includes("--no-r");
// (diff<k>: the k-th chunk of `git diff origin/main...HEAD -- src` with 15 lines of context, files of about 1800 diff
// lines together; with --prompt diff, for the review of a release's change)
const diffChunks = () => {
  const files = spawnSync("git", ["diff", "--name-only", "origin/main...HEAD", "--", "src"], { cwd: ROOT, encoding: "utf8" }).stdout.split("\n").filter((f) => f.endsWith(".ts"));
  const chunks = []; let cur = [], n = 0;
  for (const f of files) {
    const d = spawnSync("git", ["diff", "-U15", "origin/main...HEAD", "--", f], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).stdout;
    const l = d.split("\n").length;
    if (n + l > 1800 && cur.length) { chunks.push(cur); cur = []; n = 0; }
    cur.push({ f, d }); n += l;
  }
  if (cur.length) chunks.push(cur);
  return chunks;
};
const diffPart = /^diff(\d+)$/.exec(part);
const spec = diffPart ? (() => { const c = diffChunks()[Number(diffPart[1]) - 1]; if (!c) throw new Error(`no diff chunk ${diffPart[1]}`); return { title: `the change from origin/main, chunk ${diffPart[1]}`, files: c.map((x) => x.f), diff: c.map((x) => x.d).join("\n") }; })() : PARTS.parts[part];
if (spec === undefined) throw new Error(`unknown part ${part}`);
if (args.includes("--count-diff")) { console.log(diffChunks().length); process.exit(0); }
const WORK = join(process.env.CLAUDE_JOB_DIR ? join(process.env.CLAUDE_JOB_DIR, "tmp") : join(homedir(), ".claude/jobs/e76da9c2/tmp"), "glm", REPORT, tag);
mkdirSync(WORK, { recursive: true });
const LOG = join(WORK, "calls.log");
// (the file has comment lines starting with #; the key is the other line)
const KEY = readFileSync(join(homedir(), ".config/openrouter/key"), "utf8").split("\n").map((l) => l.trim()).find((l) => l !== "" && !l.startsWith("#")) ?? "";
if (!/^sk-or-[\w-]+$/.test(KEY)) throw new Error("no OpenRouter key of the expected form in ~/.config/openrouter/key");
// no error message may carry the key
const redact = (s) => String(s).split(KEY).join("<key>");
process.on("uncaughtException", (e) => { console.error(redact(e?.stack ?? e)); process.exit(1); });
process.on("unhandledRejection", (e) => { console.error(redact(e?.stack ?? e)); process.exit(1); });

// the model's largest output (131072, OpenRouter's top_provider.max_completion_tokens): an answer cut at the limit is
// wasted, so the limit is the largest (the user's instruction)
const MAX_OUT = MODEL.startsWith("anthropic/claude-haiku") ? 128000 : 131072;
// (the provider ignores reasoning.max_tokens: an effort level instead, GLM_EFFORT, default "medium")
const REASONING = { effort: process.env.GLM_EFFORT ?? "medium" };
async function glm(system, user, maxTokens = MAX_OUT) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", "X-Title": "rStats.js review" },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        temperature: 0.2,
        max_tokens: maxTokens,
        // the reasoning capped so that the answer always has room: uncapped, it ran on to the whole 131072 tokens and the
        // answer was empty (18 calls of the first full run, about half of its cost)
        reasoning: REASONING,
        response_format: { type: "json_object" },
      }),
    });
    const body = await res.json().catch(() => ({}));
    appendFileSync(LOG, `${new Date().toISOString()} ${res.status} model=${body.model ?? "?"} finish=${body.choices?.[0]?.finish_reason ?? "?"} usage=${JSON.stringify(body.usage ?? {})}\n`);
    if (body.model !== undefined && !String(body.model).startsWith(MODEL)) throw new Error(`answered by ${body.model}, not ${MODEL}`);
    const text = body.choices?.[0]?.message?.content;
    if (res.ok && typeof text === "string") {
      const json = parseJson(text);
      if (json !== undefined) return json;
      appendFileSync(LOG, `unparsable answer (${text.length} chars): ${text.slice(0, 300)}\n`);
    } else {
      appendFileSync(LOG, `error: ${JSON.stringify(body).slice(0, 500)}\n`);
      // (the key's spending limit: retrying only fails again)
      if (res.status === 402 || res.status === 403) throw new Error(`OpenRouter ${res.status}: ${redact(body?.error?.message ?? "").slice(0, 160)}`);
    }
  }
  throw new Error("no usable answer after 3 tries (see calls.log)");
}
function parseJson(text) {
  const t = text.replace(/^```(?:json)?\s*/m, "").replace(/```\s*$/m, "");
  try { return JSON.parse(t); } catch {}
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) try { return JSON.parse(t.slice(a, b + 1)); } catch {}
  return undefined;
}

// the source, numbered
const source = spec.diff ?? spec.files.map((f) => {
  const lines = readFileSync(join(ROOT, f), "utf8").split("\n");
  return `===== ${f} =====\n` + lines.map((l, i) => `${String(i + 1).padStart(5)}| ${l}`).join("\n");
}).join("\n\n");
// every entry of dist merged (dist/rstats.js alone lacks the entries' own functions, such as loess)
const ENTRIES = readdirSync(join(ROOT, "dist")).filter((f) => f.endsWith(".js") && f !== "locales.js").sort();
const T = Object.assign({}, ...(await Promise.all(ENTRIES.map((f) => import(join(ROOT, "dist", f))))));
const exportsList = Object.keys(T).sort().join(", ");

const SYSTEM = readFileSync(join(ROOT, `briefs/debug/glm-review-prompt${promptName ? `-${promptName}` : ""}.md`), "utf8");
const user = `Part: ${part} (${spec.title}).\n\nThe exports of the library object T (call them as T.name(...)):\n${exportsList}\n\n${spec.diff ? "The diff" : "The source of this part"}:\n\n${source}`;

// a finding's script: run confined (read dist and its own folder only)
function runScript(id, body) {
  const file = join(WORK, `${id}.mjs`);
  writeFileSync(file, `const T = Object.assign({}, ...(await Promise.all(${JSON.stringify(ENTRIES.map((f) => join(ROOT, "dist", f)))}.map((f) => import(f)))));
const show = (v) => JSON.stringify(v, (k, x) => (typeof x === "number" && !Number.isFinite(x) ? String(x) : typeof x === "bigint" ? String(x) : x));
const run = async (T) => {\n${body}\n};
try { console.log(show(await run(T))); } catch (e) { console.log("THROWN", e?.constructor?.name, e?.message); }\n`);
  // (Node's permission model does not stop the network: macOS's sandbox-exec denies it)
  const r = spawnSync("sandbox-exec", ["-p", "(version 1)(allow default)(deny network*)", process.execPath, "--permission", `--allow-fs-read=${join(ROOT, "dist")}`, `--allow-fs-read=${WORK}`, file],
    { encoding: "utf8", timeout: 60_000, env: { PATH: "/usr/bin:/bin" } });
  const out = `${r.stdout ?? ""}${r.stderr ? `\n[stderr] ${r.stderr}` : ""}${r.error ? `\n[${r.error.code ?? r.error.message}]` : ""}`;
  return out.length > 2500 ? out.slice(0, 2500) + " …(cut)" : out;
}
function runR(id, code) {
  if (!useR || !code || !code.trim()) return undefined;
  const file = join(WORK, `${id}.R`);
  writeFileSync(file, code);
  const check = spawnSync(process.execPath, [join(ROOT, "scripts/r-experiment-check.mjs"), file], { encoding: "utf8", timeout: 60_000 });
  if (check.status !== 0) return `[R not run: the checker refused it] ${(check.stdout + check.stderr).slice(0, 400)}`;
  const r = spawnSync("docker", ["run", "--rm", "-i", "--network", "none", "--memory", "1200m", "--platform", "linux/amd64", "--entrypoint", "Rscript",
    "-e", "LANGUAGE=en", "-e", "LC_ALL=C.UTF-8", "rstats-oracle-amd64:4.6.2", "--vanilla", "-"], { input: code, encoding: "utf8", timeout: 180_000 });
  const out = `${r.stdout ?? ""}${r.stderr ? `\n[stderr] ${r.stderr}` : ""}`;
  return out.length > 2500 ? out.slice(0, 2500) + " …(cut)" : out;
}

console.log(`${part}: ${spec.files.length} files, asking ${MODEL}`);
// two rounds: the second asks for findings other than those of the first
// (--reuse: the findings of the last run, their scripts run and judged again)
const JSON_OUT = join(ROOT, `experiments/${REPORT}-${tag}.json`);
let findings;
if (args.includes("--reuse")) {
  findings = JSON.parse(readFileSync(JSON_OUT, "utf8")).map(({ id, file, line, severity, summary, expected, repro, r }) => ({ id, file, line, severity, summary, expected, repro, r }));
} else {
  const first = await glm(SYSTEM, user);
  findings = (first.findings ?? []).slice(0, 15);
  const seen = findings.map((f) => `${f.id}: ${f.file}:${f.line} ${f.summary}`).join("\n");
  const second = await glm(SYSTEM, `${user}\n\nAlready reported (do not repeat them; report other bugs only, with ids H1, H2, ...; an empty list if you find none):\n${seen || "(none)"}`);
  findings.push(...(second.findings ?? []).slice(0, 12).map((f, i) => ({ ...f, id: String(f.id ?? "").startsWith("H") ? f.id : `H${i + 1}` })));
}
console.log(`${findings.length} findings proposed`);
// the names a script calls must be exports (the model once called T.stats.loess): corrected before running
const exportSet = new Set(Object.keys(T));
const badNames = (code) => [...String(code ?? "").matchAll(/\bT\.([A-Za-z_$][\w$]*)/g)].map((m) => m[1]).filter((n) => !exportSet.has(n));
const unknown = findings.filter((f) => badNames(f.repro).length > 0);
if (unknown.length > 0) {
  const fix = await glm(`Some of your scripts call names that are not exports of T (a flat object: T.name(...), no namespaces). Rewrite those scripts with the right exports and the argument forms of the source. Answer JSON only: {"fixes":[{"id":"...","repro":"the corrected function body"}]}\n\nThe exports: ${exportsList}`,
    JSON.stringify(unknown.map((f) => ({ id: f.id, summary: f.summary, repro: f.repro, unknownNames: badNames(f.repro) }))));
  for (const x of fix.fixes ?? []) { const f = findings.find((y) => y.id === x.id); if (f && x.repro) f.repro = x.repro; }
}
for (const f of findings) { f.output = runScript(f.id, f.repro ?? "return 'no script';"); f.rOutput = runR(f.id, f.r); }

const VERIFY = `You proposed findings about a part of a TypeScript statistics library meant to match R. Each finding's script has
now been run; its output (or "THROWN <class> <message>") is given, and R's output where R code was given. Judge each one
strictly: "confirmed" only if the output itself shows the wrong behaviour you described (a wrong value, a missing error or
warning, a wrong error, a hang), "not_confirmed" if the output shows the library is right or the claim does not hold,
"script_error" if the script failed for a reason unrelated to the claim (a wrong function name, wrong arguments). For
"script_error" you may give a corrected script body in "repro" (same conventions: a function body that uses T and returns
a plain value). Never claim more than the outputs show. Answer JSON only:
{"verdicts":[{"id":"...","verdict":"confirmed|not_confirmed|script_error","reason":"one or two sentences citing the output","repro":"only for script_error"}]}`;
const asText = (fs) => JSON.stringify(fs.map(({ id, file, line, severity, summary, expected, repro, r, output, rOutput }) => ({ id, file, line, severity, summary, expected, repro, r, output, rOutput })), null, 1);
let v = await glm(`${VERIFY}\n\nThe exports of T (a flat object: T.name(...)): ${exportsList}`, asText(findings));
for (const d of v.verdicts ?? []) { const f = findings.find((x) => x.id === d.id); if (f) Object.assign(f, { verdict: d.verdict, reason: d.reason, fixedRepro: d.repro }); }
const retry = findings.filter((f) => f.verdict === "script_error" && f.fixedRepro);
if (retry.length > 0) {
  for (const f of retry) { f.repro = f.fixedRepro; f.output = runScript(`${f.id}b`, f.repro); }
  v = await glm(`${VERIFY}\n\nThe exports of T (a flat object: T.name(...)): ${exportsList}`, asText(retry));
  for (const d of v.verdicts ?? []) { const f = retry.find((x) => x.id === d.id); if (f) Object.assign(f, { verdict: d.verdict === "script_error" ? "script_error (twice)" : d.verdict, reason: d.reason }); }
}

const ok = findings.filter((f) => f.verdict === "confirmed");
const md = [`# Review (${MODEL}): ${part}`, "", `${spec.title}. Model ${MODEL} via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: ${WORK}.`, "",
  "| id | file:line | summary | severity | verdict |", "|---|---|---|---|---|",
  ...findings.map((f) => `| ${f.id} | ${f.file}:${f.line} | ${String(f.summary).replace(/\|/g, "\\|")} | ${f.severity} | ${f.verdict ?? "?"} |`), "",
  "## Confirmed by the model (to be checked before fixing)", "",
  ...ok.flatMap((f) => [`### ${f.id}`, `${f.summary}`, "", `Expected: ${f.expected}`, "", "```js", f.repro, "```", "Output:", "```", f.output.trim(), "```",
    ...(f.rOutput ? ["R:", "```r", f.r.trim(), "```", "```", f.rOutput.trim(), "```"] : []), `Verdict: ${f.reason}`, ""]),
  `Confirmed by the model: ${ok.length} of ${findings.length}`, ""].join("\n");
writeFileSync(join(ROOT, `experiments/${REPORT}-${tag}.md`), md);
writeFileSync(JSON_OUT, JSON.stringify(findings, null, 1));
console.log(`confirmed ${ok.length} of ${findings.length}: experiments/${REPORT}-${tag}.md`);
