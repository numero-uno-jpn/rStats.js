# oracle-platform: amd64
# RNG kinds added in 1.48.0 B1 (D0613): Wichmann-Hill, Marsaglia-Multicarry, Super-Duper, Knuth-TAOCP, Knuth-TAOCP-2002 and the
# normal kinds Box-Muller and Kinderman-Ramage. Each case: set.seed(seed, kind, normal.kind), then the draws; .Random.seed
# afterwards (as signed integers), and the sum of 250 further uniforms (crosses the 100-value buffer of Knuth's generators).
jv <- function(v) paste0("[", paste0('"', sprintf("%.17g", as.numeric(v)), '"', collapse = ","), "]")
out <- character(0)
add <- function(kind, normal, seed, what, f) {
  RNGkind("default", "default", "default")
  suppressWarnings(set.seed(seed, kind = kind, normal.kind = normal))
  v <- suppressWarnings(f())
  rs <- .Random.seed
  more <- sum(runif(250))
  out[length(out) + 1] <<- sprintf('{"kind":"%s","normal":"%s","seed":%d,"what":"%s","values":%s,"randomSeed":%s,"more":"%.17g"}',
    if (is.null(kind)) "default" else kind, if (is.null(normal)) "default" else normal, seed, what, jv(v), jv(rs), more)
}
for (k in c("Wichmann-Hill", "Marsaglia-Multicarry", "Super-Duper", "Knuth-TAOCP", "Knuth-TAOCP-2002")) {
  for (s in c(1, 2, 123456789, -5, 2147483647)) {
    add(k, NULL, s, "runif", function() runif(10))
  }
  add(k, NULL, 7, "rnorm", function() rnorm(8))
  add(k, NULL, 7, "sample", function() sample.int(100, 8))
  add(k, NULL, 7, "mixed", function() c(rexp(3), rgamma(3, 2), rbinom(3, 10, 0.4), rpois(3, 4)))
  add(k, "Box-Muller", 7, "rnorm", function() rnorm(7))
  add(k, "Kinderman-Ramage", 7, "rnorm", function() rnorm(7))
}
for (nk in c("Box-Muller", "Kinderman-Ramage")) {
  for (s in c(1, 2, 42)) add(NULL, nk, s, "rnorm", function() rnorm(11))
  add(NULL, nk, 5, "rnorm2000", function() c(sum(rnorm(2000)), sum(rnorm(2000)^2)))
  add(NULL, nk, 5, "mixed", function() c(rnorm(1), rt(3, 5), rchisq(2, 3), rnorm(2, 5, 2)))
}
writeLines(paste0('{"cases":[', paste(out, collapse = ","), "]}"), "/out/rngKinds.json")
