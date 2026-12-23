New or changed errors
- sobelTest, mediationMonteCarlo, moderatedMediation: "'{m}' cannot change while '{term}' and the other terms of the {model} model, or of both models, are held, so that its effect is not defined; use the same covariates in both models, or make '{m}' a column of the data; or use mediate" (moderatedMediation: "method \"monteCarlo\": ...; or use method \"mediate\"")
- the same: "the {model} model has the term 'offset(...)', which is no line in '{name}': {fn} has no single effect; use mediate"
- simSlopes: "the model has no single slope of '{pred}': it cannot change with '{term}' and the other covariates held (make '{pred}' a column of 'data' and refit for the slope with them held)"
- simSlopes: "the slope of '{pred}' is not one number at '{modx}' {v}: the model has no single slope"
- ksTest: "'y' must be an array of numbers: give a numeric sample or a distribution function (the function itself, as (q) => pnorm(q), not its name)"
Changed condition, same text
- clmConfint with a scale model: "jumps at", "does not reach" and "could not be followed"
No longer given
- "Cannot read properties of null" for null in the place of the options (positions that take options only)
