// The covering arrays of the fuzz1351 experiments (1.35.1, briefs/check-1.35.1.ja.md sections 2.1 and 3), made here
// rather than in R (x86_64 R runs under emulation and took about 2 minutes for two functions; the owner's decision of
// 2026-12-04):
//
//   node scripts/fuzz-array.mjs <name>            writes the arrays of experiments/<name>.R from its spec
//   node scripts/fuzz-array.mjs --check <name>    checks the experiment's output experiments/<name>.json: every
//                                                 required tuple of every function and seed is in a recorded case
//
// The spec briefs/check-1.35.1/arrays/<name>.json:
//
//   { "seeds": [1351001, ...],
//     "functions": { "<R's case name, the fn of the cases>": {
//        "export": the export (its factors file entry, briefs/check-1.35.1/factors/<area>.json, gives the levels,
//                  the groups and the forbidden combinations),
//        "factors": the factor names the experiment varies (option keys and "@axis"; the others stay at their default),
//        "r": { key: R's option name } where it is not the key itself,
//        "custom": keys whose R value the experiment's maker sets itself (fz_opts leaves them out),
//        "levels": { key: [level names] } to vary only some levels of a factor (the first, its default, included),
//        "extra": { name: [levels, the first "default"] } factors of the input that are not option keys (the number of
//                 looks, the form of an argument), covered as the others but not counted by scripts/fuzz-coverage.mjs,
//        "forbidden": [{ "levels": {...}, "reason": ... }] combinations with an extra factor that no row may have,
//        "strength": { "<the keys of a group, joined by a space>": 4 } to raise a group above 3 } } }
//
// Required tuples (as scripts/fuzz-factors.mjs counts them): every pair of the factors with every pair of their levels,
// and for each group of the factors file (its members among the factors) every set of `strength` factors (3 by
// default) with at least two of the group, with every combination of their levels; levels marked `"error": true` take
// no part, and a tuple that contains a forbidden combination (the factors file's `forbidden`: [{ "levels": { factor:
// level, ... }, "reason": ... }]) is not required. The greedy construction, from a generator seeded by the spec's seed
// and the function's name (no other input, so the arrays of a seed do not change when a seed or a function is added):
// each row starts from an open tuple, then gives every other factor, in random order, the level that closes the most
// open tuples with the factors given so far (never a forbidden combination); the best of TRIES such rows is kept, until
// no tuple is open. Then each error level gets one row of its own (the other factors at their default), where R's error
// is compared. Each row has a seed of its own (the experiment sets it before making the case).
//
// The R file has the generated part between the lines "# ---- begin fuzz-array" and "# ---- end fuzz-array ----":
// FZ_ARRAYS, per function its factors, the R names and values of the options (fz_opts of experiments/fuzz1351-lib.R)
// and per seed the rows and their seeds. Nothing else of the file is changed.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const TRIES = 20;
const BEGIN = "# ---- begin fuzz-array";
const END = "# ---- end fuzz-array ----";

/** A 32-bit generator (mulberry32) from a string */
function generator(text) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rand, n) => Math.floor(rand() * n);
function shuffle(rand, a) {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = pick(rand, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The factors file entry of an export (any area) */
function factorsEntry(exp) {
  const dir = `${root}briefs/check-1.35.1/factors`;
  for (const f of readdirSync(dir).sort()) {
    const fns = JSON.parse(readFileSync(`${dir}/${f}`, "utf8")).functions;
    if (fns[exp] !== undefined) return fns[exp];
  }
  throw new Error(`${exp} is in no factors file (node scripts/fuzz-coverage.mjs --write-factors)`);
}

/** The levels of a factor of an entry: option keys from `factors`, axes "@a" as no/yes */
function levelsOf(entry, name) {
  if (name.startsWith("@")) {
    if (!entry.axes.includes(name.slice(1))) throw new Error(`axis ${name} does not apply (the factors file's axes)`);
    return [{ level: "no", absent: true }, { level: "yes" }];
  }
  const f = entry.factors[name];
  if (f === undefined) throw new Error(`${name} is not a factor (the factors file)`);
  return f.levels;
}

/** k-subsets of an array */
function subsets(a, k) {
  const out = [];
  const go = (start, acc) => {
    if (acc.length === k) return void out.push([...acc]);
    for (let i = start; i < a.length; i++) {
      acc.push(a[i]);
      go(i + 1, acc);
      acc.pop();
    }
  };
  go(0, []);
  return out;
}

/**
 * The design of one function: its factors (name, levels), the required tuples (factor index lists) and the forbidden
 * combinations (lists of [factor index, level index])
 */
export function design(spec, entry) {
  const factors = spec.factors.map((name) => {
    const extra = spec.extra?.[name];
    if (extra !== undefined && extra[0] !== "default") throw new Error(`the first level of the extra factor ${name} must be "default"`);
    const all = extra !== undefined ? extra.map((level, i) => (i === 0 ? { level, absent: true } : { level })) : levelsOf(entry, name);
    const only = spec.levels?.[name];
    // an option factor whose value fz_opts gives (not custom, not extra) varies only the levels with a value: a level
    // such as "string" or "given" has none, so it would repeat the default under another name
    const valued = extra !== undefined || name.startsWith("@") || spec.custom?.includes(name) ? all : all.filter((l) => l.absent || rValue(l) !== undefined);
    if (only === undefined) return { name, levels: valued };
    for (const l of only) if (!all.some((x) => x.level === l)) throw new Error(`${name} has no level ${l}`);
    return { name, levels: valued.filter((l) => l.absent || only.includes(l.level)) };
  });
  const index = new Map(factors.map((f, i) => [f.name, i]));
  const tuples = new Map();
  const add = (t) => tuples.set(t.join(" "), t);
  // every level of a single factor (with two or more, the pairs imply it)
  if (factors.length === 1) add([0]);
  for (const p of subsets([...factors.keys()], 2)) add(p);
  for (const g of entry.groups ?? []) {
    const members = g.map((k) => index.get(k)).filter((i) => i !== undefined);
    if (members.length < 2) continue;
    const strength = spec.strength?.[[...g].sort().join(" ")] ?? 3;
    for (const t of subsets([...factors.keys()], strength)) if (t.filter((i) => members.includes(i)).length >= 2) add(t);
  }
  // the factors file's forbidden combinations and the spec's (those with an extra factor)
  const forbidden = [...(entry.forbidden ?? []), ...(spec.forbidden ?? [])]
    .map((x) => Object.entries(x.levels).map(([n, l]) => [index.get(n), factors[index.get(n)]?.levels.findIndex((v) => v.level === l)]))
    .filter((x) => x.every(([i, a]) => i !== undefined && a >= 0));
  return { factors, tuples: [...tuples.values()], forbidden };
}

const tupleKey = (t, lev) => t.map((i) => `${i}.${lev[i]}`).join("|");
/** Whether an assignment (level per factor, -1 where none) has a forbidden combination */
const isForbidden = (lev, forbidden) => forbidden.some((x) => x.every(([i, a]) => lev[i] === a));

/** The open tuples of a design: every combination of non-error levels of each tuple without a forbidden combination */
function universe({ factors, tuples, forbidden }) {
  const keys = [];
  for (const t of tuples) {
    let combos = [[]];
    for (const i of t) {
      const next = [];
      factors[i].levels.forEach((l, a) => {
        if (l.error) return;
        for (const c of combos) next.push([...c, a]);
      });
      combos = next;
    }
    for (const c of combos) {
      const lev = new Array(factors.length).fill(-1);
      t.forEach((i, j) => (lev[i] = c[j]));
      // a tuple contains a forbidden combination when every factor of it is in the tuple
      if (forbidden.some((x) => x.every(([i, a]) => t.includes(i) && lev[i] === a))) continue;
      keys.push({ key: tupleKey(t, lev), t, lev });
    }
  }
  return keys;
}

/** The greedy covering array of a design, from a generator */
export function generate(d, rand) {
  const k = d.factors.length;
  const all = universe(d);
  const open = new Set(all.map((x) => x.key));
  const byFactor = d.factors.map((_, f) => d.tuples.filter((t) => t.includes(f)));
  const rows = [];
  while (open.size > 0) {
    let best;
    let bestGain = -1;
    const openList = all.filter((x) => open.has(x.key));
    for (let attempt = 0; attempt < TRIES; attempt++) {
      const start = openList[pick(rand, openList.length)];
      const lev = [...start.lev];
      for (const f of shuffle(rand, [...Array(k).keys()].filter((i) => lev[i] < 0))) {
        let choice = -1;
        let gain = -1;
        for (const a of shuffle(rand, [...d.factors[f].levels.keys()].filter((a) => !d.factors[f].levels[a].error))) {
          lev[f] = a;
          if (isForbidden(lev, d.forbidden)) continue;
          // the open tuples with f whose other factors are given
          let g = 0;
          for (const t of byFactor[f]) if (t.every((i) => lev[i] >= 0) && open.has(tupleKey(t, lev))) g++;
          if (g > gain) {
            gain = g;
            choice = a;
          }
        }
        if (choice < 0) throw new Error(`no level of ${d.factors[f].name} avoids the forbidden combinations`);
        lev[f] = choice;
      }
      let total = 0;
      for (const t of d.tuples) if (open.has(tupleKey(t, lev))) total++;
      if (total > bestGain) {
        best = lev;
        bestGain = total;
      }
    }
    for (const t of d.tuples) open.delete(tupleKey(t, best));
    rows.push(best);
  }
  // one row per error level, the others at their default
  d.factors.forEach((f, i) =>
    f.levels.forEach((l, a) => {
      if (!l.error) return;
      const lev = d.factors.map((g) => g.levels.findIndex((x) => x.absent));
      lev[i] = a;
      rows.push(lev);
    }),
  );
  return rows.map((lev) => lev.map((a, i) => d.factors[i].levels[a].level));
}

/** The required tuples of a design that no row (levels by name) has: 0 for a covering array */
export function missing(d, rows) {
  const have = new Set();
  for (const row of rows) {
    const lev = d.factors.map((f) => f.levels.findIndex((l) => l.level === row[f.name]));
    for (const t of d.tuples) if (t.every((i) => lev[i] >= 0)) have.add(tupleKey(t, lev));
  }
  const all = universe(d);
  return { required: all.length, missing: all.filter((x) => !have.has(x.key)).length };
}

/** R's value of a level, or undefined where the maker gives it (string, given) */
function rValue(l) {
  if (l.absent) return undefined;
  if (l.rep !== undefined) return l.rep;
  if (l.eq !== undefined) return l.eq[0];
  return undefined;
}
const rLiteral = (v) =>
  typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : typeof v === "number" ? (Number.isFinite(v) ? String(v) : v > 0 ? "Inf" : "-Inf") : JSON.stringify(v);
const rString = (s) => JSON.stringify(s);

function block(name, spec) {
  const out = [`${BEGIN} (generated by node scripts/fuzz-array.mjs ${name} from briefs/check-1.35.1/arrays/${name}.json; do not edit) ----`];
  const fns = [];
  const summary = [];
  for (const [fn, s] of Object.entries(spec.functions)) {
    const entry = factorsEntry(s.export);
    const d = design(s, entry);
    const custom = new Set(s.custom ?? []);
    const opts = d.factors
      .filter((f) => !f.name.startsWith("@") && !custom.has(f.name) && s.extra?.[f.name] === undefined)
      .map((f) => {
        const values = f.levels.filter((l) => rValue(l) !== undefined).map((l) => `${rString(l.level)} = ${rLiteral(rValue(l))}`);
        return `      ${rString(f.name)} = list(r = ${rString(s.r?.[f.name] ?? f.name)}, values = list(${values.join(", ")}))`;
      });
    const sets = spec.seeds.map((seed) => {
      const rand = generator(`${seed} ${fn}`);
      const rows = generate(d, rand);
      const byName = rows.map((r) => Object.fromEntries(d.factors.map((f, i) => [f.name, r[i]])));
      const m = missing(d, byName);
      if (m.missing > 0) throw new Error(`${fn} seed ${seed}: ${m.missing} tuples missing`);
      const seeds = rows.map(() => 1 + Math.floor(rand() * 2147483646));
      summary.push(`${fn} seed ${seed}: ${rows.length} rows, ${m.required} tuples`);
      const cols = d.factors.map((f, i) => `          ${rString(f.name)} = c(${rows.map((r) => rString(r[i])).join(", ")})`);
      // a factor named as one of data.frame's own arguments (read.table's stringsAsFactors, 1.36.0) would be taken as
      // that argument: then the columns go in a list (the other experiments' code stays as it was)
      const clash = d.factors.some((f) => ["stringsAsFactors", "check.names", "row.names", "check.rows", "fix.empty.names"].includes(f.name));
      return [
        `      ${rString(String(seed))} = list(tuples = ${m.required}L, seeds = c(${seeds.map((x) => `${x}L`).join(", ")}), rows = data.frame(${clash ? "list(" : ""}`,
        `${cols.join(",\n")}${clash ? ")" : ""},`,
        "          check.names = FALSE, stringsAsFactors = FALSE))",
      ].join("\n");
    });
    fns.push(
      [
        `  ${rString(fn)} = list(`,
        `    factors = c(${d.factors.map((f) => rString(f.name)).join(", ")}),`,
        `    opts = list(${opts.length ? `\n${opts.join(",\n")}\n    ` : ""}),`,
        `    sets = list(\n${sets.join(",\n")}))`,
      ].join("\n"),
    );
  }
  out.push(`FZ_ARRAYS <- list(\n${fns.join(",\n")})`, END);
  return { text: out.join("\n"), summary };
}

function main() {
  const args = process.argv.slice(2);
  const check = args[0] === "--check";
  const name = check ? args[1] : args[0];
  if (name === undefined) {
    console.error("usage: node scripts/fuzz-array.mjs [--check] <experiment name>");
    process.exit(2);
  }
  const spec = JSON.parse(readFileSync(`${root}briefs/check-1.35.1/arrays/${name}.json`, "utf8"));
  if (check) {
    // the cases recorded in R's output, per function and seed, against the required tuples
    const cases = JSON.parse(readFileSync(`${root}experiments/${name}.json`, "utf8")).cases;
    let bad = 0;
    for (const [fn, s] of Object.entries(spec.functions)) {
      const d = design(s, factorsEntry(s.export));
      for (const seed of spec.seeds) {
        const rows = cases.filter((c) => c.fn === fn && c.set === seed).map((c) => c.factors);
        const m = missing(d, rows);
        if (m.missing > 0) bad++;
        console.log(`${fn} seed ${seed}: ${rows.length} cases, ${m.required - m.missing} of ${m.required} tuples${m.missing ? ` (${m.missing} MISSING)` : ""}`);
      }
    }
    if (bad) process.exitCode = 1;
    return;
  }
  const path = `${root}experiments/${name}.R`;
  const text = readFileSync(path, "utf8");
  const a = text.indexOf(BEGIN);
  const b = text.indexOf(END);
  if (a < 0 || b < a) throw new Error(`experiments/${name}.R has no lines "${BEGIN} ..." and "${END}"`);
  const { text: gen, summary } = block(name, spec);
  writeFileSync(path, text.slice(0, a) + gen + text.slice(b + END.length));
  console.log(summary.join("\n"));
}

main();
