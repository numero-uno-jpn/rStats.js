// Adds a "References" section to the function pages of the API reference, from docs/references (the bibliography
// references.json and the crosswalk api-map.json of each public function), as post-processing of the TypeDoc output:
//
//   node scripts/add-references.mjs <siteDir> [<referencesDir>]
//
// <siteDir> holds api/functions/ and/or ja/api/functions/ (the latter gets the Japanese headings); <referencesDir> is
// docs/references by default, and in the Pages workflow that of the release tag, so that the section describes the
// version of the page. Without the data (a tag before the bibliography) nothing is changed. Every string of the data is
// escaped. Running it twice changes nothing. Why post-processing and not a TypeDoc plugin: one pass serves both
// editions, it does not depend on TypeDoc's internals, and the data stays out of the TSDoc comments.

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const ROLES = {
  "algorithm-or-method-source": { en: "Method source", ja: "原典" },
  "theoretical-background": { en: "Background", ja: "背景" },
  "software-lineage": { en: "Software lineage", ja: "系譜" },
  manual: { en: "Manual", ja: "マニュアル" },
};

const TEXT = {
  en: { heading: "References", about: "About this reference" },
  ja: { heading: "文献", about: "解説" },
};

const escape = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const anchor = (url, text) => (/^https?:\/\//i.test(url) ? `<a href="${escape(url)}">${escape(text)}</a>` : escape(text));

const ordinal = (n) => n + ([11, 12, 13].includes(n % 100) ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th"));

function authors(r) {
  const list = r.authors.length > 4 ? `${r.authors.slice(0, 3).join(", ")}, et al.` : r.authors.join(", ");
  return r.editorsAsAuthors ? `${list} (${r.authors.length > 1 ? "Eds." : "Ed."})` : list;
}

/** One record as an HTML citation: authors (year). title. where. identifiers and links. */
export function citation(r) {
  const parts = [`${authors(r)} (${r.year ?? "n.d."})`, r.title];
  if (r.journal) {
    let where = r.journal;
    if (r.volume !== undefined) where += ` ${r.volume}`;
    if (r.issue !== undefined) where += `(${r.issue})`;
    if (r.pages) where += `, ${r.pages}`;
    parts.push(where);
  } else {
    if (r.containerTitle) {
      parts.push(`In ${r.editors ? `${r.editors.join(", ")} (${r.editors.length > 1 ? "Eds." : "Ed."}), ` : ""}${r.containerTitle}`);
    }
    if (r.edition !== undefined) parts.push(/^\d+$/.test(String(r.edition)) ? `${ordinal(Number(r.edition))} ed.` : `${String(r.edition).replace(/ ?ed\.?$/, "")} ed.`);
    if (r.series) parts.push(r.series);
    const volume = [r.volume !== undefined ? `Vol. ${r.volume}` : "", r.pages ? `pp. ${r.pages}` : ""].filter(Boolean).join(", ");
    if (volume) parts.push(volume);
    if (r.publisher) parts.push(r.publisher);
  }
  if (r.version) parts.push(`Version ${r.version}`);
  const text = parts.map((p) => escape(String(p).replace(/\.$/, ""))).join(". ") + ".";
  const links = [];
  if (r.doi) links.push(anchor("https://doi.org/" + encodeURIComponent(r.doi).replace(/%2F/g, "/"), "doi:" + r.doi));
  if (r.pmid) links.push(anchor(`https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(r.pmid)}/`, "PMID " + r.pmid));
  if (r.isbn) links.push(escape("ISBN " + r.isbn));
  for (const l of r.links ?? []) links.push(anchor(l.url, l.label));
  return links.length ? `${text} ${links.join(" · ")}` : text;
}

/** The section of one function, or "" when it has no reference. lang: "en" or "ja". */
export function section(entry, references, lang) {
  const byId = new Map();
  const order = Object.keys(ROLES);
  for (const x of [...(entry?.refs ?? [])].sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role))) {
    if (!references[x.id]) continue;
    if (!byId.has(x.id)) byId.set(x.id, []);
    byId.get(x.id).push(x);
  }
  if (byId.size === 0) return "";
  const items = [...byId].map(([id, uses]) => {
    const r = references[id];
    const roles = uses.map((u) => `<div><strong>${escape(ROLES[u.role][lang])}</strong>: <span lang="en">${escape(u.appliesTo)}</span></div>`).join("");
    const note = r.note?.[lang];
    const about = note
      ? `<details><summary>${TEXT[lang].about}</summary><p>${escape(note).replace(/`([^`]+)`/g, "<code>$1</code>")}</p></details>`
      : "";
    return `<li style="margin-bottom:0.8em"><div>${citation(r)}</div><div style="font-size:0.9em">${roles}${about}</div></li>`;
  });
  return `<section class="tsd-panel rstats-references" style="overflow-wrap:anywhere"><h4>${TEXT[lang].heading}</h4><ul>${items.join("")}</ul></section>`;
}

/** Puts the section at the end of the page's content column (TypeDoc's default theme), or returns null. */
export function insert(html, block) {
  const end = /<\/div>\s*<div class="col-sidebar">/.exec(html);
  return end ? html.slice(0, end.index) + block + html.slice(end.index) : null;
}

// The function of a page, from its <h1> "Function <name>" (TypeDoc's file names are not the function names: Anova-1.html)
const functionOf = (html) => /<h1[^>]*>\s*Function\s+([^\s<&]+)/.exec(html)?.[1];

function run(siteDir, dataDir) {
  const files = ["references.json", "api-map.json"].map((f) => join(dataDir, f));
  if (!files.every(existsSync)) {
    console.log(`add-references: no bibliography in ${dataDir}, nothing to do`);
    return;
  }
  const { references } = JSON.parse(readFileSync(files[0], "utf8"));
  const { functions } = JSON.parse(readFileSync(files[1], "utf8"));
  for (const [lang, dir] of [["en", join(siteDir, "api", "functions")], ["ja", join(siteDir, "ja", "api", "functions")]]) {
    if (!existsSync(dir)) continue;
    let added = 0;
    let unplaced = 0;
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".html"))) {
      const path = join(dir, file);
      const html = readFileSync(path, "utf8");
      if (html.includes("rstats-references")) continue;
      const name = functionOf(html);
      const block = name && Object.hasOwn(functions, name) ? section(functions[name], references, lang) : "";
      if (!block) continue;
      const out = insert(html, block);
      if (out === null) unplaced++;
      else {
        writeFileSync(path, out);
        added++;
      }
    }
    console.log(`add-references: ${lang}: ${added} pages${unplaced ? `, ${unplaced} without the expected layout` : ""}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [siteDir, dataDir = "docs/references"] = process.argv.slice(2);
  if (!siteDir) {
    console.error("usage: node scripts/add-references.mjs <siteDir> [<referencesDir>]");
    process.exit(1);
  }
  run(siteDir, dataDir);
}
