# sh bundle.sh OUT: bundles the time series entry for the scripts here (run with TS=OUT node <script>.mjs)
cd "$(dirname "$0")/../../.." && node_modules/.bin/esbuild src/entries/timeseries.ts --bundle --format=esm --platform=node --outfile="$1" --log-level=error
