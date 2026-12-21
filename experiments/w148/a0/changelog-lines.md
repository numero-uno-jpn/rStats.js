# A0 (Claude): CHANGELOG lines

## Changed
- `lmer` warns "REML with one residual degree of freedom: the criterion does not depend on the random-effect parameters, so they, sigma and the fixed effects are not uniquely determined" when n − p = 1 under REML (D1551; lme4 warns "Hessian is numerically singular" on such fits).

## Fixed
- The TSDoc of `naOmit` and `aggregate` had duplicate `@param` tags (from ChatGPT c1 of 1.47.0, archive/chatgpt-w147-c1).

## Repository
- `scripts/api-ja-extract.mjs`: a key that moves to another category keeps its translation, the file of a category that no longer exists is removed, and the script stops when a key is in two files (1.47.0's Pages build of the Japanese API stopped on other.json's leftovers).

## Warnings (to catalogue in P9: 8 languages, when, contracts)
- models.lmer: "REML with one residual degree of freedom: the criterion does not depend on the random-effect parameters, so they, sigma and the fixed effects are not uniquely determined" (src/models/lmer.ts; when: lmer under REML with n − p = 1 and at least one random-effect parameter)
