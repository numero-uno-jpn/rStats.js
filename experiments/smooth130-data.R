# 1.30.0: the data sets used by the experiments (R's datasets: data only), for the tests
suppressPackageStartupMessages(library(jsonlite))
cat(toJSON(list(cars_speed = cars[[1]], cars_dist = cars[[2]]), digits = NA))
