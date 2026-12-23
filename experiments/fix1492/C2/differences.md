- coxph with tt() and the robust variance (robust: true, or weights that are not integers) without cluster(): the
  sandwich sums over the input rows (subjects). R 4.6.2 (survival) sums over the split rows as if they were independent:
  02-tt.txt, weighted default se 0.2888, 0.1921 (R) against 0.3066, 0.2200 (by subject, also R's own with cluster(id)).
- tmerge: (no difference: text values and cumevent as R, 01-surv.txt)
- btm with random player effects and a contest with a missing outcome: BTm (R 4.6.2) stops with "`random` should be a
  matrix object, with 4 rows." (fuzz1351-regression-btm case 61); rStats.js leaves the contest out. A KNOWN entry was
  added to test/fuzz1351-regression-btm.test.ts (no expected value or tolerance changed). CHECK when merging: it needs a
  D number.
