Errors (RangeError), rmaGlmm with measure "OR", model "CM.EL":
- new: `Cannot fit ML model: the first cell of every table is at an end of its range, and the likelihood has no finite maximum (it rises to its supremum as tau goes to Inf). Try method: "EE".` (method ML; "singular matrix" in 1.49.1)
- new: `Cannot fit FE model: the moderators separate tables whose first cell is at an end of its range from the other tables (a coefficient is infinite).` (at least one table inside its range; EE and ML)
- new: `Cannot fit FE model: the tables with events and non-events do not determine every coefficient (the moderators are collinear on them).`
- as before, now decided before the fit: `Cannot fit FE model: the moderators separate the tables whose first cell is at the lower end of its range from those at the upper end (a coefficient is infinite).`

Gone: predictRma, predictRmaMv: `the vector 'newmods' may be one row or several predictions. Give rows ...`
Given less often: "Redundant predictors dropped from the model." (rma, rmaMv, powers of a covariate far from 0); "NAs detected in profiling" (confintGlmer).
