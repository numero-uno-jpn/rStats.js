# Departures from R (block A)

1. aov with Error() and offset(): rStats.js subtracts the offset from the response (as without Error()); R's aov ignores it
   without a warning. Evidence: experiments/fix1492/A/02-aov-error-offset.R/.txt.
2. mediate, terms computed from the treatment or the mediator (I(M^2)): rStats.js recomputes them for the set values;
   mediation::mediate keeps them at the observed values (d0 0.7366; 3.822 computed by hand and with R's own predictions).
   Evidence: experiments/fix1492/A/04-mediate-derived.R/.txt. Extends D0752.

Unchanged in kind: D0752 (mediate without offsets) now also covers offset() written in a formula.
