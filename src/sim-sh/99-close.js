  return { run: run, check: check, goal: goal, friendly: friendly, shape: shape, man: function (c) { return MAN[c] || ''; }, sha256: sha256, commands: function () { return keys(CMDS).filter(function (c) { return c !== 'sim'; }); } };
})();
