#!/bin/sh
# Bakes the movements (on all cores) and bundles the viewer. ONLY=id,id* bakes some of them.
cd "$(dirname "$0")" && npx esbuild bake.ts --bundle --platform=node --format=esm --outfile=out/bake.mjs --log-level=error || exit 1
N=$(nproc); i=0
while [ $i -lt $N ]; do SHARD=$i/$N node out/bake.mjs & i=$((i+1)); done; wait
MERGE=1 SHARD=0/$N node out/bake.mjs && npx esbuild view3d.ts --bundle --minify --format=iife --global-name=View3D --target=safari15 --outfile=out/view3d.js --log-level=error && ls -la out/view3d.js | awk '{print $5}'
