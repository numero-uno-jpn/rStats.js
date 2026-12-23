# sh bundle.sh OUT: bundles the whole library for the scripts here (run with NEW=OUT node <script>.mjs)
cd "$(dirname "$0")/../../.." && node_modules/.bin/esbuild src/index.ts --bundle --format=esm --platform=node --outfile="$1" --log-level=error
