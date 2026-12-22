# b6 メタ分析 (ブランチ dev/w148-b6、土台 93d600aa6)

## 結果 (項目ごと)
1. **confintRma の type "HT": 完了。** R の値から規則を設計した入力 (01) で決定: 推定値は当てはめのまま、log H の標準誤差は Q だけから (Q > k: Higgins-Thompson の式、それ以外は k のみの式)、H^2 の区間は 推定値 x exp(-/+ 2 z se)、下端は 1 以上、tau^2 = (H^2 - 1) x vtilde。R と 1e-9 で一致 (DL・HE・REML・level 90・k=4・小さい Q)。moderators と EE はエラー (R の文言)。
2. **rma.mh・rma.peto の leave1out・cumul: 完了。** `leave1outRmaMh`・`cumulRmaMh` (同じ補正・drop00・level で再当てはめ)。R と 1e-9 で一致 (9 つの当てはめ: OR・RR・RD・IRR・IRD・Peto、零セル、if0all、slab、2 研究)。R の `order` は並べ替えの鍵 (order(order)) だと分かった (06 の cumul(order=...))。NA の入った当てはめは rmaMh 自体が欠損をエラーにするため扱えない (既存の差)。
3. **rma.mv の cvvc: 完了 (TRUE / "varcor")。** 解析的な勾配の中心差分から Hessian、逆行列を成分の尺度に。konstantopoulos (REML・ML・一部固定)、berkey の UN・CS・HCS で R と 3e-3 以内 (推定値の違い 1e-5 による)。"varcov" は着手せず (差異 D1586)。Hessian が逆にできない (境界) ときは NaN と R の警告文。
4. **rma.mv の dist = "gcd": 一部。** R の距離は WGS84 の測地線から最大 3e-5 (相対) ずれる (子午線 10 度: R 1105.8432 km、測地線 1105.8548 km。Vincenty・Lambert・球面の 3 つの候補のどれとも合わず、3 実験 (03・04 と候補の比較) で規則が見つからなかったので未解明)。正しい測地線 (Vincenty) で実装し、R の誤りは真似ない (D1586)。赤道上の 2 点は R と最後の桁まで一致。fit は R と約 1e-4 (SPEXP の tau2・rho、SPGAU)。ほぼ対蹠点 (赤道外) は反復が収束せずエラー。
5. 前の版の metafor の照合の残り: area:meta-analysis の suspected は D1518 (rma の intercept: false)・D1064 (rma.mv の GEN の AIC)・D1066 (R・dist・sparse)・D1496 (meta の MH で欠損)。UNRESOLVED は 0 件。着手せず (下の判断待ち)。

## 判断待ち
- `order` の意味は R と同じ (並べ替えの鍵)。位置の並べ替え (置換) にしたほうが分かりやすいが、R と同じ値で使えることを優先 (推奨: このまま)。
- 関数名 `leave1outRmaMh`・`cumulRmaMh` (rma.uni の leave1out・cumul はまだ無いため、mh の名を付けた。ほかの案: `leave1out` の 1 つの関数で rma.mh・peto・uni を受ける)。
- gcd は R と最大 3e-5 違う距離を使う (推奨: 正しい測地線)。R に合わせるなら距離の式の特定が先。

- suspected の 4 件 (D1518・D1064・D1066・D1496) は R への報告・外部の確認待ちの性格なので項目にしなかった (推奨: 次の版でユーザーが決める)。

## 残り (見込み)
- cvvc = "varcov" (UN の共分散への変換、ヤコビ行列、0.5 日)。
- rma.uni の leave1out・cumul (rma.mh だけ入れた。0.5〜1 日)。
- gcd の R の式の特定 (3 実験で未解明、sp の spDists の式)。
- 日本語: docs/ja/r-functions.json の leave1outRmaMh・cumulRmaMh、差異 D1586・D1587・D0884 の ja、デモの 2 例の title.ja は [ja-todo] の英語。手引き・rStats-CS の契約 (leave1outRmaMh・cumulRmaMh の新規、warning の文) は書いていない (rma-mv と confint-rma の契約は選択肢・結果の欄を足した)。format の辞書は足していない (新しい結果の表は作っていない)。
