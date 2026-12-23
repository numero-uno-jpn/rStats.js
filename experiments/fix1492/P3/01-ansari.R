# R's ansari.test, conf.int = TRUE, exact = FALSE, on five data sets where rStats.js 1.49.1 gives an end of the search
# range as the estimate although the standardised statistic changes sign inside (review 4, ranks R4)
d <- list(
  list(x = c(18,7,11,39,5,26,10,32,7,19,12,21,21), y = c(38,28,19,10,16,37,13,20,38,28,3,14,28)),
  list(x = c(40,28,21,17,19,10,23,30), y = c(11,7,31,21,8,15,12,22)),
  list(x = c(25,24,35,22,4,22,25,19,20,34,17), y = c(27,28,7,8,12,16,16,24,6,24,24)),
  list(x = c(26,13,13,9,21,39,34,1), y = c(29,9,4,40,34,19,30,3)),
  list(x = c(13,10,16,14,15,13,10,2,26), y = c(1,25,30,39,20,28,3,37,34))
)
for (i in seq_along(d)) {
  x <- d[[i]]$x
  y <- d[[i]]$y
  for (D in c(1, 10)) {
    r <- ansari.test(x / D, y / D, conf.int = TRUE, exact = FALSE)
    cat(i, D, "estimate", format(r$estimate, digits = 17), "ci", format(r$conf.int, digits = 17),
        "range", format(c(min(x) / max(y), max(x) / min(y)), digits = 17), "\n")
  }
}
