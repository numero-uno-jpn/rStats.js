#!/usr/bin/env node
/**
 * The A3/A4 pilot of 1.45.0 (experiments/cs145-pilot/): the sample of 20 functions and the comparison report.
 *
 *   node scripts/rstats-cs/pilot-cs145.mjs sample            → experiments/cs145-pilot/sample.json
 *   node scripts/rstats-cs/pilot-cs145.mjs report <dir>...   → experiments/cs145-pilot/comparison.{json,md}
 *
 * Sample rule (reproducible): only catalogue status scaffold (pending fields). Ten groups: tests (area
 * hypothesis-tests, src/htest), distributions, descriptive, regression/glm (areas regression and
 * generalized-linear-models), mixed, emmeans, multivariate, timeseries, meta (src/meta), survival/other (the rest).
 * Within a group, functions are ranked by sha256("cs145-pilot|" + name). Pick 1: the first with at least one option
 * field and fuzz1351 cases (emmeans itself in the emmeans group, for its ordinal-only options; in survival/other the
 * first whose name or source matches surv|cox). Pick 2: the next one; in the groups distributions, regression/glm,
 * timeseries and survival/other it must have no fuzz1351 case (if the group has one), elsewhere any.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SPEC = join(ROOT, "spec/rstats-cs");
const OUT = join(ROOT, "experiments/cs145-pilot");
const [cmd, ...rest] = process.argv.slice(2);

function sample() {
  const catalog = JSON.parse(readFileSync(join(SPEC, "catalog.json"), "utf8")).catalog.filter((e) => e.status === "scaffold");
  const info = catalog.map((e) => {
    const s = JSON.parse(readFileSync(join(SPEC, e.spec), "utf8"));
    const src = s.implementations.typescript.source;
    const options = s.contract.overloads.some((o) => (o.arguments ?? []).some((a) => (a.options ?? []).length > 0));
    const fuzz = (s.verification?.fuzz ?? []).reduce((a, f) => a + f.cases, 0);
    const examples = (s.documentation?.tsdoc?.examples ?? []).length;
    let group;
    if (e.area === "hypothesis-tests" && src.startsWith("src/htest/")) group = "tests";
    else if (src.startsWith("src/meta/")) group = "meta";
    else if (["distributions", "descriptive", "mixed", "emmeans", "multivariate", "timeseries"].includes(e.area)) group = e.area;
    else if (["regression", "generalized-linear-models"].includes(e.area)) group = "regression/glm";
    else group = "survival/other";
    const rank = createHash("sha256").update(`cs145-pilot|${e.name}`).digest("hex");
    return { name: e.name, spec: e.spec, area: e.area, source: src, group, options, fuzz, examples, rank };
  });
  const groups = ["tests", "distributions", "descriptive", "regression/glm", "mixed", "emmeans", "multivariate", "timeseries", "meta", "survival/other"];
  const noFuzzGroups = new Set(["distributions", "regression/glm", "timeseries", "survival/other"]);
  const picks = [];
  for (const g of groups) {
    const list = info.filter((f) => f.group === g).sort((a, b) => a.rank.localeCompare(b.rank));
    const first = g === "emmeans" ? list.find((f) => f.name === "emmeans")
      : list.find((f) => f.options && f.fuzz > 0 && (g !== "survival/other" || /surv|cox/i.test(`${f.name} ${f.source}`)));
    const others = list.filter((f) => f !== first);
    const second = (noFuzzGroups.has(g) ? others.find((f) => f.fuzz === 0) : undefined) ?? others[0];
    for (const [pick, f] of [[1, first], [2, second]]) if (f) picks.push({ group: g, pick, name: f.name, spec: f.spec, options: f.options, fuzzCases: f.fuzz, examples: f.examples });
  }
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "sample.json"), `${JSON.stringify({ rule: "scripts/rstats-cs/pilot-cs145.mjs (header)", functions: picks }, null, 1)}\n`);
  for (const p of picks) console.log(`${p.group.padEnd(15)} ${p.pick} ${p.name.padEnd(24)} options ${p.options ? "y" : "n"} fuzz ${p.fuzzCases} examples ${p.examples}`);
}

/** Seeded choice (mulberry32). */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function report(dirs) {
  const rows = [];
  const labels = [];
  const kinds = ["label", "choice", "constraint", "applies", "error", "details", "constraint-none"];
  for (const d of dirs) {
    const fill = JSON.parse(readFileSync(join(d, "fill-summary.json"), "utf8"));
    const ver = JSON.parse(readFileSync(join(d, "verify-summary.json"), "utf8"));
    // the shared ledger of the pilot (one budget for the three models), this model's lines
    const ledgerPath = existsSync(join(d, "ledger.jsonl")) ? join(d, "ledger.jsonl") : join(OUT, "ledger.jsonl");
    const ledger = readFileSync(ledgerPath, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((r) => r.model === fill.model);
    const answers = fill.items.map((i) => JSON.parse(readFileSync(join(d, "answers", `${i.name}.json`), "utf8")));
    const sum = (k) => ledger.reduce((a, r) => a + (r[k] ?? 0), 0);
    const claims = ver.results.flatMap((r) => r.claims);
    const threwOther = claims.filter((c) => c.kind === "error" && c.threwOther).length;
    const validThrew = claims.filter((c) => c.refutedBy === "valid value threw").length;
    rows.push({
      model: fill.model, functions: fill.functions, ok: fill.items.filter((i) => i.ok).length,
      parseFailures: answers.filter((a) => a.unparsable).length,
      unparsableTries: existsSync(join(d, "calls.log")) ? readFileSync(join(d, "calls.log"), "utf8").split("\n").filter((l) => l.includes("unparsable")).length : 0, truncations: ledger.filter((r) => r.finish === "length").length,
      otherFailures: answers.filter((a) => !a.ok && !a.unparsable).map((a) => `${a.name}: ${a.error}`),
      calls: ledger.length, retries: ledger.filter((r) => r.attempt > 1).length,
      promptTokens: sum("prompt"), completionTokens: sum("completion"), reasoningTokens: sum("reasoning"), cachedTokens: sum("cached"),
      cost: ledger.reduce((a, r) => a + (r.cost ?? 0), 0), fillWallMs: fill.wallMs, verifyWallMs: ver.wallMs,
      rejectedItems: answers.reduce((a, x) => a + (x.rejected?.length ?? 0), 0), errorThrewOther: threwOther, constraintValidThrew: validThrew,
      totals: ver.totals,
    });
    // 10 label pairs, fixed seed
    const all = [];
    for (const a of answers) for (const c of a.answer?.controls ?? []) if (c.label?.en && c.label?.ja) all.push({ fn: a.name, path: c.path, en: c.label.en, ja: c.label.ja });
    all.sort((x, y) => `${x.fn}|${x.path}`.localeCompare(`${y.fn}|${y.path}`));
    const r = rng(145);
    const chosen = [];
    while (chosen.length < Math.min(10, all.length)) { const i = Math.floor(r() * all.length); if (!chosen.includes(i)) chosen.push(i); }
    labels.push({ model: fill.model, pairs: chosen.sort((a, b) => a - b).map((i) => all[i]) });
  }
  writeFileSync(join(OUT, "comparison.json"), `${JSON.stringify({ rows, labels }, null, 1)}\n`);
  const f = (t) => `${t.verified}/${t.refuted}/${t.unverifiable}`;
  const md = [
    "# rStats-CS A3/A4 pilot: three models on the same 20 functions", "",
    "Cells of claim kinds: verified / refuted / unverifiable (labels and choices: mechanical checks only).", "",
    `| model | ok | parse fail (tries) | truncated | ${kinds.join(" | ")} | error: threw another | constraint refuted by a valid value throwing | rejected items | tokens in/out (reasoning) | cost USD | fill wall s | verify wall s |`,
    `|---|---:|---:|---:|${kinds.map(() => "---").join("|")}|---:|---:|---:|---|---:|---:|---:|`,
    ...rows.map((r) => `| ${r.model} | ${r.ok}/${r.functions} | ${r.parseFailures} (${r.unparsableTries}) | ${r.truncations} | ${kinds.map((k) => f(r.totals[k])).join(" | ")} | ${r.errorThrewOther} | ${r.constraintValidThrew} | ${r.rejectedItems} | ${r.promptTokens}/${r.completionTokens} (${r.reasoningTokens}) | ${r.cost.toFixed(4)} | ${(r.fillWallMs / 1000).toFixed(0)} | ${(r.verifyWallMs / 1000).toFixed(0)} |`),
    "", "## Label pairs (10 per model, seed 145)", "",
    ...labels.flatMap((l) => [`### ${l.model}`, "", "| function | control | en | ja |", "|---|---|---|---|", ...l.pairs.map((p) => `| ${p.fn} | ${p.path} | ${p.en} | ${p.ja} |`), ""]),
  ];
  writeFileSync(join(OUT, "comparison.md"), `${md.join("\n")}\n`);
  console.log(md.slice(0, 8).join("\n"));
}

if (cmd === "sample") sample();
else if (cmd === "report") report(rest.map((d) => resolve(d)));
else { console.error("usage: pilot-cs145.mjs sample | report <dir>..."); process.exit(1); }
