# R005: the Obuchowski variance in the paper (the outside reader's answer, 2026-12-15)

The user asked ChatGPT (the outside reader) to check Obuchowski and McClish (1997), Statistics in Medicine 16:1529-1542,
from the paper's PDF only (no source of R or pROC; words and formulas only). The request is in the session of
2026-12-15; this file is Claude's summary of the answer (equations and pages as the answer gave them).

Background: pROC's help for var and cov (commit 2347dfe7 of 2026-11-27, closing its issue #168, three days before
the user's e-mail R005) says that equation 4 leaves out the covariance of A and B, the third term of equation 6, to
make the variance conservative (pp. 1532 and 1534).

## The answer (all "certain" unless noted)

1. Equation 4 (p. 1530) is the variance of a single ROC index for sample-size planning:
   N_A V(h) = f^2 [1 + B^2/R + A^2/2] + g^2 [B^2 (1 + R) / (2R)], without a covariance term.
2. Equation 6 (p. 1531) is the delta method with the term: f^2 var(A) + g^2 var(B) + 2 f g cov(A, B).
3. The omission is deliberate: p. 1532 says equation 4 leaves out the third term of equation 6 and refers to section 4;
   p. 1534 (section 4) gives the reason: the covariance of A and B is positive (A is non-negative), and setting it to 0
   gives larger variances, hence conservative sample sizes ("By setting the covariance of A and B equal to zero, we
   obtain larger estimates of the variance of the ROC indices", p. 1534). p. 1535: simulations.
4. Equations 7-9 (p. 1532): N_A var(A) = 1 + B^2/R + A^2/2, N_A var(B) = B^2 (1 + R)/(2R), N_A cov(A, B) = A B / 2,
   R = N_N / N_A (the values per case; divide by N_A).
5. The same omission for the partial AUC and for the sensitivity at a fixed FPR: table 1 (p. 1531) gives f and g for
   the three indices, all used in equation 4; example 2 (p. 1539) compares partial AUCs with equation 4 for each curve.
6. Between two curves (equations 5 and 10, p. 1531-1532; 11-14 for the parameters) the cross terms f1 g2 cov(A1, B2)
   and g1 f2 cov(B1, A2) are kept. (Why the single curve differs: "probably" the planning purpose; not argued in the
   paper.)
7. The purpose is sample-size and power planning; the paper does not recommend equation 4 for intervals on observed
   data (example 1, p. 1538, plans the width of a future interval). Sections 4 (pp. 1534-1535) discuss when it
   underestimates the standard error.
8. For the full AUC with A > 0 and B > 0: f > 0, g < 0, cov(A, B) > 0, so 2 f g cov(A, B) < 0 and leaving it out makes
   the variance larger. For the partial AUC the sign of g can differ, so "always conservative" is not claimed there.

## Checked here

- pROC's numbers in the user's e-mail agree with 8: var(r1, method = "obuchowski") 0.005466 (without the term) is
  larger than cov(r1, r1, method = "obuchowski") 0.004872 (with it).

## Consequence for rStats.js

1.28.0's Choice 16 added the term to the single-curve variance (on the premise that pROC had missed it). The paper and
pROC leave it out on purpose, so rStats.js's varRoc(method = "obuchowski") and powerRocTest were smaller than the
paper's and R's (optimistic sample sizes). The user decided on 2026-12-15 to follow equation 4 (= pROC) again:
1.44.7. covRoc keeps the cross terms (equation 5, as pROC). R005 closed as wont-fix (documented as intended).
