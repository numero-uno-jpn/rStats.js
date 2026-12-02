# 1.34.0 X1 (すべての export に R との照合があることを確かめる試験) の報告

担当: briefs/check-2026-12.ja.md の X1。実装 (src/) と TSDoc は変えていない。git の状態を変える操作はしていない。

## 1. 作ったもの

| ファイル | 内容 |
|---|---|
| `test/comparisons.json` (新規) | 台帳。export する一意の名前 848 個すべてについて、`compared` (試験ファイルと読むフィクスチャ)、`exempt` (R に相当するものがない理由)、`pending` (照合がまだない) のどれか 1 つ。1 関数 1 行 |
| `test/comparisons.test.ts` (新規) | 台帳の検査 (5 件、0.1 秒) |
| `experiments/check134-X1-log.md` (新規) | 試行錯誤の記録 (時系列) |
| `test/compare134.test.ts` (新規) | 間接にしか照合していなかった 18 関数を、R の値と直接比べる試験 (既存のフィクスチャ 12 本 + 新しい 1 本) |
| `oracle/compare134.R` → `test/fixtures/compare134.json` (新規) | R の `spec.taper` の値 (arm64、R 4.6.2) |
| `CONTRIBUTING.md`・`CONTRIBUTING.ja.md` | 「R との照合の仕組み」の手順に 4 番目「台帳の項目」を追加 (英日同じ内容) |

### 台帳の形

```json
"besselI": [{ "test": "test/bessel.test.ts", "fixture": "test/fixtures/besselI.json" }],
"rcauchy": [{ "test": "test/random.test.ts", "fixture": "test/fixtures/rother.json", "via": "test/helpers/randomCall.ts" }],
"alias": [{ "test": "test/rest133aov.test.ts", "fixture": "test/fixtures/rest133.json#rest133-modeltables" }],
```

- `fixture` は `test/fixtures/<name>.json`、`<name>.mpmath.json` (mpmath の参照値)、または `<group>.json#<実験名>`
  (`test/helpers/experimentFixture.ts` の `experimentR` で読むもの)。`experiments/*.json` を直接読む形は受け付けない
  (B の作業の後、それだけが照合元の関数はない)。
- `via`: 試験ファイルの中に関数名が出ず、test/helpers の補助が呼ぶ場合 (乱数の 11 関数: fixture の `fn` で
  `randomCall.ts` が振り分ける)。

### 試験の内容 (文字列の有無だけで判定。壊れにくさを優先)

1. export (`scripts/areas.mjs` の 14 分野の `src/entries/<area>.ts` を実際に import して `Object.keys`) のすべてに項目がある。
2. 項目の名前はすべて export されていて、2 つの節に重ならない。
3. `compared` の各項目: 試験ファイルがある / 関数名を識別子として含む (via なら補助が含み、試験が補助を import する) /
   フィクスチャのファイルがある / 試験がフィクスチャを読む形 (`...Fixture(`・`...Suite(`・`loadReference(`・`experimentR(`・
   `fixtures/`) を含み、フィクスチャの名前 (`.json`・`.mpmath` を除いた名前、または実験名) を語として含む / `#実験名` なら
   group の JSON の `experiments` にその鍵がある / via ならフィクスチャがその関数名を `"名前"` で含む。
4. `exempt` の理由が 20 文字以上。
5. `pending` が空 (空でない間は一覧を出して失敗する)。

限界: 「試験がその関数の値を実際にフィクスチャと比べているか」までは見ない (試験の見直しの範囲)。フィクスチャ名を語として
探すのは、`fixtureSuite({ name })` のように変数で名前を渡す試験 (log1p・extradist) があるため。関数名とフィクスチャ名が同じ
場合はこの検査は弱い (関数を呼ぶだけで名前が出る) が、「フィクスチャを読む形を含む」も要るので、フィクスチャを読まない試験は通らない。
わざと壊した台帳 (export の項目を消す、存在しない名前を足す、試験ファイルを取り違える、via のフィクスチャを取り違える) で
1〜3 が失敗することを確かめた。

## 2. 台帳の作り方と確認

- 付録 A の手順 (`briefs/check-2026-12/scripts/map2.mjs`) を一時ディレクトリに写し、HEAD の試験 (B の追加を含む) で流し直した。
  直したこと: 文ごとに「到達する関数」と「読むフィクスチャの名前」(文字列、`import x from "./fixtures/*.json"`、
  `experimentR` の実験名、宣言を通した伝播) を対応させた。
- 候補が複数あるときの選び方: フィクスチャを読む呼び出しの形でその名前が出る (+4)、名前が関数名と同じ (+3)、フィクスチャの
  本文が関数名を `"名前"` で含む (+2)、試験ファイル名とフィクスチャ名が対応 (+1)、同点なら試験の中で関数名とフィクスチャの
  参照が近いもの。`experiments/*.json` の直読みは選ばない。
- 確認: 選んだ組すべてが上の試験 3 を通る。さらに「関数名の出る最も内側の `it` ブロックがそのフィクスチャを参照するか」で
  機械的に分け、参照しない約 100 組を手で見た。大半は表で回す試験 (descriptive・matrix-ops・pwr・powerStats・mcompPMCMR の
  `["名前", 関数]` の表、helpers134) で照合あり。手で見て照合でなかったもの: `specTaper` (閉じた式の 1 点だけ。R とは specPgram
  経由)、`kenwardRoger` (尺度の検査だけ。R とは内部の `kenwardRogerAt` 経由)、`setWarningHandler` (meta134 で呼ぶだけ。exempt に)。
  ほかに無作為に選んだ 14 組と、偽の組を生みやすい名前 (`rank`・`beta`・`range`・`df` などの汎用のフィクスチャ名) の組も確かめた。
- 付録 A の「照合なし」27 関数 (B の後) の行き先: SS 系 8 関数は B の helpers134 へ (付録 A の方法が `(M as any)[c.model]` を
  追えなかっただけ)、log1p の 4 関数は変数名で渡す fixtureSuite (付録 A の方法では照合ありだったが名前の対応が取れなかった)、
  乱数の 11 関数は via。残りは下の 3・4 節。

## 3. 照合を足した関数 (18)

`test/compare134.test.ts` (293 件。各関数の試験が使う R のフィクスチャをそのまま使う):

| 関数 | R の相手 (フィクスチャ) | 比べるもの | 許容 |
|---|---|---|---|
| `qqPlotData` | qqnorm・qqline (plotstats、9 標本) | 点 (NA を除く)、傾き・切片、線の両端 | 2e-15・1e-14 |
| `boxplotData` | boxplot.stats (plotstats) | 5 数・n・notch・外れ値、名前つきの 3 群 | 完全・1e-15 |
| `densityPlotData` | density (plotstats、7 核 × 標本) | 格子・曲線・bw・n、rug | 1e-14 (格子)、1e-11 (山の高さ比) |
| `lmDiagnosticsData` | lm の影響の量 (plotstats の cars・mtcars・weighted) | 当てはめ値・(重みつき) 残差・rstandard・√|rstandard|・hat・Cook | 1e-12 |
| `histPlotData` | hist (hist.json、28 件) | breaks・mids・counts・density、hist の結果を渡す形 | 1e-14 |
| `ecdfPlotData` | ecdf (ecdf.json) | 階段から読んだ Fn(q) | 1e-15 |
| `acfPlotData` | acf (acf.json の lh: 相関・共分散・偏) | 棒、帯 ±qnorm(0.975)/√n.used (plot.acf の式、R の n.used) | 1e-13・1e-15 |
| `forecastPlotData` | forecast の meanf (forecastSimple.json、3 水準) | 点予測・各水準の区間 | 1e-12 |
| `rocPlotData` | pROC の roc (roc.json、全ケース) | 曲線 (1 - 特異度・感度・閾値)、Youden の最大 | 1e-13 |
| `coefPlotData`・`predictionBandData` | lm の confint・predict (lm.json) | 係数 (別名の NA を含む)・区間、当てはめ・信頼帯・予測帯 | 1e-12 × 条件数/1000 (lm の試験と同じ考え) |
| `qccPlotData`・`cusumPlotData`・`ewmaPlotData` | qcc 2.7 (qcc.json の全ケース) | 統計量・中心・管理限界・状態 (限界外/連)、累積和と違反、EWMA と限界と違反 | 1e-11〜1e-12 (R 管理図の確率限界は 1e-6) |
| `blandAltmanPlotData` | BlandAltmanLeh (blandAltman.json) | 点・3 本の線・6 つの区間 | 1e-14 |
| `kenwardRoger` | pbkrtest の vcovAdj・get_Lb_ddf (emmeans123.json) | rStats.js 自身の lmer の当てはめで | ri 1e-8、cr 1e-6、rs 1e-4 (θ の最適化の差) |
| `specTaper` | `spec.taper` (新しい compare134.json、35 件) | 値、p = 0.6 の誤りの文 | 1e-15 |

- すべて一致。違いは見つからなかった (R と違う所もなし)。
- `kenwardRoger` の rs (相関のあるランダム傾き) は 1.5e-5 ずれる。emmeans123 の試験が lme4 の θ で 1e-9 一致を確かめているので、
  これは当てはめの θ の差 (emmeans の試験の許容 2e-4 と同じ理由)。
- 書きながら直したこと (試験の側): qqnorm の NA (描画は除く)、lm の別名の係数 (R の `coefficients` は NA を含み coefTable は
  含まない)、qcc の NA の限界 (null)、ewma の新データの統計量 (R の結果のフィクスチャにない)、blandAltman の誤りのケース
  (rStats.js はエラー、R は NaN。既存の試験で扱い済み) は飛ばした。

## 4. 照合のない関数 (exempt 5、pending 0)

| 関数 | 理由 |
|---|---|
| `fromRows`・`toRows` | 行と列の並べ替え。R のデータフレームに比べる相手がない |
| `setWarningHandler` | rStats.js の警告の送り先の仕組み (warningHandler.test.ts で検査) |
| `rarcsine` | R にも参照の package にも arcsine 分布がない (d/p/q は mpmath と照合)。parcsine との適合度で検査 |
| `binomDiffEquivalenceTest` | R に相当する検定がない (D0500)。双対の binomDiffCI は R と照合、独立に解いた score 方程式と比較 |

R に相当するものがあるのに照合のない関数は残っていない (pending は空)。
plot の関数は依頼文の例では「R の描画関数が値を返さないもの」として exempt の候補だったが、どれも並べている数値は R の関数
(qqnorm・boxplot.stats・hist・acf・predict・qcc など) が返すので、exempt にせず照合を足した。

## 5. 確認

- `npx tsc --noEmit`: 通る。
- `npx vitest run test/comparisons.test.ts test/compare134.test.ts`: 2 ファイル 298 件すべて通る。
- R: `npm run oracle -- compare134` (arm64、数秒)。他のエージェントの rstats-oracle のコンテナが終わるのを待ってから流したが、
  ほぼ同時に別の amd64 のコンテナが始まり、数秒だけ重なった。
- 試行錯誤の記録: `experiments/check134-X1-log.md`。

## 6. 提案

### CHANGELOG (案)

- A test (`test/comparisons.test.ts`) checks that every exported function is compared with R or with a high-precision
  reference: `test/comparisons.json` names, for each export, the test file and the fixture it reads, or the reason
  the function has no counterpart in R (5 functions: `fromRows`, `toRows`, `setWarningHandler`, `rarcsine`,
  `binomDiffEquivalenceTest`). A new export without an entry fails; CONTRIBUTING describes the rule.
- The plot data of `/plot` that rearranges results (`qqPlotData`, `boxplotData`, `densityPlotData`,
  `lmDiagnosticsData`, `histPlotData`, `ecdfPlotData`, `acfPlotData`, `forecastPlotData`, `rocPlotData`,
  `coefPlotData`, `predictionBandData`, `qccPlotData`, `cusumPlotData`, `ewmaPlotData`, `blandAltmanPlotData`),
  `kenwardRoger` (pbkrtest's `vcovAdj` and `get_Lb_ddf`) and `specTaper` (`spec.taper`, `oracle/compare134.R`) are
  compared with R's values directly (they were compared only through the functions they call).

### 差異 DB

追加の候補なし。

### その他

- 付録 A の方法 (文の到達) は「同じ describe の中の自己整合の検査」も照合に数える。台帳の試験は文字列の検査なので、
  それを見分けるのは各試験の見直しの範囲に残る (今回は 3 関数を見つけて直した)。
- 台帳の項目は 1 関数 1 組 (最も確かなもの)。ほかの試験ファイルでも照合している関数は多い。
