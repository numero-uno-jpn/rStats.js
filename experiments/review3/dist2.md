# dist2: src/distributions/ (without nt, tukey, nbeta, mvt, nchisq, bvnorm, birthday, multinomial)

| id | file:line | fault | status | severity | age |
|---|---|---|---|---|---|
| D1 | internal/recycle.ts:31 (isVec) | A typed array other than Float64Array as a parameter gives a wrong number, NaN, or no return; as `x` with a vector parameter it gives nested arrays | confirmed | medium | older; 1.49.2 repaired the typed `x` alone |
| D2 | internal/invert.ts:121 with f.ts:184, 284 | `qf` with a very large df1 (from 6e18) and df2 from about 1300 returns the starting value | confirmed | medium | older |
| D3 | summary.ts:227 (and 224) | `distSummary("f")` gives mean NaN for df2 <= 2; the mean is Infinity | confirmed | low | older |
| D4 | summary.ts:507 | `distSummary("nbinom").mode` is the smaller of two equal modes for many ordinary (size, prob) | confirmed | low | older |
| D5 | weibull.ts:127, exponential.ts pexp1 | log lower tail is -Infinity although the log is an ordinary number | confirmed | low | older (R the same, by the code's comment) |
| D6 | smirnov.ts:124 (z) | null or NaN in `z` is taken as a value, no error, no NaN | confirmed | low | older |
| D7 | docs/differences-from-r.md:1370 (D0398) | says the parameters are not recycled; they are since 1.48.0 (D0612) | confirmed | low | older |
| D8 | exponential.ts:90, normal.ts:108, logistic.ts:83, t.ts | small inconsistencies at the ends with rate 0 / Infinity and a negative sd, scale, df | confirmed | low | older |

## Evidence
D1 (hang.mjs, ty.mjs, fin.mjs). The right value is the same call with a plain array.
- pt(2, Int32Array[5,9]) = 0.97724986805 (the normal limit, one number); [5,9] gives [0.94903, 0.96172].
- pnorm([1,2], {mean: Int32Array[0,1]}) = [1, 1]; right [0.84134, 0.84134]. Same with Float32Array.
- pchisq([3.84,5.99], Int32Array[1,2]) = [NaN, NaN]; right [0.94996, 0.94996]. pbinom(3, Int32Array[5,9], .5) = NaN.
- qgamma(0.5, Int32Array[3,10]) did not return in 20 s (killed).
- dbinom(Int32Array[1,2], [5,9], .5) = two Float64Arrays of 2; right [0.15625, 0.0703125].
- rnorm(4, {mean: Int32Array[0,100]}) recycles correctly, so the d/p/q functions differ from the r functions. The types do not allow these arrays; CHANGELOG 1.49.2 lines 85-86 say typed arrays are handled.
- Not concerned: plain arrays, Float64Array, null elements.

D2 (t3-t7.mjs, t7.py).
- qf(0.95, 1e21, 1e5) = 0.9007199254740991. pf there is about 1e-125 (upper tail 1).
- Right: 1.0073989638049496. mpmath quadrature of the F density gives the upper tail 0.0499999999999973 at that point. qf(0.95, Infinity, 1e5) gives it, and pf(1.0074, 1e21, 1e5) is right as well: only the search fails.
- Every p >= 0.5 tried gives the same 0.9007. 1.49.1 gives the same.
- Smallest failing on a grid (df1 1e17..1e25, df2 10..1e9; 560 of 38880 calls wrong): df1 = 6.3e18 with df2 = 3162, df1 = 7.9e18 with df2 = 1259 (qf(0.05) = 1.435 for 0.938).
- Reason (from reading, consistent with the numbers): the guess is made from 1 - y with y next to 1, so it is quantized. From a point where F is 1 the Newton step in log x is about 1e121; `next >= hi` does not stop it as hi is Infinity, and 200 bisections do not come back. The best point so far, the start, is returned without a warning.
- With df1 AND df2 above about 1e20, qf and pf also disagree (fh.mjs, th.mjs); pf itself may be off there. No use for a person.

D3. distSummary("f", {df1: 3, df2: 2}).mean = NaN. F > 0, and the partial integrals of x f(x) up to 10^k are 1.59, 3.75, 6.03, 8.34 ... 17.55 (k = 1..8), rising by log 10 each: the integral diverges to Infinity. The rule of D0425 ("an infinite one Infinity") gives Infinity, and invgamma(1) and pareto(1) do. Also df2 = Infinity gives NaN for all, though pf/qf accept it (chi-square/df1) and "t" has df = Infinity; the same for nbinom with size = Infinity.

D4. distSummary("nbinom", {size: 3, prob: 0.4}).mode = 2. dnbinom(2) = dnbinom(3) = 0.13824, and D0425 and the TSDoc say the larger (3). Also (16, .05), (11, .2), (12, .55), (7, .4). The code decides on the exact binary value of prob, "binom" on the rounded product: Over size 1..20 and prob .05(.05).95 nbinom gives the smaller mode in 76 of 380; binom in 0 of 1140 (size 1..60) (md.mjs).

D5. pweibull(1e-5, 1000, {logP: true}) = -Infinity; right 1000 log(1e-5) = -11512.925. pweibull(1e-200, 2, {logP: true}) = -Infinity; right -921.03. qweibull(-11512.925, 1000, {logP: true}) = 1e-5 and dweibull(log) = -11494.5 are right, and pgamma and pkumar give finite values for the same. pexp(1e-320, {rate: 1e-300, logP: true}) likewise. Not in the differences file.

D6. psmirnov(0.4, [2,3], {z: [1,1,null,3,4]}) = 0.2, z with three NaN = 0.1: a number from data with missing values. (The z = [1,1,2,3,4] value is 0.2 too.)

D8. qexp(1, {rate: Infinity}) NaN (0 at every other p); pexp(Infinity, {rate: 0}) NaN (pgamma 1); qnorm(0, {sd: -1}), qlogis(0, {scale: -1}), qt(0, -1) = -Infinity where qgamma, qbeta, qf give NaN.

## Read and tested without a fault
- Read (code; doc comments skipped): all 27 files of the part, internal/{recycle, vectorize, dpq, discrete, integer, invert, tails, ddexp}. The diff: every hunk by its changed lines (nearly all naNumbers -> naVectorized and the null handling; hugeDf1 and the qf start in f.ts; the kumar moments).
- d, p (4 forms), q (4 forms) against mpmath, 60 digits: 23 distributions, 40 random cases each in ordinary ranges and 40 to 60 in wide ones, 150 for the discrete ones: 1e-12 or better. (pgamma with shape 9e7 at a tail of 1e-123: 1e-11, from the rounding of x / scale. The log of punif near 1 is as R's, stated in the code.)
- Large parameters to 1e15 (gamma, pois, beta, binom, f, t) against quadrature: 2e-12.
- Discrete quantiles: smallest-integer rule for binom, pois, nbinom, hyper (1500 cases to 1e15); signrank to n = 100 and wilcox to 50 x 50, 3 x 80 against exact integer counts, all tails, round trips, non-integer x.
- psmirnov / qsmirnov against full enumeration with and without ties, three alternatives; the limit form; the simulation.
- Continuous quantiles: round trip over very wide parameters, both tails, log.p (18 distributions, up to 900 each).
- Edge table: 60 parameter sets with 0, 1, Infinity, invalid values, ends of the support; identical with 1.49.1.
- Recycling: all 75 d/p/q functions, each element against the scalar call, lowerTail, logP, log, null elements, empty input.
- distSummary: numerical moments for all but cauchy and arcsine; kumar (220 pairs, a from 2e-4 to 1e4) and weibull against 400-digit moments: 1e-11.

## Not reached
- special/ (incbet, igam, loader) only through the functions; rsmirnov only through the simulation; psmirnovTails not read.
- hyper with mpmath only to supports of 5000; large hyper only for consistency.
- pf with both df above 1e20.
- 49 mpmath cases were left out as too slow.
