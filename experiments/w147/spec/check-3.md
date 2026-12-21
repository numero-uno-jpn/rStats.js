# check-3 (土台 7348bfa98)

Claude がこのブランチの先端で流した検査の結果です (experiments/w147/tools/check-branch.sh)。

| 検査 | 結果 |
|---|---|
| `tsc --noEmit` | エラー 0 件 (`check-3-tsc.txt`) |
| 試験 | 763 件のうち失敗 1 件 (`check-3-failures.json`: 試験の名前と、期待と実際)。対象: test/categories.test.ts test/docExamples.test.ts test/rIndexDoc.test.ts test/rNames.test.ts |
| 日本語の API (`scripts/api-ja-extract.mjs`) | untranslated 58, stale 29。新しい TSDoc の項目は、このコミットで `docs/ja/api/*.json` に入っています (訳して stale を外す) |
| `npm run spec:validate` | 終了コード 0 (`check-3-spec.txt` に fail・error の行が 2 行) |

失敗があれば、それぞれのファイルを読んで直し、push してください。直す必要のない失敗 (試験の期待が古いなど) は、報告に理由を書いてください。
