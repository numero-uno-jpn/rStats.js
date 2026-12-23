# Block P3 (review 4, ranks)

- R6 fixed (chisqTest). test/fix1492-p3-typed.test.ts runs every position whose union holds options and an array (from the table of scripts/option-keys.mjs --table) with typed arrays: only chisqTest failed.
- R5 fixed (gamesHowellTest, emmeans tukey: studentizedDf; tTOST: df within 1e-12 of 2). The emmeans case is wider than the report: 3 treatments in 2 subjects gave all NaN in most data.
- R1 fixed (pairSpread: 1 - r is NaN for a constant x or y).
- R2 fixed for fractions that are decimals or binary fractions (flat stretch: searched as whole numbers). Tried first and dropped: ties counted at every step of the search of rounded data (needs tied values at the ends, which changed 133 of 200 two-sample estimates of continuous data against 1.49.1). Not covered: data times 10 that stay whole numbers, thirds.
- R3 fixed (ties at the ends). The report's two data sets now give NaN in both units (the whole numbers' answer was NaN).
- R4: R 4.6.2 does the same (01-ansari.R/.out, one run). Fixed for ours: insideBracket. First tried: the middles of the first and last step (failed: AB is at its mean on whole runs of steps at the ends). 3 of 4000 random data sets still return an end by a simple count (tolerance 1e-4 on a range of 5e-4, or no crossing found).
- R7 fixed (dataError: the exemption of multiples of 1/1024 only below 2^32).
- R8 open, documentation only (comment in roundingTies.ts, differences.md).
- Seen, not fixed: ansariTest(confInt, exact: false) with x and y constant (one ratio only) throws "lower < upper  is not fulfilled", as 1.49.1.

Old against new, 7300 random calls (whole, whole up to 2300, one decimal, continuous; wilcoxTest, ansariTest, gamesHowellTest, tTOST, chisqTest, bootTTOST): only estimates differ. wilcoxTest: decimals only (two samples 109 of 200, one sample 50, paired 44), none for whole or continuous data. ansariTest: 74 estimates, all of them ends of the range in 1.49.1 (R4).
TSDoc of wilcoxTest and ansariTest says the two departures. spec/rstats-cs not edited: it has no statement on these estimates that changes.
