# Block J4: new messages

- polr, clm, clmm, multinom, betareg, rlm, rq (warning): "2 columns of the model matrix have the name 'g2' (a level of a factor and a variable?): the later one is called 'g2.1'"
- clmm (warning): "<message of code 1>: the standard errors cannot be relied on (convergence code 1; a variance near 0, a model that the data do not identify, or separated data)"
- clmm without an intercept (warnings, clm's): "an intercept is needed and assumed in 'formula'"; "design is column rank deficient so dropping 1 coef"
- clmmPredict (RangeError): "clmmPredict: conditional predictions need the grouping factor 's' in newdata (a level that is not in the fit has the random effects 0)"
- glmPredict (RangeError): "newoffset is required with newdata: the fit has an offset, whose values for the new rows are not known"
- glm, cloglog (existing warning of separated data, new condition): a group that is all 1
- powerRocTest, one curve with partialAuc (warning): "'partialAuc' is ignored with one curve: the power is that of its full AUC"
- powerRocTest, two curves or binormal parameters (RangeError): "'power' must be in (0, 1)", "'sigLevel' must be in (0, 1)", "'kappa' must be positive"
- smoothRoc, binormal (Error, existing text, new condition): "ROC curve not smoothable (not enough points)." for points without a line of positive slope
- smoothRoc, fitdistr (RangeError): "the gamma density fitted to the controls is infinite at 0, a value of the data: the curve cannot be computed (use another density)"
