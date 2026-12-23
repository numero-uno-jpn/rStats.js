# 乱数照合 65,000 件 (種 601〜5600、13 関数、2026-12-24): 残った差の仕分け

相手は統合途中の 1.49.2 (Q21・Q19・Q20 の前の先頭、lmer だけ Q20 の後)。R の答えは rstats-fuzz の out/r5k (Actions 51445158360)。
lmer 以外の残り (79 件 + loess 38 件) を独立の計算 (分数、50〜70 桁) で判定した。**普通のデータで黙って違う値を返す誤りで、rStats.js だけにあるものは 0**。大半は R の丸め (coxph の曲線 26 件、Wald 8 件、corTest、glm の 2.2e-16 の床など)。

## rStats.js の側で直すこと・決めること
- **E (中、1.49.1 にもあり、R も同じ)**: `glm` の Gamma + inverse は、解があるのに "no valid set of coefficients" で止まる (558 件中 24 件)。例: x1 = 8.2,8.9,8,6.6,10,7.2、y = 0.49,0.0045,1.7,0.2,0.034,0.66。`start: [1/mean(y), 0]` なら deviance 13.3527。直し: `anova` が使う D1013 の再出発を当てはめにも使う。
- **A (決めること)**: `wilcoxTest` の 2 標本の正確な区間 (同順位あり) は、自分の検定の逆でない (31 件中 30 件で違い、26 件で狭い)。R 4.6.2 の端は 31 件とも検定の逆と一致。x = 1,2,2,4、y = 2,3,5,5 の [-4, 1] に対し mu = 2 の p は 0.057。D0079 の文も直す。差 0 の対称性 (../h2/) と一緒に「区間 = 自分の正確な検定の逆」にそろえるのが案。
- C (軽): loess の同じ x が多いとき、R は最大の x に頂点を置くらしい (仮説)。差は約 1 se 以下。D0906 の「4 点から R と同じ」は同じ値があると正しくない。
- D (軽、1.49.2 で新規): loess の `MAX_GROWTH = 100` が次数を下げる (#3149)。differences に無い。direct では警告も無い。
- B (軽): coxph #1986、単調な尤度の警告が x1 - 1900 で出ない。

## 道具 (rstats-fuzz) の直し
1. src/data.mjs `groups()`: 不均衡のとき小さい 2 群の合計が n を超える。
2. src/meta.mjs:225: `first[s].fields` は R の 1 回目がエラーのとき落ちる (`first[s]?.fields`)。loess の照合が止まった理由。
3. config/known.mjs `wilcox-conditional-interval`: n >= 50 は群ごと、同順位は mu を引いてから見る。
4. 近似の Wilcoxon の端に根の許容 (2e-4)。 5. r/extract.R survdiff の df は max(0, sum(exp > 0) - 1)。
6. 分離した当てはめ (こちらだけ警告) を「両方収束せず」に。 7. 両方 1e-12 未満の予測は無視。
既知として登録: coxph の曲線 (S = exp(-累積ハザード))、glm anova の R のエラー (D1013)、2.2e-16 の床、corTest の正確な t、coxph の df 0、survdiff の事象 0、loess の同じ x。

## R への報告の候補
1. survival 3.8.12 `survfit(coxph(y ~ x * g), newdata)`: exp(-cumhaz) が 0.970 なのに surv が 0、警告なし。60 / 200 のデータで 0.01 より大きく違う (surv.R)。**いちばん有力**
2. loess で異なる x が 3 個だけのとき、値の範囲の外の当てはめ。 3. Gamma/inverse の glm・anova.glm の停止。
