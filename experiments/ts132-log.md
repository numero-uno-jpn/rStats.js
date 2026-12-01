# 1.32.0 (time series: spectra, kernels, state space, simulation): the record of the trial and error

Preliminary research (2026-12-01). Clean room: R's help pages (read as text with `tools::Rd2txt` on `tools::Rd_db("stats")`: fft,
nextn, convolve, spec.pgram, spec.taper, spec.ar, spectrum, cpgram, kernel, kernapply, StructTS, KalmanLike (with
makeARIMA), tsSmooth, tsdiag, arima.sim, ARMAacf, ARMAtoMA, acf2AR, bandwidth), books and papers as I know them, and the
**output** of exported functions on inputs designed for the question. Nobody read R's source. Every script was checked by
`scripts/r-experiment-check.mjs` and run with `sh experiments/rx.sh <name>` on R 4.6.2 x86_64. Details of the method
are in each section; `ts132-*.json` hold the full-precision numbers.

Things to know about how the work went (honest list):

- The checker rejected scripts several times (false positives, rewritten, never bypassed): `ns` (a function of splines) as a
  variable name, the strings "filter", "ar" and "mle" (they name functions: `type = "f"`, `method = "a"`, `"ml"` partial
  matches instead), `out$Inf` (a syntax error, not the checker), and the element name `m` of a list (`k$m`, `[["m"]]`):
  `ts132-kernel.R` takes m as `length(k$coef) - 1`, and `ts132-kalman1.R` onward name the model element `mod`.
- Two cases where my own formulas came from memory of the *behaviour* (not code) and were then checked against output:
  the cpgram band (1.358 / (sqrt(m) + 0.12 + 0.11 / sqrt(m)), Stephens' modification of the Kolmogorov-Smirnov
  critical value) and the taper corrections of spec.pgram (Bloomfield 1976: u2 = 1 - 5/8 p', u4 = 1 - 93/128 p'). Both
  were tested as candidates against R's output to 1e-16, not taken on trust.
- One borderline method: the numbers cpgram and tsdiag draw were read from the **recorded plot** (`pdf(NULL)`,
  `dev.control("enable")`, `recordPlot()`, then only the numeric and character arguments of the drawing calls are
  collected; functions are never touched). This shows the values passed to the graphics primitives, i.e. output,
  not code, but it is the closest to the line, so I flag it (final report, clean-room doubts).
- An accident: to stop my own hung container I once ran `docker ps -q --filter ancestor=rstats-oracle-amd64:4.6.2 | xargs docker stop`,
  which stopped **every** container of that image, including another session's experiment (`rest133-...`). It has to
  be re-run by that session. Afterwards I stopped only containers whose command contains `ts132`.

## 1. fft, mvfft, nextn, convolve (ts132-fft.R, ts132-fftbig.R)

First attempt (all in one script, with `nextn(1e15)`, `nextn(2^53 + 1)`, `fft` of 100003 and a timing of 200003 and
400009): ran more than ten minutes, killed. Cause: `nextn` of huge numbers and R's quadratic fft for primes. Split:
the big nextn calls were dropped (nothing learned: R's nextn on 1e15 does not return in minutes), the prime timings
went to `ts132-fftbig.R`.

- fft: `y[h] = sum z[k] exp(-2 pi i (k-1)(h-1)/n)`; inverse uses `+` and is not divided by n; real input gives complex
  output (class complex always); length 0 gives an empty vector, length 1 is the identity; names are kept; a matrix or
  array gives the multivariate transform (all dimensions), `mvfft` only the columns; `mvfft` of a vector errors
  ("vector-valued (multivariate) series required"); a matrix with 0 rows gives dim (0, 3); one row is the identity.
- A character input errors ("non-numeric argument"); logical is accepted. NA in a real input: every output is NA
  (the real parts all NA, imaginary part NA except the first); Inf gives the Inf / -Inf pattern (`fft(c(1, Inf, 3, 4))`
  gives re (Inf, -2, -Inf, -2), im (0, -Inf, 0, Inf)). 1e308 data overflows to Inf/NaN (no scaling); 1e-320 is exact.
- **Accuracy and time for primes** (reference: a direct DFT with exactly reduced angles `(k h) mod n` through `cospi`/`sinpi`, summed in
  long double by `sum`; 20 or 12 random frequencies per n): relative error (max abs error over the norm of z) grows
  from 3e-16 (n = 4) to 8e-16 (13), 1.3e-15 (49, 97), 1.6e-15 (509), **8e-15 (1009), 7e-15 (2003), 9.4e-14 (4093), 1.2e-13 (7919),
  6.7e-14 (10007), 2.7e-13 (20011), 5.1e-13 (30011), 3.0e-13 (50021), 3.5e-13 (65537), 2.4e-13 (100003)**. Powers of 2 stay at
  1e-15 up to 32768 (1.8e-15), and 2^10 * 3 * 5 * 7 = 107520 gives 1.7e-15. Composites with a large prime factor (20014 = 2 * 10007: 9.4e-14;
  23757 = 3 * 7919: 1.2e-13; 20465 = 5 * 4093: 9.8e-14; 4036: 1.5e-14; 10403 = 101 * 103: 2.4e-14). Round trip `fft(fft(z), TRUE)/n`
  similar (max abs 6e-12 at 20011).
  Time is quadratic in the prime: 4093: 0.24 s, 10007: 1.5 s, 20011: 5.8 s, 30011: 13.6 s, 50021: 37 s, 65537: 64 s,
  100003: 149 s (help page: "may take a long time ... and a large amount of memory"). So R's accuracy for large primes
  is ~1e-13 relative, **not** machine precision, and the time grows as n^2.
- exact cases: the DFT of an impulse (prime n = 10007) is exactly 1 + 0i everywhere; of a constant it is n at 0 and
  1.6e-10 elsewhere (not exactly 0); of a cosine at k = 5 (n = 10007): 5003.5 at 5 and n-5, others up to 7e-11.
- nextn: `nextn(1:200)` e.g. 1,2,3,4,5,6,8,8,9,10,12,12,15,...; result type is integer for double input too;
  `nextn(0)` and `nextn(-5)` give 1 (no error); `nextn(10.5)` gives **10** (truncated, smaller than n: an R oddity);
  NA_integer_ gives NA, NA (logical) errors "'n' must have typeof(.) "integer" or "double""; empty gives empty;
  factors: `c(2)` powers of 2; `c(2,6)`: `nextn(91, c(2,6))` = 128 (help's own non-coprime caveat; `c(2,3)` gives 96);
  factors 1, 0, -2, NA: "invalid factors"; empty factors: "no factors"; non-integer factor 2.5 is accepted (acts as 2:
  `nextn(91, 2.5)` = 128); duplicates fine; `nextn(599:630)` table is 2 for 600 (n = 599, 600), 25 for 625... ("2,25,5").
- convolve (all values in the json): `type` partial matched ("c", "o", "f"; "x" and "" error `'arg' should be one of ...`).
  **circular**: lengths must be equal ("length mismatch in convolution"); `r[k] = sum_i x[k-m+i] y[i]` (indices cyclic): that is
  the *cross-correlation*, so `convolve(x, y)` is not the usual convolution; `convolve(1:5, c(1,2,0,0,3))` = (20, 11, 17, 23, 19)
  and with `conj = FALSE` (17, 13, 19, 25, 16) (the usual circular convolution). **open**: length n + m - 1, `r[k] = sum x[k-m+i] y[i]`
  (zero padded), so the usual convolution is `convolve(x, rev(y), type = "o")`: `convolve(1:5, c(1,0,-1), "o")` = (-1,-2,-2,-2,-2,4,5),
  with `rev(y)` (1,2,2,2,2,-4,-5), which is the usual convolution; open allows different lengths (n = 3, m = 5 gives 7 values).
  **filter**: the middle of open, length n - m + 1, `sum_i x[j+i-1] y[i]` (a running weighted mean *without* reversing y):
  `convolve(1:6, c(1,1), "f")` = (3,5,7,9,11); `convolve(1:7, c(1,2,3,4), "f")` = (30,40,50,60). **Bug-like corners of filter**:
  with m = 1 it drops the first and last value (`convolve(1:4, 2, "f")` = (4, 6), should be (2,4,6,8)); `convolve(2, 3, "f")`
  returns an empty vector (should be 6); y longer than x gives an empty vector. `convolve(numeric(0), numeric(0))` is empty; `y` empty with open errors "invalid 'times' value".
  NA anywhere makes every value NA; complex input works; names of x are kept; a matrix is accepted as a vector of its elements and the result keeps its dims (`convolve(matrix(1:4,2), matrix(1:4,2))` is a 2x2: (30,22,28,20)).
  The values are fft-based, so exact zeros come out as ~1e-15 (e.g. `convolve(c(0,0,0,100,0,0,0), y)` has -7.7e-15 where 0 is exact).

## 2. kernel, kernapply, df.kernel, bandwidth.kernel (ts132-kernel.R, ts132-kernel2.R)

- `kernel("daniell", m)`: coef (upper half incl. 0) all 1/(2m+1); `"modified.daniell"`: 1/(2m) with the last 1/(4m); names
  "Daniell(m)", "mDaniell(m)", vector m "Daniell(3,3)", "mDaniell(7,5,3)". m = (a, b, ...) is the convolution of the kernels
  (kernapply of the kernels, checked: `kernapply(kernel("daniell", c(2,3)), kernel("daniell", 1))` equals `kernel("daniell", c(2,3,1))`,
  difference 0); the vector m length is irrelevant to the order (`c(2,3)` equals `c(3,2)`, both m = 5). m total = sum of m.
  `kernel("daniell", 0)` = coef 1 (identity), df 2; `kernel("modified.daniell", 0)` errors "coefficients do not add to 1"
  (it would be 0.5; also `c(1, 0)`); `c(0, 2)` and `c(0, 0)` work for daniell. Default m = 2.
- `kernel(coef)`: the upper half is checked: `coef[1] + 2 sum(coef[-1])` must be 1 ("coefficients do not add to 1");
  m is `length(coef) - 1` (the `m` argument is ignored when coef is numeric); name "unknown"; empty gives "'coef' does not have the correct length";
  negative coefficients allowed if they add up (`c(0.6, 0.3, -0.1)`). Names are not partially matched ("dan" errors "unknown named kernel").
  m must be non-negative integers ("'m' must be numeric with non-negative integers"; 2.5, NA, empty, -1 all error).
- **Dirichlet and Fejer** (kernel2, candidate formulas matched to 0 / 3e-17 for 23 cases): with N = 2m + 1, theta_k = 2 pi k / N,
  Dirichlet: `w_k propto sin((r + 1/2) theta_k) / sin(theta_k / 2)` (k = 0: 2r + 1), Fejer: `w_k propto (sin(r theta_k / 2) / sin(theta_k / 2))^2 / r`
  (k = 0: r), each normalised to sum 1 over -m..m. r is a real number (2.5 works, r = 0 gives Daniell for Dirichlet);
  Dirichlet needs r >= 0 ("'r' is less than 0"), Fejer r >= 1 ("'r' is less than 1"); both need m >= 1 ("'m' is less than 1");
  r missing: error "argument "r" is missing, with no default"; vector m: "the condition has length > 1" (not supported).
  Dirichlet coefficients can be negative; the Dirichlet kernel with r an integer >= m has coefficients (1, 4e-17, ...) ~ the identity
  (r = m gives exactly the identity up to 1e-17).
- `[`: `k[i]` for i in -m..m (symmetric); outside the range NA (`k[7]` NA for m = 6); `k[-8:8]` errors (negative mixed with positive, a side effect of the range);
  `kd[0.5]` gives k[0]; print: `Daniell(2,1) ` then `coef[-3] = 0.06667` ... with 5 decimals (width aligned).
- `df.kernel(k) = 2 / sum(k[-m:m]^2)`; `bandwidth.kernel(k) = sqrt(sum((1/12 + i^2) k[i]))`, i = -m..m
  (Bloomfield 1976 with a continuity correction 1/12). Check: Daniell(1): df 6, bw 0.8660254; mDaniell(1): 5.33333, 0.76376;
  handmade (0.4, 0.2, 0.1): sum of squares 0.26, df 7.6923, bw 1.132843 = sqrt(1.2833). A kernel whose sum
  `sum((1/12 + i^2) k[i])` is negative (Dirichlet(2,1), r > ...) gives NaN with the warning "NaNs produced" (the sqrt). Large m: Daniell(1000): df 4002, bw 577.64.
  `df.kernel` of a non-kernel list errors "non-numeric argument to binary operator".
- kernapply: **convolution through fft** (so errors ~1e-15). vector: `r[i] = sum_j k[j] x[i + j]`, length n - 2m
  (non-circular), n with `circular = TRUE` (cyclic); `x` shorter than the kernel (length < 2m + 1) errors "'x' is shorter than kernel 'k'"
  even for `circular = TRUE`, and for length 0 and 1 (m >= 1); m = 0 returns x. ts input: result is a ts whose start moves by m/frequency
  (`ts(x, start = c(2000, 3), freq = 12)` with m = 2: tsp (2000.5, 2001.333, 12)); circular keeps the tsp. Matrix input: each column;
  a ts matrix likewise. NA anywhere gives NA **everywhere** (fft spreads it); Inf gives NaN everywhere. Integer input returns numeric.
  `kernapply(kernel, kernel)` is the convolution kernel (name "unknown"). The circular argument is ignored for kernels.

## 3. spec.pgram, spectrum, spec.taper (ts132-spec1.R, spec2, spec3)

spec1 (options and fields), spec2 (candidate formulas rebuilt in R from `spec.taper`, `fft`, `kernapply`: 3e-16 agreement), spec3
(zero frequency of the cross-spectrum, pad rounding, small and degenerate series, NA, scale).

- **Result fields**: `freq, spec, coh, phase, kernel, df, bandwidth, n.used, orig.n, series, snames, method, taper, pad, detrend, demean`
  (`spec.ar` has `freq, spec, coh, phase, n.used, series, method`). `coh` and `phase` NULL for a single series. `method` "Raw Periodogram" or "Smoothed Periodogram"
  (smoothed whenever a kernel or spans is given, even `kernel("daniell", 0)`). `series` is the deparsed argument ("lh", "y",
  `ts.union(mdeaths, fdeaths)`, "m"); `snames` the column names ("Series 1", "Series 2" if none).
- **Rebuilt exactly** (to 3e-16 relative, many options): x0 = x, detrend (default TRUE): the residuals of the regression on 1, t; else demean (default FALSE): x - mean(x);
  `spec.taper(x, taper)`; zero padded to N; `I_j = |fft(x)_j|^2 / (N0 * frequency(x))` with **N0 the original length**, then divided by
  `u2 = 1 - (5/8) * 2 * taper` (so a unit-variance white noise has spectral value 1/frequency), j = 1..floor(N/2), `freq = j * frequency / N`;
  for N even the last is the Nyquist (0.5 * frequency). Detrend with n = 2 gives 0 spectrum.
- **padded length**: `N = N0 + floor(N0 * pad)` (probe: n = 100, pad = 0.29: 100 * 0.29 = 28.999999999999996 gives 128, not 129,
  so floor of the floating product, not of `N0 * (1 + pad)`); a negative pad is ignored; then `fast = TRUE` (default) takes `nextn(N)`.
  Series `n = 2..40` give n.used 2,3,4,5,6,8,8,9,10,12,12,15,15,15,16,18,18,20,20,24,24,24,24,25,27,27,30,30,30,32,32,36,36,36,36,40,40,40,40.
  `n.used` is N; `orig.n` the original length (68 with `ts.intersect(mdeaths, lag(fdeaths, 4))`).
- **taper**: `spec.taper(x, p)` p in [0, 0.5] ("'p' must be between 0 and 0.5" for -0.1, 0.6, 1); taper = 0.5 is allowed.
- **smoothing**: `spans` (odd integers; even and fractional are floored: `spans = 2` = `spans = 3`: kernel is `kernel("modified.daniell", spans %/% 2)`
  (the m vector); spans = 1 and 0 error "coefficients do not add to 1", -3 "'m' must be numeric with non-negative integers"); `spans` takes **precedence** over `kernel`
  when both given (the kernel was mDaniell(1)). The smoothing is a circular `kernapply` over the **whole** periodogram of length N (frequencies 0..N-1,
  so wrap-around; the periodogram is symmetric), after the value at frequency 0 is replaced (see next) and only j = 1..floor(N/2) are returned.
  A kernel longer than the series errors "'x' is shorter than kernel 'k'" (spans = 51 for n = 48; N counts, so padding allows it).
- **the zero frequency** (designed probe: x = 100 + noise, no demean, no detrend, no taper, spans 3; and spans 5 for n = 47, 40): the value at 0 is replaced by
  `(I_1 + I_{N-1}) / 2` (for a real series equal to I_1; **for the cross-spectrum the average of the complex value at 1 and N-1, i.e. its real part**:
  candidate `I1` for the cross-spectrum differed by up to 0.22 in coherency, `avg` matches to 1e-14).
- **df**: `df = df.kernel(k) / (u4 / u2^2)` with `u2 = 1 - (5/8) 2 taper`, `u4 = 1 - (93/128) 2 taper`; raw: df.kernel is 2 (so 2 for taper 0, 1.79159 for 0.1,
  1.02857 for 0.5); the padding does not enter df. **bandwidth**: `bandwidth.kernel(k) * frequency / N` (raw: sqrt(1/12) * frequency / N, 0.0060141 for n = 48). Both rebuilt to 0 error for 12 combinations.
- **multivariate**: per series the same; `P_ij = f_i conj(f_j) / (N0 frequency u2)` smoothed; `spec` is a matrix (nfreq x nseries); `coh` columns
  `i + (j-1)(j-2)/2` for i < j: `|P_ij|^2 / (Re P_ii Re P_jj)`; `phase = Arg(P_ij)` (check: sign +1 matches, -1 does not); with no smoothing coh = 1 everywhere
  (phase is the phase of the raw cross periodogram). coh for exactly linearly related series = 1, phase 1e-15 (and a lead of one step 0.97-0.997); constant series: coh NaN, phase 0.
  Matrix input from a plain matrix: frequency 1, series name "m", snames "Series 1", "Series 2"; a data frame is accepted (frequency 1).
- **errors**: `na.action = na.fail` default: "missing values in object" (also NaN); `na.omit` removes NA at the ends only
  (internal NA: "time series contains internal NAs"; an NA at the start leaves n.used 48 = nextn(47)); `na.pass` gives all NA; `na.contiguous` takes the longest stretch (n.used 40). Inf: all NaN.
  length 0: "'ts' object must have one or more observations"; length 1: "subscript out of bounds"; length 2 works (freq 0.5 only), 3 gives one frequency 1/3. A character vector:
  error "non-numeric argument to binary operator". A one-column ts matrix gives a warning "longer object length is not a multiple of shorter object length" (R oddity).
  Constant series with the default detrend: spectrum 0 everywhere (df still 1.79); with detrend = FALSE and no demean it is the periodogram of the mean.
  Scale: data x 1e-8, 1e8, 1e150, 1e-150 give exactly the squared scale (ratio 1); 1e160 and 1e200 overflow to Inf (R's `|f|^2`).
  Large n: n = 10007 (prime) fast pads to 10125, nofast keeps 10007 (quadratic fft).
- `spectrum(x, method = "pgram")` is `spec.pgram` (identical output) and `method = "a"` `spec.ar`; `spectrum(lh, method = "x")` errors `'arg' should be one of "pgram", "ar"`.
  The frequency scaling: the spectral density is divided by `frequency(x)` and freq is multiplied (ts with frequency 4: freq to 2, spectrum x 0.25; `deltat = 0.1`: freq to 5, spectrum / 10).

- **Correction (2026-12-01, while implementing):** the padding *does* enter df. R's `pad_df` (spec2) is 1.19439 with pad = 0.5
  (N0 = 48, N = 72) and 1.79159 without: the ratio is exactly N0 / N. So `df = df.kernel(k) / (u4 / u2^2) * N0 / N`; the
  implementation with this factor matches all 43 spec1 cases (padded, `fast` with N0 = 47, ldeaths, two series) to 1e-13.
  The `dfbw` rebuild above used only unpadded cases, which is why the factor went unnoticed.

## 4. spec.ar (ts132-specar.R)

Rebuilt exactly (1e-15): `fit <- ar(x, method, order.max = order, aic = is.null(order))`; `freq = seq(0, 0.5, length.out = n.freq) * frequency(x)`;
`spec = var.pred / |1 - sum_k a_k exp(-2 pi i f k)|^2 / frequency(x)` with f in cycles per observation. **Includes frequency 0** (unlike pgram).
Fields: freq, spec, coh NULL, phase NULL, n.used (length of x), series, method `"AR (3) spectrum "` (trailing space). df and bandwidth are not returned.
n.freq default 500; n.freq = 1 gives (0); n.freq = 2: (0, 0.5); fractional 5.7 gives 6 points (ceiling); n.freq 0: NA; negative: error
"'length.out' must be a non-negative number". `order = 0` is not allowed ("'order.max' must be >= 1"); order = 2.5 gives order 2 (truncated);
order >= n gives "'order.max' must be < 'n.obs'"; order = n - 1 gives Inf. method "burg", "ols", "ml" (or "mle"), "yw" (default "yule-walker"): rebuilt for all (6e-16);
an `ar` object as x (its method and order kept; the n.freq works; `order` ignored with an ar fit). An mts: error "'spec.ar' is not implemented yet". NA: "missing values in object"; `na.omit` works.
n = 1: "'order.max' must be >= 1"; n = 2, 3, 5 chose order 0: flat spectrum = var.pred (e.g. 2 for (1, 3)); constant: "zero-variance series". Scale 1e8: spectrum x 1e16, order same.
Examples: lh order 3, spec at 0 = 0.4824645, at 0.5 = 0.0882147; ldeaths order 10 (freq to 6; spec 31994.79 at 0); sunspot.year order 9; Nile order 2.
The existing `specAr` (forecastUtils.ts) lacks frequency scaling, order, method and the ar-object input.

## 5. cpgram (ts132-cpgram.R, ts132-cpgram2.R)

First attempt: the recorded plot was empty (a `pdf(NULL)` device keeps no display list until `dev.control("enable")`): fixed. Second attempt failed on my extraction code
(the first element of a recorded call is a native-symbol list or a primitive: handled). The plotted values for 21 lengths (2..101), 4 tapers, a frequency 12 and
4 series, NA, trend:

- `cpgram` returns nothing; it draws. Plot data (all rebuilt to 0 error): drop NA anywhere; **demean** (no detrend); `spec.taper(., p = taper)` (default 0.1; the same
  "'p' must be between 0 and 0.5"); `y = |fft|^2 / n`, `y[0] = 0`; `x = (0:(n %/% 2)) * frequency / n`; **if the number of points is even, the last is dropped** (n = 6, 10, 46, 47, 50, 51: n %/% 2 + 1 even);
  `cum = cumsum(y) / sum(y)` where the sum is over the points kept; the plot window is x in (0, frequency/2), y in (0, 1).
- The band: `crit = 1.358 / (sqrt(m) + 0.12 + 0.11 / sqrt(m))`, **m = number of points kept - 1** (0.269368 for lh: 25 points, m = 24); two segments:
  (0, crit) to (xm (1 - crit), 1) and (xm crit, 0) to (xm, 1 - crit) with `xm = frequency / 2`. (For ldeaths: 37 points, band (0,4.6726)-(...), xm = 6.)
- Errors: a matrix "only implemented for univariate time series"; character "'x' must be numeric or complex"; length 1..3 "subscript out of bounds" (n = 2, 3; n = 4 is the smallest);
  constant series: cum all NaN (the plot is empty); a plain vector works (frequency 1); an `ar` fit's residuals work (leading NA dropped).

## 6. StructTS (ts132-structts1..4.R, ts132-prototype-structts.mjs)

**structts1**: fits of Nile (level, trend), log10(UKgas) (level, trend, BSM), log10(JohnsonJohnson) BSM, log(AirPassengers) BSM, lh (level, trend): coefficients, loglik,
loglik0, code, model0 / model (the Kalman model lists Z, a, P, T, V, h, Pn), fitted, residuals. Results (R):
Nile level 1469.14663, 15098.5771, loglik -643.200988 (the classic Durbin-Koopman values); Nile trend (1426.74, 0, 15047.3); UKgas BSM (0, 1.733e-5, 7.137e-4, 3.678e-4), loglik 153.9993;
JJ BSM (1.948e-4, 6.548e-6, 4.138e-4, 2.647e-4); AirPassengers BSM (7.718e-4, 0, 1.397e-3, 0): zero variances are common (it is the boundary of the box).

- **The initial state** (read from `model0`, no code needed): `a0 = (x[1], 0, 0, ...)`; `P0` has **every entry** (also the off-diagonals) equal to `1e6 * var(x) / 100` (a rank-one, singular matrix);
  `Pn = 0`; V and h are the variances (filled into model0 after the fit); T, Z standard (local level T = 1; trend T = [[1, 1], [0, 1]]; BSM adds the seasonal block: state (level, slope, s_t, s_{t-1}, ..., s_{t-f+2}), T row s: -1 ... -1, shifting identity;
  Z = (1, 0, 1, 0, ..., 0); V diagonal (xi, zeta, omega, 0, ...)). Names of coef: level, (slope), (seas), epsilon.
- **Parameterisation and defaults**: the optimiser works on the variances **divided by vx = var(x)/100** with default start 1 for all (`init` = variances, divided by vx; `init = rep(var(x)/100, np)` reproduces the default to the last digit, checked on 8 fits),
  bounds [0, Inf), `optim(method = "L-BFGS-B")` with R's defaults (numerical gradient ndeps 1e-3, factr 1e7, lmm 5, pgtol 0), the objective
  `0.5 * (sum log F_t + sum v_t^2 / F_t) / N` over the observed values, **filter predicting before every observation including the first** (`a <- T a`, `P <- T P T' + V`). Final `coef = optimum * vx`.
- **loglik** (rebuilt to 1e-9 for 7 cases, structts2 and 3): `loglik = -0.5 * (n / N) * (S1 + S2) - 0.5 * N * log(2 pi)` with n the length of the series, N the number of non-missing values,
  S1 = sum log F, S2 = sum v^2/F over the observed; `loglik0 = loglik + ...` = `-0.5 (n / N)(S1 + S2) + n log(2 pi)` (the constant "used prior to R 3.0.0", check: 1.5 n log 2pi - 0.5 (n - N) log 2pi difference). Without NA this is
  the Gaussian log-likelihood with the first observation (whose v is 0) counted. **With NA the n/N factor inflates the likelihood** (e.g. Nile with 3 NA: -642.118, the true Gaussian value is -625.528 with the same filter): a candidate difference; the optimum is the same up to the optimiser's path.
- **residuals** = the standardised innovations `v_t / sqrt(F_t)` (first is 0), NA at missing; **fitted**: the contemporaneous filtered states (level, slope, seas; columns named after the model; for BSM only the first three state elements); both equal `KalmanRun(y, model0, nit = -1)`
  (resid 0, states 0 difference). `model` is the filtered final state (a, P) and Pn the predicted one.
- **Reproduction** (ts132-prototype-structts.mjs, rStats.js's own `optim` with the filter above, no tuning): Nile level (1469.14664, 15098.5771) vs R (1469.14663, 15098.5771), loglik -643.2009875 vs -643.200988; UKgas trend (0, 2.9353579e-6, 0.030312393) vs (0, 2.93535792e-6, 0.0303123929)
  (code 52 where R gave 0); UKgas BSM (0, 1.7330045e-5, 7.136929e-4, 3.677972e-4) vs (0, 1.73300294e-5, 7.13694025e-4, 3.67797589e-4) (relative 1e-6); JJ BSM within 1e-6; AirPassengers BSM (7.7184994e-4, 0, 1.3969075e-3, 0) vs (7.71849925e-4, 0, 1.39690646e-3, 0).
  So R's path (and its stopping) is reproduced to about 1e-6 relative (differences are summation order), because rStats.js's L-BFGS-B port is the same algorithm.
- **structts4: sensitivity** (all in the json). (a) different starts converge to *the same likelihood but not the same coef*: Nile level `init = var(x)` gives (1469.17, 15098.52), `init = 1` (1469.21, 15098.54) vs the default (1469.147, 15098.577): the optimiser stops at relative tolerance 1e7 eps: coef agree to about 4 digits, loglik to 6. Only the default start reproduces R's digits.
  (b) 25 random starts (log-uniform from var(x) 1e-6 to 10): Nile level 25 of 25 at -643.201; lh level, lh trend 25 of 25; Nile trend 21 of 25 at -645.807, 4 others at -645.815, -645.818, -657.74 (code 52), -670.48; UKgas trend: 10 at 20.692, 9 at 20.693-20.694 (some code 52), others 13.04, 1.92, 8.94;
  **UKgas BSM: 14 of 20 at 153.999, the others 4.9, -21, -40.8, -61.8, -91.4, -96.2** (six local optima, several reported code 0); JJ BSM 11 different values (128.045 ... -11.09; 2 starts failed with "L-BFGS-B needs finite values of 'fn'"); AirPassengers BSM: 10 of 15 at 162.709, 146.15, 71.0, 71.2, -142.7 (code 52), 1 failure. So StructTS is multimodal and start dependent; only R's default start gives R's answer.
  (c) scale: x * s: coef * s^2 (4 digits: 1469.1466 vs 1469.1466 ... exact to 1e-7), loglik = loglik(x) - n log s (checked 1e-8 to 1e8; JJ). Shift: coef equal to ~1e-7 (1e6 shift changes the 6th digit of coef: the loglik is identical). x * 1e150 errors "L-BFGS-B needs finite values of 'fn'"; x * 1e-150 gives coef 2.9e-298 (loglik 33473).
  (d) `fixed`: NA entries are free; `fixed = c(NA, 15000)` for Nile gives (1493.93, 15000) loglik -643.2015; all fixed: "all parameters were fixed" (also when the length is wrong: `fixed = c(1500)` is recycled? gives this error, `c(1, 2, 3)` too: **R does not check the length**); `NaN` counts as NA; negative or Inf: "L-BFGS-B needs finite values of 'fn'";
  the docs example `fixed = c(0.1, 0.001, NA, NA)` gives (0.1, 0.001, 3.01e-4, 0), loglik 1.8617; `init` with fixed: entries for the free ones only? (init of length 2 with one fixed is accepted, the first element is used as the free start's source: result (1493.94, 15000)): R takes `init[mask]`.
  (e) `init` of wrong length: "non-finite value supplied by optim"; negative init: works (converges to the same); `init = c(0, 0)`: stays at (0, 0), loglik -100091.9, code 0 (degenerate, nothing flagged); NA, Inf: "non-finite value supplied by optim".
  (f) `optim.control`: maxit 1 / 3 give code 1 with the warning "possible convergence problem: 'optim' gave code = 1 and message 'NEW_X'" (the fit is returned: coef (510.9, 646.9)); factr 1e12 (1434.8, 14751.9), factr 10 code 52 with the warning "... code = 52 and message 'ERROR: ABNORMAL_TERMINATION_IN_LNSRCH'"; pgtol, lmm, ndeps, parscale, fnscale all pass through to optim.
  (g) small series: n = 1 error "L-BFGS-B needs finite values of 'fn'"; level n = 2: (0.807, 1.596); n = 3, 4, 5, 7 give variance 0 for the level; trend n = 8 code 52. BSM n = 4 .. 12 with frequency 4 all run (mostly (0, 0, 0, s)); frequency 2 and 7 work; frequency 1 or 1.5: BSM errors
  ("frequency must be a positive integer >= 2 for BSM" for 1; "subscript out of bounds" for 1.5). Constant series, zeros, Inf: "L-BFGS-B needs finite values of 'fn'" (var 0 -> vx 0); linear 1:30 level (1.0000004, 0); 1:30 trend error. NA first value: error "the first value of the time series must not be missing" (an all-NA series too);
  NA elsewhere fine; matrix: "only implemented for univariate time series"; character: "'x' must be numeric"; empty ts: "'ts' object must have one or more observations"; plain vector and integer input work; `type` partial matching ("lev", "tr", "B"); bad type: `'arg' should be one of "level", "trend", "BSM"`; default type: BSM if frequency > 1 else trend.
  White noise: level (5.6e-5, 0.945); random walk: (0.9085, 0).
- Time of a fit: Nile level 22 function evaluations; UKgas BSM 30; AirPassengers BSM 28 (each evaluation one Kalman pass over the series with a 13-state matrix).

## 7. Kalman filter functions (ts132-kalman1..7.R)

Plan: rebuild KalmanLike / KalmanRun / KalmanSmooth / KalmanForecast with a plain textbook filter written in R and compare.

- First attempt (`kalman1`): my filter predicted before the first observation and used `Pn` wrongly for `makeARIMA` models (S1 = 0 because F is 1): the comparison was useless for ARMA models. Second (`kalman2`): for observation l = 0, 1, ...: predict (`a <- T a`, `Pn <- T P T' + V`) only when `l > nit`, otherwise use the model's `a` and `Pn` as they are:
  matches `KalmanLike(y, mod, nit = 0)` to 1e-15 for ARMA, ARIMA (1e-11, the diffuse part), StructTS models (level, trend, BSM, with NA), with `Lik = 0.5 (log(ssq/nu) + sumlog/nu)`, `s2 = ssq/nu`, nu the number of observed values, **no threshold on F** (the thr = 1e4 variant fails for diffuse models; arima's own code in R skips F > 1e4 but KalmanLike does not).
- `KalmanRun`: `values = c(Lik, s2)` (the same as KalmanLike), `resid = v_t / sqrt(F_t)` (standardised innovations; NA at missing values), `states` = the filtered state after each update (a n x p matrix; for a missing value the predicted state).
  `update = TRUE`: the result gets an attribute `mod` with the final `a`, `P` (filtered), `Pn` (predicted at the last step); the model fields `phi, theta, Delta, Z, a, P, T, V, h, Pn` are kept; continuing the filter from the updated model with `nit = -1` reproduces the rest of the series (`like_update_continue`: not the same total likelihood, it is a new Lik / s2 for the second part).
- **nit**: `nit = -1` predicts at every step including the first (StructTS's convention: its `loglik`, `residuals`, `fitted` and `tsSmooth` are exactly `KalmanLike / KalmanRun / KalmanSmooth(y, model0, nit = -1)`); `nit = 0` uses Pn at the first step (arima's convention: Pn is the stationary covariance).
  **nit >= 1 is not understood** (kalman3: brute force over which of the first 4 steps skip the prediction and whether the model's Pn or an updated P is used: no subset matches; kalman4: the likelihood restricted to a subset of the observations: no match). `nit` larger than n is accepted and gives (0.0743, 0.512) for the probe; nothing needs nit > 0 (arima, StructTS, tsSmooth use -1 and 0), so it is proposed as unsupported.
- `KalmanSmooth(y, mod, nit)`: `smooth` (n x p), `var` (n x p x p); matches a Durbin-Koopman (2001) fixed-interval smoother (backward recursion) to 1e-13 (nit = 0 for ARMA models: smooth 0 difference, var 1e-18; level / trend / BSM with `nit = 0` 4e-16 to 6e-18). `nit = -1` for StructTS's model0: tsSmooth is exactly this.
  With nit = 0 the first state is known exactly (variance 0) for StructTS models (Pn = 0). length 1: smooth = y. NA values interpolated (variances grow). (My second backward-recursion script `kalman6` has a bug in the predicted-form L for the nit = -1 case, so only nit = 0 was verified against it for multi-state models; for nit = -1 the check is tsSmooth = KalmanSmooth(nit = -1) = the textbook filtered/smoothed values from the equivalence of filter and smoother, an implementation-time test.)
- `tsSmooth(StructTS fit)`: a ts (class mts for several columns) with columns level (, slope, sea), the smoothed states **of model0 with nit = -1**; BSM: the first three states only. An `Arima` object: error "no applicable method for 'tsSmooth' applied to an object of class "Arima"". Check: level + sea = the data minus the smoothed observation noise (max 0.048 in UKgas, not exact: epsilon is not 0).
- `KalmanForecast(n.ahead, mod, update)`: `pred = Z a_{t+k}`, `var = Z P_{t+k|t} Z' + h` (unscaled: multiply by s2 / sigma2) from the model's *filtered* `a`, `P` (the model after arima / StructTS ends): matches a textbook extrapolation to 1e-16 for arima(1,0,1), seasonal ARIMA (0,1,1)(0,1,1) (27 states: pred and se equal `predict()` exactly) and StructTS BSM / level.
  `n.ahead` default 10; 0 gives empty vectors; -1 and NA: "negative length vectors are not allowed"; 2.7 gives 2. `update = TRUE` returns attribute `mod` with a, P, Pn advanced by n.ahead steps (a = predicted state, P = predicted P, Pn = predicted P at the last step), so chains of forecasts equal one long forecast.
  A hand-made model works (T, Z, h, V, a, P, Pn as plain matrices): all five functions run (kalman7), `h` missing gives NA, missing T, V, Pn error "invalid argument type", wrong Z or `a` sizes are **not checked** (garbage or recycled), a vector for T or P (not matrix) also accepted for 1-state; y empty or all NA: NaN; y with Inf: Inf; character y: "invalid argument type"; negative h or V: NaN Lik.
- **makeARIMA(phi, theta, Delta, kappa = 1e6, SSinit, tol)**: list `phi, theta, Delta, Z, a, P, T, V, h, Pn`: r = max(p, q + 1); `Z = (1, 0, ..., 0, Delta)`; `a` = 0, `P` = 0 (r + d square); `T`: first column phi, superdiagonal 1, then the differencing block (row r: (1, 0.., Delta); shift below); `V = R R'` with R = (1, theta) (padded to r), zero for the differencing states; `h = 0`;
  `Pn` = the stationary covariance of the ARMA block (a fixed point `Pn = T Pn T' + V`: residual 2e-16), `kappa` on the diagonal of the differencing block (1e6 default; `kappa = 100` gives 100) and 0 elsewhere. Examples: AR(0.6): Pn 1.5625 = 1/(1 - 0.36); ARMA(1,1) (0.6, 0.3): (2.265625, 0.3, 0.3, 0.09); ARMA(2,1) (0.5, -0.2; 0.4): (1.8823529, 0.17647, 0.17647, 0.23529).
  `SSinit` "Gardner1980" (default) and "Rossignol2011" agree to 4e-16 for stationary models; for **nonstationary** phi = 1.1 both give Pn = -4.7619 (no check, negative variance), phi = 1 gives Inf; phi = 0.999 gives 500.25; `SSinit = "foo"` is **not checked** (uses the default, no error). Non-invertible MA (theta = 2) is used as given (V = (1, 2; 2, 4)). 14-state seasonal-like model works.
  Existing: `expandArma`, `stationaryCovariance` (arima.ts: closed form + doubling) already compute the Pn part (agree with Gardner's to the checks of 1.20.0); the internal `kalman` there is specialised (ARMA + differencing, F < 1e4 rule) and not exported.

## 8. tsdiag (ts132-tsdiag.R)

For both StructTS and Arima fits (the recorded plot): (1) the **standardised residuals** (StructTS: `fit$residuals`; Arima: `residuals / sqrt(sigma2)`), plotted as spikes at the times; (2) the **ACF of the residuals** (`acf(rs)` default lags: 10 log10(n), for n = 48: 16; for UKgas: 20 lags = 5 years) with the band `+- qnorm(0.975) / sqrt(n)`
(0.2829 for n = 48; the first StructTS residual (0) is included); (3) the Ljung-Box p-values for lags 1..`gof.lag` (default 10): **`Box.test(residuals, lag = i, type = "Ljung-Box", fitdf = 0)$p.value`** (matches for UKgas BSM (0.4768, 0.3270, 0.5060, ...), Nile level, lh arima(1,0,0) (0.3326, 0.6244, 0.2079, ...): fitdf is 0, not the number of fitted coefficients (fitdf = 1 would give 0 at lag 1)).
`gof.lag = 5` gives 5 p-values, 20 gives 20. Other classes (lm, ar): error `no applicable method for 'tsdiag' applied to an object of class "lm"`. The StructTS p-values use all n residuals including the first zero (dropping it changes them: 0.4843 vs 0.4768).

## 9. arima.sim (ts132-arimasim1.R, ts132-arimasim2.R)

Designed probes with explicit `innov` and `start.innov` (impulse vectors), the error text for a too-short `start.innov`, then comparison of the default call after `set.seed` with explicit calls whose draws come from `rnorm` in two candidate orders.

- **n.start** (read from the error "'start.innov' is too short: need K points" with `start.innov = numeric(0)`; checked on 22 models): `n.start = p + q + (p > 0 ? ceiling(6 / log(minroots)) : 0)`, with minroots the smallest modulus of the roots of `1 - a_1 z - ... - a_p z^p`,
  p and q the lengths of the **ar and ma vectors** (order[1] and order[3] for integrated models are only checked, not used): ar 0.5 -> 10; 0.9 -> 58; 0.99 -> 598; 0.9999 -> 59998; ar (0.5, -0.3) -> 12; (0.8, -0.7) -> 36; ar (1.9, -0.9005) -> 1136; ma only: q (1 -> 1, 2 -> 2); ARMA(1,1) (0.6, 0.3) -> 14;
  ar 1e-6 -> 2; `(1,1,0)` with ar 0.7 -> 18; `(0,2,1)` ma 0.4 -> 1; empty model: no burn-in needed.
- **Structure** (impulse responses, n.start = 8 and default): `x <- c(start.innov[1:n.start], innov[1:n])` (the **first** n.start values of start.innov); if q > 0 `x <- filter(x, c(1, ma), sides = 1)` and its first q values (NA) set to 0; if p > 0 `x <- filter(x, ar, method = "recursive")`
  (so the MA part is applied first, then the AR recursion: ARMA(1,1) (0.6, 0.3) has impulse response 1, 0.9, 0.54, ...); the first n.start values are dropped; if d > 0 `diffinv(x, differences = d)` (initial values 0; the output has n + d values, first d are 0:
  `(1,1,0)` ar 0.5 response (0, 1, 1.5, 1.75, ...)). The output is a ts: start 1, length n; with d > 0 and AR/MA the start is 1 (n + d values, tsp (1, n + d)); with no AR/MA and d = 2 the tsp is (-1, n); `(0,1,0)` n = 1: tsp (0, 1) values (0, e). An impulse at start.innov position j > n.start has no effect.
  A longer `start.innov` (300 vs 600) changes nothing. A MA of length 2 with n.start = 8: impulse at position 7 gives 0.3 at output 1, at 8 gives (0.5, 0.3).
- **the random stream** (ts132-arimasim2: seven models, sd = 2, another seed, a uniform `rand.gen` with extra arguments): the default call after `set.seed(s)` equals the explicit call with
  `start.innov = rand.gen(n.start, ...)` drawn **first** and `innov = rand.gen(n, ...)` **second** (difference 0 in all 12 cases; the other order differs by 1.5 to 6.9). So the stream is: n.start draws (burn-in) then n draws; total n.start + n; the state after the call is that after `rnorm(n.start + n)` (checked: `runif(1)` afterwards equals the value after `rnorm(20)` for n = 10, n.start = 10).
  With `innov` supplied the burn-in draws **still consume the stream** (n.start of them); with `start.innov` supplied the n innovations are drawn; an empty model uses n draws and no burn-in; `rand.gen = rt/runif` etc. and `...` (e.g. `sd = 2`, `min`, `max`) are passed to both draws.
  The ma-only case consumes q + n; the integrated case n.start + n (d does not add draws).
- **Errors** (exact text): `'ar' part of model is not stationary` (ar = 1.1, 1 (unit root), c(0.5, 0.6); also with an order whose d > 0); `inconsistent specification of 'ar' order` (order p different from length(ar), also order (1,0,0) without ar, and ar given with p = 0);
  `inconsistent specification of 'ma' order`; `'model$order' must be of length 3`; `'n' must be strictly positive` (0, -1); `n = 5.7` gives 5 values (truncation); `n = NA`: "missing value where TRUE/FALSE needed"; `n = c(5, 6)`: "the condition has length > 1"; `'model' must be list` (a vector or NULL);
  `n.start` too small: `burn-in 'n.start' must be as long as 'ar + ma'` (n.start < p + q; n.start = p + q is allowed; negative too); `'start.innov' is too short: need 20 points` (when n.start = 20 > length); `ar = NA`: "invalid polynomial coefficient"; `ma = NA`: "missing values in 'filter'"; `ar = Inf`: "invalid polynomial coefficient".
  Not errors (R's quirks): a list with misspelled names (`list(phi = 0.5)`) is white noise; an empty list is white noise; a non-invertible MA is simulated as given; an `innov` shorter than n returns NA after its length (no error); a longer one is truncated (the first n used); innov NA propagates (NA for the rest in a recursive filter); `rand.gen` returning n + 1 values is accepted; a ts innov keeps working (tsp (1, n)).
- **Fixtures** (set.seed(42), the default call, in the json): AR(0.7) n = 20: first -4.1194868, -1.5635274, -1.4011078, ...; MA(0.6, -0.3); ARMA(0.6, 0.4); (1,1,0) with ar 0.5 (first values 0, 1.8703552, 5.0921782); AR2 (0.5, -0.3) with sd = 3; white noise n = 10: 1.3709584, -0.5646982, ... (= rnorm(10) with seed 42);
  (0,1,1) ma 0.5; (0,2,2) ma (0.5, 0.2) n = 10; ar 0.99 n = 10 (burn-in 598).

## 10. ARMAacf, ARMAtoMA, acf2AR (ts132-arma.R, ts132-arma2.R, ts132-arma3.R)

First attempt hung (more than three minutes): found by printing each case's name (`message`) to be a **crash of R**: `ARMAacf(0.8, lag.max = 0, pacf = TRUE)` ends with "caught segfault ... memory not mapped" (and R aborts; the container then
stays up). Recorded in `ts132-arma3.R` (expected: no json). The case was removed from `ts132-arma.R`; the neighbouring `lag.max = 1, pacf = TRUE` (0.8) works.

- **ARMAacf(ar, ma, lag.max, pacf)**: default `lag.max = max(p, q + 1)` (AR(1) 0.8 gives (1, 0.8); MA(1) gives (1, 0.4, 0); AR(3) gives 4 values); names "0", "1", ... for the acf; **no names for pacf** (the help says named by lags); the acf is `rho(0) = 1, rho(1), ...`, the pacf starts at lag 1 (`lag.max` values).
  Values: B&D example (1, -0.25; 1): (1, 0.875, 0.625, 0.40625, ...) = 2^-n (32/3 + 8 n)/(32/3); its pacf (0.875, -0.6, 0.375, -0.2727, ...). AR(2) (0.5, -0.3): (1, 0.3846, -0.1077, ...), its pacf (0.3846, -0.3, 0, ... with 1e-17 noise);
  MA(1) pacf (0.4, -0.1905, 0.0941, ...) (ma = 0.5; and the non-invertible theta = 2 gives the *same* values as 0.5: rho1 = theta/(1+theta^2)). Seasonal AR (lag 12 coefficient 0.7): (1, 0 ..., 0.7 at 12, 0, 0). MA longer than AR: (0.3; 0.5, 0.4, 0.3, 0.2) default lags 5: 6 values.
  **No stationarity check**: `ARMAacf(1.1, lag.max = 3)` = (1, 1.1, 1.21, 1.331) (the formal solution, > 1), `ARMAacf(1)` = all 1, `ARMAacf(Inf)` = (1, Inf, ...); a character ar is returned as is (garbage). Empty model: "empty model supplied" (also for pacf). NA: "missing values in 'filter'".
  `lag.max = 0` for AR(3): returns **two** values with names ("0", NA) (c(1, rho1)); `lag.max = 1` fine; `lag.max = -1`: "only 0's may be mixed with negative subscripts"; `lag.max = NA`: "missing value where TRUE/FALSE needed"; 4.7 gives lags 0..4 (floor). `lag.max = 2000` works (value at 2000: 3e-92 for (0.9, 0.2)).
  Double root (1.8, -0.81) and near unit (1.99, -0.9901) work (0.99995 ...).
- **ARMAtoMA(ar, ma, lag.max)**: psi_1..psi_lag.max (the psi_0 = 1 is not returned): B&D (1, -0.25; 1): 2, 1.75, 1.25, ... = (1 + 3n) 2^-n for n = 1; no names; AR(1) 0.5: 0.5^k; MA(2): (0.5, 0.3, 0, 0, ...); empty model: zeros; `lag.max` missing: error "argument "lag.max" is missing, with no default"; `lag.max = 0` and negative: "invalid value of lag.max"; NA likewise; a vector lag.max uses the first
  (c(3, 4) gives 3 values); fractional 3.9 gives 3; nonstationary (1.2) grows (1.2^k: no check), (1) all 1; ar NA gives NA; big: 5000 values fine (1.99e-229 for (0.9, 0.2)), explosive 1.5^2000 = Inf.
- **acf2AR(acf)**: a lower-triangular matrix of the AR(1)..AR(p) Yule-Walker coefficients for p = 1..length(acf) - 1, row names "ar(1)", ..., column names "1".."p" (the n-1 square matrix: for the 3 inputs (A = ARMAacf(c(0.6, 0.3, -0.2))) rows: (0.6923, 0, 0), (0.5625, 0.1875, 0), (0.6, 0.3, -0.2)).
  The diagonal is the pacf (checked to 1e-16 on an ARMA(3,1)). An autocovariance (first value not 1) gives the same as its autocorrelation (acf2AR(c(4, 2, 0.8, 0.1)) rows (0.5), (0.5333, -0.0667), ...: the division by the first value). `acf2AR(1)`: "'acf' must be of length two or more"; length 2: 1 x 1 matrix. **No positive-definiteness check**:
  `acf2AR(c(1, 0.9, 0.1))` gives 0.9, (4.2632, -3.7368): garbage; `acf2AR(c(1, 1.2))` gives 1.2; zero variance (c(0, 0, 0)) NaN; NA: "NA/NaN/Inf in foreign function call (arg 2)"; a matrix argument is flattened; a character: warning "NAs introduced by coercion" and the length error. A ts works.
  Exactness: the entries above the AR order for an AR(1) acf (0.8^k) are 1e-16 (not 0).

## 11. What was not done or not found

- `nit >= 1` of KalmanLike / KalmanRun / KalmanSmooth (sections 7): not found; proposed unsupported.
- tsdiag and cpgram draw: only the numbers (not the plot); the plot itself is out of scope.
- `spec.pgram` of an `mts` with `spans` on each pair for 4+ series: only the generic rule (column order i + (j-1)(j-2)/2) was verified with 3 series.
- StructTS: the optimiser path is reproduced in a prototype to ~1e-6; not yet tested: all 8 datasets with `fixed`, NA data, and the full `fitted` / `residuals` vectors against the prototype (the objective with NA: `n/N` factor included in the prototype's loglik only; the optimiser's objective in the prototype is `/N`, and R's is also `/N` per the loglik rebuild: expected the same path).
- fft in JavaScript for primes: not implemented here (research only); the choices are below.

## 12. The edge cases of every public function (2026-12-01, session 52)

Probes on rStats.js (scales 1e+-8 to 1e+-300, shifts, long series, short and degenerate input, wrong input), then R on
what failed or was unclear (ts132-edge.R):

- **fft**: linear in the scale to 1e+-300 (2^-1060 loses digits as subnormals do); 2^20 values and a prime length 100003
  round-trip to 1e-15 (0.26 s for 100003). A first "Maximum call stack size exceeded" at 2^20 was the probe's own
  Math.max(...array).
- **nextn(1e9 + 7)** failed with "Map maximum size exceeded" (one memo of every candidate): the test is now a search
  over the divisions of each candidate; 1006632960 and 2147483648 for 2^31 - 1, as R.
- **specPgram on 1e6 values** overflowed the call stack (Math.max(...v) over the series): a loop now (0.9 s). The
  spectrum scales by c^2 (1e+-150 exact; 1e+-300 overflows the spectrum itself, as R); a shift or a linear trend of 1e8
  is removed (to the rounding of the shifted data).
- **cpgram** gave NaN for x scaled by 1e300 (the squares of the transform overflowed; the cumulative periodogram is a
  ratio): the centred series is divided by a power of two first. A constant series gives NaN in R and rStats.js (0 / 0).
- **structTS**: R and rStats.js both failed for a series scaled by 1e100 ("L-BFGS-B needs finite values of 'fn'"),
  both returned wrong variances at 1e-100 (0.022 for 0.16) and moved at a shift of 1e12 (R 7 %): the Kalman filter's
  products of variances (P^2) overflow or underflow, although structTS already optimised the variances divided by
  var(x) / 100. **Fixed**: the fit is made on (y - y[0]) / s, s a power of two near y's standard deviation, and mapped
  back (variances s^2, the level shifted, the states s, the log-likelihood -N log s, the models' a, P, Pn, V, h); tsSmooth
  likewise. The variances agree to 1e-9 for 1e+-8 and 1e+-100 and a shift of 1e8. UKgas's trend model now ends with
  code 0, as R (52 before).
- convolve: an empty x with "open" or "filter" was JavaScript's "Invalid array length": now a clear error (R: "invalid
  'times' value").
- Unchanged, as R: kernels (m = 0, m = 1e5), kernapply on a short x (an error), armaAcf near the unit root (lag 2000 to
  1e-12) and its errors, armaToMa of an explosive model (no check, as R), acf2AR of an acf whose first value is not 1
  (R's values), arima.sim of 1e6 values (0.12 s), Kalman functions on scaled series (s2 by c^2).

The checks are test/ts132edge.test.ts.
