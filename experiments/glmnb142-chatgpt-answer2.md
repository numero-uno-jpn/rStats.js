# The outside reader's second answer: theta.ml, theta.md and theta.mm with a glm fit and at their ends (2026-12-10)

The request: `glmnb142-chatgpt-request2.md` (sent by the user to ChatGPT, which read MASS 7.3-66, its documentation and
ChangeLog). The answer came back in words and formulas. Clean-room check: no code, no quotation of the source, no
internal names (only the public functions and arguments). Below is a condensed record of each claim, and after each
what R's output says (`glmnb142-probe6.R` / `.txt`, session 73). **Nothing of it changes rStats.js's method**; it
explains the differences from R and is the material of the reports to MASS (sent by the user).

1. **A fit in place of the data.** theta.ml, theta.md and theta.mm take a fit (an object of class lm) as the first
   argument: the responses (or the fitted values plus the residuals when the fit has none) and the fitted values; the
   weights are the argument `weights`, all 1 when omitted (the fit's prior weights are not taken); `n` is the sum of
   the weights; theta.md and theta.mm take dfr from the fit's residual degrees of freedom. The documentation calls the
   weights case weights, all 1 by default, and its weighted examples pass the weights explicitly. glm.nb passes the
   prior weights and their sum to theta.ml itself. The reader's judgement: probably an oversight (the special case for
   a fit takes everything but the weights). **Checked (probe 6, A):** theta.ml(fit) = theta.ml(y, mu) with weights 1
   (0.29896), not 0.26412 with weights w; the same for theta.md and theta.mm; glm.nb's theta 0.264773 is theta.ml at
   its fit with weights w (0.264773), and theta.ml applied to the glm.nb fit itself gives another value (0.294826).
2. **theta.md.** Start sum w / sum w (y/mu - 1)^2; Newton on D(theta) = dfr with
   D = 2 sum w [y log(max(1, y)/mu) - (y + theta) log((y + theta)/(mu + theta))] and
   D' = 2 sum w [(y - mu)/(mu + theta) - log((y + theta)/(mu + theta))]; stops when the absolute step is at most `eps`
   or at `limit`; the absolute value of theta is taken at the start of each step, and a negative result is truncated
   at 0 with the warning. With no root (D at the Poisson limit below dfr) the steps go up, to infinity: 0 is not a
   result of the method itself (the reader's guess: rounding at large theta). **Checked (probe 6, B):** the path
   1.488, 7.33, 30.9, 215, 6658, 5.8e6, 4.4e12, then 0 / 4e15 / 0 ... (the signs of D - dfr and D' lost in the
   rounding at theta near 1e12); my computation of the reader's steps gives 7.334685461356511, 30.85926799179453,
   214.88637845574866, 6657.690061865674 against R's 7.3346854613565124, 30.859267991794574, 214.8863784557735,
   6657.6900618710742.
3. **theta.ml.** The same start (with `n`), Newton steps theta + S/I with the score and observed information of the
   first answer; the absolute value at the start of each step, 0 with the warning at the end if negative; no check of
   the likelihood, no halving, no guard of the information. A step past the maximum is kept. The reader could not
   trace the path to 3.356e8 without the iterates. **Checked (probe 6, C):** the 4-row fit's path: start 1.7975, then
   -5.406 (R with limit = 2: 0, "estimate truncated at zero"), then 11.2306, 19.879, 32.968, 52.713, ... growing by
   1.5 each step towards the Poisson limit (a second maximum: the likelihood has its inner maximum at 0.904, a minimum
   beyond it and rises again to the limit); my computation of the reader's steps agrees to 1e-14 (11.230580459639622
   against R's 11.230580459639555). The stop at 3.356e8 without a warning: the step, about theta/2 there, cannot be
   below eps = 1e-12, so the computed score must have become 0 in its rounding (not traced further). **New:**
   `theta.ml(fit, limit = 1)` is an error, "object 'i' not found".
4. **Reports found.** None for A, B or C (Bugzilla, R-devel, Stack Overflow; questions on "iteration limit reached"
   only); no record of the author calling them intended; not changed in 7.3-66's ChangeLog. Confidence: A medium to
   high, B high, C medium.
5. **Worth reporting.** C first (a fit far below the maximum with no warning), A second (a clear inconsistency with
   glm.nb and the weighted examples), B after its numerical path is settled (now settled by probe 6: rounding at
   1e12). The limit = 1 error is a fourth, small item.
