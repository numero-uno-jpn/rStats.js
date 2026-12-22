# 1.49.1: 同じ計算の重複 (2026-12-23)

きっかけ: ユーザーが tTest で平均を 2 度計算している所を見つけた (mean(xs) の次の variance(xs) が中で同じ平均を求める)。結果は正しいので、
R との照合・性質の監査・レビューのどれでも見えない。

## 直した所
- src/internal/summary.ts に meanVariance。tTest・cohensD の族 (effectSize.ts)・icc (agreement.ts) で使う。
- tTOST は tTest を丸ごと呼んで (p 値と区間も計算して) df と方法の名前だけを使い、平均と分散は自分でもう一度計算していた。共通の部分 tTestMoments を tTest.ts に分けて両方で使う。
- rankTests.ts (flignerTest) は触らない: 平均が普通の和で、variance の中の平均とは別の計算 (そろえると最後の桁が変わる)。

## 確かめたこと
- experiments/dup1491/bits.mjs: 39,300 件 (tTest・tTOST・cohensD・hedgesG・icc、尺度 2^-1070〜2^1010、同点・定数・NaN・Inf) の全欄が直す前と同じビット。
- 関係する試験 69 ファイル 2,402 件、typecheck。全体の試験は公開の前に流す。
- 時間 (中央値、µs、前 → 後): 1 標本 n=100 14.8 → 12.5、n=1000 99 → 74、n=1e5 10108 → 7596。Welch n=1000 187 → 135、n=1e5 20203 → 15005。

## 重複を数える道具 scripts/duplicate-work.mjs
rstats-ui の試験データの呼び出し (939 関数、985 件) で、1 回の公開関数の中で同じ引数 (中身で比べる) で 2 度以上呼ばれた内部関数と、その時間の割合。
979 件を測定 (6 件は 5 秒の上限: qmvnorm・confintGlmer・confintLmer・dunnettTest・glhtDunnett・kwManyOneConoverTest)。結果 experiments/dup1491/before.json (直す前)・after5.json (5 ファイルを直した後)。
小さなデータの例なので、割合は大きなデータで変わる。別々の関数や式の中での重複と、閉包は見えない。

## 2 のべき乗を要素ごとに計算していた (ユーザーの指摘、同日)
scaleToUnit と center は、同じ k の ldexp(v, -k) を要素ごとに呼び、2 ** a と 2 ** (k - a) を毎回計算していた。係数をループの前に 1 回だけ求め (ldexpFactors)、
同じ順 (v * f * g) で掛ける。bits.mjs の 39,300 件は同じビット、関係する試験 40 ファイル 1,169 件が通過。
時間 (experiments/dup1491/time.mjs、Welch、値は 10〜17、µs): n=1000 215 → 176 (平均の重複を除く) → 140 (この直し)、n=1e5 23218 → 17883 → 15718。k = 0 のデータでは変わらない。
同じ形 (map や for の中の ldexp) は src にまだ約 270 行ある (粗い検索。短いベクトル (係数など) や要素ごとに k が違うものを含む)。長いデータに効くものだけを選ぶ。
重複を数える道具は数だけの引数の関数 (ldexp など) を数えないので、この型は見えない。

## 1 割以上の重複を除く (ユーザーの了承「始めてよい」、同日)
比べ方: experiments/dup1491/bits2.mjs (乱数の入力と rstats-ui の試験データ、合わせて 32,981 件、全欄)。直す前 (2f643ba08) の束 と、直した後の束の出力を cmp。8 群とも同じ。
- cov・cor (cronbachAlpha・partialR も): 組ごとに列を中心化・順位付けし直していた → 列ごとに 1 回、対称な側は写す。kendall と、欠測のある pairwise は元のまま。
- sfTest・cv・zTest: 平均や中心化を 1 回に。
- polychor・clmConfint・arima・thetaf (ets の mse): 同じ点の目的関数を覚える (src/internal/memoize.ts、1 回の呼び出しの中だけ)。
- boschlooTest: 2 群の大きさが同じなら二項分布は 1 本。
- rma: tau2 ごとの当てはめを 1 回の呼び出しの中で覚える。切片だけのモデルを mods で渡したときの tau2 の 2 度目の推定も省く。
- survfitCoxph: 拡大縮小で列が変わらないとき Cox の 2 度目の当てはめを省く。cuminc: 群ごとの Kaplan-Meier を死因ごとに計算していた。
- 影響度 (lm・glm): Q を 1 回だけ。glmConfint: 括りの端の符号つき根を覚える (最初の開始値で収束した所だけ)。wilcoxTOST: 端の統計量を 1 回。
- ppr: 候補を並べたときの当てはめをそのまま出発点に。step・stepAIC: 全部の行で当てはめた追加の候補をそのまま採用 (glmNb は theta を固定した候補なので除く)。
- 長いデータに同じ k の ldexp: ldexpAll (lm・lmer・glmer・lmerTest・clm・aovEz・mcreg・causal の match と scale)。

### 失敗: ets の目的関数を覚えると遅くなった
最初は ets 全体で覚えた。ビットは同じだが AAN 16 → 24 ms、AAA (周期 12) 936 → 1930 ms: 重複は少なく、引数を文字列の鍵にする手間が尤度の計算より重い。mse (thetaf、引数 1〜2 個) だけに戻した。

### 時間 (experiments/dup1491/time2.mjs、1 プロセスで交互、中央値 ms、前 → 後)
cov 500x10 4.08 → 0.63、cor 4.75 → 0.92、cor spearman 23.0 → 1.90、cronbachAlpha 10.6 → 1.93、polychor ML 1.03 → 0.30、zTest -29%、cv -25%、step -23%、sfTest -19%、clmConfint -18%、thetaf -15%、lmInfluence -16%、ppr -14%、arima -11%、wilcoxTOST -6%。
変わらない (この例では): boschlooTest・survfitCoxph・rma・regtest・metainf・cuminc・lm・glmConfint (±5% 以内)。重複の割合は小さい例で測ったもので、時間の減り方とは一致しない。

### 残した重複 (after6.json)
- ppr の supsmu 15%、rmaMv の innerDerivative 13% と profileRmaMv・confintRmaMv の qeOf 9〜15%、trimfill の当てはめ 12%、step の fitLm 11%: 別々の公開関数の呼び出しにまたがるか、覚えると k x k の行列をため込む。
- ciThresholds などの resample (ブートストラップの乱数、無駄ではない)、rlm の psiWeight (安い)。

## 別のエージェントからの提案 (claude-code-work の Issue #2〜#4、ユーザーの了承、同日)
- #2・#3 は上で済み。#2 の「未確認」のうち blandAltman は本当に重複で、見落としていた → meanVariance。polycor の standardise は、平均を引いた後の別のデータの分散なので重複ではない。
- #3 の「未確認」の leveneTest・chisqTest は ldexpAll に (どちらも桁あふれなどのときだけ通る所か、区分の数だけの短い列で、速さはほぼ変わらない)。
- #4 並べ替え: src/internal/sortNumbers.ts。Float64Array の sort は 64 件以上だけ (並べ替えだけの計測で 5 件 0.15 → 0.36 µs と遅く、30 件 1.60 → 1.18、1000 件 151 → 54)。-0 か NaN を含むデータは比較関数の sort のまま。
  使う所: median・quantile・mean の trim・tieCounts。同じ書き方は src に約 135 行あるが、広げない。
- rank・ksTest・aov は claude-code-work の Issue #5 に分けた。
- 比べ方: experiments/dup1491/bits3.mjs、74,896 件 (長さ 1〜257、同点、-0、Inf、非正規化数、NaN) が 1.49.0 相当の束 (b0) と同じ。検査の検査: -0 の守りを外した束では 2,855 件の違いが出る。
  最初の版の入力の誤り 2 つ (chisqTest の値があふれて 1500 件中 1412 件がエラー、blandAltman に無い選択肢) を直して流し直した。
- 時間 (交互、中央値 ms、前 → 後): n=1000 median 0.146 → 0.059、quantile 0.146 → 0.059、kruskalTest 0.389 → 0.295、wilcoxTest 0.553 → 0.386、blandAltman 0.097 → 0.075。n=1e5 median 25.3 → 10.8、quantile 25.2 → 9.5、kruskalTest 62.7 → 46.8、wilcoxTest 99.0 → 73.8。n=20 は変わらない (±6%)。

## 独立レビュー (5c2f66980 まで、Sonnet のエージェント、同日)
約 40 万件の比較と読むだけの点検で 3 件。どれも直し、試験を足した (test/sortNumbers.test.ts の末尾)。
1. meanVariance の平均: 打ち消し合って平均が 1e-308 付近になる値で最後の桁が違う (tTest([1,-1,4e-308],[1,2,3]))。縮めた側の平均を戻すときに非正規化数へ丸まる。0 でない値がどちらの尺度でも 2^-800 以上のときだけ使う。
2. step が返す当てはめが、呼んだ側の weights・offset の配列でなく写しを持つ → 重みか offset があるときは再利用しない。
3. step の fit.rows: data の列の長さがそろわないとき誤る → 長さがそろうときだけ再利用。

## Issue #5〜#11 もまとめて (ユーザーの指示「分けないでまとめてやります」、同日)
比べる基準を、公開済みの v1.49.0 から作った束に替えた。それまでの基準 b0 (2f643ba08) は meanVariance を入れた後の版で、上の 1 を見つけられない作りだった。
- #5・#6: sortNumbers.ts に runsOf・ranksFromRuns・rankAndTies (並べ替え 1 回で順位と同順位の数)。wilcoxTest・kruskalTest・friedmanTest・corTest・dunn・conover・williams・scheffe など。ksTest は 2 群を別々に並べて合わせる。
- #7: orderStatistics (quickselect、乱数なし、三つの値の中央値を軸、縮まらないときは残りを並べ替え)。確率が 8 個までの quantile と median。
- #8: center が有限かと最大の指数を 1 回の走査で求め、有限と分かった値の平均は検査なし。
- #9: preciseFit を hi・lo の 2 本の配列に (ddLeastSquares.ts の scaledSplit・addColumn など、test/ddSplit.test.ts が dd.ts の関数と 1 ビットも違わないことを確かめる)。modelFrame の convert は数の列を 1 回の走査で。
- #10: 見送り。行列の形の lm は 12 ms (2 万行 3 列) で、変換 (toMat) は約 4%、結果が行の配列 x を持つので行は要る。写しを 1 回減らすだけにした (時間は変わらない)。modelMatrix の行の組み立てを素のループにしたら mediate が 60 → 34 ms、ブートストラップで 174 → 118 ms。
- #11: 見送り。検査の時間は mediate 0〜1%・ciSe 0.2%・ciCoords 0.5%。繰り返しの中の quantile は区間ごとに 1 回だけ。検査そのもの (hasMissing) は数を先に見るようにした (1〜3%)。
### 途中の誤り
- 文字列の順位 (rank(["b","a"]) は型の外だが 1.49.0 では正しく並ぶ) を Float64Array が NaN にして壊した。bits3 が ansariTest に群のラベルを y として渡していたので見つかった (その入力自体は誤りで、数の標本に直した)。数でない値があれば比較関数の順位に戻す。
- bits4 の最初の版は shirleyWilliamsTest (並べ替え検定、3000 件で 29 秒) で終わらなかった → 小さい例だけ、種を固定、7 つに分けて約 10 秒。
- wilcoxTest に数でない文字 ("a") を渡したときの p 値だけは 1.49.0 と違う (どちらも意味のない値)。
### 比べた件数と時間
bits2 + bits3 + bits4 = 約 59 万件が v1.49.0 と同じ。
時間 (交互、中央値 ms、1.49.0 → 今): n=1e5 median 25.7 → 2.5、quantile 25.5 → 2.2、rank 30.9 → 21.3、kruskalTest 66 → 27、wilcoxTest 99 → 47、spearman 128 → 45、ksTest 84 → 25、tTest 26.9 → 15.8、variance 5.6 → 4.8、aov 186 → 147、lm (式) 161 → 119。n=20 で遅くなったものは無い (±4%)。

## 2 回目の独立レビュー (094ae7594 まで、別の Sonnet のエージェント、同日)
反例 2 種。どちらも直し、試験と bits4 の比較に足した (直す前の束 b9 では、足した比較が step 638 件・ksTest 約 290 件の違いを出す)。
1. ksTest に数字の文字列 (型の外、["10","2"]) を渡すと、合わせるときの <= が文字として比べて D が変わる → 数でない値があれば 1.49.0 と同じ、差で並べる計算に。1 標本の同順位の判定も Set に戻した。
2. step の最後が追加のとき、返す当てはめの formulaInfo.data が呼んだ側のデータでなく写し → add1 の候補は、全部の行を使うとき元のデータで当てはめる (採用したときと同じ呼び出し)。重みがあるときも再利用できるようになった。
bits2 + bits3 + bits4 = 594,735 件が v1.49.0 と同じ。

## 公開前の試験 (4102c3d7a、同日)
- Mac: 全体の試験 Node 24 = 14,824 件通過・36 skip・失敗 0、Node 22 = 14,809 件通過・51 skip・失敗 0 (差は記録時と同じ版の Node でだけ動く precleanroomBits)。
- Linux (x86_64、Node 24): 関係する 23 ファイル 749 件が通過。v1.49.0 との比較 594,735 件が同じ (違いと出たのは時間の記録のファイル 8 つだけ)。比べた束は、今のコードから作り直した束と同一。
