# Review (anthropic/claude-haiku-5.5): diff5

the change from origin/main, chunk 5. Model anthropic/claude-haiku-5.5 via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/review147-haiku/diff5-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/format/warnings/en.ts:330 | The class-intervals n-exceeds-distinct and n-equals-distinct messages use the escape \\n, which yields a literal backslash followed by 'n' instead of a line break. The ckmeans messages in the same file use real \n, so the two families are inconsistent. The same escape appears in the es, fr and ja tables. | low | script_error (twice) |

## Confirmed by the model (to be checked before fixing)

Confirmed by the model: 0 of 1
