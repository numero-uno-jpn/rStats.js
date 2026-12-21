# The outside reader's answer on theta.ml's and glm.nb's stopping (2026-12-10)

The request: `glmnb142-chatgpt-request.md` (sent by the user to ChatGPT, which read MASS 7.3-66). The answer came back
in words and formulas. Clean-room check: no code, no quotation of the source, no internal names (only the public
arguments `eps`, `limit`, `n`, `weights`, `init.theta`, `control`'s `epsilon` and `maxit`). Below is a condensed record
of each claim (the full text is long; nothing is left out that was used), and after each what R's output says
(`glmnb142-probe3.R` / `.txt`). **Nothing of it changes rStats.js's method** (the root of the score to rounding); it
explains the differences from R.

1. **theta.ml.** Start n / sum w (y/mu - 1)^2; Newton steps theta + score/information with the observed information
   sum w (-trigamma(y+t) + trigamma(t) - 1/t + 2/(mu+t) - (y+t)/(mu+t)^2); stops when the absolute step is at most
   `eps` (default the fourth root of the machine epsilon, 1.22e-4) or after `limit` - 1 steps (default limit 10); the
   SE uses the information before the last step; `n` enters the start only.
   **R: confirmed bit for bit** (theta and SE on quine, `limit = 3`, `n = 50`, weights). One thing the answer did not
   say, found by the run: where a step lands on a negative theta the iteration goes on from its absolute value (a
   guess after the first run gave NaN; with it the path on the zeros data is R's 776.21653540982084 exactly).
2. **glm.nb.** Calls theta.ml with its default `eps` and `limit = control$maxit`: `control$epsilon` does not reach the
   estimate of theta. The alternation stops when |L_old - L_new| / sqrt(2 max(1, df.residual)) + |theta_old -
   theta_new| <= epsilon.
   **R: the first part confirmed** (4 below). The alternation written from this account did not reproduce glm.nb's
   default result to the last digits (theta 1.14735612654 against 1.14735610264); not pursued, rStats.js does not
   imitate it.
3. **The relative 8e-8 at counts times 1e6**: within what the stopping rule allows; rounding of large terms named as
   another possible cause; not decided by the reader.
   **R: decided.** At glm.nb's own fitted means `theta.ml(eps = 1e-14)` gives 0.4391289682164442 (rStats.js
   0.43912896824204883, 6e-11 apart), `theta.ml` with its default gives glm.nb's 0.43912893258800123 exactly, and the
   Newton step left there is 3.56e-8. The difference is R's default `eps`.
4. **twologlik** = 2 sum w (lgamma(theta+y) - lgamma(theta) - lgamma(y+1) + theta log theta + y log(mu + [y = 0]) -
   (theta+y) log(theta+mu)); rounding of the order of 1e-6 to 1e-5 expected for counts near 1e7.
   **R: confirmed exactly** on quine and on counts times 1e6 (-5049.3143148336594). The sum of log dnbinom at the same
   theta and means is -5049.3143164461417 (rStats.js's -5049.314316446139 at its theta): R's twologlik is 1.6e-6 off
   by the rounding of that formula, and the likelihood by dnbinom is higher at rStats.js's theta than at R's.
5. **Many zeros.** (a) Newton without safeguards (no check of the likelihood, no damping, no bracket); far from the
   root the step is of the order of theta. **R**: the path is 0.245 (beyond the root 0.108), -0.352 taken as 0.352,
   36.9, 59.5, ..., 776.2 at the limit. (The answer took 344446 for the start; it is glm.nb's result.)
   (b) No record of a report or a fix found in MASS's ChangeLog (7.3-65, 7.3-66), R's Bugzilla or R-devel; a Stack
   Overflow question of 2024 (78233372) shows "iteration limit reached" on a data set. Confidence low: not a known
   official bug. (c) theta.md is a Newton iteration on deviance = dfr; a negative result is set to 0 with the warning
   (a boundary rule, not an estimate). Not checked in R beyond probe 2 (0 with the warning under underdispersion).
