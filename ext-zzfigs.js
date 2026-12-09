/* Which teaching card each of the newer diagrams sits on (figs.js draws them). Keys are 'lessonId#step', counting steps from 1.
   A diagram shared by Python and JavaScript appears in both courses, on the matching card. */
var LOOP_FIGMAP = {
  'u2l1#1': 'var-box', 'u2l1#5': 'var-change', 'u3l2#1': 'if-flow', 'u3l3#4': 'elif-ladder', 'u4l1#1': 'for-loop', 'u4l2#1': 'while-loop', 'u5l1#2': 'list-index', 'u6l3#1': 'func-call',
  'u8l1#1': 'dict-keys', 'u10l1#1': 'slice', 'u14l1#1': 'class-objects', 'u16l1#1': 'call-stack', 'u17l2#1': 'binary-search', 'u17l3#1': 'big-o', 'u18l2#1': 'stack-queue',
  'j2l1#1': 'var-box', 'j2l1#5': 'var-change', 'j3l2#1': 'if-flow', 'j3l3#4': 'elif-ladder', 'j4l1#1': 'for-loop', 'j4l2#1': 'while-loop', 'j5l1#2': 'list-index', 'j6l3#1': 'func-call',
  'j8l1#1': 'dict-keys', 'j10l1#1': 'slice', 'j14l1#1': 'class-objects', 'j16l1#1': 'call-stack', 'j17l2#1': 'binary-search', 'j17l3#1': 'big-o', 'j18l2#1': 'stack-queue',
  's1l1#1': 'sql-table', 's3l2#1': 'sql-group', 's5l2#1': 'sql-left-join', 's9l2#1': 'sql-window', 's11l2#1': 'sql-index', 's12l1#1': 'sql-txn', 's16l1#1': 'sql-order', 's17l2#1': 'sql-fk',
  't5l2#2': 'sql-window', 't6l1#1': 'sql-txn', 't6l2#2': 'try-catch', 't7l2#1': 'sql-index',
  'w1l2#3': 'html-tree', 'w2l1#1': 'tag-anatomy', 'w3l1#1': 'css-rule', 'w4l2#2': 'flex-axes', 'w6l2#2': 'specificity', 'w7l2#1': 'grid-lines', 'w8l1#1': 'media-query', 'w10l1#1': 'position-abs',
  'r1l3#1': 'react-tree', 'r2l1#1': 'react-props', 'r3l1#1': 'react-state', 'r5l1#1': 'react-effect', 'r6l1#1': 'react-lift',
  'g1l2#1': 'git-areas', 'g3l2#1': 'git-merge', 'g4l1#1': 'git-remote', 'g7l2#1': 'git-rebase', 'g10l1#1': 'git-reflog', 'g10l2#1': 'git-bisect', 'g11l1#1': 'git-amend', 'g11l2#1': 'git-squash', 'g12l1#1': 'git-fork',
  'n1l2#1': 'next-routes', 'n3l3#1': 'next-sides', 'c1l1#1': 'cf-edge', 'c1l2#1': 'url-parts',
  'x2l2#1': 'xl-refs', 'x4l2#1': 'xl-lookup',
  'x10l2#1': 'xl-spill', 'x11l3#1': 'xl-bands', 'x12l1#3': 'xl-model', 't10l1#1': 'sql-sets', 't11l2#2': 'sql-fk', 't11l3#2': 'sql-merge', 't12l1#2': 'sql-halfopen', 't13l2#1': 'sql-trigger', 't14l1#2': 'sql-json', 't16l1#5': 'sql-inject', 'lx13l1#4': 'sh-regex', 'lx15l2#1': 'sh-streams', 'g14l1#1': 'git-semver', 'g16l1#1': 'git-actions', 'x14l1#2': 'xl-lambda', 'x15l1#1': 'xl-groupby', 'nw14l2#1': 'net-tunnel', 'nw15l1#1': 'net-wg', 'sc14l1#1': 'sec-persist', 'sc15l3#1': 'sec-chain', 'pc14l2#1': 'pc-ups', 'pc15l1#2': 'pc-vram',
  'x1l1#2': 'xl-window', 't1l1#1': 'ssms-window', 'g8l2#1': 'gh-pr',
  'a3l1#1': 'ai-neuron', 'a3l3#1': 'ai-descent', 'a5l1#3': 'ai-xor', 'a5l1#5': 'ai-layers', 'a5l3#3': 'ai-blame', 'a8l1#3': 'ai-attend', 'a8l2#4': 'ai-qkv',
  'a9l2#1': 'ai-bpe', 'a9l3#4': 'ai-window', 'a10l1#2': 'ai-causal', 'a10l2#4': 'ai-block', 'a11l2#4': 'ai-overfit', 'a12l1#2': 'ai-topk', 'a12l3#1': 'ai-rag',
  'r4l1#1': 'react-controlled', 'r7l2#1': 'react-reducer', 'r8l1#1': 'react-context', 'n5l1#1': 'next-layouts', 'n7l1#1': 'next-server-function', 'n10l2#3': 'next-guard', 'n11l1#1': 'next-cache',
  'c3l2#1': 'cf-kv', 'c5l1#6': 'cf-preflight', 'c10l2#2': 'cf-etag', 'c11l2#1': 'cf-session', 'lx3l3#3': 'linux-streams', 'lx7l3#1': 'linux-cron', 'lx8l2#2': 'linux-ssh-keys', 'lx11l1#4': 'linux-symlink',
  'sc3l3#3': 'sec-address', 'sc6l2#1': 'sec-321', 'sc11l1#1': 'sec-keypair', 'sc11l2#1': 'sec-certificate',
  'ts1l1#2': 'ts-erase', 'ts4l1#3': 'ts-narrow', 'ts7l1#1': 'ts-tagged', 'ts8l1#1': 'ts-generic', 'ts11l2#2': 'ts-guard', 'ts9l1#1': 'class-objects', 'ts8l3#1': 'stack-queue',
  'lu1l2#2': 'var-change', 'lu2l1#1': 'if-flow', 'lu2l1#2': 'elif-ladder', 'lu2l2#1': 'for-loop', 'lu2l2#3': 'while-loop', 'lu3l1#2': 'func-call',
  'lu3l2#4': 'lua-scope', 'lu4l1#1': 'lua-list', 'lu4l2#1': 'dict-keys',
  'ts13l1#1': 'ts-mapped', 'lu14l3#1': 'lua-bfs', 'a14l2#1': 'ai-heads', 'a16l2#2': 'ai-agent',
  'r13l1#3': 'react-memo', 'r14l1#2': 'react-boundary', 'r15l2#1': 'react-history',
  'n13l1#2': 'next-stream', 'n13l2#2': 'next-waterfall', 'n16l1#1': 'next-groups',
  'c13l1#1': 'cf-do', 'c15l1#1': 'cf-queue',
  'pc4l2#1': 'win-taskman', 'pc11l3#1': 'win-taskman', 'pc3l3#3': 'uefi-screen', 'sc7l1#5': 'router-devices', 'nw5l2#4': 'router-forward', 'nw9l1#5': 'router-reserve'
};
(function () {
  COURSES.forEach(function (c) {
    c.units.forEach(function (u) { u.lessons.forEach(function (l) { l.steps.forEach(function (s, i) { var f = LOOP_FIGMAP[l.id + '#' + (i + 1)]; if (f && s.t === 'learn' && !s.fig) s.fig = f; }); }); });
  });
})();
