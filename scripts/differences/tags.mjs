// The tags of the differences database (differences/taxonomy.json): computed from each entry by fixed rules, so that
// the same kind of entry always gets the same tags, plus the edits made by hand (entry.tagEdits). Written for rStats.js.
//
//   area:<slug>   the API category (TypeDoc's @category, from docs/ja/api/<slug>.json) of the rStats.js functions the
//                 entry names, or of the rStats.js counterparts of the R functions it names (docs/r-functions.md); when
//                 it names none, the area its section is about; "general" for the library-wide rules
//   pkg:<name>    the R package compared: from `pkg::fn()`, from the R functions' packages in docs/r-functions.md and
//                 from the packages named in the text; base-r for R's base and stats
//   topic:<slug>  the properties of differences/taxonomy.json, each from its pattern on the English text

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, exportedNames } from "./db.mjs";

let cache;

/** R packages whose names are ordinary words of the texts */
const WORD_PACKAGES = new Set(["cluster"]);

/** The taxonomy and the maps the rules use */
export function tagContext() {
  if (cache) return cache;
  const taxonomy = JSON.parse(readFileSync(join(ROOT, "differences", "taxonomy.json"), "utf8"));
  const exported = exportedNames();
  // function -> API category, from the translation files of the API reference (one file per category)
  const category = new Map();
  const apiDir = join(ROOT, "docs", "ja", "api");
  for (const f of readdirSync(apiDir)) {
    if (!f.endsWith(".json")) continue;
    const slug = f.replace(/\.json$/, "");
    for (const key of Object.keys(JSON.parse(readFileSync(join(apiDir, f), "utf8")))) {
      const name = key.split("#")[0].replace(/\(\d+\)$/, "");
      if (!name.includes(".") && exported.has(name) && !category.has(name)) category.set(name, slug);
    }
  }
  // R function -> rStats.js function and package, from the index
  const rIndex = new Map();
  const packages = new Set();
  for (const line of readFileSync(join(ROOT, "docs", "r-functions.md"), "utf8").split("\n")) {
    const m = line.match(/^\| `([^`]+)` \| `([^`]+)` \|/);
    if (!m) continue;
    const r = m[1].replace(/\(\)$/, "");
    const pkg = r.includes("::") ? (["stats", "base", "utils"].includes(r.split("::")[0]) ? "base-r" : r.split("::")[0]) : "base-r";
    if (pkg !== "base-r") packages.add(pkg);
    const fn = r.includes("::") ? r.split("::")[1] : r;
    if (!rIndex.has(fn)) rIndex.set(fn, { rs: m[2], pkg });
  }
  const topicRes = Object.entries(taxonomy.topics).map(([k, v]) => [k, new RegExp(v.pattern, "i")]);
  cache = { taxonomy, category, rIndex, packages: [...packages].sort((a, b) => b.length - a.length), topicRes };
  return cache;
}

// sections (their English headings) that say which area their entries are about
const SECTION_AREAS = [
  [/Distributions outside base R|### Distributions|Discrete quantiles/i, "distributions"],
  [/Special functions/i, "special-functions"],
  [/Random numbers/i, "random-numbers"],
  [/### Sums|Descriptive|Data handling/i, "descriptive-statistics"],
  [/Hypothesis tests|Small tests/i, "hypothesis-tests"],
  [/Linear models/i, "linear-models-and-anova"],
  [/Generalized linear models|Robust covariances/i, "generalized-linear-models"],
  [/Regression|Tobit|Multinomial/i, "regression"],
  [/Mixed models/i, "mixed-models"],
  [/Linear algebra/i, "linear-algebra"],
  [/Numerical methods/i, "numerical-methods"],
  [/Survival|Competing risks|Time-dependent ROC/i, "survival-analysis"],
  [/Meta-analysis/i, "meta-analysis"],
  [/Sample size and power/i, "effect-sizes-and-power"],
  [/Multivariate|Cluster analysis|correspondence analysis/i, "multivariate-analysis"],
  [/Propensity|treatment weighting|Mediation/i, "causal-inference"],
  [/Stepwise/i, "model-selection"],
  [/Control charts/i, "descriptive-statistics"],
  [/Time series|Autocorrelation/i, "time-series"],
  [/Plot data/i, "plot-data"],
  [/Model formulas/i, "formulas"],
  [/Estimated marginal means/i, "estimated-marginal-means"],
  [/Ordinal models/i, "regression"],
  [/^## Deliberate differences$|### General/i, "general"],
];

/** The area an entry's section is about (null when the section names none) */
export function sectionArea(e) {
  const sec = e.section.en.join(" | ");
  for (const [re, area] of [...SECTION_AREAS].reverse()) if (re.test(sec)) return area;
  return null;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The tags the rules give an entry (sorted) */
export function autoTags(e) {
  const { category, rIndex, packages, topicRes } = tagContext();
  const tags = new Set();
  const text = e.text.en;
  // areas
  for (const fn of e.functions) if (category.has(fn)) tags.add(`area:${category.get(fn)}`);
  for (const r of e.rFunctions) {
    const name = r.includes("::") ? r.split("::")[1] : r;
    const hit = rIndex.get(name);
    if (hit && category.has(hit.rs)) tags.add(`area:${category.get(hit.rs)}`);
  }
  if (/\bformula|`~|~ /.test(text) && /formula/i.test(e.section.en.join(" "))) tags.add("area:formulas");
  // the rules for the whole library (the section "General" of the deliberate differences) are general whatever they name
  if (sectionArea(e) === "general") tags.add("area:general");
  if (![...tags].some((t) => t.startsWith("area:"))) {
    const area = sectionArea(e);
    if (area) tags.add(`area:${area}`);
  }
  if (![...tags].some((t) => t.startsWith("area:"))) tags.add("area:general");
  // packages
  for (const r of e.rFunctions) {
    if (r.includes("::")) tags.add(`pkg:${["stats", "base", "utils"].includes(r.split("::")[0]) ? "base-r" : r.split("::")[0]}`);
    else {
      const hit = rIndex.get(r);
      if (hit) tags.add(`pkg:${hit.pkg}`);
    }
  }
  // a package named by an ordinary word (cluster: "cluster-robust", "each cluster's residuals") counts in the text only as
  // "cluster::" (1.38.0)
  for (const p of packages) {
    const end = WORD_PACKAGES.has(p) ? "::" : "('s|::|\\b)";
    if (new RegExp(`(^|[^\\w.])${esc(p)}${end}`).test(text)) tags.add(`pkg:${p}`);
  }
  if (/\bR's `|R's [a-z]|\bR (returns|gives|stops|computes|uses)|base R|`stats::/.test(text) && ![...tags].some((t) => t.startsWith("pkg:"))) tags.add("pkg:base-r");
  // topics
  for (const [k, re] of topicRes) if (re.test(text)) tags.add(`topic:${k}`);
  return [...tags].sort();
}

/** The final tags of an entry: the rules' tags with its hand edits */
export function tagsOf(e) {
  const t = new Set(autoTags(e));
  for (const x of e.tagEdits?.add ?? []) t.add(x);
  for (const x of e.tagEdits?.remove ?? []) t.delete(x);
  return [...t].sort();
}

/** Whether a tag is defined (area and topic from the taxonomy; any pkg) */
export function knownTag(tag) {
  const { taxonomy } = tagContext();
  const [ns, v] = tag.split(":");
  if (ns === "area") return v in taxonomy.areas;
  if (ns === "topic") return v in taxonomy.topics;
  return ns === "pkg" && /^[\w.-]+$/.test(v ?? "");
}

/** Problems with an entry's tags: unknown hand edits, no area, stored tags not current */
export function tagProblems(e, { generated = true } = {}) {
  const out = [];
  for (const t of [...(e.tagEdits?.add ?? []), ...(e.tagEdits?.remove ?? [])]) if (!knownTag(t)) out.push(`unknown tag ${t} in tagEdits`);
  const now = tagsOf(e);
  if (!now.some((t) => t.startsWith("area:"))) out.push("no area tag");
  if (generated && JSON.stringify(e.tags ?? []) !== JSON.stringify(now)) out.push("tags are not current (run render)");
  return out;
}

/** Stores every entry's current tags (entry.tags) */
export function syncTags(db) {
  for (const e of db.entries.values()) e.tags = tagsOf(e);
}

/** Applies tag edits ("+area:x", "-topic:y") to an entry: kept in entry.tagEdits so that they survive the rules */
export function editTags(e, edits) {
  const add = new Set(e.tagEdits?.add ?? []);
  const remove = new Set(e.tagEdits?.remove ?? []);
  for (const x of edits) {
    const t = x.slice(1);
    if (!knownTag(t)) throw new Error(`unknown tag ${t} (differences/taxonomy.json)`);
    if (x[0] === "+") (remove.delete(t), add.add(t));
    else if (x[0] === "-") (add.delete(t), remove.add(t));
    else throw new Error(`a tag edit starts with + or -: ${x}`);
  }
  // an edit that the rules already give is not kept
  const auto = new Set(autoTags(e));
  const a = [...add].filter((t) => !auto.has(t)).sort();
  const r = [...remove].filter((t) => auto.has(t)).sort();
  if (a.length || r.length) e.tagEdits = { ...(a.length ? { add: a } : {}), ...(r.length ? { remove: r } : {}) };
  else delete e.tagEdits;
  e.tags = tagsOf(e);
}
