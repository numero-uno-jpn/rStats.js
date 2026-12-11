# The outside reader's third answer: MASS's negative binomial deviance for responses between 0 and 1 (2026-12-11)

The request: `glmnb142-chatgpt-request3.md` (sent by the user to ChatGPT, which read MASS 7.3-66, its documentation
and its repository mirror on GitHub). The answer came back in words and formulas. Clean-room check: no code, no
quotation of the source, no internal names (only the public functions `negative.binomial`, `glm.nb`, `dnbinom` and the
component `dev.resids`). Below is a condensed record of each claim, and after each what R's output says
(`glmnb142-probe8.R` / `.txt`).

1. **The formula.** `negative.binomial()`'s `dev.resids` is
   2 w [ y log(max(1, y)/mu) - (y + theta) log((y + theta)/(mu + theta)) ], and glm.nb's deviance is that family's.
   The max(1, y) is presumably there to avoid log(0) at y = 0 (the reader's guess), but it also acts for 0 < y < 1.
   **Checked:** the unit deviance at mu = y is 0.693147 for y = 0.5 (= 2 * 0.5 * log 2), 0.643775 for 0.2, 0.189649
   for 0.9, and 0 for y = 1, 3, 2.5.
2. **Not a deviance there.** With the likelihood extended to non-integer y by gamma functions, the deviance is
   2 w [ y log(y/mu) - (y + theta) log((y + theta)/(mu + theta)) ] (the first term 0 at y = 0), 0 at the saturated
   fit; MASS's is not 0 there for 0 < y < 1 and can be negative. The documentation does not forbid non-integer
   responses; the family's initialisation refuses negative values but does not warn on non-integers; stats'
   `dnbinom` warns and treats them as outside its support. **Checked:** a saturated glm (one coefficient per row) of
   y = 0.5, 1.5, 0.2, 2.5, 4.5, 0.5 with `negative.binomial(2)` has deviance 2.0301, not 0; no warning under glm;
   glm.nb warns "non-integer x" only from its Poisson start; `dnbinom(0.5, 2, mu = 1)` warns and gives 0. A negative
   deviance was seen in the covering arrays (fuzz1351-regression-glmnb case 9: -7.65).
3. **Reports found.** None (Bugzilla, the author, R-devel, Stack Overflow), no record of "counts only, by design";
   unchanged in 7.3-66 and, as far as checked, long-standing. Confidence: medium.
4. **Worth reporting**: yes (the reader's judgement): at least a clarification, a warning or a corrected deviance.
