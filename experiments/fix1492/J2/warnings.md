# New or changed warnings and errors

- survreg: the RangeError "'cluster' contains missing values" is gone (the row is left out).
- predictRmaMv: TypeError "predictRmaMv: a CR2 (clubSandwich) 'robust' must be the object robustRma returned, not a copy of it".
- metaSubgroup: RangeError "metaSubgroup: missing values in 'subgroup' (leave those studies out of the meta-analysis)".
- discomb, netcomb: RangeError "'inactive' names no component: '<name>' (components: ...)".
- free1wayConfint: RangeError "'level' must be in (0, 1)".
- Only if h1-fix.patch is applied: free1way warnings "cannot compute exact permutation distribution in free1way: the residuals are not exchangeable for 'mu' other than 0: the asymptotic p-value is given" and the same for "Monte Carlo".
