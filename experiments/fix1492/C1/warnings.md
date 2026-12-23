| function | condition | text |
|---|---|---|
| seContrast | matrix rows != N | the matrix 'contrast' must have one row for each of the N observations of the fit (it has M) |
| geeglm | unstructured, repeated wave | geeglm: with corstr "unstructured" the waves of a cluster must be distinct |
| geeAnova, anova.glm, glmNb anova, nlsAnova | different responses | models were not all fitted to the same response |
| anova.glm, glm.nb anova | different prior weights | models were not all fitted to the same prior weights |
| rqAnova | nested, different responses | nested Wald comparison requires the same response |
| geeQIC | other variance function | geeQIC: no quasi-likelihood for the family "..." with this variance function |
| svyglm | unequal lengths | variable lengths differ (found for 'x1') |
| glm | strings as y | y must be numbers or booleans; for a response of strings give its two values as levels.y |
| glmPredict | newoffset without newdata | newoffset is the offset of newdata: give newdata with it |
| emtrends | var is a factor | 'x' is a factor in the model, which has no trend |
| bs, ns | no x within boundary knots | no values of 'x' within the boundary knots, to take the interior knots from |
| periodicSpline | no solution | the interpolation system is singular |
| polySpline | order > 4 | polySpline: the polynomial form holds cubics, not a spline of order above 4 |
| mleProfile, mleConfint | profile above the estimates | the profile found a higher likelihood than at the estimates: the fit had not converged, and the profile and its intervals are not to be relied on |
