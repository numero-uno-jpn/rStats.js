# 1.34.0 X2 probe 3: (a) tsoutliers' first pass on a monthly series with two adjacent outliers: the robust mstl,
# its seasonally adjusted series, supsmu's smooth and the remainder with its fences, where tsoutliers(iterate = 1)
# flags 10 and 40 but not 41; (b) nsdiffs(test = "ocsb", max.D = 2): the OCSB statistic and critical value of the
# series and of its seasonal difference. Public calls only.
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
out <- list()
ol <- as.numeric(USAccDeaths); ol[c(10, 40, 41)] <- ol[c(10, 40, 41)] * c(1.6, 0.5, 0.55)
x <- ts(ol, frequency = 12)
m <- mstl(x, robust = TRUE)
adj <- as.numeric(seasadj(m))
sm <- supsmu(seq_along(adj), adj)$y
res <- adj - sm
q <- quantile(res, c(0.25, 0.75)); iqr <- diff(q)
out$a <- list(seasonal = as.numeric(seasonal(m)), adj = adj, smooth = sm, res = res, fences = c(q[1] - 3 * iqr, q[2] + 3 * iqr),
  it1 = as.numeric(tsoutliers(x, iterate = 1)$index), it2 = as.numeric(tsoutliers(x, iterate = 2)$index))
set.seed(22)
i2 <- cumsum(cumsum(rnorm(80))); i1 <- cumsum(rnorm(80))
sea <- ts(as.numeric(rep(c(5, -2, 1, -4), 20) * (1 + 0:79 / 10) + cumsum(rnorm(80))), frequency = 4)
o1 <- ocsb.test(sea); o2 <- ocsb.test(diff(sea, lag = 4))
out$b <- list(sea = as.numeric(sea), stat1 = unname(o1$statistics), crit1 = unname(o1$critical), stat2 = unname(o2$statistics), crit2 = unname(o2$critical),
  D1 = nsdiffs(sea, test = "ocsb"), D2 = nsdiffs(sea, test = "ocsb", max.D = 2), D3 = nsdiffs(sea, test = "ocsb", max.D = 3),
  seas2 = nsdiffs(sea, max.D = 2), D2a = nsdiffs(sea, test = "ocsb", max.D = 2, alpha = 0.05))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
