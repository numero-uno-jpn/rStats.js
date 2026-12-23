New
- all functions with options, TypeError: "{fn}: the options must be an object, not a Set. In a callback write (x) => {fn}(x)"
- cohensD, hedgesG and the group tests, TypeError: "'g' must be an array of group labels, not a string"
Changed condition
- powerPropTest, warnings "No p1 in [0, p2] ..." and "No p2 in [p1, 1] ...": for every answer on the other side of the known proportion
- powerPropTest, RangeError "No p1 in [0, 1] ..." and "No p2 in [0, 1] ...": only where [0, 1] has no root
- sobelTest, mediationMonteCarlo, moderatedMediation, the errors for interactions ("use mediate"): by the functions that the columns span, for example M:G without G beside I(M - pre)
- simSlopes, johnsonNeyman, "the model has no single slope" and "the predictor's or the interaction's coefficient is aliased": by the fitted function; aliased terms with a single slope are answered
Translations of these texts (src/locales) are not written.
