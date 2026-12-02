# 組 C の追加 2 件 (metacont の sd 0・trimfill の 3 研究未満) と ROM/MLN の平均 0: 完了報告

briefs/check-2026-12.ja.md「追加: 組 C で見つかった R との違い 2 つ」の作業。R の実験は experiments/check134-meta-log.md
(check134-meta1〜3.R とその .json)、照合は oracle/meta134.R → test/fixtures/meta134.json → test/meta134.test.ts。
x86_64 R 4.6.2・meta 8.5.0。git は触っていない (コミットは主セッション)。

## 1. 変更したもの

### metacont (src/meta/metaother.ts)

- 一方 (または両方) の群の sd が 0 の研究は meta と同じく重み 0: seTE は NaN (R の NA)、TE は MD・ROM でそのまま、
  **SMD では NaN** (R も NA)。併合・k・Q とその自由度・tau2・ランダム効果・HK・予測区間はすべて「その研究を除いた
  当てはめ」と一致する (R で 3 つの sm × REML/DL × classic/HK の 12 通り、片群・両群で確認。差はゼロ)。
- 警告の文言はブリーフの文 (それは metamean のもの) ではなく、R の metacont の
  **`Note, studies with non-positive values for sd.e or sd.c get no weight in meta-analysis.`**。
  ROM の負の比があるときは `NaNs produced` の後 (R の順)。handler には "metacont" で渡る。
- 全研究が sd 0 のときは従来どおりエラー (`meta: no study with a finite estimate and standard error`、metamean と同じ)。
  R は k = 0・全部 NA を返す (差異の提案 3)。

### trimfill (src/meta/metaextra.ts)

- 重みのある研究が 3 未満なら `RangeError("trimfill: minimal number of three studies for trim-and-fill method")`
  (R の警告 `Minimal number of three studies for trim-and-fill method` と NULL に対応)。1・2 研究、3 研究中 1 つが sd 0、
  metabin の二重ゼロで 2 研究残る場合も同じ (R もこれらすべて NULL)。
- rma の当てはめ: rStats.js の `trimfill` は `MetaResult` しか受け取らない (metafor の trimfill.rma に当たる関数はない)
  ので、対象は meta の当てはめだけ。
- R は重みのない研究を含む当てはめに対して **`n observation(s) dropped due to missing values`** を出す (check134-meta2・3)。
  これを当てはめ自身の警告の後に足した (handler には "trimfill" で、この注記だけが渡る)。組 C のテスト
  (test/resultWarnings134.test.ts の metamean sd 0 の trimfill) をこれに合わせて直した。

### 同じ研究を含む他の出力 (R に合わせた)

R で調べた結果、sd 0 の研究 (と、metabin の二重ゼロ・metamean の sd 0・ROM/MLN の NaN など、重みのない研究一般) の扱い
が rStats.js と違っていたので、指示 (「すべての出力で R に合わせる」) に従って合わせた。TS からは理由を区別できないので、
重みのない研究すべてに効く。

- **metacum / metainf**: R は研究ごとに 1 行 (重みのない研究も)。metacum ではその行は直前の行の繰り返し (先頭なら全部 NA)、
  metainf ではその研究を除いた行 = 全体の当てはめ。rStats.js はこれまで重みのある研究だけの行を返していた (行数が違った)。
  先頭・中・末尾・2 つ・metabin の二重ゼロで照合。
- **metaSubgroup**: R は重みのある研究のない部分群も levels に残す (k.w 0、推定値・Q は NA)。Q.b、df.Q.b (研究のある部分群の
  数 - 1)、df.Q.w、Q.w.common はその部分群を除いて計算。rStats.js はその部分群を落としていた。metacont と metabin で照合。
  tauCommon の設計行列は研究のある部分群だけで作る。
- **metabias**: trimfill と同じ `n observation(s) dropped due to missing values` (R は Egger・Begg・Thompson・Harbord・Peters
  の全部で出す)。
- **metareg**: metafor の `1 study with NAs omitted from model fitting.` / `2 studies with NAs omitted from model fitting.`
  (rma 自身の警告の前)。
- forest / funnel の描画用データ: その研究の行は区間 NaN・重み 0% (metamean の sd 0 と同じで、変更なし)。

### 変えた TSDoc

`metacont` (sd 0 の扱い)、`metainf`・`metacum` と `MetaInfluenceResult` (1 研究 1 行)、`MetaSubgroupResult.levels`・
`df.Q.b`・`df.Q.w`、`MetabiasResult.warnings`、`metareg` (注記)、`trimfill` (@throws と注記) と `TrimfillResult.warnings`。
docs/r-functions.md は再生成不要 (test/rIndexDoc.test.ts は通る)。日本語 API 訳 (docs/ja/api/*.json) の該当項目は
stale になるので訳し直しが要る。

### テスト

- 新規 test/meta134.test.ts (11 件): sd 0 の全出力 (20 通り)、警告と handler、全研究 sd 0 のエラー、部分群 (metacont 2 通り・
  metabin)、metacum/metainf (5 通り × 4)、trimfill/metabias/metareg の値と注記、trimfill のエラー、ROM/MLN の平均 0。
  tau2 の区間の端は R の uniroot の停止 (D0668) のため絶対 2.5e-4 で比べる。
- 新規 oracle/meta134.R → test/fixtures/meta134.json (`npm run oracle -- meta134`、amd64)。metacum/metainf の metabin は
  method = "Inverse" (下の「気づいたこと 1」のため)。
- 実行: `npx vitest run test/meta*.test.ts test/resultWarnings134.test.ts test/netmeta.test.ts test/rIndexDoc.test.ts`
  すべて通過、`npx tsc --noEmit` エラーなし。

## 2. ROM / MLN で平均 0 (記録のみ、変更なし)

R (check134-meta1、test/meta134.test.ts の最後の describe で固定):

- その研究は TE -Inf・seTE Inf・重み 0・警告なしで、**k に数える** (5 研究なら k = 5)。
- Q・**df.Q (= 3 = 重みのある研究 - 1)**・tau2 (REML・DL) とその区間・I2・H・共通効果・ランダム効果の推定値は、その研究を
  除いた当てはめと一致する。つまり **Q の自由度と tau2 は正しい k を使う**。
- 一方で **df.predict = 4 (k - 1)** で予測区間が狭くなる (ROM REML: lower.predict -0.0956、除いた場合 -0.1293)。
  **HK では df.random = 4 で、HK の尺度 Σw(y - μ)²/(k - 1) も 4 で割る** (seTE.random 0.03787 対 0.04373)。
  部分群の **df.Q.w もその研究を数える** (3、正しくは 2)。trimfill は `NA/NaN/Inf in foreign function call` で止まる。
- rStats.js はその研究を除く (k = 4) ので、値はすべて「除いた当てはめ」と一致する (Q・tau2 は R と同じ、k・予測区間・HK は違う)。
  R の誤り (重みのない研究を k に数えて t の自由度と HK の尺度に使う) の疑いが強い。報告するかはユーザーの判断。

## 3. CHANGELOG の案

### Fixed

- `metacont`: a study with a standard deviation of 0 in either group gets no weight, as in meta: its standard error
  is NaN (R's NA; its estimate too with `sm: "SMD"`), it is left out of the pooled values and of k, and R's note
  "Note, studies with non-positive values for sd.e or sd.c get no weight in meta-analysis." is returned in `warnings`
  (after "NaNs produced") and passed to the warning handler. Before, its standard error came from the other group's
  sd alone (too small) and the study was pooled.
- `trimfill`, `metabias`: R's note "n observation(s) dropped due to missing values" when the meta-analysis has studies
  without weight; `metareg`: metafor's "n study / studies with NAs omitted from model fitting.".

### Changed

- `trimfill` throws a RangeError with fewer than three studies with weight (R warns "Minimal number of three studies
  for trim-and-fill method" and returns NULL); before, two studies gave a result.
- `metacum` and `metainf` give one row per study, as meta, also for a study without weight (an NA estimate or
  standard error, such as metabin's double-zero study): `metacum` repeats the row before (NaN when no study with
  weight comes before it), `metainf` gives the full fit. Before, such studies had no row.
- `metaSubgroup` keeps a subgroup whose studies all have no weight, with k.w 0 and NaN values, as meta; the
  between-subgroup statistics use the subgroups with studies. Before, such a subgroup was left out of `levels`.

## 4. 差異 DB の案

1. ROM / MLN の平均 0 — class: `r-bug` (疑い。確定前なら `design-choice` でも)、function: `metacont`, `metamean`
   (rFunctions: `meta::metacont`, `meta::metamean`)
   - EN: "With `sm: "ROM"` (metacont) or `"MLN"` (metamean) and a mean of 0, meta gives the study TE -Inf and no weight
     but counts it in k: Q's df and tau2 leave it out, while the prediction interval's df (k - 1), Hartung-Knapp's df
     and scale (divided by k - 1) and the subgroups' df.Q.w count it, and trimfill fails. rStats.js leaves the study out
     of k (k one less), so its prediction and Hartung-Knapp intervals are those of the meta-analysis without the study."
   - JA:「`sm: "ROM"` (metacont) や `"MLN"` (metamean) で平均が 0 の研究に、meta は TE -Inf・重み 0 を与えるが k には数える。
     Q の自由度と tau2 はその研究を除くのに、予測区間の自由度 (k - 1)、Hartung-Knapp の自由度と尺度 (k - 1 で割る)、
     部分群の df.Q.w は数え、trimfill は止まる。rStats.js はその研究を k に数えない (k が 1 少ない) ので、予測区間と
     Hartung-Knapp の区間はその研究を除いたメタ分析のものになる。」
2. trimfill の 3 研究未満 — class: `design-choice`、function: `trimfill`
   - EN: "`trimfill` with fewer than three studies with weight throws an error; meta's trimfill warns \"Minimal number of
     three studies for trim-and-fill method\" and returns NULL."
   - JA:「重みのある研究が 3 未満の `trimfill` はエラーにする。meta の trimfill は \"Minimal number of three studies for
     trim-and-fill method\" と警告して NULL を返す。」
3. 全研究に重みがない — class: `design-choice`、function: `metacont`, `metamean` (metabin・metainc などの pool 系も同じ)
   - EN: "A meta-analysis in which no study has weight (every sd 0 in `metacont` or `metamean`, every estimate NA) is an
     error; meta returns k = 0 with NA everywhere."
   - JA:「どの研究にも重みがないメタ分析 (`metacont`・`metamean` で sd がすべて 0、推定値がすべて NA) はエラーにする。meta は
     k = 0 ですべて NA を返す。」

組 C の報告 (C-done 2.5 と差異案) の「metacont / sd 0」「trimfill / 3 研究未満」の案は、今回の修正で 1 つ目は不要、
2 つ目は上の 2 に置き換わる。

## 5. 気づいたこと (変更していない。要判断)

1. **metacum / metainf は metabin の MH・Peto でも逆分散で併合する** (R は元の方法で併合し直す)。metabin (MH) の二重ゼロの
   例で R と TE が 0.04〜0.06 違った。テストでは method = "Inverse" にして回避。既存の差異 DB に記載が見当たらない。
   差異として記録するか直すかの判断が要る。
2. **metagen の seTE = 0**: R は `Zero values in seTE replaced by NAs.` と警告して重み 0 (k は 1 減る、seTE = NA と同じ)。
   rStats.js はエラー (`TE must be finite and seTE finite and positive`)。入力検査として意図的なら差異 DB に記載を、
   metacont と揃えるなら R に合わせる (今回は変えていない)。
3. **metamean の sd 0**: 重み 0・k から除く・警告は R と同じだが、その研究の seTE が R の NA に対し rStats.js は 0
   (metacont は今回 NaN にした)。揃えるなら seTE を NaN にする 1 行の変更。
4. **metacont ROM の負の比**: その研究の seTE は R では NA、rStats.js は計算値 (TE は両方 NaN、併合には影響なし)。
5. **重みのある研究が 1 つ**: R は seTE.predict と df.predict を NA にする。rStats.js は seTE.predict を計算し df.predict は 0
   (lower/upper.predict は両方 NaN/NA)。metagen の 1 研究でも同じはず。
6. R の `metainf` の "Omitting" 行と `metacum` の行の `k` は rStats.js の結果に無い (行の数だけ R と合わせた)。

## 6. ファイル

- 変更: src/meta/metaother.ts (metacont)、src/meta/metaextra.ts (metaSubgroup・metabias・metareg・metainf・metacum・
  trimfill)、test/resultWarnings134.test.ts (trimfill の注記 1 行)
- 新規: oracle/meta134.R、test/fixtures/meta134.json、test/meta134.test.ts、experiments/check134-meta1.R/.json、
  check134-meta2.R/.json、check134-meta3.R/.json、experiments/check134-meta-log.md、この報告
- 作業ツリーにある Rplots.pdf (05:54) は私の実行より前からあるもので、私の実験は作っていない。
