# R097: where the answer of type 1 leaves the definition; p as the double nearest to k/n
cat(R.version.string, "\n")
bad <- function(n, t = 1) { k <- 1:(n - 1); k[sapply(k, function(i) quantile(1:n, i / n, type = t, names = FALSE)) != k] }
for (n in c(10, 20, 50, 100, 200, 1000)) print(c(n = n, wrong = length(bad(n))))
b <- bad(100); print(rbind(k = b, excess = (b / 100) * 100 - b)); k <- setdiff(1:99, b); print(range((k / 100) * 100 - k))
print(sapply(list(d = 1:100, e = 1:100 + 0), function(v) quantile(v, 0.07, type = 1, names = FALSE)))
print(quantile(1:100, 0.07, type = 1, fuzz = 1e-12, names = FALSE))
