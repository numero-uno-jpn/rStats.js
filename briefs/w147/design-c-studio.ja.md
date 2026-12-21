# 1.47.0 C: rStats Studio 1.46.0 確認結果5件 設計書

## 1. 目的と決定の要約

Studio 側の独自整形で回避せず、rStats.js の結果型と format を改善する。C1/C2/C3/C5 は表示と結果メタデータの改善、C4 は公開 forecast API の入力整合性の修正。計算値を再推定せず、参照 print と一致する表示にする。

## 2. 今の状態

### C1 glmSummary

src/models/glm.ts の GlmResult は nullDeviance, dfNull, deviance, dfResidual, aic, iter, family をすでに持つ。GlmSummary は coefNames, dispersion, estimate, stdError, statistic, pValue, statisticName, covUnscaled, covScaled, dfResidual, warnings を持つが、逸脱度・null df・AIC・反復回数・family を持たない。glmSummary は given を scaledView に通して係数等を計算するが、欠落欄は given からコピーできる。再計算は不要。

experiments/levels146/10-format-b2/print-reference.txt の section 1 は binomial glm の参照で、Null deviance 13.460 on 9 df、Residual deviance 13.415 on 7 df、AIC 19.415、Fisher scoring iterations 4。係数表は1回だけ表示される。

### C2 timepoints

src/models/competingRisks.ts の timepoints は curveNames: string[], times: number[], est: number[][], var: number[][] を返す。times は NaN を除いた sorted unique。曲線ごとに要求時点以前の最後の corner を採り、t<0 / 観測開始前 / 最終追跡時点より後は est と var の両方を NaN にする。計算値の shape と NaN は数値 API の意味を持つため変更しない。

experiments/w147/c-studio/print-reference.txt の C2 fixture は曲線 A 1/B 1/A 2/B 2、時点2/5/10/20。20 の全セルは R の表示で NA。est と var はそれぞれ4×4表。

### C3 metacum k=1

src/meta/metaextra.ts の MetaInfluenceResult は TE/seTE/lower/upper/pval/tau2/I2 を配列で持つが、各 step の有効研究数 k を持たない。sequenceOf は rows.length が1以下なら tau2 を NaN にし、I2 は f.I2 をそのまま格納する。format の metaInfluence family は tau2/tau/I2 を無条件に数値化し、k=1 の行で NaN/NaN% を表示する。行名の k は現状 i+1 で、欠損重みのある研究では実際に使った研究数とずれる可能性がある。

experiments/levels146/10-format-b2/print-reference.txt section 4 の metacum は k=1 の tau²/tau/I² を "." で表示する。Studio feedback の「meta は未確認」はこの参照出力で確認済み。

### C4 stats arima fit

src/timeseries/arima.ts の ArimaResult は coef/coefNames/sigma2/arma/residuals/model (phi/theta/delta/a/P)/x/xreg/includeMean/warnings を持ち、predictArima が必要とする状態は存在する。forecastFromArima は ForecastArimaResult のみ受け、fit.drift/series/lambda/biasadj を参照する。stats ArimaResult にはこれらのforecast固有欄がないため、lambda が undefined となり lambda !== null 分岐に入り invBoxCox に undefined を渡して NaN を生む。

一方 src/timeseries/forecastDispatch.ts の forecast() は stats ArimaResult を ForecastArimaResult 相当へその場で adapter し、lambda:null, biasadj:false, series:x, drift:false 等を足して forecastFromArima を呼んでいる。したがって必要状態は不足しておらず、forecastFromArima の公開入力型と adapter の共有が問題。現在の adapter は予測に使わない aicc/bic を NaN で足すため、これらを要求しない内部入力型に整理する。

experiments/w147/c-studio/print-reference.txt の C4 は order (1,0,0) の3予測値・95%区間を17桁で与え、order (2,1,1) の点予測も17桁で与える。

### C5 指数変換の明示指定

src/format/index.ts の FormatOptions は backtransf?: boolean、既定 true。src/format/families.ts の backtransforms は sm が OR/RR/HR/IRR/ROM のときだけ指数変換し、measureLabel は backtransf:false なら lnOR 等を表示する。sm 欠落/未知では変換しない。format の options key は生成物なので、型・key generator・生成結果を一緒に更新する必要がある。

## 3. 形 (API・型・欄)

### C1 GlmSummary

GlmSummary に次を追加する。

- family: GlmFamilyName
- nullDeviance: number
- dfNull: number
- deviance: number
- aic: number (quasi family は既存 fit と同じ NaN)
- iter: number

既存の dfResidual は維持する。glmSummary は given.family/nullDeviance/dfNull/deviance/aic/iter をコピーし、係数・分散関連は現在どおり計算する。scaledView の内部値から逸脱度を再計算しない。summary option dispersion を指定しても上記 fit 欄は変えない。

format の glmSummary family は coefficient table の後に、dispersion parameter、null deviance (df)、residual deviance (df)、AIC、Fisher scoring iterations を順に表示する。係数表は1回だけ。AIC が NaN の quasi family は文字列 "NA" として表示し、NaN の一般表示規則は変更しない。family 名と dispersion を使い、binomial/poisson の固定 dispersion と推定 dispersion の文言を区別する。各 locale の辞書に対応する。

### C2 timepoints

新しい format family を追加する。shape 判定は curveNames と times の配列、est/var の行列寸法が一致することを必須にする。曲線名を行名、times を列名とした2表を返し、est と var を別々の block にする。NaN はこの family の表示セルに限って "NA" とし、Infinity や他の不正値は通常の数値 formatter に委ねる。result の est/var 配列は変更せず、他の結果の NaN 表示にも波及させない。warningBlocks を付け、warnings の表示を維持する。

### C3 MetaInfluenceResult

MetaInfluenceResult に k: number[] を追加し、sequenceOf の各 step で refit/metaCore が返した実際の有効研究数 f.k を格納する。rows.length をそのまま使わない。MH/Peto の refit が欠損研究を内部で除く経路も含め、f.k が step の実数を表すことを試験する。metainf と metacum の双方に追加する。

format metaInfluence family は k[i] を用いて Adding label の "(k=...)" を作る。k がない旧object用に addingStudyNoK のlocale messageを追加し、study名だけを表示する。k<2 の行では tau2/tau/I2 のセルを "." にし、TE/SE/CI/p-value は通常どおり表示する。k>=2 は既存の数値表示を維持する。内部の tau2/I2 は NaN のままにし、欠損値の意味を保持する。k がない古い/外部 result は誤った i+1 を表示せず、k 表記を省き、heterogeneity欄を "." にする安全側の扱いとする。

### C4 forecastFromArima

forecastFromArima の公開入力を ForecastArimaResult | ArimaResult に拡張する。実装内部では、予測に必要な欄だけを要求する ForecastInput 型を定義する (ArimaResult と series/lambda/biasadj/drift を組み合わせる)。stats fit の adapter は以下を付ける。

- series = fit.x.slice()
- lambda = null
- biasadj = false
- drift = false

sigma2 は ArimaResult.sigma2 (stats arima の MLE innovation variance) をそのまま使う。model/coef/arma/xreg/includeMean/residuals/warnings は元 fit を保持する。aicc/bic/sigma2Mle/fitted のような forecast 計算で使わない値を架空に補わない。forecastDispatch.ts の forecast() にある既存 adapter を共通化し、二重実装をなくす。入力 object を mutate しない。

xreg fit は options.xreg を通じて将来値を渡し、列数と horizon が一致しない場合は明示 RangeError。model state の必須配列・行列寸法が不正な場合は NaN を返さず TypeError/RangeError。fit.warnings は元の順序で保持し、adapter が消去・再分類しない。

### C5 FormatOptions

FormatOptions に exponentiate?: "auto" | "always" | "never" を追加する。既定 auto は現行 backtransf:true と同じく、sm が OR/RR/HR/IRR/ROM の場合のみ指数変換。always は sm が欠落/未認識でも TE と CI を指数変換する。label は既知ratioなら OR/RR/HR 等、既知non-ratioを強制変換した場合は exp(sm)、sm欠落/未認識なら中立な exp(TE) とする。never は常に元の尺度とし、既知の ratio measure は lnOR 等の表示を維持する。

既存 backtransf?: boolean は後方互換の alias とする。backtransf:true → auto、false → never。新 exponentiate と backtransf が同時に明示された場合は RangeError とし、暗黙優先を作らない。option keys の生成元と生成物、TSDoc、format/toBlocks/print のすべてを更新する。指数変換の対象は meta / metaInfluence / metaSubgroup / trimfill の TE・lower・upper のみ。SE・tau²・tau・I²・Q・p値・weights は変えない。

## 4. 対象

- C1: src/models/glm.ts の GlmSummary 型・glmSummary、src/format/families.ts の glmSummary layout、8 locale。
- C2: src/models/competingRisks.ts の型は維持。src/format/families.ts に timepoints family、format golden tests。
- C3: src/meta/metaextra.ts の MetaInfluenceResult/sequenceOf、src/format/families.ts の metaInfluence layout、meta influence/cumulative tests。
- C4: src/timeseries/forecastArima.ts の ForecastInput/adapter/public signature、src/timeseries/forecastDispatch.ts の重複 adapter の除去、timeseries tests。
- C5: src/format/index.ts、families.ts、8 locale、option-keys generator と生成物、format tests。
- 変更する型・APIの public exports と TSDoc も対象。Studio 側に独自整形は追加しない。

## 5. 作り方の区切り

1. C1: GlmResult と GlmSummary の型差分を固定し、fit から6欄をコピー。family 固定 dispersion と estimated dispersion の出力文を分ける。format の summary layout で係数表が一度だけ出るようにする。
2. C2: timepoints shape family を generic array/matrix family より前に登録。4×4 fixture の行・列順、est/var のセル、NA 表示を固定する。
3. C3: sequenceOf が返す f.k を result に格納。k=1 の heterogeneity cells を "." にする。行名の k 表示も i+1 から実 k に直す。
4. C4: stats/forecast ARIMA の正規化関数を一箇所にする。forecastFromArima と forecast dispatch が同じ adapter を通る。forecast計算で未使用の情報量基準を偽装しない。
5. C5: exponentiate の option validation と backtransf alias を追加。全 meta family の TE/CI だけを変換し、label も scale と一致させる。
6. 各段階で public export、option-key generated files、locale辞書、TSDoc、golden tests を更新。C5 は B の report API と option名/utility が重なるため、同じ会話で同時編集せず、共通 formatter の責任者と順番を決める。

## 6. 試験

### C1

- experiments/levels146/10-format-b2/print-reference.txt section 1 の binomial fixture で、Null deviance 13.460 (df 9)、Residual deviance 13.415 (df 7)、AIC 19.415、Fisher scoring iterations 4 を確認。
- GlmSummary の追加6欄が元 fit と同じ値であること。summary dispersion option を変えても fit の逸脱度/AIC/iter が変わらないこと。
- Gaussian/Poisson/binomial/quasi family。quasi の AIC は NA 表示。係数表が1回、dispersion/deviance/AIC/iterations が各1回。
- 重い代替は固定 GlmResult fixture と固定 GlmSummary fixture の golden test。ただし fit から summary へのコピーを保証しないため、代表 glm を通す integration test 必須。

### C2

- experiments/w147/c-studio/print-reference.txt の4×4 fixture: rows A 1/B 1/A 2/B 2、columns 2/5/10/20。est と var の各12数値 (計24セル) を許容誤差で照合し、時点20の列の全8セル (est 4 + var 4) を "NA" と表示する。
- requested times の重複・順序逆転・負値・開始前・最終時点より後・空配列を試験。times は sorted unique、NaN は result 内で維持、表示だけ NA。
- 重い代替は固定 TimepointsResult の golden test。計算からの shape/値の引継ぎを保証しないため、cuminc → timepoints の integration test 必須。

### C3

- 参照 print の metacum k=1 行で tau²/tau/I² が "."、k=2以降は既存値。TE/SE/CI/p は変更なし。
- 研究数1、2、複数、途中に weightなし/NA の研究、MH/Peto refit と inverse-variance 経路、pooled common/random。行名の k が f.k と一致すること。
- metainf でも残り1研究の行を検査。古い外部 object で k 欄がない場合は "." とする。

### C4

- C4 print-reference order (1,0,0) の h=3, level 95: mean [137.22370426036332, 135.43979227171357, 134.29353759220859]、lower [111.5298957184400, 104.8990289363866, 101.9628515198314]、upper [162.91751280228664, 165.98055560704054, 166.62422366458577] を固定し、数値許容差で比較。
- order (2,1,1) の mean [160.88133459332417, 163.77689521492243, 153.84284239848799]。80% lower [145.7294, 140.1326, 127.4459]/upper [176.0333, 187.4212, 180.2398]、95% lower [137.7084, 127.6161, 113.4721]/upper [184.0543, 199.9377, 194.2135] と比較 (区間は4桁参照の丸め誤差を許容)。
- h=1/複数、level単一/複数、xreg有無と正しい future xreg、列数/長さ不一致、warnings付きfit、状態shape不正、極端スケールを試験。
- forecastFromArima(statsFit) と forecast(statsFit) の mean/lower/upper が一致すること。forecastArima fit の既存結果が変わらないこと。
- 重い代替は固定 ArimaResult fixture と forecast result の golden test。ただし predictArima を経由しないため、両 API を通す integration test 必須。R は実行しない。

### C5

- sm=OR/RR/HR/IRR/ROM は auto で従来どおり、sm=MD/unknown/missing は auto で変換しない。always は既知non-ratioのMDをexp(MD)、未認識/欠落smをexp(TE)と表示する。
- always は unknown sm でも指数変換し、既知ratioはOR等、既知non-ratioはexp(sm)、sm欠落/未認識はexp(TE)と表示。neverは元尺度。backtransf true/false の既存結果を golden test で固定。
- exponentiate と backtransf の同時指定は RangeError。meta/metaInfluence/metaSubgroup/trimfill の各 layout を検査。
- TE/lower/upper だけ変換され、SE・tau²・tau・I²・Q・p・weights は不変。指数 overflow の表示も確認。

## 7. 影響

C1/C2/C3/C5 は表示の改善と result metadata の追加。C2 の NaN、C3 の heterogeneity NaN は計算値として維持し、表示時にだけ NA/"." にする。C3 の k 配列は public result の additive field。C4 は forecastFromArima の受け付け型を拡張するが、既存 ForecastArimaResult の動作は維持。未知・不正入力は黙って NaN を返さず明示エラーにする。

## 8. Choices

- **WC1 glmSummary:** 推奨: fit の family/nullDeviance/dfNull/deviance/aic/iter を summary にコピー。代案: Studio が fit と summary を併記。理由: 係数表重複をなくし summary 単独で完結。
- **WC2 timepoints:** 推奨: API shape と NaN を維持し format 専用表で NA 表示。代案: API の NaN を null に変更。理由: 数値利用者の互換性を守る。
- **WC3 metacum k=1:** 推奨: f.k を result に持ち、heterogeneity 3欄は "."。代案: 空欄または内部値をnullに変更。理由: R print と一致し、kを実数で表せる。
- **WC4 stats ARIMA:** 推奨: forecastFromArima が ArimaResult を直接受け、forecast() と adapter を共有。代案: 明示拒否。理由: 必要な状態は ArimaResult.model にあり、既存 dispatch が既に adapter している。
- **WC5 exponentiation:** 推奨: exponentiate "auto"/"always"/"never"。代案: booleanのみ。理由: 現行autoと強制/禁止を区別し、sm不明の要求に応える。
- **WC6 backtransf:** 推奨: 既存backtransfをdeprecated aliasとして残し、同時指定はエラー。代案: backtransfの型変更/暗黙優先。理由: 互換性と明確な意図を両立。
- **WC7 計算値:** 推奨: C2/C3はNaNを保持して表示だけ変える。代案: nullや"."を計算結果に入れる。理由: 表示用記号を数値APIへ混ぜない。
