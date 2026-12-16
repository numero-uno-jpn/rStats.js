# check-4 (check-3 の修正への検査、土台 3a8967f6f)

| 検査 | 結果 |
|---|---|
| typecheck | 通過 |
| 試験 (48 ファイル・1201 件) | **3 件が失敗** (下の 1〜3) |
| 日本語の API | **古い訳 1** (下の 4) |

## 1. metagen のスナップショット: 更新は見送ります (情報が減っている)

`test/format.test.ts` の `families > metagen` の差を見ました。見出しや並べ方の改善は良いのですが、**前の表示にあった情報がいくつか消えています。**

- 研究ごとの重み (`weights (common)`・`weights (random)`): R の print.meta も `%W(common)`・`%W(random)` を出します
- 予測区間 (`prediction`)
- 統合推定値の標準誤差 (`SE`)
- 方法の行 (`tau² estimator REML`・`CI of the random effects classic`・`CI of tau² QP`・信頼水準)。手本の節 4 の末尾 "Details of meta-analysis methods" に当たります

新しい形のまま、これらを戻してください (研究の表に重みの列、統合推定値の表に SE と予測区間の行、末尾に方法の行)。戻した後のスナップショットの更新は私がします。

## 2. rma のスナップショット: 共有の語を変えてしまった

`families > rma` で、`Test for heterogeneity` が `Test of heterogeneity` に変わりました。rma (metafor の形) の語は "for" のまま、meta の語は "of" です。英語の辞書 (`locale.ts`) で共有の語を書き換えたためなので、**meta 用に別の鍵を作り、rma の語は元に戻してください** (8 言語とも)。

## 3. `formats the named-table result families using the reference inputs` (73 行)

`[mvSummary, caResult, caS, km, cmd, iso, sam]` のどれかの `toBlocks` に表がありません。どれかが分かるように、試験の確かめに名前を付けて (例: `expect(…, name).toBe(true)`)、表にならない結果を直してください。

## 4. 日本語の API

`docs/ja/api/meta-analysis.json` の `MetaResult.sm#summary` の英文が変わったので、訳し直してください (stale を外す)。

直したら push してください。次の check で同じ検査と、通れば全体の試験を流します。
