# The database of differences from R

English | [日本語](README.ja.md)

Every known difference between rStats.js and R is an entry of this database: what differs, why, whether R is in
error, what has been reported to R or the package's authors, and whether the entry has been reviewed.
[docs/differences-from-r.md](../docs/differences-from-r.md) and [its Japanese version](../docs/ja/differences-from-r.md)
are generated from it, byte for byte, and so are [STATUS.md](STATUS.md) (the state at a glance, also
[in Japanese](STATUS.ja.md)) and [the viewer](../docs/differences/index.html) (search and filters, in the browser).
**Edit the database, not the documents**: `test/differences.test.ts` fails when a document is not the rendering of the
database.

## Layout

| File | Contents |
|---|---|
| `entries/NN-<section>.json` | one file per top-level section of the documents: `{ section: { en, ja }, entries: [...] }` |
| `document.json` | the documents' skeleton: the headings, entries and tables in order, with the blank lines and paragraphs before each, per language |
| `reports.json` | the reports to R and to package authors, and the candidates for one |
| `STATUS.md`, `STATUS.ja.md` | generated: counts, reports, the bugs, what needs attention |
| `../docs/differences/index.html` | generated: the viewer (the data embedded) |

The tools are `scripts/differences.mjs` (the command line) and `scripts/differences/` (the model, the import, the
generators).

## An entry

```json
{
  "id": "D0890",
  "kind": "item",
  "section": { "en": ["## Tests, the rest (1.28.0)"], "ja": ["## 検定の残り (1.28.0)"] },
  "version": "1.28.0",
  "text": { "en": "- **pROC**: ...", "ja": "- **pROC**: ..." },
  "functions": ["ciAuc", "covRoc", "powerRocTest", "varRoc"],
  "rFunctions": ["power.roc.test"],
  "links": { "paths": [], "urls": [] },
  "classification": "r-bug",
  "classSource": "manual",
  "bug": { "verdict": "confirmed", "basis": "var(r) != cov(r, r) in pROC's own output, and an outside reading of pROC's source" },
  "reports": ["R005"],
  "evidence": ["experiments/tests128-roc2.R"],
  "followUp": [],
  "review": { "status": "reviewed", "by": "claude", "date": "2026-11-30", "note": "" },
  "notes": ""
}
```

- `id`: `D` and four digits, never reused. `kind`: `item` (a list item; its text starts with `- ` and keeps its
  continuation lines) or `row` (a table row; its text is the whole line).
- `section`: the headings above the entry (the `##` and `###` lines), in both languages. `version`: the rStats.js
  version the entry belongs to (from the section's or the item's "(x.y.z)"), or `null` for the general sections.
- `text`: the Markdown of the entry in both languages, exactly as it appears in the documents.
- `functions`, `rFunctions`, `links`: extracted from the text (rStats.js's exported functions, R's functions, links).
- `classification` (with `classSource`: `section`, `keyword`, `default` from the import, or `manual`):

| Class | Meaning |
|---|---|
| `r-inaccurate` | R's value is numerically inaccurate; rStats.js is closer to the truth (checked against a high-precision reference) |
| `r-fails` | R stops, returns NA/NaN/Inf or hangs where a value exists; rStats.js returns it |
| `r-bug` | R (or the package) gives a wrong result: a suspected or confirmed bug; rStats.js does not imitate it |
| `design-choice` | rStats.js deliberately differs (interface, defaults, conventions, scope, an exact method instead of an approximation) |
| `matched` | rStats.js deliberately matches R, including R's quirks |
| `unsupported` | a feature of R that rStats.js does not offer |
| `note` | background or context, not a difference by itself |

- `bug.verdict`, with `bug.basis` (required for `confirmed` and `not-a-bug`): `n/a`, `suspected` (from the output,
  not confirmed), `confirmed` (by an outside reading of the source, the maintainer, or a fix in R), `not-a-bug`
  (intended or defensible), `undecided` (under investigation). An `r-bug` entry is never `n/a`; an `r-fails` entry may
  also carry a verdict (an internal error message is often a bug).
- `reports`: the ids of the reports about it (`reports.json` lists the entry back). `evidence`: files of the repository
  (experiments, oracles, tests). `followUp`: what to do when something changes (a fix in R, a new version).
- `review`: `unreviewed` (the class and verdict are the import's guesses), or `reviewed` with `by` (`user` or
  `claude`), `date` and an optional `note`.

## A report

```json
{
  "id": "R005", "title": "...", "package": "pROC", "component": "var(method = \"obuchowski\")",
  "channel": "github | r-bugzilla | email | r-devel | unknown", "url": null,
  "status": "sent", "reporter": "user",
  "dates": { "found": "2026-11-30", "drafted": "2026-11-30", "sent": "2026-11-30", "lastChecked": null, "resolved": null },
  "drafts": ["experiments/tests128-proc-report.md"], "reproductions": ["experiments/tests128-roc2.R"],
  "entries": ["D0890"], "summary": "...", "response": "", "fixedIn": null, "followUp": [], "notes": ""
}
```

`status`: `candidate` (worth reporting, nothing drafted), `draft`, `sent`, `acknowledged`, `fixed` (with `fixedIn`, the
version), `wont-fix`, `no-response`, `withdrawn`, `unknown` (not recorded: to confirm with the user). A sent report
needs `dates.sent`.

## The workflow

1. **A new difference** (in a version's work, as before): add the entry in both languages next to an existing one of its
   section, with its class (`node scripts/differences.mjs add --after D0890 --en-file en.md --ja-file ja.md
   classification=design-choice`), or edit the entries file of its section and `document.json`. A new section is
   added to `document.json` (a heading anchor) and a new entries file. Then `render`.
2. **R looks wrong**: class `r-bug` (or keep `r-fails` with a verdict), `bug.verdict` `suspected`, the evidence
   (experiments, the derivation, R's own inconsistent outputs). rStats.js implements the correct method and documents
   the difference (it does not imitate R's errors).
3. **Confirming**: Claude never reads the source of R or of the packages (the clean room). The user may have an outside
   reader (another LLM) check the source and report in words and formulas only; record its conclusion in the
   experiments' log and set `bug.verdict` (`confirmed` or `not-a-bug`) with its `basis`.
4. **Reporting**: `report new --package X --title "..." channel=github`, link the entries (`link D0890 R005`), put the
   draft and the reproduction in `experiments/` (`drafts`, `reproductions`). The user sends it; then `report set R005
   status=sent dates.sent=YYYY-MM-DD url=...`.
5. **Following up**: `node scripts/differences.mjs due` lists the reports to check (sent, acknowledged), the drafts and
   candidates waiting for a decision, the reports of unknown state and the suspected bugs without a report. After a
   check: `report set R005 dates.lastChecked=YYYY-MM-DD response="..."`.
6. **Resolution**: `fixed` with `fixedIn` (then revisit the entry: rStats.js may compare with the fixed R again, the
   fixtures and the text change), `wont-fix` or `not-a-bug` (update the verdict and the text).
7. **Review**: `set D0123 review.status=reviewed review.by=user review.date=YYYY-MM-DD` (and correct the class or the
   verdict at the same time). Unreviewed entries keep the import's guesses.

`check` validates everything (the vocabularies, the ids, the links between entries and reports, the files named,
the exported functions, and that the generated files are current); `test/differences.test.ts` runs it.

## Commands

```
node scripts/differences.mjs check | render | stats | due [--days 30]
node scripts/differences.mjs list [--class X --verdict X --review X --version X --fn name --report R001 --text re --section re --json]
node scripts/differences.mjs show D0123 | R001
node scripts/differences.mjs set D0123 key=value ...        (dotted keys; key+=value appends to a list; JSON values)
node scripts/differences.mjs add --after D0123 --en-file a.md --ja-file b.md [key=value ...]
node scripts/differences.mjs report new --package X --title "..." [key=value ...] | report set R001 key=value ...
node scripts/differences.mjs link D0123 R001 | unlink D0123 R001
node scripts/differences.mjs import --force                  (rebuild from the documents: only for the first import)
```

## History

Imported on 2026-11-30 from the documents of 1.28.0 (891 entries: 489 list items and 402 table rows). Before the
import two items of the Japanese document were moved to the places of their English counterparts (tobit's and
betareg's "(1.18.0)" items) and a table's rows were put in the English order (no text changed). The classes come
from the sections and, for the per-version sections, from keywords; the bug-related entries and the reports (from
HANDOFF.md and the experiments) were reviewed by Claude on the same day; the rest is unreviewed.
