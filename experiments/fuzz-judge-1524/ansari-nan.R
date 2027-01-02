# The estimate of ansari.test where one sample is constant. Numbers of R only.
p <- c(1000002, 1000002, 1000002, 1000001, 1000003); q <- rep(1000003, 3)
for (o in c(0, 1000000)) for (w in 1:2) { x <- if (w == 1) p - o else q - o; y <- if (w == 1) q - o else p - o; t <- tryCatch(suppressWarnings(ansari.test(x, y, exact = FALSE, conf.int = TRUE)), error = function(e) NULL); cat(o, w, if (is.null(t)) "error" else format(c(t$estimate, t$conf.int), digits = 8), "\n") }
