# 区切り A: emmeans への報告 3 件の裏取り

## 調査範囲と版

- 実験側の基準: R 4.6.2（SVN r90784）、emmeans 2.0.4、ordinal 2026.7-26。
- emmeans の最新 CRAN / GitHub 開発版: 2.0.6、GitHub HEAD `b141220a0940ac49e3d6c863b160f8ff2d904b9b`（2026-12-01 の版情報）。
- ordinal の最新 CRAN / GitHub 版: 2026.7-26、GitHub HEAD `1a2775c6622ce0fa3ef695cffbb6776d6f7a6501`。
- emmeans 2.0.6 の NEWS は、両側同等性検定における mvt 調整の修正。2.0.5 には offset を含むデータ回復、欠測・部分集合時のデータ回復、部分集合時の NA 処理の修正があるが、以下の 3 件に該当する修正はない。
- ordinal の最新 NEWS（2026-07-26）は文献参照と構造属性の修正で、以下の現象に該当する修正はない。
- issue は閉じたものも含めて確認した。以下に挙げる近接 issue はあるが、同一の報告ではない。

## A1 — D1548: scale モデルを持つ clm の emtrends

**読んだ版:** R 4.6.2（SVN r90784）、emmeans 2.0.4 および 2.0.6（GitHub HEAD `b141220a0940ac49e3d6c863b160f8ff2d904b9b`）、ordinal 2026.7-26（GitHub HEAD `1a2775c6622ce0fa3ef695cffbb6776d6f7a6501`）。

### (a) 重複・既往の扱い

同じ「scale モデル付き clm で、一次の emtrends が scale 因子の水準ごとの有限差分と一致しない」という issue は見つからなかった。

近いものは次の 2 件。

- emmeans issue #557（closed）: ordinal の mean.class と qdrg の不整合。作者は、qdrg にリンク関数が渡されていないことが原因と説明し、逆変換を使うモードではリンク関数を指定するよう文書を補うとした。今回の直接サポートされた clm の scale モデルとは原因が異なる。
- emmeans issue #580（closed）: emtrends の 2 次以上の結果が通常の高階微分ではなく、中心化多項式の係数（Newton の除法差分）になる件。作者は後方互換性を考慮して現行の意味を残す選択肢を示し、係数として解釈できることを説明した。今回の一次傾きの不一致を仕様と認めたものではない。

したがって、同一報告の重複は確認できない。作者が emtrends の意味を慎重に扱う傾向は #580 から読み取れるが、今回の scale との不整合を意図した仕様とする根拠はない。

### (b) 修正済みか

emmeans 2.0.6 の NEWS と開発版の該当処理を確認したが、修正は見当たらない。ordinal 2026.7-26 の NEWS にも該当修正はない。したがって、実験の不一致は最新確認版でも未修正と判断する。

### (c) ヘルプ・ビネット・作者の態度

emtrends の説明は、基準点の近傍で予測値の差分商を作るものとしている。scale モデルの係数を差分で消した後に scale を再適用するため、最初の scale 水準と同じ傾きになる、という挙動はヘルプに記載されていない。clm の各モードの説明にも、この例外は見つからない。

issue #580 は高階の差分についての別問題であり、一次傾きの不一致を「仕様」とする根拠にはならない。#557 も qdrg にリンク関数が欠けていた別の問題である。

### (d) ソースに照らした説明の修正

D1548 の現象の説明は概ね正しいが、「最初の水準を選択している」と読むと機構を取り違える。より正確には、**傾きを作る段階で scale 部分が差分により消え、その後の変換で scale が 1 として扱われる**。最初の水準の scale が 1 である実験では、結果がその水準の傾きと一致する。

clm の scale モデルを ( log sigma_b = S_bzeta )、位置側の予測子を (eta_{a,b,c}(x)) と書く。ここで (a) は位置側の条件、(b) は scale 因子、(c) は閾値を表す。

- linear.predictor の各格子点の推定値は、位置側の予測子にその格子点の scale を掛けた値である。すなわち (L_{a,b,c}(x)=eta_{a,b,c}(x)exp(S_bzeta))（閾値方向の符号規約は別として、scale の掛かり方はこの形）。
- 正しい有限差分は
  [
  rac{L_{a,b,c}(x_0+h)-L_{a,b,c}(x_0)}{h}
  =
  exp(S_bzeta)
  rac{eta_{a,b,c}(x_0+h)-eta_{a,b,c}(x_0)}{h},
  ]
  である（scale 因子 (b) が (x) に依存しない場合）。
- emtrends は、拡張した格子の予測値そのものではなく、推定値を作る線形関数を先に差分する。その結果、(x) に依存しない scale 部分は (S_b-S_b=0) となる。後段の scale 変換では (exp(0)=1) が掛かるため、報告される傾きは位置側の差分商だけになる。scale の基準水準で (S_bzeta=0) なら、その水準の傾きと一致するが、他の水準では一致しない。
- latent モードでは、emmeans の格子基底を作る段階で scale の計画行列を格子行にわたり平均し、その平均 (ar S) を全格子点に共通して使う。したがって予測値側は (eta(x)exp(ar Szeta)) となる。しかし emtrends で線形関数を先に差分すると、同じ (ar S) も差分で消えるため、傾き側では (exp(ar Szeta)) が失われる。これが latent の有限差分とのずれを説明する。
- linear.predictor の emmeans の平均自体は、各格子点で scale を掛けた後に行う。たとえば (B) と閾値 (c) を平均する場合、既定の等重みでは
  [
  ar L_a(x)=rac{1}{|B||C|}
  sum_{bin B}sum_{cin C}
  eta_{a,b,c}(x)exp(S_bzeta).
  ]
  これは (areta_a(x)exp(ar Szeta)) ではない。つまり「scale の線形予測子を先に平均してから指数変換」するのではなく、「各水準で指数変換して位置側の予測子に掛け、その後に格子の平均」を取る。ユーザー指定の平均重みがあれば、その重みに置き換わる。実験の A のみを指定した結果では B と閾値が平均対象になり、A と B を指定した結果では B は平均対象から外れ、閾値だけが平均対象になる。
- mean.class は、各格子点のクラス確率 (p_k(x)) から (M(x)=sum_k k,p_k(x)) を作るモードである。したがって期待される傾きは ([M(x_0+h)-M(x_0)]/h)。ところが実験では emtrends の注記が傾き変数 (x) 自体を平均対象として挙げ、傾きの数値も有限差分と大きく異なる。ソース上、mean.class はいったん応答尺度へ再格子化し、累積確率からクラス確率を作ってからクラス値で重み付けする別経路を通る。**推測:** この再格子化・平均化の経路で emtrends の傾き変数の役割または拡張格子の対応関係が保たれず、(x) が平均対象に入っている可能性が高い。注記の誤りと巨大な傾きはこの見方と整合する。ただし、どの内部段階で対応関係が崩れるかはソースからは分からない。

### (e) 推奨

**2 件に分けて送る。**

1. latent と linear.predictor の scale 傾き: 送る。共通の原因は、非線形な scale 変換を伴う推定値の差分商を、線形関数の差分で代用していること。上記の有限差分式を添え、scale 因子が (x) に依存しない最小例と、scale 因子の基準水準・非基準水準の両方を示す。
2. mean.class の傾きと注記: 別 issue として送る。probability への再格子化後の平均化経路が異なるため、latent / linear.predictor の issue に混ぜない。有限差分の期待値、実際の注記が (x) を平均対象としていること、異常な傾きの 3 点に絞る。ソースから特定できない内部段階を断定しない。

## A2 — D1549: offset と regrid の適用順

**読んだ版:** R 4.6.2（SVN r90784）、emmeans 2.0.4 および 2.0.6（GitHub HEAD `b141220a0940ac49e3d6c863b160f8ff2d904b9b`）。

### (a) 重複・既往の扱い

同じ Poisson・offset 0.5・response 再格子化の報告は見つからなかった。

近い emmeans issue #360（closed）は、contrast の offset ベクトルを by 群ごとにどう使うかという質問である。作者は offset を線形関数に加える定数項として説明している。今回の offset と regrid の順序を直接扱ったものではないが、offset が常にリンク尺度に限られるわけではないことを示す関連例である。

### (b) 修正済みか

emmeans 2.0.6 の NEWS に該当修正はなく、開発版にも実験結果を変える修正はない。

### (c) ヘルプ・作者の態度

emmeans の offset 引数のヘルプは「予測値に offset を加える」と説明するが、尺度を明示していない。ここが誤解の原因になりうる。ref_grid の offset と emmeans の offset は、同じ名前でも処理段階が異なる。

issue #360 では、作者は offset を線形関数に加える定数項として扱うと説明している。これは offset が「モデルの線形予測子にだけ加わる」という意味ではない。

### (d) ソースに照らした説明の修正

D1549 の観察結果は正しい。ただし「ref_grid・emmeans のどちらでも offset が regrid の後に加わる」と一般化するのは誤りである。

- モデル式の offset は、モデルの線形予測子に入る。Poisson log link なら平均は (exp(eta+o))。
- ref_grid の offset 引数は参照格子の offset として格子作成時に入る。その後に response へ再格子化すれば、(exp(eta+o)) となる。
- emmeans の offset 引数は、ref_grid が作られた後、平均を表す線形関数を作る段階で予測値に加算される。regrid が ref_grid 作成時に指定されている場合、すでに response 尺度に移った予測値に加わる。したがって Poisson log link では (exp(eta)+0.5) となり、(exp(eta+0.5)) ではない。
- emmip の offset も emmeans の経路を通るため、同じ適用順になる。
- すでに offset が加わった格子に後から regrid を適用すれば、その時点の推定値が変換される。これは emmeans の offset を regrid より前に適用した場合とは別の順序である。

つまり D1549 は「emmeans の offset 引数が regrid の後に加わる」現象を正しく捉えている。一方、ref_grid の offset とモデル式の offset は regrid より前の線形予測子に入るので、同一視してはいけない。

### (e) 推奨

**バグとしては送らない。** 実装は現在の処理順と一致し、ヘルプも offset を「予測値に加える」としているため、現時点で明確な実装違反とはいえない。送るならバグ報告ではなく、ヘルプの明確化提案にする。具体的には、emmeans の offset は「ref_grid と regrid の後、現在の尺度の予測値に加える」こと、ref_grid の offset は格子の線形予測子に入ることを区別して記す。ユーザーの差異 DB も「バグ」ではなく「文書の曖昧さ／API の段階差」として分類するのが妥当。

## A3 — D1554: 全行が非推定可能な clm 格子でのエラー

**読んだ版:** R 4.6.2（SVN r90784）、emmeans 2.0.4 および 2.0.6（GitHub HEAD `b141220a0940ac49e3d6c863b160f8ff2d904b9b`）、ordinal 2026.7-26（GitHub HEAD `1a2775c6622ce0fa3ef695cffbb6776d6f7a6501`）。

### (a) 重複・既往の扱い

同じ「全格子点が非推定可能な scale 付き clm で、順序モデルの各 mode が空の eta を理由に停止する」という issue は見つからなかった。

関連する emmeans issue #528（NEWS 1.11.1 に記載）は、非推定可能性と無限自由度が関係する test の修正であり、全行非推定可能な ordinal 格子のエラーとは異なる。ordinal issue #83（open）は scale パラメータのプロファイル時の添字の問題であり、今回の格子予測エラーとは無関係である。

### (b) 修正済みか

emmeans 2.0.6 の NEWS と開発版、ordinal 2026.7-26 の NEWS と開発版に該当修正はない。ordinal の最新 NEWS にあるのは文献参照と構造属性の修正である。現時点で未修正と判断する。

### (c) ヘルプ・作者の態度

非推定可能な行を扱う一般的な仕組みは emmeans にあり、過去にも #528 のような非推定可能性に関する修正がある。しかし「格子の全行が非推定可能なら順序リンクの逆変換が空の入力で失敗する」ことを仕様とした説明や、直さないとした作者の発言は見つからない。

### (d) ソースに照らした説明の修正

実験の説明は、再現される現象として正しい。別名関係などにより参照格子の全行が推定不能になると、emmeans の clm 対応はその行を非推定可能として扱い、scale の推定処理もその状態を反映する。prob・cum.prob・exc.prob・mean.class は応答尺度への再格子化や確率への変換を伴うため、通常の推定可能な行がある場合とは異なる経路を通る。

ただし、**「空の eta がどの段階で作られるか」はソースからは分からない。** 確認できるのは、非推定可能な行を NA として扱う処理があることと、実験では順序リンクの逆変換が空の数値入力を受け取った旨のエラーになることまでである。非推定可能行の除去、格子の縮約、または表示時の変換のどれが直接の引き金かを、現在のソースだけから一意に断定できない。また linear.predictor まで同じエラーになる共通経路も特定できない。ここを推測で埋めるべきではない。

期待される挙動は、全行が非推定可能なら、空ベクトルをリンク関数に渡して例外にするのではなく、非推定可能であることを示す結果（NA と適切な注記など）を返すことである。

### (e) 推奨

**emmeans に送る。** 最小再現例では、格子の全行が非推定可能になる理由、scale モデルの有無、失敗する mode、mode を外すと成功する条件を分けて示す。最初は emmeans の ordinal 対応の問題として報告し、ordinal 単体でも同じ空入力エラーが再現することを確認できた場合に限って ordinal 側にも報告する。現在の証拠だけで ordinal に別 issue を立てるのは避ける。

---



# 区切り B: emmeans 以外の未解決事項 5 件

## B1 — D1046: counterfactuals の prior weights と標準誤差

**読んだ版:** 実験対象 emmeans 2.0.4、CRAN 最新 emmeans 2.0.5（2026-11-23 公開）、GitHub 開発版 emmeans 2.0.6（HEAD b141220a0940ac49e3d6c863b160f8ff2d904b9b、2026-12-01）。R 4.6.2（SVN r90784）。

### 既往・NEWS・issue

NEWS は、1.11.2 で複数 counterfactual 因子の扱いを修正し、2.0.2 で S4 dispatch を修正したことを記録している。2.0.5（CRAN）および 2.0.6（開発版）までに、今回の prior weights と標準誤差の不一致を直した記録はない。GitHub issue を 2026-12-21 時点で確認したが、counterfactuals の prior weights／標準誤差に同じ報告は見つからなかった。最新の open issue #598 は多変量 t 調整の問題で、本件とは無関係である。

### ソースから分かる計算規則

ここで \(c\) は代入した counterfactual の組合せ、\(g\) は元データ上の実際の counterfactual 水準の組合せ、\(G_g\) はその実データ群、\(n_g\) は群の観測数、\(w_i\) は prior weight、\(\eta_{i,c}\) は代入後の線形予測子、\(\mathbf{x}_{i,c}\) は代入後のモデル行列の行とする。逆リンクを \(h=g^{-1}\) と書く。

1. **代入値ごとにモデル行列を作り直す。** 各 counterfactual 組合せ \(c\) について、その値を対象観測すべてに代入したデータを作り、線形予測子・モデル行列・逆リンクの微分を改めて計算する。最初の counterfactual 水準のモデル行列を、他の水準に流用してはならない。
2. **群内の推定値は単純平均。**
   \[
   \hat m_{c,g}
   =\frac{1}{n_g}\sum_{i\in G_g}
     h(\eta_{i,c}).
   \]
   prior weights を使った加重平均ではない。重みが 0 の観測もこの平均からは除かれず、群の観測数にも数えられる（ただし、その観測の勾配への寄与は 0 で、群の平均 prior weight の分母には含まれる）。
3. **群内の勾配は prior-weighted mean。**
   \[
   \mathbf d_{c,g}
   =
   \frac{\sum_{i\in G_g}
       w_i\,h'(\eta_{i,c})\,\mathbf x_{i,c}}
        {\sum_{i\in G_g}w_i}.
   \]
   ここで \(h'\) は逆リンクの微分である。identity link の lm では微分は 1 なので、勾配は prior weights で重み付けしたモデル行列の平均になる。なお、ソースでは予測値に offset を加えてから逆リンクを適用する一方、勾配の微分因子は offset を加える前の線形予測子で評価される。今回の記録にある prior-weight の不一致は offset なしの条件なので、この offset 付きの場合の影響は別途検証が必要である。
4. **共分散は全行をまとめて作る。** すべての \(c,g\) に対する勾配を行に並べた行列を \(D\)、固定効果係数の共分散を \(V_\beta\) とすると、格子全体の共分散は
   \[
   \operatorname{Cov}(\hat{\mathbf m})=D V_\beta D^\mathsf T.
   \]
   群ごとの標準誤差を別々に計算してから平均してはいけない。異なる counterfactual 水準・実際の群の間の共分散も保持する。
5. **実際の群を平均するときの cells weight は群の prior-weight 合計。**
   \[
   W_g=n_g\bar w_g=\sum_{i\in G_g}w_i.
   \]
   したがって群内の推定値は単純平均だが、実際の群をまたぐ周辺平均では \(W_g\) による cells weighting が使われる。
6. 複数の counterfactual 因子がある場合、平均対象でない別の counterfactual 因子は、代入値と実際の値が一致する観測に限定される。つまり、ある因子だけを平均するときに、他の因子まで任意の代入水準に混ぜて平均するわけではない。

### 以前の候補式が一部しか一致しなかった理由

「prior-weighted mean of gradients」という群内の式だけでは不十分だった。各代入値ごとに \(\ell_{i,c}\) と \(\mathbf{x}_{i,c}\) を作り直すこと、全 \(c,g\) の勾配を一つの行列にまとめて共分散を作ること、最後に実際の群を cells weight で平均することが必要である。最初の代入水準だけ一致したという観察は、最初の代入水準の勾配を他の水準にも流用した場合に起こりうる。

ただし、過去ログの lm の約 1% の差が、この不足だけで完全に説明できるかは、元の全データと候補計算を同じ条件で再実行しない限り**ソースからは分からない**。ソースが定める上記の全段階を再現した後も差が残るなら、そこで初めて別の差異として切り分けるべきである。

### 推奨する検証

counterfactual 因子を 2 つ、各因子に複数水準、実際の群ごとに異なる観測数と prior weights を持たせる。モデルには因子の主効果または交互作用を含め、代入水準によってモデル行列が変わるようにする。各代入値・実際の群ごとに、群内平均、勾配、全共分散、cells weighting 後の標準誤差を順番に照合する。lm と glm の両方で実施する。これにより、群内勾配だけの誤りと、最後の平均・共分散の誤りを分離できる。

**結論:** R の規則は「群内推定値は単純平均、群内勾配は prior-weighted mean、群間の周辺平均は prior-weight 合計による cells weighting、標準誤差は全勾配行列から作る完全な共分散」である。これは実装上の設計であり、現時点でバグ報告を立てる根拠はない。

参照: [emmeans 2.0.6 の参照格子処理](https://github.com/rvlenth/emmeans/blob/b141220a0940ac49e3d6c863b160f8ff2d904b9b/R/ref-grid.R)、[NEWS](https://github.com/rvlenth/emmeans/blob/b141220a0940ac49e3d6c863b160f8ff2d904b9b/NEWS.md)。

## B2 — D0909: stats::supsmu の span=cv と同じ x の観測

**読んだ版:** 実験対象 R 4.6.2（SVN r90784）。GitHub で参照できる R-4-6-branch の SVN r91109（commit e8973fe92661aeb5391bb4a59f234174ef95d8b7）と R-devel の SVN r91124（commit 3df2954f7bc2c1119451bcd27923e340880d6d81）を照合した。対象の R ラッパーと Fortran の span 選択・局所平滑化部は両スナップショットで一致する。なお r90784 のタグそのものは GitHub mirror から取得できず、release revision そのものの再確認はできていない。

### NEWS・issue

R-devel の最新 NEWS に supsmu の同点 x 処理や CV 窓を変更した記録はない。R の issue tracker にも同一の tied-x / span=cv の報告は見つからなかった。これは現行ソースの仕様を読むべき問題である。

### 同じ x の観測は一個ずつ leave-one-out される

supsmu は有限な観測を x の昇順、同じ x の中では y の昇順に並べる。Fortran 側の窓は**ユニークな x の個数ではなく、並べ替え後の観測番号**で移動する。

span \(s\) に対し、半窓幅は概ね \(ibw=\max(2,\operatorname{round}(0.5sn))\)、窓に入る観測数は最大 \(2ibw+1\) である。端では窓が切り詰められる。したがって span 0.05 でも、窓幅は x の距離ではなく標本数で決まり、同じ x の観測群が窓境界をまたぐことがある。

CV の残差は、各観測 \(j\) を**個別に**除いたときの局所線形回帰の残差を、レバレッジ補正で求める。局所窓の重み付き平均を \(\bar x_w,\bar y_w\)、重み付き x 分散和を \(S_{xx,w}\)、重み合計を \(W\) とすると、局所線形回帰の対角レバレッジは
\[
h_j=\frac{1}{W}+\frac{(x_j-\bar x_w)^2}{S_{xx,w}},
\]
CV 残差は
\[
r_j=\frac{|y_j-\hat y_j|}{1-w_jh_j}.
\]
分母が正でない場合は直前の残差値を引き継ぐ（最初の観測では 0）。これは同じ x の群をまとめて除く group leave-one-out ではない。対象観測だけが除かれ、同じ x の他の観測は窓に残る。

このため、同じ x でも y が異なる観測は、窓に含まれる近傍観測が異なれば、最初に計算される CV 残差も異なりうる。特に同じ x の群が窓の境界をまたぐと、同じ x の別観測が一方の窓には入り、他方には入らないことがある。

### span=cv の残差はそのまま span 選択に使われない

CV は 0.05、0.2、0.5 の 3 つの候補 span について計算する。それぞれの候補で得た観測ごとの CV 残差を、さらに span 0.2 の局所平滑化にかけてから、各位置で最良の span を選ぶ。選ばれた span 自体も span 0.2 で平滑化し、候補範囲に制限したうえで、3 本の候補平滑曲線を補間する。最後に span 0.05 の平滑化を行う。

局所平滑化の出力は、同じ x を持つ観測について、観測重みによる加重平均に置き換えられる。この処理は CV 残差を平滑化する段階にも適用される。したがって、**最初の個別 CV 残差は同じ x でも異なりうるが、span 選択に使う平滑化済み CV スコアは同じ x の群内で同じ値になる**。最終的な平滑化値も同じ x の群で加重平均される。

Fortran 側で同じ x の最終平滑化値を一致させた後、R 側は重複 x を 1 行に減らす。残すのは x・y の順に並べた最初の行だが、同じ x の予測値はすでに群内加重平均に揃っているので、単に最小 y の予測を採用しているわけではない。

### R の出力で規則を確かめる入力案

観測数を十分に取り、span 0.05 の窓幅が最小値 5 点になるようにしたうえで、同じ x の観測を 5 点より多く連続させ、その y を互いに異なる値にする。重複 x 群の前後には異なる x と y の観測を置く。trace で候補 span ごとの初期 CV 残差、平滑化後の CV スコア、最終予測値を比較する。初期残差は同じ x の群内で異なりうるが、CV スコアの平滑化後と最終予測値では群内の値が揃うこと、窓が観測番号で移動することを確認できる。さらに重複 x 群の位置を先頭・中央・末尾へ移し、端の窓切り詰めの影響を分けて調べる。

### 推奨

**D0909 の説明をこの規則に修正する。** 「同じ x の点をまとめて除外する」とするのは誤り。正しくは「CV の初期残差は観測単位の leave-one-out。窓は並べ替え後の観測番号で動き、同じ x の他観測は窓に残る。その後、CV スコアと最終予測値を同じ x の群内で加重平均する」である。rStats.js で R 互換を目指すなら、この二段階を分けて実装・検証する。

参照: [R-4-6-branch の R ラッパー](https://github.com/wch/r-source/blob/e8973fe92661aeb5391bb4a59f234174ef95d8b7/src/library/stats/R/smspline.R)、[同 Fortran 実装](https://github.com/wch/r-source/blob/e8973fe92661aeb5391bb4a59f234174ef95d8b7/src/library/stats/src/ppr.f)、[R-devel NEWS](https://github.com/wch/r-source/blob/3df2954f7bc2c1119451bcd27923e340880d6d81/doc/NEWS.Rd)。

## B3 — lme4 の rank-deficient 固定効果列と lmerTest の denominator df

**読んだ版:** 実験対象 lme4 2.0-6（tag commit 4aa26a91f9e676e9409f6cd8163ae92654ef1e7e）、最新 lme4 2.1-0（commit 4370052c3e7b5a6d66480ee5c652a5f1d5a2eb89）、lmerTest 3.2-1（commit a90e9399c9c7569bd6fdf9e24a48f308ac782f0c）、pbkrtest 0.5.5（commit 4ead4ff46e90831f4a2376cdcae0602045db0458）。R 4.6.2（SVN r90784）。

### NEWS・issue・作者の態度

lme4 2.1-0 の NEWS に、固定効果行列の列選択アルゴリズムを変更した記録はない。lme4 issue #689 は rank deficiency と列削除の質問で、作者は既定で列を削除することを説明している。#628 も 2 列削除時の警告と妥当性を尋ねたものだが、列選択や denominator df の規則を説明したものではない。#809 は観測数より固定効果列数が多い場合の識別可能性を扱うが、正則化を伴う別パッケージのケースであり、本件の QR ピボット規則を変更するものではない。

lmerTest 3.2-1 の NEWS の最新項目は lme4 とのインストール順序に関する修正（issue #61）で、rank deficiency や denominator df の変更はない。2026-12-21 時点の issue では、#73・#72 が autoscaling と Satterthwaite 微分の尺度依存、#66 が残差標準偏差の極小時の自由度を扱うが、rank-deficient な複数方向の列削除とは別問題である。#43 は多自由度検定の denominator df の差を扱う関連する話題だが、rank deficiency の列選択を扱わない。pbkrtest 0.5.5 の NEWS にも Kenward–Roger の rank deficiency や df の変更はない。開発版 0.5.6 の issue #17–#19 は新 API の戻り値・制約行列の問題で、本件とは無関係である。複数の alias 方向がある場合に denominator df から列数を単純に差し引く規則もない。

### どの列が落ちるか

以前の「SVD が落とす列を選ぶ」という説明は誤りである。lme4 の固定効果列削除は、**ピボット付き LINPACK QR 分解**で行われる。既定の許容誤差は \(10^{-7}\)。元の固定効果列数を \(p\)、数値的 rank を \(r\) とすると、ピボット順で先頭の \(r\) 列を残し、残り \(p-r\) 列を落とす。したがって非推定可能方向が 2 つなら、通常は \(p-r=2\) 列が削除対象になる。

これは SVD が返す 2 本の零空間ベクトルを列として落とす、という処理ではない。零空間の各ベクトルは複数の元列の線形結合になりうる。QR のピボットは列の独立性と残差ノルムに基づくので、実際に落ちる列名はモデル行列、列順、尺度、許容誤差に依存する。具体的なデータとモデル行列なしに「必ずこの 2 列」とは**ソースからは分からない**。落とされた列名はモデル適合結果に記録され、固定効果の抽出では NA として確認できる。

一方、lmerTest の単一自由度 contrast の推定可能性チェックは、元の固定効果モデル行列の零空間を特異値分解で求め、contrast がその零空間に直交するかを確認する。この SVD は「その contrast が推定可能か」を判定するためのもので、lme4 の列削除を決める QR とは別の段階である。

### denominator df への影響

lme4 自体は固定効果の denominator df を計算しない。lmerTest の Satterthwaite 法では、残った固定効果係数の共分散 \(V_\beta\) と、分散パラメータ \(\theta\) の推定不確実性を使う。

1 自由度 contrast \(L\hat\beta\) について
\[
v=L V_\beta L^\mathsf T,\qquad
\mathbf g=\nabla_\theta v,\qquad
A=\operatorname{Var}(\hat\theta)
\]
とすると、denominator df は
\[
\nu=\frac{2v^2}{\mathbf g^\mathsf T A\mathbf g}.
\]
つまり、contrast の分散そのものと、その分散が分散パラメータの推定誤差にどれだけ敏感かで決まる。

複数自由度の検定では \(L V_\beta L^\mathsf T\) を固有分解し、正の固有値に対応する \(q\) 個の独立化された方向ごとに Satterthwaite df \(\nu_m\) を計算する。各方向の df がほぼ同じならその平均を使い、そうでなければ
\[
E=\sum_{m=1}^{q}\frac{\nu_m}{\nu_m-2},\qquad
\nu_F=\frac{2E}{E-q}
\]
で F 検定用の denominator df をまとめる（いずれかの \(\nu_m\) が 2 以下なら 2 を返す）。Kenward–Roger を選ぶ場合は pbkrtest による共分散調整と df 計算になるが、こちらも削除列数をそのまま引く規則ではない。

したがって、**2 列落ちたから denominator df を 2 減らす、ということはない。** 推定可能な同一 contrast を正しく残った係数空間で表せていれば、df はその contrast の共分散と分散パラメータの不確実性で決まる。一方、検定したい項が落ちた方向を含む場合、その方向の係数は個別には推定不能であり、検定できるのは零空間に直交する推定可能な部分だけである。列削除によって contrast の意味自体が変われば、当然 numerator df や denominator df も変わりうるが、それは「2 列落ちた分の df ペナルティ」ではなく、検定対象の部分空間が変わったためである。

注意点として、lmerTest の単一自由度 contrast には零空間に基づく推定可能性チェックがあるが、複数自由度の contestMD 経路は同じ完全な零空間チェックを行わず、残った係数空間で \(L V_\beta L^\mathsf T\) の rank を調べる。複数自由度検定では、入力する各 contrast が元のモデルで推定可能な部分空間にあることを別途確認する必要がある。

### R の出力で規則を確かめる入力案

固定効果の説明変数を 4 列以上用意し、そのうち 2 本の列を他の列の厳密な線形結合にする。例えば、2 列を独立な説明変数とし、別の 2 列をそれぞれその和・定数倍として作れば、少なくとも 2 方向の alias を持つ。項の順序を入れ替え、列の尺度も変えて、どの列が削除されるかを比較する。続いて、元の完全な列空間で推定可能な 1 自由度 contrast と、alias 方向を含む contrast を作り、単一自由度の推定可能性チェックの結果を確認する。多自由度検定では、各行が零空間に直交する場合と、直交しない場合を分け、検定の rank・分子 df・分母 df・警告を記録する。最後に、同じ推定可能な仮説を冗長列のない等価モデルでも検定し、df が contrast の分散構造に従うことを比較する。

### 推奨

実装・説明では、次の 3 段階を混同しない。

1. lme4: ピボット付き QR で列を残す／落とす。
2. lmerTest: 単一 contrast の推定可能性を零空間（SVD）で確認する。
3. lmerTest: 残った係数と分散パラメータ共分散から Satterthwaite または Kenward–Roger の denominator df を計算する。

「零空間の基底を使って落とす列を決める」「落とした列数だけ denominator df を引く」という説明は採用しない。

参照: [lme4 2.0-6 の列削除処理](https://github.com/cran/lme4/blob/4aa26a91f9e676e9409f6cd8163ae92654ef1e7e/R/modular.R)、[lme4 2.1-0 のソース](https://github.com/cran/lme4/blob/4370052c3e7b5a6d66480ee5c652a5f1d5a2eb89/R/modular.R)、[lmerTest の contrast と Satterthwaite 処理](https://github.com/cran/lmerTest/blob/a90e9399c9c7569bd6fdf9e24a48f308ac782f0c/R/contest.R)、[lmerTest の推定可能性処理](https://github.com/cran/lmerTest/blob/a90e9399c9c7569bd6fdf9e24a48f308ac782f0c/R/estimability.R)、[lme4 issue #689](https://github.com/lme4/lme4/issues/689)。

## B4 — D1086 / D0504: mcr の Theil–Sen と同じ x のペア

**読んだ版:** 実験対象・CRAN 最新 mcr 1.3.3.1（2023-10-04 のソース、GitHub CRAN mirror HEAD 3d72540bf23a60eb7980ffb58da0f173f749a61c）、robslopes 1.1.4（CRAN 公開 2025-12-19、GitHub HEAD 1e7d725ecfef38bc54cc9fde504927bd512eb766）。実験条件は method.reg = TS、method.ci = analytical。mcreg の既定 methodlarge は TRUE、slope.measure は radian。両パッケージの該当 CRAN ソースには NEWS ファイルがなく、mcr の CRAN 情報にも BugReports の指定はない。今回の現象に対応する公開 issue は確認できなかった。

### 中央値と slope の区間端点

既定の methodlarge = TRUE では、Theil–Sen の有限な傾きの母集団から、**x が完全に同じ観測ペアをすべて除く**。x の同値群 \(j\) の大きさを \(m_j\) とすると、有限傾きの個数は
\[
M={n\choose2}-\sum_j {m_j\choose2}.
\]
同じ x で y が異なるペアは無限大の傾き、同じ x で y も同じペアは未定義の傾きになるため、どちらも中央値の有限傾き標本には入らない。ここでの x の同値判定は数値の完全一致であり、丸め桁数による同値判定ではない。

既定の高速経路では、mcr は robslopes の順序統計量計算を使ってこの \(M\) 個の有限傾きから中央値を選ぶ。異なる観測ペアから同じ有限傾きが生じた場合、その値を重複排除することはなく、順位にそれぞれ残る。M が偶数の場合、mcr は中央 2 個の順位を別々に取り、slope.measure が既定の radian なら 2 つの傾き角を平均してから傾きに戻す。

### analytical interval の幅を決める concordance 計算

ここが D1086 の「同じ x のペアは多くの場合 concordant と数えられるが、そうでない場合もある」の原因である。中央値・区間端点の有限傾き標本と、区間幅を決める Kendall 型の分散計算は、同じペアを同じ規則で扱っていない。

methodlarge = TRUE の analytical interval では、推定傾き \(\hat\beta\) に対して残差的な量
\[
z_i=y_i-\hat\beta x_i
\]
を作り、まず x、次に z の順に並べて concordance を数える。同じ x のペアは z の順に並ぶため、

- z の差が相対許容誤差を超えていれば concordant と数える。
- z の差が同値と判定されれば tie として扱い、concordant にも discordant にもしない。

同値判定は
\[
|z_i-z_j|<
10^{-12}\frac{|z_i|+|z_j|}{2}
\]
という相対許容誤差で行われる（等号ちょうどはこの条件に含まれない）。したがって、同じ x のペアがすべて concordant になるわけではない。残差的な量 z が異なるペアは concordant、z も同値のペアは tie である。

この concordance 数から Kendall 型の分散と信頼係数を決め、その後、有限傾き標本から下限・上限の順序統計量を選ぶ。したがって、**同じ x のペアは中央値・区間端点の傾き標本からは除かれる一方、区間幅の分散計算では concordant として寄与することがある。** これが「傾き標本では除外なのに、区間では concordant に見える」という一見矛盾した結果を生む。

### methodlarge = FALSE の場合

小標本向けの二次計算経路は別の規則を使う。x の差についても相対許容誤差 \(10^{-12}(|x_i|+|x_j|)/2\) を適用し、その範囲内なら差を 0 とみなす。したがって、完全一致だけでなく十分近い x も垂直ペアとして扱われ、有限傾き標本から除かれる。分散計算では無限大または未定義の傾きを中央値に置き換えるため、そのペアの符号寄与は 0 となり、concordant には数えない。

つまり既定の methodlarge = TRUE と methodlarge = FALSE では、同じ x のペアの分散計算への寄与が異なる。D1086 の既定条件では前者の concordance 規則を採用する。

### D0504 の小数の同値について

Theil–Sen の中央値そのものは、有限傾きの値を丸めて重複排除していない。異なるペアから同じ傾き値が出れば、その多重度を保って順序統計量に入る。一方、分析的区間の concordance 判定は、傾き値そのものではなく、推定傾きで変換した z の差に相対許容誤差を使う。小数値が「同値として扱われたり、扱われなかったり」する境界は、ここでは z の差が上記の \(10^{-12}\) 相対許容誤差を下回るかどうかである。さらに methodlarge = FALSE では x の差にも同じ型の許容誤差が適用される。

### R の出力で規則を確かめる入力案

まず 6〜8 点の小標本で、同じ x の観測を 2 点以上置き、その y は異なる値にする。別に、x と y の両方が完全に同じ重複点も加える。methodlarge = TRUE で slope、区間端点、拡張出力の tau 分散関連量を確認し、同じ x の異なる y のペアが有限傾き標本には入らない一方、変換後の残差量が異なると concordance に寄与すること、同じ残差量なら tie になることを確かめる。次に x の差を相対許容誤差の直下・直上に置いたペアを加え、methodlarge = TRUE（完全一致だけで除外）と FALSE（許容誤差で近似一致も除外）の差を確認する。最後に異なる観測ペアから同じ有限傾きが出るデータを作り、その傾きの多重度が順位に残るかを確認する。

### 推奨

D1086 と D0504 は、単一の「同じ x のペアをどう数えるか」にまとめず、少なくとも次の 2 つを分けて記録する。

1. **有限傾き標本:** 既定の高速経路では、完全一致する x のペアをすべて除外。近似一致は除外しない。
2. **analytical interval の concordance 分散:** 同じ x でも、変換後の z が相対許容誤差を超えて異なれば concordant。z が同値なら tie。

rStats.js が mcr 互換を目指す場合、この 2 段階を別々に再現する必要がある。特に「同じ x のペアは中央値にも区間にも一律に除外／一律に concordant」という単一規則にはしない。

参照: [mcr の Theil–Sen と analytical interval](https://github.com/cran/mcr/blob/3d72540bf23a60eb7980ffb58da0f173f749a61c/R/mcPBequi.r)、[mcr の相対許容誤差](https://github.com/cran/mcr/blob/3d72540bf23a60eb7980ffb58da0f173f749a61c/R/mcrMisc.r)、[robslopes の TheilSen](https://github.com/cran/robslopes/blob/1e7d725ecfef38bc54cc9fde504927bd512eb766/R/TheilSen.R)、[robslopes の concordance / inversion 計算](https://github.com/cran/robslopes/blob/1e7d725ecfef38bc54cc9fde504927bd512eb766/src/countIndividualInversions.cpp)。

## B5 — D0942: stats::free1way の mu と permutation confidence interval

**読んだ版:** 実験対象 R 4.6.2（SVN r90784）。R-4-6-branch の SVN r91109（commit e8973fe92661aeb5391bb4a59f234174ef95d8b7）と R-devel の SVN r91124（commit 3df2954f7bc2c1119451bcd27923e340880d6d81）の free1way、ヘルプ、NEWS を照合した。中心となる推定・permutation・区間計算の関数は両スナップショットで同一だった。なお r90784 のタグそのものは GitHub mirror から取得できず、release revision そのものの再確認はできていない。

### NEWS・issue

R-devel の最新 NEWS には free1way の Jeffreys 型 penalized likelihood と rfree1way の offset 関連の追加があるが、ここで問題にしている mu のパラメータ化、permutation 分布、区間反転の規則を変更した記録はない。R Bugzilla にも、非ゼロ mu と permutation confidence interval の同一報告は見つからなかった。R Project Blog の free1way 解説も確認した。

### mu は生データの平行移動ではなく、検定する群シフトの帰無値

free1way のヘルプが定める帰無仮説は、基準群以外の群シフト \(\delta_k\) について
\[
H_0:\delta_k-\mu_k=0.
\]
したがって \(\mu_k\) は検定したい群シフトの帰無値であり、観測された応答値そのものを \(\mu_k\) だけ平行移動する指定ではない。

推定時のパラメータ化は
\[
\delta_k=\mu_k+\theta_k
\]
であり、返される係数は \(\theta_k=\delta_k-\mu_k\)、すなわち帰無値からのずれである。既定の summary の検定対象は \(\theta_k=0\)、元の群シフトでいえば \(\delta_k=\mu_k\) となる。絶対的な群シフトの推定値が必要なら、返された係数に \(\mu_k\) を加える。

### permutation 分布は非ゼロ mu の下で作り直されない

ここが過去の候補式と一致しなかった原因である。R は permutation 用の基準分布を、**実際の群シフトが 0 のモデル**で一度作る。上のパラメータ化では \(\theta_k=-\mu_k\) に固定すると \(\delta_k=0\) になる。この制約付きプロファイルから permutation 用の score residuals を作る。

これは次のものとは異なる。

- 非制約の最尤推定後に保存された残差をそのまま使うこと。
- 実際の群シフトを \(\mu_k\) に固定したモデルから permutation 分布を作ること。
- 観測された応答値を直接 \(\mu_k\) だけ移動すること。

2 群の場合は、制約付きプロファイルの情報量に基づく標準化を行ってから score statistic を作る。permutation は群サイズ・層別の周辺度数を保つ条件付き分布に基づく。summary では検定したい \(\theta\) の値（既定は 0）で観測 score statistic を計算する一方、参照する permutation 分布は \(\delta=0\) のままである。R のソースコメントも、permutation 分布を \(\delta=0\) に固定する理由を、permutation p-value と permutation confidence interval の反転を整合させるためとしている。ただし、この実装記述だけから、非ゼロ \(\mu\) のすべての条件でこの参照分布が有限標本において正確な検定水準を保つかは**ソースからは分からない**。ここでは R の実装規則と、その統計的妥当性の評価を区別する。

このため、モデルの \(\mu\) を 0、0.5、2 と変えても permutation の基準分布が同じで、観測 score statistic や Z 値だけが変わるという実験結果は、ソースの処理と一致する。以前の候補のうち「mu を加えたモデルの残差を permutation に使う」ものは R の規則ではない。R は相対係数を \(-\mu\) に固定し、実際のシフトが 0 となる制約付きモデルから基準分布を作る。

### permutation confidence interval

2 群の場合、confint の permutation 区間は同じ permutation 基準分布を使い、候補となる \(\theta\) の値について score test を反転して上下限を求める。候補値ごとに permutation 分布を新たに生成するのではない。したがって、返される区間は \(\theta=\delta-\mu\) の区間であり、絶対的な群シフト \(\delta\) の区間にするには、上下限の両方に \(\mu\) を加える。

この permutation 区間は 2 群の比較に限られる。複数群の場合に同じ区間反転が一般に提供されるわけではない。Monte Carlo 標本数や exact の指定は参照分布の構築方法を変えるが、非ゼロ \(\mu\) のときに基準分布を \(\delta=\mu\) へ移すわけではない。

### R の出力で規則を確かめる入力案

層別なしの 2 群、各群 6〜8 観測程度の小さな順序応答データを用意し、群間で応答分布が少しずれるようにする。モデルのデータと群割当は固定し、mu だけを 0、0.5、2 と変える。可能なら exact = TRUE として Monte Carlo の乱数誤差を除き、各モデルの係数、Permutation の統計量、基準分布の期待値・共分散、信頼区間を記録する。実際のシフト 0 に制約したプロファイルから得る参照分布は mu を変えても不変で、観測 score と係数尺度上の区間が変わること、絶対シフト尺度に戻すと区間端点が mu だけ平行移動することを確かめる。exact が使えない構成では、同じ乱数 seed と十分大きい B を使い、基準分布の差が Monte Carlo 誤差の範囲かを確認する。

### 推奨

D0942 の説明は修正する。R の規則は「\(\mu\) は群シフトの帰無値。推定係数は帰無値からのずれ。permutation 基準分布は実際のシフト 0 の制約付きモデルから作り、区間はその同じ基準分布を使って係数 \(\theta\) 上で反転する」である。以前の「null model residuals with offset mu」という説明は不正確である。rStats.js の互換実装を検討する際は、係数の尺度（絶対シフトか、\(\mu\) からの差か）と permutation 基準分布の帰無モデルを分けて仕様化する。

参照: [R-4-6-branch の free1way 実装](https://github.com/wch/r-source/blob/e8973fe92661aeb5391bb4a59f234174ef95d8b7/src/library/stats/R/free1way.R)、[free1way のヘルプ](https://github.com/wch/r-source/blob/e8973fe92661aeb5391bb4a59f234174ef95d8b7/src/library/stats/man/free1way.Rd)、[R-devel NEWS](https://github.com/wch/r-source/blob/3df2954f7bc2c1119451bcd27923e340880d6d81/doc/NEWS.Rd)、[R Project Blog: free1way](https://blog.r-project.org/posts/free1way/)。
