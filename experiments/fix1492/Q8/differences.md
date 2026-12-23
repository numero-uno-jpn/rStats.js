No R was run for this block. Departures that follow from the definitions, not from an observation of R:
- rmaMv, profileRmaMv: correlations fixed at values that no correlation matrix of the structure has (UN, GEN; CS and HCS below -1 / (J - 1)) are an error, and NaN in a profile. (metafor probably gives a value where the marginal covariance is still positive definite; not checked.)
- profileRmaMv, confintRmaMv (UN with 3 levels or more, GEN with 3 columns or more): the highest likelihood over the other components.
- predictRmaMv: a missing value in newmods gives a missing prediction. (Not checked in metafor.)
