/* A practice Linux machine for the Linux, Networking and Ethical hacking courses: a shell, a filesystem,
   users and permissions, processes, packages, services, and a small pretend network.
   Nothing here touches the real device, and none of it reaches the real internet.
   Kept as parts in src/sim-sh, which join.js puts together, in name order, as sim-sh.js. Make changes in the parts.
   LOOP_SH.run(code, { world, setup }) -> { screen, err, sim, runs }      LOOP_SH.check(step, code, world) -> { ok } or { ok: false, kind, msg } */
var LOOP_SH = (function () {
  'use strict';
