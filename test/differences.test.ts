// The differences database (differences/, scripts/differences.mjs): valid, consistent with its reports, and the
// documents (docs/differences-from-r.md, docs/ja/differences-from-r.md), the status pages and the viewer are its
// current renderings.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-expect-error: a JavaScript module of the repository's scripts
import { STATUS_EN, STATUS_JA, VIEWER, check, classify, dueItems, loadDb, renderDocuments } from "../scripts/differences/db.mjs";
// @ts-expect-error: a JavaScript module of the repository's scripts
import { renderStatus } from "../scripts/differences/status.mjs";
// @ts-expect-error: a JavaScript module of the repository's scripts
import { renderViewer } from "../scripts/differences/viewer.mjs";
// @ts-expect-error: a JavaScript module of the repository's scripts
import { parseBlocks } from "../scripts/differences/markdown.mjs";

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
  it("the documents split into blocks and join back exactly", () => {
    const docs = renderDocuments(db);
    for (const text of [docs.en, docs.ja]) {
      const blocks = parseBlocks(text);
      expect(blocks.flatMap((b: { lines: string[] }) => b.lines).join("\n")).toBe(text);
    }
  });
  it("every entry is in one of the documents' sections and both languages have the same entries", () => {
    let items = 0;
    for (const e of db.entries.values()) {
      expect(e.section.en.length).toBe(e.section.ja.length);
      if (e.kind === "item") items++;
    }
    const enItems = parseBlocks(renderDocuments(db).en).filter((b: { type: string }) => b.type === "item").length;
    expect(items).toBe(enItems);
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
});
