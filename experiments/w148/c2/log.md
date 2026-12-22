# C2 (ChatGPT c2, the outside reader): R018, R-devel's exact intervals of wilcox.test with ties

The answer (c9992e2ba on chatgpt/w148-c2, copied to answer.md): R-devel r91121, NEWS to 2026-12-15. Clean-room check: no
code, no quotation, no internal names, no links to sources (as asked). Its account in words: the candidates are the
sorted differences (two samples) or Walsh averages (one sample), duplicates kept; the conditional tail probability is
evaluated at the midpoints of adjacent candidates and the end is where it first crosses the allowed tail (alpha / 2
two-sided, alpha one-sided); since r91087 the outsides of the smallest and largest candidates are checked too (crossed
there: that end is infinite); the reported level is 1 minus the tail probability at the last midpoint within the
allowed range (both sides summed for two-sided). digits.rank's new default 7 and digits.zap do not explain our
integer cases. Its readings of single cases (two1 at 0.9 etc.) are partly its inference: to be checked.

To be checked with R-devel's outputs (image rstats-rdevel-src-arm64, r91121) before rStats.js follows it: B2 (tests),
experiments/w148/found.md.
