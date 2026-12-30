# ファジングの網の目の見直し (2026-12-30)

問い: 何百万件流しても見つからない誤りは何か。道具は同じフォルダ (パスは作業時のもの)。

## 1. 過去の誤りで試す

- docs/fixes.md の「high」235 件のうち、ファジングが呼ぶ関数の名前が印つきで書かれているのは 77 件。残り 158 件のうち 64 件は関数名に印がなく、手で分ける必要がある (lmer・rq・rmaMv などが混じる)。残り 94 件は、呼ばない関数か、関数に属さない誤り。
- 直る前後の公開版 (1.44.0/1、1.44.2/3、1.49.1/2、1.49.2/3、1.49.3/1.50.0) に同じ乱数データを与えた (計 423824 件、`pairs.jsonl`)。差が出たのは wilcoxTest、fligner、ansari、quade、loess、rq、rma、rmaMv、survreg、lmerAnova、lmer、arima、clm、smoothRoc、smoothSpline、ets、lda、rlm、nls など。差が出なかったのは emmeans、glmer、clmm、geeglm、coxph の設定に関わる誤り、1.44.3 の全部 (欠損や型の誤りで、数値の比較には出ない)。
- **版の間の差が、記録のどの誤りに当たるかは 1 件ずつ確かめていない**。「何割を捕まえられるか」の数字はまだ出せない。

## 2. 使っていない設定

- 呼んでいる 106 の関数の設定 612 個のうち、使っているのは 192 個 (31 %)。関数ごとに 1 秒ずつの測定なので、まれな設定は数え落としうる。
- 一度も通らない処理も測った (cov.mjs)。束ねた版では元のファイル名が分からず、行の単位の一覧はまだない。

## 3. 足したもの

rstats-fuzz の `given` (20 種類の呼び出し): offset()、頑健な分散とクラスター、層、type I/II、nAGQ、CV、decay、nominal、scale、Wald、xreg、at、type = "response"、Error() など。
R 4.6.2 と約 1,600 件 (書き間違いを直した後は 480 件) を比べ、rStats.js の誤りと分かったものは 0。原因を調べた違いは、R の側の単位や原点による丸め、早い停止 (lmer の type I の自由度、aov の Error、polr、glmer、rlm、coxph ではなく multinom の標準誤差)、解の定まらないデータ (clm)、意図した違い (emmeans の Dunnett は厳密、R は近似)。arima の標準誤差は独立の計算と一致。
未判定: ldaCV で R だけ NaN、geeglm と aov で R だけエラー、glmerAGQ の標準誤差 (x の単位が極端)。

## 4. 気づいたこと

- `emmeans` の `at: { x1: 0.5 }` (配列でない数) は "at2[v.name].map is not a function" になる。R は受け付ける。直していない。
