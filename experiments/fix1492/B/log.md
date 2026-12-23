# Block B (hypothesis tests and power), 1.49.2

## htest-6 (experiment 01-ranks.R/.out: PMCMRplus and quade.test give the reported values)
- F1 manyOneUTest: fixed (sign of U - n1 nj / 2; same fault in PMCMRplus, recorded). No other function takes a sign from rank sums (grep "rankSum").
- F2 pageTest: fixed (continuity correction by alternative; PMCMRplus has the same fault).
- F3 quadeTest: fixed (A = 0 gives NaN p; R gives (k!)^(1 - b)).
- F4 williamsTest: fixed (reject null where the critical value is NaN; R's critical value is NA). shirleyWilliamsTest uses df = Inf: not affected.
- suspicion shirleyWilliamsTest "boot" on decreasing data: left (two-sided bootstrap uses the increasing statistic as PMCMRplus; documented behaviour of the function "implied by two-sided"; no independent definition to test against).
