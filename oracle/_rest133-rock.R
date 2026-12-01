# The rock data of R's datasets (for test/rest133ppr.test.ts; session 52), with ppr on the reversed rows for the
# sensitivity that the log records (section 5)
library(jsonlite)
cat(toJSON(list(area = rock$area, peri = rock$peri, shape = rock$shape, perm = rock$perm), digits = I(15)), "\n")
