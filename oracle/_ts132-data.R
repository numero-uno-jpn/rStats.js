# 1.32.0 experiment 28: the datasets used in the experiments, as plain numbers (for prototypes and fixtures)
suppressPackageStartupMessages(library(jsonlite))
out <- list(Nile = as.vector(Nile), UKgas = as.vector(UKgas), AirPassengers = as.vector(AirPassengers), JohnsonJohnson = as.vector(JohnsonJohnson), lh = as.vector(lh), ldeaths = as.vector(ldeaths), mdeaths = as.vector(mdeaths), fdeaths = as.vector(fdeaths), sunspot_year = as.vector(sunspot.year))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
