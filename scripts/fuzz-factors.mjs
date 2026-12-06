// The factors of a function for the combinatorial coverage of 1.35.1 (briefs/check-1.35.1.ja.md section 2.1), used by
// scripts/fuzz-coverage.mjs:
//
//   factor  an option key of the function (a key with nested keys is left out: its nested keys stand for it) or an
//           input axis that applies to it ("@ties": levels "no" and "yes")
//   level   a class of the key's values: "default" (the key left out), each literal of its type, "true" and "false",
//           classes of numbers (machineLevels below: confidence levels, tolerances, other numbers by sign and size),
//           "string", "given" (any other value). A level marked
//           `"error": true` is one R refuses: it is counted alone, not in combinations.
//   group   keys that appear together in one condition of the function's source file (an if, while or switch
//           condition, or the text before " ? " of a conditional expression on one line): a key counts when it is
//           written as a property (`.key`, `?.key`) or, four letters or longer, as a word (a destructured name).
//           Rough on purpose; a person may correct the groups in the factors file.
//
// Combinations: every pair of factors with every pair of their levels (strength 2), and, for each group, every triple
// of factors with at least two of the group with every triple of levels (strength 3). The factors files
// briefs/check-1.35.1/factors/<area>.json hold the machine's factors and groups per function; an entry marked
// `"edited": true` (a factor, or a function's groups) is a person's and is kept as written.
//
// Needs Node 22.18 or later.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const NUMBER = /^[-+]?(\d|\.\d|Inf$)/;
const toNumber = (v) => (typeof v === "number" ? v : typeof v === "string" && NUMBER.test(v) ? Number(v) : undefined);

/** The machine's levels of a key from its kinds (scripts/option-keys.mjs) and literal values */
export function machineLevels(key, kinds, values, file = "") {
  const levels = [{ level: "default", absent: true }];
  if (kinds.includes("literal")) for (const v of values) levels.push({ level: String(v), eq: [v] });
  if (kinds.includes("boolean")) levels.push({ level: "true", eq: [true] }, { level: "false", eq: [false] });
  if (kinds.includes("number")) {
    const last = key.slice(key.lastIndexOf(".") + 1);
    if (/^level|Level$/.test(last)) {
      levels.push(
        { level: "<0.9", range: [0, 0.9], rep: 0.5 },
        { level: "0.9..0.98", range: [0.9, 0.98], rep: 0.9 },
        { level: ">=0.98", range: [0.98, 1.0000001], rep: 0.99 },
      );
      // meta and metafor (src/meta/, src/models/metaAnalysis.ts) take percentages too
      if (/^src\/meta\/|meta/i.test(file)) levels.push({ level: "percent", range: [1.0000001, 100.0000001], rep: 95 });
    } else if (/^(tol|eps|epsilon|abstol|reltol|tolerance|thresh|threshold)$/i.test(last)) {
      levels.push({ level: "<1e-8", range: [0, 1e-8], rep: 1e-10 }, { level: ">=1e-8", range: [1e-8, null], rep: 1e-4 });
    } else {
      levels.push(
        { level: "<0", range: [null, 0], rep: -1 },
        { level: "0", eq: [0], rep: 0 },
        { level: "(0,1)", range: [0, 1], rep: 0.5 },
        { level: ">=1", range: [1, null], rep: 2 },
      );
    }
  }
  if (kinds.includes("string")) levels.push({ level: "string", type: "string" });
  if (kinds.some((k) => k === "array" || k === "object" || k === "function")) levels.push({ level: "given", type: "any" });
  return levels;
}

/**
 * The level index of a value (undefined, or R's NULL as null: the key left out, unless a level takes null itself; a
 * vector of length 1 as its element), or -1 when no level takes it
 */
export function levelIndex(levels, given) {
  const value = Array.isArray(given) && given.length === 1 ? given[0] : given;
  // (R's NULL given explicitly where a level takes null itself: power.roc.test's sig.level = NULL, the level to be
  // computed, not the default 0.05; 1.35.1 P4. A key left out is undefined and stays the absent level)
  if (value === null) {
    const i = levels.findIndex((l) => l.eq?.includes(null));
    if (i >= 0) return i;
  }
  if (value === undefined || value === null) return levels.findIndex((l) => l.absent);
  const x = toNumber(value);
  for (let i = 0; i < levels.length; i++) {
    const l = levels[i];
    if (l.eq !== undefined && l.eq.some((e) => e === value || String(e) === String(value) || (x !== undefined && e === x))) return i;
  }
  for (let i = 0; i < levels.length; i++) {
    const l = levels[i];
    if (l.range !== undefined && x !== undefined && (l.range[0] === null || x >= l.range[0]) && (l.range[1] === null || x < l.range[1])) return i;
  }
  for (let i = 0; i < levels.length; i++) {
    const l = levels[i];
    if (l.type === "any" || (l.type === "string" && typeof value === "string" && x === undefined)) return i;
  }
  return -1;
}

/** The text of the conditions of a source: if/while/switch conditions and the text before " ? " on a line */
function conditions(text) {
  const out = [];
  const code = text.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  const re = /\b(if|while|switch)\s*\(/g;
  for (let m; (m = re.exec(code)) !== null; ) {
    let depth = 1;
    let i = re.lastIndex;
    for (; i < code.length && depth > 0; i++) {
      if (code[i] === "(") depth++;
      else if (code[i] === ")") depth--;
    }
    out.push(code.slice(re.lastIndex, i - 1));
  }
  for (const line of code.split("\n")) {
    const at = line.indexOf(" ? ");
    if (at < 0) continue;
    const before = line.slice(0, at);
    const cut = Math.max(before.lastIndexOf("="), before.lastIndexOf("return "), before.lastIndexOf("("), before.lastIndexOf(": "));
    out.push(before.slice(cut + 1));
  }
  return out;
}

const sources = new Map();
/** The groups of keys that appear together in a condition of the file (each sorted, each once) */
export function machineGroups(root, file, keys) {
  if (!sources.has(file)) sources.set(file, conditions(readFileSync(`${root}${file}`, "utf8")));
  const top = keys.filter((k) => !k.includes("."));
  const pattern = new Map(top.map((k) => [k, new RegExp(k.length >= 4 ? `(\\.|\\?\\.|\\b)${k}\\b` : `(\\.|\\?\\.)${k}\\b`)]));
  const seen = new Set();
  const out = [];
  for (const c of sources.get(file)) {
    const g = top.filter((k) => pattern.get(k).test(c)).sort();
    if (g.length < 2) continue;
    const id = g.join(" ");
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(g);
  }
  return out;
}

/**
 * The combinations of a function: its factors (each { name, levels }) and its groups give the tuples of factor
 * indices (pairs, and the triples of the groups); `each(tuple)` visits every combination of levels of a tuple that has
 * no error level, as a key "i.a|j.b" (factor index . level index).
 */
export function factorTuples(factors, groups) {
  const n = factors.length;
  const pairs = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]);
  const index = new Map(factors.map((f, i) => [f.name, i]));
  const triples = new Map();
  for (const g of groups) {
    const members = new Set(g.map((k) => index.get(k)).filter((i) => i !== undefined));
    if (members.size < 2) continue;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        for (let k = j + 1; k < n; k++) {
          if (Number(members.has(i)) + Number(members.has(j)) + Number(members.has(k)) >= 2) triples.set(`${i} ${j} ${k}`, [i, j, k]);
        }
      }
    }
  }
  return { pairs, triples: [...triples.values()] };
}

/** Every combination of levels of a tuple of factors (no error level), as keys */
export function levelCombos(factors, tuple) {
  let out = [""];
  for (const i of tuple) {
    const next = [];
    factors[i].levels.forEach((l, a) => {
      if (l.error) return;
      for (const p of out) next.push(p === "" ? `${i}.${a}` : `${p}|${i}.${a}`);
    });
    out = next;
  }
  return out;
}

/** The keys of the combinations a case reaches (its level per factor, -1 where none) */
export function caseCombos(assign, tuples, out) {
  for (const t of tuples) {
    if (t.some((i) => assign[i] < 0)) continue;
    out.add(t.map((i) => `${i}.${assign[i]}`).join("|"));
  }
}

/** A readable combination: "alternative=less × @ties=yes" */
export const comboText = (factors, key) =>
  key
    .split("|")
    .map((p) => {
      const [i, a] = p.split(".").map(Number);
      return `${factors[i].name}=${factors[i].levels[a].level}`;
    })
    .join(" × ");

/** A short hash of a sorted list (the todo list keeps the uncovered combinations of a function by count and hash) */
export const listHash = (items) => createHash("sha1").update([...items].sort().join("\n")).digest("hex").slice(0, 12);
