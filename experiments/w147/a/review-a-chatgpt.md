# 1.47.0 A / C4 独立コードレビュー（再検証版）

対象実装: `ab477d00f222857c1628e2275172c901bf3a6251`
対象ブランチ: `chatgpt/w147-a`
土台: `9f9d1d10bd55d05d761c0e2ba772bc5faa0c9e5b`
報告ブランチ: `chatgpt/w147-review-a`

## 結論

前回報告の RA1 は、実際の警告生成経路を確認した結果、実装不具合としては撤回する。追加で、警告監査スクリプトの並列実行設定と C4 の数値比較許容差に問題を確認した。

### RA1（撤回）

前回は `numeric-text` が `Inf`・`Infinity`・`NaN` を受け入れることを、設計書の `finite-number` 契約違反として報告した。しかし、対象の Williams 警告は `src/htest/williams.ts` で `w = d.n[0] / d.n[i]` を使い、`w` が [1, 6] の範囲外なら警告を生成する。指定された水準に観測がない場合、分母が 0 となり `w` は `Infinity` になり得る。実際の警告文に `Inf` が入る経路があるため、これを拒否すると正当な警告が未翻訳になる。したがって、`Inf` を許す実装は誤りとは判定しない。設計書の placeholder 型を実際の生成域に合わせて改訂すべきである。`NaN` の到達可能性は今回確定できず、別途確認事項とする。

## 所見

### RA2

| 項目 | 内容 |
|---|---|
| ID | RA2 |
| 重さ | low |
| 場所 | `src/format/warnings/ja.ts:14-18` |
| 要約 | 日本語訳で半角英数字と和文の間の空白が複数箇所で欠けている。 |
| 再現 | `Guerrero法`、`Box-Coxパラメータ`、`alphaが`、`alpha=0.01に`、`1回`、`3回以上`。 |
| 期待と、起きる結果 | `docs/ja/api-glossary.md` の表記規則 6・7 は、和文と半角英数字の間、および数字と助数詞の間に半角スペースを置くよう定めている。現在の訳文はこの規則に合わず、既存の日本語 API 文書の表記と不統一になる。 |
| 確かさ | 確実 |

### RA3

| 項目 | 内容 |
|---|---|
| ID | RA3 |
| 重さ | low |
| 場所 | `scripts/warnings/collect-tsdoc.mjs:32-35,116-119` |
| 要約 | TSDoc collector 単体では、未対応言語タグの fenced block を黙って除外する。 |
| 再現 | `@example` に ```r または ```bash の block だけを置くと、`codeBlocks()` は空配列を返し、`if (!blocks.length) continue` で未実行・未記録になる。 |
| 期待と、起きる結果 | WA6 の手順 7 は実行不能な例を黙って skip せず、理由の解消または明示的な除外レビューを要求している。collector を単独実行した場合、対象外言語の例が集計から消える。 |
| 限定 | `test/warningTSDoc.test.ts` は未対応 fenced language を失敗として扱い、現在の `warning:audit` は先に `npm test` を実行するため、通常の一連の監査ではこの穴を検出できる。したがって公式手順全体で現に見逃すとは断定しないが、collector 自体の契約は不完全である。 |
| 確かさ | 確実 |

### RA4

| 項目 | 内容 |
|---|---|
| ID | RA4 |
| 重さ | medium |
| 場所 | `scripts/warnings/collect-runtime.mjs:17-22`、`package.json` の `test` script、`vitest.config.ts` |
| 要約 | runtime audit が、設計書で要求された単一 worker・非並列の Vitest 実行を強制していない。 |
| 再現 | `collect-runtime.mjs` は `run(["test"])` を呼び、`package.json` の `test` は `vitest run`。`vitest.config.ts` に worker 数・file parallelism を制限する設定はない。 |
| 期待と、起きる結果 | WA6 の手順 6 は collector の記録順と共有 capture file を安定させるため、Vitest を単一 worker・非並列で実行するよう明記している。現状は複数 worker が同じ JSONL ファイルへ `appendFileSync` し得る。順序が非決定的になり、同時 append の整合性にも依存するため、監査の再現性を保証できない。 |
| 確かさ | 確実 |

### RC4-1

| 項目 | 内容 |
|---|---|
| ID | RC4-1 |
| 重さ | low |
| 場所 | `test/forecastFromArimaStats.test.ts:5,18-28` |
| 要約 | 17 桁の R 参照値を使う試験の許容差が大きく、17 桁精度の一致を検証していない。 |
| 再現 | `fitTolerance = 3e-5 * Math.max(...y.map(Math.abs))` はこのデータで 0.0051。ARIMA(1,0,0) の17桁 mean/lower/upper、および ARIMA(2,1,1) の mean/区間を、この絶対許容差で比較している。 |
| 期待と、起きる結果 | 17 桁参照値との比較を精度根拠にするなら、許容差はモデル推定誤差と予測計算誤差を分けて定めるべきである。現在の 0.0051 は、表示された参照値の末尾桁より大幅に大きく、予測計算の小さな回帰を検出できない。現状の試験は NaN や大きな誤差の検出には役立つが、17 桁一致の裏付けにはならない。 |
| 確かさ | 確実 |

## 指示書 3 節の確認

1. **訳の照合:** 完全一致を先に引き、pattern は anchored expression の全体一致で候補が1件の場合だけ採用する。複数候補は原文 fallback。placeholder 名の辞書間一致も検査される。RA1 は仕様と生成域の不一致であり、実装バグとは判定しない。
2. **台帳と実際の文:** inventory 365 records (literal 189 / template 88 / variable 88)、literal 166 distinct、template 84 distinct の件数検査、source-position の一意性、分類レコードの一意性と ID 参照を確認した。テストは分類の構造的一貫性を検査するが、分類理由の意味的正しさを機械的に証明するものではない。
3. **8言語の訳:** 8辞書の ID 集合・空訳・placeholder 名の整合性を確認する試験がある。日本語の表記規則違反 RA2 を確認。各言語の全訳文について母語話者相当の自然さを全件校閲したとは主張しない。
4. **既存表示との互換:** warning list 項目だけを翻訳し、未知文 fallback、通常の messages/notes の非翻訳、元の result.warnings の非変更、format / print / toBlocks の経路を確認。handler は英語のまま。
5. **内部監査口:** collector は `src/internal/warnings.ts` 内にあり、entry point や package exports から公開されていない。collector 未設定時の handler 経路も維持されている。
6. **監査ツール:** TSDoc 単独 collector の未対応 language skip (RA3) と、runtime collector の Vitest 並列実行 (RA4) を確認。公式 audit は full Vitest の後に TSDoc collector を実行するが、Vitest を単一 worker に固定していない。
7. **C4:** stats `ArimaResult` の正規化は `series = x.slice()`, `lambda = null`, `biasadj = false`, `drift = false` とし、forecast 専用の統計量を捏造しない。state-space の次元・有限値、学習時 xreg の列長、将来 xreg の列数・horizon・有限値を検査する。AR(1)、差分あり ARIMA(2,1,1)、xreg、警告伝播、fit 非変更、極端スケールの試験を確認した。実装の明白な計算誤りは今回確認できなかった。一方、参照値との試験許容差は RC4-1 のとおり緩い。

## 検査結果・限界

- 対象 SHA は `ab477d00f222857c1628e2275172c901bf3a6251`。レビュー報告ブランチの HEAD はこの実装 SHA ではなく、報告ファイルのみを追加する専用ブランチである。
- 今回のレビュー環境から npm / Vitest / tsc を実行していない。GitHub 上で確認できた check-6 は古い土台 SHA `979480a6b` の結果 (tsc 5 errors、対象試験 280 件中 14 failures) であり、今回の対象 SHA の合否として流用しない。後続ブランチ `chatgpt/w147-a` の check-8 も対象 SHA と異なるため、今回の合否根拠にしない。
- したがって、本報告はソース・設計・試験コードの独立レビューであり、対象 SHA の実行試験合格を保証しない。

## クリーンルームの確認

R、R のパッケージ、GPL のソースは読んでいない。関数本体の表示・ミラー・引用も行っていない。R の実装を思い出して補っていない。根拠は本リポジトリ内の TypeScript、テスト、設計書、inventory、分類台帳、および `experiments/w147/c-studio/print-reference.txt` の公開呼び出しと print 出力のみ。ウェブ検索は行っていない。
