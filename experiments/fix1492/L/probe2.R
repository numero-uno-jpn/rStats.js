# car::powerTransform and summary on the issue's samples (public calls only)
a <- (1:40)^2 + 5
s <- list(mpg = mtcars$mpg, hp = mtcars$hp, a = a, five = c(1.2, 3.4, 2.2, 8.9, 15.1),
          neg = c(-3.2, -1.1, 0, 0.4, 1.9, 2.5, 4.8, 9.7, 15.2), two = c(1, 3), three = c(1, 2, 7),
          ties = c(1, 1, 1, 2), big = c(1, 2, 3, 4, 5, 1e6))
for (nm in names(s)) {
  x <- s[[nm]]
  for (fam in c("bcPower", "yjPower")) {
    cat("==", nm, fam, "\n")
    r <- tryCatch({
      p <- car::powerTransform(x, family = fam)
      sm <- summary(p)
      print(unname(p$lambda), digits = 12)
      cat("se", format(sqrt(as.numeric(p$invHess)), digits = 12), "loglik", format(p$value, digits = 15), "\n")
      print(sm$result, digits = 12)
      print(sm$tests, digits = 12)
      "ok"
    }, error = function(e) conditionMessage(e), warning = function(w) conditionMessage(w))
    print(r)
  }
}
