No warning is new or changed (no entry of the catalogue; errors are not in it).
- confintLmer (method "profile") of a REML fit whose ML criterion has no minimum, error: "confintLmer: a likelihood profile needs the fit by maximum likelihood, and there is none for these data. lmer: the criterion decreases without bound as theta grows (...)".
- lmerAnova and glmerAnova with REML fits (refit: true), error: "the likelihood ratio test needs the fit by maximum likelihood, and there is none for these data. lmer: ...".
- lmer itself, REML: false: as before, with ". REML: true gives an estimate for these data" where that is so.
