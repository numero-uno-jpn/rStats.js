// Outsourced fixes by GLM-5.3 Flash on OpenRouter (1.44.3, the user's decision of 2026-12-13): for each group of
// briefs/debug/glm-fixes.json (findings of scripts/glm-review.mjs that Claude checked, experiments/review1443-glm-triage.md),
// the model gets the source files and the findings and answers with exact string edits and a vitest file. The edits
// are applied, the new test and the related tests and tsc run; on a failure the output goes back once; a group that
// still fails is reverted. A passing group is also run against the old source: its new tests must fail there.
// Report: experiments/review1443-glm-fix-<group>.md. Nothing is committed.
//
//   node scripts/glm-fix.mjs <group> | --all
import { readFileSync, writeFileSync, mkdirSync, appendFileSync, existsSync, rmSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const MODEL = "z-ai/glm-5.3-flash"; // the only model allowed (the user's decision)
const MAX_OUT = 131072;
// the provider (Modal) ignores reasoning.max_tokens: the thinking ran on to the whole 131072 tokens with no answer
// (three calls); an effort level instead (GLM_EFFORT, default "low")
const REASONING = { effort: process.env.GLM_EFFORT ?? "low" };
const ROOT = resolve(import.meta.dirname, "..");
const CONF = JSON.parse(readFileSync(join(ROOT, "briefs/debug/glm-fixes.json"), "utf8"));
const KEY = readFileSync(join(homedir(), ".config/openrouter/key"), "utf8").split("\n").map((l) => l.trim()).find((l) => l !== "" && !l.startsWith("#")) ?? "";
if (!/^sk-or-[\w-]+$/.test(KEY)) throw new Error("no OpenRouter key of the expected form in ~/.config/openrouter/key");
const redact = (s) => String(s).split(KEY).join("<key>");
process.on("uncaughtException", (e) => { console.error(redact(e?.stack ?? e)); process.exit(1); });
process.on("unhandledRejection", (e) => { console.error(redact(e?.stack ?? e)); process.exit(1); });
const WORK = join(homedir(), ".claude/jobs/e76da9c2/tmp/glm-fix");
mkdirSync(WORK, { recursive: true });
const LOG = join(WORK, "calls.log");

async function glm(system, user) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", "X-Title": "rStats.js fixes" },
      body: JSON.stringify({ model: MODEL, messages: [{ role: "system", content: system }, { role: "user", content: user }], temperature: 0.2,
        max_tokens: MAX_OUT, reasoning: REASONING, response_format: { type: "json_object" } }),
    });
    const body = await res.json().catch(() => ({}));
    appendFileSync(LOG, `${new Date().toISOString()} ${res.status} model=${body.model ?? "?"} finish=${body.choices?.[0]?.finish_reason ?? "?"} usage=${JSON.stringify(body.usage ?? {})}\n`);
    if (body.model !== undefined && !String(body.model).startsWith("z-ai/glm-5.3-flash")) throw new Error(`answered by ${body.model}, not ${MODEL}`);
    if (res.status === 402 || res.status === 403) throw new Error(`OpenRouter ${res.status}: ${redact(body?.error?.message ?? "").slice(0, 160)}`);
    const text = body.choices?.[0]?.message?.content;
    if (res.ok && typeof text === "string") {
      const t = text.replace(/^```(?:json)?\s*/m, "").replace(/```\s*$/m, "");
      try { return JSON.parse(t); } catch {}
      const a = t.indexOf("{"), b = t.lastIndexOf("}");
      if (a >= 0 && b > a) try { return JSON.parse(t.slice(a, b + 1)); } catch {}
      appendFileSync(LOG, `unparsable answer (${text.length} chars)\n`);
    } else appendFileSync(LOG, `error: ${redact(JSON.stringify(body)).slice(0, 400)}\n`);
  }
  throw new Error("no usable answer after 3 tries");
}

const SYSTEM = `You fix confirmed bugs in rStats.js, a TypeScript statistics library meant to match R. Rules:
- Clean room: do not use, quote or recall the source code of R or of any R package; follow R's documented behaviour and
  what R prints (the R outputs given with each finding).
- Minimal fixes: change only what each finding needs. No refactoring, no new features, no changes to doc comments
  (/** ... */) unless a finding is about them. Above each change put a short comment: // 1.44.3 (GLM <part> <id>): <why>.
- The library's conventions: an option given as null is a missing value (R's NA): numbers through naNumber(x) from
  "../internal/missing.js" (null becomes NaN, then the function's NaN check throws), logical and string options through
  rejectNullOptions(options, ["logicalKey"], ["choiceKey"]) from "../internal/missing.js"; undefined still means the
  default. An unknown string choice is an error with R's match.arg message: 'arg' should be one of "a", "b", "c".
  Errors are thrown as RangeError or TypeError (with R's message text where R gives one). Check the imports you need.
- Edits are exact string replacements: "old" must be copied exactly from the file as given (whitespace included) and
  occur once in it; "new" replaces it. Keep each "old" short but unique.
- A vitest file with one it() per finding, named with the finding's id, checking the corrected behaviour (the values
  R gives, or the error): it starts with
    import { describe, expect, it } from "vitest";
    import * as T from "../src/api-reference.js";
  and calls T.name(...). Use toBeCloseTo for numbers, toThrow(/part of the message/) for errors. A value outside an
  option's type (an unknown string, null) is passed with "as never" so that tsc accepts the test file. Each test must fail on
  the old code and pass on the fixed code.
Answer JSON only: {"edits":[{"file":"src/...","old":"...","new":"..."}],"test":"the whole test file","notes":"one line per finding"}`;

function run(cmd, args, timeout = 900_000) {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8", timeout, maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}
const tail = (s, n = 6000) => (s.length > n ? "…" + s.slice(-n) : s);

async function fixGroup(name) {
  const group = CONF.groups[name];
  const findings = group.items.map(([part, id]) => {
    const f = JSON.parse(readFileSync(join(ROOT, `experiments/review1443-glm-${part}.json`), "utf8")).find((x) => x.id === id);
    return { part, id, file: f.file, line: f.line, summary: f.summary, expected: f.expected, repro: f.repro, output: f.output, r: f.r, rOutput: f.rOutput, note: group.notes?.[`${part} ${id}`] };
  });
  const files = [...new Set([...findings.map((f) => f.file), ...(group.extraFiles ?? [])])];
  const original = Object.fromEntries(files.map((f) => [f, readFileSync(join(ROOT, f), "utf8")]));
  const testFile = `test/glm1443-${name}.test.ts`;
  const names = [...new Set(findings.flatMap((f) => [...String(f.repro).matchAll(/\bT\.([A-Za-z_$][\w$]*)/g)].map((m) => m[1])))];
  const related = readdirSync(join(ROOT, "test")).filter((t) => t.endsWith(".test.ts") && !t.startsWith("glm1443-"))
    .filter((t) => { const s = readFileSync(join(ROOT, "test", t), "utf8"); return names.some((n) => new RegExp(`\\b${n}\\b`).test(s)); }).slice(0, 40).map((t) => `test/${t}`);
  const report = [`# GLM fixes 1.44.3: ${name}`, "", `Findings: ${findings.map((f) => `${f.part} ${f.id}`).join(", ")}. Files: ${files.join(", ")}. Related tests: ${related.length}.`, ""];
  const sourceText = () => files.map((f) => `===== ${f} =====\n${readFileSync(join(ROOT, f), "utf8")}`).join("\n\n");
  let answer = await glm(SYSTEM, `Findings:\n${JSON.stringify(findings, null, 1)}\n\nThe files:\n\n${sourceText()}`);
  const apply = (a) => {
    const problems = [];
    for (const e of a.edits ?? []) {
      if (!files.includes(e.file)) { problems.push(`${e.file}: not one of the files given`); continue; }
      const cur = readFileSync(join(ROOT, e.file), "utf8");
      const n = cur.split(e.old).length - 1;
      if (n !== 1) { problems.push(`${e.file}: "old" occurs ${n} times: ${String(e.old).slice(0, 120)}`); continue; }
      writeFileSync(join(ROOT, e.file), cur.replace(e.old, () => e.new));
    }
    if (typeof a.test === "string" && a.test.includes("vitest")) writeFileSync(join(ROOT, testFile), a.test);
    return problems;
  };
  const check = () => {
    const t = run("npx", ["vitest", "run", testFile, ...related]);
    const c = run("npx", ["tsc", "--noEmit", "-p", "."], 600_000);
    return { ok: t.ok && c.ok && existsSync(join(ROOT, testFile)), out: `${t.ok ? "tests: pass" : `tests:\n${tail(t.out)}`}\n${c.ok ? "tsc: pass" : `tsc:\n${tail(c.out, 3000)}`}` };
  };
  let problems = apply(answer), res = check();
  report.push(`Round 1: ${problems.length} edit problems; ${res.ok ? "pass" : "fail"}`, "", ...problems.map((p) => `- ${p}`), "");
  if (problems.length > 0 || !res.ok) {
    const diff = run("git", ["diff", "--", ...files]).out;
    answer = await glm(SYSTEM, `Your edits were applied where they matched. Problems:\n${problems.join("\n") || "(none)"}\n\nCheck output:\n${res.out}\n\nThe diff so far:\n${tail(diff, 20000)}\n\nYour test file:\n${existsSync(join(ROOT, testFile)) ? readFileSync(join(ROOT, testFile), "utf8") : "(none)"}\n\nFindings:\n${JSON.stringify(findings, null, 1)}\n\nThe files as they are now:\n\n${sourceText()}\n\nGive further edits against the files as they are now (or reverting ones), and the whole test file again.`);
    problems = apply(answer); res = check();
    report.push(`Round 2: ${problems.length} edit problems; ${res.ok ? "pass" : "fail"}`, "", ...problems.map((p) => `- ${p}`), "");
  }
  if (!res.ok) {
    for (const [f, s] of Object.entries(original)) writeFileSync(join(ROOT, f), s);
    if (existsSync(join(ROOT, testFile))) rmSync(join(ROOT, testFile));
    report.push("**Reverted** (still failing):", "```", tail(res.out, 4000), "```");
  } else {
    // the new tests against the old source: each should fail there
    const fixed = Object.fromEntries(files.map((f) => [f, readFileSync(join(ROOT, f), "utf8")]));
    for (const [f, s] of Object.entries(original)) writeFileSync(join(ROOT, f), s);
    const old = run("npx", ["vitest", "run", testFile]);
    for (const [f, s] of Object.entries(fixed)) writeFileSync(join(ROOT, f), s);
    const m = /Tests\s+(?:(\d+) failed)?[^\n]*?(?:(\d+) passed)?/.exec(old.out.replace(/\x1b\[[0-9;]*m/g, ""));
    report.push(`**Passed.** Against the old source: ${m?.[1] ?? 0} failed, ${m?.[2] ?? 0} passed (each new test should fail there).`, "", `Notes: ${answer.notes ?? ""}`, "", "```", run("git", ["diff", "--stat", "--", ...files]).out.trim(), "```");
  }
  writeFileSync(join(ROOT, `experiments/review1443-glm-fix-${name}.md`), report.join("\n") + "\n");
  console.log(`${name}: ${res.ok ? "passed" : "reverted"}`);
}

// (--all: the groups not marked done)
const which = process.argv[2] === "--all" ? Object.keys(CONF.groups).filter((g) => !CONF.groups[g].done) : [process.argv[2]];
for (const g of which) await fixGroup(g).catch((e) => console.log(`${g}: failed: ${redact(e.message)}`)); // one at a time: the groups touch different files, but the tests share the tree
