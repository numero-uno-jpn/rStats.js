# glm's iterations: the halving of a step that increases the deviance (1.42.1)

rStats.js's `glm` halves an IRLS step that increases the deviance (glm2's rule; R's glm.fit accepts the step: D0087).
1.42.1 reviewed that rule where its fits ended worse than R's (experiments/glm1421-log.md):

- a fit at the noise floor of an ill-conditioned deviance, where 25 halvings ("inner loop 3; cannot correct step size")
  still leave the deviance above the previous iterate's: rStats.js returned the last halved coefficients, above both
  the previous iterate and R's fit (fuzz135-models #1291, #1619);
- separated data whose working weights underflow so that the least-squares step aliases a column (its rank falls): the
  full step moves to another parametrisation, at first with a higher deviance; halved steps between the two made no
  progress and stopped, "converged", far above R's fit (#1693: 0.0056 where R reaches 5.3e-10).

The case that started the review (D1419, fuzz1351-regression-glmnb #545) turned out to be R's rounding of a row of
weight 1e8 fitted to within 1e-8 (its deviance contribution -2.8e-8 in R): rStats.js's fit is the better one there.

## Choices (confirmed by the owner on 2026-12-11: Choice 1 as recommended, A and B; the known #2101 of fuzz135-models made optional; the string form of glm's family left in the coverage's todo)

1. **The halving's two exits** (src/models/glm.ts, irls).
   - **Recommended**: (A) where 25 halvings cannot bring the deviance below the previous iterate's, return the previous
     iterate (its deviance, the best of the path), unconverged, with the warning as before; (B) no halving in an
     iteration whose least-squares rank fell below the previous iteration's (the step is accepted as R accepts it).
     All three cases end at least as well as R (#1291 0.51867490 against R's 0.51867678, #1619 46.719541 against
     46.719637, #1693 5.2572e-10 at iteration 24 as R with the separation warning); no other test changes.
   - **Alternative**: (C) do not accept convergence on the change of a halved step (iterate on until an unhalved step
     meets the criterion, or maxit). Tested: it does not fix #1693 (unconverged at maxit, 0.0056) nor #1291 and #1619,
     and it turns fits that converge at their noise floor after a halving (fuzz135-models #851, #959, #1050, #1082,
     #1120) into unconverged ones at maxit where R reports convergence.
