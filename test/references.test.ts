// The bibliography of docs/references: its shape, the crosswalk of every public function, and the section that
// scripts/add-references.mjs puts on the API pages. No network (experiments/references/crossref.mjs compares the
// records with Crossref, by hand).
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const root = new URL("../", import.meta.url);
const text = (path: string) => readFileSync(new URL(path, root), "utf8");

interface Reference {
  type: string;
  authors: string[];
  year: number | null;
  title: string;
  doi?: string;
  pmid?: string;
  links: { label: string; url: string }[];
  note: Record<string, string>;
  [field: string]: unknown;
}
interface Entry {
  refs?: { id: string; role: string; appliesTo: string }[];
  evidence?: string[];
  notStatistical?: boolean;
}

const references = (JSON.parse(text("docs/references/references.json")) as { references: Record<string, Reference> }).references;
const functions = (JSON.parse(text("docs/references/api-map.json")) as { functions: Record<string, Entry> }).functions;
const catalog = (JSON.parse(text("spec/rstats-cs/catalog.json")) as { catalog: { name: string }[] }).catalog.map((f) => f.name);

const LOCALES = ["ja", "en", "de", "es", "fr", "ko", "pt-BR", "zh-Hans"];
const TYPES = ["article", "book", "book_chapter", "chapter", "report", "software", "webpage", "thesis"];
const ROLES = ["algorithm-or-method-source", "theoretical-background", "software-lineage", "manual"];
const FIELDS = [
  "type", "authors", "year", "title", "journal", "containerTitle", "editors", "editorsAsAuthors", "publisher", "series",
  "volume", "issue", "pages", "edition", "version", "doi", "pmid", "isbn", "links", "note",
];

// Links to source code are allowed only for these (permissively licensed) repositories; CRAN's source packages, mirrors
// of R and R packages, and any other code hosting are refused, so that no link leads to GPL source code.
const CODE_HOSTS = /github\.com|githubusercontent\.com|gitlab\.|bitbucket\.|codeberg\.|sourceforge\.|r-forge\.|r-universe\.|rdrr\.io|svn\.r-project\.org/i;
const ALLOWED_CODE = /^https:\/\/github\.com\/(Reference-LAPACK\/lapack|scipy\/xsf)\//;
const SOURCE_PACKAGE = /\/src\/contrib\/|\.tar\.(gz|bz2|xz)$|\.zip$/i;

const duplicates = (keys: (string | undefined)[]) => {
  const seen = new Set<string>();
  return keys.filter((k): k is string => k !== undefined && (seen.has(k) || !seen.add(k)));
};

describe("docs/references/references.json", () => {
  const entries = Object.entries(references);

  it("has well-formed records", () => {
    const bad: string[] = [];
    for (const [id, r] of entries) {
      if (!/^[a-z][A-Za-z0-9_]*$/.test(id)) bad.push(`${id}: id`);
      if (!TYPES.includes(r.type)) bad.push(`${id}: type`);
      if (!(Array.isArray(r.authors) && r.authors.length > 0 && r.authors.every(Boolean))) bad.push(`${id}: authors`);
      if (!(r.year === null || (Number.isInteger(r.year) && r.year > 1700 && r.year < 2100))) bad.push(`${id}: year`);
      if (!r.title) bad.push(`${id}: title`);
      if (r.doi !== undefined && !/^10\.\d{4,9}\/\S+$/.test(r.doi)) bad.push(`${id}: doi`);
      if (r.pmid !== undefined && !/^\d+$/.test(r.pmid)) bad.push(`${id}: pmid`);
      if (!Array.isArray(r.links) || r.links.some((l) => !l.label || !/^https?:\/\//.test(l.url))) bad.push(`${id}: links`);
      for (const field of Object.keys(r)) if (!FIELDS.includes(field)) bad.push(`${id}: unknown field ${field}`);
    }
    expect(bad).toEqual([]);
  });

  it("has an annotation in each of the eight languages", () => {
    const missing = entries.flatMap(([id, r]) => LOCALES.filter((l) => !r.note?.[l]?.trim()).map((l) => `${id}: ${l}`));
    expect(missing).toEqual([]);
  });

  it("holds each work once (id, DOI, PMID, title and year)", () => {
    // (the ids are the keys of an object, where JSON.parse would keep only the last of two: count them in the text)
    const ids = [...text("docs/references/references.json").matchAll(/^ {2}"([^"]+)": \{$/gm)].map((m) => m[1]);
    expect(duplicates(ids)).toEqual([]);
    expect(duplicates(entries.map(([, r]) => r.doi?.toLowerCase()))).toEqual([]);
    expect(duplicates(entries.map(([, r]) => r.pmid))).toEqual([]);
    expect(duplicates(entries.map(([, r]) => `${r.title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")} ${r.year} ${String(r.edition ?? "")}`))).toEqual([]);
  });

  it("links to no GPL source code", () => {
    const bad = entries.flatMap(([id, r]) =>
      r.links.filter((l) => SOURCE_PACKAGE.test(l.url) || (CODE_HOSTS.test(l.url) && !ALLOWED_CODE.test(l.url))).map((l) => `${id}: ${l.url}`),
    );
    expect(bad).toEqual([]);
  });
});

describe("docs/references/api-map.json", () => {
  it("lists every function of spec/rstats-cs/catalog.json exactly once", () => {
    const names = [...text("docs/references/api-map.json").matchAll(/^ {2}"([^"]+)": \{$/gm)].map((m) => m[1]!);
    const how =
      'add each to docs/references/api-map.json: {"refs": [{"id", "role", "appliesTo"}], "evidence": [source files]}, or {"notStatistical": true} (see docs/references/README.md)';
    expect(catalog.filter((n) => !Object.hasOwn(functions, n)), `functions without an entry: ${how}`).toEqual([]);
    expect(Object.keys(functions).filter((n) => !catalog.includes(n)), "entries of functions that are not in the catalog").toEqual([]);
    expect(duplicates(names)).toEqual([]);
  });

  it("refers to records that exist, with a role and an English scope", () => {
    const bad: string[] = [];
    for (const [name, f] of Object.entries(functions)) {
      if (f.notStatistical) {
        if (f.refs !== undefined) bad.push(`${name}: both notStatistical and refs`);
        continue;
      }
      if (!f.refs?.length) bad.push(`${name}: no refs`);
      for (const x of f.refs ?? []) {
        if (!Object.hasOwn(references, x.id)) bad.push(`${name}: unknown id ${x.id}`);
        if (!ROLES.includes(x.role)) bad.push(`${name}: role ${x.role}`);
        if (!x.appliesTo || /[\u3000-\u9fff\uac00-\ud7af]/.test(x.appliesTo)) bad.push(`${name}: appliesTo of ${x.id}`);
      }
      if (duplicates((f.refs ?? []).map((x) => x.id)).length) bad.push(`${name}: an id twice`);
      for (const path of f.evidence ?? []) if (!existsSync(new URL(path, root))) bad.push(`${name}: no file ${path}`);
    }
    expect(bad).toEqual([]);
  });
});

describe("scripts/add-references.mjs", async () => {
  const script = await import(new URL("scripts/add-references.mjs", root).href);
  const record: Reference = {
    type: "article",
    authors: ["A <b>", "B C", "D E", "F G", "H I"],
    year: 2000,
    title: 'T <script>alert("x")</script>',
    doi: "10.1000/a<b>",
    links: [{ label: "bad", url: "javascript:alert(1)" }],
    note: { ja: "<p>解説 `x`</p>", en: "<img src=x>" },
  };
  const entry: Entry = { refs: [{ id: "r", role: "manual", appliesTo: "<i>scope</i>" }] };

  it("escapes every string of the data", () => {
    for (const lang of ["en", "ja"]) {
      const html = script.section(entry, { r: record }, lang) as string;
      expect(html).not.toMatch(/<script|<img|<i>|<b>|<p>解説|href="javascript/);
      expect(html).toContain("&lt;script&gt;");
      expect(html).toContain("A &lt;b&gt;, B C, D E, et al. (2000)");
      expect(html).toContain(lang === "ja" ? "<h4>文献</h4>" : "<h4>References</h4>");
    }
  });

  it("gives nothing for a function without references, and puts the section into the content column", () => {
    expect(script.section({ notStatistical: true }, references, "en")).toBe("");
    expect(script.section(undefined, references, "en")).toBe("");
    expect(script.insert('<div class="col-content"><p></p></div>\n<div class="col-sidebar">', "X")).toBe(
      '<div class="col-content"><p></p>X</div>\n<div class="col-sidebar">',
    );
    expect(script.insert("<p></p>", "X")).toBeNull();
  });
});
