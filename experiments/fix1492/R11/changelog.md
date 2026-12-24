(What 1.49.1 did wrong.)
- wilcoxTest, two samples with infinite values and ties: an interval could have a finite end where no finite shift is rejected.
- emmeans of glm, lmer and glmer with an `offset` argument, and `counterfactuals`: rows of weight 0 counted in the means.
- survreg with a stratum without an event: a fit below the attainable likelihood without a warning.
- clmm with a missing weight: emmeans stopped with an unclear error or took other rows.
