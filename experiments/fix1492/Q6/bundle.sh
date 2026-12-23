# sh bundle.sh OUT: arima, autoArima, loess in one file, for the scripts here
cd "$(dirname "$0")/../../.." && printf 'export * from "%s/src/entries/timeseries.ts"; export * from "%s/src/entries/smoothing.ts";' "$PWD" "$PWD" | node_modules/.bin/esbuild --bundle --format=esm --platform=node --outfile="$1" --log-level=error
