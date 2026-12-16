# 1.46.0 段階 (b): 使った n・除いた n の報告 `dataUsage` の設計書 (下書き、2026-12-16)

監査: briefs/levels/datausage-audit.md。今の状態は次のとおり。
- 検定の結果 (HTest) には、数の欄がない。glm にも n がない。
- `naAction` は 24 の当てはめ関数だけにあり、除いた理由はない。
- `n`・`nobs`・`nObs` は、関数によって意味が違う。
- 行を除く場所 (modelFrame など) では理由が分かっているのに、捨てている。

## 1. 欄の形

```ts
interface DataUsage {
  /** 数える単位 */
  unit: "row" | "pair" | "block" | "study" | "subject" | "series";
  /** 入力の数 (この単位で) */
  nInput: number;
  /** 計算に使った数 */
  nUsed: number;
  /** 除いた理由ごとの数 (除いていなければ []) */
  dropped: DataDrop[];
  /** 標本ごとの内訳 (2 標本の検定は x と y、群ごとの関数は群の名前、比較は当てはめごと) */
  parts?: Record<string, DataUsage>;
}
interface DataDrop {
  reason: "missing" | "missingWeight" | "zeroWeight" | "nonFinite" | "missingLabel" | "notInLevels"
    | "incompletePair" | "incompleteBlock" | "emptyGroup" | "invalidValue";
  /** どの変数で (分かるとき。複数なら最初の 1 つ、`variables` にすべて) */
  variable?: string;
  variables?: string[];
  count: number;
  /** 除いた行の番号 (0 始まり、入力の行) */
  rows: number[];
}
```

- **名前は `dataUsage`。** 今どこにも使われておらず、`n`・`nobs`・`omitted` の意味の揺れを避けられる。
- **除いた行の番号は、いつも付ける。** 除く行はふつう少ないため。使った行の番号は、今の `rows` があるモデルだけ。
- **zeroWeight (重み 0):** 行は `rows` に残るが、`nUsed` には数えない。R の自由度の数え方と同じ。

## 2. どの結果に付けるか

- すべての検定 (HTest を返すもの・独自の結果を返すもの) と、すべての当てはめ (モデル)。行を除かなかったときも付ける (`dropped: []`)。
- **当てはめから作る結果** (summary・anova・confint・predict・emmeans・influence など) は、元の当てはめの `dataUsage` を写す。
  - 複数の当てはめの比較 (anova など) は、`parts` に当てはめごとに入れる。
- **単位:**
  - メタ分析は研究 (`study`)。
  - 生存時間の counting process は行 (`row`) で、`parts` に対象者 (`subject`) の数も入れる。
  - 対の検定は対 (`pair`)、Friedman・Quade はブロック (`block`)。
- **付けないもの:** 数を返す要約 (mean・sd などの `naRm`)。戻り値が数なので、欄を持てない。文書にそう書く。

## 3. どこで数えるか

- **modelFrame** (src/models/modelFrame.ts): 行ごと・変数ごとの欠測の印と、重みの NaN を、今は捨てている。これを理由つきで返す。
  - 式の経路 (24 の当てはめと、13 の検定の式) は、ここで埋まる。
  - 今の `naAction` は、R と同じ形のまま残す。`dataUsage` から作る形にして、中身をそろえる。
- **検定の補助:** `dropNaN`・`completePairs`・`labelledGroups`・`completeRows` に、数える版を作る。
- **約 74 か所のその場の NaN の除去:** 共通の補助に置き換える。
- **集め方:** 警告と同じ仕組み。除く場所が「その場の受け皿」に記録を入れ、公開関数の出口の `reported()` (610 か所) が結果に付ける。
  - 入れ子の呼び出しは、警告の `unreported` と同じ扱い。
  - これで、関数ごとに書く所を最小にする。

## 4. 見せ方 (`format`・`print`)

- 結果の末尾に 1 行出す (8 言語)。
  - 例: 「n = 48 (欠測で 2 行を除外: x 1 行、group 1 行)」
  - 例: 「n = 50 (除外なし)」
- 既存の R と同じ行「(2 observations deleted due to missingness)」は、R と同じ出力を保つために残す。重なる場合は、`dataUsage` の行を出さない。
- `toBlocks` にも 1 ブロックとして出す (rstats-ui のサンプルの表にそのまま出る)。

## 5. 仕様 (rStats-CS) と UI

- 共通の型 `data-usage` を足し、すべての検定とモデルの契約の結果の欄に書く。
- rstats-ui の preflight (段階 (d)) が、計算の前に「何行が除かれるか」を、同じ理由の種類で見積もれるようにする。

## 6. 試験と影響

- **R との照合:** R の `nobs()`・`naprint(na.action)`・`complete.cases` などと、除いた数が同じになること。
- **網羅:** 全 923 関数について、欠測を混ぜた呼び出しで次を機械で確かめる (契約の監査の道具を使う)。
  - `nInput` = `nUsed` + 除いた数 (重み 0 を除く)
  - 行の番号が正しいこと
- **既存の試験:** 結果を `toEqual` で丸ごと比べる試験が約 113 ファイルある。
  - 方針: 試験の比べ方を「欄を足しても落ちない」形に直す (機械の書き換え)。
  - 例: `expect(result).toMatchObject(...)`、または比べる前に `dataUsage` を外す補助。
- **`format` の既知の欄の一覧:** `dataUsage` を足し、汎用の表示に生の JSON が出ないようにする。
- **大きさ:** 除いた行の番号だけなので、ふつうは小さい。全行を除く入力 (すべて欠測) はエラーになるので、上限は入力の大きさ。

## 7. 決まったこと (ユーザー 2026-12-16、すべて推奨どおり)

1. **当てはめ以外の関数 (時系列・多変量など、NaN をエラーにする関数) にも付けるか。**
   - 推奨は「検定とモデルだけ」。NaN をエラーにする関数は、いつも `nUsed` = `nInput` で、情報がないため。
2. **既存の試験の直し方。** 推奨は、試験の比べ方を機械で書き換えること。結果の中身は変えない。
3. **R と同じ「observations deleted」の行と、新しい 1 行の両方を出すか。** 推奨は、重なるときは新しい行だけにすること。R と同じ文字列ではなくなる。ただし、/format は「R と同一の文字列ではない」とユーザーが了承済み。
- 決定: 推奨どおり (記録: ~/.claude/plans/expressive-splashing-quilt.md)
