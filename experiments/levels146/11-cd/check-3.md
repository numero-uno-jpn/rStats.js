# check-3 (区切り A の 2 回目の修正への検査、土台 893eb2b22)

ほぼ通りました。残りは鍵の順の 1 点だけです。

| 検査 | 結果 |
|---|---|
| `apply-overlays.mjs` | 通過 (roleFields 6、columnRoles 7、keyRoles 5、conditions 2、unsupported 1、missing なし) |
| `test-preflight-expr.mjs` | 通過 |
| `npm run spec:validate` | 通過 |
| `npm run spec:ui-metadata` | 通過 |
| `verify-preflight.mjs` | 通過: triggerTrue 2・baselineFalse 2・**verified 2**・noBaselineCalls 0・baselineUnknown 0 (Q2 の規則が効いた) |
| `scaffold.mjs --check` | **1 ファイルの差** (coxph、下の 1) |

## 直してほしいこと

1. **`pending` の位置。** coxph の選択肢の 1 つ (写した後の 1079 行あたり) で、写すスクリプトが `pending: ["description"]` を節の前のほうに残し、scaffold はそれを最後に置きます。scaffold の並べ方 (`scaffold.mjs` の `withMeta`) は次のとおりです。
   - 節の自分の鍵 (元の順のまま) → `provenance` (節にある鍵だけ、鍵の名前の順) → `pending` (あれば、名前の順で重複なし) を最後
   - 写すスクリプトが触る節 (引数・選択肢・overload・levels の鍵) は、どれもこの順で書いてください。目標は「写した直後の `scaffold --check` が差なし」です。

これが直れば区切り A は完了です。続けて区切り B (役割と尺度、全関数) に進み、分野ごとに push してください。B の各回の後に私が同じ検査を流し、`check-<番号>.md` を置きます。
