# The equivalent df of smooth.spline near a straight line (cars, large spar): is df - 2 smooth in spar? (guide 8, 2026-12-01)
library(jsonlite)
sp <- cars$speed; d <- cars$dist
spars <- seq(1.2, 1.5, by = 0.01)
df <- sapply(spars, function(s) smooth.spline(sp, d, spar = s)$df)
lam <- sapply(spars, function(s) smooth.spline(sp, d, spar = s)$lambda)
cat(toJSON(list(spar = spars, df = df, lambda = lam), digits = I(17)), "\n")
