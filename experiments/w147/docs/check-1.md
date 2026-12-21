# check-1 (土台 e0cfb52e0)

Claude がこのブランチの先端で流した検査の結果です (experiments/w147/tools/check-branch.sh)。

| 検査 | 結果 |
|---|---|
| `tsc --noEmit` | エラー 0 件 (`check-1-tsc.txt`) |
| 試験 | 928 件のうち失敗 4 件 (`check-1-failures.json`: 試験の名前と、期待と実際)。対象: test/format-w147.test.ts test/format.test.ts test/format1442.test.ts test/formatAll.test.ts test/formatAnova1451.test.ts test/formatB2146-stage1.test.ts test/formatB2146-stage2.test.ts test/formatB2146-stage3.test.ts test/formatB2146-stage4.test.ts test/formatData.test.ts test/formatDataUsage146.test.ts test/formatDictionaries.test.ts test/formatLocales.test.ts test/formatWarnings.test.ts test/guide12.test.ts test/report-w147.test.ts |
| 日本語の API (`scripts/api-ja-extract.mjs`) | untranslated 0, stale 0。新しい TSDoc の項目は、このコミットで `docs/ja/api/*.json` に入っています (訳して stale を外す) |
| `npm run spec:validate` | 終了コード 0 (`check-1-spec.txt` に fail・error の行が 2 行) |

失敗があれば、それぞれのファイルを読んで直し、push してください。直す必要のない失敗 (試験の期待が古いなど) は、報告に理由を書いてください。
