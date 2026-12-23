# New or changed warnings and errors (block J8)

| function | text | condition |
|---|---|---|
| cusum | warning "the statistic of point N is missing: the cumulative sums from that point on are NaN and cannot signal" | a missing value or empty group |
| ewma | warning "the statistic of point N is missing: the smoothed values from that point on are NaN and cannot signal" | a missing value or empty group |
| ICC | Error "every subject has the same ratings: the coefficients are undefined" | missing ratings, no differences between subjects and no residual variation |
| powerStratify, ssizeStratify | Error "'timeUnit' must be at least 1 (the study length in units of the entry period)" | timeUnit < 1 (a number before, mostly) |
| powerStratify, ssizeStratify | Error "'gVec' must sum to 1" | a sum more than 0.01 from 1 |
| pwrT2nTest, pwr2p2nTest | TypeError "'n1' and 'n2' must be numbers" | sizes given as strings |
| powerCT, ssizeCT | no longer the errors "'pC' must be in [0, 1]", "'pE' must be in [0, 1]" | a pilot in which the last controls fail |
| epiSssupb, epiSsequb, epiSssupc, ... | no longer the error "Target power is not reachable ..." | a true difference on the margin up to rounding |
| qcc, cusum, ewma | no longer the error "newdata must have the form of data" | newdata rows as typed arrays |
