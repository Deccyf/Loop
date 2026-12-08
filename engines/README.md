# Engines that are not on a CDN

The TypeScript course needs three things besides the JavaScript runner, and the Lua course needs one.

| File | What it is | Where it goes |
| --- | --- | --- |
| `vendor/typescript.min.js` | The TypeScript compiler, version 6.0.3, the last one written in JavaScript (version 7 is a native program). Shrunk with terser. Apache License 2.0 | The installable version keeps it in `vendor/`. The page published in Claude fetches the same version from jsDelivr the first time TypeScript is used |
| `engines/ts-blank.js` | ts-blank-space 0.10.1 (Bloomberg, Apache License 2.0), joined into one script that uses the page's `ts`. It swaps every type for spaces, so the JavaScript that runs is on the same lines as what was typed | Inlined into the page by `build.js` |
| `engines/ts-lib.d.ts` | The standard ES2022 types, joined into one file without comments, plus Loop's `console`, timers and `prompt` | Inlined into the page as `LOOP_TS_LIB` |
| `engines/fengari.min.js` | Fengari 0.1.5 (MIT), Lua 5.3 written in JavaScript, with sprintf-js 1.1.3 (BSD-3-Clause), bundled for the browser with esbuild 0.24.2. The licences are at the top of the file. Its whole numbers are 32-bit, where real Lua's are 64-bit | Inlined into the page, ahead of `core.js`, by `build.js` (200 KB) |

To remake `ts-lib.d.ts` after changing TypeScript's version: install that version with npm in a scratch folder, then run
`node engines/make-ts-lib.js path/to/node_modules/typescript`.
To remake `vendor/typescript.min.js`: `npx terser node_modules/typescript/lib/typescript.js --compress --mangle --comments '/^!/' -o vendor/typescript.min.js`.

To remake `fengari.min.js`: in a scratch folder, `npm install fengari@0.1.5 esbuild@0.24.2`, make `entry.js` holding `module.exports = require('fengari');`, then
`npx esbuild entry.js --bundle --platform=browser --format=iife --global-name=fengari --minify --define:process.env.FENGARICONF=undefined --external:fs --external:tmp --external:child_process --external:path --external:os --external:readline-sync --target=es2017 --legal-comments=none --outfile=fengari.min.js`,
and put the two licence texts back at the top. Fengari's Node-only parts (files, the terminal) sit behind `typeof process` checks, so the
browser never reaches the modules left out. `src/core/11-lua.js` runs it: print and a small `io` of Loop's own, `pairs` and `next` that
visit a list in order (Fengari's tables made with `{ }` keep their list backwards), a count hook that stops a program after a few seconds,
and a line hook for the step-through viewer.
