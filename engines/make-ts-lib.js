// Joins the ES2022 lib files into one, without comments or reference lines, plus Loop's own console and timers.
const TSDIR = process.argv[2]; if (!TSDIR) { console.log("usage: node engines/make-ts-lib.js path/to/node_modules/typescript"); process.exit(1); }
const ts = require(TSDIR), fs = require("fs"), dir = TSDIR + "/lib/";
const seen = new Set(), order = [];
(function add(name) {
  if (seen.has(name)) return; seen.add(name);
  const text = fs.readFileSync(dir + 'lib.' + name + '.d.ts', 'utf8');
  for (const m of text.matchAll(/\/\/\/\s*<reference lib="([^"]+)"\s*\/>/g)) add(m[1]);
  order.push(name);
})('es2022');
const printer = ts.createPrinter({ removeComments: true });
let out = '';
for (const n of order) {
  const t = fs.readFileSync(dir + 'lib.' + n + '.d.ts', 'utf8').replace(/\/\/\/\s*<reference[^\n]*\n/g, '');
  out += printer.printFile(ts.createSourceFile(n, t, ts.ScriptTarget.ES2022, false, ts.ScriptKind.TS)) + '\n';
}
out += `declare var console: { log(...data: any[]): void; info(...data: any[]): void; warn(...data: any[]): void; error(...data: any[]): void; debug(...data: any[]): void; };
declare function setTimeout(handler: (...args: any[]) => void, timeout?: number, ...args: any[]): number;
declare function clearTimeout(id: number | undefined): void;
declare function setInterval(handler: (...args: any[]) => void, timeout?: number, ...args: any[]): number;
declare function clearInterval(id: number | undefined): void;
declare function prompt(message?: string): string | null;
`;
fs.writeFileSync(__dirname + "/ts-lib.d.ts", out);
console.log(order.join(' '), out.length);
