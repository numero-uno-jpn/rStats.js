# Block J9 (the rest of J4; format.md, plot.md, io.md of experiments/review3/), in order of time

Tests: test/fix1492-review-emmord.test.ts, -format, -plot, -io (.test.ts); test/helpers/dataFiles.mjs writes the data files.
R: 01 to 03 (readxl on workbooks made by hand), 04 (qcc, np chart). 01: stopped, the workbooks had no _rels/.rels (nothing learned). 02: the
sheets; its formats and shared strings were not found by readxl for want of two relationships. 03: these again, right.
The check refused the first form of 01 (a helper function called `file`); renamed, never run before.

## emmeans of polr and clmm
- Confirmed: factor g with level 2 beside a variable g2 gave the estimates of the wrong column. Positions now (emmOrdinal.ts).

## format (all of F1 to F17 confirmed)
- Cause of F2, F3, F9, F10, F14: every vector of the table's length went on its rows. Now src/format/rows.ts names the
  vectors that belong together (coefficients, strata, curves, studies, groups, ...); a vector it does not know is on the rows
  only with vectors of the same set. A first version split clogit's coefficients, the curves of survfit and tobit's frame;
  the sets were completed from the printed output of the 1677 documentation values, before and after.
- Every change of those outputs was looked at. Changed for the better: princomp (sdev, center, scale apart),
  predictSmoothSpline, crr (tfs), lmerAnova and ranova (the log-likelihood column is back), tost (90 percent),
  clogit and crr (exp(coef) table), lu (P as 0 and 1), netgraphData, glmerAnova (terms in the table), report of wilcoxTest and
  boschlooTest (one-sided). No other changes.
- Two vectors with equal numbers were taken for one quantity and one was left out (weights of netmeta, mean square equal
  to the sum of squares). Only names known as synonyms are now merged.
- F4: exp(coef), lower, upper are a table of their own. F5: names given by the user are data, never labels. F7: the results
  now keep `sm`, as metabin's did. F17: the contrasts of the data are headed lnOR (lnRR, ...).
- F16: a one-sided test is named only where no interval shows it. New text "one-sided" in eight languages.
- Left: names with "*" are not escaped in Markdown (no wrong number, all places would change); the 0-based order of
  cumulRmaMh (documented); the level of clogit's interval (the result has none).

## plot (all confirmed)
- P1: the reference row only where each level's column of the design is 1 in its rows and 0 elsewhere.
- P11: qcc and qccPlotData share npCenters (qcc.ts); a center given by the caller stays one value.
  R (04) has the same fault and wrong limits as well; not imitated, no existing comparison with R changes.
- P2, P3, P4, P6: as reported. P4: the first variable is found from the terms, which hold no offset and write `.` out.
- P5: "FE Model" and "EE Model", type "common". P7, P8, P10: as reported.
- P9: where the exact sum over n rounds to another double than the corrected mean, the exact mean is taken. Only for sums
  known to be exact; no change in the bit tests of mean and variance.

## io
- IO1, IO2, IO4, IO5, IO6, IO8, IO9, IO11: confirmed and fixed. IO3: fixed (the name is compared as TextDecoder's).
- IO4: a file with code 2 or 3 is not simply undeclared: French or English windows-1252 text ("Müller", "it's" with a curly
  apostrophe) can be valid Shift_JIS. It stays windows-1252 unless the strings are valid UTF-8, or Japanese in runs of two
  characters or more with the lead bytes of kana and common kanji.
- IO7: not changed; the report is wrong about the layout. SAS's paper "Record Layout of a SAS Version 8 or 9 Data Set in SAS
  Transport Format" gives an example of a LABELV9 entry: hex 010103000d, then XABCmy_long_fmt8. These are five numbers of one
  byte (1, 1, 3, 0, 13), as rStats.js reads them; the LABELV8 example (00010001002B) has two bytes each. Files written by
  SAS itself were not at hand.
- IO8: readxl lists the chart sheets and fails only when one is read (02): the same here.
- IO10: readxl leaves _x000D_ in a formula's text (03). ECMA-376 makes <v> an ST_Xstring like <t>: undone here.
- IO12: the limit of 10 million cells is gone for sav, por and xpt; the limits on bytes and rows stay. Left for xlsx: 10
  million cells are above 1 GB of memory there, and a sheet's corner cell can claim 17 billion.
- IO13: left. readxl reads [h], [hh], [mm], [ss], aaa and aaaa as numbers too (03).
- IO14: left. A quote that opens a field and is closed later is a quoted field by the rules of CSV; R reads it so.
