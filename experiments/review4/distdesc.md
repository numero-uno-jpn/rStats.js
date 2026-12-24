# distdesc: review of 1.49.2 (diff/distdesc.diff)

| id | file:line | fault | state | severity | kind |
|---|---|---|---|---|---|
| X1 | src/descriptive/qccTools.ts `checkNewdata` (417), `mqcc` (402) | mqcc "T2.single" with data and newdata as one-column matrices per variable: when newdata has as many rows as there are variables it is read transposed and gives wrong T2 without a word; with another number of rows it is refused though the form is valid for data and in the type of newdata | confirmed | medium | incomplete repair (old: garbage in both cases) |
| X2 | src/descriptive/rank.ts:100, src/internal/checkOptions.ts `checkOptionChoice` | rank: naLast "k" or "f" passes the new check of values (it lets prefixes through) and is silently taken as "last" | confirmed | low | incomplete repair (old the same) |
| X3 | src/distributions/f.ts `hugeDf1` | pf with a huge df1: still wrong where df2^2 > 1e-20 df1 (0.053 for 0.947, a negative probability), and errors up to 4e-6 for df1 of 1e28 to 1e32, just below the switch | confirmed | low | incomplete repair (old the same) |
| X4 | src/internal/checkOptions.ts `notOptions` | callbacks of (value, key, object), such as lodash's _.mapValues(groups, sd) or Map.forEach, now throw for sd, variance, median and others; the message has no hint about callbacks | confirmed (the call written out; lodash itself not run) | low | new |
| X5 | src/descriptive/lowess.ts, "cmad < 1e-7 *" | small f and few points: the first pass goes through more than half of the points, the median residual is rounding noise and decides the robustness weights: the fit jumps with the unit of x (1.09 or 6.18) | confirmed | low | older |
| X6 | src/descriptive/dataFrames.ts fromRows; pivot.ts | "" among numbers is still "mixes number and string values", where naOmit, cor, xtabs, table and tapply now read a missing value | confirmed as behaviour; whether intended is not known | low | sibling not changed |

No high finding.

## Evidence (N = lib/new.mjs, O = lib/old.mjs)

### X1 (mq.mjs)
Two variables, six rows; new rows (9, 1) and (3, 4).

    const col = v => v.map(z => [z]), T = A => A[0].map((_, i) => A.map(r => r[i]));
    const D = [[1,2,4,3,5,2],[2,1,3,5,4,6]], nw = [[9,3],[1,4]];
    N.mqcc(T(D), { newdata: T(nw) }).newstatistics                                             // 23.7155, 0.0736
    N.mqcc(D.map(col), { type: "T2.single", newdata: T(nw) }).newstatistics                    // 23.7155, 0.0736
    N.mqcc(D.map(col), { type: "T2.single", newdata: nw.map(col) }).newstatistics              // 19.4486, 1.9157

All three are the same data. The code says "a list of one-column matrices is the same as a matrix with one column per
variable", and the statistics of `data` agree. The last call used the rows (9, 3) and (1, 4), the variables. With 3
variables and 2 new rows: RangeError "each row of newdata must have the 3 variables of data" (fa.mjs). newdata has to go
through the same conversion as data (`rowsIn`) before the scaling and the check.

### X2 (pre.mjs)

    N.rank([3, 1, NaN, 2], { naLast: "keep" })  // [3, 1, NaN, 2]
    N.rank([3, 1, NaN, 2], { naLast: "k" })     // [3, 1, 4, 2]   = "last"
    N.rank([3, 1, NaN, 2], { naLast: "f" })     // [3, 1, 4, 2]   ("first" puts the NaN at rank 1)

`rank` does no partial matching of naLast, so the call in rank.ts needs `[]` as its prefixes (as meanAD has), or the
matching. The other calls without `[]` that I tried (coxph, survfit, survfitCoxph, qcc, cusum, emmeans, survivalROC,
glmnet) match or refuse.

### X3 (f3.mjs, ev.mjs)

    N.pf(1.0000506954380888, 7.118283265762541e37, 2042443876.5917652)  // 0.0526   right 0.9474
    N.pf(1.000035787603737, 1.1009072880490642e40, 14049559129.186394)  // -0.00011 right 0.99865
    N.pf(1.2434139055102833, 4.383720739369414e30, 243.0811820771804)   // 0.9889036 right 0.9888996

Right value: with df1 = m, chisq_m / m is 1 up to sqrt(2/m) (1e-19 and below here), so F = n / chisq_n and
P(F <= q) = P(chisq_n >= n / q) = pchisq(n / q, n, upper); pf(q, Infinity, n) gives the same. The effect of the finite m
on the probability is of the order n / m, not n^2 / m relative to 1e-20, so the condition is far too strict: the limit
could be used from about m > 1e20 max(1, n). The noncentral pf has the same loss from 1e26 to 1e32 (f4b.mjs, 5e-5 at 8e31).
Implausible degrees of freedom, hence low.

### X4 (low3.mjs)

    N.sd([1, 2], "a", { a: [1, 2] })   // TypeError: sd: the options must be an object, such as { naRm: ... }, not the string "a"
    O.sd([1, 2], "a", { a: [1, 2] })   // 0.7071

`notOptions` lets a number through when an array follows it. A string key followed by an object that holds the first
argument under that key is the same kind of call. xs.map(fn) itself is all right (below).

### X5 (low3.mjs)
The 16 points of low3.mjs, f = 0.2, delta = 0, iter = 1: the last fitted value is 1.0923 with x as it is and 6.1761 with
x * 1e-6, x * 1e6 or x * 3. The smooth must not depend on the unit of x. With 3 points per window the first pass
reproduces the data (largest residual 4.0e-7, median 4e-15 or 7e-16 by the rounding), so 6 * median < 1e-7 * mean(|residual|)
holds or not by chance. Random data of the same kind: 12 of 1500 at n = 16, f = 0.2; 6 of 1500 at n = 30, f = 0.1; none
at f = 0.3. The guard "every residual is rounding residue" could look at the median residual instead of the largest one.

### X6 (df.mjs)

    N.fromRows([{ a: 1 }, { a: "" }, { a: 3 }])   // RangeError: column 'a' mixes number and string values
    N.pivotLonger({ id: [1,2], a: [3,""], b: [5,6] }, { cols: ["a","b"], valuesDropNa: true })  // the same kind of error
    N.naOmit([1, "", 2])                          // [1, 2]

## Tested without finding a fault

- 24 families of d/p/q, 40,000 random cases each at most, new against old and p(q(p)) = p, both tails, logs: the only
  changes are qf (old 1, now right) and pweibull's log (old -Inf, now right). What is left is quantiles in the subnormal range.
- pf/qf with huge df2 and pf, qf, pbeta with ncp and huge df2 against the (noncentral) chi-square, centre and tails to 1e-10.
- pexp, pweibull, pgamma, pbeta, pchisq, pt and others: logs where the linear value underflows, against the leading term.
- distSummary of F (df2 infinite, 2 and below) and Kumaraswamy (a from 5e-4 to 0.3, against raw moments in logs).
- pbirthday against exact rational arithmetic (k 2 to 6) and direct sums (n to 1e6); qbirthday.
- besselI/K/J/Y (2500 orders and arguments, 1e-320 to 40, orders next to integers and tiny ones), digamma, trigamma, psigamma
  against 130-digit series in Python's decimal: worst 1e-11 is the limit I set, nothing over it.
- pbvnorm, pmvnorm, pmvt (2 to 5 dimensions, df 0.1 to infinity) against quadrature, additivity, reflection; qmvt, qmvnorm back
  through pmvt, sigma from 1e-12 to 1e150; rounded singular matrices accepted, indefinite ones refused;
  equicorrelatedExceedance against pt (k = 1), bounds, and across its switches at 1e4 and 1e15 df.
- boxplotStats, quantile types 1 to 9, trimmed mean, cut: 30,000 decimal samples against whole numbers and exact definitions.
- lowess: against a direct computation, units and origins, one infinite y.
- powerTransform, yjPower: 37,000 samples against a grid search, numerical second derivatives, units, reflection.
- factanal promax scores against the unrotated scores turned by the rotation; ocCurves (p, np, c, u) by summation;
  np charts with new sizes; qcc runs in tenths and with another origin; d2/d3 at 25.
- r functions: vectors against scalars, infinite df, 0 shapes, bad parameters; sample without replacement (probabilities, zero weights).
- Blanks: null, undefined, "" and Float64Array against NaN in about 90 calls of the descriptive functions; weights against
  repeated rows in density and weightedMean.
- xs.map(fn) for every exported function with numbers, arrays and a Float64Array: no call that worked is refused.

## Not reached

- omega, hist and pivot have only the changed import and options line: not tested beyond the above.
- Cpm's interval: only the formula was derived, no simulation of its coverage. cusum/ewma: only their equality with blanks.
- Slow calls met, as slow in 1.49.1: qf with ncp near 1e5 and df2 near 1e17 (5 to 9 s), qmvt both tails in 5 dimensions (8 s).
