# 1.48.0 と rstats-ui 0.4.0 の記録 (時系列。決定もここ)

計画は [briefs/w148/plan.ja.md](../briefs/w148/plan.ja.md)。作業ブランチ dev/1.48 (worktree .claude/worktrees/w148)、エージェント用の
worktree .claude/worktrees/w148a (detached、毎回 dev/1.48 に合わせる)。塊ごとの記録は experiments/w148/<塊>/。

## 2026-12-21 — セッション 91: 範囲の決定と準備

- **ユーザーの決定:**
  - 1.47.0 の後の残りを全部 1 回で公開する。版は 1.48.0 (機能の追加を再開)
  - 実装は Claude の独立エージェントが分野ごとに 1 体ずつ行う
  - rstats-ui 0.4.0 を同じ日に公開する
  - emmeans への報告 D1548・D1549・D1554 の裏取りは ChatGPT に頼む (送るのはユーザー)
  - 計画を承認した (塊 A0・A1・B1〜B8・C、順序 A1 → B3 → B4 → B7 → B5 → B2 → B6 → B1 → B8)
- 状態の確認: 対応しない 35 件のうち D0616 は 1.47.0 で済み。1.47.0 で D1541・D1553 が加わった。見直しの表の D1443・D1436・D0678 は
  1.47.0 で直っている。照合のイメージ 4.6.2-w147 (statmod・sp・clubSandwich・logcondens) と 4.6.2-w147b (forecast 9.1.0) は手元にある。
- worktree w148 (dev/1.48) と w148a (detached) を main 1b788c9d2 から作った。node_modules は本体への symlink。
- Issue #597 を作った (計画の承認で了承)。
- C: ChatGPT への指示書 briefs/w148/chatgpt-c.ja.md と依頼文。一時ブランチ chatgpt/w148-c (3198adf26 = main + 指示書) を push (ユーザーの了承)。送るのはユーザー。
- A1 のエージェントを起動 (dev/w148-a1、土台 0716827ba、差異は D1555 から)。途中で決まりを 1 つ変えた: 新しい警告は英語だけ、カタログは P9 で 1 回 (SendMessage で伝えた)。
- A0 (Claude) を済ませた (experiments/w148/a0/log.md): c1 の TSDoc、api-ja-extract の直し、D1551 の警告、nsdiffs の警告、デモのタイムアウト、report の Error 層。
  W5 の残りは P9 へ。haiku の費用はここまで $0.0118 (訳 2 回)。
- 見つけたもの (experiments/w148/found.md): ocsbTest の短い系列 (B8)、lmer の ML で残差の df 1 (B3)。
- 残りの塊の依頼文を用意した (B3・B4・B7・B5・B2・B6・B1・B8)。
- 全体の試験 (Node 24、dev/1.48 の 56f6ff54a、A0 の後): 13657 件のうち通過 13621・失敗 0 (残りは skip・todo・it.fails)。
- C (ChatGPT): 区切り A を R で確かめ (emmeans 2.0.6 のイメージ 4.6.2-emm206)、報告 R080〜R083 の下書き。D1549 は設計の違いに (ユーザーの決定)。
  **R080〜R083 は送らない、送るのはユーザーが後日** (ユーザーの決定)。区切り B の 5 件は各塊に (found.md)。記録 experiments/w148/c/log.md。
- **rStats Studio の 1.47.0 への意見** (rStats-Studio の work/vue3-dashboard-foundation の docs/rstats-ui/FEEDBACK_1.47.0.ja.md、写しは
  experiments/w148/studio/): 1 grubbsTest の両側の p (R の outliers も p = 0: R の誤り)、2 cor・cov に列の名前、3 netmeta の format() と exponentiate。
  **ユーザーの決定: 3 つとも 1.48.0 に、2 はデータフレームを渡す形** → 新しい塊 B9 (依頼文 experiments/w148/request-agent-b9.ja.md)、A1 の次に起動。
- **A1 を取り込んだ** (merge a28d48d15: D1549 の両方の変更を合わせ、生成された文書は作り直し、stl.ts の TSDoc を合わせた)。A0 の差異を D1563 に。
  forecast 9.1.0 でも nsdiffs の警告の形は同じ。短い系列の OCSB は 9.1.0 で変わった (13 個で 1 回目が失敗) → 試験と found.md (B8) を 9.1.0 に。
  全体の試験 (Node 24、e0635ab1b): 13712 件のうち通過 13676・失敗 0。
- **ユーザーの決定 (A1 の判断待ち 8 件):** R018 以外は推奨どおり。**R018 は外部の読み手に** (指示書 briefs/w148/chatgpt-c2.ja.md、
  依頼文 experiments/w148/request-chatgpt-c2.ja.md、一時ブランチ chatgpt/w148-c2 = main + 指示書 + A1 の R018 の実験 3 ファイル)。
- **ユーザーの決定 (A1 の残り):** 気づいた差のうち ets の AAN・stlm の季節の etsModel・autoArima の値 1 つ・mjca(adjusted) の R のエラーは B8 へ
  (found.md)。W4-1〜6 と網羅の配列の 1e±150・多数の水準の軸は、機能の塊の後に新しい塊 A2 として 1 体で。

- **C2 (R018):** ChatGPT の答え (c9992e2ba) を受け取った (experiments/w148/c2/)。規則の説明は B2 で R-devel の出力で確かめてから使う (found.md)。
- **ブランチの片づけ (ユーザーの決定 2026-12-22):** 一時の chatgpt/w148-c・c2 (リモートと手元) と手元の dev/w148-a1 を消した (答えは dev/1.48 に保存済み)。archive/* のブランチ 29 本は同じ名前のタグに移して消した (29 個とも SHA 一致、前からあった archive のタグ 27 個と合わせて 56 個)。ユーザーの別の作業の 3 本は触らない。公開の手順 7 を「archive はタグで」に直した。
- **rStats Studio の返事 (2026-12-22):** 1.47.0 への意見の返事 (~/.claude/plans/w148/reply-to-studio.ja.md、ユーザーが渡した) を読み、3 件とも
  そのままで構わない。exponentiate に対応しない結果 (metareg・metabias) ではエラーになる、と受け取り、Studio の側で渡す先を対応する結果だけに
  絞る (Studio の HANDOFF の「2026-12-22 — To do when moving to rStats.js 1.48.0」)。rStats.js の側の変更はない。B9 に決まりを 1 つ伝えた:
  対応しない結果に exponentiate を明示して渡したら "always" でも "never" でもエラー (渡さないときは今のまま)。
- **B9 を取り込んだ** (merge a5cab283f、ぶつかる所なし。src と試験は B9 の全体の試験 (Node 24、失敗 0) のコミットと同じ)。D1564〜D1566、
  報告 R084 (outliers、下書き、送らない)。**ユーザーの決定: B9 の判断待ち 7 件はすべて推奨どおり。** netleague は format() でなく
  netleague(fit, { exponentiate }) で変換する (Studio の理解と違う) → Studio への補足 experiments/w148/studio/note-netleague.ja.md (ユーザーが渡す)。

## 2026-12-22 — セッション 92: B3

- **B3 (混合) のエージェントを起動** (dev/w148-b3、worktree w148a、土台 4e5de2277、差異は D1567 から)。依頼文は request-agent-template.ja.md の本文 +
  request-agent-b3.ja.md。補足を 1 つ足した: found.md の B3 の 2 件目 (推定できない固定効果の方向が 2 つ以上のときの列と lmerTest の df、
  c/answer-b.md の B3) も項目 8 に含め、R の出力で確かめてから使う。
- **B3 を取り込んだ** (merge e59385d62、ぶつかる所なし。エージェントの報告: 項目 1〜5・7・8 は済み、6 は基準だけ、網羅の配列は残り。差異 D1567〜D1573、
  D0617・D0618 を書き直し、D0988 に追記、D1000 を混合モデルの節へ)。src の差分を読んだ (重み・offset のない当てはめは前と同じ経路)。
  merge の後の全体の試験 (Node 24): 13816 件のうち失敗 6、すべて fuzzCoverage (新しい export lmerStep・lsMeans・ranova の factors と todo の
  未記入、エージェントの最後の登録の後)。factors/mixed.json に 3 関数を足し (ほかの分野の変化は戻し、1.44.3 M4 の注記は残した)、
  todo.json を書き直した (8e3c5c395)。fuzzCoverage は通る。計算の試験の失敗は 0。
- B3 のほかの塊への項目は found.md へ (A2: confintLmer の sig01 の profile の下限 R 0.1387・rStats.js 0.1153、B5: joint_tests の (confounded) の
  df2、道具: na-normalize.mjs を引数なしで流すと 19 ファイルを壊す)。
- **ユーザーの決定 (B3 の判断待ち):** 項目 6 (glmer の .sigma のプロファイル) は今のまま (NaN と警告、D0674)。最適化の手法の control は受け取って何もしない
  (エージェントの案、依頼文の「エラー」から変更)。ほかの 5 件 (重み 0・offset の列・subset の番号・名前 lmerStep と lsMeans・デモの例) は推奨どおり。
  **網羅の配列は今、B4 の前に** → 新しい塊 B3b (依頼文 experiments/w148/request-agent-b3b.ja.md、目標は todo.json を B3 の前の状態に戻すこと)。
- **ユーザーの方針 (2026-12-22): token を抑え、比較的単純で外注できるものは OpenRouter の haiku 5.5 へ。** 雛形 request-agent-template.ja.md に
  「日本語の文は書かない」を足した (B4 から): 差異の DB の ja は `- [ja-todo] <英語>`、docs/ja/r-functions.json は `"[ja-todo] <英語>"`、手引きの日本語の版は
  作らない。取り込みの後に Claude が haiku でまとめて訳す。P9 の検査に「`[ja-todo]` の印 0」を足した。一時の worktree で確かめた: 印つきの項目は
  `differences add`・`render`・`check` を通る (試験の落ちは review の未記入だけで、印とは関係ない)。
- **ユーザーの決定 (2026-12-22): エージェントの効率の対策 1〜6 をすべて。** 原因: B3 は 88 分・tool 288 回・約 68 万 token、B3b は 2 時間を超え、そのうち
  1 時間以上が混合の分野の fixture の作り直し (実験で流した R を分野の全部の配列ごと amd64 のエミュレーションでもう一度)、2 つ組・3 つ組の網羅で 2658 例
  (largeN 54 件で 23 MB)、全体の試験の重複。対策: (1) 照合は新しい関数・選択肢・値を最低 1 回、pairs・triples は todo へ、数値を変えない選択肢は単体の
  試験と exempt、(2) fixture は差し込み (新しい道具 scripts/fuzz-fixture-splice.mjs、mixed-new と linalg-fns で oracle と同じバイトを確かめた)・largeN は
  関数ごとに 1 件、(3) 全体の試験はエージェントが最後に 1 回、Claude は取り込みの後に登録と網羅の試験だけ、(4) 塊ごとに約 2 時間・tool 約 150 回、
  ログは短く、(5) 塊を 2 段に分けない、(6) B4 からエージェントのモデルを Sonnet 5.5 に (試し、質は取り込みで見る)。雛形 request-agent-template.ja.md を直した。
- **B3b を取り込んだ** (merge 0ae3a8673)。234 分・tool 402 回・約 84 万 token (対策の前の決まりで動いた最後の塊)。todo.json の functions・options・values は 0、
  pairs・triples は B3 の前からの項目だけ (B3 の前からの未網羅も大きく減った)。照合で rStats.js の誤り 6 件を直した (lsMeans の入れ子の検出、lmer の平らな基準の
  誤ったエラー、KR の Sum Sq・Mean Sq、lmerStep の表、glmer の subset と mustart・etastart、glmer の start からのやり直し)。差異 D1574〜D1580。エージェントの
  全体の試験 (36b33a5be) は 13821 件で失敗 0、その後はログだけ。取り込みの後は登録と網羅の試験 (fuzzCoverage・differences・rIndexDoc、21 件) を流して通った。
  判断待ち 5 件は推奨どおり (ユーザーの指示: 離席中は推奨で)。残りは found.md へ (A2・B5・P9 の報告)。
- **B4 (生存) のエージェントを起動** (dev/w148-b4、土台 4cde9fdbb、差異は D1581 から、**モデル Sonnet 5.5**、新しい決まりの雛形で)。
- **B4 を取り込んだ** (merge 05a450b50)。**Sonnet 5.5: 31 分・tool 127 回・約 26 万 token** (B3 の 88 分・68 万、B3b の 234 分・84 万に比べて大きく減った)。
  済み: coxph の残差 5 種 (80 例が R と一致)、ties "exact" (12 例)、concordance (11 例)、survfitCoxph の scale、survfit の n.id、survreg の cluster・robust (8 例)。
  差異 D1581・D1582、D0621・D0834 を書き直し、D1007 は解消で消した。**残り (推奨どおり 1.48.0 の外へ):** 項目 5 の大部分 (層・集落・計数過程の Cox からの
  survfit、offset のある survfitCoxph、frailty・tt の id: 基準ハザードの中心の書き直しと出力の形の変更、1〜2 日)、項目 6 の D0834 の残り、exact で iterMax が小さいとき。
  取り込みで直したもの (Sonnet の作業の穴): --write-factors でほかの分野の factors が書き換わっていた (B4 の生存の 5 関数だけ残して戻した)、fixture で照合した
  項目を --write-todo で todo に入れていた (exempt.json に fixture の名前を理由として入れ、todo の functions・options・values を 0 に)、全体の試験の後の直しで
  失敗 2 種が残っていた (format の 8 辞書に nId のラベル、concordance のデモの例を作り R の値と一致を確かめた。CHANGELOG の Unreleased と NOT_IN_DEMO_YET は戻した)。
  [ja-todo] 6 件を haiku で訳した ($0.0073、「あてはめ」を「当てはめ」に、formulas.md のリンクを直した。道具に docs/ja のファイルの一覧と「当てはめ」を足した)。
  雛形にこの教訓を足した (exempt の書き方、--write-factors の注意、デモの例、8 辞書のラベル、全体の試験の失敗を残さない、最後の SHA)。
- B4 の取り込みの後の全体の試験 (Node 24、a487ff626): 13937 件で失敗 0。
- **B7 (回帰) のエージェントを起動** (dev/w148-b7、土台 a487ff626、差異は D1583 から、Sonnet 5.5。依頼文は雛形 + request-agent-b7.ja.md を組んだファイルを読ませた)。
- **B7 を取り込んだ** (merge d8b028561、Sonnet 5.5 で 32 分・tool 124 回・約 26 万 token)。factors・todo はきれい (regression だけ、functions・options・values 0)。
  済み: rq の se ker・boot、geeglm の jack・j1s・fij、svyglm の負の二項と quasi、weightit cbps の cauchit・cloglog、rlm の MM の init (R も無視)、regtest の lm の retFit。
  差異 D1583 と 7 項目の書き直し。[ja-todo] 8 件は haiku ($0.0082)。全体の試験 (e1f16f2ba): 13995 件で失敗 0。判断待ち 2 件は推奨どおり (regtest の fit を和の型に、
  D1583 の review)。**残り (1.48.0 の外へ):** rq の se "iid" (未解明、実験 3 回)・boot のほかの方法と重み、glm.nb の epsilon と高速化、weightit ipt の
  cauchit・cloglog、GEE jack の scale.fix と fij の zcor。rStats-CS の契約の選択肢の列挙は P9 で。
- **B5 を取り込んだ** (merge fd590cae7、Sonnet 5.5 で 34 分・tool 142 回・約 26 万 token)。済み: D1541 (交互作用の対比の exclude・include、simple のリスト、combine)、
  cov.reduce の式 (covReduce)、D1111 (manova の singularResiduals、R と 9 桁)、clmSlice・clmConvergence (新しい export、デモの例つき)、emmSummary の df が NaN の行。
  D1230 は再現せず (注記)。新しい差異なし、5 項目を書き直し。[ja-todo] は haiku で 6 件 ($0.0094)、D1113 は haiku が 2 回とも inline code を変えたので手で訳した。
  判断待ち 3 件は推奨どおり (singularResiduals の名前、cov.reduce の式を文字列で、interaction と poly はエラーのまま)。**残り (1.48.0 の外へ):** clm の柔軟な
  リンク (2〜3 日)、fac.reduce、D1113 と joint_tests の (confounded) の df2 (R の零空間の基底)、scale のモデルの linear.predictor の平均、D1046、手引き、rStats-CS の契約 (P9)。
- B5 の後の全体の試験 (b881abf74): 14027 件のうち失敗 4、すべて fuzzCoverage (clmSlice・clmConvergence を comparisons.json に足した後に網羅を流し直していなかった)。
  factors に 2 関数を足し (scripts/fuzz-factors-keep.py: 土台の factors のうち名前の関数だけ新しくする道具)、fixture w148b5clm で exempt、todo を書き直した (c10d4e960)。
  雛形に「comparisons.json に足したら fuzz-coverage を流し直す」と道具を足した。
- **B2 (検定) のエージェントを起動** (dev/w148-b2、土台 2bac49f6a、差異は D1584 から、Sonnet 5.5)。found.md の B2 の 3 項 (mcr の Theil-Sen、free1way の mu、R018) も入れた。
- **B2 を取り込んだ** (merge d4c49effc、Sonnet 5.5 で 33 分・tool 144 回・約 30 万 token)。済み: ciSe・ciSp・ciThresholds (新しい export、61 例、R の乱数の流れも同じ)、
  coords・ciCoords の input、smoothRoc の fitdistr (最適化で当てる 4 分布は R の optim の止まりで 5e-4)、wilcox の digitsRank、Kendall の O(n log n) (同じ整数)、
  kappa の invZ。epiR のほかの族・powerSurvEpi・survivalROC の NNE は既にあった。差異 D1584・D1585。[ja-todo] は haiku 3 回 ($0.0107、D1585 は 3 回目で通った。
  道具に断った候補の保存を足した)、デモの題は手で。判断待ち 2 件は推奨どおり (fitdistr の許容 5e-4、digitsRank と正確な区間はエラー)。
  **残り (1.48.0 の外へ):** fisher.test の hybrid (数日)、ScheffeTest の複数の項 (式とデータの入口、半日)、power.williams.test (R に見つからない)、logcondens の平滑化、
  boot_log_TOST (1 日、R の出力は実験 10)、digitsRank の正確な区間、found.md の B2 の 3 項 (mcr の Theil-Sen、free1way の mu、R018)。
- B2 の後の全体の試験 (32a2d1343): 14104 件で失敗 0。
- **B6 を取り込んだ** (merge 04411a43f、Sonnet 5.5 で 32 分・tool 120 回・約 24 万 token)。済み: confintRma の type "HT" (1e-9)、leave1outRmaMh・cumulRmaMh
  (新しい export、9 の当てはめで 1e-9、デモの例 2 つ)、rma.mv の cvvc (TRUE と "varcor"、3e-3)、dist "gcd" (正確な測地線。R の距離は WGS84 の測地線と 3e-5 まで違い、
  規則は実験 3 回で分からず: D1586)。差異 D1586・D1587、D0884 を書き直し。[ja-todo] は haiku ($0.0080、道具がデモの題も訳すようにした)。判断待ち 4 件は推奨どおり
  (order は R の並べ替えキーの意味、名前 leave1outRmaMh・cumulRmaMh、gcd は正確な測地線、suspected の 4 件 (D1518・D1064・D1066・D1496) はこの版では触らない)。
  **残り (1.48.0 の外へ):** cvvc "varcov"、rma.uni の leave1out・cumul (既にあるか確かめる)、R の gcd の式、手引き。
- B6 の後の全体の試験: 14133 件で失敗 0。
- **B1 を取り込んだ** (merge 498f26115、Sonnet 5.5 で 37 分・tool 131 回・約 31 万 token)。済み: r 関数 24 本の引数の使い回し (数だけの呼び出しはビットが同じ、30 例)、
  RNGkind のほかの種類 5 つと正規の Box-Muller・Kinderman-Ramage (102 例)、psmirnov・qsmirnov の simulate・B・exact false (20 例)、rnegbin・simulateLm・simulateGlm
  (新しい export、18 例、デモの例 3 つ)。差異 D1588・D1589、3 項目を書き直し。[ja-todo] は haiku ($0.0072)。B2 の試験の型エラー (wilcoxDigitsRank) を直した。
  判断待ち 3 件は推奨どおり (二列の binomial は割合、rnegbin の mu・theta は必須、psmirnov は simulate が優先)。**残り (1.48.0 の外へ):** d・p・q の使い回し (86 関数、
  約 1 日)、n のベクトル、Ahrens-Dieter、Gamma・逆ガウス・quasi の simulate、Marsaglia-Multicarry の R の警告。
- **ユーザーの決定 (2026-12-22): 1.48.0 の残りを絞る。** 各塊の「残り」のうち、glmer の極端な入力、confintLmer の sig01、層と計数過程の Cox からの survfit、
  d・p・q の使い回し、R018 と、元の B8 のうち found.md の時系列の件だけを入れ、ほかはすべて「対応しない」で閉じる (元の B8 の 9 項目と A2 の網羅の軸も)。
  新しい塊 B10a (混合 2 件と R018)・B10b (survfit)・B10c (d・p・q)・B10d (時系列) の依頼文を書いた (briefs/w148/plan.ja.md の末尾)。
- B1 の後の全体の試験: 14305 件のうち失敗 1 (fuzz1351-mixed-w148-post-large の 120 秒の時間切れ、単独で約 70 秒)。この試験の上限を 400 秒にした。
- **B10a を取り込んだ** (merge 7f7a66b35、Sonnet 5.5 で 26 分・tool 103 回・約 24 万 token、エージェントの全体の試験は失敗 0)。R018: R-devel r91121 の 126 例から規則を
  見つけ wilcox の正確な区間を R-devel に合わせた (126 例で一致、150×150 が約 1 秒に)。D0079 を書き直し、R018 は「送るものなし」。confintLmer の sig01: rStats.js
  (0.1153) が正しく、R (0.1387) は粗い格子のスプライン (D1590、r-inaccurate)。glmer の極端な入力: 止まらないのではなく、1379 例のうち 7 例がすぐエラー。lme4 の値が
  使えるのは 3 例で、PIRLS に観測情報の Newton の一歩が要る (1〜2 日)。**推奨 (ユーザーの指示: 離席中は推奨で):** 1.48.0 ではエラーの文を分かりやすくしたところまで
  (D1591)、観測情報の一歩は「対応しない」で閉じる (応答が中央値の 100 倍・重み 1e8 という極端な入力の 3 例だけのため)。[ja-todo] 3 件は haiku ($0.0070)。
- **B10b を取り込んだ** (merge 2130563a6、Sonnet 5.5 で 34 分・tool 125 回・約 21 万 token)。層のある coxph と計数過程の coxph からの survfitCoxph (式と配列の両方、
  22 例を 1e-12、デモの例つき)。層のない当てはめの出力は変わらない。エージェントの全体の試験は失敗 2 (機械の負荷 36 での時間切れ: fuzz1351-regression-tobit・
  tdroc119Edge、単独で通る)。取り込みの後は関係する試験 564 件を流して通った (全体の試験は P9 で Node 24・22 で流す)。判断待ち 2 件は推奨どおり (newdata に層の変数が
  あるときはエラー、strata は行ごとの名前)。**残り (閉じる):** id ごとの曲線、summary の censored の選択。[ja-todo]: デモの題は haiku ($0.0057)、D0834 は haiku が
  inline code を 1 つ落としたので手で。
- **ユーザーの決定 (2026-12-22 夕方): token は潤沢になったので外部委託 (OpenRouter の haiku) はしない。** 訳は Claude か Sonnet のエージェント。[ja-todo] の決まりはそのまま (取り込みのときに Claude が訳す)。
- **B10c を取り込んだ** (merge e35d00465、Sonnet 5.5 で 33 分・tool 98 回・約 19 万 token、エージェントの全体の試験は失敗 0)。d・p・q の 77 関数が R の規則で使い回す
  (67 例、数の呼び出しはビットも型も同じ、src/internal/recycle.ts の recycleDpq)。判断待ち 2 件は推奨どおり (ベクトルの引数なら number[]、Float64Array は x のときだけ)。
  取り込みで速さを測った: 数だけの pnorm・dnorm・qnorm が 1 回あたり約 1.5 倍遅くなっていた (2e6 回で pnorm 167 → 253 ms)。recycleDpq に配列を作らない速い道を
  足して 190 ms に (重い関数は 4% 以内)。D0612 は私が訳した (外部委託はしない)。
- B10c の後の全体の試験 (速い道の後): 14456 件で失敗 0。
- **B10d を取り込んだ** (merge 903d9b317、Sonnet 5.5 で 30 分・tool 93 回・約 19 万 token、エージェントの全体の試験は差異の review の 1 件だけで直した)。ocsbTest の
  短い系列を forecast 9.1.0 に合わせた (n 9〜22 × AIC・BIC・AICc で n=9 以外一致、it.fails 4 件を it に、D1555 は matched)、ets AAN で alpha を固定したときの止まりは
  rStats.js の誤りで直した (開始点を足し、対数尤度は R 以上)、stlm の季節の etsModel は R の警告で落とす、1 つの値の autoArima は R と同じ ARIMA(0,0,0)。差異 D1592・
  D1593 (どちらも R に合わせない)。日本語は私が訳した。**これで 1.48.0 の機能の塊はすべて取り込み済み。** 次は P9a (CHANGELOG・警告のカタログ・契約) → P9b (日本語の API)。
- **P9a を取り込んだ** (merge 4c31f071a、Sonnet 5.5 で 46 分、全体の試験 14429 件で失敗 0): CHANGELOG 1.48.0 の節、新しい警告 24 種の 8 言語のカタログ (forecast 9.1.0 の文の 6 件の訳も直した、warning:audit で訳のない警告 0)、rStats-CS の契約 (不一致 194 → 0、新しい 14 関数、d・p・q のベクトルの overload)。CHANGELOG の Fixed から 1.48.0 で新しいコードの 2 行 (concordance の null、recycleDpq の速い道) を消した。**P9b (日本語の API) を起動** (dev/w148-p9b、土台 5cac57902、未訳 380・stale 181)。
- **P9b を取り込んだ** (merge cb79ac39d、Sonnet 5.5 で 6 分): 日本語の API の未訳 380・stale 181 を訳した (未訳 0・stale 0・重複キー 0)。抜き取りで見て、recycle の訳「再利用」を差異の DB と同じ「使い回し」にそろえた。版上げ・大きさの表・README の表は Claude が済ませた。
- **独立レビュー** (文脈なしの Claude のエージェント、Opus、18 分・tool 118 回): 高・中の誤りなし。確かめた低い所見 4 件 (F1 bootMer の type を調べない、F2 lmer の
  offset の欠測が dataUsage で「重みの欠測」と記録される、F3 `subset: undefined` が TypeError、F4 stlm の小文字の etsModel で余計な警告) と疑い 3 件 (S1 digitsRank の
  丸め、S2 mu が 0 以外のときの正確な条件つき区間、S3 clmSlice の grid 1)。Claude が R で確かめた (experiments/w148/p9/01〜03): **S1 は本物** (R の signif は桁を
  そろえた値を偶数へ丸める: 2.5→2、0.15→0.2、0.125→0.12。toPrecision は違う。digitsRank の例で W 21.5 → R の 21)、**S2 は本物** (R-devel は x - mu の得点の帰無
  分布を使う: x = -0.5, 1.5, 2, 3, 4, 6、mu 0.5 で R-devel [0.5, 5]、rStats.js は [-0.5, 6] だった。B10a の 126 例はすべて mu 0 だったので見えなかった。B10a の試験の
  mu 0.5 の期待値も R-devel ではなかったので R-devel の値に直した)、**S3 は本物** (R の slice の grid 1 は下端)。F1・F3・F4・S1・S2・S3 を直し試験 (test/review148.test.ts
  など) をつけた。F2 は dataUsage の理由の名前だけの誤りで、直すには混合モデルの model frame に offset の列を通す必要があるので次の版に回す (glmer も 1.44.3 から同じ)。
  D0079 と CHANGELOG に mu の扱いとレビューの一文を書いた。
- 最終の全体の試験 Node 24 (b6da76f75): 14471 件で失敗 0。
- 最終の全体の試験 Node 22: 14471 件のうち通過 14420、失敗 0。
- Linux x86_64 Node 24 (変わった試験 92 ファイル、レビューの直しの前の木で、4886 秒): 89 ファイル通過。失敗 3 はエミュレーションの時間切れ (autoArima の nottem・usacc_full 300 秒、rmamv135 の大きな当てはめ 60 秒)、エラー 1 は fuzz1351-mixed-w148-post-large のワーカーの SIGKILL (docker の 6 GB に重いワーカーが重なった)。数の違いによる失敗は 0。post-large とレビューで直した 8 ファイルを流し直し中。
- Linux の流し直し (レビューで直した 8 ファイル): すべて通過。fuzz1351-mixed-w148-post-large は Linux の docker (6 GB) でワーカーが SIGKILL (2 回)。Mac での最大の記憶は約 3.9 GB (n = 10000 の Kenward-Roger)。CI は公開リポジトリの ubuntu-latest (16 GB) なので通る見込み。CHANGELOG の日付を 2026-12-22 に。
- 手元の作業ブランチ dev/w148-* 13 本を消した (ユーザーの指示、すべて dev/1.48 に取り込み済みを確かめた)。worktree w148a は dev/1.48 で detached。
- **main の CI (run 51042110542) が型検査で落ちた:** test/review148.test.ts の `{ subset: undefined }` が exactOptionalPropertyTypes に合わない (レビューの直しの試験を足した後に `npm run typecheck` を流していなかった)。`as never` にして typecheck・spec:validate・試験を確かめ、main に直しのコミットを載せる。
- **1.48.0 を公開** (2026-12-22、セッション 93): 直しのコミット 90cf17995 の CI (run 51043904747) は緑、タグ v1.48.0、Release run 51046228444、npm 承認済み (staged 0c1cff33)。
  公開後の確認: jsDelivr 入口 19・406 ファイルすべて 200、Pages の API 英日 v1.48.0、公開中のデモは 532 例すべて pass でエラー 0。CDN の確認は同時 8 本の版にした
  (experiments/w148/release/cdn-check.py、1.47.0 で前の版と同じ結果)。docs/ja/api-reference.md の CDN が 1.45.1 のままだったので直した。
- **rstats-ui 0.4.0 を公開** (2026-12-22): main d82a9fc、タグ v0.4.0、npm 承認済み (staged 73406d39)、公開後の確認はすべて通過 (HANDOFF)。
