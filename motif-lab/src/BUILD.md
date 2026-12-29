Rebuild the photoreal bundle (three.js 0.170.0 + esbuild):
  npm i three@0.170.0 esbuild
  npx esbuild photoreal.js --bundle --format=esm --minify --target=es2020 --legal-comments=eof --outfile=../js/photoreal.bundle.js
