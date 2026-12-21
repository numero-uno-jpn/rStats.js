# meta の a〜e と mediate・rmaGlmm の警告: 完了報告

briefs/check-2026-12.ja.md「追加: 組 B・meta・C2 で見つかったもの」のうち、meta の a〜e、`mediate`、`rmaGlmm` の作業。R の実験は
experiments/check134-meta2-log.md (check134-meta2-a〜d.R とその .json、.txt は Docker の platform 注記だけ)、照合は
oracle/meta134.R (6・7 節を追加) → test/fixtures/meta134.json → test/meta134.test.ts、警告は新しい test/resultWarnings134c.test.ts。
x86_64 R 4.6.2・meta 8.5.0・metafor 5.2.1・lme4 2.0.6。R・GPL のソースは読んでいない (公開関数の出力だけ)。git は触っていない。
並行作業の `heterogeneityIntervals` (k = 2) の変更は metagen.ts の別の箇所で、編集の前に毎回読み直した。

## 1. 変更したもの

### a. metacum・metainf を当てはめの方法で併合 (src/meta/metaextra.ts、metabin.ts、metaother.ts、新規 src/internal/metaRefit.ts)

- R (check134-meta2-a): metacum・metainf の各行は「その段の研究に同じ方法で当てはめ直した結果」と一致 (metabin の MH (OR・RR・RD)・
  Peto × REML・DL、二重ゼロの研究あり・なし、metainc の MH。TE・seTE・tau2 が 1e-9 で一致)。
- `metabin` (MH・Peto) と `metainc` (MH) が、データと options で当てはめ直す関数を WeakMap (`sharedWeakMap`、結果の形は変えない)
  に登録し、`metacum`・`metainf` はあればそれを各段の行 (重みのない研究も含む全行、R の部分集合の呼び出しと同じ) に使う。
  metacum/metainf の options (methodTau など) は当てはめの options に上書き。当てはめ直しの警告は handler に渡さない (unreported)。
  逆分散 (Inverse) と他の関数は従来どおり。
- **ついでに見つかった metabin の不具合**: MH で `methodTau: "DL"` (Q.Cochrane) かつ重みのある研究が 1 つのとき、DL の tau2 が
  0/0 でランダム効果が NaN だった (R は研究の値)。当てはめ直しの metacum の 1 行目で露見。研究 1 つのときは Q.Cochrane の分岐を
  通らないようにした (metaCore の 1 研究と同じ: tau2 NaN、ランダム効果 = その研究)。
- 1 研究 1 行は維持。

### b. metagen の seTE = 0 (src/meta/metagen.ts)

- R: 警告 `Zero values in seTE replaced by NAs.`、その研究の seTE は NA、重み 0、TE はそのまま、k から外れ、併合値はその研究を
  除いた当てはめ (= seTE NA を与えたとき、こちらは警告なし) と一致。
- 同じにした (seTE NaN、w.common・w.random 0、警告は handler に "metagen" で)。全研究 0 は従来の設計 (metacont・metamean の sd
  全部 0 と同じ) で `RangeError("meta: no study with a finite estimate and standard error")` (R は k = 0・全部 NA)。
- 入力検査の文言を `metagen: TE must be finite and seTE finite and non-negative` に (負・非有限は従来どおりエラー)。
  test/metaEdge120.test.ts の正規表現 `/positive/` を `/non-negative/` に直した (1 行)。

### c. metamean の sd 0 (src/meta/metaother.ts)

その研究の seTE を 0 → NaN (R の NA)。併合・k・警告は従来どおり R と同じ。

### d. metacont ROM の負の比 (src/meta/metaother.ts)

平均の符号が群で違う研究の seTE を NaN に (R の NA、TE は従来どおり NaN、`NaNs produced` も従来どおり)。両群とも負 (比は正)
は R も有限の値で併合し、rStats.js も同じ (確認済み)。

### e. 重みのある研究が 1 つ (src/meta/metagen.ts の metaCore)

`seTE.predict`・`df.predict` を NaN に (従来は数値と 0)。予測区間は従来どおり NaN。metagen の 1 研究 (classic・HK)、seTE 0 で 1 つ残る
場合、metacont の sd 0 で 1 つ残る場合、metabin の二重ゼロで 1 つ残る場合 (REML・DL) で R と一致。

### f. mediate (src/causal/mediate.ts)

結果の `warnings` を「2 つのモデルの警告 (各 1 回) → mediate 自身の警告」にし、`reported("mediate", result, modelM, modelY)` で
モデルの警告は handler に渡し直さない (ほかの因果推論の関数と同じ)。`moderatedMediation` の `method: "mediate"` は従来から
Set で重複を除いているので変化なし。

### g. rmaGlmm の内部 glm の警告 — **実施していない (要判断)**

R で確かめた結果、**R の rma.glmm は内部の glm の警告を出さない**:

- check134-meta2-b: 0 のセル・全部事象の表 (OR)、0 件・全件の単群 (PLO)、0 件 (IRLN・IRR) の 7 つのデータ × UM.FS・UM.RS・CM.AL・
  CM.EL × ML・EE (計 46 通り) で、rStats.js の内部 glm が警告する入力でも R の警告は glmer のもの (UM.RS) だけ。glm の警告は 0 件。
- check134-meta2-c: そもそも R の `glm` (既定の設定) はこれらのモデル (等効果・飽和) で警告しない。
- check134-meta2-d: rStats.js が内部の glm に使う設定 (epsilon 1e-12、maxit 200) にすると R の glm も `fitted probabilities numerically
  0 or 1 occurred` を出す。rStats.js の glm はそれに加えて独自の `the linear predictor was still changing at convergence: the data may be
  separated ...` (差異 DB の既存の項、R にない警告) を出す。

つまり rStats.js の内部 glm の警告は、精度のための厳しい設定と独自の分離の警告から来るもので、R の rma.glmm は出さない。結果に
含めると R にない警告が増えるので、**変えずに残した** (glmFit に理由のコメントを追加)。test/resultWarnings134c.test.ts で R の
空の警告と一致すること (29 通り、推定値も 1e-4 で一致) を固定した。決定の前提 (R が出す) が R と違ったので、このままでよいか
ユーザーの判断をお願いしたい。

## 2. 変えた TSDoc (訳の stale の対象)

- `metagen` (seTE 0 の扱いと @throws を追加)
- `MetaResult["seTE.predict"]`・`MetaResult["df.predict"]` (1 研究で NaN)
- `metabin`・`metainc` (metacum・metainf が MH・Peto で当てはめ直す旨)
- `metainf`・`metacum` (各段を当てはめの方法で併合)
- `metamean` (sd 0 の扱いを新たに記述)、`metacont` (ROM の負の比)
- `MediateResult.warnings` (モデルの警告 → 自身の警告)

## 3. テスト

- test/meta134.test.ts: 既存の sd0 の比較から「ROM の負の比の seTE」「1 研究の予測区間」の除外をやめた。新しい describe 2 つ:
  MH・Peto・metainc の metacum/metainf (17 通り × 4 + options の上書き)、逆分散との違いと当てはめ直しが警告を渡さないこと、
  b〜e の全出力 (12 通り) と metagen の警告・handler・エラー。
- 新規 test/resultWarnings134c.test.ts: mediate のモデルの警告 (保持・渡さない・自身の警告の順)、rmaGlmm の glm の警告なし (R と照合)。
- oracle/meta134.R に 6・7 節、fixture を `npm run oracle -- meta134` で再生成 (amd64、既存部分の値は不変を確認)。
- 実行: `npx tsc --noEmit` エラーなし。`npx vitest run` で test/meta*.test.ts (meta・meta127・meta127edge・meta134・metaAnalysis・
  metaEdge120・metaLevel121)、netmeta、resultWarnings134・134b・134c、mediate・mediationEdge・mediationProcedures・causalEdge・
  simSlopes・balance、guide05 (rmaGlmm)、demoPlots・plot・plotEdge121、unknownOptions・warningHandler・docExamples: 24 ファイル
  1063 件すべて通過。
- test/rIndexDoc.test.ts は落ちるが、原因は並行作業の `minRootModulus`・`ocsbCritical` の TSDoc (docs/r-functions.md の再生成待ち)。
  私の変更した関数の索引の行 (TSDoc の最初の文) は変わっていない。

## 4. CHANGELOG の案

### Fixed

- `metacum` and `metainf` pool each step with the method of the meta-analysis, as meta: a `metabin` fit by
  Mantel-Haenszel or Peto and a `metainc` fit by Mantel-Haenszel are refitted on the studies of each step. Before,
  every step was pooled by the inverse variance of the study values (0.04-0.06 off R on the log scale for an MH
  example).
- `metabin` by Mantel-Haenszel with `methodTau: "DL"` and a single study with weight gave a NaN random effect; it is
  the study's estimate, as meta.
- `metamean` with a standard deviation of 0 and `metacont` with `sm: "ROM"` and means of opposite signs: the study's
  standard error is NaN (R's NA); before, 0 and a number (the study had no weight either way).
- With a single study with weight, `seTE.predict` and `df.predict` are NaN (R's NA); before, a number and 0 (the
  prediction interval was already NaN).

### Changed

- `metagen` accepts a standard error of 0 as meta: the study gets no weight (its seTE NaN, out of k) with R's warning
  "Zero values in seTE replaced by NAs."; before, an error. Every standard error 0 is still an error.
- `mediate` returns the warnings of the two models in `warnings` (before its own), as the other causal functions;
  they are not passed to the warning handler again.

## 5. 差異 DB の案

1. 既存の案「全研究に重みがない」(meta-done の 3) に `metagen` (seTE がすべて 0) を加える — class: `design-choice`、
   function: `metagen`, `metacont`, `metamean`
   - EN 追記: "... (every sd 0 in `metacont` or `metamean`, every seTE 0 in `metagen`, every estimate NA) ..."
   - JA 追記: 「... (`metacont`・`metamean` で sd がすべて 0、`metagen` で seTE がすべて 0、推定値がすべて NA) ...」
2. (g を残すなら) rmaGlmm の内部 glm — class: `design-choice`、function: `rmaGlmm` (rFunctions: `metafor::rma.glmm`)
   - EN: "`rmaGlmm` does not return the warnings of its inner glm fits (the equal-effects and saturated models), as
     metafor's rma.glmm gives none: they come from the tighter convergence settings used for precise values and from
     glm's warning on separated data, which R's glm with its default settings does not give."
   - JA:「`rmaGlmm` は内部の glm の当てはめ (等効果・飽和モデル) の警告を返さない。metafor の rma.glmm も出さない。これらの警告は
     精度のための厳しい収束の設定と、分離したデータへの glm の警告から来るもので、既定の設定の R の glm は出さない。」

(a〜e は R に合わせたので差異の項目は不要。meta-done の「気づいたこと」1〜5 はこれで解消。)

## 6. 気づいたこと (変更していない)

1. **metamean の MLN で平均が負の研究**: R は TE・seTE とも NA。rStats.js は TE NaN、seTE は負の数 (sd / (sqrt(n) mean))。どちらも
   重みなしで併合は同じ。d と同じ種類の違いだが指示の範囲外なので残した (直すなら 1 行: `mean < 0` で seTE NaN)。
2. rStats.js の glm の分離の警告は、既定の設定でも R が警告しない飽和モデル (係数 -25.8 で止まる) で出る (差異 DB の既存の項の
   範囲内。報告のみ)。

## 7. ファイル

- 変更: src/meta/metagen.ts、src/meta/metabin.ts、src/meta/metaother.ts、src/meta/metaextra.ts、src/meta/rmaGlmm.ts (コメントだけ)、
  src/causal/mediate.ts、oracle/meta134.R、test/fixtures/meta134.json、test/meta134.test.ts、test/metaEdge120.test.ts (1 行)
- 新規: src/internal/metaRefit.ts、test/resultWarnings134c.test.ts、experiments/check134-meta2-{a,b,c,d}.R と .json・.txt、
  experiments/check134-meta2-log.md、この報告
