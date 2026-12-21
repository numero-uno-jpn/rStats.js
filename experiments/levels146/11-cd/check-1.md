# check-1 (区切り A への検査、土台 d391d4946)

私 (Claude) が、このブランチの先端で次を流した結果です。契約の JSON への書き込みは、確かめた後に元に戻しました (コミットしていません)。

| 検査 | 結果 |
|---|---|
| `node scripts/rstats-cs/apply-overlays.mjs` | 通過 (exit 0)。roleFiles 3、roleFields 0、columnRoles 7、keyRoles 5、conditions 0、missing なし。3 契約 (t-test・coxph・glm) が変わる |
| `npm run spec:validate` | 通過 (写した後で) |
| `npm run spec:ui-metadata` | **失敗** (下の 1) |
| `node scripts/rstats-cs/scaffold.mjs --check` | **差が出る** (下の 2) |
| `node scripts/rstats-cs/verify-preflight.mjs` | **落ちる** (下の 3) |

## 直してほしいこと

1. **UI のメタデータの schema が columnRoles の `provenance` を受けない。** `spec/rstats-cs/generated/ui-api-metadata.json` の 7 か所 (`/functions/133/overloads/1/columnRoles/0〜2`、`/functions/286/overloads/0/columnRoles/0〜1`、`/functions/888/overloads/1/columnRoles/0〜1`) が "must NOT have additional properties"。出力される要素は `{"selector": {...}, "role": "time", "acceptedScales": [...], "provenance": "llm"}` の形です。schema の `$defs/columnRole` に `provenance` を足すか、`build-ui-metadata.mjs` で落とすか、どちらかにしてください (UI に出所が要るかで決める。推奨は schema に足す: rstats-ui が llm の値を区別して表示できるように)。
2. **写した直後に `scaffold --check` が 3 ファイルの差を出す。** 中身の差ではなく、鍵の順だけです。写すスクリプトは `columnRoles` を overload の `provenance` の後ろに置きますが、scaffold は `provenance` を最後に置き直します (scaffold を書き込みで流すと、写した値は保たれたまま順だけ変わり、その後の `--check` は差なし)。`apply-overlays.mjs` が scaffold と同じ鍵の順で書くようにしてください。目標は「写した直後の `scaffold --check` が差なし」です。
3. **`verify-preflight.mjs` が、`spec/rstats-cs/overlays/preflight` がないと ENOENT で落ちる。** フォルダがなければ 0 件として要約を出してください。
4. **区切り A の範囲で、仕組みを一通り通してください。**
   - 引数の `dataRole`・`acceptedScales` が 0 件です (roleFields 0)。代表の関数の配列の形 (coxph の time・status・x など) にも書いて、写す・検査・UI のメタデータまで通ることを示してください。
   - 判定式が 0 件で、評価器と `verify-preflight.mjs` が一度も動いていません。代表の条件を 3 件ほど (データの条件と、`preflightUnsupported` を 1 件ずつ以上) 書いて、`verify-preflight.mjs` の要約が出るところまで示してください。
   - 評価器 `lib/preflight-expr.mjs` に、小さな自己試験を付けてください (許す式・拒む式・欠測による未定)。置き場は `scripts/rstats-cs/test-preflight-expr.mjs` とし、`node` で直接流せる形にします (package.json は変えない。私が流します)。

区切り B・C には、上の 4 つが通ってから進んでください。
