# check-2 (check-1 の修正)

基準: `cb866567f27e6b6e50445be15f31ad2b6ca7aa7d`

## 修正内容

| 検査 | check-1 | 対応 |
|---|---:|---|
| TypeScript | 6 errors | すべて原因を修正 |
| 試験 | 6 failures | すべて失敗原因を修正 |

- `src/format/locale.ts`: 重複していた英語メッセージキー4件を削除。
- `src/format/report.ts`: 回帰係数配列の型の絞り込みをコールバック外で確定。ANOVA 効果量の信頼水準を割合から百分率へ変換し、無限端点を開区間として表示。
- `test/report-w147.test.ts`: 無限大の負号を実装の数学記号に合わせ、APA形式のp値の先頭ゼロ省略を検証。ロケール一覧を文字列タプルとして型付け。
- `test/format-w147.test.ts`: timepoints の NA 件数を固定値ではなく、入力された推定値・分散行列の実際の欠損セル数と照合。

## 検証上の注意

この作業セッションからローカルの `tsc` / Vitest を実行できないため、修正後の実行結果は未確認。次の検査では `npm run typecheck` と check-1 と同じ試験セットを再実行し、残存エラー・失敗があれば一覧化すること。
