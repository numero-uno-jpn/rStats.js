# New or changed warnings and errors

- psmirnov, qsmirnov, rsmirnov: RangeError "<fn>: 'z' contains missing values".
- pmvt, pmvnorm, qmvt, qmvnorm: "the matrix must be positive semidefinite" only where the smallest eigenvalue is below -0.005 (k - 1), or an element is above 1 in size.
- splinefun: the existing warning of unequal ends also for an abbreviated "periodic".
- loess: "no observation has a positive weight near some points: ..." is rarer (not beside a single gross outlier).
- nlminb: convergence 1 "function evaluation limit reached without convergence (9)" or "(10)" where a second search, begun because the first had not reached a minimum, ran into the limit (it was convergence 0).
