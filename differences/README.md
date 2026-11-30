# The database of differences from R

English | [日本語](README.ja.md)

Every known difference between rStats.js and R is an entry of this database: what differs, why, whether R is in
error, what has been reported to R or the package's authors, and whether the entry has been reviewed.
[docs/differences-from-r.md](../docs/differences-from-r.md) and [its Japanese version](../docs/ja/differences-from-r.md)
are generated from it as tables (see [The documents](#the-documents)), and so are [STATUS.md](STATUS.md) (the state at a glance, also
[in Japanese](STATUS.ja.md)) and [the viewer](../docs/differences/index.html) (search and filters, in the browser).
**Edit the database, not the documents**: `test/differences.test.ts` fails when a document is not the rendering of the
database.

## Layout

| File | Contents |
|---|---|
| `entries/NN-<section>.json` | one file per top-level section of the documents as they were imported: `{ section: { en, ja }, entries: [...] }` |
| `document.json` | the skeleton of the documents as they were imported (headings, entries, tables, the paragraphs between them): the documents take from it their introduction, the column labels of the old tables and the notes of appendix A |
| `reports.json` | the reports to R and to package authors, and the candidates for one |
| `taxonomy.json` | the classes with the rule that decides each, and the tags: areas, topics (with their patterns) |
| `reports/<id>.md`, `reports/README.md` | generated: one page per report (the text to send, its grounds, its record) and the index |
| `reports/sent/<id>-<date>.md` | the texts as sent, frozen by `report submit` |
| `review/<date>-<by>.txt` | the records of the reviews: one line per decision (`review-apply` applies a file) |
| `STATUS.md`, `STATUS.ja.md` | generated: counts, reports, the bugs, what needs attention |
| `../docs/differences/index.html` | generated: the viewer (the data embedded) |

The tools are `scripts/differences.mjs` (the command line) and `scripts/differences/` (the model, the tables, the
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
  "notes": "",
  "tags": ["area:hypothesis-tests", "pkg:pROC", "topic:p-values", "topic:random"],
  "tagEdits": { "add": ["area:hypothesis-tests"], "remove": ["area:descriptive-statistics"] }
}
```

- `id`: `D` and four digits, never reused. `kind`: `item` (a list item; its text starts with `- ` and keeps its
  continuation lines) or `row` (a table row; its text is the whole line).
- `section`: the headings above the entry (the `##` and `###` lines), in both languages. `version`: the rStats.js
  version the entry belongs to (from the section's or the item's "(x.y.z)"), or `null` for the general sections.
- `text`: the Markdown of the entry in both languages: a list item (`- ...`) or a row of the table it stood in
  (`| ... |`, its cells under that table's column labels).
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

  The class is decided by the content, not by the section the entry stands in (the rules are in `taxonomy.json`):
  R gives no usable value (an error, NA, NaN, Inf, a probability outside [0, 1], a hang) → `r-fails`; R's formula or
  method is wrong, or its value grossly wrong from a flawed method (an internal error such as "object not found" is one)
  → `r-bug`; both give a value and R's loses digits (rounding, a loose tolerance, an approximation) → `r-inaccurate`;
  rStats.js refusing what R accepts, or a different convention → `design-choice`.
- `tags`: generated (do not edit): the rules' tags with the hand edits `tagEdits` (see [Tags](#tags)).
- `bug.verdict`, with `bug.basis` (required for `confirmed` and `not-a-bug`): `n/a`, `suspected` (from the output,
  not confirmed), `confirmed` (by an outside reading of the source, the maintainer, or a fix in R), `not-a-bug`
  (intended or defensible), `undecided` (under investigation). An `r-bug` entry is never `n/a`; an `r-fails` entry may
  also carry a verdict (an internal error message is often a bug).
- `reports`: the ids of the reports about it (`reports.json` lists the entry back). `evidence`: files of the repository
  (experiments, oracles, tests). `followUp`: what to do when something changes (a fix in R, a new version).
- `review`: `unreviewed` (the class and verdict are the import's guesses), or `reviewed` with `by` (`user` or
  `claude`), `date` and an optional `note`.

## Tags

Three namespaces, so that the entries can be found by what they are about. The rules compute them from each entry
(`scripts/differences/tags.mjs`); what the rules miss or get wrong is corrected by hand (`tag D0123 +topic:ties
-area:general`, kept in `tagEdits` and applied again whenever the rules run).

- `area:` (one or more per entry): the API category (TypeDoc's `@category`) of the rStats.js functions the entry names,
  or of the rStats.js counterparts of the R functions it names (`docs/r-functions.md`); otherwise the area its section
  is about; `general` for library-wide rules.

| Area | |
|---|---|
| `distributions` | Distributions |
| `random-numbers` | Random numbers |
| `special-functions` | Special functions |
| `descriptive-statistics` | Descriptive statistics |
| `data-frames` | Data frames |
| `hypothesis-tests` | Hypothesis tests |
| `multiple-comparisons` | Multiple comparisons |
| `effect-sizes-and-power` | Effect sizes, power and sample size |
| `agreement-reliability-and-factor-analysis` | Agreement, reliability and factor analysis |
| `linear-models-and-anova` | Linear models and ANOVA |
| `generalized-linear-models` | Generalized linear models |
| `model-selection` | Model selection |
| `regression` | Regression |
| `mixed-models` | Mixed models |
| `survival-analysis` | Survival analysis |
| `meta-analysis` | Meta-analysis |
| `estimated-marginal-means` | Estimated marginal means |
| `causal-inference` | Causal inference |
| `multivariate-analysis` | Multivariate analysis |
| `time-series` | Time series |
| `plot-data` | Plot data |
| `linear-algebra` | Linear algebra |
| `numerical-methods` | Numerical methods |
| `formulas` | Model formulas |
| `general` | General (the whole library) |

- `pkg:` (none or more): the R package whose behaviour is compared, from `pkg::fn()`, from the package of each R function
  in `docs/r-functions.md` and from the package names in the text; `base-r` for R's base and stats.
- `topic:` (none or more): properties across the areas, each from its pattern on the English text (`taxonomy.json`).

| Topic | |
|---|---|
| `tail` | extreme tails and tiny probabilities |
| `cancellation` | digits lost by subtraction or near-equal values |
| `overflow` | overflow and underflow beyond the double range |
| `scale` | invariance under the units: data scaled by powers of ten or two, a large common value |
| `ties` | ties and tied ranks |
| `degenerate` | degenerate input: zero variance, constant data, perfect fits, singular matrices, a single group or observation, empty input |
| `missing` | missing values (NA, NaN in data) |
| `infinite-input` | infinite values in the data |
| `validation` | checking of the input: what is an error in one and accepted in the other |
| `convergence` | iterations and optimisers: where they stop, maxima, starting values |
| `random` | random numbers: R's streams, randomised algorithms, simulations, bootstraps, permutations |
| `exact` | exact computation where the other side approximates (exact distributions, rationals, double-double) |
| `large` | large sizes: performance, memory, limits on sizes |
| `interface` | the interface: names, arguments, options, the shape of results |
| `output` | messages, warnings, printing and labels |
| `intervals` | confidence and prediction intervals |
| `p-values` | p-values and test statistics |
| `r-version` | depends on the version of R or of the package |
| `platform` | depends on the platform (FMA, libm, x86_64 against arm64, BLAS) |
| `lookup-table` | tables of constants or critical values |
| `weights` | weights (case, frequency, sampling) |
| `dates-calendar` | dates and calendars |

To add a topic or an area: add it to `taxonomy.json` (for a topic with its pattern), `render`, and read the entries it
gives (`list --tag topic:x`); correct the misses by hand.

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

### The text to send, the submission and the answers

A report to be sent has three more fields:

- `bugReport`: the text to send. `title`, `to` (Bugzilla's product and component, the tracker's URL or the
  maintainer's e-mail), `body` (what happens, in a few sentences), `reproduction` (`code`: R code, one statement per
  line; `observed`, `observedOn`, `observedDevel`, `observedDevelOn`: the transcripts of the code as it ran, written by
  `report repro`; `expected`: the right value and why), `analysis` (why it is wrong, in words and formulas: never the
  source of R or of the package), `suggestion`, `severity` (`low`, `medium`, `high`), `environment`, `versions` (the
  packages' versions of the run) and `evidence` (our files and the outside review).
- `submission`: written by `report submit`: `on`, `by`, `channel`, `ref` (the tracker's number), `url` and `text`, the
  copy of the text as sent, frozen in `reports/sent/<id>-<date>.md` (render never writes it; `check` requires it).
- `correspondence`: the answers and other events after the submission (`on`, `from`, `summary`, `url`), written by
  `report reply`.

`render` writes one page per report, `reports/<id>.md` (the text to send in a block to paste, the grounds: the entries,
the verdicts and the evidence, the record of the dates and answers, the follow-up), and the index `reports/README.md`.

The steps of a report:

1. `report draft R016` (a first `bugReport` from the database, status `draft`), then write the text in
   `reports.json`: the code of the reproduction one statement per line.
2. `report repro R016 ...` runs the code on x86_64 R 4.6.2 (and on R-devel, `oracle/Dockerfile.rdevel`, for the
   reports on R itself) through `experiments/reports-repro.R` (generated; it passes the clean-room check) and records
   the transcripts. Read them and correct the text until it says what the run shows. Then `render`.
3. The user sends the text of `reports/<id>.md`; then `report submit R016 --on YYYY-MM-DD --channel r-bugzilla --ref
   PR#19xxx --url ...`.
4. Each answer: `report reply R016 --on YYYY-MM-DD --from maintainer --summary "..." [--url ...]`, with the outcome as
   assignments when there is one (`status=fixed fixedIn=... dates.resolved=YYYY-MM-DD`).

## The documents

`render` writes docs/differences-from-r.md and its Japanese version as tables (`scripts/differences/tables.mjs`):

- after the introduction and how to read the page, one section (`##`) per class, in the order `r-bug`, `r-fails`,
  `r-inaccurate`, `design-choice`, `matched`, `unsupported`, `note`;
- in each, one table (`###`) per area, in the order of `taxonomy.json`. An entry with several areas stands under its
  primary area (the area of its original section when it has that tag, else its first area in that order); the
  others are in its "Related" cell;
- the columns: Id, Version, Subject (a row's first cell, an item's leading bold text, or the first function it names),
  Difference (the rest: a row's cells after their column labels, an item's text on one line), Related (the other
  areas, the R packages, the verdict on R and the reports). Rows by version, then id;
- appendix A: the notes that stood between the entries of the old documents, with their section; appendix B: the code
  examples (a table cell cannot hold a code block).

The anchors are stable: `#<class>` and `#<class>-<area>` (for example `#design-choice-mixed-models`), `#appendix-a`,
`#example-b1`. In a cell, a code span with a pipe is written as HTML (`<code>` with `&#124;`), because kramdown, which
renders the Pages, would keep the backslash of `\|` inside a code span; `check` verifies that every entry has exactly
one row of five cells in both documents. Refer to other entries by their ids (D0123), not by "above" or "the next
section".

## The workflow

1. **A new difference** (in a version's work, as before): add the entry in both languages next to an existing one of its
   original section, with its class (`node scripts/differences.mjs add --after D0890 --en-file en.md --ja-file ja.md
   classification=design-choice`); check its tags (`show`, then `tag` to correct the area or the topics). The
   documents place it by its class and area. Then `render`.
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
   verdict at the same time). A review of many entries is written as a file in `review/` (one line per decision:
   `D0123 =r-bug !suspected <basis> +area:x -topic:y`) and applied with `review-apply review/<file>.txt --by user
   --date YYYY-MM-DD`; it marks every entry as read (an entry reviewed before keeps its record).

`check` validates everything (the vocabularies, the ids, the links between entries and reports, the files named,
the exported functions, and that the generated files are current); `test/differences.test.ts` runs it.

## Commands

```
node scripts/differences.mjs check | render | stats | due [--days 30]
node scripts/differences.mjs list [--class X --verdict X --review X --version X --fn name --report R001 --tag area:x,topic:y --text re --section re --json]
node scripts/differences.mjs tag D0123 +topic:ties -area:general | tags [--ns area|pkg|topic]
node scripts/differences.mjs review-apply review/<file>.txt --by claude|user --date YYYY-MM-DD
node scripts/differences.mjs show D0123 | R001
node scripts/differences.mjs set D0123 key=value ...        (dotted keys; key+=value appends to a list; JSON values)
node scripts/differences.mjs add --after D0123 --en-file a.md --ja-file b.md [key=value ...]
node scripts/differences.mjs report new --package X --title "..." [key=value ...] | report set R001 key=value ...
node scripts/differences.mjs link D0123 R001 | unlink D0123 R001
```

## History

Imported on 2026-11-30 from the documents of 1.28.0 (891 entries: 489 list items and 402 table rows). Before the
import two items of the Japanese document were moved to the places of their English counterparts (tobit's and
betareg's "(1.18.0)" items) and a table's rows were put in the English order (no text changed). The classes come
from the sections and, for the per-version sections, from keywords; the bug-related entries and the reports (from
HANDOFF.md and the experiments) were reviewed by Claude on the same day; the rest is unreviewed.

Later on 2026-11-30, at the user's request (the classes were inconsistent and the entries hard to find), Claude read
every entry, decided the classes by the rules above instead of by the sections (190 decisions, `review/2026-11-30-claude.txt`:
34 entries became `r-bug` with a verdict, others moved between `r-fails`, `r-inaccurate` and `design-choice`, the
"Not supported" items about survival that describe rStats.js's choices became `design-choice`) and added the tags.

Then, at the user's request (the documents were tables in their first half and lists in the rest), the documents were
rearranged into tables by class and area. Nine entries that referred to others by position ("see the next section",
"the table above") now refer to them by id, a table row with an unescaped pipe (D0129) was escaped, and D0398 points
to its example (appendix B1). The import from the old documents was retired (`scripts/differences/import.mjs` is in
the history at commit 27bc61e9); the links of the other documents to the old sections now point to the new anchors.
