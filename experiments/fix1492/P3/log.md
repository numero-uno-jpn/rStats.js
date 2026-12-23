# Block P3 (review 4, ranks)

- R6 fixed (chisqTest). test/fix1492-p3-typed.test.ts runs every position whose union holds options and an array (from the table of scripts/option-keys.mjs --table) with typed arrays: only chisqTest failed.
- R5 fixed (gamesHowellTest, emmeans tukey: studentizedDf; tTOST: df within 1e-12 of 2). The emmeans case is wider than the report: 3 treatments in 2 subjects gave all NaN in most data.
- R1 fixed (pairSpread: 1 - r is NaN for a constant x or y).
- R2 open (stopped): comment corrected, code unchanged. The repair (commit ff0549071 and 5ae975cde: a flat stretch of decimals searched as whole numbers) kept R's bits for whole and continuous data but contradicted existing comparisons with R on decimal data (test/fuzz135-htest, fuzz1351-gaps-htest, sizeedge, tosterExtra: 4 files), so it was taken back. R's value for decimals is itself one point of a flat stretch: no repair both scales with the data and keeps it. Choices: (a) leave as now; (b) take the repair of ff0549071 and register those cases as known differences; (c) the middle of the stretch (changes whole numbers too).
- R3 fixed (ties at the ends). The report's two data sets now give NaN in both units (the whole numbers' answer was NaN).
- R4: R 4.6.2 does the same (01-ansari.R/.out, one run). Fixed for ours: insideBracket. First tried: the middles of the first and last step (failed: AB is at its mean on whole runs of steps at the ends). 3 of 4000 random data sets still return an end by a simple count (tolerance 1e-4 on a range of 5e-4, or no crossing found).
- R7 fixed (dataError: the exemption of multiples of 1/1024 only below 2^32).
- R8 open, documentation only (comment in roundingTies.ts, differences.md).
- Seen, not fixed: ansariTest(confInt, exact: false) with x and y constant (one ratio only) throws "lower < upper  is not fulfilled", as 1.49.1.

Old against new, 7300 random calls (whole, whole up to 2300, one decimal, continuous; wilcoxTest, ansariTest, gamesHowellTest, tTOST, chisqTest, bootTTOST), measured with the R2 repair still in: ansariTest differed in 74 estimates, all of them ends of the range in 1.49.1 (R4); gamesHowellTest, tTOST, chisqTest, bootTTOST none. wilcoxTest is now the code of 1.49.1.
TSDoc of ansariTest says the departure. spec/rstats-cs not edited: it has no statement on this estimate that changes.
The existing tests of ansariTest against R contradicted the ordered departure (R4): registered as known differences in a commit of its own ("test: known differences of R4"); revert it with the R4 code if the departure is not wanted.
