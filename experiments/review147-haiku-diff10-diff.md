# Review (anthropic/claude-haiku-5.5): diff10

the change from origin/main, chunk 10. Model anthropic/claude-haiku-5.5 via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/review147-haiku/diff10-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/models/emmeans.ts:1 | The new else-if in summaryOf adds 'Degrees-of-freedom method: user-specified' whenever grid.df is set, but grid.df appears to be set for ordinary model grids (lm, glm) too, so a plain fit with no df option gets a spurious note. It should only fire when the user supplied df. | medium | not_confirmed |
| H1 | src/models/emmeans.ts:925 | In bindSimple, a label variable such as "contrast" is not in a part's `variables`, so every row of the bound grid gets "." for it. The contrast names are lost from simple = "each" output. | high | not_confirmed |

## Confirmed by the model (to be checked before fixing)

Confirmed by the model: 0 of 2
