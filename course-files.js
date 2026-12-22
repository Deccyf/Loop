/* The lesson source files, in the order the build joins them. Every script that loads the lessons asks here,
   so a new course file is added in one place.
     require('./course-files.js')(dir)                       figs, the courses, then every ext-*.js in alphabetical order
     require('./course-files.js')(dir, { photos: true })     with photos.js as well (large: only the build needs the pictures)
     require('./course-files.js')(dir, { skip: 'ext-x.js' }) without one of the ext files
   ext-*.js files add levels, builds and extras to the courses, which is why they run after the courses themselves. */
const fs = require('fs');
const COURSES = ['course-linux.js', 'course-net.js', 'course-sec.js', 'course-pc.js', 'course-ai.js', 'course-ts.js', 'course-lua.js', 'course-rs.js', 'course-it.js', 'course-ps.js', 'course-cw.js', 'course-el.js', 'courses.all.js'];
module.exports = (dir, opts) => {
  const o = opts || {};
  const ext = fs.readdirSync(dir).filter(f => /^ext-.*\.js$/.test(f) && f !== o.skip).sort();
  return ['figs.js'].concat(o.photos && fs.existsSync(dir + '/photos.js') ? ['photos.js'] : [], COURSES, ext);
};
module.exports.COURSES = COURSES;
/* The same files run in a fresh context, for scripts that only read the lessons.
   Returns the context, with ALL set to the app's own list of courses (COURSES, in courses.all.js). */
module.exports.load = (dir, opts) => {
  const vm = require('vm'), ctx = { console }; vm.createContext(ctx);
  const src = module.exports(dir, opts).map(f => fs.readFileSync(dir + '/' + f, 'utf8')).join('\n');
  vm.runInContext('var LOOP_SH={},LOOP_PC={};' + src + ';globalThis.ALL=COURSES', ctx);
  return ctx;
};
