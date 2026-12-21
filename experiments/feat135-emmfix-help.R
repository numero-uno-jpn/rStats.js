# feat135-emmfix-help.R: the help pages read for the four unresolved emmeans items of 1.35.0 (emmfix): emmeans
# (weights), ref_grid (counterfactuals, at), joint_tests (showconf, cov.reduce) and test.emmGrid (joint).
for (tp in c("emmeans", "ref_grid", "joint_tests", "test.emmGrid")) print(help(tp, package = "emmeans", help_type = "text"))
