# 1.35.0 mcrfix: mcreg の PBequi・TS の解析的な信頼区間 (報告)

作業ツリー wt/mcrfix、ブランチ dev/mcrfix-1.35 (土台 837955a1)。R 4.6.2 (mcr 1.3.3.1)、`rstats-oracle-amd64:4.6.2`。
クリーンルーム: mcr・robslopes を含む R・GPL のソースは読んでいません (関数本体の表示・`:::` も無し、答えの URL も
開いていません)。見たのは外部の読み手の答え (`experiments/papers135-chatgpt-answer.md` 項目 1)、mcr のヘルプ、`mcreg`
の出力 (`@para`、`@xmean`、再標本の欄) と **論文そのもの**: Dufey (2020) は CC BY 4.0 のオープンアクセスで、Web 検索
1 回でドイツ国立図書館の写しが見つかり、3・4 節 (式 9-13 と式 13 の後の正則化した差分) を読みました (diag2 の時点では
「公開されていない」と判断していた)。記録は時系列で `experiments/feat135-mcrfix-log.md` (1-11)。

## 段階ごとの結論 (答えと R の出力)

| 段階 | 答え | R の出力との照合 |
|---|---|---|
| τ の分散 max(1e-5, (4Σt_i² − 2n(n − 1))/(n(n − 1)(n − 2)(n − 3))) | 答えのとおり | **合った** (m̂ での Cliff-Charlin。下限 1e-5 は r6 で見える)。論文の簡略式 (10) と正規分位点では合わない |
| 傾きの区間と SE (qt(1 − α/2, n − 2)) | 「その幅から SE」 | **合った (細部を補った)**: SE = (s_(kU) − s_(kL))/(2q)、q = **qt(0.975, n − 2) に固定**、kL/U = round((M ∓ C)/2)、C = q σ_τ N、[1, M] に切り詰め。**SE は alpha によらない** (alpha は最後の区間にだけ) |
| 中央値の SE (z₀ = 1.4) | 順位 k_L・k_U は不明 | **合った**: 順位 round((n + 1)/2 ∓ z₀√n/2)、(r_(jU) − r_(jL))/(2z₀) |
| x0 | 「−∂b/∂m、有限差分」 | **合った**: −[b(m̂ + z₀σ_m) − b(m̂ − z₀σ_m)]/(2z₀σ_m)、b(m) = median(y − mx) (論文の式の z を z₀ = 1.4 に) |
| ρ (正負の残差群の順位相関) | 作り方の細部は不明 | **合った (細部を補った)**: cov = 2[C(n₊,2)τ₊ − C(n₋,2)τ₋]/N、τ± は残差が正 (負) の点どうしの (U, V) の **Kendall の τ_b** (同順位の補正つき)、中央値の残差と同順位の点はどちらにも入れない、ρ = cov/(√n σ_τ) で σ_τ は m̂ の対を a = 0 とした分散。PBequi で傾きが負なら符号を反転 (mcr は −x で計算) |
| x_w、SE(b) = √(ŝ_b²(1 − ρ²) + ŝ_m² x_w²) | x_w の作りは不明 | **合った**: x_w = x0 − (σ_b/σ_m)ρ で **これが @xmean** (x をずらす実験で SE(b)² = A + σ_m²(x_w + c)² を確認)。ρ は [−1, 1] に切らない。√ の中は max(0, ·) |
| 最後の区間 θ̂ ± qt(1 − α/2, n − 2) SE | 答えのとおり | **合った** |

R と合わなかった所 (どれも同順位か退化したデータ):

- **x に同順位のある TS**: x が同じ対を a = +1 とすると多くは合うが、全部を合わせる規則は見つからなかった (設計した入力の
  実験 2 回、mcrfix2・3)。
- **小数で同順位の多いデータ** (creat、r50、eighths の n100・n200、dup、minus1、tau0、ties): mcr の丸めが同順位の一部しか
  見ない (中央値に並ぶ 2 点の一方だけを負に分類する等)。
- **再標本** (重複点を含む): PBequi の傾きの SE は 99 中 97 が合う (重複点の対を垂直の傾きとして位置に数えると)、切片は
  46。TS はほとんど合わない。
- **新しく見つけた R の誤りの候補**: mcr の準線形 (methodlarge = TRUE、既定) の Theil-Sen は、傾きが数千の大きさの
  データで中央値を外す (y × 1000 で 1147.116、正しい中央値は 1158.043 = methodlarge = FALSE)。r50 の x/64・y × 64 でも。
- methodlarge = FALSE の SE は別物 (順序統計量でなく補間、最大 10% 違う): 追わなかった。

## 実装した範囲

- `mcreg` の `methodReg: "PBequi"`・`"TS"` で `methodCi: "analytical"` (傾きと切片の両方、SE と区間)。**既定の
  `methodCi` を "analytical" に** (重みつき Deming 以外はすべて解析的が既定になる)。
- `xmean` = x_w (mcr の「重心」@xmean。`methodCi` によらず返す。定義されない所は NaN)。
- ブートストラップ: `bootstrap.sigmaIntercept`/`sigmaSlope` = 各再標本の解析的な SE (mcr の @sigmaB0/1)、
  `globalSigma` = 全体の解析的な SE (@glob.sigma)。入れ子の bootstrap-t は mcr と同じく全体の SE を使う (合う)。
  入れ子でない bootstrap-t は引き続き RangeError (mcr は計算するが、重複点を含む再標本の SE が再現できないため)。
- 定義されない所 (傾きの区間の両端が同じ傾き、端が垂直の対、残差の群が全部同順位で τ_b が定義されない、n < 4 で Var τ
  が NaN): その係数の SE は NaN、区間は −Infinity から Infinity、警告 "the analytical interval of the intercept/slope is
  not defined for these data (too few distinct points or slopes): its limits are -Inf and Inf"。mcr は SE 0 と幅 0 の
  区間、または 1e12 の SE、または NaN。
- 同順位: m̂ が傾きの 1 つ (奇数個) のときは相対 1e-12 まで等しい傾きを同順位、平均角の tan (偶数個) のときは厳密に
  等しいものだけ。PBequi の重複点の対は傾きの位置で垂直 (Inf) として数える (推定値からは除く)。TS の x の同順位の対は
  a = +1。
- 尺度: x と y を 1 つの 2 のべきで正規化 (従来どおり)。切片の SE は σ_b² と σ_m² x_w² を共通の尺度で割ってから足す
  (y × 1e±200 で切片の SE がアンダー/オーバーフローしたのを直した)。
- 速さ: n = 5793 (上限) で約 2.3 秒 (1677 万個の傾きの並べ替えが大半。SE は O(n²) を 2 回)。

## 試験

- 新しい oracle `oracle/mcregequi.R` → `test/fixtures/mcregEqui.json` (100 件、x86_64 の R)。`known` で意図した違いを
  印付け (tsXtie 23、rounding 13、vertEnd 2、tsLarge 2: 推定値だけ比べる。tsLarge は methodlarge = FALSE の推定値と)。
  残り 59 件は 1e-15 で一致 (うち 18 件は mcr の SE 0・NaN を rStats.js の「定義されない」形 (NaN、±Inf) として照合)。
  入れ子でない bootstrap-t の 2 件は RangeError を確認。
- 既存の `mcreg2` の PBequi/TS の解析的な区間、ブートストラップと入れ子の @xmean・@glob.sigma も照合対象に (1e-15)。
  再標本の SE (sigmaB0/1) は比べず、PBequi で傾き 97/99・切片 46/99 が合うことを別の試験で固定。
- `test/mcreg135Edge.test.ts` に 2 つ: confLevel で SE が変わらない、y × c (1e±200 まで) で SE が c 倍・x_w 不変、x の
  平行移動で x_w + c と SE(b)² の二次式、PBequi で y の符号反転、少なすぎる点の警告、n = 3、入れ子でない tBoot の拒否。
  既存の単位の試験 (2^±1000) と順序の試験は既定が解析的になったので PBequi/TS の区間も通る。
- `test/comparisons.json` に mcregEqui を追加。

### 端の点検 (点検済み)

尺度 (2^±1000、y だけ 1e±200)、x の平行移動 (+1000 も R と照合)、x と y の入れ替え (R と照合)、負の相関 (R と照合、
neg30 など)、alpha (0.1、0.01、0.5、R と照合)、同順位 (x の同順位、垂直の対、重複点、3 点が 1 直線、中央値に 2 点)、
n 小 (3〜6)、大きな n (200 を R と、5793 は速さ)、slopeMeasure "tangent" (R と照合)。

### 未点検

- 欠測 (naRm) は推定値と同じ経路なので個別には見ていない。
- 1e±300 付近の y だけの縮尺 (1e±200 まで)。
- ブートストラップの再標本の SE の TS (合わないことだけ確認)。

## Choices (挙動の文書 `oracle/methodcomparison-behaviour.md` の「1.35.0 (mcrfix)」節、推奨どおりに決めた・ユーザーの確認待ち)

1. 傾きと切片の両方を出し、PBequi・TS の既定の `methodCi` を "analytical" に (代案: 傾きだけ、既定はジャックナイフの
   まま)。両方とも同順位の曖昧でない所で mcr と厳密に一致し、重みつき Deming 以外は既定が解析的にそろうので分かりやすい。
2. SE は confLevel によらない (mcr の内部の 0.05 固定と z₀ = 1.4 をそのまま)。
3. 定義されない所は SE NaN・区間 ±Inf・警告 (PaBa と同じ扱い。mcr は SE 0 や NaN)。
4. 同順位は厳密な意味で (上の規則)。小数データでの mcr の丸め依存は模倣しない。
5. x に同順位のある TS: その対を一致対 (a = +1) と数える (mcr の多数の場合の挙動)。代案は Kendall の 0 (論文の符号) で、
   mcr と合う場合が少なく、小さなデータで Var τ が下限に張り付く。
6. 欄: xmean と再標本・全体の解析的な SE を返す (以前の Choice mcr 7 を更新)。
7. bootstrap-t は入れ子のときだけ (入れ子でないものは拒む)。
8. mcr の準線形 TS の誤り: rStats.js は中央値のまま (差異 DB と作者への報告の候補)。

既存の Choice mcr 2 (解析的な区間は出さない) は「mcrfix の節で置き換え」と書き換え、Choice mcr 7 を更新しました。

## 差異 DB の案 (英日)

**NEW-mcrfix-1** (design-choice) — mcreg の PBequi・TS の解析的な区間 (diag2 の NEW-diag2-1 を置き換え)
- en: `- **mcreg with "PBequi" and "TS", analytical interval** (mcr's Dufey 2020 standard errors): the same values as
  mcr where the ties are unambiguous. Where mcr's slope SE is 0 (both ends of the interval at one slope, as with 4 or 5
  points or an exact line), an end is a vertical pair (mcr: tan(π/2) = 1.6e16 as a slope) or the intercept's SE is
  NaN, rStats.js gives SE NaN and the limits -Inf and Inf with a warning. Theil-Sen with ties in x counts those pairs
  as concordant (mcr does so in most but not all cases), and with many tied slopes in decimals rStats.js treats ties
  exactly where mcr's rounding sees some of them only. The resamples' SEs with repeated points agree only in part, so
  the bootstrap-t interval without nested resamples is refused.`
- ja: `- **"PBequi" と "TS" の mcreg の解析的な区間** (mcr の Dufey 2020 による標準誤差): 同順位が曖昧でない所では
  mcr と同じ値です。mcr の傾きの SE が 0 になる所 (区間の両端が同じ傾き。4 点や 5 点、ちょうど 1 直線のデータ)、端が
  垂直の対の所 (mcr は tan(π/2) = 1.6e16 を傾きとする)、切片の SE が NaN の所では、rStats.js は SE を NaN、限界を
  -Inf と Inf にして警告を出します。x に同順位のある Theil-Sen ではその対を一致対と数え (mcr も多くの場合そうするが、
  すべてではない)、小数で同じ傾きが多いデータでは同順位を厳密に扱います (mcr の丸めはその一部しか見ない)。重複点を
  含む再標本の SE は一部しか合わないため、入れ子でない bootstrap-t 区間は拒みます。`
- 根拠: `test/fixtures/mcregEqui.json` (known の印)、`experiments/feat135-mcrfix-log.md` 5-10。

**NEW-mcrfix-2** (r-bug) — mcr の準線形 Theil-Sen が中央値を外す
- en: `- **mcreg with "TS" and slopes in the thousands:** mcr's default quasilinear algorithm (methodlarge = TRUE) can
  miss the median of the pairwise slopes: with y × 1000 on 20 points it returns tan of the mean angle of the 94th and
  95th of 190 slopes (1147.116) instead of the 95th and 96th (1158.043, which methodlarge = FALSE also gives).
  rStats.js gives the median.`
- ja: `- **傾きが数千の大きさの "TS" の mcreg:** mcr の既定の準線形のアルゴリズム (methodlarge = TRUE) は、2 点間の傾きの
  中央値を外すことがあります。20 点で y を 1000 倍すると、190 個の傾きの 95 番目と 96 番目 (1158.043。methodlarge =
  FALSE もこれ) ではなく 94 番目と 95 番目の平均角の tan (1147.116) を返します。rStats.js は中央値を返します。`
- 根拠: `experiments/feat135-mcrfix1.json` の r20big、`test/fixtures/mcregEqui.json` の tsLarge の 2 件。報告の候補
  (mcr の作者、ユーザーが送る)。

**D0504 の書き換えの案**: 「`PBequi` と `TS` の点推定値は mcr と同じですが、mcr の解析的な区間 (...) は提供しないため、
既定の区間はジャックナイフで、ブートストラップ t 区間は拒み、mcr の「重心」(@xmean) と再標本の解析的な標準誤差は返し
ません。」を「`PBequi` と `TS` は mcr の解析的な区間 (Dufey 2020) も持ち、既定の区間です。`xmean` は mcr の「重心」
(@xmean、分散が最小になる x)、再標本の `sigmaIntercept`・`sigmaSlope` は解析的な標準誤差です。ブートストラップ t 区間は
入れ子の再標本のときだけです。」に (英文も同様: "`PBequi` and `TS` also have mcr's analytical interval (Dufey 2020), the
default; `xmean` is mcr's "center of gravity" (@xmean, the x of least variance) and the resamples' `sigmaIntercept`,
`sigmaSlope` their analytical standard errors; the bootstrap-t interval needs nested resamples.")。

## CHANGELOG の案 (英語)

- `mcreg`: the analytical intervals of equivariant Passing-Bablok and Theil-Sen (`methodReg` "PBequi", "TS"), Dufey's
  (2020) standard errors as mcr computes them (now the default `methodCi` for these two); `xmean` is mcr's point of least
  variance and the bootstrap's resample SEs are the analytical ones. Undefined intervals (too few distinct slopes) are
  -Inf to Inf with a warning; Theil-Sen with tied x and decimal data with many ties can differ from mcr (rounding).

## README・ROADMAP の案

- README.md の「Diagnostic accuracy and method comparison」の mcreg: 「`mcreg` (mcr: Deming, weighted Deming,
  Passing-Bablok (also binned and equivariant), Theil-Sen and least-squares regression)」の後ろに「, with mcr's
  analytical intervals for all but weighted Deming」を足す。README.ja.md も同じ (「重み付き Deming 以外は mcr の解析的な
  区間も」)。
- ROADMAP (英日) の「決めて含めていないもの」から「mcr の PBequi・TS の解析的区間 (Dufey 2020 の分散)」を削る。

## 残ったもの

- x に同順位のある TS の mcr の規則 (傾きの分散・ρ の両方で、データによって a = +1 と 0 に分かれる)。
- 小数データでの mcr の同順位の判定 (どの浮動小数の式で V を比べているか)。
- 重複点を含む再標本の SE (PBequi の切片 46/99、TS はほとんど)。これが決まれば入れ子でない bootstrap-t を出せる。
- methodlarge = FALSE の解析的な区間 (補間の規則)。rStats.js には methodlarge のオプションは無い。
- 外部の読み手への追加の質問の候補 (ユーザーが送る): 「mcr 1.3.3.1 の PBequi/TS の解析的 SE で、x が同じ対・
  重複点・m̂ ちょうどの対を、τ の分散・傾きの位置・残差群の Kendall の τ でそれぞれどう数えるか」を言葉で。

## コミット

- 460f9ed1 1.35.0 mcrfix: mcreg's analytical intervals of PBequi and TS (Dufey 2020 as mcr computes it, from the
  paper, an outside reader's account and mcr's output), the default methodCi for them; fixture mcregEqui; resamples'
  analytical SEs and xmean
- fff811ed mcrfix: note on the outside reader's answer 5, item 1 checked against R
- 55651d32 mcrfix: report
- (デモの修正と報告の更新のコミット)

## 確認

`npx tsc --noEmit -p tsconfig.json` 0、`npx --yes typedoc@0.28.20 --emit none` 警告 0、`node scripts/api-ja-extract.mjs`
未訳 0・stale 0 (6 件を訳し直し)、`node scripts/option-keys.mjs --dry-run` 変更 0 (新しいオプション無し)、
`node scripts/r-index.mjs` で docs/r-functions.md は変わらず、関係する試験 737 件と全体の `npx vitest run` は通過
(最初は 833 ファイル中 1 件失敗: デモの例 method-comparison-agreement の JS が TS の既定の区間
(ジャックナイフ → 解析的) の変更を受けたため。R 側と同じ `methodCi: "jackknife"` を JS に明示して直し
(`demo/examples.json` の 1 か所。examples.R・r-results.json は変わらず)、`test/demo.test.ts` 477 件通過。他の 832 ファイル、
8891 件は通過)。
