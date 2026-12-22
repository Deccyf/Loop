// The practice PC's PowerShell beside the real thing:  node t_ps_real.js
// psreal.json holds what PowerShell 7.5.5 and PSScriptAnalyzer 1.25.0 said about some 1,200 snippets, right and wrong. For each one that
// can't be read: the first error's name, line, column and message, and whether the prompt would wait for more (>>). For each script: every
// piece of advice. For the last few dozen: what they show when they're run. Where the practice PC gives another answer on purpose (it's Windows PowerShell 5.1, which has no && or ?:, and has more
// aliases than PowerShell on Linux), that answer comes after the real one, so a change to either shows up here.
const W = require('./sim-win.js').ps, REAL = require('./psreal.json');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got) + '\n  want: ' + JSON.stringify(want)); } };
const file = s => '@analyzer\n@text C:\\Users\\Sam\\f.ps1 | ' + s.replace(/\\n/g, '\\\\n').replace(/\n/g, '\\n');
const ask = (s, code) => W.run('Invoke-ScriptAnalyzer .\\f.ps1 | ' + code, { setup: file(s) }).outs.join('\n').trim();
REAL.parse.forEach(r => {
  t('reading: ' + JSON.stringify(r[0]), ask(r[0], 'Where-Object Severity -eq ParseError | ForEach-Object { "$($_.RuleName)|$($_.Line)|$($_.Column)|$($_.Message)" }'), r.length > 3 ? r[3] : r[1]);
  t('>> after: ' + JSON.stringify(r[0]), /^>> /.test(W.run(r[0], {}).screen.split('\n').pop()) ? 1 : 0, r.length > 3 ? r[4] : r[2]);
});
REAL.advice.forEach(r => t('advice: ' + JSON.stringify(r[0]), [...new Set(ask(r[0], 'ForEach-Object { "$($_.RuleName)|$($_.Severity)|$($_.Line)|$($_.Column)|$($_.Message)" }').split('\n').filter(Boolean))].sort(), r[2] || r[1]));
REAL.runs.forEach(r => { const o = W.run('& {\n' + r[0] + '\n} | ForEach-Object { "$_" }', {}); t('running: ' + JSON.stringify(r[0]), o.err && !o.outs.length ? 'ERR ' + o.err.split('\n')[0] : o.outs.join('\n').replace(/\n+$/, ''), r.length > 2 ? r[2] : r[1]); });
console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
