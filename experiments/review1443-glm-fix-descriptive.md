# GLM fixes 1.44.3: descriptive

Findings: descriptive1 G2, descriptive1 H4, descriptive2 G2, descriptive2 G3, descriptive2 G5, descriptive2 G6, descriptive2 H2. Files: src/descriptive/hist.ts, src/descriptive/quantile.ts, src/descriptive/rank.ts, src/descriptive/table.ts. Related tests: 40.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 7 failed, 0 passed (each new test should fail there).

Notes: descriptive1 G2: hist validates the lowercased breaks rule against sturges/fd/freedman-diaconis/scott and throws R's match.arg error for any other name. descriptive1 H4: mad treats null center and null constant as R's NA (NaN), which propagates to a NaN result instead of falling back to the defaults. descriptive2 G2: rank validates tiesMethod like R's match.arg (unique-prefix abbreviations such as "f" accepted, unknown strings and null error). descriptive2 G3: rank with naLast null (R's na.last = NA) returns only the ranks of the non-missing values, as R does. descriptive2 G5: table throws "'arg' must be NULL or a character vector" for useNA null instead of acting as "no". descriptive2 G6: tabulate throws "missing value where TRUE/FALSE needed" for nbins null, the same error as for NaN. descriptive2 H2: cut treats a length-1 breaks array as the number of intervals, routing it into the scalar path.

```
src/descriptive/hist.ts     |  3 +++
 src/descriptive/quantile.ts |  6 ++++--
 src/descriptive/rank.ts     | 15 +++++++++++++--
 src/descriptive/table.ts    |  7 ++++++-
 4 files changed, 26 insertions(+), 5 deletions(-)
```
