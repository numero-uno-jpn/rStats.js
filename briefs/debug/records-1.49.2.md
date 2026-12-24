# Gathering the records of 1.49.2 (blocks J1 to R10)

Goal: CHANGELOG.md (section 1.49.2), reliability/bugs.json and the differences database say what a user of 1.49.1 meets in 1.49.2, once each, truly.

Sources: experiments/fix1492/{J1..J10,L,M1..M3,P1..P10,Q1..Q21,R,R1..R10}/{changelog,differences,warnings}.md and bugs.json (logs only where these are unclear); briefs/debug/release-1.49.2.ja.md sections 2 and 3 (the user's decisions). Blocks A to I are already in (CHANGELOG up to commit 206ec9377); read the 1.49.2 section first and correct what later blocks made untrue.

Rules:
- Public version before: 1.49.1. A fault introduced AND repaired within 1.49.2 is not recorded anywhere. If a block says "new in 1.49.2" or "introduced", leave it out. Where unsure whether 1.49.1 had it, run it: the old bundle is /private/tmp/claude-501/s/310543770775/scratchpad/r26/lib/old.mjs, the present one /private/tmp/claude-501/s/310543770775/scratchpad/r33/lib/new.mjs (all public functions; read only).
- Later blocks replace earlier ones: one entry per function and behaviour, for the FINAL state (rmaMv, glm, clmConfint, lmer, arima, loess were repaired in several rounds). Check a claim against the present source or by running it, numbers in it above all; drop numbers you cannot confirm.
- CHANGELOG: keep its headings and style (short plain sentences, most serious first, grouped by area); English. Also a list of what becomes slower and which results change, and of the new errors and warnings.
- reliability/bugs.json: next RV ids, same fields and severities; en and ja; merge duplicates.
- Differences from R: `node scripts/differences.mjs` (list --fn, show, add, set, render, check; differences/README.md). Look for an existing entry first and correct it; a new one only for a lasting difference from R that a user can meet, with its classification and evidence paths. Two are known to be missing: emmeans grids leave the rows of weight 0 out of the covariates' means (R counts them; decision 8); classIntervals "maximum" takes gaps equal in the data's decimals as ties. en and ja. Then render and check.
- Japanese: half-width ( ) and :, no needless words, no pronouns for people.
- Do not touch src, spec, test (except a test that lists ids or counts of these records), README, HANDOFF. Do not translate the locales. Do not read sources of R, R packages or GPL code. No push, no network, no docker, no other agents. One process at a time (reviews and tests use the machine).
- Commit on dev/records-1.49.2 in parts (by area). Tests at the end: test/differences.test.ts and those that grep finds for bugs.json and CHANGELOG.
- About 2 hours, 150 tool calls. Write work left over at the end of this file.

Report: the number of entries added and changed in each of the three, claims in the blocks' records that you found untrue, faults of the library you met by the way (do not repair them), what is left.

## Left over (2026-12-24)

- Not checked against 1.49.1, taken from the blocks' records: the results of rmaMv with UN, GEN and spatial terms beside other terms (blocks Q8, Q14, Q19) and of lmer in Q20 and R3 (their tests import modules that 1.49.1 does not have, or were stopped at 120 s).
- Reports: R123 is linked to two entries (D1690 newmods, D1691 QE of equal estimates through the origin); its text may want two reports.
- Differences without a run of R for the case: D1642 (clmConfint where the profile jumps or levels off), D1684 (powerCT with hazards above 1), D1692 (rmaGlmm without a finite maximum); the entries say so.
- The locales of docs (translations of docs/differences-from-r.md and docs/reliability.md beyond ja) are not touched.
- README and HANDOFF may name the counts of entries (1698 differences, 646 faults) and the three new functions.
