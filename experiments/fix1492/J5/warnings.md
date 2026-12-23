# New or changed warnings and errors (block J5)

| function | text | condition |
|---|---|---|
| bartlettTest | warning "every group is constant: the variances are all 0 and their test is not defined" | every group constant |
| TukeyHSD | warning "every group is constant: the residual variance is 0; equal means have the p-value NaN, other means 0" | every group constant |
| pairwisePropTest | warning "the comparison of two groups with all proportions 0, or all 1, is not defined: its p-value is NaN" (before: Error "all proportions are 0 or all are 1: ...") | a pair without success, or without failure |
| tTest, tost, tTOST, logTOST | Error "data are essentially constant" (existing text, new condition) | paired differences equal up to the rounding of x and y |
| jonckheereTest | no longer the error "the group '' is not among 'levels'" | label "" beside levels |
| frdAllPairsConoverTest, frdManyOneNemenyiTest, pageTest | no longer an error | typed-array labels in the long form |
