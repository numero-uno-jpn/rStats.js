# mjca with a supplementary variable and the default lambda: the names of the columns do not matter
suppressMessages(library(ca))
i <- 0:23
d <- data.frame(a = c("x", "y")[i %% 2 + 1], b = c("u", "v")[(i * i) %% 3 + 1], c = c("p", "q")[(i %/% 5) %% 2 + 1], d = c("k", "l")[(i %/% 3) %% 2 + 1], stringsAsFactors = TRUE)
f <- function(...) tryCatch(mjca(...)$sv, error = function(e) conditionMessage(e))
print(f(d, supcol = 4)); print(f(d, supcol = 4, lambda = "Burt")); names(d)[1] <- "q 1"; print(f(d, supcol = 4))
d$e <- factor(c("m", "n", "o")[(i * 7) %/% 3 %% 3 + 1]); print(f(d, supcol = 5)); print(f(d, supcol = 4:5))
