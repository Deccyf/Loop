/* Assembles Loop from its sources:
     /mnt/user-data/outputs/loop.html       the version published inside Claude (engines from a CDN)
     /mnt/user-data/outputs/loop-app/       the installable version (everything in the folder, works offline)
     test.html, test_csp1.html, test_csp2.html   local copies for the test scripts
   The three largest scripts (app.js, core.js, sim-sh.js) are joined from the parts in src/ first: change the parts.
   Run: node build.js            (add --check to compare against what is already in outputs, without writing) */
const fs = require('fs'), crypto = require('crypto'), path = require('path');
const rd = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
// inside Claude the build writes to its outputs folder; anywhere else (a computer of your own, or GitHub's build) to dist/ here
const OUT = process.env.LOOP_OUT || (fs.existsSync('/mnt/user-data/outputs') ? '/mnt/user-data/outputs' : path.join(__dirname, 'dist')), CHECK = process.argv.includes('--check');
if (!CHECK) fs.mkdirSync(OUT, { recursive: true });
const CDN = 'https://cdn.jsdelivr.net/npm/';
// where GitHub Pages serves the installable version: link previews (WhatsApp, iMessage, Slack) need the picture's full address
const SITE = process.env.LOOP_SITE || 'https://deccyf.github.io/Loop/';
const SHARE = 'Learn to code, a few minutes a day. 21 courses, from Python and the web to Linux, networks, PCs and electronics.';
// the three largest scripts are kept as parts in src/ and joined here (see join.js)
if (!CHECK) require('./join.js')();
// which teaching card each task leans on is worked out afresh on every build, so that it can't drift from the lessons
if (!CHECK) require('child_process').execFileSync(process.execPath, [__dirname + '/gen_back.js'], { stdio: 'ignore' });
// the lessons: one list of files, shared with every script that reads them (course-files.js)
const COURSE_SRC = require('./course-files.js')(__dirname, { photos: true }).map(rd).join('\n');
// Lua's engine (Fengari, 200 KB) is in the page. TypeScript's type stripper and standard types are in the page; the compiler itself is fetched when first used (engines/README.md)
const CORE_SRC = rd('engines/fengari.min.js') + '\n' + rd('logic.js') + '\n' + rd('sim-sh.js') + '\n' + rd('sim-pc.js') + '\n' + rd('sim-rs.js') + '\n' + rd('sim-win.js') + '\n' + rd('sim-cw.js') + '\n' + rd('core.js') + '\nvar LOOP_TS_LIB = ' + JSON.stringify(rd('engines/ts-lib.d.ts')) + ';\n' + rd('engines/ts-blank.js');

function build(mode) {
  const local = mode !== 'web', pwa = mode === 'pwa';
  const font = pwa ? '<style>@font-face{font-family:"Recursive";src:url("vendor/recursive.woff2") format("woff2-variations");font-weight:300 1000;font-display:swap;}</style>'
    : local ? '<style>@font-face{font-family:"Recursive";src:url("vendor/recursive.woff2") format("woff2-variations");font-weight:300 1000;}</style>'
    : '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Recursive:wght,CASL,MONO@300..1000,0..1,0..1&display=swap" rel="stylesheet">';
  // the installable version gets a manifest, icons and the tags phones look for
  const head = pwa ? '<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#F2F3FA" media="(prefers-color-scheme: light)">\n<meta name="theme-color" content="#14162A" media="(prefers-color-scheme: dark)">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="Loop">\n<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n<link rel="icon" type="image/png" href="icons/favicon.png">\n' +
    // a link to Loop shared in a chat shows the card in icons/share.jpg (docs/gallery-card.png, at 1200 by 630)
    '<meta property="og:type" content="website">\n<meta property="og:site_name" content="Loop">\n<meta property="og:title" content="Loop: learn to code">\n' +
    '<meta property="og:description" content="' + SHARE + '">\n<meta property="og:url" content="' + SITE + '">\n<meta property="og:image" content="' + SITE + 'icons/share.jpg">\n' +
    '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="Loop: Blink, the yellow mascot, beside two phones showing the app">\n' +
    '<meta name="twitter:card" content="summary_large_image">\n'
    // inside Claude, the gallery shows thumb.jpg, published beside the page (the same picture)
    : mode === 'web' ? '<link rel="artifact-thumbnail" href="thumb.jpg">\n' : '';
  const base = local ? 'vendor/' : CDN + 'skulpt@1.2.0/dist/';
  const sqlUrl = local ? 'vendor/sql-asm.js' : CDN + 'sql.js@1.10.3/dist/sql-asm.js';
  const tsUrl = local ? 'vendor/typescript.min.js' : CDN + 'typescript@6.0.3/lib/typescript.js';
  // React and its compiler are fetched only when a React or Next.js lesson is opened
  const reactUrls = local ? ['vendor/react.production.min.js', 'vendor/react-dom.production.min.js', 'vendor/babel.min.js']
    : [CDN + 'react@18.3.1/umd/react.production.min.js', CDN + 'react-dom@18.3.1/umd/react-dom.production.min.js', CDN + '@babel/standalone@7.26.4/babel.min.js'];
  let h = rd('index.src.html');
  const put = (mark, text) => { if (!h.includes(mark)) throw new Error('missing ' + mark); h = h.split(mark).join(text.replace(/<\/script/gi, '<\\/script')); };
  h = h.replace('<!--FONT-->', head + font).replace('<!--SKULPT-->', '<script defer src="' + base + 'skulpt.min.js"></script>\n<script defer src="' + base + 'skulpt-stdlib.js"></script>\n');
  put('/*CSS*/', rd('style.css'));
  put('/*COURSE*/', '\n' + (pwa ? 'var LOOP_PWA = true;\n' : '') + 'var LOOP_SQL_URL = ' + JSON.stringify(sqlUrl) + ';\nvar LOOP_TS_URL = ' + JSON.stringify(tsUrl) + ';\nvar LOOP_REACT_URLS = ' + JSON.stringify(reactUrls) + ';\n' + COURSE_SRC);
  put('/*CORE*/', CORE_SRC); put('/*APP*/', rd('app.js')); put('/*SVAL*/', rd('sval.patched.js'));
  // Claude refuses a page that holds a literal replacement character (U+FFFD): a lesson that shows one writes it as \uFFFD in its string
  const ff = h.indexOf('\uFFFD');
  if (ff >= 0) throw new Error('a replacement character (U+FFFD) is in the page, near: ' + h.slice(Math.max(0, ff - 80), ff + 20).replace(/\s+/g, ' ') + '. Write it as \\uFFFD in its string.');
  return h;
}
const same = (file, text) => { const ok = fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text; console.log((ok ? 'identical: ' : 'DIFFERENT: ') + file); return ok; };

// 1. local test builds, and variants that imitate strict hosting: no eval; and no eval plus no injected scripts (hash-locked)
const t = build('test');
fs.writeFileSync(__dirname + '/test.html', t);
const meta = csp => t.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="' + csp + '">');
fs.writeFileSync(__dirname + '/test_csp1.html', meta("script-src 'unsafe-inline' file:"));
const hashes = [...t.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => "'sha256-" + crypto.createHash('sha256').update(m[1], 'utf8').digest('base64') + "'");
fs.writeFileSync(__dirname + '/test_csp2.html', meta('script-src ' + hashes.join(' ') + ' file:'));

// 2. the version published inside Claude
const web = build('web');
if (CHECK) same(OUT + '/loop.html', web); else { fs.writeFileSync(OUT + '/loop.html', web); console.log('built', Buffer.byteLength(web), 'bytes'); }

// 3. the installable version: a folder to upload to any web host
const page = build('pwa'), app = OUT + '/loop-app';
if (CHECK) same(app + '/index.html', page);
else {
  fs.rmSync(app, { recursive: true, force: true });
  fs.mkdirSync(app + '/vendor', { recursive: true }); fs.mkdirSync(app + '/icons', { recursive: true });
  fs.writeFileSync(app + '/index.html', page);
  for (const d of ['vendor', 'icons']) fs.readdirSync(__dirname + '/' + d).forEach(f => fs.copyFileSync(__dirname + '/' + d + '/' + f, app + '/' + d + '/' + f));
  fs.copyFileSync(__dirname + '/pwa/manifest.webmanifest', app + '/manifest.webmanifest');
  fs.copyFileSync(__dirname + '/pwa/README.txt', app + '/README.txt');
  // the worker's version changes whenever anything it stores changes, which is what tells phones to update
  const hash = crypto.createHash('sha1'); hash.update(page);
  fs.readdirSync(__dirname + '/vendor').sort().forEach(f => hash.update(f + fs.statSync(__dirname + '/vendor/' + f).size));
  fs.writeFileSync(app + '/sw.js', rd('pwa/sw.src.js').replace('__VERSION__', hash.digest('hex').slice(0, 10)));
  const size = d => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(d + '/' + e.name) : fs.statSync(d + '/' + e.name).size), 0);
  console.log('built the installable version:', (size(app) / 1048576).toFixed(1), 'MB');
}
