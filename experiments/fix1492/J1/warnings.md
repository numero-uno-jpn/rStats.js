# Block J1: new messages

- emmSummary/emmConfint (message): 'Note: adjust = "tukey" was changed to "sidak"\nbecause "tukey" is only appropriate for one set of pairwise comparisons' (tukey over families joining several sets)
- jointTests (RangeError): "jointTests: 'df' is an option of the grid: give it to refGrid (or to jointTests of the fit), not with a grid" (plural form for several)
- refGrid/emmeans (RangeError): "<fn>: 'at' has no effect on 'x' with 'counterfactuals': variables that are not counterfactuals keep their observed values"
- formulas (RangeError): "'<' is not meaningful for factors" (also >, <=, >=)
- poly() in a formula (RangeError): "poly(): the variables' lengths differ (with several variables, give the degree by name: degree = 2)"
- predict and others (RangeError): "factor factor(g) has new level z" (instead of a message about model-matrix columns)
