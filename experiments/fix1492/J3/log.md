# J3: causal and mixed models (third reading of 1.49.2)

## causal
- Name clashes: `Design.columnParts()` (modelMatrix.ts) and `fitColumns()` (formulaPredict.ts) tell what a column of a fit's model matrix stands for (variable, factor level, coding); simSlopes, johnsonNeyman, sobelTest, mediationMonteCarlo and moderatedMediation no longer split names at ":" or join a name and a level.
- C1 fixed, C9 fixed: by the parts of the columns.
- found with C1: X:Z:G without X:Z has an indicator for every level of G; the slope took 0 for all of them (no level), now 1 for the reference level.
- C2 fixed: refused with "use mediate" where another term reads the variable of a coefficient used AND another variable. X:C in the outcome model is refused by mediationMonteCarlo only (its direct effect), as a*b does not use the treatment's coefficient there.
- C2 open: I(M^2) or I(X^2) (a curve in the variable itself, no interaction) also makes the coefficient the effect at 0; an existing test (B11, "t + m + I(m^2)") wants it accepted, so it is.
- C3 fixed: calls that read the predictor (or the moderator) are evaluated at two values of the predictor. A curve in the moderator: simSlopes evaluates it, johnsonNeyman is an error. A curve in the predictor, or an offset of it: an error.
- C4 fixed: the values of the contrast for "0" and "1" are used, in each model by itself.
- C5, C6 fixed. C7 fixed. C8 fixed (also moderatedMediation). C10 fixed: the text names the call.
