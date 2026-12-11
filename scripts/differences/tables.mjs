// docs/differences-from-r.md and docs/ja/differences-from-r.md, rendered from the differences database as tables:
// one section per class, one table per area within it (the entry's primary area), the columns
//   Id | Version | Subject | Difference | Related
// then the appendices: the notes and references that stood between the entries of the documents before 2026-11-30
// (from document.json, with the section they stood in) and the examples (code that a table cell cannot hold).
// Written for rStats.js.

import { parseBlocks } from "./markdown.mjs";
import { sectionArea, tagContext } from "./tags.mjs";

export const CLASS_ORDER = ["r-bug", "r-fails", "r-inaccurate", "design-choice", "matched", "unsupported", "note"];

const T = {
  en: {
    classes: {
      "r-bug": ["Where R is in error", "R (or the package) computes a wrong result or uses a wrong formula; rStats.js computes the right one and does not imitate it."],
      "r-fails": ["Where R fails and rStats.js returns a value", "R stops, returns NA, NaN or Inf, or does not finish where a value exists."],
      "r-inaccurate": ["Where R is inaccurate and rStats.js is closer to the truth", "Both give a value; R's loses digits (rounding, approximations, early stopping), checked against high-precision references."],
      "design-choice": ["Deliberate differences", "rStats.js deliberately differs: interface, defaults, stricter checks, conventions, scope, exact methods where R approximates."],
      matched: ["Behaviour matched to R", "rStats.js deliberately does what R does, also where that may surprise."],
      unsupported: ["Not supported", "Features of R that rStats.js does not offer."],
      note: ["Notes", "Background, not a difference by itself."],
    },
    head: ["Id", "Version", "Subject", "Difference", "Related"],
    howTo: (counts) => [
      "## How to read this page",
      "",
      "Every difference is one row of a table, with its id (D0123: the same id in the [viewer](differences/index.html), in",
      "[STATUS.md](../differences/STATUS.md) and in the database). The sections are the classes of difference, the tables",
      "within them the areas of rStats.js (an entry about several areas stands in its first; the others are under",
      "\"Related\", with the R packages compared and, for the errors of R, the verdict and the reports). Rows that compare",
      "values give R's value, the true value where it was computed, and rStats.js's.",
      "",
      ...counts,
    ],
    appendixA: ["## Appendix A: notes and references", "The notes that stood between the entries of this page before it was rearranged into tables (2026-11-30), with the section they stood in: the references used (R packages and their versions), the files with the details, and rules that apply to the entries around them.", ["Original section", "Note"]],
    appendixB: ["## Appendix B: examples", "Code that a table cell cannot hold, referred to from the entries."],
    verdict: { suspected: "suspected", confirmed: "confirmed", undecided: "undecided", "not-a-bug": "not a bug" },
    bug: "error of R",
    baseR: "base R",
    reports: "reports",
  },
  ja: {
    classes: {
      "r-bug": ["R の誤り", "R (またはパッケージ) の結果や式が誤っている。rStats.js は正しく計算し、真似ない。"],
      "r-fails": ["R が失敗し、rStats.js は値を返す場合", "値があるのに、R が止まる・NA や NaN や Inf を返す・終わらない。"],
      "r-inaccurate": ["R が不正確で、rStats.js のほうが真値に近い場合", "どちらも値を返し、R の方が桁を失う (丸め、近似、早い停止)。高精度の参照値で確かめた。"],
      "design-choice": ["意図的な違い", "rStats.js が意図して R と違う: 入出力、既定値、より厳しい検査、約束事、範囲、R が近似する所での厳密な方法。"],
      matched: ["R に合わせた挙動", "驚くかもしれない所も含めて、rStats.js が意図して R と同じにしたもの。"],
      unsupported: ["対応していないもの", "rStats.js にない R の機能。"],
      note: ["補足", "背景の説明で、それ自体は違いではない。"],
    },
    head: ["番号", "版", "対象", "違い", "関連"],
    howTo: (counts) => [
      "## このページの読み方",
      "",
      "違いは 1 つずつ表の 1 行です。番号 (D0123) は[一覧の画面](../differences/index.html)・[STATUS.ja.md](../../differences/STATUS.ja.md)・",
      "データベースと共通です。節は違いの分類、その中の表は rStats.js の分野です (複数の分野にまたがる項目は最初の分野に置き、",
      "ほかの分野は「関連」に、比べている R のパッケージ、R の誤りでは判定と報告とともに書きます)。値を比べる行には、R の値、",
      "計算した場合は真の値、rStats.js の値を書きます。",
      "",
      ...counts,
    ],
    appendixA: ["## 付録 A: 補足と参照", "表に組み直す前 (2026-11-30 まで) のこのページで項目の間にあった補足を、元の節とともに載せます: 参照した R のパッケージと版、詳細のファイル、前後の項目にかかる規則。", ["元の節", "補足"]],
    appendixB: ["## 付録 B: 例", "表のセルに入らないコードで、項目から参照されるもの。"],
    verdict: { suspected: "疑い", confirmed: "確定", undecided: "調査中", "not-a-bug": "誤りではない" },
    bug: "R の誤り",
    baseR: "R 本体",
    reports: "報告",
  },
};

/**
 * A cell's text with its pipes escaped: a code span with a pipe becomes HTML (<code> with &#124;), since kramdown,
 * which renders the Pages, keeps the backslash of \| inside a code span; the other pipes get a backslash
 */
const pipes = (s) =>
  s
    // (the code spans are taken in order from the left, so that a pipe between two spans, as in "`a` or |r| > 1 `b`",
    // is not taken for the inside of one from the end of the first to the start of the second)
    .replace(/`([^`]*)`/g, (span, c) => (c.includes("|") ? `<code>${c.replace(/\\\|/g, "|").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\|/g, "&#124;")}</code>` : span))
    .replace(/(^|[^\\])\|/g, "$1\\|")
    .replace(/(^|[^\\])\|/g, "$1\\|");

/** The cells of a table row (split on the pipes that are neither escaped nor in a code span) */
export function rowCells(line) {
  const cells = [];
  let cur = "";
  let code = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "`") code = !code;
    if (ch === "\\" && line[i + 1] === "|") {
      cur += "\\|";
      i++;
    } else if (ch === "|" && !code) {
      cells.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  cells.push(cur.trim());
  return cells.slice(1, -1);
}

const CJK = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;
/** Two lines joined as one: with a space, except between Japanese characters (where the line break was no space) */
const join2 = (a, b) => (CJK.test(a.slice(-1)) || CJK.test(b[0] ?? "") ? `${a}${b}` : `${a} ${b}`);

/** An item's text as one line: continuation lines joined, nested items after <br>• */
function itemLine(text) {
  const lines = text.replace(/^- /, "").split("\n");
  let out = lines[0].trimEnd();
  for (const l of lines.slice(1)) {
    if (/^\s+- /.test(l)) out += `<br>• ${l.replace(/^\s+- /, "").trimEnd()}`;
    else out = join2(out, l.trim());
  }
  return out.trim();
}

/** Subject and difference of an entry: a row's first cell, or an item's leading bold text (or its first function) */
function subjectAndText(e, lang, headers) {
  if (e.kind === "row") {
    const cells = rowCells(e.text[lang]);
    const head = headers.get(e.id)?.[lang] ?? [];
    const rest = cells.slice(1).map((c, i) => (c === "" ? "" : `**${head[i + 1] ?? ""}:** ${c}`)).filter(Boolean);
    return [cells[0], rest.join("<br>")];
  }
  const line = itemLine(e.text[lang]);
  const m = line.match(/^\*\*(.+?)\*\*\s*:?\s*/);
  if (m) return [m[1].replace(/[:.：。]$/, ""), line.slice(m[0].length).replace(/^[;:,.；：、。]\s*/, "")];
  const fn = [...line.matchAll(/`([A-Za-z_.][\w.:]*)(\(\))?`/g)].map((x) => x[1]).find((n) => e.functions.includes(n) || e.rFunctions.includes(n));
  return [fn ? `\`${fn}\`` : "", line];
}

const versionKey = (v) => (v ? v.split(".").map((x) => x.padStart(4, "0")).join(".") : "");

/** The area an entry is listed under: its section's area if it has that tag, else its first area in the taxonomy's order */
export function primaryArea(e) {
  const { taxonomy } = tagContext();
  const areas = (e.tags ?? []).filter((t) => t.startsWith("area:")).map((t) => t.slice(5));
  const sec = sectionArea(e);
  if (sec && areas.includes(sec)) return sec;
  return Object.keys(taxonomy.areas).find((a) => areas.includes(a)) ?? "general";
}

/** The header of the table each row entry stood in (its column labels), per language */
function rowHeaders(db) {
  const m = new Map();
  for (const a of db.document.anchors) {
    if (a.kind !== "table") continue;
    const h = { en: rowCells(a.header.en[0]), ja: rowCells(a.header.ja[0]) };
    for (const id of a.rows) m.set(id, h);
  }
  return m;
}

/** The notes (paragraphs) and the code blocks between the entries of the old documents, with the section they stood in */
export function oldNotes(db) {
  const notes = [];
  const code = [];
  const path = { en: [], ja: [] };
  db.document.anchors.forEach((a, i) => {
    // the first two anchors: the title, and the first section with the introduction before it (intro())
    if (i > 1) {
      const blocks = { en: parseBlocks(a.before.en.join("\n")), ja: parseBlocks(a.before.ja.join("\n")) };
      const paras = (lang) => blocks[lang].filter((b) => b.type === "para").map((b) => b.lines);
      const en = paras("en");
      const ja = paras("ja");
      en.forEach((lines, k) => {
        const item = { section: { en: path.en.join(" › "), ja: path.ja.join(" › ") }, en: lines, ja: ja[k] ?? [] };
        const prev = db.document.anchors[i - 1];
        if (lines.some((l) => /```/.test(l))) code.push({ ...item, after: prev?.kind === "entry" ? db.entries.get(prev.id) : null });
        else if (!/^\*\*[^*]+\*\*$/.test(lines.join(" ").trim())) notes.push(item);
      });
    }
    if (a.kind === "heading") {
      const level = a.text.en.match(/^#+/)[0].length;
      for (const lang of ["en", "ja"]) {
        path[lang] = path[lang].slice(0, level - 2);
        path[lang].push(a.text[lang].replace(/^#+ /, ""));
      }
    }
  });
  return { notes, code };
}

/** The lines of the old documents before their first section ("##"): the title and the introduction */
function intro(db, lang) {
  const [title, first] = db.document.anchors;
  const lines = [title.text[lang], ...title.before[lang], ...first.before[lang]];
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

const slug = (cls, area) => (area ? `${cls}-${area}` : cls);

/** The two documents */
export function renderTables(db) {
  const { taxonomy } = tagContext();
  const headers = rowHeaders(db);
  const { notes, code } = oldNotes(db);
  const entries = [...db.entries.values()];
  const out = {};
  for (const lang of ["en", "ja"]) {
    const t = T[lang];
    const ja = lang === "ja";
    const areaName = (a) => taxonomy.areas[a]?.[ja ? 1 : 0] ?? a;
    const lines = [...intro(db, lang), ""];
    const counts = CLASS_ORDER.filter((c) => entries.some((e) => e.classification === c)).map((c) => {
      const n = entries.filter((e) => e.classification === c).length;
      return `- [${t.classes[c][0]}](#${slug(c)}) (${n})`;
    });
    counts.push(`- [${t.appendixA[0].replace(/^## /, "")}](#appendix-a)`, `- [${t.appendixB[0].replace(/^## /, "")}](#appendix-b)`);
    lines.push(...t.howTo(counts), "");
    for (const cls of CLASS_ORDER) {
      const es = entries.filter((e) => e.classification === cls);
      if (es.length === 0) continue;
      lines.push(`<a id="${slug(cls)}"></a>`, "", `## ${t.classes[cls][0]}`, "", t.classes[cls][1], "");
      for (const area of Object.keys(taxonomy.areas)) {
        const rows = es.filter((e) => primaryArea(e) === area).sort((a, b) => versionKey(a.version).localeCompare(versionKey(b.version)) || a.id.localeCompare(b.id));
        if (rows.length === 0) continue;
        lines.push(`<a id="${slug(cls, area)}"></a>`, "", `### ${areaName(area)}`, "");
        lines.push(`| ${t.head.join(" | ")} |`, `|${t.head.map(() => "---").join("|")}|`);
        for (const e of rows) {
          const [subject, raw] = subjectAndText(e, lang, headers);
          // the version an item started with is in its own column
          const text = raw.replace(/^\(\d+\.\d+\.\d+\)\s*/, "");
          const related = [];
          const others = (e.tags ?? []).filter((x) => x.startsWith("area:") && x !== `area:${area}`).map((x) => areaName(x.slice(5)));
          if (others.length) related.push(others.join(", "));
          const pkgs = (e.tags ?? []).filter((x) => x.startsWith("pkg:")).map((x) => x.slice(4));
          if (pkgs.length) related.push(`R: ${pkgs.map((p) => (p === "base-r" ? t.baseR : p)).join(", ")}`);
          if (e.bug.verdict !== "n/a") related.push(`${t.bug}: ${t.verdict[e.bug.verdict] ?? e.bug.verdict}`);
          if (e.reports.length) related.push(`${t.reports}: ${e.reports.join(", ")}`);
          lines.push(`| ${e.id} | ${e.version ?? ""} | ${pipes(subject)} | ${pipes(text)} | ${pipes(related.join("; "))} |`);
        }
        lines.push("");
      }
    }
    // appendix A: the old notes
    lines.push(`<a id="appendix-a"></a>`, "", t.appendixA[0], "", t.appendixA[1], "");
    lines.push(`| ${t.appendixA[2].join(" | ")} |`, "|---|---|");
    for (const n of notes) lines.push(`| ${pipes(n.section[lang])} | ${pipes(n[lang].map((l) => l.trim()).reduce(join2))} |`);
    lines.push("");
    // appendix B: the examples
    lines.push(`<a id="appendix-b"></a>`, "", t.appendixB[0], "", t.appendixB[1], "");
    code.forEach((c, i) => {
      const ref = c.after ? ` (${c.after.id})` : "";
      lines.push(`<a id="example-b${i + 1}"></a>`, "", `### B${i + 1}${ref}`, "", ...c[lang].map((l) => l.replace(/^ {2}/, "")), "");
    });
    out[lang] = `${lines.join("\n").replace(/\n+$/, "")}\n`;
  }
  return out;
}

/** Problems of a rendered document: every entry in exactly one row, every row with the five cells of its table */
export function tableProblems(db, text, name) {
  const out = [];
  const seen = new Map();
  for (const line of text.split("\n")) {
    const m = line.match(/^\| (D\d{4}) \|/);
    if (!m) continue;
    seen.set(m[1], (seen.get(m[1]) ?? 0) + 1);
    const n = rowCells(line).length;
    if (n !== 5) out.push(`${name}: the row of ${m[1]} has ${n} cells, not 5 (a pipe to escape?)`);
  }
  for (const id of db.entries.keys()) if (seen.get(id) !== 1) out.push(`${name}: ${id} appears ${seen.get(id) ?? 0} times`);
  return out;
}
