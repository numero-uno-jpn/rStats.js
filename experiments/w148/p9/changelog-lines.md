# P9 (Claude): changelog lines

## Fixed
- `concordance`: a null score (`x`) was read as 0; it is now a missing value, as a null time already was (the lines that
  scripts/na-normalize.mjs generates, put by hand: its write mode is not run for 1.48.0).
