# R12: records after the release candidate
- lmerTest with a covariate far from 0 (D1701). Case lmer#933 of rstats-fuzz (42 rows, 12 groups, y ~ x1 + x2 + x2:x1 + (1 | id), x2 from 1000028.1 to 1000505), lmer-far-origin.R, R 4.6.2:
  df 7.578735 7.751759 7.578747 7.751762, F (type III) of x1:x2 1.866304; with x2 - 1000000: df 37.87852 31.51063 32.54449 31.40073, F 0.9522272.
  rStats.js: 32.54449 (x2), 31.40073 (x1:x2), F 0.9522272 for both. In 21 of the 22 cases left of 5000 (seeds 601 to 5600) R agrees once the covariates are moved to 0 (lmer-near-0-22-cases.R); the 22nd (#956) is the unit of the response (D0182).
  A plain y ~ x + (1 | g) at 1e6 + x: R's df 21.99976 for 22.
