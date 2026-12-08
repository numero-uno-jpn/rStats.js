# クリーンルーム前のコードの棚卸し (2026-12-08〜、セッション 64〜)

台帳は `briefs/precleanroom-audit.ja.md` (生成物、`node scripts/precleanroom-audit.mjs`)。この記録は経緯と判断を時系列で残す。

## 1. 始めた理由と前提 (2026-12-08)

- 2026-10-24〜11-09 は「R のソースは読んでよい、写さない」期間だった。11-09 に誰もソースを読まないクリーンルームへ移った
  (CONTRIBUTING)。この期間のコードを点検し直した記録はない。外から「L-BFGS-B がクリーンルームを満たすか」と聞かれて判明した
  (L-BFGS-B は作者の Fortran 版 2.1 の移植で、BSD-3。12-07 に NOTICES を直し済み)。
- ユーザーの指示: 「クリーンルーム問題の完全解決」。前提: クリーンルームは一度も破っていない。違反の調査ではなく、手続きの記録を
  完全にする。

## 2. 棚卸し

- git blame (`-w`、author-time、JST) で、期間内に書かれて今も残る行は src 162,914 行のうち 59,470 行 (221 ファイル)。
  timeseries・smoothing・plot・multivariate・meta・io・causal は 0 行 (期間の後に作った)。
- 経路は冒頭の出典の書き方と履歴で分けた:
  - ① 二者分離: ソースを読んだエージェントが散文の仕様 (`oracle/*-behaviour.md`) を書き、読まない別のエージェントが実装
    (HANDOFF のセッション 19 の記録「1.3.0 までの仕様の文書はソースを読んだエージェントが書いたもの」、CONTRIBUTING)。
  - ② 許諾の緩いコードの移植 (xsf/Cephes・Boost・SciPy の QUADPACK・L-BFGS-B・LAPACK・netlib)。
  - ③ 論文・定義から (冒頭に文献)。
  - ④ 出典の記載なし。
  - ⑤ 二者分離のない直接の記述: クラウドのセッション `session_01SEuAxZnCvKsqSE7TDvmstX` (コミットの trailer
    Claude-Session、59 コミット、10-24 02:31〜10-25 15:01 JST)。10-24 09:36 に「読んでよい」方針を書き (e972bbee)、その前後に
    特殊関数・検定・Phase 1〜7 (記述統計・行列・lm・aov・数値計算・分布) を直接書いた。同じ日の 17:24 に手元のセッションが
    「R のソースに表現が沿う」コードを仕様から書き直した (73c42286: propTest・poissonTest・mantelhaen・fisher・wilcox の区間・
    binomTest・zTest・approx/spline・uniroot・seq・pretty・hist・quantile) が、残した部分を点検した記録はない。今も 78 ファイル・
    9,130 行が残る。
- 修正の記録 (docs/review-logs 558 本) は、修正役が「R のソースは読まず、issue の説明と R の出力で確かめた」と書いている
  (issue57・issue101 など)。R のソースに触れていたのは issue を書いた外部のレビュアー側。
- glm (別のクラウドのセッション session_01NaWQv1、834e6d17) は oracle/glm-behaviour.md からの実装で、コミットの本文にも
  "Clean-room implementation from oracle/glm-behaviour.md" とある → ①。
- 期間の後の `experiments/issue579-round2.md` の "Source read" は ChatGPT が R への報告の裏取りで読んだもの。中身は R の再現の
  呼び出しだけで、ソースの写しはない。

## 3. ユーザーの決定 (2026-12-08)

- ⑤ は今のクリーンルームで書き直す (推奨どおり)。最初の提示は Phase 1〜7 (24 ファイル・約 2,950 行) だったが、作業の前の確認で
  同じセッションが前後にも直接書いていたと分かり、範囲をセッション全体に広げた (推奨どおり)。移植のファイル (quadpack・incbet・
  besselJY/IK・psigamma・igam・erf・beta) は移植元と突き合わせ、移植元にない独自の部分だけ書き直す。
- ①〜④ は機械の確認と記録で閉じる (推奨どおり)。④ は出所を確定して冒頭のコメントに書く。

## 4. 予備作業の repo (rStats.js-dev) との突き合わせ (ユーザーの指摘、2026-12-08)

- numero-uno-jpn/rStats.js-dev (手元 ~/repos/EMUYN/rStats.js-dev): 2026-10-20〜21、43 コミット、v0.1〜v0.5。計画書 §2
  「R のソースコード (`src/nmath/` など GPL の部分) をコピー・移植しない。R は『入力に対して何を返すか』を確かめるオラクルとして
  だけ使う」、`lm` のピボット規則も「R の出力を観察して再現する。R のソースは読まない」。コメントにも「R の実装は読んでいない」
  (cor.ts)、「TOMS 708 と R のコードは使わない」(性能.md)。
- rStats.js の最初のコミット (0.5.0、d210cafa) の src と予備作業の a160a69 の src を、esbuild でコメントを除いて比べた: 76 ファイル
  中 72 が同一、残る 4 つ (tukey・fisherTest・poissonMixture・mt) も JSDoc の日本語を英訳しただけ。
- 結論: 期間の前の行 (約 1.4 万行) は「読まない」決まりの下で書かれた予備作業から来ている → 対象外。計画は変えない。
  ④ の注記は、10-21 に作られた 32 ファイルを「予備作業で、R のソースを読まない決まりの下で書いた」と書き分けた。

## 5. ①〜④ の確認 (2026-12-08)

- ① 期間内の仕様書 31 本: コードの囲みは API の型 (ts) と R の出力 (plain) だけで、ループ・代入などコードらしい囲みは 0
  (`scripts/precleanroom-audit.mjs` の codeLikeFences)。仕様より実装が先のファイル (fisherTest・survival・formula・effectSize・
  rankTests・coxph・wilcoxTest) は、既存のファイルに仕様で機能を足したもの。
- ② 移植: 冒頭に移植元を書いた 13 ファイルはすべて THIRD_PARTY_NOTICES.md に項目がある。schur は dlanv2.f (LAPACK) の移植と
  EISPACK/JAMA (パブリックドメイン)。
- ③ 論文・定義から: 冒頭の文献を台帳に写した (⑤ の行を含まない 28 ファイル)。
- ④ 記載なし (⑤ の行を含まない 49 ファイル): 期間内の行のコミットを見ると、外部レビュー・Issue の修正 (極端な値・溢れ・非正規化数・
  オプションの検査)、API の文書 (TSDoc・@category)、仕様の経路の分割 (mixedMinimiser は lmer の最小化の移動) だけ。冒頭に出所の
  注記を足した (コードは変えていない)。
