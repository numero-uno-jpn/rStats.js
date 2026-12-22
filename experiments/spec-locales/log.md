# spec-locales の記録 (2026-12-23)

## 決定
- 置き場所は spec/rstats-cs/locales/{en,<言語>}/<分野>.json と terms/。訳は en の hash と source を持つ。
- ID は overload を省く (英文が overload で違う 118 組だけ番号つき)。
- 移した訳の source はすべて machine (人が 1 件ずつ確かめた記録がない)。
- {@link} の置き換えと用語の置き換えは、適用した後の文を仕様に置く。
- 契約と ui-api-metadata.json は英語だけにした (訳は ID で引く)。
- 段階 3 で、help の先頭の "- " (@param の区切り) を英語と全訳から除いた (284 件)。

## 比較 (公開中の rstats-ui 0.4.0、d82a9fc)
- 段階 1 と 2: 8 言語とも 14,133 件で差 0。違う欄は ref・commit、locales/index の source と ja の machineTranslated、metadata/index の bytes。
- 段階 3 の後の差 (件): en・es・fr・pt-BR 334 ("- " だけ)、ja 806、zh-Hans 394、ko 384、de 372。欠け 0。

## 段階 3 の件数 (仕様の項目、changes-<言語>.tsv。"- " だけの変更は数えるだけ)
- ja 694、zh-Hans 44、ko 43、de 32、es・fr・pt-BR・en 0。
- 道具: fix.mjs (一度だけ実行)、ja-labels.json、ja-help-unified.json、changes.mjs。

## 判断待ち
- ja の訳を人が確かめたとみなせるなら source を reviewed にする (今は machine)。
- rstats-ui の見本アプリ自身の文 (examples/ui-generated-app/sample-texts.ts) は en と ja だけ。フォームの文ではないので触っていない。

## 残り
- 意味の確認は語を絞った拾い出しで、全件の通読ではない。特に help と es・pt-BR は読み切っていない。
- ja の help は英文が同じものだけそろえた。文末 (です・ます と常体) の混在は残る。
- rstats-ui の locales/ の header は ref dev/spec-locales。公開の時はタグから作り直す。
- rstats-ui の試験は一時の複製で npm ci して流した (worktree の node_modules は rstats 1.46.0)。
