# The mechanical search for faults of units, ties, rows and names

One command for everything (about 10 minutes, two processes):

    fnm exec --using=v24.19.0 -- node experiments/fix1492/K/run.mjs --out /tmp/K-run
    fnm exec --using=v24.19.0 -- node experiments/fix1492/K/show.mjs /tmp/K-run            # only what known.txt does not hold
    fnm exec --using=v24.19.0 -- node experiments/fix1492/K/repro.mjs                      # the confirmed findings: WRONG or ok

It bundles `src/entries` of the working tree; `--rev <commit>` takes a commit, `--bundle <file>` a bundle that exists.
In parts: `--files linear` (one file of `cases/`), `--part 3/10` (every tenth case from the third), `--cases lm*`, `--kinds AB`, `--variant text`.
A call has 20 s (`--limit`); one that takes longer is stopped, listed under "timeouts", and the case goes on after it.

## How it works

- `cases/*.mjs`: a case is a data set (fixed seed) and a function that calls the library and returns `{ "fn" or "fn/variant": result }`.
  It says which columns have a unit (`scale`; `"vi^2"` for a variance), an origin (`shift`), ties (`ties`), may be missing (`miss`), hold weights (`weight`), whether the order of the rows may change (`perm`) and whether the names may change (`names`).
- `engine.mjs`: the variants and the comparison.
  - **A** each column x 10, 1000, 1e6, 0.001, 1e-6, and + 2000, 45000, 2.46e6. How a number of the result must change is learnt first, from harmless runs: the factors 2, 4, 8 (and the shifts 4, 8, 16) give a law for each number (a power of the factor, plus b log f; or constant, linear, quadratic in the shift). A number without a law is not checked.
  - **B** the columns / 10, / 100 and (x + 370) / 10 by the same laws, to 1e-8.
  - **C** a row with NaN, null or "" (row 2 and the last one) against the data without it; a row of weight 0 (also with a wild response) against the data without it; the rows permuted and reversed, fields of one value per row put back.
  - **D** the columns and the levels have names that occur nowhere else (`Zqx`, `Vqa`); every argument and the result are renamed by the same map: `G` with a level `2` beside `G2`, names of fields (`se`, `df`, `p`, `weights`, `n`, `fit`, ...), names with a space, a colon, `$`, Japanese names, levels like numbers.
- `run.mjs`: one worker for each case, two at a time. Writes `findings.jsonl`, `coverage.json`, `summary.txt`.
- `known.txt`: the findings of the run of the commit named in findings.md, looked through in groups: the confirmed ones, the known ones of other blocks, the false alarms. A fault that is repaired and comes back in the same call is hidden by it: write the file again after a repair, and use `repro.mjs`. `show.mjs --all` shows them too, `show.mjs <out> --write-known` writes the file again.

## False alarms

The sign of an axis (prcomp, cancor, lda), the order of clusters, noise eigenvalues of cmdscale; bootstrap and permutation draws when the rows change place; `report()` and `format()` texts of a rounded number; a covariate with an independent random slope `(x || s)` or with `I(x^2)` in a case where the model itself is not invariant to the origin; `poly()` with a missing response (the basis is of all rows, as R); a function that does not use the column which was made missing; residual lists where rows with equal times change place (Cox).
