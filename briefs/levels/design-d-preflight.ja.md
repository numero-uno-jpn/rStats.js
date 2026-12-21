# 1.46.0 段階 (d): rstats-ui preflight — 設計書 (下書き、2026-12-16)

## 1. 目的と決定の要約

preflight は、rstats-ui が統計関数を呼ぶ前に、選択された overload・フォーム値・データ・契約メタデータを照合し、利用者が修正できる問題を一覧で返す機能である。

- 実装場所は rstats-ui。rStats.js の公開関数や計算経路には追加しない。
- 必須・型・確かめ済み制約・levels・段階 (c) の役割と尺度を確認する。
- 欄は code・path・見つかった値・修正方法を持ち、8 言語で表示できる。
- dataUsage と同じ理由区分で、計算前に除外されそうな行数を見積もる。
- preflight は関数を実行しない。統計的な成立性や計算中に初めて分かるエラーを完全に予測するものではない。

## 2. 今の状態 (確認できた事実)

- rStats-CS は全 923 関数を対象とし、88 は手書き草案、835 は scaffold 契約である。errors.conditions は公開関数のエラー条件を記述する欄である。
- function.schema.json の errors.conditions は when / message / kind / trigger 等を持つ。when は文字列で、既存例には自然言語の説明が含まれる。trigger は検証用の呼び出し例であり、preflight で実行するものではない。
- constraints.expression と interface の visibleWhen / enabledWhen は制限された式言語を使う。式の構文を検査できるが、式を統計的に正しいと証明するものではない。
- cs145-verify-summary の集計では error claim は verified 2092、refuted 43、unverifiable 182。2092 は検証済み claim 数であり、全関数の全エラー条件数や preflight の検出率を意味しない。
- rstats-ui 0.1.1 は required / type / choice / range / unknown-control 等の入力エラーを構造化し、formatUiInputError が翻訳する。エラー ID と文は 8 言語に対応する。metadata/index.json の生成元は rStats.js 1.45.0 (tag v1.45.0、commit 100fc15e351f935fae96d81ffdeb3596dab9da3d、srcEqualsTag=true) であり、入口指示書の現行公開版 1.45.1 とは異なる。preflight を実装する版では metadata を同じ rStats.js 版から再生成する。既存 UiInputError の code は preflight の role / scale / data-usage / unknown を表さないため、既存 formatter に無理に押し込まず、同じ translator / message ID の仕組みを使う専用 formatter を追加する。
- resolveUiDefinition は overload の controls と initialValues を作る。buildFunctionArguments / invokeUiFunction はフォーム値を引数へ変換・検査する。DOM renderer は errors を欄の下に表示する。
- rstats-ui の既存 conditions.ts は小さな DSL を評価し、未知の値を undecided として扱う仕組みを持つ。preflight の式評価も同じく許可リスト方式にし、任意 JavaScript を実行しない。

## 3. 欄・API の形

### 3.1 公開 API

    interface PreflightOptions {
      adapter?: PreflightDataAdapter;
      context?: UiEvaluationContext;
      includeWarnings?: boolean;
      estimateDataUsage?: boolean;
      includeRows?: boolean; // false が既定。件数のみを返す。
    }

    interface PreflightDataAdapter {
      rowCount(): number | undefined;
      columnNames(): readonly string[];
      readColumn(name: string): ArrayLike<unknown> | undefined;
      // 読み取り専用。データや列を変更せず、行番号は dataUsage と同じ 0-based。
    }

    interface PreflightFinding {
      code: string;
      severity: "error" | "warning" | "info" | "unknown";
      path: string;
      messageId: string;
      remedyMessageId?: string;
      params: Readonly<Record<string, string | number | boolean>>;
      observed?: string | number | boolean | null;
      expected?: string | number | boolean | null;
      rows?: readonly number[];
      count?: number;
      source: "required" | "type" | "choice" | "range" | "constraint"
        | "levels" | "role" | "scale" | "error-condition" | "data-usage";
      provenance: "built-in" | "verified" | "human" | "llm";
    }

    interface PreflightLimitation {
      code: string;
      messageId: string;
      params: Readonly<Record<string, string | number | boolean>>;
    }

    interface PreflightResult {
      ok: boolean;
      findings: readonly PreflightFinding[];
      dataUsageEstimate?: DataUsageEstimate;
      complete: boolean;
      limitations: readonly PreflightLimitation[];
    }

    function preflightUiFunction(
      definition: ResolvedUiDefinition,
      values: Readonly<Record<string, unknown>>,
      options?: PreflightOptions
    ): PreflightResult;

    function formatPreflightFinding(
      finding: PreflightFinding,
      translator?: UiTranslator
    ): { message: string; remedy?: string };

definition は resolveUiDefinition の結果を使う。ただし現行 ResolvedUiDefinition には preflight 規則がないため、段階 (d) で選択 overload の preflight metadata (constraints、levels、role / scale、および対象 overload に絞った conditions) を追加して保持する必要がある。metadata の契約にも同じ項目を追加する。values は実行予定のフォーム値。データ本体を rstats-ui に直接渡さず、アプリが読み取り専用 adapter を提供する。adapter がない、または列を読めない場合は data 依存の規則を unknown とする。formatPreflightFinding が messageId / remedyMessageId と translator から表示文を作る。

### 3.2 finding の規則

- code は安定した機械 ID。例: preflight.required、preflight.type、preflight.level.unlisted、preflight.scale.mismatch、preflight.data.missing。
- path はフォーム control の path、formula 列の場合は data.<column> のような一意の参照。
- observed は実値または安全に要約した値。大量の個票を message に埋め込まない。
- expected は必要な型・範囲・尺度・levels の数など。
- remedy は利用者が行える修正を短く示す。翻訳対象は messageId / params とし、remedy もメッセージ ID 化する。
- limitations は人向けの生文ではなく code / messageId / params を持つ構造化項目にする。unknown finding と同じく 8 言語で翻訳できる。
- rows は任意。個票の露出を避ける設定では count のみを返す。
- 同じ原因を重複報告しない。必須欠落に起因する派生の型エラーなどは、一次エラーを優先する。

### 3.3 契約の機械判定用情報

現行 errors.conditions.when は自然言語なので、そのまま機械評価しない。errors.conditions は現状 function-level で overload の指定欄がないため、preflight block に対象 overload ID を必須で持たせる。conditions の各要素に、preflight 用の任意ブロックを追加する。

    {
      "when": "A required sample has too few usable observations",
      "message": "An insufficient-observations error is raised.",
      "kind": "Error",
      "preflight": {
        "overloads": ["samples"],
        "expression": "length(x) < 2",
        "requires": ["x"],
        "status": "verified",
        "certainty": "deterministic"
      }
    }

expression は rstats-ui の conditions.ts にある許可リスト型 DSL の明示した部分集合 (識別子、比較、and / or / not、括弧、length(path)、isFinite / allFinite / allNonNegativeFinite / isInteger / allInteger) に限定し、rStats-CS の constraints.expression と同じ文法だとは扱わない。JavaScript / eval / Function / 任意関数呼び出し / property access は禁止する。requires は式が読む引数・option・列を列挙し、必要な値が adapter から得られない場合は unknown とする。preflight block の status は pending / reviewed / verified とし、verified 以外は blocking error に使わない。verified は対象 rStats.js API の既知ケースで式の真偽とエラー条件の対応を別途確認した場合に限り、文書を読んだだけでは付与しない。これは設計・検証時の確認であり、preflight の実行中に統計関数や trigger を呼ぶことを意味しない。schema では overloads (1 件以上)、expression、requires、status、certainty を型・enum・参照整合性で検査する。既存 when の自然言語、trigger の実行、未検証の LLM 文だけから式を生成しない。

constraints は既存の expression / severity / appliesTo を再利用する。ただし現行 constraints.expression は value や family / link の局所条件を評価するもので、列単位の全件検査や欠測行の再現を当然にはできない。既存の buildFunctionArguments が返す required / type / choice / verified range の結果を再利用し、preflight で同じ検査を独自実装しない。provenance が llm だけの制約は warning または unknown とし、error 扱いにしない。verified でも検証範囲外の正しさを保証しない。

### 3.4 dataUsage 見積もり

    interface DataUsageEstimate {
      unit: "row" | "pair" | "block" | "study" | "subject" | "series" | "cell" | "group";
      nInput: number;
      nExpectedUsed?: number;
      dropped: Array<{
        reason: "missing" | "missingWeight" | "zeroWeight" | "nonFinite"
          | "missingLabel" | "notInLevels" | "incompletePair"
          | "incompleteBlock" | "emptyGroup" | "invalidValue";
        variable?: string;
        variables?: readonly string[];
        count?: number; // certainty=unknown で件数を決められない場合は省略
        rows?: readonly number[];
        certainty: "exact" | "estimated" | "unknown";
      }>;
    }

unit と reason ID は common-types.json の data-usage-unit / data-drop-reason と一致させる。common-types の data-drop は rows を必須とするが、preflight は予測段階なので行番号を特定できない場合がある。このため estimate 専用の型では rows を任意とし、予測できないときは省略する。重複する理由別件数を単純加算せず、除外単位を相互排他的に分類できる場合だけ nExpectedUsed を返す。

## 4. どの関数・どの入力に適用するか

- rstats-ui が metadata に持つ全関数・全 overload で共通 API を提供する。ただし、チェック可能な規則がない欄について「問題なし」と断定しない。
- required / type / acceptedValues / verified range は、選択された overload の parameters / controls から確認する。既存 buildFunctionArguments(definition, values) を呼び、関数を実行せずに得られる UiInputError を PreflightFinding に変換する。invokeUiFunction は呼ばない。
- levels は valuesFrom / keysFrom / role に基づき、列または配列の異なる値と照合する。未列挙値の扱いは関数契約どおりに分ける。配列で error の関数と formula 列で missing 扱いの関数を混同しない。
- role / scale は段階 (c) の dataRole / acceptedScales / columnRoles が付いた入力だけを確認する。尺度が不明な列は誤りにせず unknown とする。
- errors.conditions は preflight.expression が存在し、必要な入力データを取得できるものだけを評価する。
- dataUsage はモデルの行選択が契約と入力から再現可能な検定・モデルで見積もる。複雑な formula、モデル依存の除外、内部アルゴリズムに依存するものは estimated / unknown とする。

## 5. 埋め方と確認

1. 機械: required / 型 / acceptedValues / verified constraints / levels / role / scale は既存の契約から抽出する。rstats-ui の既存フォーム検証との重複を避け、共通 validator を再利用する。
2. errors.conditions: 2092 verified claim を優先して棚卸しするが、自然言語 when を自動的に式へ変換しない。各条件に対して必要データ・式・判定可能性をレビューし、preflight ブロックを追加する。
3. LLM: repository 内の契約と公開ヘルプだけから式候補・説明文候補を作る。LLM 生成は未検証状態として保存し、verified になるまで強い error 表示に使わない。
4. 手書き: データ構造が複雑、条件が相互依存、実行時状態が必要、誤判定の影響が大きい条件に限定する。
5. すべてのルールに provenance / pending を付け、verified / llm / human を区別する。検証不能を「問題なし」に変換しない。
6. 出力レポートに、条件総数・preflight 式あり・exact / estimated / unknown・未対応理由を関数別に集計する。
7. 2092 は過去の検証済み error claim の数であり、preflight で2092件すべてを再現できるとの前提を置かない。

## 6. rstats-ui での使い方

- preflightUiFunction は pure function とし、ネットワーク・DOM・統計関数実行・データ変更を行わない。入力値と adapter が同じなら同じ結果を返し、adapter の読み取り以外の副作用を持たない。
- data adapter は列名、列値、行数、欠測マスクを読み取る read-only interface とする。配列や DataFrame の内部形式はアプリ側 adapter が正規化する。
- 実行ボタンを押す前に呼び、findings を欄の下およびフォーム上部の summary に表示する。formatPreflightFinding が translator / message ID から翻訳する。判定結果は翻訳文ではなく安定した code / path / params で保持する。
- severity error がある場合は実行を止める。warning / info は利用者が確認して続行できる。unknown は「事前には確認できない」と明示する。ok は「検出済みの blocking error がない」の意味に限定し、complete=false または unknown があれば網羅確認済みとは表示しない。
- includeWarnings=false は warning の表示を抑えるだけで、内部結果や error / unknown を消さない。表示フィルターと判定結果を分離する。
- 既存 invokeUiFunction は最終防衛線として残す。preflight 通過は実行成功の保証ではない。

## 7. 試験 (R なし)

- 単体: required / type / enum / verified range / null / NaN / empty / unknown control の境界。
- DSL: 許可された式、未知識別子、未知関数、property access、代入、構文エラー、欠損値による undecided を検査。式はデータを渡さず評価しない。
- levels: 2 値・多値、重複、未列挙値、空文字・null・NaN、formula column と配列入力の違いを確認する。
- role / scale: 各 role の候補抽出、尺度適合・不適合・未確認の 3 状態を確認する。未確認を error にしない。
- dataUsage: 各 reason の人工データを作り、exact かつ相互排他的な場合のみ nInput = nExpectedUsed + dropped の不変式を確認し、重複除外、行番号の有無を検査する。
- error conditions: preflight 式のない自然言語条件は unknown / unsupported とし、trigger を実行しない。式がある条件は真・偽・undecided を検査する。
- i18n: en / ja / zh-Hans / ko / es / de / fr / pt-BR で全 messageId と remedyMessageId の訳を確認し、欠落時は英語へ fallback。
- browser: 大規模データで UI をブロックしないこと。必要なら worker 化するが、worker 化しても関数実行は行わない。

## 8. 影響と大きさ

- rStats.js: common-types / schema / contracts に preflight の機械式と役割・尺度を追加する。特に spec/rstats-cs/schema/function.schema.json の errors.conditions と spec/rstats-cs/schema/ui-api-metadata.schema.json を更新する。統計計算コードは変更しない。
- rstats-ui: src/types.ts / metadata schema / metadata builder / preflight module / validator / conditions DSL / errors / locales / DOM renderer / adapter interface / tests / docs を追加・変更する。
- 既存の resolveUiDefinition / buildFunctionArguments / invokeUiFunction / formatUiInputError は後方互換を保つ。preflight を使わない利用者の動作を変えない。
- 既存試験に加え、preflight が関数を import / invoke しないこと、data adapter が read-only であること、巨大データでの時間・メモリ上限を確認する。
- 1 回の全データ走査を基本とし、同じ列の値・欠測マスク・distinct 値は呼び出し中にキャッシュする。結果に全個票を保持しない。

## 9. 段階の分け方

1. PreflightFinding / Result / API と 8 言語の message ID を定義する。
2. 既存フォーム validator の required / type / choice / range を共有化する。
3. levels と role / scale の data adapter を実装する。
4. dataUsage estimate の reason 集計を追加し、exact / estimated / unknown を明確にする。
5. errors.conditions に preflight 式の schema を追加し、既存 DSL を安全に拡張する。
6. 代表的な検定・モデルで UI 表示と実行ボタン制御を統合する。
7. 全 923 関数へ coverage report を作り、未対応条件を明示して段階的に拡張する。

## 10. Choices

| ID | 推奨 | 他の案 | 理由 |
|---|---|---|---|
| P1 配置 | rstats-ui の pure API | rStats.js に preflight を追加 | 計算ライブラリの公開 API を変えず UI の責務に置く |
| P2 errors.conditions | preflight 用の構造化 expression を追加 | 自然言語 when を解析 | 自然言語の曖昧さを機械判定に持ち込まない |
| P3 trigger | 実行しない | trigger call を再生 | 関数実行・副作用・計算負荷を避ける |
| P4 未知の条件 | unknown として返す | 問題なし扱い | 検出できないことを安全に伝える |
| P5 severity | verified deterministic のみ error、未検証は warning / unknown | 全条件を error | 誤った実行停止を防ぐ |
| P6 dataUsage | reason ごとの exact / estimated / unknown | 予測値を必ず返す | 計算前に確定できない除外がある |
| P7 行番号 | opt-in / 件数優先 | 常に全行番号を返す | 大規模データとプライバシーへの配慮 |
| P8 実行制御 | error のみ停止、warning は確認後続行 | preflight が完全一致するまで停止 | preflight は実行時検査の代替ではない |
| P9 検証済み条件 | provenance と検証範囲を保持 | 2092 件を一括で保証 | 2092 は claim 数であり網羅率ではない |

