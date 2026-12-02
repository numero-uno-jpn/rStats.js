# check 2026-12 (1.34.0): qnbinom near the largest double, public functions only.
# rStats.js gave NaN (size 7.2e306 to 7.33e306) and Infinity (7.34e306 to 7.49e306) for prob = 0.04; what does R give?
sizes <- c(5e306, 7e306, 7.1e306, 7.2e306, 7.3e306, 7.34e306, 7.4e306, 7.48e306, 7.49e306, 7.5e306)
for (s in sizes) {
  cat(sprintf("qnbinom(0.5, %.4g, prob = 0.04) = %.17g; upper: %.17g; 24 size = %.17g\n", s,
              qnbinom(0.5, s, prob = 0.04), qnbinom(0.5, s, prob = 0.04, lower.tail = FALSE), 24 * s))
}
for (s in c(1.2e308, 1.4e308)) {
  pr <- if (s == 1.2e308) 0.55 else 0.45
  cat(sprintf("qnbinom(0.5, %.4g, prob = %g) = %.17g\n", s, pr, qnbinom(0.5, s, prob = pr)))
}
cat(sprintf("qnbinom(0.5, 7.3e306, mu = 24 * 7.3e306) = %.17g\n", qnbinom(0.5, 7.3e306, mu = 24 * 7.3e306)))
cat(sprintf("qnbinom(0.5, 1e308, mu = 1e308) = %.17g\n", qnbinom(0.5, 1e308, mu = 1e308)))
cat(sprintf("pnbinom(1.752e308, 7.3e306, prob = 0.04) = %.17g\n", pnbinom(1.752e308, 7.3e306, prob = 0.04)))
cat(sprintf("pnbinom(1.68e308, 7e306, prob = 0.04) = %.17g\n", pnbinom(1.68e308, 7e306, prob = 0.04)))
cat(R.version.string, "\n")
