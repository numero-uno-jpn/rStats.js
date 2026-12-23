# sh bundle.sh out.mjs : every entry of the source in one bundle; run from the root of the worktree
(for f in src/index.ts src/entries/*.ts; do echo "export * from './$f';"; done) | fnm exec --using=v24.19.0 -- npx esbuild --bundle --format=esm --loader=ts --outfile=$1 --log-level=error
