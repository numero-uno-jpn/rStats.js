# Review 1.44.3 (GLM-5.3 Flash): diff6

the change from origin/main, chunk 6. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/diff6-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/io/delim.ts:464 | The 1.44.3 isInteger fix implements only half of the stated R 4.6.2 behaviour: " 1" is now read as an integer, but "1 " (trailing blank, which the same comment says R reads as a double) is accepted by neither isInteger nor parseDouble and falls into the COMPLEX branch, so the column is silently returned as complex "0+1i" instead of numbers. | high | script_error (twice) |
| G2 | src/meta/rmaGlmm.ts:237 | The new check in rmaGlmm throws "NA/NaN/Inf in 'x'" for a missing (NaN) moderator, but its own comment says metafor leaves out the study with NA (only Inf stops), so valid input that R fits by dropping the row is now rejected. | medium | not_confirmed |
| G3 | src/io/delim.ts:531 | The new full-width-number feature does not do what its documentation says for full-width blanks: halfWidth converts only digits/signs/point/comma, so a leading U+3000 (the case the documentation explicitly names) makes both isInteger and parseDouble fail and the column stays text, silently. | medium | script_error (twice) |
| H1 | src/io/delim.ts:790 | The rewritten strict error reports the data-record ordinal (i + 1, with header, skipped and blank lines dropped per the new comment), but the sibling fill-warning code two lines below still reports the record's actual text line (recLines[i]), so for the same short row the two messages now name different lines and one of them misreports where the problem is. | low | not_confirmed |

## Confirmed by the model (to be checked before fixing)

Confirmed by the model: 0 of 4
