# The demo's Sample datasets tab: the record of the work

The plan: `~/.claude/plans/glowing-kindling-squirrel.md` (the user's approval, 2026-12-15). The demo gets a tab that
lists the 12 datasets of `datasets/` (`datasets/catalog.json`), reads one with `readCsv`, and shows analysis examples on
them that are compared with R through the existing pipeline (`demo/examples.json` -> `scripts/demo-examples.mjs` ->
`demo/examples.R` -> `oracle/demo.R` in Docker -> `demo/r-results.json`; `test/demo.test.ts`). No change to `src/`.
Work on the local branch `dev/datasets-demo` from main 5f5bc45f. All R runs: R 4.6.2 x86_64
(`rstats-oracle-amd64:4.6.2`, through `scripts/oracle.sh`). Clean room: only help pages and R's outputs; no R or GPL
package source was read or printed.

## 1. The mechanism (2026-12-15)

- `demo/datasetSource.js` (new, no DOM): the published URL of the datasets
  (`https://numero-uno-jpn.github.io/rStats.js/datasets/`), the read options by catalog id (only Bank Marketing:
  `naStrings: ["NA", "NaN"]`, R's `na.strings = c("NA", "NaN")`, both written from the one table), the load lines
  (`const d = readCsv(await (await fetch(URL)).text()).data;` and `d <- read.csv(URL)`), `loadDataset` (catalog and
  file fetched once, from the demo's own site) and `resolveFetches` (the [Run] button: the texts of the load line
  fetched first and given to the code as variables, since the code runs as a script without await).
- An example may have `data` (a catalog id). Its `js` is evaluated with `d` (the columns) in scope: `makeRunner`'s run
  takes extra variables. The worker holds these examples until a tab wants them (the Sample datasets tab, or Compare
  with the filter on all tabs or on Sample datasets): no dataset is fetched when the page opens.
- `scripts/demo-examples.mjs`: such an example's R function starts with `d <- read.csv(URL...)`.
  `scripts/demo-display.mjs`: its shown code starts with the JS load line, and its entry has `r` (R's code with the
  read line), which the card's comparison panel shows.
- `oracle/demo.R`: a `read.csv` in the global environment maps the published prefix to `/datasets/` and caches each
  file (the examples of a dataset read it once); `scripts/oracle.sh` mounts `datasets/` read-only (`--network none`
  kept).
- `test/demo.test.ts`: reads the CSV from disk with `readCsv` and the same options for `d`; the shown code's fetch is
  replaced by the file's text, so the shown code itself is checked bit for bit, as before.
