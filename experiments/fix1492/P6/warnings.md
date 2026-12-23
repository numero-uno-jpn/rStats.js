New or changed errors (no new warnings):

- `predictRma`, `predictRmaMv` (and with `robust`), RangeError, only where the model moved a constant column or dropped a redundant one: "<function>: <why>. Give rows with one value for each column of the moderators given (<names>), or for each moderator the model kept (<names>)". <why> is one of: "the vector 'newmods' may be one row or several predictions"; "a row of 'newmods' does not have 1 in the place of the constant column (<name>)"; "a row of 'newmods' does not agree with the redundancy of the columns given (the model dropped a moderator that the others determine)"; "'newmods' has a row of <n> values". It replaces "the model dropped redundant moderators, and 'newmods' has a value for them: give the moderators kept only".
- `rmaGlmm` (`CM.EL`), RangeError: "Cannot fit FE model: the moderators separate the tables whose first cell is at the lower end of its range from those at the upper end (a coefficient is infinite)." Before: "singular matrix".
- `predictRmaMv`, TypeError, with nearly collinear moderators only: "predictRmaMv: with nearly collinear moderators 'robust' must be the object robustRma returned, not a copy of it". Before, such a copy gave inexact standard errors.

Fewer errors:

- `metapropGlmm`, `metacum`, `metainf` with equal proportions: "Response is constant" no longer occurs.
- `rma` with `control.maxiter` of 100 or more: "Fisher scoring algorithm did not converge ..." no longer occurs where the default fits.
- `rmaMv` with a cubic of a year: "Final variance-covariance matrix not positive definite." no longer occurs.
