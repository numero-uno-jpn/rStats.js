# A0 (Claude): small fixes, the log

- c1's TSDoc fixes cherry-picked (66bdc0f2d, bcdb24933 → edf75a778, 82815e112); the 4 stale Japanese entries of data-frames.json translated with haiku ($0.0052).
- api-ja-extract: moved keys keep their translations (looked up in every file), orphan files removed, no key in two files. Tested by moving Block#summary from output.json to a fake other.json: the script put it back with its Japanese, removed other.json, output.json unchanged.
- D1551: lmer's warning under REML with n − p = 1 (test/lmerRemlOneDf148.test.ts). Found on the way (for B3): the same 4 rows under ML (REML false) stop with "lmer: the minimisation of the criterion over theta did not converge" (y 1.2, 0.4, 2.9, 2.1; x1 0, 1, 0, 1; x2 0.3, 0.1, 0.9, 0.2; g a, a, b, b): what lme4 does there is to be compared in B3.
- New warnings are written in English in src and listed in changelog-lines.md under "Warnings"; the catalogue (8 languages, when, contracts) is made for all of 1.48.0 at once in P9.
