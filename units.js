// Lists a course's units and lessons:  node units.js python js sql web [first-unit last-unit]
const ctx = require('./course-files.js').load(__dirname);
const args = process.argv.slice(2), nums = args.filter(a => /^\d+$/.test(a)).map(Number), ids = args.filter(a => !/^\d+$/.test(a));
for (const c of ctx.ALL) if (ids.indexOf(c.id) >= 0) { console.log('===== ' + c.id + ' (' + c.lang + ')'); c.units.forEach((u, i) => { if (nums.length && (i + 1 < nums[0] || i + 1 > nums[1])) return; console.log((i + 1) + '. ' + u.title + ' :: ' + u.lessons.map(l => l.id + ' ' + l.title).join(' | ')); }); }
