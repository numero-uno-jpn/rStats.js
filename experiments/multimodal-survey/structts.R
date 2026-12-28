# The log-likelihood of structTS's variances by R's own filter (KalmanLike on the model of StructTS with the variances put
# in), against R's fit: in.csv (id, type, freq, loglik, coef, y) to out.csv
d <- read.csv("/work/in.csv", colClasses = c("integer", "character", "integer", "numeric", "character", "character"))
num <- function(s) as.numeric(strsplit(s, " ")[[1]])
one <- function(i) {
  y <- ts(num(d$y[i]), frequency = d$freq[i])
  fit <- tryCatch(suppressWarnings(StructTS(y, type = d$type[i])), error = function(e) NULL)
  if (is.null(fit)) return(data.frame(id = d$id[i], js = d$loglik[i], r = NA, rAtJs = NA, rAtR = NA))
  at <- function(v) {
    mod <- fit[["model0"]]
    k <- length(v) - 1
    mod$V[] <- 0
    for (j in seq_len(k)) mod$V[j, j] <- v[j]
    mod$h <- v[k + 1]
    # (Lik is (log(s2) + mean log F) / 2 with s2 = mean v^2 / F)
    k <- KalmanLike(y, mod, nit = -1L)
    -0.5 * length(y) * (2 * k$Lik - log(k$s2) + k$s2 + log(2 * pi))
  }
  data.frame(id = d$id[i], js = d$loglik[i], r = fit$loglik, rAtJs = at(num(d$coef[i])), rAtR = at(unname(fit$coef)))
}
write.csv(do.call(rbind, lapply(seq_len(nrow(d)), one)), "/work/out.csv", row.names = FALSE)
