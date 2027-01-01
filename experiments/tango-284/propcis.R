# PropCIs::scoreci.mp on tables of pairs: small, large, one-sided, without discordant pairs, all discordant; prints JSON
# (PropCIs is not in the oracle image: install it into a folder and give that as R_LIBS)
set.seed(284); k <- 240
n <- c(sample(2:12, 80, TRUE), sample(13:100, 80, TRUE), sample(c(300, 1600, 20000, 1000000), 80, TRUE))
p <- runif(k)^2; s <- rbinom(k, n, p); b <- rbinom(k, s, sample(c(0, 0.1, 0.5, 0.8, 1), k, TRUE)); c <- s - b
level <- sample(c(0.5, 0.8, 0.9, 0.95, 0.99, 0.999), k, TRUE)
out <- vapply(seq_len(k), function(i) { r <- tryCatch(as.numeric(PropCIs::scoreci.mp(b[i], c[i], n[i], level[i])$conf.int), error = function(e) c(NA, NA)); if (length(r) == 2) r else c(NA, NA) }, c(0, 0))
f <- function(v) paste(ifelse(is.na(v), "null", format(v, digits = 17, trim = TRUE, scientific = FALSE)), collapse = ",")
g <- function(v) paste(sprintf("%d", as.integer(v)), collapse = ",")
cat(sprintf('{"b":[%s],"c":[%s],"n":[%s],"level":[%s],', g(b), g(c), g(n), paste(level, collapse = ",")))
cat(sprintf('"lower":[%s],"upper":[%s]}\n', f(out[1, ]), f(out[2, ])))
