# the R sides of the two demo examples (demo/r-results.json)
a <- local({ x <- c(1.2, 3.4, 2.2, 8.9, 15.1); y <- c(-3.2, -1.1, 0, 0.4, 1.9, 2.5, 4.8, 9.7, 15.2)
  p <- car::powerTransform(x); q <- car::powerTransform(y, family = "yjPower")
  c(unname(p$lambda), unname(q$lambda), summary(p)$tests[, 1], car::yjPower(y, 0.5)) })
cat("pt", paste0('"', sprintf("%.17g", a), '"', collapse = ","), "\n")
b <- local({ x <- c(NA, 5, 7, 8, NA, 12, 11, 13, 15, 14, NA, 18, 17, 21); z <- x; z[1] <- x[!is.na(x)][1]
  unlist(lapply(c("trend", "level"), function(ty) as.numeric(tsSmooth(StructTS(ts(z), type = ty))[, "level"])[is.na(x)])) })
cat("nk", paste0('"', sprintf("%.17g", b), '"', collapse = ","), "\n")
