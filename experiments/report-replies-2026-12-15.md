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

The question (2026-11-30) is about the second bullet of the issue's "Expected behavior": the user had proposed, besides
the sign correction, the maximum p value over all 2^k sign patterns to avoid the discontinuity near the null. Lenth: with
sign(0) = 0 the correlations of that test become 0; should this be trapped, or those correlations set to 0 ("part of me
wants to just ignore the continuity issue")? Since then: the sign correction merged to main (2026-12-01; 0.279 and 0.135
for the example, the user's numbers), sidak found anti-conservative too (2026-12-01), and a branch traps sidak and other
inappropriate adjustments for two-sided equivalence tests (2026-12-04).

The first draft answered only sign(0); after reading the whole issue (2026-12-15) the draft also answers the second
bullet (ignore the continuity issue; the plug-in is enough) and agrees with trapping sidak.

What rStats.js does (src/models/emmeans.ts, Choice 15 of 1.24.0): the sign is +1 when estimate - null >= 0, so the
diagonal stays 1 and the matrix is one of the two one-sided limits.

Post on https://github.com/rvlenth/emmeans/issues/598:

```
Thank you, and sorry for the slow reply.

On your question about the second bullet: I agree with ignoring the
continuity issue. The plug-in with s = sign(estimate - null) is what I use
myself. The maximum over all 2^k sign patterns was only meant as a stricter
option; it costs 2^k pmvt() calls and is not needed for the fix.

For an estimate exactly at the null, I take s = +1 (s = 1 when
estimate - null >= 0). This keeps the diagonal at 1 and gives one of the two
one-sided limits (0.00742 or 0.00789 in your example). Setting only the
off-diagonal correlations of that test to 0, as in your R_0 with the diagonal
kept at 1, is also a valid correlation matrix and gives a value between them
(0.00785). With continuous data this case has probability zero, so either
convention is fine; the important thing is not to set the diagonal to 0.

I also agree with trapping sidak: with estimates on opposite sides of the
null, the folded statistics are negatively correlated, so Sidak's inequality
no longer gives a conservative bound.

Your output for the patched version (0.279 and 0.135) agrees with my
calculation. Thank you for the quick fix.
```
