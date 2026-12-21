# 1.35.0: robust の CR2 を clubSandwich の手順の説明と突き合わせた報告

作業ツリー wt/metafix (ブランチ dev/metafix-1.35、土台 5fdffb18)。材料は `experiments/metafor135-chatgpt-answer.md` の
項目 5 (外部の読み手による clubSandwich 0.7.0 の手順の説明)、Pustejovsky and Tipton (2018) の本文と式 (arXiv
1601.01981)、sandwich の vcovCL のヘルプ (テキストで表示)、公開の関数の出力、rStats.js 自身のソース。clubSandwich・
metafor・sandwich のソースは読んでいない。答えの URL は開いていない。clubSandwich は手元のどの R のイメージにもない
(`installed.packages()` で確認: rstats-oracle-amd64・rstats-experiments・cloud-r)。記録は `experiments/feat135-cr2-log.md`。

## 結論

**計算は変えていない。rStats.js の CR2・Satterthwaite・HTZ は、説明された clubSandwich の手順とも論文の式とも同じ。**
クラスタ内で分散が違う所の sandwich の HC2 との差は、sandwich の重み付きの clustered HC2 が作業モデルの下で不偏でない
別の推定量だからで、rStats.js の誤りではない。

1. **A_j (CR2 の調整行列)**: 論文の式 7-8 は A_j = D_j' B_j^(+1/2) D_j (D_j は Φ_j = D_j'D_j の上三角の Cholesky 因子、
   B_j = D_j (I − H)_j Φ (I − H)_j' D_j'、ムーア・ペンローズ逆の対称な平方根)。rStats.js の `cr2Parts` はこの式そのもの。
   - 説明の G_j = L_j R_j Θ_j L_j' (R_j = I − H_jj) は、逆分散の重みでは (I − H) Θ (I − H)' = (I − H) Θ ((I − H) X = 0)
     で、その jj ブロックが (I − H_jj) Θ_j = Θ_j − X_j M X_j' なので、論文の B_j の中身と同じ (対称)。
   - rma では Θ_j = diag(vᵢ + τ̂²) が対角なので L_j = Θ_j^(1/2) は転置しても同じで、説明の A_j = L_j' G_j^(−1/2) L_j は
     論文の A_j と同じ行列。説明どおりに試験の中で独立に書いた式と rStats.js が 6.7e-16 (EE・REML) で一致。
   - **添字・転置の違い**: rma.mv の非対角の Θ_j では、説明の形の A_j R_j Θ_j A_j は L_j'L_j になり、基準 (= Θ_j) を
     満たすのは Θ_j = L_j'L_j (L_j が上三角 = 論文の D_j) のときだけ。説明の「Θ_j = L_j L_j'」(下三角) のまま読むと
     基準を満たさない。正しいのは論文の形で、rStats.js はこれを使っている。
   - 逆分散でない重み: 説明の「全クラスタの寄与を含む一般の形」= (I − H) の行全体で作る B_j。rStats.js も同じ。
2. **Satterthwaite** (式 11) ν = (Σ p_j'Φp_j)² / Σ_ij (p_i'Φp_j)²、**HTZ** (式 12-13) η = q(q + 1) / Σ_st Σ_ij
   [p_si'Φp_tj · p_ti'Φp_sj + p_si'Φp_sj · p_ti'Φp_tj]、F = (η − q + 1)/(η q) Q: rStats.js と同じ項。正規化は論文が G
   (作業モデルでの C β̂ の分散)、rStats.js が Ω = E[C V C'] だが、CR2 は作業モデルの下で不偏なので等しい。説明は
   「モーメントから」とだけ書いており、食い違う所はない。
3. **3 % の原因**: 記録の「3 %」はこの例では再現できず、行列で 1.1 % (se で 0.6 %)。sandwich の vcovCL(type = "HC2")
   を whitened model の Bell–McCaffrey など 26 通りの候補と比べたがどれとも一致しないので、設計した実験に切り替えた
   (実験 `feat135-cr2-1`): 推定量は Xβ を消す y の二次形式なので、作業モデルの下の期待値は y = √v_k e_k での値の和。
   - クラスタ内で分散が等しい所: sandwich の期待値 = (X'WX)⁻¹ (全桁)、値は rStats.js の CR2 と 1e-15。
   - 分散が違う所: sandwich の期待値 0.0155785441 に対し (X'WX)⁻¹ は 0.0155761960 (相対 1.5e-4) で、sandwich は
     Bell and McCaffrey の基準を満たさない。rStats.js は丸め誤差まで満たす (試験)。sandwich が正確に何を計算しているかは
     特定していない (clubSandwich = TRUE の参照ではないので不要)。
   - **rStats.js 自身の vcovCL の HC2** (D0525: 白色化したモデルの対称な調整 (I − H*_gg)^(−1/2)) は上の候補の 1 つ
     (whitened) と全桁で同じで、これも作業モデルの下で不偏 (1.7e-15)。Θ_j が単位行列の定数倍でないと基準を満たす解は
     1 つでなく、不偏性だけでは A_j は決まらない。論文の式 7 は Φ = Θ での「対称な解」で、説明の A_j も対称でこれと
     同じなので、clubSandwich に当たるのは robustRma の方 (例で vcovCL と 0.44 % 違う)。vcovCL は変えていない
     (参照は sandwich、D0525 の選択はこの作業の範囲外)。
4. **固有値の切り捨て**: 説明は「1e-12 以下を 0」、rStats.js は「最大値の 1e-12 倍未満を 0」(Φ を 2 の冪で割ってから、
   尺度に同変)。説明の閾値が絶対値なら、B_j の固有値が絶対値で 1e-12 付近の所 (分散が 1e-6 付近、または階数の落ちた
   B_j) だけで違いうる。clubSandwich がないので未確認。rStats.js は変えない (尺度に同変な方が正しい)。

## 足した試験 (`test/metafor135.test.ts`、describe "CR2 against clubSandwich's procedure ...")

- 説明の A_j を試験の中で独立に実装し、rStats.js と 1e-13 (EE・REML、クラスタ内で分散が違うデータ)。
- 作業モデルの下の不偏性 (論文の基準 6・定理 1): Σ_k V(√v_k e_k) = (X'WX)⁻¹ (R の値と 1e-12。分散が違う所と等しい所)、
  利用者の重み (M X'W Θ W X M と)、rma.mv (σ² を固定した非対角の作業モデル、Σ_k V(F e_k) = 当てはめの vb、1e-11)。
  sandwich: 分散が等しい所は rStats.js と一致して不偏、違う所は期待値が 1e-4 を超えてずれる。rStats.js の vcovCL の
  HC2 も不偏で、robustRma の CR2 とは 1e-3 を超えて違う (不偏性だけでは A_j が決まらないことの記録)。
- 変異の確認 (一時的に書き換えて戻した): D_j を下三角の因子にすると rma.mv の不偏性の試験が、HTZ の項を
  (p_si'Φp_tj)² にすると η の試験が落ちる。
- Satterthwaite の ν と HTZ の η を、二次形式 d'Vd の行列を robustRma から偏極で取り出して正規理論の正確なモーメント
  (E = tr(QΦ)、Var = 2 tr(QΦQΦ)、Wishart の全分散) で計算したものと 1e-10 (傾き 2 つ、分散が違うデータ)。

R の値: 実験 `experiments/feat135-cr2-1.R` (→ `.json`、rstats-experiments:4.6.2) を `oracle/_metafor135-cr2x1.R` に写し、
`oracle/metafor135.R` の NAMES に cr2x1 を足して x86_64 で fixture を作り直した (他のキーは変わらないことを確認)。

## 書き直したもの

- `oracle/meta127-behaviour.md` の Choice 21、`briefs/features-1.35/metafor-done.ja.md` の Choice 21 と CR2 の照合の行。
- `experiments/metafor135-chatgpt-answer.md` の「Claude の照合」の項目 5 に追記。
- `src/meta/rmaRobust.ts`: 計算は変えず、内部のコメント (ファイルの先頭と `cr2Parts`) に突き合わせの結果を書いた。
  公開の TSDoc は変えていないので日本語 API の訳は不要。

## 差異 DB・CHANGELOG などの案 (変えていない)

- **D1058** (design-choice) の本文の案:
  - en: `- **robust with clubSandwich** (`robustRma`'s `clubSandwich`, 1.35.0): rStats.js computes the CR2 estimator
    (Pustejovsky and Tipton 2018), Satterthwaite's degrees of freedom and the HTZ test itself; the clubSandwich package
    that metafor calls is not in the reference image. The computation was checked against a description of
    clubSandwich's procedure and the paper's identities (the CR2 matrix exactly unbiased under the working model, the
    degrees of freedom the exact moments). It equals sandwich's vcovCL(type = "HC2") where the variances are equal
    within each cluster and for clusters of one estimate; where they are not, sandwich's weighted HC2 is a different
    estimator (not unbiased under the working model) and the two differ (1 % in the example).`
  - ja: `- **clubSandwich の robust** (`robustRma` の `clubSandwich`、1.35.0): CR2 推定量 (Pustejovsky and Tipton 2018)、
    Satterthwaite の自由度、HTZ 検定は rStats.js が自分で計算します。metafor が呼ぶ clubSandwich パッケージは参照の
    イメージにありません。計算は clubSandwich の手順の説明と論文の恒等式 (CR2 の行列が作業モデルの下で厳密に不偏、
    自由度が正確なモーメント) で確かめました。クラスタ内の分散が等しい所と 1 推定値のクラスタでは sandwich の
    vcovCL(type = "HC2") と一致し、そうでない所では sandwich の重み付きの HC2 が別の推定量 (作業モデルの下で不偏でない)
    のため違います (例で 1 %)。`
  - evidence に `experiments/feat135-cr2-1.R`・`experiments/feat135-cr2-log.md` を足す。
- `briefs/features-1.35/to-confirm.ja.md` の A1 の「CR2 は論文から計算 (sandwich の HC2 と一致する所だけ照合、D1058)」に
  「clubSandwich の手順の説明・論文の恒等式とは突き合わせ済み」を足す案。clubSandwich をイメージに足す価値は残る
  (固有値の切り捨てと、出力そのものとの照合)。
- CHANGELOG・README・ROADMAP: 計算が変わらないので要らない。CHANGELOG の 1.35.0 に CR2 の記述があれば「sandwich と
  3 %」のような数字は 1 % に直す案 (統合の作業ツリーで確認を)。

## 残ったもの

- clubSandwich の出力そのものとの照合 (イメージに足せば、rma.mv・固有値の切り捨て・階数の落ちた B_j も含めて)。
- 階数の落ちた B_j (クラスタが係数を 1 つ決め切る) の試験は足していない (論文の定理 1 の条件の外で、Ω = G も崩れうる)。
- sandwich の重み付きの clustered HC2 が何を計算しているかは特定していない。
- rStats.js の vcovCL の HC2 (D0525) と robustRma の CR2 は、重みがクラスタ内で違うと別の (どちらも不偏な) 推定量。
  D0525 の本文は「Pustejovsky and Tipton 2018 の対称な調整」と書くが、論文の式 7 (Φ = W⁻¹) とは白色化の分だけ違う。
  D0525 の文言を「白色化したモデル (Φ = I の OLS) に当てはめた」と明確にする案 (値は変えない)。

## 確認 (実行結果)

- `npx tsc --noEmit -p tsconfig.json`: エラー 0。
- `npx vitest run test/metafor135.test.ts`: 21 件すべて通過 (新しい describe の 4 件を含む)。
- 全体の `npx vitest run`: 833 ファイル中 2 ファイル失敗、8885 件通過。失敗は (1) demo.test の CHANGELOG の検査
  (bootTTOST が Unreleased にない、許される失敗) と (2) rIndexDoc.test: `docs/r-functions.md` の metabias の行が古い。
  (2) はこの作業の前のコミット fc411c69 (meta の Harbord の RR) が TSDoc を変えたのに索引を作り直していないためで、
  この作業の変更とは無関係 (`node scripts/r-index.mjs` で作り直せるはず。触っていない)。
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0。
- `node scripts/api-ja-extract.mjs`: 未訳 0・stale 0 (公開の TSDoc は変えていない)。
- `node scripts/option-keys.mjs --dry-run`: 変更 0。
- fixture: `test/fixtures/metafor135.json` を x86_64 で作り直し、増えたのは cr2x1 だけ (他のキーは前のファイルと同じ)。

## コミット

ブランチ dev/metafix-1.35 に 1 つ (push していない)。
