# 1.47.0 A / C4 独立コードレビュー

対象ブランチ: `chatgpt/w147-review-a`
土台: `9f9d1d10bd55d05d761c0e2ba772bc5faa0c9e5b`
実装先端として依頼文に示された SHA: `ab477d00f`

## 所見

### RA1

| 項目 | 内容 |
|---|---|
| ID | RA1 |
| 重さ | low |
| 場所 | `src/format/warningCatalog.ts:954` |
| 要約 | `numeric-text` の検証が有限数に限定されず、`Inf`・`Infinity`・`NaN` も有効値として受け入れます。 |
| 再現 | `translateWarning('Ratio n0 / n1 is Inf and outside the range.\\n\\n                       Test results may not be accurate.', { tag: 'ja', labels: {}, messages: {}, terms: {} })` |
| 期待と、起きると考える結果 | 設計書 6 節の placeholder 境界値は有限数を要求しています。非有限値は型不一致として原文 fallback にすべきですが、現在の正規表現は `Inf` を通し、警告を日本語へ翻訳します。値自体は保持されますが、placeholder の型契約より広い受け入れです。 |
| 確かさ | 確実 |

### RA2

| 項目 | 内容 |
|---|---|
| ID | RA2 |
| 重さ | low |
| 場所 | `src/format/warnings/ja.ts:14,17-18` |
| 要約 | 日本語訳で半角語・数値と日本語の間に必要な半角スペースが複数箇所で欠けています。 |
| 再現 | `timeseries.auto-arima.guerrero-positive` の「Guerrero法」「Box-Coxパラメータ」、`alpha-below-minimum` の「alphaが」「alpha=0.01に」など。 |
| 期待と、起きると考える結果 | 指示書 3 節の日本語表記規則では、半角の語・数と日本語の間に空白を 1 つ置きます。現状の訳文は既存 format 辞書の表記規則と一致せず、画面表示で語境界が詰まります。 |
| 確かさ | 確実 |

### RA3

| 項目 | 内容 |
|---|---|
| ID | RA3 |
| 重さ | medium |
| 場所 | `scripts/warnings/collect-tsdoc.mjs:32-35,116-119` |
| 要約 | 実行対象外の言語タグの fenced block を黙って除外し、その `@example` を未検査のまま通します。 |
| 再現 | `@example` に ```r または ```bash のコードブロックだけを置くと、`codeBlocks()` は空配列を返し、`if (!blocks.length) continue` で失敗にも除外記録にもなりません。 |
| 期待と、起きると考える結果 | 設計書 5 節 7 項は、実行できない例を黙って skip せず、理由の解消または明示的な除外レビューを要求しています。現在の collector は対象外言語の例を集計数にも失敗一覧にも含めないため、「全 TSDoc example を監査した」という結果を過大に見せる可能性があります。 |
| 確かさ | 確実 |

## 指示書 3 節の確認

1. **訳の照合の誤り:** RA1 を確認。完全一致を先に引き、pattern は anchored regex の全体一致で候補数が 1 の場合だけ使う実装を確認しました。placeholder 名の辞書間一致は module 初期化時と試験で検査されています。一方、placeholder の値域検査は kind ごとに異なり、RA1 のとおり有限数の境界が仕様より広いです。
2. **台帳と実際の文の食い違い:** 読んだが所見なし。inventory 365 レコード、source classification / supplement、warning catalog、文字列連結・テンプレート用 pattern、および `test/warningInventory.test.ts` の照合を確認しました。固定文・テンプレート・variable の分類と ID 参照が試験で検査される構造を確認しました。
3. **8 言語の訳:** RA2 を確認。8 辞書の ID 集合・空訳・placeholder 名の一致を確認し、代表として固定文、数値・識別子 placeholder、改行を含む警告、CLM の意図的 passthrough を照合しました。日本語の空白規則に不一致があります。全翻訳文の自然さを全言語で校閲したという意味ではありません。
4. **既存の表示との互換:** 読んだが所見なし。英語辞書と template の一致、未知文 fallback、warnings list のみの変換、`toBlocks` / `format` / `print` の経路、元の warning 配列を変更しない実装を確認しました。
5. **`src/internal/warnings.ts` の監査の口:** 読んだが所見なし。collector は内部モジュールの export で、公開 entry の再 export や package exports への追加は見当たりません。collector は `reportWarnings` の depth 判定後に呼ばれ、handler と同じ distinct message / 初出順の配列を受けます。通常の handler は collector 未設定時に従来どおりです。
6. **監査の道具:** RA3 を確認。`collect-runtime.mjs` と Vitest setup helper の collector 接続、全 test 実行後の検証、TSDoc 抽出・実行・失敗記録を確認しました。対象外言語の example を黙って除外する穴があります。
7. **C4:** 読んだが所見なし。`forecastFromArima` の stats `ArimaResult` 正規化、state-space 次元・値の検証、xreg の列数・horizon 検査、予測・区間計算、`forecast()` の dispatch 差分を確認しました。`print-reference.txt` の ARIMA(1,0,0) 17 桁値と ARIMA(2,1,1) の平均・区間を、新規試験の期待値と照合しました。stats fit 用 adapter は forecast 専用の値を捏造せず、既存 forecast fit の経路は共通計算へ集約されています。

## クリーンルームの確認

R、R のパッケージ、GPL のソースは読んでいません。関数本体の表示・ミラー・引用も行っていません。R の実装を思い出して補うこともしていません。確認に使ったのは、このリポジトリ内の TypeScript、試験、設計書、inventory、分類台帳、および `print-reference.txt` に記録された公開呼び出しと print 出力だけです。ウェブ検索は行っていません。
