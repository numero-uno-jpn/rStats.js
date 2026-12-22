# b5 emmeans と順序のモデル (ブランチ dev/w148-b5、土台 a0d5a5e95)

## 結果 (項目ごと)
1. D1541: **完了**。interaction + exclude/include (各変数の自分の水準に適用、範囲外の位置・その変数にない名前は無視、exclude と include の両方はエラー)、simple のリスト (`[["A","B"],"C"]`) と combine (一つの族、adjust 既定 bonferroni)。R と照合 (01〜04、test/emmeansInteractionExclude.test.ts)。poly と「2 水準未満」は D0847 のまま (R は無視・NA)。
2. D0843: **一部**。cov.reduce の式 ("z ~ B"、リストの値も) は完了 (05・06、test/emmeansCovReduceFormula.test.ts)。R も片側の式・関数名 ("median") はエラー。fac.reduce・weights "show.levels"・contr は用意しない (R は grid でないものを返す / 表示のみ)。fac.reduce は未着手 (R の関数に coefs 行列を渡す形、見込み 0.5 日)。
3. D1111: **完了**。manova の `singularResiduals` オプション (R の lm(cbind()) 相当、検定の根は空)。emmeans・pairs が R と 9 桁一致 (13、test/emmeansMlmRank.test.ts)。fuzz の既知 (D1111) はそのまま (網羅の配列は fit に渡さない)。
4. D1113: **未解明**。by が入れ子の grouping 因子 (y ~ B + B:A, by B) で R は C の行と (confounded) の行 (F 0.583・1.801、JS の B:A は 0.582・1.801) を返す。入れ子の by は R もエラー。1 回の実験 (08) で止めた。D1048 の (confounded) の df2 と同じ根 (零空間の基底)。
5. D1230: **再現せず**。lm の A*B と A で covKeep の入れ子は R と一致 (07、test/emmeansCovKeepNested.test.ts)。emmip の probe の事例はまだ違う (fuzz1351-plot-emmip の既知が生きている) ので D1230 は残し注記。
6. D0862: **一部**。clmSlice (slice.clm: 格子は est ± lambda * 1/sqrt(H_jj)) と clmConvergence (Estimate・Std.Err・Gradient・Error・eigen・cond.H) を追加、R と 4 つのモデルで照合 (10)。Cor.Dec・Sig.Dig の列は R の式を表示値から決められず出さない。柔軟なリンク (Aranda-Ordaz・log-gamma) は着手せず (下)。
7. found.md の B5 の項: emmSummary の df が NaN の行は R と同じく正規分布で検定 (列名は全部 NaN/Inf のときだけ asymp、12)。ほかの 3 つ (scale のモデルの linear.predictor の平均、D1046 の事前の重み付き counterfactuals、joint_tests の (confounded) の df2) は着手せず。

## 判断待ち
- manova の新しいオプション名 `singularResiduals` (推奨: このまま。ほかの案: `lm` 風に `mlm: true`)。
- cov.reduce の式は文字列 ("z ~ B") で受ける (R の式オブジェクトの代わり)。
- exclude/include を interaction で poly に付けると、非 interaction と同じくエラー (R は無視、D0847)。

## 残り (見込み)
- 柔軟なリンク (Aranda-Ordaz・log-gamma): リンクが文字列で clm・clmm・predict・emmeans に通っているため lambda を持ち回る必要、尤度の lambda での微分も。2〜3 日。
- fac.reduce (0.5 日)、D1113 (by が grouping 因子: R の (confounded) の F の求め方を調べる、1 日)、scale のモデルの linear.predictor の平均 (found.md、1 日)、D1046 の事前の重み付き counterfactuals、joint_tests の (confounded) の df2 (SVD の基底)。
- D1230: emmip の probe の事例の再現 (どの fit で違うか)。
- emmSummary の df が NaN の混在行は、NaN の df を持つグリッドを作る手段がなく JS 側の試験なし (lmer の KR 等で出る)。
- 日本語: docs/ja/r-functions.json の clmSlice・clmConvergence、デモの例 clm-slice-convergence の title.ja、差異の D1541・D0843・D0862・D1113・D1230 の ja は [ja-todo] の英語。手引き (docs/guide) と rStats-CS の契約 (clm-slice・clm-convergence の新規、contrast の combine・covReduce の式、manova の singularResiduals) は書いていない。
