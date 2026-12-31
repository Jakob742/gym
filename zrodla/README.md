# Źródła aplikacji

- `src/app.html`, `src/sw.js`, `src/seed.json`: aplikacja przed złożeniem. `python3 build.py` składa ją do `app/` (potrzebuje też `app/fonts` i ikon z głównego folderu).
- `anim/`: ruchy ćwiczeń (`moves/*.ts`), wyliczanie póz (`core.ts`, `bake.ts`) i odtwarzacz (`view3d.ts`).
  1. `npm install` w `anim/`,
  2. pliki `human-muscle-rig.json` i `human-muscle-rig.meshopt.glb` (wydanie 1.2.0) z https://github.com/robin38n/human-muscle-rig do `anim/model/`,
  3. `mkdir -p out shots && node skin.mjs && ./build.sh && node thumbs.mjs && node body.mjs`.
