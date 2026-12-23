# the R values of the two new test fixtures, printed as JSON
j <- function(v) paste0("[", paste(sprintf("%.17g", v), collapse = ","), "]")
mpg <- mtcars$mpg; hp <- mtcars$hp; a <- (1:40)^2 + 5; five <- c(1.2, 3.4, 2.2, 8.9, 15.1)
neg <- c(-3.2, -1.1, 0, 0.4, 1.9, 2.5, 4.8, 9.7, 15.2)
s <- list(mpg = mpg, hp = hp, a = a, five = five)
rows <- character(0)
for (nm in names(s)) for (fam in c("bcPower", "yjPower")) {
  p <- car::powerTransform(s[[nm]], family = fam); m <- summary(p)
  rows <- c(rows, paste0('{"sample":"', nm, '","family":"', fam, '","x":', j(s[[nm]]), ',"lambda":', j(unname(p$lambda)), ',"confInt":', j(m$result[1, 3:4]), ',"lrt":', j(m$tests[, 1]), "}"))
}
p <- car::powerTransform(neg, family = "yjPower")
rows <- c(rows, paste0('{"sample":"neg","family":"yjPower","x":', j(neg), ',"lambda":', j(unname(p$lambda)), ',"confInt":', j(summary(p)$result[1, 3:4]), ',"lrt":', j(summary(p)$tests[, 1]), "}"))
yj <- character(0)
for (l in c(-1.5, 0, 0.5, 1, 2, 2.7)) yj <- c(yj, paste0('{"lambda":', l, ',"y":', j(car::yjPower(neg, l)), "}"))
cat("PT {\"R\":\"", R.version.string, "\",\"car\":\"", as.character(packageVersion("car")), "\",\"powerTransform\":[", paste(rows, collapse = ","), "],\"yjPower\":{\"x\":", j(neg), ",\"cases\":[", paste(yj, collapse = ","), "]}}\n", sep = "")
S <- list(A = c(NA, 5, 7, 8, NA, 12, 11, 13, 15, 14, NA, 18, 17, 21), B = c(NA, NA, 5, 7, 8, 12, 11, 13, 15, 14, 18, 17, 21, NA), C = c(5, 7, NA, 8, 12, 11, NA, NA, 15, 14, 18, NA, 17, 21))
out <- character(0)
for (nm in names(S)) for (ty in c("trend", "level")) {
  x <- S[[nm]]; z <- x; z[1] <- x[!is.na(x)][1]
  v <- as.numeric(tsSmooth(StructTS(ts(z), type = ty))[, "level"])[is.na(x)]
  out <- c(out, paste0('{"series":"', nm, '","type":"', ty, '","x":', gsub("NA", "null", j(x)), ',"structTS":', j(v), "}"))
}
cat("NK {\"R\":\"", R.version.string, "\",\"cases\":[", paste(out, collapse = ","), "]}\n", sep = "")
# a seasonal series (BSM, frequency 4) with a missing first value, and the 90% interval of car
x <- c(NA, 8, 12, 9, 6, 9, NA, 10, 8, 10, 14, 11, 9, 12, 15, 13, 10, NA, 17, NA)
z <- x; z[1] <- x[!is.na(x)][1]
s <- tsSmooth(StructTS(ts(z, frequency = 4), type = "BSM"))
cat("BSM {\"x\":", gsub("NA", "null", j(x)), ",\"structTS\":", j((as.numeric(s[, "level"]) + as.numeric(s[, "sea"]))[is.na(x)]), "}\n", sep = "")
cat("CI ", j(confint(car::powerTransform(mtcars$mpg), level = 0.9)), "\n", sep = "")
