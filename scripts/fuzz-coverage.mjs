// Counts what the comparisons with R on random and real inputs reach (1.35.1, briefs/check-1.35.1.ja.md section 2):
//
//   node scripts/fuzz-coverage.mjs [--write-todo] [--from-experiments] [--no-write] [--extra experiments/<name>.json ...]
//
// writes briefs/check-1.35.1/coverage.json and prints a one-screen summary. The list it counts against:
//
//   functions  every export compared with R (test/comparisons.json "compared") that has a counterpart in R (its doc
//              comment names one; docs/r-functions.md is generated from the same sentences, scripts/r-index.mjs)
//   options    every (function, key) of the options table of scripts/option-keys.mjs (top-level keys and nested keys
//              under their path, "control.maxiter"), and every (function, key, value) where the key's type is a union
//              of string or number literals (booleans left out; the abbreviations in fn-map.json "aliases" folded)
//   axes       the kinds of input of section 2 (AXES below) that apply to the function (APPLIES below)
//
// The cases: every experiment of test/fixtures/fuzz135.json and of test/fixtures/fuzz1351/*.json (or .json.gz; the
// largeN cases of <area>-large.json.gz added to their experiments); with
// --from-experiments also experiments/fuzz1351-<area>.json (not yet in a fixture; the smoke test left out), and each
// --extra file. A case's `fn` (R's name) goes to an export by briefs/check-1.35.1/fn-map.json, else by R's name in the
// index when exactly one export has it; an unknown `fn` is an error. A case reaches its export ("direct") and the
// exports in the map's `also` ("via"); a function is reached when either count is above 0. Its options reach keys as
// fn-map.json says (by default the camelCase name of R's option on the export); its input's names that are keys of the
// export count too (escalc's ai, predict's newdata). Its axes are the case's `axes` when it has them, else inferred
// from the input by inferAxes below.
//
// Not reached and not exempt (briefs/check-1.35.1/exempt.json, each item with its reason) is "uncovered"; an exempt
// option marked "combinations": true leaves out its factor's pairs and triples too. The test
// test/fuzzCoverage.test.ts fails on an uncovered function, key or value that is not in briefs/check-1.35.1/todo.json
// (written by --write-todo), and on an item of todo.json that is no longer uncovered; the axes are reported only.
//
// Needs Node 22.18 or later (loads a .ts helper).

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { collectFunctions, rSentences } from "../test/helpers/docComments.ts";
import { caseCombos, comboText, factorTuples, levelCombos, levelIndex, listHash, machineGroups, machineLevels } from "./fuzz-factors.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const DIR = "briefs/check-1.35.1";
export const COVERAGE = `${DIR}/coverage.json`;
export const TODO = `${DIR}/todo.json`;
const FACTORS = `${DIR}/factors`;

/**
 * The axes of section 2. Inferred from the input (inferAxes) unless marked "declared": those the input cannot show
 * (a scale by a power of 2, separation, a singular design), counted only from a case's own `axes`.
 */
export const AXES = {
  na: "a missing value (NA, NaN or null) in a numeric vector",
  ties: "a repeated value in a numeric vector of length 3 or more",
  constant: "a numeric vector of length 2 or more whose finite values are all equal",
  single: "the longest numeric vector has length 1",
  smallN: "the longest numeric vector has length 2 to 5",
  largeN: "the longest numeric vector has length 10000 or more",
  scaleHuge: "a finite value with |v| >= 1e100",
  scaleTiny: "a finite value with 0 < |v| <= 1e-100",
  pow2: "the data scaled by a power of 2 (declared)",
  offset: "a numeric vector (3 or more finite values) with |mean| >= 1e6 sd > 0",
  outlier: "a numeric vector (5 or more finite values) with a value farther than 10 MAD from the median (MAD > 0)",
  weights0: "a weight of 0 (input or option named w, wt, wts, weights, priorWeights)",
  weightsExtreme: "positive weights whose ratio is 1e6 or more",
  weightsFrac: "a weight that is not an integer",
  separation: "separation in a binary or count model (declared)",
  singular: "a singular design (declared; models from a formula, those with the key contrasts)",
  optionsCombined: "two or more options given together",
};
const DECLARED = new Set(["pow2", "separation", "singular"]);
const BASE_AXES = ["na", "ties", "constant", "single", "smallN", "largeN", "scaleHuge", "scaleTiny", "pow2", "offset", "outlier"];

/** The axes that apply to a function, from its option keys and parameters */
function applies(info) {
  const out = [...BASE_AXES];
  if (info.keys.includes("weights")) out.push("weights0", "weightsExtreme", "weightsFrac");
  if (info.keys.includes("family") || info.keys.includes("family.family")) out.push("separation");
  if (info.params.has("formula") && info.keys.includes("contrasts")) out.push("singular");
  if (info.topKeys >= 2) out.push("optionsCombined");
  return out;
}

const NA_TOKENS = new Set(["NA", "NaN"]);
const isNumeric = (x) =>
  x === null || typeof x === "number" || (typeof x === "string" && (NA_TOKENS.has(x) || /^[-+]?(Inf|\d|\.\d)/.test(x)));
const NUMBER = /^[-+]?(\d|\.\d)/;
const WEIGHT_NAME = /^(w|wt|wts|weights?|priorWeights)$/i;

/** The numeric vectors of an input (arrays of numbers or R's number strings), with the name they are under */
function vectors(v, name, out) {
  if (Array.isArray(v)) {
    if (v.length > 0 && v.every(isNumeric)) out.push({ name, values: v.map((x) => (x === null || NA_TOKENS.has(x) ? NaN : Number(x))) });
    else for (const e of v) if (e !== null && typeof e === "object") vectors(e, name, out);
  } else if (v !== null && typeof v === "object") {
    for (const [k, e] of Object.entries(v)) vectors(e, k, out);
  }
  return out;
}

/** The axes of a case without its own `axes`: the rules of AXES, on the numeric vectors of its input and options */
export function inferAxes(c) {
  const axes = new Set();
  const vecs = vectors(c.input ?? {}, "", []);
  const weights = [...vecs.filter((x) => WEIGHT_NAME.test(x.name)), ...vectors(c.opts ?? {}, "", []).filter((x) => WEIGHT_NAME.test(x.name))];
  const data = vecs.filter((x) => !WEIGHT_NAME.test(x.name));
  const longest = Math.max(0, ...data.map((x) => x.values.length));
  if (longest === 1) axes.add("single");
  if (longest >= 2 && longest <= 5) axes.add("smallN");
  if (longest >= 10000) axes.add("largeN");
  for (const { values } of data) {
    const fin = values.filter(Number.isFinite);
    if (values.some(Number.isNaN)) axes.add("na");
    if (values.length >= 3 && new Set(fin).size < fin.length) axes.add("ties");
    if (fin.length >= 2 && new Set(fin).size === 1) axes.add("constant");
    if (fin.some((v) => Math.abs(v) >= 1e100)) axes.add("scaleHuge");
    if (fin.some((v) => v !== 0 && Math.abs(v) <= 1e-100)) axes.add("scaleTiny");
    if (fin.length >= 3) {
      const mean = fin.reduce((a, b) => a + b, 0) / fin.length;
      const sd = Math.sqrt(fin.reduce((a, b) => a + (b - mean) ** 2, 0) / (fin.length - 1));
      if (sd > 0 && Math.abs(mean) >= 1e6 * sd) axes.add("offset");
    }
    if (fin.length >= 5) {
      const med = median(fin);
      const mad = median(fin.map((v) => Math.abs(v - med)));
      if (mad > 0 && fin.some((v) => Math.abs(v - med) > 10 * mad)) axes.add("outlier");
    }
  }
  for (const { values } of weights) {
    const fin = values.filter(Number.isFinite);
    if (fin.includes(0)) axes.add("weights0");
    const pos = fin.filter((v) => v > 0);
    if (pos.length >= 2 && Math.max(...pos) / Math.min(...pos) >= 1e6) axes.add("weightsExtreme");
    if (fin.some((v) => !Number.isInteger(v))) axes.add("weightsFrac");
  }
  if (Object.keys(c.opts ?? {}).length >= 2) axes.add("optionsCombined");
  return [...axes];
}

function median(v) {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** R's option name as rStats.js's (camelOptions of test/helpers/fuzz.ts) */
const camel = (k) => k.split(".").map((p, i) => (i === 0 ? p : p.charAt(0).toUpperCase() + p.slice(1))).join("");
const readJson = (path) => JSON.parse(path.endsWith(".gz") ? gunzipSync(readFileSync(path)).toString("utf8") : readFileSync(path, "utf8"));
const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/** The options table of scripts/option-keys.mjs */
function optionTable() {
  const dir = mkdtempSync(join(tmpdir(), "fuzz-coverage-"));
  try {
    const path = join(dir, "table.json");
    const run = spawnSync(process.execPath, ["scripts/option-keys.mjs", "--table", path], { cwd: root, encoding: "utf8" });
    if (run.status !== 0) throw new Error(`scripts/option-keys.mjs failed: ${run.stderr}`);
    return JSON.parse(readFileSync(path, "utf8")).functions;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The experiments: name -> cases */
function experiments({ fromExperiments = false, extra = [] } = {}) {
  const out = new Map();
  const add = (name, doc) => out.set(name, doc.cases ?? []);
  const group = (path) => {
    const doc = readJson(path);
    if (doc.experiments) for (const [name, e] of Object.entries(doc.experiments)) add(name, e);
    else add(path.replace(/^.*\//, "").replace(/\.json(\.gz)?$/, ""), doc);
  };
  group(`${root}test/fixtures/fuzz135.json`);
  const dir = `${root}test/fixtures/fuzz1351`;
  if (existsSync(dir)) {
    const files = readdirSync(dir).sort();
    for (const f of files) if (/\.json(\.gz)?$/.test(f) && !/-large\.json\.gz$/.test(f)) group(`${dir}/${f}`);
    // the largeN cases that oracle/fuzz1351.R keeps apart in <area>-large.json.gz: added to their experiment's cases
    for (const f of files) {
      if (!/-large\.json\.gz$/.test(f)) continue;
      for (const [name, e] of Object.entries(readJson(`${dir}/${f}`).experiments)) out.set(name, [...(out.get(name) ?? []), ...e.cases]);
    }
  }
  if (fromExperiments) {
    for (const f of readdirSync(`${root}experiments`).sort()) {
      if (/^fuzz1351-.*\.json$/.test(f) && !/^fuzz1351-smoke/.test(f) && !/-shrink\d+\.json$/.test(f)) add(f.replace(/\.json$/, ""), readJson(`${root}experiments/${f}`));
    }
  }
  for (const p of extra) add(p.replace(/^.*\//, "").replace(/\.json(\.gz)?$/, ""), readJson(p.startsWith("/") ? p : `${root}${p}`));
  return out;
}

/**
 * The factors, groups and combinations of every function (scripts/fuzz-factors.mjs): the machine's, or a person's where
 * the factors file marks them edited. A machine entry of a file that differs from the machine's now is a problem (run
 * --write-factors); with `write` the files are written (the edited entries kept).
 */
function readFactors(fns, problems, write) {
  const byArea = new Map();
  for (const f of fns.values()) {
    if (!byArea.has(f.area)) {
      const path = `${root}${FACTORS}/${f.area}.json`;
      byArea.set(f.area, { path, old: existsSync(path) ? readJson(path).functions ?? {} : undefined, out: {} });
    }
    const file = byArea.get(f.area);
    const old = file.old?.[f.name] ?? {};
    const entry = { factors: {} };
    // keys with nested keys are left out (their nested keys stand for them)
    const keys = f.keys.filter((k) => !f.keys.some((x) => x.startsWith(`${k}.`)));
    f.factors = [];
    for (const k of keys) {
      const machine = { levels: machineLevels(k, f.kinds[k] ?? [], f.values[k] ?? [], f.file) };
      const kept = old.factors?.[k];
      const spec = kept?.edited ? kept : machine;
      if (!write && file.old !== undefined && kept !== undefined && !kept.edited && JSON.stringify(kept) !== JSON.stringify(machine)) {
        problems.push(`${FACTORS}/${f.area}.json: ${f.name} ${k} is not the machine's now (run --write-factors, or mark it edited)`);
      }
      entry.factors[k] = spec;
      f.factors.push({ name: k, levels: spec.levels });
    }
    const axes = old.axesEdited ? old.axes : f.axes;
    entry.axes = axes;
    if (old.axesEdited) entry.axesEdited = true;
    for (const a of axes) f.factors.push({ name: `@${a}`, axis: a, levels: [{ level: "no", absent: true }, { level: "yes" }] });
    const groups = old.groupsEdited ? old.groups : machineGroups(root, f.file, f.keys);
    if (!write && file.old !== undefined && old.groups !== undefined && !old.groupsEdited && JSON.stringify(old.groups) !== JSON.stringify(groups)) {
      problems.push(`${FACTORS}/${f.area}.json: the groups of ${f.name} are not the machine's now (run --write-factors, or mark them edited)`);
    }
    entry.groups = groups;
    if (old.groupsEdited) entry.groupsEdited = true;
    // the combinations R refuses (a person's, kept): not required, and no row of an array has one (scripts/fuzz-array.mjs)
    if (old.forbidden !== undefined) entry.forbidden = old.forbidden;
    f.forbidden = old.forbidden ?? [];
    if (!write && file.old !== undefined && file.old[f.name] === undefined) problems.push(`${FACTORS}/${f.area}.json has no ${f.name} (run --write-factors)`);
    f.groups = groups;
    f.tuples = factorTuples(f.factors, groups);
    f.covered = { pairs: new Set(), triples: new Set() };
    file.out[f.name] = entry;
  }
  const written = [];
  for (const [area, file] of byArea) {
    if (file.old === undefined && !write) problems.push(`${FACTORS}/${area}.json is missing (run --write-factors)`);
    if (!write) continue;
    const lines = Object.entries(file.out).map(([name, e]) => {
      const fs = Object.entries(e.factors).map(([k, v]) => `      ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
      const extra = [
        `"axes": ${JSON.stringify(e.axes)}`,
        ...(e.axesEdited ? ['"axesEdited": true'] : []),
        `"groups": ${JSON.stringify(e.groups)}`,
        ...(e.groupsEdited ? ['"groupsEdited": true'] : []),
        ...(e.forbidden ? [`"forbidden": ${JSON.stringify(e.forbidden)}`] : []),
      ];
      return `    ${JSON.stringify(name)}: {\n      ${extra.join(",\n      ")},\n      "factors": {${fs.length ? `\n  ${fs.join(",\n  ")}\n      ` : ""}}\n    }`;
    });
    const text = [
      "{",
      `  "$comment": "The factors of the combinatorial coverage of the area ${area} (written by node scripts/fuzz-coverage.mjs --write-factors; scripts/fuzz-factors.mjs has the rules). A person may correct a factor's levels (mark it \\"edited\\": true), the axes (\\"axesEdited\\": true) or the groups (\\"groupsEdited\\": true); those are kept.",`,
      '  "functions": {',
      lines.join(",\n"),
      "  }",
      "}",
      "",
    ].join("\n");
    mkdirSync(`${root}${FACTORS}`, { recursive: true });
    writeFileSync(file.path, text);
    written.push(`${FACTORS}/${area}.json`);
  }
  return written;
}

/** Checks the exempt list: every item with a reason and naming something in the list */
function readExempt(fns, problems) {
  const path = `${root}${DIR}/exempt.json`;
  const ex = existsSync(path) ? readJson(path) : {};
  const out = { functions: new Map(), options: new Map(), values: new Map(), axes: new Map(), combos: new Map() };
  const needReason = (kind, item) => {
    if (typeof item.reason !== "string" || item.reason.trim().length < 10) problems.push(`exempt.json ${kind}: ${JSON.stringify(item)} has no reason`);
  };
  for (const item of ex.functions ?? []) {
    needReason("functions", item);
    if (!fns.has(item.fn)) problems.push(`exempt.json functions: ${item.fn} is not in the list`);
    out.functions.set(item.fn, item.reason);
  }
  for (const item of ex.options ?? []) {
    needReason("options", item);
    if (!fns.get(item.fn)?.keys.includes(item.key)) problems.push(`exempt.json options: ${item.fn} ${item.key} is not in the list`);
    out.options.set(`${item.fn} ${item.key}`, item.reason);
  }
  for (const item of ex.values ?? []) {
    needReason("values", item);
    if (!fns.get(item.fn)?.values[item.key]?.includes(String(item.value))) problems.push(`exempt.json values: ${item.fn} ${item.key}=${item.value} is not in the list`);
    out.values.set(`${item.fn} ${item.key} ${item.value}`, item.reason);
  }
  for (const item of ex.axes ?? []) {
    needReason("axes", item);
    if (!fns.get(item.fn)?.axes.includes(item.axis)) problems.push(`exempt.json axes: ${item.axis} does not apply to ${item.fn}`);
    out.axes.set(`${item.fn} ${item.axis}`, item.reason);
  }
  // a combination of levels ("*": any level of that factor) left out of the pairs and triples that contain it; the
  // forbidden combinations of the factors files (R refuses them) are such items too
  const forbidden = [...fns.values()].flatMap((f) => (f.forbidden ?? []).map((x) => ({ fn: f.name, levels: x.levels, reason: x.reason, from: "forbidden" })));
  for (const item of [...(ex.combos ?? []), ...forbidden]) {
    needReason(item.from ?? "combos", item);
    const f = fns.get(item.fn);
    const want = Object.entries(item.levels ?? {}).map(([name, level]) => {
      const i = f?.factors.findIndex((x) => x.name === name) ?? -1;
      const a = level === "*" ? -1 : (f?.factors[i]?.levels.findIndex((l) => l.level === level) ?? -1);
      if (i < 0 || (level !== "*" && a < 0)) problems.push(`exempt.json combos: ${item.fn} has no factor level ${name}=${level}`);
      return [i, a];
    });
    if (want.length < 2) problems.push(`exempt.json combos: ${JSON.stringify(item)} names fewer than 2 factors`);
    const match = (key) => {
      const parts = new Map(key.split("|").map((p) => p.split(".").map(Number)));
      return want.every(([i, a]) => parts.has(i) && (a < 0 || parts.get(i) === a));
    };
    if (!out.combos.has(item.fn)) out.combos.set(item.fn, []);
    out.combos.get(item.fn).push(match);
  }
  // an exempt option marked "combinations": true (1.48.0 B3b: lme4's optimiser options, accepted without effect) leaves
  // out every pair and triple of its factor too, at any level: with nothing to compare for the option, there is
  // nothing for its combinations
  for (const item of ex.options ?? []) {
    if (item.combinations === undefined) continue;
    const i = fns.get(item.fn)?.factors.findIndex((x) => x.name === item.key) ?? -1;
    if (item.combinations !== true || i < 0) {
      problems.push(`exempt.json options: ${item.fn} ${item.key} "combinations" must be true and name a factor of the function`);
      continue;
    }
    if (!out.combos.has(item.fn)) out.combos.set(item.fn, []);
    out.combos.get(item.fn).push((key) => key.split("|").some((p) => Number(p.slice(0, p.indexOf("."))) === i));
  }
  return out;
}

/**
 * The coverage: per function its counts, and the uncovered functions, keys and values. `problems` are errors of the
 * inputs (an unknown fn, a bad map or exempt item); the test fails on them.
 */
export function coverage(options = {}) {
  const problems = [];
  const compared = readJson(`${root}test/comparisons.json`).compared;
  const map = readJson(`${root}${DIR}/fn-map.json`);
  // the exports with R's counterpart, their area (the first entry that exports them) and R's names
  const fns = new Map();
  const byR = new Map();
  const exported = new Set();
  for (const f of collectFunctions(root)) {
    exported.add(f.name);
    if (fns.has(f.name)) continue;
    const s = rSentences(f.comments).sentences[0];
    if (s === undefined || s.kind === "none" || !(f.name in compared)) continue;
    const r = s.names.map((n) => n.replace(/\(\)$/, ""));
    fns.set(f.name, { name: f.name, area: f.entry, file: f.file, r, keys: [], values: {}, kinds: {}, params: new Set(), topKeys: 0 });
    for (const n of r) {
      const bare = n.replace(/^[\w.]+::/, "");
      if (!byR.has(bare)) byR.set(bare, []);
      if (!byR.get(bare).includes(f.name)) byR.get(bare).push(f.name);
    }
  }
  // keys and values from the options table
  const keysOf = new Map();
  for (const t of optionTable()) {
    const keys = [];
    const values = {};
    const kinds = {};
    for (const pos of Object.values(t.byPosition)) {
      for (const [k, ks] of Object.entries(pos.kinds ?? {})) {
        const list = (kinds[k] ??= []);
        for (const x of ks) if (!list.includes(x)) list.push(x);
      }
      for (const k of pos.keys) if (!keys.includes(k)) keys.push(k);
      for (const [path, ks] of Object.entries(pos.nested ?? {})) for (const k of ks) if (!keys.includes(`${path}.${k}`)) keys.push(`${path}.${k}`);
      for (const [k, vs] of Object.entries(pos.values ?? {})) {
        const list = (values[k] ??= []);
        for (const v of vs) if (!list.includes(String(v))) list.push(String(v));
      }
    }
    const params = new Set(t.signatures.flatMap((s) => s.params));
    keysOf.set(t.name, { keys, values, kinds, params, topKeys: keys.filter((k) => !k.includes(".")).length });
  }
  const aliasOf = (fn, key) => ({ ...(map.aliases?.["*"]?.[key] ?? {}), ...(map.aliases?.[fn]?.[key] ?? {}) });
  for (const f of fns.values()) {
    const t = keysOf.get(f.name);
    if (t !== undefined) {
      f.keys = t.keys;
      f.kinds = t.kinds;
      f.params = t.params;
      f.topKeys = t.topKeys;
      for (const [k, vs] of Object.entries(t.values)) {
        const alias = aliasOf(f.name, k);
        f.values[k] = vs.filter((v) => !(v in alias));
      }
    }
    f.axes = applies(f);
  }
  const factorFiles = readFactors(fns, problems, options.writeFactors === true);
  const exempt = readExempt(fns, problems);

  // where each fn of the cases goes
  const targets = new Map();
  const target = (fn) => {
    if (targets.has(fn)) return targets.get(fn);
    let t;
    const m = map.functions?.[fn];
    if (m !== undefined) {
      t = { export: m.export, also: m.also ?? [], options: m.options ?? {} };
    } else {
      const e = byR.get(fn) ?? [];
      if (e.length === 1) t = { export: e[0], also: [], options: {} };
      else problems.push(`fn ${fn}: ${e.length === 0 ? "no export has this R name" : `R name of ${e.join(", ")}`} (add it to ${DIR}/fn-map.json)`);
    }
    if (t !== undefined) {
      for (const x of [t.export, ...t.also]) if (!fns.has(x)) problems.push(`fn-map.json ${fn}: ${x} is not an export compared with R`);
    }
    targets.set(fn, t);
    return t;
  };

  const count = { direct: {}, via: {}, keys: {}, values: {}, axes: {} };
  const inc = (o, k, n = 1) => (o[k] = (o[k] ?? 0) + n);
  const unmatchedOptions = {};
  const unmatchedValues = {};
  const unmatchedLevels = {};
  const sources = [];
  for (const [name, cases] of experiments(options)) {
    sources.push({ experiment: name, cases: cases.length });
    for (const c of cases) {
      const t = target(c.fn);
      if (t === undefined || !fns.has(t.export)) continue;
      inc(count.direct, t.export);
      for (const x of t.also) inc(count.via, x);
      // the values the case gives to the keys of its export (for the combinations)
      const given = {};
      // one key of an export reached, with its value(s)
      const hit = (exp, key, value, valueMap) => {
        const f = fns.get(exp);
        if (f === undefined || !f.keys.includes(key)) {
          inc(unmatchedOptions, `${c.fn}: ${exp}/${key}`);
          return;
        }
        inc(count.keys, `${exp} ${key}`);
        if (exp === t.export) {
          const mapped = valueMap !== undefined && !Array.isArray(value) && String(value) in valueMap ? valueMap[String(value)] : value;
          given[key] = typeof mapped === "string" ? (aliasOf(exp, key)[mapped] ?? mapped) : mapped;
        }
        const list = f.values[key];
        if (list === undefined) return;
        const alias = aliasOf(exp, key);
        for (const raw of [value].flat(Infinity)) {
          let v = valueMap !== undefined && String(raw) in valueMap ? valueMap[String(raw)] : raw;
          if (typeof v !== "string" && typeof v !== "number") continue;
          // a number where the type takes any number besides its string literals (hist's breaks, supsmu's span)
          if (NUMBER.test(String(v)) && !list.some((x) => NUMBER.test(x))) continue;
          v = alias[String(v)] ?? String(v);
          if (list.includes(v)) inc(count.values, `${exp} ${key} ${v}`);
          else inc(unmatchedValues, `${c.fn}: ${exp}/${key}=${v}`);
        }
      };
      // where an option of R goes: [export, key, valueMap] or null
      const place = (rKey, spec) => {
        if (spec === null) return null;
        if (spec === undefined) return [t.export, camel(rKey)];
        const to = typeof spec === "string" ? spec : spec.to;
        const at = to.indexOf("/");
        return at < 0 ? [t.export, to, spec.values] : [to.slice(0, at), to.slice(at + 1), spec.values];
      };
      for (const [rKey, value] of Object.entries(c.opts ?? {})) {
        const spec = t.options[rKey];
        const p = place(rKey, spec);
        if (p === null) continue;
        const [exp, mappedKey, valueMap] = p;
        // a named list given for an option the map sends to one of its own nested keys (glm's family, a name mapped to
        // family.family, given as list(family, theta, link) by fuzz1351-regression-glmfam, 1.42.1): the list of the
        // option's own key, its elements that key's nested keys
        const own = camel(rKey);
        const key = isPlainObject(value) && mappedKey.startsWith(`${own}.`) && fns.get(exp)?.keys.some((k) => k.startsWith(`${own}.`)) ? own : mappedKey;
        if (key === "*") {
          // a named list whose elements are keys of the export
          if (isPlainObject(value)) for (const [k, v] of Object.entries(value)) hit(exp, camel(k), v);
          continue;
        }
        const f = fns.get(exp);
        if (isPlainObject(value) && f?.keys.some((k) => k.startsWith(`${key}.`))) {
          // a named list (control = list(...)): the list's key and its elements
          inc(count.keys, `${exp} ${key}`);
          if (exp === t.export) given[key] = value;
          for (const [k, v] of Object.entries(value)) {
            const sub = t.options[`${rKey}.${k}`];
            if (sub === null) continue;
            const subKey = `${key}.${sub === undefined ? camel(k) : typeof sub === "string" ? sub : sub.to}`;
            hit(exp, subKey, v, sub?.values);
            // a named list inside the named list (geeglm's family = list(family, link = list(power))): its elements are
            // keys too, "family.link.power" (added in 1.35.1 P3, p3k; what is counted above is unchanged)
            if (isPlainObject(v) && f?.keys.some((k2) => k2.startsWith(`${subKey}.`))) {
              for (const [k2, v2] of Object.entries(v)) {
                const sub2 = t.options[`${rKey}.${k}.${k2}`];
                if (sub2 === null) continue;
                hit(exp, `${subKey}.${sub2 === undefined ? camel(k2) : typeof sub2 === "string" ? sub2 : sub2.to}`, v2, sub2?.values);
              }
            }
          }
          continue;
        }
        hit(exp, key, value, valueMap);
      }
      // the input's names that are keys of the export (data given in the options object), also one level down (an
      // argument given as an object of keys: powerEpiInt's covariates)
      const f = fns.get(t.export);
      const inputs = Object.entries(c.input ?? {}).flatMap(([k, v]) => [[k, v], ...(isPlainObject(v) ? Object.entries(v) : [])]);
      for (const [k, v] of inputs) {
        if (f.keys.includes(camel(k)) && !(k in (c.opts ?? {}))) {
          inc(count.keys, `${t.export} ${camel(k)}`);
          given[camel(k)] = v;
        }
      }
      const axes = Array.isArray(c.axes) ? c.axes : inferAxes(c);
      for (const a of axes) {
        if (!(a in AXES)) problems.push(`${name}: unknown axis ${a} (scripts/fuzz-coverage.mjs AXES)`);
        inc(count.axes, `${t.export} ${a}`);
      }
      // the level of each factor, and the combinations reached
      const axisSet = new Set(axes);
      const assign = f.factors.map((fa) => {
        if (fa.axis !== undefined) return axisSet.has(fa.axis) ? 1 : 0;
        const i = levelIndex(fa.levels, given[fa.name]);
        if (i < 0) inc(unmatchedLevels, `${t.export}: ${fa.name}=${String(JSON.stringify(given[fa.name])).slice(0, 40)}`);
        return i;
      });
      caseCombos(assign, f.tuples.pairs, f.covered.pairs);
      caseCombos(assign, f.tuples.triples, f.covered.triples);
    }
  }

  // per function and per area
  const functions = {};
  const areas = {};
  const uncovered = { functions: [], options: [], values: [] };
  const blank = () => ({
    functions: 0, uncoveredFunctions: 0, keys: 0, uncoveredKeys: 0, values: 0, uncoveredValues: 0, pairs: 0, uncoveredPairs: 0,
    triples: 0, uncoveredTriples: 0, axisGaps: 0, functionsWithAxisGaps: 0,
  });
  const combos = { pairs: {}, triples: {} };
  const lists = {};
  for (const f of [...fns.values()].sort((a, b) => a.area.localeCompare(b.area) || a.name.localeCompare(b.name))) {
    if (exempt.functions.has(f.name)) continue;
    const a = (areas[f.area] ??= blank());
    const direct = count.direct[f.name] ?? 0;
    const via = count.via[f.name] ?? 0;
    a.functions++;
    if (direct + via === 0) {
      a.uncoveredFunctions++;
      uncovered.functions.push(f.name);
    }
    const keys = {};
    for (const k of f.keys) {
      if (exempt.options.has(`${f.name} ${k}`)) continue;
      a.keys++;
      keys[k] = count.keys[`${f.name} ${k}`] ?? 0;
      if (keys[k] === 0) {
        a.uncoveredKeys++;
        uncovered.options.push([f.name, k]);
      }
    }
    const values = {};
    for (const [k, vs] of Object.entries(f.values)) {
      if (exempt.options.has(`${f.name} ${k}`)) continue;
      for (const v of vs) {
        if (exempt.values.has(`${f.name} ${k} ${v}`)) continue;
        a.values++;
        const n = count.values[`${f.name} ${k} ${v}`] ?? 0;
        values[`${k}=${v}`] = n;
        if (n === 0) {
          a.uncoveredValues++;
          uncovered.values.push([f.name, k, v]);
        }
      }
    }
    const axes = {};
    const gaps = [];
    for (const ax of f.axes) {
      if (exempt.axes.has(`${f.name} ${ax}`)) continue;
      axes[ax] = count.axes[`${f.name} ${ax}`] ?? 0;
      if (axes[ax] === 0) gaps.push(ax);
    }
    a.axisGaps += gaps.length;
    if (gaps.length > 0) a.functionsWithAxisGaps++;
    // the combinations: every one of the universe not reached and not exempt
    const comb = {};
    for (const kind of ["pairs", "triples"]) {
      const open = [];
      let total = 0;
      for (const tuple of f.tuples[kind]) {
        for (const key of levelCombos(f.factors, tuple)) {
          if (exempt.combos.has(f.name) && exempt.combos.get(f.name).some((m) => m(key))) continue;
          total++;
          if (!f.covered[kind].has(key)) open.push(key);
        }
      }
      comb[kind] = { total, uncovered: open.length };
      if (open.length > 0) combos[kind][f.name] = [open.length, listHash(open)];
      if (options.list === f.name) lists[kind] = open.map((k) => comboText(f.factors, k));
      a[kind] += total;
      a[`uncovered${kind === "pairs" ? "Pairs" : "Triples"}`] += open.length;
    }
    functions[f.name] = {
      area: f.area, r: f.r, direct, via, keys, values, axes, axisGaps: gaps, factors: f.factors.length, groups: f.groups.length, ...comb,
    };
  }
  const totals = blank();
  for (const a of Object.values(areas)) for (const k of Object.keys(totals)) totals[k] += a[k];
  // exempt items that are reached all the same (the reason may no longer hold)
  const exemptReached = [
    ...[...exempt.functions.keys()].filter((n) => (count.direct[n] ?? 0) + (count.via[n] ?? 0) > 0),
    ...[...exempt.options.keys()].filter((k) => (count.keys[k] ?? 0) > 0),
    ...[...exempt.values.keys()].filter((k) => (count.values[k] ?? 0) > 0),
  ];
  return {
    generatedBy: "scripts/fuzz-coverage.mjs",
    sources,
    totals,
    areas,
    axes: AXES,
    unmatchedOptions,
    unmatchedValues,
    unmatchedLevels,
    exemptReached,
    factorFiles,
    problems,
    uncovered,
    combos,
    ...(options.list === undefined ? {} : { lists }),
    functions,
  };
}

/**
 * The todo list as the test reads it: one string per item ("fn", "fn key", "fn key value"), and per function the count
 * and hash of its uncovered pairs and triples ("fn n hash")
 */
export const todoKeys = (cov) => ({
  functions: cov.uncovered.functions,
  options: cov.uncovered.options.map((x) => x.join(" ")),
  values: cov.uncovered.values.map((x) => x.join(" ")),
  pairs: Object.entries(cov.combos.pairs).map(([fn, [n, h]]) => `${fn} ${n} ${h}`),
  triples: Object.entries(cov.combos.triples).map(([fn, [n, h]]) => `${fn} ${n} ${h}`),
});

/** todo.json, one item per line */
function todoText(cov) {
  const list = (items) => (items.length === 0 ? "[]" : `[\n${items.map((x) => `    ${JSON.stringify(x)}`).join(",\n")}\n  ]`);
  const obj = (o) => {
    const e = Object.entries(o);
    return e.length === 0 ? "{}" : `{\n${e.map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n  }`;
  };
  return [
    "{",
    `  "$comment": "The uncovered items allowed for now (written by node scripts/fuzz-coverage.mjs --write-todo; test/fuzzCoverage.test.ts fails on an uncovered item not listed here and on a listed item that is covered). pairs and triples: per function the number of uncovered combinations and a hash of their list (node scripts/fuzz-coverage.mjs --list <fn> prints them); a change either way fails until the list is written again. 1.35.1 is released with every list empty.",`,
    `  "functions": ${list(cov.uncovered.functions)},`,
    `  "options": ${list(cov.uncovered.options)},`,
    `  "values": ${list(cov.uncovered.values)},`,
    `  "pairs": ${obj(cov.combos.pairs)},`,
    `  "triples": ${obj(cov.combos.triples)}`,
    "}",
    "",
  ].join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const after = (flag) => args.flatMap((a, i) => (args[i - 1] === flag ? [a] : []));
  // an unknown flag (--help among them) stops before anything is written: three runs of --help rewrote coverage.json
  const KNOWN_FLAGS = ["--from-experiments", "--extra", "--write-factors", "--list", "--no-write", "--write-todo"];
  const unknown = args.filter((a, i) => a.startsWith("--") && !KNOWN_FLAGS.includes(a) && !["--extra", "--list"].includes(args[i - 1] ?? ""));
  if (unknown.length > 0) {
    console.error(`unknown flag ${unknown.join(", ")}; the flags: ${KNOWN_FLAGS.join(" ")} (coverage.json is written unless --no-write)`);
    process.exit(2);
  }
  const list = after("--list")[0];
  const cov = coverage({ fromExperiments: args.includes("--from-experiments"), extra: after("--extra"), writeFactors: args.includes("--write-factors"), list });
  if (list !== undefined) {
    // the uncovered combinations of one function
    const f = cov.functions[list];
    if (f === undefined) throw new Error(`${list} is not in the list`);
    console.log(`${list}: ${f.factors} factors, ${f.groups} groups; pairs ${f.pairs.uncovered} of ${f.pairs.total} uncovered, triples ${f.triples.uncovered} of ${f.triples.total}`);
    for (const kind of ["pairs", "triples"]) for (const t of cov.lists[kind] ?? []) console.log(`  ${t}`);
    return;
  }
  // --no-write: the summary only (coverage.json left as it is; 1.35.1 P3b, for an agent that must not write it)
  if (!args.includes("--no-write")) writeFileSync(`${root}${COVERAGE}`, `${JSON.stringify(cov, null, 1)}\n`);
  if (args.includes("--write-todo")) writeFileSync(`${root}${TODO}`, todoText(cov));
  const pad = (s, n) => String(s).padStart(n);
  const written = [COVERAGE, ...(args.includes("--write-todo") ? [TODO] : []), ...(cov.factorFiles.length ? [`${cov.factorFiles.length} factors files`] : [])];
  const lines = [
    `cases: ${cov.sources.reduce((a, s) => a + s.cases, 0)} in ${cov.sources.length} experiments; written ${written.join(", ")}`,
    "",
    `${"area".padEnd(14)}${pad("fns", 5)}${pad("uncov", 6)}${pad("keys", 6)}${pad("uncov", 6)}${pad("values", 7)}${pad("uncov", 6)}${pad("pairs", 9)}${pad("uncov", 9)}${pad("triples", 10)}${pad("uncov", 10)}${pad("axisGaps", 9)}`,
  ];
  const row = (name, a) =>
    `${name.padEnd(14)}${pad(a.functions, 5)}${pad(a.uncoveredFunctions, 6)}${pad(a.keys, 6)}${pad(a.uncoveredKeys, 6)}${pad(a.values, 7)}${pad(a.uncoveredValues, 6)}` +
    `${pad(a.pairs, 9)}${pad(a.uncoveredPairs, 9)}${pad(a.triples, 10)}${pad(a.uncoveredTriples, 10)}${pad(a.axisGaps, 9)}`;
  for (const [name, a] of Object.entries(cov.areas)) lines.push(row(name, a));
  lines.push(row("total", cov.totals));
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `  ${v}  ${k}`);
  const nu = Object.keys(cov.unmatchedOptions).length;
  const nv = Object.keys(cov.unmatchedValues).length;
  const nl = Object.keys(cov.unmatchedLevels).length;
  if (nu) lines.push("", `R options reaching no key (${nu}; map them in ${DIR}/fn-map.json if the test passes them):`, ...top(cov.unmatchedOptions, 8));
  if (nv) lines.push("", `values not in the key's type (${nv}):`, ...top(cov.unmatchedValues, 8));
  if (nl) lines.push("", `values in no level of their factor (${nl}; correct the levels in ${FACTORS}/<area>.json):`, ...top(cov.unmatchedLevels, 8));
  if (cov.exemptReached.length) lines.push("", `exempt but reached: ${cov.exemptReached.join("; ")}`);
  if (cov.problems.length) lines.push("", `problems (${cov.problems.length}):`, ...cov.problems.slice(0, 20).map((p) => `  ${p}`));
  console.log(lines.join("\n"));
  if (cov.problems.length) process.exitCode = 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) main();
