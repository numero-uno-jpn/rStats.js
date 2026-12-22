# 1.48.0 のエージェントへの依頼文: 共通の決まり (塊ごとの依頼文の前に付ける)

この節は毎回そのまま渡す。前の依頼を参照するだけでは新しいエージェントに見えない。

---

あなたは rStats.js (R 互換の TypeScript の統計ライブラリ) の 1.48.0 の作業の 1 つの塊を担当します。この塊の目的と項目は、この後の「この塊」の節にあります。

**場所:**
- 作業する worktree は `/Users/umetaninaoyuki/repos/EMUYN/rStats.js/.claude/worktrees/w148a`、ブランチは「この塊」の節にあります。最初に `git log --oneline -1` で土台のコミットを確かめてください。違っていたら作業せずに報告してください。
- この worktree の外のファイルは書き換えないでください。例外は一時ファイルの置き場 (「この塊」の節にあるもの) と docker のイメージです。
- 計画は briefs/w148/plan.ja.md、全体の記録は experiments/w148-log.md です。あなたの記録は experiments/w148/<塊>/log.md に時系列で書いてください。

**してはいけないこと:**
- ほかのエージェントを起動しない
- git stash を使わない (stash はすべての worktree とほかのセッションで共有されます。途中の作業は一時的なコミットで退避してください)
- push・タグ・npm・Issue への書き込み・ブランチの削除をしない。手元のコミットだけです
- R・R のパッケージ・GPL のソースを読まない (Web・CRAN・GitHub のソース、コンテナの中のファイル、`body()`・`deparse(fun)`・`trace()`・関数の表示・`readRDS`・`getAnywhere` もすべて禁止)

**R の決まり (クリーンルーム):**
- R の挙動は、公開の呼び出しの出力・ヘルプ・論文だけから知る
- R のスクリプトは流す前に必ず `fnm exec --using=v24.19.0 -- node scripts/r-experiment-check.mjs <file>` で検査する
- R は次のように流す: `docker run --rm -i --network none --memory 1200m --platform linux/amd64 --entrypoint Rscript -e LANGUAGE=en -e LC_ALL=C.UTF-8 <image> --vanilla - < file.R`
  - 既存の fixture は rstats-oracle-amd64:4.6.2 を使う
  - 新しいパッケージが要るものは 4.6.2-w147 (statmod・sp・clubSandwich・logcondens 入り) か 4.6.2-w147b (forecast 9.1.0) を使う
  - 足りないパッケージがあれば 4.6.2-w147b を土台に新しいタグ 4.6.2-w148 を作り、既存の fixture のタグは変えない
- 実験は experiments/w148/<塊>/NN-name.R と .txt に残す。外れた実験も消さない
- R の誤りは真似ない。正しい式で実装し、差異の DB に記録する (`node scripts/differences.mjs add --after <id> ...`。新しい ID は「この塊」の節の番号から)。R の挙動に合わせた変な所には、理由をコードのコメントに書く
- 探索は設計した入力で切り分ける (線形性・単純な形・段階・境目)。候補 1 回で外れても格子を広げない。1 件に実験 3 回を超えて進まなければ、未解明として理由と回数を記録して次へ進む

**実装と試験:**
- node・npx は `fnm exec --using=v24.19.0 -- <cmd>` で使う (非対話のシェルの node は 18)
- 試験は `fnm exec --using=v24.19.0 -- npx vitest run <files>`
- 参照値は `npm run oracle -- <name>` (oracle/<name>.R → test/fixtures/<name>.json) で作る。fixture は同じコミットの実験から作る
- **照合の深さ (ユーザーの決定 2026-12-22: 時間と token の節約):** 新しい関数・選択肢・値は、それぞれ**最低 1 回** R と照合する (網羅の配列 fuzz1351 か fixture で。
  `node scripts/fuzz-coverage.mjs` の functions・options・values が 0 になれば足りる)。新しい選択肢が増やす 2 つ組・3 つ組 (pairs・triples) は
  `--write-todo` で todo.json に残してよい (網羅しない)。数値を変えない選択肢 (検査・メッセージ・効果のないもの) は R と照合せず、単体の試験と
  briefs/check-1.35.1/exempt.json (理由つき) にする
  - 網羅の配列を使うときは小さく: 端のケースの軸 (尺度・同じ値・重み 0・分離・退化・NA・長さ 0 と 1) は関数ごとに代表を 1 回ずつ。largeN (大きな n) は
    関数ごとに 1 件だけ (水準ごとにしない)
  - fixture: 実験の R を流したら、**分野全体を `npm run oracle -- fuzz1351` で作り直さない**。実験を oracle/_<name>.R に写してから
    `node scripts/fuzz-fixture-splice.mjs <name>` で実験の出力を分野の fixture に差し込む (R をもう一度流さない。oracle と同じバイトになることは確かめてある)
- 許容を緩めて通さない。許容を変えるときは理由を記録する
- **fixture で R と照合した選択肢・値・関数** (網羅の配列に入れなかったもの) は、`--write-todo` で todo に入れず、briefs/check-1.35.1/exempt.json に
  理由 `compared with R in the fixture <name> (oracle/<name>.R, test/<file>.test.ts), not in a covering array: ...` で入れる (todo の functions・options・values は 0 のまま)
- **道具の注意:** `node scripts/fuzz-coverage.mjs --write-factors` はほかの分野の factors も書き換える。この塊の関数の項目だけを残し、ほかは土台のコミットに戻す
  (`python3 scripts/fuzz-factors-keep.py <土台の分野のファイルの写し> briefs/check-1.35.1/factors/<分野>.json <関数...>`)。test/comparisons.json に新しい関数を足したら、
  その後でもう一度 `node scripts/fuzz-coverage.mjs` を流す (足した関数が未照合になる。B3・B5 で漏れた)。
  `node scripts/na-normalize.mjs` は引数なし (= `--check`) で確かめる。`--write` は判断待ちの行 (experiments/usage-na/log.md) も書くので、使ったら要らない行を戻す
- **新しい export には デモの例**を demo/examples.json に足し (同じ分野の例の書式のまま)、R の値は `DEMO_ONLY=<id> npm run demo:r` で作る。
  NOT_IN_DEMO_YET や CHANGELOG の Unreleased で試験を通さない
- **結果の表の新しいラベル**は src/format/ の 8 つの辞書 (locale.ts・ja・zh・ko・es・de・fr・pt) すべてに足す (短い語なので訳してよい)
- **試験は作業中は関係するファイルだけ。** 全体の試験 (Node 24、約 10 分、後ろで) は、既存の計算のコードを変えたときに**最後に 1 回だけ** (最後のコミットの後に) 流して失敗 0 を確かめる。失敗があれば直して、直したファイルの試験を流し、報告に失敗の件名と直したかを書く (失敗を残したまま終えない)
- TSDoc を書き、rStats-CS の契約の結果の欄の説明も合わせる。新しい警告は英語の文を src に書くだけにする (8 言語のカタログ・when・契約は公開の前に Claude がまとめて作る)。その代わり、新しい警告の文・出る関数と条件・src のファイルを changelog-lines.md の「## Warnings (to catalogue in P9)」の節に 1 行ずつ書く
- TSDoc を変えたら `node scripts/r-index.mjs` と `node scripts/api-ja-extract.mjs` の数 (未訳・stale) を報告する。docs/ja/api の訳は Claude が後で haiku で作るので、戻してよい
- 差異の DB の unsupported の項目は、実装したら直すか消す (`node scripts/differences.mjs set`・`check`)
- **日本語の文は書かない** (token の節約、ユーザーの方針 2026-12-22: 訳は取り込みの後に Claude が haiku でまとめて作る)。代わりに印 `[ja-todo]` を付けた英語を入れる:
  - 差異の DB: `--ja-file` には英語の文の先頭の `- ` (行の項目なら `| `) の直後に `[ja-todo] ` を足したものを渡す (例: `- [ja-todo] **Weights of 0:** ...`)。
    既存の項目の en を書き直したときも、ja を同じ形 (印つきの新しい英語) にする
  - docs/ja/r-functions.json の新しい関数の説明: `"[ja-todo] <英語の説明>"` (試験は説明があれば通る)。そのあと `node scripts/r-index.mjs --ja > docs/ja/r-functions.md`
  - 手引きなど、ほかの日本語の文書も同じ (英語の版だけ書き、日本語の版は作らずログの「残り」に書く)
  - ログ (日本語) と changelog-lines.md (英語) と最後の報告は今までどおり
- CHANGELOG の行は experiments/w148/<塊>/changelog-lines.md に、Added・Changed・Fixed・Differences に分けて英語で書く

**進め方:**
- 区切り (項目・修正・試験) ごとに手元でコミットし、ログを更新する。長い R の実行の結果は出たらすぐコミットする。途中で止まっても成果が残るようにするためです
- 長い処理は後ろで流す
- 判断が要るところは推奨で進め、ログの「判断待ち」に書く (選んだもの・ほかの案・理由)
- 1 項目が数日の大きさと分かったら、着手せずに「残り」に見込みを書く
- **上限 (ユーザーの決定 2026-12-22):** 塊の全体で**約 2 時間・tool の呼び出し約 150 回**を目安にする。超えそうなら、残った項目は着手せず「残り」に見込みを書いて終える
- ログは短く: 決定・結果・判断待ち・残りだけ (試した手順の細かい説明は書かない)。大きな出力 (実験の JSON・試験の全文) は全部読まず、件数と失敗だけを grep・head で見る
- 別の塊に分けない: この塊の照合 (上の「照合の深さ」) までをこの塊で終える
- 終わったら `git status` で未コミットの変更がないことを確かめる
- 最後の報告は 1 画面に収める: 項目ごとの結末、判断待ち、残り、新しい差異の ID、全体の試験の結果、最後のコミット (短い SHA を `git log --oneline -1` で)
