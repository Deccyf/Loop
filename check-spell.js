/* Looks for American spellings and wording. The app is written in British English.
     node check-spell.js           every lesson, every screen: prints what it finds, and exits 1 if anything isn't on the allowed list
     node check-spell.js --all     also prints the finds that are allowed (words that belong to a language, such as the CSS property `color`)
   Lessons: every piece of text in the course data is read. In prose, words inside code marks are skipped, since code is spelt the way its
   language spells it. In code (examples, model answers, starters, data), a find is allowed only when it's one of the language's own words.
   Screens: every string in the app's own source is read the same way. */
const fs = require('fs'), vm = require('vm'), dir = __dirname + '/';
const ALL = process.argv.indexOf('--all') > 0;
/* American spellings. Each entry is a pattern and what to write instead. */
const IZE_OK = /^(size|sizes|sized|sizing|resize|resizes|resized|resizing|oversized|undersized|downsize|capsize|prize|prizes|prized|seize|seized|seizes|seizing|maize|outsize)$|[a-z]Siz(e|es|ed|ing)$|(font|page|text|file|step|grid|box|icon|batch|cache|block|word|half|full|bite|mid|pint|king|life)siz(e|es|ed|ing)$/;
const RULES = [
  [/\b(colou?r(?:s|ed|ing|ful)?)\b/gi, w => /colour/i.test(w) ? null : w.replace(/olor/i, m => m[0] + 'lour')],
  [/\b(favor(?:s|ed|ing|ite|ites|able)?|behavior(?:s|al)?|flavor(?:s|ed)?|honor(?:s|ed)?|humor|labor|neighbor(?:s|ing|hood)?|rumor(?:s)?|harbor(?:s)?|endeavor|savor|vapor|odor|armor|parlor|rigor|vigor|tumor|clamor|glamor|candor|valor|fervor)\b/gi, w => w.replace(/or(?=s|ed|ing|ite|ites|able|al|hood|$)/i, 'our')],
  [/\b([a-z]{3,}(?:iz(?:e|es|ed|ing|er|ers|ation|ations)|yz(?:e|es|ed|ing)))\b/gi, w => IZE_OK.test(w) || IZE_OK.test(w.toLowerCase()) ? null : w.replace(/iz(?=e|ed|es|ing|er|ation)/i, 'is').replace(/yz(?=e|ed|es|ing)/i, 'ys')],
  [/\b(center(?:s|ed|ing)?|liter(?:s)?|theater(?:s)?|fiber(?:s)?|caliber|somber|meager|luster|specter)\b/gi, w => w.replace(/er(?=s$|ed$|ing$|$)/i, 're').replace(/reed$/i, 'red').replace(/reing$/i, 'ring')],
  [/\b(catalog(?:s|ed|ing)?|analog|dialog(?:s)?|monolog|prolog)\b/g, w => w.replace(/log/, 'logue')],
  [/\b(defense|offense|pretense|licenses)\b/gi, w => w.replace(/se(s?)$/i, 'ce$1')],
  [/\b(cancel(?:ed|ing)|travel(?:ed|ing|er|ers)|label(?:ed|ing)|model(?:ed|ing)|signal(?:ed|ing)|level(?:ed|ing)|total(?:ed|ing)|dial(?:ed|ing)|fuel(?:ed|ing)|tunnel(?:ed|ing)|channel(?:ed|ing)|panel(?:ed|ing)|equal(?:ed|ing)|initial(?:ed|ing)|pencil(?:ed|ing)|marvel(?:ed|ing|ous)|counsel(?:or|ors|ed|ing)|jewel(?:er|ry)|quarrel(?:ed|ing)|shovel(?:ed|ing)|unravel(?:ed|ing)|rival(?:ed|ing)|funnel(?:ed|ing)|swivel(?:ed|ing))\b/gi, w => w.replace(/l(?=ed|ing|er|ers|or|ors|ous|ry)/i, 'll').replace(/llry$/i, 'llery')],
  [/\b(fulfill(?:s|ment)?|enroll(?:s|ment)?|skillful(?:ly)?|willful(?:ly)?|installment(?:s)?|distill|instill|enthrall|appall)\b/gi, w => w.replace(/ll(?=s$|ment|ful|$)/i, 'l').replace(/^insta?l(?=ment)/i, 'instal')],
  [/\b(gray(?:s|ed|ish)?|gotten|aluminum|airplane(?:s)?|skeptic(?:al|s)?|maneuver(?:s|ed)?|pajamas|cozy|plow(?:s|ed)?|mold(?:s|ed|y)?|smolder|acknowledgment(?:s)?|practicing|mom|zip ?codes?|sidewalk(?:s)?|cell ?phones?|vacation(?:s)?|elevator(?:s)?|apartment(?:s)?|soccer|candy|gasoline|faucet(?:s)?|trash ?can(?:s)?|parenthes[ie]s|fall semester|freshman|oftentimes|anyplace|someplace|toward|afterward|license plate)\b/gi,
    w => ({ gray: 'grey', gotten: 'got', aluminum: 'aluminium', practicing: 'practising', math: 'maths', toward: 'towards', afterward: 'afterwards', parentheses: 'brackets', parenthesis: 'bracket' }[w.toLowerCase()] || '(the British word)')],
  [/\b(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2})(?:st|nd|rd|th)?\b(?!:)/g, w => 'day first: ' + w.replace(/^(\w+) (\d+).*/, '$2 $1')],
  [/(?<![.\w])math(?![.\w(])/g, w => 'maths'],
  [/\bto practice\b|\bpractice (?:it|this|that|them|these|those|your|with|every|each|a little|more|until|on your)\b/gi, w => w.replace(/practice/i, 'practise')]
];
/* Words that are code, not prose: the names a language or a tool gives its own things. */
const CODE_OK = /^(color|colors|center|centered|normalize|capitalize|initialize|initialized|authorization|authorize|authorized|unauthorized|serialize|serialized|deserialize|sanitize|sanitized|tokenize|optimize|optimized|organization|organizations|localize|finalize|memoize|memoized|synchronize|synchronized|summarize|customize|analyze|license|catalog|dialog|gray|math|canceled|labeled|modeled|fiber|meter|prioritize|randomize|visualize|minimize|maximize|maximized|minimized|realize|recognize|recognized|utilize|standardize|categorize|itemize|alphabetize|personalize|specialize|stabilize|emphasize|centralize|generalize|digitize|modernize|criticize|apologize|vectorize|parameterize|parameterized|normalized|capitalized|pluralize|humanize|rasterize|virtualize|containerize|localized|internationalization|localization|serialization|initialization|normalization|optimization|authorization|organization|visualization|tokenization|customization|synchronization|parenthesized|favorites|favorite|behavior|toward|neighbors|neighbor)$/i;
/* What real tools print, word for word. The practice terminal and the practice SQL Server say what the real ones say, American spelling and all.
   Catalyst Center is a product's name. The last two are a figure's description of the CSS on screen, where `color` is the property being pointed at. */
const TOOL_SAYS = ['Catalyst Center', 'Initialized empty Git repository', 'i.e. generalization of SUB', 'Reinitialized existing Git repository', 'unrecognized argument', 'unrecognized option', 'Line unrecognized', '404 Not Found</h1>', 'is not a recognized', 'curly brackets holding color', 'color is labelled property'];
const finds = [];
function scan(text, where, kind) {                         // kind: 'prose' (code marks are skipped) or 'code' (the language's own words are allowed)
  if (typeof text !== 'string' || !text) return;
  const t = (kind !== 'code' ? text.replace(/`[^`]*`/g, m => ' '.repeat(m.length)) : text).replace(/https?:\/\/[^\s"'<>)]+/g, m => ' '.repeat(m.length));      // a web address is spelt as its owner spells it
  RULES.forEach(rule => {
    rule[0].lastIndex = 0; let m;
    while ((m = rule[0].exec(t))) {
      const w = m[0], fix = rule[1](w);
      if (fix === null || fix === w) continue;
      const at = m.index, ctx = text.slice(Math.max(0, at - 40), at + w.length + 30).replace(/\s+/g, ' ');
      finds.push({ where: where, kind: kind, word: w, fix: fix, ctx: ctx, ok: false, before: t.charAt(at - 1), after: t.charAt(at + w.length) });
    }
  });
}
/* ── the lessons ── */
const c = { console, window: {}, setTimeout, clearTimeout, Promise, URL, URLSearchParams }; c.self = c; c.globalThis = c; vm.createContext(c);
['logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].concat(require('./course-files.js')(dir)).forEach(f => vm.runInContext(fs.readFileSync(dir + f, 'utf8'), c, { filename: f }));
const courses = vm.runInContext('COURSES', c);
const PROSE = /^(q|md|h|why|hint|nudge|msg|tip|goalNote|note|blurb|title|says|name|alt|items|opts|must|mustNot|text|label|intro|done|goal|say|first|early|go|far|win|miss|caption|sub|lead|head|desc|help|ask|story)$/;
const walk = (v, key, where, depth) => {
  if (depth > 14 || v === null || v === undefined) return;
  if (typeof v === 'string') scan(v, where + ' ' + key, PROSE.test(key) && !(key === 'opts' && /#\d+ blank$/.test(where)) ? 'prose' : 'code');
  else if (Array.isArray(v)) v.forEach(x => walk(x, key, where, depth + 1));
  else if (typeof v === 'object' && !(v instanceof RegExp)) Object.keys(v).forEach(k => { if (k === 'course' || k === 'unit' || k === 'levels' || k === 'level') return; walk(v[k], /^\d+$/.test(k) ? key : k, where, depth + 1); });
};
const seenLesson = {};
courses.forEach(C => {
  walk(C.name, 'name', C.id, 0); walk(C.says, 'says', C.id, 0);
  Object.keys(C).forEach(k => { if (!/^(units|lessons|levels|id|lang|name|says)$/.test(k)) walk(C[k], k, C.id + ' (course)', 0); });
  C.units.forEach(u => { walk(u.title, 'title', u.id, 0); Object.keys(u).forEach(k => { if (!/^(lessons|title|id|course|level)$/.test(k)) walk(u[k], k, u.id + ' (unit)', 0); });
    u.lessons.forEach(l => { if (seenLesson[l.id]) return; seenLesson[l.id] = 1; Object.keys(l).forEach(k => { if (k !== 'steps' && k !== 'unit' && k !== 'course' && k !== 'id') walk(l[k], k, l.id, 0); }); l.steps.forEach((s, i) => walk(s, 'step', l.id + '#' + (i + 1) + ' ' + s.t, 0)); }); });
});
/* the tables beside the lessons: nudges, Blink's lines, figures, projects and anything else the course files leave as LOOP_ globals */
Object.keys(c).filter(k => /^LOOP_/.test(k)).forEach(k => walk(c[k], k === 'LOOP_NUDGE' ? 'nudge' : k === 'LOOP_BLINK' ? 'say' : 'text', k, 0));
/* ── the screens: every string in the app's own source ── */
const SRC = ['logic.js', 'sim-pc.js', 'sim-cw.js', 'figs.js', 'index.src.html', 'template.html', 'shell.html'].filter(f => fs.existsSync(dir + f))
  .concat(['src/app', 'src/core', 'src/sim-sh'].reduce((a, d) => a.concat(fs.readdirSync(dir + d).filter(f => /\.js$/.test(f)).sort().map(f => d + '/' + f)), []));
SRC.forEach(f => {
  const src = fs.readFileSync(dir + f, 'utf8');
  if (/\.html$/.test(f)) { scan(src.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' '), f, 'prose'); return; }
  const re = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g; let m;
  while ((m = re.exec(src))) {
    const s = m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3];
    if (s.length < 4 || !/[a-z]{3,} [a-z]{2,}/i.test(s)) continue;                    // only strings that read as words: a sentence, a label of two words or more
    scan(s, f + ':' + src.slice(0, m.index).split('\n').length, 'screen');
  }
});
/* ── what's allowed ── */
finds.forEach(x => {
  const w = x.word.toLowerCase();
  if (x.kind === 'code' && CODE_OK.test(w)) x.ok = true;                                // a language's own word, inside code
  // in the app's own source a string can hold markup, CSS or JavaScript: a language's word is allowed where it touches code punctuation
  if (x.kind === 'screen' && (CODE_OK.test(w) || /^autocapitalize$/.test(w)) && (/[-.:{;="(]/.test(x.before) || /[-:=(;"]/.test(x.after))) x.ok = true;
  if (TOOL_SAYS.some(p => x.ctx.indexOf(p) >= 0)) x.ok = true;                          // the real tool's own words, copied faithfully
  if (/^(January|February|March|April|May|June|July|August|September|October|November|December) \d/.test(x.word) && x.kind === 'code') x.ok = true;   // dates in data and output are checked by eye, below
});
const bad = finds.filter(x => !x.ok), fine = finds.filter(x => x.ok);
const show = list => { const by = {}; list.forEach(x => { const k = x.word.toLowerCase() + ' -> ' + x.fix; (by[k] = by[k] || []).push(x); }); Object.keys(by).sort().forEach(k => { console.log('\n' + k + '   (' + by[k].length + ')'); by[k].slice(0, ALL ? 400 : 12).forEach(x => console.log('   ' + x.where + ' [' + x.kind + ']: …' + x.ctx + '…')); if (!ALL && by[k].length > 12) console.log('   … and ' + (by[k].length - 12) + ' more'); }); };
if (ALL && fine.length) { console.log('── allowed: the language’s own words, in code ──'); show(fine); console.log(''); }
if (bad.length) { console.log('── to put right ──'); show(bad); }
console.log('\nspelling: ' + Object.keys(seenLesson).length + ' lessons and ' + SRC.length + ' source files read, ' + fine.length + ' allowed as code, ' + bad.length + ' to put right');
process.exit(bad.length ? 1 : 0);
