Draft of a report to pROC's author (for the user to send; 1.28.0, experiments/tests128-log.md sections 9 to 11, 14
and 15). Not sent by Claude.

---

Subject: var(method = "obuchowski") omits the A-B covariance term (var(r) != cov(r, r))

Dear Dr. Robin,

I believe the Obuchowski variance in pROC 1.19.1 omits a term.

With f and g the derivatives of the binormal AUC with respect to A and B, and, per case,
V(A) = 1 + B^2/R + A^2/2, V(B) = B^2 (1 + R) / (2R), Cov(A, B) = A B / 2 (Obuchowski and
McClish 1997, Table 1; R = controls / cases), the delta-method variance is

  f^2 V(A) + g^2 V(B) + 2 f g Cov(A, B).

var(roc, method = "obuchowski") returns (f^2 V(A) + g^2 V(B)) / ncases, without the last
term, for the full and the partial AUC, while cov(roc1, roc2, method = "obuchowski")
includes the corresponding cross terms. As a result the variance of a curve differs from
its covariance with itself:

  library(pROC)
  set.seed(42)
  ctrl <- round(rnorm(30, 0, 1), 2); cas <- round(rnorm(25, 1, 1.3), 2)
  resp <- c(rep(0, 30), rep(1, 25))
  r1 <- roc(resp, c(ctrl, cas), quiet = TRUE)
  var(r1, method = "obuchowski")      # 0.00546643305413341
  cov(r1, r1, method = "obuchowski")  # 0.00487208369048923 (includes the term)

power.roc.test uses this variance together with cov for both the roc-object and the
parameter-list interfaces. For example,

  power.roc.test(list(A1 = 1.2, B1 = 1, A2 = 0.8, B2 = 1.1, rn = 0.3, ra = 0.4,
                      delta = 0.1), ncontrols = 60, ncases = 50)$power

gives 0.4304; with the term included in both curves' variances it would be 0.5826.

Is the omission intentional? If not, I think the variance should add f * g * A * B
(per case) in both the full and the partial branches.

Best regards
