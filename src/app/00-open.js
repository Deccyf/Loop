/* Loop, the app itself: everything the learner sees and touches.
   Kept as parts in src/app, which join.js puts together, in name order, as app.js. Make changes in the parts. */
(function () {
  'use strict';
  setTimeout(() => { const sp = document.getElementById('splash'); if (sp) sp.remove(); }, 9000);      // the splash never outstays a failed start
