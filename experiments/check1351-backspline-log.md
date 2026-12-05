# 1.35.1 small remnants: backSpline of each kind (fuzz1351-smoothing-splines) — recorded and sorted (2026-12-06, session 59)

The coverage left one value of /smoothing: backSpline's kind "polySpline". Looking closer, backSpline had one case
compared with a value of R: the arrays' spline objects of npolySpline and nbSpline are interpolating splines of random
y (R: "spline must be monotone"), those of polySpline (a back spline) all failed to be made (na, the scales), and the
periodic kinds have no method in R.

## Experiment (appended, the existing cases unchanged)

At the end of experiments/fuzz1351-smoothing-splines.R: backSpline of an increasing spline of npolySpline, nbSpline
(order 4) and polySpline, without axes, two seeds each (1351511-1351532). MONO (FALSE before, TRUE only there) sorts
the y of object_of. x86_64 R by standard input, 52 s. The 529 cases before are identical to the bit; 6 new.

## Sorting

- npolySpline and nbSpline (4 cases): agree with R.
- polySpline (2 cases), NEW-smooth-20 (design): R has no method for a back spline ("no applicable method for
  'backSpline' applied to an object of class c('polySpline', 'spline')"); rStats.js inverts it as any monotone spline in
  polynomial form, giving the spline through the original points (the test checks its knots and values against the
  given spline's values and knots to 1e-12). Proposed: keep, a design entry (P6); the TSDoc ("the inverse of a monotone
  interpolation spline") could say that a back spline is taken too.

Coverage after: /smoothing values 1 -> 0. Nothing fixed.

The owner's decision (2026-12-06, as recommended): kept; backSpline's TSDoc now says that a back spline is taken too
(the Japanese API translation is stale: P6).
