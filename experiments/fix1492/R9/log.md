# R9: the review of R6 (scratchpad r27/meta, copied findings F1 to F4)
- F1 (medium): one column of X is replaced by a constant inside MvModel (determinant 1) where the span holds it; coefficients, C and X'W are mapped back.
- F2, F3 (low): see changelog.md.
- F4 (low, older): CR2 of a fit with a flat likelihood grows with sqrt(tau2), by its definition. Left; such a fit has the warning.
- Found by inv.mjs of R6 with new seeds (930077, 950024): the relative rounding error of a residual sum of squares of 1e6. MvModel.isLost: eps * sum of u_i^2 M_ii, u = M^-1 r, over 0.05 and 1e-6 of the sum: refused. First tried also with fixed components: 18 of 441 fits then below the version before (the maximum itself lies there), so not with these.
- Checks (scripts of R6, new seeds): about 90 free fits, none below own search, mid, 1.49.1; 840 with a fixed component, none below the version before (3 below 1.49.1 where digits are lost, documented); 680 limits and 1296 profile points, 0 bad (4 and 3 of 260 and 492 before); about 200 data sets in another order and unit: 0 false maxima.
