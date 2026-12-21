# check-9 (最後の見直しへの検査、土台 a7b6cc4e6) — 仕様の側の完了

## 私が直したこと (このコミット)

- `scripts/rstats-cs/lib/preflight-expr.mjs`: 引数の数の検査が `sameLength` だけを 2 引数としていたため、新しい `anyGreater(a, b)` が解析のエラーになり、自己試験も落ちていました。`anyGreater` も 2 引数にしました。

| 検査 | 結果 |
|---|---|
| `apply-overlays.mjs` | 通過: 役割と尺度 728 欄・columnRoles 94・mapKey role 38、式 906、未対応 1691 (unsupported-structure 661、choice-validation 610、requires-computation 174、requires-fit 136、data-unavailable 110) |
| `test-preflight-expr.mjs`・`spec:validate`・`spec:ui-metadata`・`scaffold.mjs --check` | すべて通過 |
| `verify-preflight.mjs` | 式 906: triggerTrue 894、baselineFalse 752、**verified 752**、parseErrors 0、正しい呼び出しなし 151、未定 2、外れ 1 |

## 決定

- **区切り A・B・C を完了とします。評価器はこの版で確定です** (語彙: length・isFinite・allFinite・allNonNegativeFinite・isInteger・allInteger・sameLength・countDistinct・allMissing・anyMissing・anyDuplicated・countNonZero・countFinite・anyGreater・isGiven と四則演算)。
- 残りの外れ 3 件 (glmAnova #0・kwAllPairsNemenyiTest #0・#2) と正しい呼び出しのない 151 件は、verified にならないので、P5 のとおり警告どまりです。このままにします。
- この後、このブランチを作業ブランチ dev/levels-1.46 に取り込みます。お疲れさまでした。
