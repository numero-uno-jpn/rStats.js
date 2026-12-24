# New or changed warnings and errors (block A)

| function | text | condition |
|---|---|---|
| survfit (formula) | warning "Offset term ignored" | the formula has offset() |
| glmnetPredict | RangeError "the fit used an offset: give the offset of the rows of newx (option offset)" | fit with a nonzero offset, no `offset` |
| mediate | RangeError naming offset() | a model's formula has offset() |
| lda | RangeError "offset() terms are not supported by lda" | formula with offset() |
| ppr | RangeError "offset() terms are not supported by ppr" | formula with offset() |
| loess | RangeError "offset() terms are not supported by loess" | formula with offset() |
| rma, rmaMv | RangeError "offset() terms are not supported by the moderator formula (mods)" | mods formula with offset() |
