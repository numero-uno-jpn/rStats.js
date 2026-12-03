# 1.35.0 統合の仕上げ: 報告

作業ツリー `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/wt/integ` (ブランチ dev/features-1.35、土台 `163c4ae9` を確認)。
push・tag・Issue はしていない。サブエージェントは起こしていない。一時ファイルは `tmp/integ-work/` の下だけ。R の実行は
`--memory 1200m` (demo:r は `RSTATS_ORACLE_MEMORY=1200m`)。R・GPL のソースは読んでいない (デモの R のコードは公開の関数を
呼ぶだけ)。判断はすべて推奨どおり (一覧は `briefs/features-1.35/to-confirm.ja.md`)。

## 1. したこと

1. **CHANGELOG**: 1.34.1 の内容の見出しを `## 1.34.1 - unreleased` に変え (CHANGELOG を読む試験は `test/demo.test.ts` だけで、
   `## Unreleased` から次の `\n## ` までを未公開とみなす。1.34.1 の節は「公開済み」の側に入るが、新しい名前は含まないので通る)、
   その上に 1.35.0 の `## Unreleased` を書いた (前書き、Added を分野ごとに、Changed に互換性の変化、Fixed、Documentation)。
   新しい関数 21 個と新しいオプションをすべて名前で挙げた。
2. **差異 DB**: 新しい項目 38 個 (D1044〜D1081) を `add` で足し、15 項目を書き換えた (2 節)。試験と src の仮の番号
   (NEW-diag-1〜3、NEW-emmeans-1〜3、NEW-metafor-1・3、NEW-mixed-1〜4) を D 番号に置き換え、KNOWN の理由の古い文
   (`test/fuzz135-emmixed.test.ts` の JOINT_CONF、`test/degenerate134b-emmeans.test.ts` の joint.empty_cell: D0843 の
   「(confounded) は提供しない」) を D1047 に直した。レビューの記録 `differences/review/2026-12-03-claude-1.35.txt`
   (23 行: verdict の根拠とタグの修正) を `review-apply`。`render`・`check` 済み (1081 項目、66 報告)。
3. **README・README.ja.md** の機能の表 (混合モデル・推定周辺平均・生存・診断・一致・メタ分析・検出力・その他の検定) と混合モデルの
   説明の段落、**ROADMAP・ROADMAP.ja.md** (状態に 1.35.0、完了した分野の表に 1.35.0 の分、「決めて含めていないもの」を残りだけに
   して理由つきで書き直し: 推定周辺平均の行は削除)、**llms.txt** (emmeans、混合モデル、生存、時間依存 ROC、検出力、診断と一致、
   metafor)、**docs/api-reference.md (英日)** の推定周辺平均・生存時間解析・時間依存 ROC・metafor の節にコード例と説明を足した
   (コード例は esbuild でまとめて流して動くことを確かめた)。
4. **デモの例**: 13 件を `demo/examples.json` に足した (3 節)。`npm run demo:r` で R の値を作り (472 件、既存の 459 件の値は
   変わらず)、`NOT_IN_DEMO_YET` を空にした。題は「名前: 補足」の形、版の番号なし、人名は英字、tolNote の日本語はです・ます調で
   「(一致は約 n 桁)」(デモの文言の方針どおり)。
5. **Choices の一覧** `briefs/features-1.35/to-confirm.ja.md`: A. ユーザーの判断が要る残りもの 14 項目、B〜F. 各分野の Choices
   (emmeans 22〜32、混合モデル 1〜12、metafor 13〜34、diag・diag2・diag3、fixes 1〜5) を、決めた内容・推奨の理由・別の選択肢・
   影響の表で。G. 統合で決めたこと 4 項目。
6. **版**: package.json と lock を 1.35.0 (`npm version 1.35.0 --no-git-tag-version`)、demo/app.js の VERSION を v1.35.0、
   README・README.ja.md の状態、CDN の URL (README 英日、docs/api-reference 英日、docs/plotting 英日)、大きさの表
   (`npm run size`: README 英日の表、本文の rstats.js 492 KB、分野の転送量 38 KB (special) 〜 468 KB (tests)、
   docs/performance.md 英日の表と本文、ROADMAP 英日の Size の 464 → 492 KB)。分野の転送量は dist/<分野>.js と、それが
   import する dist/chunks/ の合計の gzip (`tmp/integ-work/transfer.mjs` で計算)。

## 2. 差異 DB の追加と書き換え

### 追加 (38 項目、版はすべて 1.35.0)

| D 番号 | 分類 | 内容 (元の案) |
|---|---|---|
| D1044 | r-inaccurate | 偏りの補正を厳密な導関数で (NEW-emmeans-1) |
| D1045 | design-choice | 対比と regrid の sigma、multLevs のエラー |
| D1046 | r-fails | counterfactuals (lmer、尺度、事前の重みの SE: NEW-emmeans-2。fixes の glm × 1e−300 の文も) |
| D1047 | r-inaccurate | (confounded) の行 (NEW-emmeans-3) |
| D1048 | design-choice | 比較の矢印の細部 |
| D1049 | design-choice | emmPlotData の列 (1.23.0 からの既存の違い) |
| D1050 | r-inaccurate | glmer のプロファイル区間 (NEW-mixed-1) |
| D1051 | r-bug (suspected) | 分散パラメータのある族のブートストラップの SD (NEW-mixed-2) |
| D1052 | r-fails | ブートストラップの当てはめ直し (NEW-mixed-3) |
| D1053 | r-bug (suspected) | simulate の newdata の二項の試行回数 (NEW-mixed-4) |
| D1054 | design-choice | simulateGlmer の逆ガウスの応答 |
| D1055 | r-inaccurate | 一般化 Q の区間 (NEW-metafor-1) |
| D1056 | r-fails | R の Q_a の分布が崩れる所の GENQM (NEW-metafor-3) |
| D1057 | design-choice | rma の weights と vcalc の rvars |
| D1058 | design-choice | clubSandwich の robust |
| D1059 | r-inaccurate | rmaGlmm の試験的な尺度 (RD・PR の ML は fixes の後の文に直し D1079 を参照) |
| D1060 | r-fails | rma の新しい推定量の尺度 |
| D1061 | design-choice | rma.mv の空間の range は複数の初期値から |
| D1062 | r-inaccurate | 空間の range の confintRmaMv |
| D1063 | r-fails | rma.mv の退化した入力 |
| D1064 | r-bug (suspected) | GEN 1 列の AIC |
| D1065 | r-fails | rma.mv の新しい構造の尺度 |
| D1066 | design-choice | rma.mv の R・dist・sparse (大圏距離なしも) |
| D1067 | r-bug (suspected) | 対応のない Venkatraman の割合 (NEW-diag-2) |
| D1068 | r-bug (suspected) | 最良の閾値での ci.coords (NEW-diag-3) |
| D1069 | r-bug (suspected) | 点の少ない PaBaLarge (NEW-diag2-2) |
| D1070 | design-choice | blandAltmanRegression・blandAltmanRepeated (NEW-diag2-6) |
| D1071 | r-inaccurate | 欠測のある psych の ICC (NEW-diag2-3) |
| D1072 | design-choice | wilcoxTOST と logTOST (NEW-diag2-4) |
| D1073 | r-inaccurate | ph2single (diag の design-choice の案) |
| D1074 | r-inaccurate | clinfun の gsdesign (NEW-diag2-5) |
| D1075 | r-inaccurate | power.stratify (NEW-diag3-2) |
| D1076 | r-bug (suspected) | パイロットの powerCT・ssizeCT (NEW-diag3-3) |
| D1077 | r-inaccurate | epiSssimpleestc (NEW-diag3-5) |
| D1078 | design-choice | ssizePaired2x2 |
| D1079 | r-inaccurate | identity リンクの AGQ の glmer (fixes、表の行) |
| D1080 | r-inaccurate | crr の共変量の尺度 (fixes、表の行) |
| D1081 | r-fails | coxph の重みの尺度 (fixes、表の行) |

### 書き換え (15 項目)

| D 番号 | 内容 |
|---|---|
| D0843 | 推定周辺平均の「用意していないもの」から 1.35.0 で足したもの (比較の矢印も) を外し、D1044〜D1049 を参照 |
| D0884 | metafor の「提供しないもの」を cvvc・大圏距離・type "HT"・ほかの当てはめのパッケージ・leave1out/cumul・図に |
| D0796 | survivalROC の「KM だけ」を NNE の違い (NEW-diag3-1) に (版 1.35.0) |
| D0644 | crr の「cengroup を拒否」を cengroup の分散の違い (NEW-diag-1) に。分類を design-choice から r-bug (suspected) に |
| D0497 | ICC: 欠測は REML の経路で受け付け、`lmer: false` だけ完全データ。`variances` |
| D0502 | diagnosticTests: Youden 指数と NND を返す (diag の design-choice の案をここに) |
| D0504 | mcreg: すべての方法。PBequi・TS の解析的区間なし (NEW-diag2-1 をここに) |
| D0501 | pROC: 未提供を percent・ci.se・ci.sp・ci.thresholds に |
| D0891 | 1.28.0 の未提供から Venkatraman・平滑化・ci.coords を外す |
| D0621 | coxph の残差: スコア・dfbeta・dfbetas は coxphResiduals に |
| D0618 | glmer の未提供から simulate・confint・profile を外し、分散パラメータのプロファイル (D0674) に |
| D0663 | exact2x2 の errbound 0 に pb > pc の文を追記 (NEW-diag3-4) |
| D0666・D0667 | PM と同じく PMM の根と se.tau2 の文を追記 |
| D1042 | glmer の分離の警告 (1.34.1 の行) を 1.35.0 の挙動に (fixes の案。版 1.35.0) |

1.34.1 の未解明の仮の番号 (NEW-emmixed-3・4・6、NEW-meta-3、NEW-models-6) は差異 DB に項目がなく (1.34.1 の範囲)、試験の
KNOWN の理由に残したまま。修正済みの誤りの名前 (BUG-*) は実験の記録の名前として試験と src のコメントに残した。

## 3. デモの例 (13 件)

| id | タブ | 新しい関数・オプション | 許容誤差 |
|---|---|---|---|
| emm-bias-twosided-cf | models | biasAdjust、両辺の式、counterfactuals | 1e-8 |
| emm-comparison-arrows | plots | emmPlotData の comparisons | 1e-8 |
| lmer-bootmer | models | bootMerLmer、confintLmer の boot、simulateLmer の newdata・allowNewLevels・newparams | 1e-6 (理由つき) |
| glmer-agq-profile-boot | models | nAGQ 5 の confintGlmer (プロファイル)、bootMerGlmer | 1e-4 (理由つき) |
| coxph-residuals-crr-cengroup | survival | coxphResiduals (3 型)、survfit の scale、crr の cengroup | 既定 |
| survival-roc-nne | survival | survivalROC の NNE (span の 2 つの窓、lambda) | 既定 |
| roc-venkatraman-multiclass | tests | rocTest の venkatraman、multiclassRoc、smoothRoc、ciCoords | 既定 |
| diagnostic-youden-nnd | survival | diagnosticTests の youden・nnd | 既定 |
| method-comparison-agreement | survival | mcreg の LinReg・WLinReg・TS・PaBaLarge、blandAltmanRegression、blandAltmanRepeated (R は lm と aov で式) | 1e-10 |
| tost-log-wilcox | tests | logTOST、wilcoxTOST | 既定 |
| trial-designs-power | tests | ph2single、ssizePaired2x2 (R は powerPaired2x2 の列を探索)、epiSssimpleestb・c、powerEpiInt (2 形)、ssizeEpiInt、ssizeStratify、powerStratify (R は ssize.stratify の境を二分法で)、powerCT・ssizeCT・powerEpi のパイロットの形 | 既定 |
| gsdesign | tests | gsdesignNormal (無益性の境界つきも)、gsdesignBinomial、gsdesignSurvival | 5e-4 (理由つき) |
| meta-genq-car-vcalc | meta | rma の PMM・GENQ (weights)・GENQM、rmaMv の R と CAR (成分を固定)、vcalc の time2 | 1e-9 |

R のコードの工夫: counterfactuals は emmeans が当てはめとデータを大域環境から探すため、`g$call$data <- d` と
`do.call(emmeans::ref_grid, list(g, counterfactuals = "A"))` (オブジェクトを呼び出しに埋める) にした。bootMer の統計量は
`function(f) lme4::fixef(f)` (clean-room の検査が関数を値として渡すことを拒むため)。clubSandwich の CR2・GENQ の区間・
rmaGlmm の新しい尺度・ICC の欠測は R と許容内で合わない (D1055・D1058・D1059・D1071) ので例にしていない。

## 4. 確認の結果

| 確認 | 結果 |
|---|---|
| `npx tsc --noEmit -p tsconfig.json` | エラー 0 |
| 全体の `npx vitest run` | 831 ファイルすべて通過、8871 件通過・34 件 skip・失敗 0 (329.8 s。fuzz135-realdata も時間切れなし) |
| `npm run test:browser` | 16 / 16 と 16 / 16、デモ 1507 / 1507 (「R との比較」は 472 / 472 が一致、ページのエラーなし) |
| `npx --yes typedoc@0.28.20 --emit none` | 警告 0 |
| `node scripts/api-ja-extract.mjs` | 10201 項目、未訳 0・stale 0 |
| `node scripts/option-keys.mjs --dry-run` | 0 changed files |
| `node scripts/r-index.mjs` | 再生成して差分なし |
| `node scripts/differences.mjs check` | ok: 1081 項目、66 報告 |
| `node scripts/r-experiment-check.mjs experiments/feat135-*.R oracle/_*135*.R` | 109 ファイル、違反 0 |
| デモの R (`demo/examples.R`) の同じ検査 | 新しい例の違反 0 (既存の例の `unclass` など、末尾の `exists` は以前から) |
| `npm run demo:r` | 472 件、既存 459 件の R の値は変わらず |

## 5. 残ったもの

- `briefs/features-1.35/to-confirm.ja.md` の A1〜A14 (ユーザーの判断): イメージへの statmod・clubSandwich・sp の追加、mcr と
  TOSTER の許可、分散パラメータのプロファイルの基準、boot_t_TOST、emmPlotData の列名の既存の違い、Zou 2013、PBequi・TS の
  解析的区間、R の誤りの疑いの報告 (D0644、D1051、D1053、D1064、D1067、D1068、D1069、D1076、D0663 の追記) など。
- 1.34.1 の未解明の仮の番号 (NEW-emmixed-3・4・6、NEW-meta-3、NEW-models-6) は差異 DB にない (1.34.1 の範囲)。
- 公開のとき: CHANGELOG の `## 1.34.1 - unreleased` と `## Unreleased` に日付と版 (1.34.1 を先に出すなら、そちらの公開の後に
  この枝へ取り込み直す)。
- 統合の作業中に、別の作業ツリー `wt/diag` から amd64 の R のコンテナ (`oracle/boottost.R`) が動いていた (私のものではないので
  触れていない)。boot_t_TOST の作業が別に進んでいる可能性がある。
