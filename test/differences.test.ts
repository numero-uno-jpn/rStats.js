// The differences database (differences/, scripts/differences.mjs): valid, consistent with its reports, and the
// documents (docs/differences-from-r.md, docs/ja/differences-from-r.md: tables by class and area), the status pages and
// the viewer are its current renderings.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-expect-error: a JavaScript module of the repository's scripts
import { STATUS_EN, STATUS_JA, VIEWER, check, classify, dueItems, loadDb, renderDocuments } from "../scripts/differences/db.mjs";
// @ts-expect-error: a JavaScript module of the repository's scripts
import { renderStatus } from "../scripts/differences/status.mjs";
// @ts-expect-error: a JavaScript module of the repository's scripts
import { renderViewer } from "../scripts/differences/viewer.mjs";
// @ts-expect-error: a JavaScript module of the repository's scripts
import { autoTags, editTags, knownTag, tagsOf } from "../scripts/differences/tags.mjs";
// @ts-expect-error: a JavaScript module of the repository's scripts
import { reportProblems, reproScript, sendText } from "../scripts/differences/reports.mjs";
// @ts-expect-error: a JavaScript module of the repository's scripts
import { CLASS_ORDER, primaryArea, rowCells, tableProblems } from "../scripts/differences/tables.mjs";

describe("the differences database", () => {
  const db = loadDb();
  it("passes its checks, and the documents are its renderings", () => {
    expect(check(db)).toEqual([]);
  });
  it("the status pages and the viewer are current", () => {
    const st = renderStatus(db);
    expect(readFileSync(STATUS_EN, "utf8")).toBe(st.en);
    expect(readFileSync(STATUS_JA, "utf8")).toBe(st.ja);
    expect(readFileSync(VIEWER, "utf8")).toBe(renderViewer(db));
  });
  it("the documents are tables: every entry in one row of its class and primary area, in both languages", () => {
    const docs = renderDocuments(db);
    for (const [name, text] of [["en", docs.en], ["ja", docs.ja]]) {
      expect(tableProblems(db, text, name)).toEqual([]);
      // each row stands under the anchor of its class and primary area
      let anchor = "";
      for (const line of text.split("\n")) {
        const a = line.match(/^<a id="([^"]+)"><\/a>$/);
        if (a) anchor = a[1];
        const m = line.match(/^\| (D\d{4}) \|/);
        if (!m) continue;
        const e = db.entries.get(m[1]);
        expect(anchor).toBe(`${e.classification}-${primaryArea(e)}`);
      }
      // the classes in their order
      const order = [...text.matchAll(/^<a id="([a-z-]+)"><\/a>$/gm)].map((x) => x[1]).filter((x) => CLASS_ORDER.includes(x));
      expect(order).toEqual(CLASS_ORDER.filter((c: string) => [...db.entries.values()].some((e) => e.classification === c)));
    }
    // a code span with a pipe is HTML (kramdown keeps the backslash of \| in a code span); other pipes are escaped
    expect(rowCells("| a | `x \\| y` | b |")).toEqual(["a", "`x \\| y`", "b"]);
    for (const line of docs.en.split("\n")) for (const c of line.match(/`[^`]*`/g) ?? []) expect(c).not.toContain("\\|");
  });
  it("every entry has the same section depth in both languages", () => {
    for (const e of db.entries.values()) expect(e.section.en.length).toBe(e.section.ja.length);
  });
  it("the classifier and the attention list", () => {
    expect(classify("- R stops with an error", ["## Where R fails and rStats.js returns a value"]).classification).toBe("r-fails");
    expect(classify("- `x` (R's error not imitated)", ["## Something (1.24.0)"]).classification).toBe("r-bug");
    expect(classify("- Not offered: the plots", ["## Something (1.24.0)"]).classification).toBe("unsupported");
    expect(classify("- A choice", ["## Something (1.24.0)"]).classification).toBe("design-choice");
    const due: string[] = dueItems(db, 0);
    // every report that is not closed shows up
    for (const r of db.reports) if (["sent", "candidate", "draft", "unknown", "acknowledged"].includes(r.status)) expect(due.some((s) => s.startsWith(r.id))).toBe(true);
  });
  it("tags: every entry has an area, every tag is defined, the stored tags are current, hand edits survive", () => {
    for (const e of db.entries.values()) {
      expect(e.tags.some((t: string) => t.startsWith("area:"))).toBe(true);
      for (const t of e.tags) expect(knownTag(t)).toBe(true);
      expect(e.tags).toEqual(tagsOf(e));
    }
    // the rules: a function's API category, an R function's package, a topic's pattern
    const e = { ...db.entries.get("D0890"), tagEdits: undefined };
    expect(autoTags(e)).toContain("pkg:pROC");
    expect(autoTags({ ...e, text: { en: "- ties in `wilcoxTest`", ja: "" }, functions: ["wilcoxTest"], rFunctions: [] })).toEqual(["area:hypothesis-tests", "topic:ties"]);
    // an edit the rules already give is not kept; an unknown tag is an error
    const x = structuredClone(db.entries.get("D0001"));
    editTags(x, ["+topic:tail"]);
    expect(x.tagEdits?.add ?? []).not.toContain("topic:tail");
    editTags(x, ["+topic:ties", "-topic:tail"]);
    expect(x.tags).toContain("topic:ties");
    expect(x.tags).not.toContain("topic:tail");
    expect(() => editTags(x, ["+topic:nonsense"])).toThrow();
  });
  it("the classes follow the review: an r-bug entry has a verdict, every entry is reviewed", () => {
    for (const e of db.entries.values()) {
      if (e.classification === "r-bug") expect(e.bug.verdict).not.toBe("n/a");
      expect(e.review.status).toBe("reviewed");
    }
  });
  it("reports: the texts to send, the submission record and its checks", () => {
    // every drafted report has a text with its reproduction as it was run
    for (const r of db.reports.filter((x: { status: string }) => x.status === "draft")) {
      const t: string = sendText(r);
      expect(t.startsWith(`# ${r.bugReport.title}`)).toBe(true);
      expect(r.bugReport.reproduction.observed).toMatch(/^> /);
      expect(t).toContain(r.bugReport.reproduction.code.split("\n")[0]);
    }
    // a submission needs its date in dates.sent, a status after sending and the copy as sent
    const r = structuredClone(db.reports.find((x: { status: string }) => x.status === "draft"));
    r.submission = { on: "2026-12-01", by: "user", channel: "email", ref: null, url: null, text: "differences/reports/sent/none.md" };
    const p: string[] = reportProblems(r);
    expect(p.some((x) => x.includes("dates.sent"))).toBe(true);
    expect(p.some((x) => x.includes("cannot be draft"))).toBe(true);
    expect(p.some((x) => x.includes("does not exist"))).toBe(true);
    expect(reportProblems({ ...r, submission: null, correspondence: [{ on: "soon", summary: "" }] }).length).toBe(2);
    // the experiment of the reproductions is written statement by statement (no strings evaluated)
    const s: string = reproScript([db.reports.find((x: { id: string }) => x.id === "R027")]);
    expect(s).toContain("steps_of_repro[[1]] <- run1(qbinom(-1e10, size = 1e5, prob = 0.01, log.p = TRUE))");
    expect(s).not.toMatch(/\beval\(|\bparse\(/);
  });
});
