# ファジングの種類を手元で判定する道具

作業用のフォルダー `T` (scratchpad など) を渡して使う。`rstats-fuzz` は `/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz`。

```sh
export T=<scratchpad>/m; D=experiments/fuzz-data-again/tools
sh $D/bundle.sh                              # 今の src から $T/next.mjs を作る (直すたびに)
sh $D/one.sh 'clm#2400000123'                # 1 例を R と rStats.js で流す。全体は $T/clm-2400000123.txt
xargs -P 5 -n 1 sh $D/one.sh < ids           # 並列 (1 例 15 秒ほど。1 回 25 例までに分ける)
node $D/show.mjs 'clm#2400000123'            # データと R の呼び出し
node $D/js.mjs 'clm#2400000123'              # rStats.js の答え ($T/next.mjs)。OLD=<別の bundle> で並べて比べる
node scripts/r-experiment-check.mjs $T/x.R && sh $D/r.sh x     # 自分で書いた R を流す ($T/x.R → $T/x.out)。検査を必ず先に
(cd ../rstats-fuzz の場所; bash ops/nucbox.sh < $D/new.sh)     # 台帳に載っていない種類 (読むだけ)
(cd 同上; bash ops/nucbox.sh < $D/open.sh)                     # 台帳で open・fault の種類と、今の運転の例 (読むだけ)
(cd 同上; bash ops/send.sh < $D/new.sh)                        # コミットした台帳を nucbox へ送る (承認不要)
```

種の最後の `p` は「ふつうのデータ」の例。`one.sh` で違いが出ない例は、直し済みか、機械による差。
