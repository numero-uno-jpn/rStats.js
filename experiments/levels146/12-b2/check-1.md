# check-1 (区切り 1〜4 への検査、土台 8eecc1aa4)

4 つの区切りをまとめて確かめました。型のエラーと試験の失敗があります。細かい内容は同じフォルダの 2 つのファイルにあります。

- `check-1-tsc.txt`: `tsc --noEmit` のエラー 28 件 (ファイル・行・内容)
- `check-1-failures.json`: 落ちた試験 19 件 (試験の名前と、期待と実際の値)

| 検査 | 結果 |
|---|---|
| typecheck | **エラー 28 件** |
| 試験 (新しい 4 ファイルと format・meta などの既存 44 ファイル、計 48 ファイル・1201 件) | **6 ファイル・19 件が失敗** |
| 日本語の API の検査 (`scripts/api-ja-extract.mjs`) | 型のエラーのため動かない (typedoc が止まる) |

## 直してほしいこと

1. **8 言語の辞書の鍵の重複:** `heterogeneityTest` が、8 つの辞書 (`locale.ts`・`ja.ts`・… の `messages`) で 2 回ずつ定義されています (TS1117)。すでにある鍵を足したためです。新しく足す鍵は、既存の鍵と重ならないか確かめてください。
2. **src の型のエラー** (`check-1-tsc.txt` の src の行)
   - `families.ts` の `unknown` の扱い 3 か所
   - `metaextra.ts` の metainf・metacum・trimfill の戻り値の型 (exactOptionalPropertyTypes: 任意の欄に `undefined` を入れない。欄そのものを省く)
   - `metaother.ts` 377 行の `studlab: undefined` (同じ理由)
3. **試験の型のエラー:** 試験が、関数にない選択肢を使っています。src の署名を確かめて書き直してください。
   - `cmdscale` の `eig`、`isoMDS`・`sammon` の `trace`
   - `cuminc` の 3 番目の引数の形
   - `metagen` などの `sm`: `MetaCommonOptions` に `sm` はありません。各関数の選択肢の型を確かめてください
4. **既存の試験の失敗**
   - `test/format.test.ts` の `families > metagen`・`families > rma`: スナップショットと違います。meta の表示を変えたので、意図した変更なら、報告に「スナップショットの更新が要る」と書いてください (更新は私がします)。意図しない変更なら直してください。
   - `test/formatDictionaries.test.ts` の 7 言語: `term TE (forestPlotData)` の語が辞書にありません。英語以外の 7 言語の `terms` に足してください。
5. **新しい試験の失敗 12 件:** `check-1-failures.json` を見て、試験と実装のどちらが違うのかを決めて直してください。手本 (`print-reference.txt`) と合わない所は実装を直します。

直したら push してください。次の check で同じ検査と、通ったら全体の試験を流します。
