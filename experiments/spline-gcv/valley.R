D <- jsonlite::fromJSON(file("stdin"), simplifyDataFrame = FALSE)
D <- lapply(D, function(d) { f <- tryCatch(smooth.spline(d$x, d$y), error = function(e) NULL); d$r <- if (is.null(f)) c(NA, NA) else c(f$df, f$cv.crit); d })
writeLines(jsonlite::toJSON(D, digits = NA, auto_unbox = TRUE))
