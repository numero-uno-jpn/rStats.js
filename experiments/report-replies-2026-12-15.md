# Replies to the maintainers' questions (drafts, 2026-12-15)

Drafts written by Claude for the user to post. Read from the notification e-mails the user forwarded on 2026-12-09
("R bugreport mails") and from the GitHub issue's list of comments. No source of R or of the packages was read.
Recorded in differences/reports.json (R021, R003). After posting: `node scripts/differences.mjs report set <id>
"followUp=..."` and a `report reply` with the date.

## R021: Ben Bolker on Bug 19403 (glm.fit, large prior weights)

The question (2026-12-06): "Out of curiosity, what was the use case where this arose?"

**Not needed: the user had already answered on 2026-12-07 (comment 2: found while debugging a clean-room
reimplementation of glm() in JavaScript, with all observations given the same large prior weight). The draft is kept
only as a record.**

Post on https://bugs.r-project.org/show_bug.cgi?id=19403:

```
Thanks for asking. It did not come from a data analysis: I found it while
testing an independent implementation of glm() against R, with checks that a
fit should not change when every prior weight is multiplied by a constant.

Weights of this size do occur in practice, though. Two examples are grouped
binomial data given as proportions, with the numbers of trials (hundreds or
thousands per group) as weights, and survey or inverse-probability weights
scaled to population totals. A user in either situation would get
converged = TRUE with only the "fitted probabilities numerically 0 or 1"
warning, which reads like separation, while the data have none.
```

## R003: Russ Lenth on emmeans #598 (an estimate exactly at the null)

The question (2026-11-30): with sign(0) = 0 the correlations of that test become 0; should this be trapped, or should
those correlations be set to 0 ("part of me wants to just ignore the continuity issue")? Since then, the fix was
merged to main (2026-12-01), and a branch traps sidak for two-sided equivalence tests (2026-12-04).

What rStats.js does (src/models/emmeans.ts, Choice 15 of 1.24.0): the sign is +1 when estimate − null >= 0, so the
diagonal stays 1 and the matrix is one of the two one-sided limits.

Post on https://github.com/rvlenth/emmeans/issues/598:

```
Sorry for the slow reply, and thank you for the fix, and for trapping sidak.

On an estimate exactly at the null: I don't think it needs more than keeping
the diagonal at 1. At Q = theta0 the statistic |Q - theta0| - delta has a
kink, and its two one-sided limits correspond to s = +1 and s = -1, so the
adjusted p value jumps there whichever value is chosen (0.00742 vs 0.00789 in
your example). The jump belongs to the folded statistic, not to the code. With
continuous data an estimate exactly at the null has probability zero, so any
fixed convention seems fine as long as the matrix stays a correlation matrix.

In my implementation I take s = +1 when estimate - null >= 0. The matrix then
keeps a unit diagonal and equals one of the two limits. Setting only the
off-diagonal correlations of that test to 0 (your R_0, with the diagonal kept
at 1) is also a valid correlation matrix, and gives a value between the two
limits (0.00785). I would only avoid the sweep that also sets the diagonal
to 0. A sentence in the documentation on which convention is used might help.
```
