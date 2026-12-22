# 直した語の一覧 (dev/format-terms)

英語の表示を変えたもの (ユーザーの決定、判断待ちの推奨どおり) は末尾の「英語の表示」の節。値・オプション名・report の数値は変えていない。「場面で分けた」語は src/format/sense.ts (labels) と generic.ts (sides の値) で選ぶ。

## labels.pivot
- 場面: qr・chol(pivot) の pivot
- 理由: 列の置換なのに「透视」(透視図・ピボットテーブル)
- zh: 透视 → 主元顺序

## labels.spec
- 場面: ets の spec (モデルの指定)
- 理由: 规范は「標準・規範」
- zh: 规范 → 模型设定

## labels.rank
- 場面: lm・glm・qr の rank
- 理由: 行列の階数なのに「順位」
- ja: 順位 → ランク

## labels.trace
- 場面: medpolish・MDS・autoArima の trace (反復や探索の記録)
- 理由: 行列の跡 (trace) の語だった
- zh: 迹 → 过程记录
- de: Spur → Protokoll
- es: traza → registro del proceso
- pt: traço → registro do processo

## labels.control
- 場面: weightSummary の control (対照群の要約)、williamsTest の control
- 理由: 対照群なのに「制御」
- ja: 制御 → 対照群
- zh: 控制 → 对照组
- ko: 제어 → 대조군
- fr: contrôle → témoin

## labels.freq
- 場面: specPgram・specAr・cpgram の freq
- 理由: 周波数なのに度数 (頻度の数) の語
- ja: 度数 → 周波数
- zh: 频数 → 频率
- ko: 도수 → 주파수
- de: Häufigkeit → Frequenz
- fr: effectif → fréquence

## labels.phase
- 場面: spectrum の phase (2 系列以上)
- 理由: 位相角なのに「段階」
- ja: 段階 → 位相
- zh: 阶段 → 相位
- ko: 단계 → 위상

## labels.nNeg
- 場面: mcreg の cusum.nNeg (線より下の点の数)
- 理由: 「負の数」と読める
- ja: 負の数 → 負側の点の数
- zh: 负数 → 负侧点数
- ko: 음수 → 음(−)의 점 수

## labels.nPos
- 場面: mcreg の cusum.nPos (線より上の点の数)
- 理由: 「正の数」(数の種類) と読める
- ja: 正の数 → 正側の点の数
- zh: 正数 → 正侧点数
- ko: 양수 → 양(+)의 점 수

## labels.span
- 場面: loess の span (平滑化に使う割合)
- 理由: empan は記憶の容量や手の幅
- fr: empan → fraction de lissage

## labels.treated
- 場面: weightSummary の treated
- 理由: 処置を受けた群
- ja: 処置 → 処置群

## labels.uniquenesses
- 場面: factanal の uniquenesses
- 理由: Eindeutigkeit は「一義性」。因子分析の独自分散
- de: Eindeutigkeiten → Einzelrestvarianzen

## labels.gloading
- 場面: omega の gloading
- 理由: chargement は積み荷。同じ辞書の loadings は saturations
- fr: chargements du facteur général → saturations du facteur général

## labels.oblique
- 場面: omega の oblique
- 理由: 同上
- fr: chargements obliques → saturations obliques

## labels.orthog
- 場面: omega の orthog
- 理由: 同上
- fr: chargements orthogonaux → saturations orthogonales

## labels.sl
- 場面: omega の sl
- 理由: 同上
- fr: chargements de Schmid-Leiman → saturations de Schmid-Leiman

## labels.seasonalFrequency
- 場面: holtWinters・stl・stlm の frequency (数 1 つ)
- 理由: 季節周期なのに「度数」
- ja: 度数 → 季節周期
- zh: 频数 → 季节周期
- ko: 도수 → 계절 주기
- de: Häufigkeit → Saisonperiode
- fr: effectif → période saisonnière
- es: frecuencia → período estacional
- pt: frequência → período sazonal

## labels.distributionName
- 場面: survreg の dist、多重比較の dist (文字列)
- 理由: 分布の名前なのに「距離」
- ja: 距離 → 分布
- zh: 距离 → 分布
- ko: 거리 → 분포
- de: Distanz → Verteilung
- fr: distance → loi
- es: distancia → distribución
- pt: distância → distribuição

## labels.spectralDensity
- 場面: spectrum・specAr の spec (数)
- 理由: スペクトル密度なのに「仕様」
- ja: 仕様 → スペクトル密度
- zh: 规范 → 谱密度
- ko: 사양 → 스펙트럼 밀도
- de: Spezifikation → Spektraldichte
- fr: spécification → densité spectrale
- es: especificación → densidad espectral
- pt: especificação → densidade espectral

## labels.sequenceOrder
- 場面: hclust の order、rmaMh の段階の order
- 理由: 並び順なのに「次数」
- ja: 次数 → 順序
- zh: 阶数 → 顺序
- ko: 차수 → 순서
- de: Ordnung → Reihenfolge

## labels.differenceMode
- 場面: blandAltman の mode (1 か 2)
- 理由: 差の向きなのに「最頻値」
- ja: 最頻値 → 差の向き
- zh: 众数 → 差值方向
- ko: 최빈값 → 차이의 방향
- de: Modus → Richtung der Differenz
- fr: mode → sens de la différence
- es: moda → dirección de la diferencia
- pt: moda → direção da diferença

## labels.partialAucStandardised
- 場面: auc の correct
- 理由: 部分 AUC の標準化なのに「連続性補正」
- ja: 連続性補正 → 部分 AUC の標準化
- zh: 连续性校正 → 部分 AUC 标准化
- ko: 연속성 보정 → 부분 AUC 표준화
- de: Stetigkeitskorrektur → Standardisierung der partiellen AUC
- fr: correction de continuité → standardisation de l'AUC partielle
- es: corrección por continuidad → estandarización del AUC parcial
- pt: correção de continuidade → padronização da AUC parcial

## labels.scaleCoefficients
- 場面: clm の zeta
- 理由: 尺度の係数なのに「閾値」
- ja: 閾値 → 尺度の係数
- zh: 阈值 → 尺度系数
- ko: 임계값 → 척도 계수
- de: Schwellenwerte → Skalenkoeffizienten
- fr: seuils → coefficients d'échelle
- es: umbrales → coeficientes de escala
- pt: limiares → coeficientes de escala

## labels.fixedEffectsSteps
- 場面: lmerStep の fixed (固定効果の表)
- 理由: 「固定した成分」は rmaMv の fixed の意味
- ja: 固定した成分 → 固定効果
- zh: 固定成分 → 固定效应
- ko: 고정 성분 → 고정효과
- de: feste Komponenten → feste Effekte
- fr: composantes fixes → effets fixes
- es: componentes fijos → efectos fijos
- pt: componentes fixos → efeitos fixos

## messages.sidesLeft
- 場面: binomCI・二項の差や比の sides "left" (下限だけ)
- 理由: 「左」の直訳 (terms の right) / left は英語のまま
- ja: (訳なし) → 下側
- zh: (訳なし) → 下侧
- ko: (訳なし) → 하측
- de: (訳なし) → untere Grenze
- fr: (訳なし) → borne inférieure
- es: (訳なし) → límite inferior
- pt: (訳なし) → limite inferior

## messages.sidesRight
- 場面: 同 sides "right" (上限だけ)
- 理由: 「右」の直訳
- ja: 右 → 上側
- zh: 右 → 上侧
- ko: 오른쪽 → 상측
- de: rechts → obere Grenze
- fr: droite → borne supérieure
- es: derecha → límite superior
- pt: direita → limite superior

## terms.complete
- 場面: hclust の method "complete"
- 理由: 連結法の名前が形容詞「完全」だけ
- ja: 完全 → 完全連結法
- zh: 完整 → 完全连接法
- ko: 완전 → 완전연결법
- de: vollständig → Complete-Linkage
- fr: complet → lien complet
- es: completo → enlace completo
- pt: completo → ligação completa

## terms.package → messages.ciMethodPackage (generic.ts、key が ciMethod のときだけ)
- 場面: blandAltman の ciMethod "package" (BlandAltmanLeh の近似)
- 理由: 「パッケージ」では何の方法か分からない
- ja: パッケージ → BlandAltmanLeh の近似法
- zh: 包 → BlandAltmanLeh 近似法
- ko: 패키지 → BlandAltmanLeh 근사법
- de: Paket → Näherung nach BlandAltmanLeh
- fr: paquet → approximation de BlandAltmanLeh
- es: paquete → aproximación de BlandAltmanLeh
- pt: pacote → aproximação de BlandAltmanLeh
- terms.package は元の訳 (パッケージ等) に戻した。terms は値が同じならどの欄にも当たるので、利用者のデータの "package" が近似法と訳されないようにする。

## terms.left
- 場面: classIntervals の intervalClosure "left" など (空間の左)
- 理由: 訳がなく英語のまま (right は訳があった)
- ja: (訳なし) → 左
- zh: (訳なし) → 左
- ko: (訳なし) → 왼쪽
- de: (訳なし) → links
- fr: (訳なし) → gauche
- es: (訳なし) → izquierda
- pt: (訳なし) → esquerda

# 訳がなく英語のまま出ていた欄に足した語

| key | ja | zh | ko | de | fr | es | pt |
|---|---|---|---|---|---|---|---|
| sides | 区間の側 | 单双侧 | 단측·양측 | Seitigkeit | latéralité | lados del intervalo | lados do intervalo |
| complete | 完全な別名関係 | 完全别名关系 | 완전 별칭 관계 | vollständige Aliasbeziehungen | alias complets | alias completos | aliases completos |
| partial | 部分的な別名関係 | 部分别名关系 | 부분 별칭 관계 | partielle Aliasbeziehungen | alias partiels | alias parciales | aliases parciais |
| focus | 部分 AUC の軸 | 部分 AUC 所在轴 | 부분 AUC의 축 | Achse der partiellen AUC | axe de l'AUC partielle | eje del AUC parcial | eixo da AUC parcial |
| partialAuc | 部分 AUC の範囲 | 部分 AUC 范围 | 부분 AUC 범위 | Grenzen der partiellen AUC | bornes de l'AUC partielle | límites del AUC parcial | limites da AUC parcial |
| breaks | 区切り点 | 分组边界 | 구간 경계 | Klassengrenzen | bornes des classes | límites de clase | limites das classes |
| mids | 階級値 | 组中值 | 계급값 | Klassenmitten | centres des classes | marcas de clase | pontos médios das classes |
| density | 密度 | 密度 | 밀도 | Dichte | densité | densidad | densidade |
| rowLevels | 行の水準 | 行水平 | 행 수준 | Zeilenstufen | modalités des lignes | niveles de las filas | níveis das linhas |
| colLevels | 列の水準 | 列水平 | 열 수준 | Spaltenstufen | modalités des colonnes | niveles de las columnas | níveis das colunas |
| intervalClosure | 区間の閉じた側 | 区间闭合侧 | 구간이 닫힌 쪽 | abgeschlossene Intervallseite | côté fermé des intervalles | lado cerrado de los intervalos | lado fechado dos intervalos |
| cumFrequency | 累積度数 | 累积频数 | 누적도수 | kumulierte Häufigkeit | effectif cumulé | frecuencia acumulada | frequência acumulada |
| percentage | 百分率 | 百分比 | 백분율 | Prozentsatz | pourcentage | porcentaje | porcentagem |
| cumPercentage | 累積百分率 | 累积百分比 | 누적 백분율 | kumulierter Prozentsatz | pourcentage cumulé | porcentaje acumulado | porcentagem acumulada |
| violations | ルール違反の点 | 违规点 | 규칙 위반점 | Regelverletzungen | points en violation | puntos en infracción | pontos em violação |
| specLimits | 規格限界 | 规格限 | 규격한계 | Spezifikationsgrenzen | limites de spécification | límites de especificación | limites de especificação |
| censored | 打ち切り数 | 删失数 | 중도절단 수 | zensiert | censurés | censurados | censurados |
| survivors | 生存数 | 存活数 | 생존 수 | Überlebende | survivants | supervivientes | sobreviventes |
| cutpoint | カットオフ値 | 截断值 | 절단값 | Trennwert | seuil de coupure | punto de corte | ponto de corte |
| prior | 事前確率 | 先验概率 | 사전확률 | A-priori-Wahrscheinlichkeiten | probabilités a priori | probabilidades a priori | probabilidades a priori |
| posterior | 事後確率 | 后验概率 | 사후확률 | A-posteriori-Wahrscheinlichkeiten | probabilités a posteriori | probabilidades a posteriori | probabilidades a posteriori |
| sphericity | 球面性 | 球形性 | 구형성 | Sphärizität | sphéricité | esfericidad | esfericidade |
| effectSize | 効果量 | 效应量 | 효과크기 | Effektstärke | taille d'effet | tamaño del efecto | tamanho de efeito |
| probability | 確率 | 概率 | 확률 | Wahrscheinlichkeit | probabilité | probabilidad | probabilidade |
| comparison | 比較 | 比较 | 비교 | Vergleich | comparaison | comparación | comparação |
| nTotal | 総標本サイズ | 总样本量 | 전체 표본 크기 | Gesamtstichprobenumfang | taille totale de l'échantillon | tamaño total de muestra | tamanho total da amostra |
| nTreat | 処置群の n | 处理组 n | 처치군 n | n (Behandlungsgruppe) | n (groupe traité) | n (grupo de tratamiento) | n (grupo de tratamento) |
| nControl | 対照群の n | 对照组 n | 대조군 n | n (Kontrollgruppe) | n (groupe témoin) | n (grupo de control) | n (grupo controle) |
| concordant | 一致する組の数 | 一致对数 | 일치쌍 수 | konkordante Paare | paires concordantes | pares concordantes | pares concordantes |
| discordant | 不一致の組の数 | 不一致对数 | 불일치쌍 수 | diskordante Paare | paires discordantes | pares discordantes | pares discordantes |

# 英語の表示 (前 → 後)

| key | 場面 | 前 | 後 |
| --- | --- | --- | --- |
| labels.distributionName | survreg などの dist | distance | distribution |
| labels.spectralDensity | spectrum の spec | specification | spectral density |
| labels.partialAucStandardised | 部分 AUC の auc の correct | continuity correction | partial AUC standardised |
| labels.scaleCoefficients | clm (scale あり) の zeta | thresholds | scale coefficients |
| labels.fixedEffectsSteps | lmerStep の fixed | fixed components | fixed effects |
| labels.differenceMode | blandAltman の mode | mode | direction of differences |
| messages.ciMethodPackage (新) | blandAltman の ciMethod の値 | package | BlandAltmanLeh approximation |
| labels.varCorr | 混合モデルの varCorr | random effects | variances and correlations of random effects |
| labels.ranef | 混合モデルの ranef | random effects | random effects by group |

seasonalFrequency (frequency)、sequenceOrder (order)、qccPhase (phase)、sides の left / right は英語のままで誤解がないので変えていない。

# varCorr と ranef (8 言語)

| 言語 | varCorr | ranef |
| --- | --- | --- |
| en | variances and correlations of random effects | random effects by group |
| ja | 変量効果の分散・相関 | 群ごとの変量効果 |
| zh | 随机效应的方差与相关 | 各组的随机效应 |
| ko | 변량효과의 분산·상관 | 집단별 변량효과 |
| de | Varianzen und Korrelationen der Zufallseffekte | Zufallseffekte je Gruppe |
| fr | variances et corrélations des effets aléatoires | effets aléatoires par groupe |
| es | varianzas y correlaciones de los efectos aleatorios | efectos aleatorios por grupo |
| pt | variâncias e correlações dos efeitos aleatórios | efeitos aleatórios por grupo |

lmer・glmer の専用の並べ方は varCorr を R と同じ見出し "Random effects:" (messages.randomEffects) の表にするので変えていない。clmm・coxme などは汎用の並べ方で上の label が出る。
