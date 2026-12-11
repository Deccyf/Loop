/* Cloudflare, Level 5, Expert (units 17 to 20): D1 at scale (indexes and query plans, upserts, RETURNING, a batch that reads its own
   writes), caching at the edge (Workers Cache in front of the Worker, stale-while-revalidate, Cache-Tag and purging, and the Cache API
   for one part of a personal answer), real time (WebSockets ended in a Durable Object, hibernation and attachments), and running in
   production (environments, gradual deployments, structured logs, the Rate Limiting binding, several Cron Triggers in one Worker).
   The practice runtime gained Workers Cache (`cache: true`, with Cf-Cache-Status, Age, Cache-Tag and ctx.cache.purge), the Cache API
   (caches.default and caches.open), WebSockets (request lines `open NAME /path`, `send NAME text` and `close NAME`; what each client
   receives is shown, and compared), the Rate Limiting binding (`limits: { NAME: { limit, period } }`) and `logs: true`, which makes
   the console part of the answer.
   Facts checked against Cloudflare's documentation (the source of developers.cloudflare.com) on 9 December 2026: D1 indexes,
   EXPLAIN QUERY PLAN and the result object; Workers Cache (Wrangler 4.69.0 or later; keys, bypass rules, heuristic freshness,
   stale-while-revalidate, Cache-Tag and purge); the Cache API (local to one data centre); the Durable Objects WebSocket Hibernation
   API and object lifecycle (hibernation after 10 seconds idle); Wrangler environments and secrets; gradual deployments and rollbacks;
   Workers Logs; the Rate Limiting binding (period 10 or 60). Error messages are workerd's own. */
var C5_IMP = `import { DurableObject } from "cloudflare:workers";
`;

/* ── c17: D1 at scale ── */
var C5_MEMBERS = "CREATE TABLE members (id INTEGER PRIMARY KEY, email TEXT NOT NULL, name TEXT, town TEXT); INSERT INTO members (email, name, town) VALUES ('ann@example.com', 'Ann', 'Leeds'), ('bo@example.com', 'Bo', 'York'), ('cy@example.com', 'Cy', 'Leeds'), ('di@example.com', 'Di', 'Bath');";
var C5_MEMBERS_IDX = C5_MEMBERS + " CREATE INDEX idx_members_email ON members(email);";
var C5_PLAN = (q) => `    if (url.pathname === "/plan") {
      const plan = await env.DB
        .prepare("EXPLAIN QUERY PLAN " + ` + q + `)
        .bind("x").all();
      return Response.json(
        plan.results.map((r) => r.detail));
    }
`;
var C5_FIND = (sql) => `const FIND =
` + sql + `;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
` + C5_PLAN('FIND') + `    const email =
      url.searchParams.get("email");
    const row = await env.DB.prepare(FIND)
      .bind(email).first();
    return Response.json(row);
  },
};`;
var C5_LOOKUP = (sql, email) => `const FIND =
` + sql + `;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
` + C5_PLAN('FIND') + `    const email =
      url.searchParams.get("email") || "";
    const row = await env.DB.prepare(FIND)
      .bind(` + email + `).first();
    if (!row) {
      return Response.json(
        { error: "No such member" },
        { status: 404 });
    }
    return Response.json(row);
  },
};`;
var C5_VIEWS = "CREATE TABLE views (page TEXT PRIMARY KEY, n INTEGER NOT NULL);";
var C5_READ_WRITE = `export default {
  async fetch(request, env) {
    const page =
      new URL(request.url).pathname;
    const row = await env.DB
      .prepare("SELECT n FROM views " +
        "WHERE page = ?")
      .bind(page).first();
    const n = row ? row.n + 1 : 1;
    if (row) {
      await env.DB
        .prepare("UPDATE views SET n = ? " +
          "WHERE page = ?")
        .bind(n, page).run();
    } else {
      await env.DB
        .prepare("INSERT INTO views " +
          "(page, n) VALUES (?, ?)")
        .bind(page, n).run();
    }
    return Response.json({ page, views: n });
  },
};`;
var C5_UPSERT = `const COUNT =
  "INSERT INTO views (page, n) " +
  "VALUES (?, 1) " +
  "ON CONFLICT(page) " +
  "DO UPDATE SET n = n + 1";

export default {
  async fetch(request, env) {
    const page =
      new URL(request.url).pathname;
    await env.DB.prepare(COUNT)
      .bind(page).run();
    const all = await env.DB
      .prepare("SELECT page, n FROM views " +
        "ORDER BY page")
      .all();
    return Response.json(all.results);
  },
};`;
var C5_VIEWS_SOL = `const COUNT =
  "INSERT INTO views (page, n) " +
  "VALUES (?, 1) " +
  "ON CONFLICT(page) " +
  "DO UPDATE SET n = n + 1 " +
  "RETURNING n";

export default {
  async fetch(request, env) {
    const page =
      new URL(request.url).pathname;
    const n = await env.DB.prepare(COUNT)
      .bind(page).first("n");
    return Response.json({ page, views: n });
  },
};`;
var C5_PREFS = `const SAVE =
  "INSERT INTO prefs (user, theme) " +
  "VALUES (?, ?) ON CONFLICT(user) " +
  "DO UPDATE SET theme = excluded.theme";

export default {
  async fetch(request, env) {
    if (request.method === "POST") {
      const { user, theme } =
        await request.json();
      await env.DB.prepare(SAVE)
        .bind(user, theme).run();
    }
    const all = await env.DB
      .prepare("SELECT * FROM prefs " +
        "ORDER BY user")
      .all();
    return Response.json(all.results);
  },
};`;
var C5_SELL = `const SELL =
  "UPDATE stock SET qty = qty - 1 " +
  "WHERE tea = ? AND qty > 0 " +
  "RETURNING qty";

export default {
  async fetch(request, env) {
    const tea = new URL(request.url)
      .pathname.split("/")[2];
    const left = await env.DB.prepare(SELL)
      .bind(tea).first("qty");
    if (left === null) {
      return Response.json(
        { error: "Sold out" },
        { status: 409 });
    }
    return Response.json({ tea, left });
  },
};`;
/* c17l3: a scoreboard */
var C5_SCORES_DB = "CREATE TABLE best (player TEXT PRIMARY KEY, points INTEGER NOT NULL); CREATE INDEX idx_best_points ON best(points); CREATE TABLE games (id INTEGER PRIMARY KEY, player TEXT NOT NULL, points INTEGER NOT NULL); INSERT INTO best VALUES ('ann', 40), ('bo', 75), ('cy', 10); INSERT INTO games (player, points) VALUES ('ann', 40), ('bo', 75), ('cy', 10), ('ann', 25);";
var C5_BEST = `const BEST =
  "INSERT INTO best (player, points) " +
  "VALUES (?, ?) ON CONFLICT(player) " +
  "DO UPDATE SET points = " +
  "MAX(points, excluded.points) " +
  "RETURNING points";
`;
var C5_GAME = `const GAME =
  "INSERT INTO games (player, points) " +
  "VALUES (?, ?)";
const COUNT =
  "SELECT COUNT(*) AS n FROM games " +
  "WHERE player = ?";
`;
var C5_TOP = `const TOP =
  "SELECT player, points FROM best " +
  "ORDER BY points DESC LIMIT 3";
`;
var C5_SCORE_POST1 = `      const best = await env.DB.prepare(BEST)
        .bind(player, points).first("points");
      return Response.json({ player, best });
`;
var C5_SCORE_POST2 = `      const db = env.DB;
      const [, best, count] = await db.batch([
        db.prepare(GAME).bind(player, points),
        db.prepare(BEST).bind(player, points),
        db.prepare(COUNT).bind(player),
      ]);
      return Response.json({
        player,
        best: best.results[0].points,
        games: count.results[0].n,
      });
`;
var C5_SCORE_GET = `    if (url.pathname === "/top") {
      const top =
        await env.DB.prepare(TOP).all();
      return Response.json(top.results);
    }
    if (url.pathname === "/plan") {
      const plan = await env.DB
        .prepare("EXPLAIN QUERY PLAN " + TOP)
        .all();
      return Response.json(
        plan.results.map((r) => r.detail));
    }
`;
var C5_SCORES = (consts, post, get) => consts + (consts ? `
` : '') + `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "POST") {
      const { player, points } =
        await request.json();
` + post + `    }
` + get + `    return new Response("Not found",
      { status: 404 });
  },
};`;
var C5_SCORES0 = C5_SCORES('', `      // keep each player's best score
      return Response.json({ player });
`, '');
var C5_SCORES1 = C5_SCORES(C5_BEST, C5_SCORE_POST1, '');
var C5_SCORES2 = C5_SCORES(C5_BEST + C5_GAME, C5_SCORE_POST2, '');
var C5_SCORES3 = C5_SCORES(C5_BEST + C5_GAME + C5_TOP, C5_SCORE_POST2, C5_SCORE_GET);
var C5_PLAY = (player, points) => 'POST /scores {"player":"' + player + '","points":' + points + '}';

COURSE_CF.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'c17', title: 'D1 at scale',
    lessons: [
      {
        id: 'c17l1', title: 'Indexes', blurb: 'Find one row without reading the whole table',
        steps: [
          { t: 'learn', h: 'Every row, every time',
            md: 'D1 charges by the rows a query reads, not the rows it gives back. Looking a member up by email, with nothing to help, means reading every row of the table to find the one that matches: four rows here, but four million in a busy app, on every request.\n\nPut `EXPLAIN QUERY PLAN` in front of a query, and SQLite says how it would run it, without running it. `SCAN members` means every row. This Worker has a `/plan` route that asks, so you can see.',
            d1: { DB: C5_MEMBERS }, req: ['GET /member?email=cy@example.com', 'GET /plan'],
            code: C5_FIND(`  "SELECT name FROM members WHERE email = ?"`) },
          { t: 'choice', q: 'A query’s plan says `SCAN members`. What does that tell you?',
            opts: ['Every row of the table is read to answer it', 'The query has an error that SQLite fixed', 'Only the first row of the table is read', 'The table is copied before it’s searched'], a: 0,
            why: 'A scan reads the table from start to end. That’s fine for ten rows, and costly for ten million, because D1 bills every row it reads.' },
          { t: 'learn', h: 'An index',
            md: 'An index is a sorted list of one column’s values, each pointing at its row, so SQLite can jump straight to a match. It’s made once, in a migration, never in the Worker’s code:\n\n`CREATE INDEX idx_members_email ON members(email);`\n\nWith it, the same query’s plan says `SEARCH`, `USING INDEX`: only the matching rows are read. The answer is the same; the work isn’t.',
            d1: { DB: C5_MEMBERS_IDX }, req: ['GET /member?email=cy@example.com', 'GET /plan'],
            code: C5_FIND(`  "SELECT name FROM members WHERE email = ?"`) },
          { t: 'blank', q: 'Add an index on the town column, in a migration file', code: `-- migrations/0003_town_index.sql\nCREATE ___ idx_members_town\n  ON members(town);`, gaps: ['INDEX'],
            opts: ['INDEX', 'TABLE', 'KEY', 'VIEW'],
            why: '`CREATE INDEX name ON table(column)`. Naming it `idx_` with the table and column says what it’s for when you list them later.' },
          { t: 'learn', h: 'What an index costs',
            md: 'An index isn’t free. Every insert or update has to change the index too, and D1 counts at least one more row written for it. And building one writes a row for every row in the table, which is why `CREATE INDEX` belongs in a migration that runs once, not in `fetch`.\n\nSo index the columns your busiest queries filter or join on, such as an email, a user id or a date, and leave the rest. On the real D1, a result’s `meta` has `rows_read` and `rows_written`, the numbers you’re billed for; the practice database here doesn’t count them.' },
          { t: 'learn', h: 'An index it can’t use',
            md: 'There’s an index on `email`, and this query still scans. It asks for `lower(email)`, and the index holds the emails as they were stored, not lowered, so SQLite can’t look the lowered value up in it. It has to work out `lower()` for every row.\n\nWrap the value you’re looking for, not the column.',
            d1: { DB: C5_MEMBERS_IDX }, req: ['GET /member?email=cy@example.com', 'GET /plan'],
            code: C5_FIND(`  "SELECT name FROM members " +\n  "WHERE lower(email) = ?"`) },
          { t: 'choice', q: 'An index covers two columns: `(customer_id, day)`. Which query can use it?',
            opts: ['WHERE customer_id = ?', 'WHERE day = ?', 'WHERE lower(customer_id) = ?', 'WHERE day > ? ORDER BY day'], a: 0, mono: true,
            why: 'A two-column index is sorted by its first column, then its second. A query can use it for the first column alone, or both, but not for the second on its own.' },
          { t: 'type', q: 'Type the three words that go in front of a query to see how SQLite would run it.',
            answers: ['EXPLAIN QUERY PLAN', 'explain query plan', 'Explain query plan'],
            why: 'You can ask from the command line too: `npx wrangler d1 execute shop --remote --command "EXPLAIN QUERY PLAN SELECT …"`.' },
          { t: 'code', q: 'Emails are stored in lower case, and there’s an index on `email`. This lookup wraps the column in `lower()`, so `/plan` says `SCAN`. Compare the column as it is, and lower the address in JavaScript instead, so that `Ann@Example.com` still finds Ann and the plan uses the index.',
            d1: { DB: C5_MEMBERS_IDX }, reqs: ['GET /member?email=Ann@Example.com', 'GET /member?email=di@example.com', 'GET /member?email=zed@example.com', 'GET /plan'],
            starter: C5_LOOKUP(`  "SELECT name, town FROM members " +\n  "WHERE lower(email) = lower(?)"`, 'email'),
            nudge: 'Nothing in the SQL should touch the `email` column except the comparison itself.',
            hint: 'Make the SQL `"SELECT name, town FROM members WHERE email = ?"`, and bind `email.toLowerCase()` instead of `email`.',
            sol: C5_LOOKUP(`  "SELECT name, town FROM members " +\n  "WHERE email = ?"`, 'email.toLowerCase()') }
        ]
      },
      {
        id: 'c17l2', title: 'One statement, not two', blurb: 'Upserts and RETURNING: change a row and read it back at once',
        steps: [
          { t: 'learn', h: 'Read, then write',
            md: 'This counter reads a page’s count, adds one, and writes it back, inserting the row the first time. It works, one request at a time.\n\nBut it’s two trips to the database, and between them another request can run. Two visitors at once can both read 4, and both write 5: one visit lost. Each statement on its own happens all at once; the pair doesn’t.',
            d1: { DB: C5_VIEWS }, req: ['GET /tea', 'GET /tea', 'GET /cake'],
            code: C5_READ_WRITE },
          { t: 'learn', h: 'Insert, or else update',
            md: 'An upsert does both jobs in one statement. `INSERT` tries to add the row; `ON CONFLICT(page)` says what to do if a row for that page is already there: `DO UPDATE SET n = n + 1`.\n\nOne statement can’t be split by another request, so no count is lost, and there’s one trip instead of two.',
            d1: { DB: C5_VIEWS }, req: ['GET /tea', 'GET /tea', 'GET /cake'],
            code: C5_UPSERT },
          { t: 'choice', q: 'Why does `ON CONFLICT(page)` need `page` to be the table’s primary key, or `UNIQUE`?',
            opts: ['A conflict only happens when a rule forbids two equal values', 'Primary keys are the only columns that can be updated', 'SQLite sorts the table by its primary key before inserting', 'D1 only allows upserts on tables with one column'], a: 0,
            why: 'The insert has to fail for a reason before there’s a conflict to handle. `PRIMARY KEY` and `UNIQUE` are that reason: no two rows may share the value.' },
          { t: 'learn', h: 'Nothing to conflict with', oops: true,
            md: 'Here the table was made without a primary key, so two rows for one page would be allowed, and the upsert has nothing to catch. D1 refuses the statement rather than guess.\n\nThe fix belongs in the table: a migration that makes `page` unique.',
            d1: { DB: 'CREATE TABLE views (page TEXT, n INTEGER NOT NULL);' }, req: ['GET /tea'],
            code: C5_UPSERT },
          { t: 'learn', h: '`excluded`: the row that was turned away',
            md: 'Inside `DO UPDATE`, `excluded` is the row the `INSERT` tried to add. `excluded.theme` is the new value, and plain `theme` is the one already stored.\n\nThis saves each user’s chosen theme: the first time it inserts, and after that it replaces.',
            d1: { DB: 'CREATE TABLE prefs (user TEXT PRIMARY KEY, theme TEXT NOT NULL);' }, req: ['POST /prefs {"user":"ann","theme":"dark"}', 'POST /prefs {"user":"bo","theme":"light"}', 'POST /prefs {"user":"ann","theme":"light"}'],
            code: C5_PREFS },
          { t: 'choice', q: 'A row for Bo holds `points` 50. The statement inserts Bo with 80, and conflicts. In `DO UPDATE`, what’s `excluded.points`?',
            opts: ['80, the value the insert tried to add', '50, the value already stored', '130, the two added together', 'Nothing: excluded is only for deletes'], a: 0,
            why: '`excluded` holds the new row; the column on its own is the old one. So `MAX(points, excluded.points)` keeps whichever is higher.' },
          { t: 'learn', h: 'RETURNING',
            md: 'A change can hand back the rows it touched: add `RETURNING` and the columns you want, and read them with `first()` or `all()`, as if it were a `SELECT`.\n\nThis sells one tea, but only while there’s stock, and returns what’s left. When the stock is 0, no row matches, nothing comes back, and `first("qty")` gives `null`: sold out. One statement checks and changes.',
            d1: { DB: "CREATE TABLE stock (tea TEXT PRIMARY KEY, qty INTEGER NOT NULL); INSERT INTO stock VALUES ('mint', 2), ('green', 5);" }, req: ['POST /sell/mint', 'POST /sell/mint', 'POST /sell/mint', 'POST /sell/green'],
            code: C5_SELL },
          { t: 'blank', q: 'Give back the new count from the same statement', code: `UPDATE views SET n = n + 1\nWHERE page = ?\n___ n`, gaps: ['RETURNING'],
            opts: ['RETURNING', 'SELECT', 'OUTPUT', 'GIVING'],
            why: '`RETURNING` comes last, after the whole change. SQL Server spells the same idea `OUTPUT`, but D1 is SQLite.' },
          { t: 'code', q: 'This page counter reads, then writes, in two statements. Make it one: an upsert that inserts the page with 1 or adds 1 to its count, with `RETURNING n`, read with `first("n")`. Answer `{ page, views }` as before.',
            d1: { DB: C5_VIEWS }, reqs: ['GET /tea', 'GET /tea', 'GET /cake', 'GET /tea'],
            starter: C5_READ_WRITE,
            must: [[/ON\s+CONFLICT/i, 'Write it as one upsert: `INSERT INTO views (page, n) VALUES (?, 1) ON CONFLICT(page) DO UPDATE SET n = n + 1`.'], [/RETURNING/i, 'Read the new count from the same statement: add `RETURNING n`, and use `.first("n")`.']],
            nudge: 'The `SELECT`, the `if` and both writes all go, replaced by a single prepared statement.',
            hint: '`const COUNT = "INSERT INTO views (page, n) VALUES (?, 1) ON CONFLICT(page) DO UPDATE SET n = n + 1 RETURNING n";`, then `const n = await env.DB.prepare(COUNT).bind(page).first("n");`.',
            sol: C5_VIEWS_SOL }
        ]
      },
      {
        id: 'c17l3', title: 'Build: a scoreboard', blurb: 'Three stages: keep the best score, record every game in one batch, and a top three that uses its index', build: true,
        steps: [
          { t: 'learn', h: 'Best scores, fast',
            md: 'This build keeps the scores for a small online game in D1. Each game played is posted to the Worker, which keeps every player’s best score and every game, and lists the top three. The tables, and an index on the best scores, are there already.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. A POST to /scores has a `player` and `points`. Keep each player’s best score in the `best` table with one upsert: insert the player, or keep the higher of the stored points and `excluded.points`. Return the best with `RETURNING points`, and answer `{ player, best }`.',
            d1: { DB: C5_SCORES_DB }, reqs: [C5_PLAY('ann', 30), C5_PLAY('ann', 55), C5_PLAY('di', 20), C5_PLAY('bo', 60)],
            starter: C5_SCORES0,
            must: [[/ON\s+CONFLICT/i, 'Use one upsert: `INSERT INTO best (player, points) VALUES (?, ?) ON CONFLICT(player) DO UPDATE SET …`.'], [/excluded\.points/i, 'Compare with the new score, `excluded.points`: `SET points = MAX(points, excluded.points)`.']],
            nudge: '`MAX` of two values gives the larger. The stored one is `points`, the new one `excluded.points`.',
            hint: '`const BEST = "INSERT INTO best (player, points) VALUES (?, ?) ON CONFLICT(player) DO UPDATE SET points = MAX(points, excluded.points) RETURNING points";`, then `const best = await env.DB.prepare(BEST).bind(player, points).first("points");` and `return Response.json({ player, best });`.',
            sol: C5_SCORES1 },
          { t: 'code', carry: true, q: 'Stage 2. Record every game in `games` as well, and count the player’s games, all in one batch: first insert the game, then the upsert, then `SELECT COUNT(*) AS n FROM games WHERE player = ?`. Statements in a batch run in order, so the count includes the new game. Answer `{ player, best, games }`.',
            d1: { DB: C5_SCORES_DB }, reqs: [C5_PLAY('ann', 30), C5_PLAY('di', 20), C5_PLAY('di', 35)],
            starter: C5_SCORES1 + `\n`,
            must: [[/\.batch\s*\(/, 'Run the three statements together: `await env.DB.batch([…])`.']],
            nudge: '`batch` gives back one result for each statement, in the same order. The upsert’s and the count’s are the second and the third.',
            hint: 'Add `const GAME = "INSERT INTO games (player, points) VALUES (?, ?)";` and `const COUNT = "SELECT COUNT(*) AS n FROM games WHERE player = ?";`. Then `const [, best, count] = await env.DB.batch([env.DB.prepare(GAME).bind(player, points), env.DB.prepare(BEST).bind(player, points), env.DB.prepare(COUNT).bind(player)]);` and answer `{ player, best: best.results[0].points, games: count.results[0].n }`.',
            sol: C5_SCORES2 },
          { t: 'code', carry: true, q: 'Stage 3. Add `GET /top`: the best three as `[{ player, points }, …]`, highest first, from a `TOP` query that sorts by `points` alone. Add `GET /plan`, answering the details of `EXPLAIN QUERY PLAN` for `TOP`. With the index on `points`, the plan should read the index in order instead of sorting.',
            d1: { DB: C5_SCORES_DB }, reqs: [C5_PLAY('di', 20), C5_PLAY('eve', 90), 'GET /top', 'GET /plan'],
            starter: C5_SCORES2 + `\n`,
            nudge: 'Keep the SQL in one constant, so that `/top` and `/plan` can’t drift apart.',
            hint: '`const TOP = "SELECT player, points FROM best ORDER BY points DESC LIMIT 3";`. Then `if (url.pathname === "/top") { const top = await env.DB.prepare(TOP).all(); return Response.json(top.results); }`, and for `/plan`: `const plan = await env.DB.prepare("EXPLAIN QUERY PLAN " + TOP).all(); return Response.json(plan.results.map((r) => r.detail));`.',
            sol: C5_SCORES3,
            why: 'A scoreboard that scales: one statement per best score, so no game is lost however many arrive together; one batch per game, so the history and the best never disagree; and a top three that reads three rows of an index instead of sorting the whole table.' }
        ]
      }
    ]
  }
);

/* ── c18: caching at the edge ── */
var C5_MENU_CACHED = `const MENU = ["Green tea", "Scone", "Soup"];

export default {
  async fetch(request) {
    console.log("The Worker ran");
    return Response.json(MENU, {
      headers: {
        "Cache-Control": "public, max-age=60",
      },
    });
  },
};`;
var C5_BYPASS = `const MINE = { "Cache-Control": "private" };

export default {
  async fetch(request) {
    const url = new URL(request.url);
    console.log("The Worker ran for " +
      url.pathname);
    if (url.pathname === "/me") {
      return new Response("Hello, Ann",
        { headers: MINE });
    }
    return new Response("Welcome", {
      headers: {
        "Cache-Control": "public, max-age=60",
        "Set-Cookie": "seen=yes",
      },
    });
  },
};`;
var C5_BASKETS = `const BASKETS = {
  ann: ["Mint"],
  bo: ["Green", "Green", "Scone"],
};
`;
var C5_LEAK = C5_BASKETS + `
export default {
  async fetch(request) {
    const cookie =
      request.headers.get("Cookie") || "";
    const who = cookie.replace("user=", "");
    return Response.json(BASKETS[who] || []);
  },
};`;
var C5_SHOP = (heads) => `const TEAS = ["Green", "Mint", "Earl Grey"];
` + C5_BASKETS + (heads ? `const KEEP = {
  "Cache-Control": "public, max-age=300",
};
const MINE = { "Cache-Control": "private" };
` : '') + `
export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/teas") {
      return Response.json(TEAS` + (heads ? `,
        { headers: KEEP });` : `);`) + `
    }
    const cookie =
      request.headers.get("Cookie") || "";
    const who = cookie.replace("user=", "");
    return Response.json(BASKETS[who] || []` + (heads ? `,
      { headers: MINE });` : `);`) + `
  },
};`;
var C5_NEWS = (rules) => `const RULES = "public, ` + rules + `=60, " +
  "stale-while-revalidate=600";

export default {
  async fetch(request) {
    const made = new Date().toISOString();
    console.log("The Worker ran at " + made);
    return Response.json({ made }, {
      headers: { "Cache-Control": RULES },
    });
  },
};`;
var C5_MENU_PURGE = `const KEEP = "public, max-age=600";

export default {
  async fetch(request, env, ctx) {
    if (request.method === "POST") {
      const { item } = await request.json();
      const items =
        await env.STORE.get("items", "json");
      items.push(item);
      await env.STORE.put("items",
        JSON.stringify(items));
      await ctx.cache.purge(
        { tags: ["menu"] });
      return Response.json({ added: item });
    }
    const items =
      await env.STORE.get("items", "json");
    return Response.json(items, {
      headers: {
        "Cache-Control": KEEP,
        "Cache-Tag": "menu",
      },
    });
  },
};`;
var C5_KEPT = (fn, host) => `async function ` + fn + `(ctx) {
  const cache = caches.default;
  const key = "https://` + host + `";
  const kept = await cache.match(key);
  if (kept) return kept.json();
`;
var C5_FETCHED = (api) => `  const res = await fetch(
    "https://api.loop.dev/` + api + `");
  const copy = new Response(res.body, res);
  copy.headers.set("Cache-Control",
    "max-age=600");
  ctx.waitUntil(cache.put(key, copy.clone()));
  return copy.json();
}
`;
var C5_DEALS = C5_KEPT('deals', 'deals.example/today') + `  console.log("Asking the deals service");
` + C5_FETCHED('deals') + `
export default {
  async fetch(request, env, ctx) {
    const cookie =
      request.headers.get("Cookie") || "";
    const name = cookie.replace("name=", "");
    const body = { hello: name,
      deals: await deals(ctx) };
    return Response.json(body, {
      headers: { "Cache-Control": "private" },
    });
  },
};`;
var C5_PUT_OOPS = `export default {
  async fetch(request) {
    const cache = caches.default;
    const kept = await cache.match(request);
    if (kept) return kept;
    const res = new Response("Mint: 4");
    res.headers.set("Cache-Control",
      "max-age=60");
    await cache.put(request, res);
    return res;
  },
};`;
var C5_PRICES = (fix) => `const KEEP = "public, max-age=600";

export default {
  async fetch(request, env, ctx) {
    const prices =
      await env.STORE.get("prices", "json");
    if (request.method === "POST") {
      const { tea, price } =
        await request.json();
      prices[tea] = price;
      await env.STORE.put("prices",
        JSON.stringify(prices));
` + (fix ? `      await ctx.cache.purge(
        { tags: ["prices"] });
` : '') + `      return Response.json({ tea, price });
    }
    return Response.json(prices, {
      headers: {
        "Cache-Control": KEEP,
` + (fix ? `        "Cache-Tag": "prices",
` : '') + `      },
    });
  },
};`;
/* c18l3: a quick price list */
var C5_LIST_KV = { STORE: { prices: '{"Green":3,"Mint":4,"Earl Grey":5}' } };
var C5_LIST_RULES = `const RULES = "public, max-age=60, " +
  "stale-while-revalidate=3600";
`;
var C5_LIST_POST = `    if (request.method === "POST") {
      if (request.headers.get("X-Token")
          !== env.TOKEN) {
        return Response.json(
          { error: "Wrong token" },
          { status: 401 });
      }
      const { tea, price } =
        await request.json();
      prices[tea] = price;
      await env.STORE.put("prices",
        JSON.stringify(prices));
      await ctx.cache.purge(
        { tags: ["prices"] });
      return Response.json({ tea, price });
    }
`;
var C5_LIST_BASKET = `    const url = new URL(request.url);
    if (url.pathname === "/basket") {
      const cookie =
        request.headers.get("Cookie") || "";
      const items = cookie
        .replace("basket=", "").split(",");
      let total = 0;
      for (const t of items) {
        total += prices[t];
      }
      const { days } = await delivery(ctx);
      return Response.json(
        { items, total, days },
        { headers: MINE });
    }
`;
var C5_LIST = (top, post, basket) => top + `
export default {
  async fetch(request, env, ctx) {
    const prices =
      await env.STORE.get("prices", "json");
` + post + basket + `    return Response.json(prices, {
      headers: {
        "Cache-Control": RULES,
        "Cache-Tag": "prices",
      },
    });
  },
};`;
var C5_LIST0 = `export default {
  async fetch(request, env, ctx) {
    const prices =
      await env.STORE.get("prices", "json");
    return Response.json(prices);
  },
};`;
var C5_LIST1 = C5_LIST(C5_LIST_RULES, '', '');
var C5_LIST2 = C5_LIST(C5_LIST_RULES, C5_LIST_POST, '');
var C5_LIST3 = C5_LIST(C5_LIST_RULES + `const MINE = { "Cache-Control": "private" };

` + C5_KEPT('delivery', 'courier.example/days') + C5_FETCHED('delivery'), C5_LIST_POST, C5_LIST_BASKET);
var C5_SETPRICE = (tea, price, token) => 'POST /prices {"tea":"' + tea + '","price":' + price + '} | X-Token: ' + token;

COURSE_CF.units.push(
  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'c18', title: 'Caching at the edge',
    lessons: [
      {
        id: 'c18l1', title: 'Your Worker’s own cache', blurb: 'Cloudflare answers from the cache, and the Worker doesn’t run at all',
        steps: [
          { t: 'learn', h: 'The quickest Worker is one that doesn’t run',
            md: 'With Workers Cache turned on, Cloudflare looks in your Worker’s own cache before it runs the Worker. The first request for /menu is a miss: the Worker runs, and its answer is stored for as long as `Cache-Control` allows. The next is a hit: Cloudflare answers, and your code never runs. Watch the console.\n\nThe `Cf-Cache-Status` header says which happened, and `Age` says how long the copy has been kept, in seconds.',
            cache: true, req: ['GET /menu', 'GET /menu', 'wait 120', 'GET /menu'],
            code: C5_MENU_CACHED },
          { t: 'choice', q: 'The second request for /menu says `cf-cache-status: HIT`. What ran?',
            opts: ['Nothing of yours: Cloudflare answered from the cache', 'The Worker, which copied its answer from the cache', 'The Worker, but only up to its first `await`', 'The Worker, with `console.log` switched off'], a: 0,
            why: 'A hit is answered before the Worker is even started, which is why nothing was logged. Hits still count as requests, but use no CPU time.' },
          { t: 'learn', h: 'Turning it on',
            md: 'Workers Cache is switched on in the Wrangler file, with Wrangler 4.69.0 or later. After that, your responses’ `Cache-Control` headers are the whole of the configuration.\n\nThe cache belongs to the Worker, not to a domain: it’s keyed by the path and the query string, whichever address the request came in on. Unless you choose otherwise, each version you deploy starts with an empty cache, so a new deployment never serves an old version’s answers.\n\nAn older, lower-level tool, the Cache API, is in the next lesson.',
            norun: true, code: `{\n  "name": "tea-shop",\n  "main": "src/index.js",\n  "cache": { "enabled": true }\n}` },
          { t: 'blank', q: 'Turn on Workers Cache in the Wrangler file', code: `{\n  "name": "tea-shop",\n  "cache": { "___": true }\n}`, gaps: ['enabled'],
            opts: ['enabled', 'on', 'active', 'cached'],
            why: '`"cache": { "enabled": true }`. Setting it to `false`, or taking the block out, turns caching off at the next deployment.' },
          { t: 'learn', h: 'What’s never kept',
            md: 'Only GET and HEAD requests are cached; a POST always runs the Worker. And some answers are passed on without being stored, marked `BYPASS`: those with `Cache-Control: private` or `no-store`, those that set a cookie with `Set-Cookie`, and answers to a request that carried an `Authorization` header, unless they say `public`, `s-maxage` or `must-revalidate`.\n\nSo every request here runs the Worker.',
            cache: true, req: ['GET /me', 'GET /me', 'GET /welcome', 'GET /welcome'],
            code: C5_BYPASS },
          { t: 'learn', h: 'Leaving `Cache-Control` out isn’t safe',
            md: 'A response with no `Cache-Control` at all is still cached: a 200 for two hours. And the cache key is the path and query string, without the cookies.\n\nSo here Bo asks for his basket, and gets Ann’s, from the cache. Anything meant for one person must say `private`.',
            cache: true, req: ['GET /basket | Cookie: user=ann', 'GET /basket | Cookie: user=bo'],
            code: C5_LEAK },
          { t: 'choice', q: 'Two requests: `/teas?sort=name&page=2` and `/teas?page=2&sort=name`. How many cache entries?',
            opts: ['Two: the query string is part of the key, in its order', 'One: the parameters are the same', 'None: addresses with a query are never kept', 'One for each visitor who asks'], a: 0,
            why: 'The key is the path and query string exactly as they arrive, so the order of the parameters counts. Links that always put them in the same order get more hits.' },
          { t: 'choice', q: 'With Workers Cache on, which of these responses is stored?',
            opts: ['`Cache-Control: public, max-age=300`', '`Cache-Control: private, max-age=300`', '`Cache-Control: no-store`', '`max-age=300` with a `Set-Cookie` header'], a: 0,
            why: '`private` and `no-store` forbid it, and a `Set-Cookie` usually means the answer is someone’s own. Only the first may be kept and shared.' },
          { t: 'code', q: 'Workers Cache is on for this tea shop, and nothing says what to keep. Give `/teas`, which is the same for everyone, `Cache-Control: public, max-age=300`. A basket belongs to one visitor: give it `Cache-Control: private`, so that Bo never gets Ann’s.',
            cache: true, reqs: ['GET /teas', 'GET /teas', 'GET /basket | Cookie: user=ann', 'GET /basket | Cookie: user=bo', 'GET /basket | Cookie: user=ann'],
            starter: C5_SHOP(false),
            nudge: 'Both answers need a second argument with headers. One says anyone may keep it for five minutes; the other says nobody may share it.',
            hint: '`return Response.json(TEAS, { headers: { "Cache-Control": "public, max-age=300" } });` for /teas, and `return Response.json(BASKETS[who] || [], { headers: { "Cache-Control": "private" } });` for the basket.',
            sol: C5_SHOP(true) }
        ]
      },
      {
        id: 'c18l2', title: 'Stale, purged and kept by hand', blurb: 'Serve the old copy while a new one is made, throw copies away when data changes, and cache one part of an answer',
        steps: [
          { t: 'learn', h: 'Nobody waits for the refresh',
            md: 'When a copy runs out, the next visitor normally waits while the Worker makes a new one. `stale-while-revalidate=600` says that for ten minutes after it runs out, the old copy may be sent at once, marked `UPDATING`, while Cloudflare runs the Worker behind it to refresh the cache.\n\nThe visitor after that gets the new copy. Look at the times in the answers.',
            cache: true, req: ['GET /news', 'wait 120', 'GET /news', 'GET /news'],
            code: C5_NEWS('max-age') },
          { t: 'learn', h: '`s-maxage` switches it off',
            md: 'The same rules with `s-maxage` in place of `max-age`, and the old copy isn’t used: the visitor waits for the Worker, and the status is `EXPIRED`.\n\n`s-maxage`, `must-revalidate` and `proxy-revalidate` all forbid serving a stale copy, and Cloudflare obeys. To use `stale-while-revalidate` at the edge, set the time with `max-age`.',
            cache: true, req: ['GET /news', 'wait 120', 'GET /news', 'GET /news'],
            code: C5_NEWS('s-maxage') },
          { t: 'choice', q: 'An answer says `public, max-age=60, stale-while-revalidate=3600`. Five minutes later a request comes. What happens?',
            opts: ['It gets the old copy at once, and the Worker refreshes it behind', 'It waits while the Worker makes a new copy', 'It gets an error, because the copy has run out', 'It gets the old copy, and nothing is refreshed until an hour has passed'], a: 0,
            why: 'Five minutes is past the 60 seconds of freshness but inside the hour of stale-while-revalidate, so the visitor isn’t kept waiting.' },
          { t: 'learn', h: 'Tags, and purging',
            md: 'A cached menu can be out of date the moment someone changes it. Give the answers a `Cache-Tag` header, such as `menu`, and after a change, throw away everything with that tag: `await ctx.cache.purge({ tags: ["menu"] })`. The next request is a miss, and gets the new menu.\n\nCloudflare reads `Cache-Tag` and removes it, so visitors never see it. `purge` also takes `pathPrefixes`, or `purgeEverything: true`.',
            cache: true, kv: { STORE: { items: '["Soup","Scone"]' } }, req: ['GET /menu', 'GET /menu', 'POST /menu {"item":"Tart"}', 'GET /menu'],
            code: C5_MENU_PURGE },
          { t: 'blank', q: 'Throw away every cached answer tagged `menu`', code: `await ctx.cache.___({\n  tags: ["menu"],\n});`, gaps: ['purge'],
            opts: ['purge', 'clear', 'remove', 'flush'],
            why: '`ctx.cache.purge` deletes the stored copies, so the next request runs the Worker. It only reaches this Worker’s own cache.' },
          { t: 'choice', q: 'The Worker calls `ctx.cache.purge({ pathPrefixes: ["/menu"] })`. Which cached answers go?',
            opts: ['/menu, /menu/soup and /menus as well', '/menu only, and nothing else', 'Every answer with a `menu` tag', '/menu/soup, but not /menu itself'], a: 0,
            why: 'A prefix matches the start of the path, so /menus goes too. To remove exactly one thing, give it a tag of its own.' },
          { t: 'learn', h: 'The Cache API, for one part of an answer',
            md: 'Workers Cache keeps whole answers. A personal page can’t be shared, but one slow part of it often can. The Cache API keeps that part yourself: `caches.default.match(key)` gives the stored response, or `undefined`, and `put(key, response)` stores one for as long as its `Cache-Control` says.\n\nHere each visitor’s greeting is made fresh, and the deals come from a slow service only once in ten minutes. The Cache API is local to one Cloudflare data centre, and Cloudflare’s documentation promises it for Workers on a custom domain.',
            cache: true, net: { 'https://api.loop.dev/deals': ['Mint: 2 for 1', 'Scones: half price'] }, req: ['GET / | Cookie: name=Ann', 'GET / | Cookie: name=Bo', 'wait 900', 'GET / | Cookie: name=Cy'],
            code: C5_DEALS },
          { t: 'learn', h: 'A body can be read once', oops: true,
            md: 'A response’s body is a stream, and it can be read once. `cache.put` reads it to store it, so the same response can’t then be sent to the visitor.\n\nStore a copy, and send the original: `cache.put(key, res.clone())`. And to keep the visitor from waiting for the store, hand it to `ctx.waitUntil`.',
            req: ['GET /prices'],
            code: C5_PUT_OOPS },
          { t: 'code', q: 'Prices are cached for ten minutes, and a POST changes one. The cache goes on serving the old price. Tag the price list `prices` with a `Cache-Tag` header, and after saving a new price, purge that tag.',
            cache: true, kv: { STORE: { prices: '{"Green":3,"Mint":4}' } }, reqs: ['GET /prices', 'GET /prices', 'POST /prices {"tea":"Mint","price":5}', 'GET /prices'],
            starter: C5_PRICES(false),
            nudge: 'Two small changes: a header on the cached answer, and one line after the `put`.',
            hint: 'Add `"Cache-Tag": "prices"` beside `Cache-Control`, and after `await env.STORE.put(…)`, `await ctx.cache.purge({ tags: ["prices"] });`.',
            sol: C5_PRICES(true) }
        ]
      },
      {
        id: 'c18l3', title: 'Build: a quick price list', blurb: 'Three stages: cache it with a tag, purge it on a change, and keep a slow part of a personal answer', build: true,
        steps: [
          { t: 'learn', h: 'Fast for everyone, right for each',
            md: 'This build makes a tea shop’s price list as quick as it can be: the list is shared by everyone and cached at the edge, a price change shows at once, and each visitor’s basket is worked out fresh, with the slow part kept by hand.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Workers Cache is on. Give the price list `Cache-Control: public, max-age=60, stale-while-revalidate=3600`, so that it’s fresh for a minute and can be sent stale for an hour while it refreshes, and a `Cache-Tag` of `prices`.',
            cache: true, kv: C5_LIST_KV, reqs: ['GET /prices', 'GET /prices', 'wait 120', 'GET /prices', 'GET /prices'],
            starter: C5_LIST0,
            nudge: 'Both headers go in the second argument to `Response.json`.',
            hint: '`return Response.json(prices, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=3600", "Cache-Tag": "prices" } });`.',
            sol: C5_LIST1 },
          { t: 'code', carry: true, q: 'Stage 2. A POST with `{ tea, price }` changes one price, but only with the right `X-Token` header, which must equal `env.TOKEN`: otherwise answer 401 with `{ error: "Wrong token" }`. Save the new list, purge the `prices` tag, and answer `{ tea, price }`.',
            cache: true, kv: C5_LIST_KV, vars: { TOKEN: 'tea-time' }, reqs: ['GET /prices', C5_SETPRICE('Mint', 5, 'guess'), C5_SETPRICE('Mint', 5, 'tea-time'), 'GET /prices'],
            starter: C5_LIST1 + `\n`,
            must: [[/ctx\.cache\.purge\s*\(/, 'After saving, throw the old list away: `await ctx.cache.purge({ tags: ["prices"] });`.']],
            nudge: 'Check the token first, then change, save and purge, in that order.',
            hint: '`if (request.method === "POST") { if (request.headers.get("X-Token") !== env.TOKEN) return Response.json({ error: "Wrong token" }, { status: 401 }); const { tea, price } = await request.json(); prices[tea] = price; await env.STORE.put("prices", JSON.stringify(prices)); await ctx.cache.purge({ tags: ["prices"] }); return Response.json({ tea, price }); }`.',
            sol: C5_LIST2 },
          { t: 'code', carry: true, q: 'Stage 3. Add `GET /basket`. The `Cookie` header holds `basket=` and tea names with commas between. Answer `{ items, total, days }` with `Cache-Control: private`, where `days` comes from the slow courier service at `https://api.loop.dev/delivery`. Keep the courier’s answer in `caches.default` for ten minutes (`max-age=600` on the stored copy), so it’s asked at most once in that time.',
            cache: true, kv: C5_LIST_KV, vars: { TOKEN: 'tea-time' }, net: { 'https://api.loop.dev/delivery': { days: 2 } }, calls: true,
            reqs: ['GET /prices', 'GET /basket | Cookie: basket=Mint,Green', 'GET /basket | Cookie: basket=Earl Grey', 'wait 900', 'GET /basket | Cookie: basket=Mint'],
            starter: C5_LIST2 + `\n`,
            must: [[/caches\.default/, 'Keep the courier’s answer with the Cache API: `const cache = caches.default;`, then `cache.match(key)` and `cache.put(key, …)`.']],
            nudge: 'Write a small function that looks in the cache first, and only fetches on a miss. Change the copy’s `Cache-Control` before you store it, and store a clone.',
            hint: '`async function delivery(ctx) { const cache = caches.default; const key = "https://courier.example/days"; const kept = await cache.match(key); if (kept) return kept.json(); const res = await fetch("https://api.loop.dev/delivery"); const copy = new Response(res.body, res); copy.headers.set("Cache-Control", "max-age=600"); ctx.waitUntil(cache.put(key, copy.clone())); return copy.json(); }`. In `fetch`, for /basket: split the cookie, add up `prices[t]`, `const { days } = await delivery(ctx);`, and answer with `{ headers: { "Cache-Control": "private" } }`.',
            sol: C5_LIST3,
            why: 'Two caches, each where it belongs: the shared list is answered at the edge without your code running, and stays right because a change purges it; each basket is made fresh and kept private, while its slow part is fetched once in ten minutes.' }
        ]
      }
    ]
  }
);

/* ── c19: real time ── */
var C5_DOOR = (bind, pick) => `
export default {
  async fetch(request, env) {
    if (request.headers.get("Upgrade")
        !== "websocket") {
      return new Response(
        "Expected a WebSocket",
        { status: 426 });
    }
` + pick + `    return env.` + bind + `.getByName(room)
      .fetch(request);
  },
};`;
var C5_ROOMPICK = `    const room = new URL(request.url)
      .pathname.split("/")[2];
`;
var C5_ACCEPT = (end, named) => `  async fetch(request) {
` + (named ? `    const name = new URL(request.url)
      .searchParams.get("name");
` : '') + `    const pair = new WebSocketPair();
    const [client, server] =
      Object.values(pair);
    this.ctx.acceptWebSocket(server);
` + (named || '') + `    return new Response(null,
      { status: 101, webSocket: ` + end + ` });
  }
`;
var C5_ECHO = (end) => C5_IMP + `
export class Echo extends DurableObject {
` + C5_ACCEPT(end) + `
  async webSocketMessage(ws, message) {
    ws.send("You said: " + message);
  }
}
` + C5_DOOR('ECHO', `    const room = "main";
`);
var C5_COUNTER = (door) => C5_IMP + `
export class Room extends DurableObject {
  count = 0;

` + C5_ACCEPT('client') + `
  async webSocketMessage(ws, message) {
    this.count += 1;
    ws.send(this.count + ": " + message);
  }
}
` + (door ? C5_DOOR('ROOMS', C5_ROOMPICK) : `
export default {
  async fetch(request, env) {
    // turn away what isn't a WebSocket, then
    // pass it on to the room's own object
    return new Response("Not written yet",
      { status: 501 });
  },
};`);
var C5_TO_ALL = (what) => `    const all = this.ctx.getWebSockets();
    for (const s of all) {
      s.send(` + what + `);
    }
`;
var C5_BROADCAST = C5_IMP + `
export class Room extends DurableObject {
` + C5_ACCEPT('client') + `
  async webSocketMessage(ws, message) {
` + C5_TO_ALL('message') + `  }
}
` + C5_DOOR('ROOMS', C5_ROOMPICK);
var C5_NAMED = (attach, close) => C5_IMP + `
export class Room extends DurableObject {
` + (attach ? '' : `  names = new Map();

`) + C5_ACCEPT('client', attach ? `    server.serializeAttachment({ name });
` : `    this.names.set(server, name);
`) + `
  async webSocketMessage(ws, message) {
` + (attach ? `    const { name } =
      ws.deserializeAttachment();
` : `    const name = this.names.get(ws);
`) + C5_TO_ALL('name + ": " + message') + `  }
` + (close ? `
  async webSocketClose(ws, code, reason) {
    const { name } =
      ws.deserializeAttachment();
    const all = this.ctx.getWebSockets();
    for (const s of all) {
      if (s !== ws) s.send(name + " left");
    }
    ws.close(code, reason);
  }
` : '') + `}
` + C5_DOOR('ROOMS', C5_ROOMPICK);
var C5_JOIN = (who, room) => 'open ' + who.toLowerCase() + ' /room/' + (room || 'tea') + '?name=' + who;
/* c19l3: a chat room */
var C5_CHAT_CTOR = `  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS messages " +
      "(id INTEGER PRIMARY KEY, line TEXT)");
  }

`;
var C5_CHAT_TELL = `  tell(text, except) {
    const all = this.ctx.getWebSockets();
    for (const s of all) {
      if (s !== except) s.send(text);
    }
  }

`;
var C5_CHAT_HISTORY = `    const last = this.ctx.storage.sql.exec(
      "SELECT line FROM messages " +
      "ORDER BY id DESC LIMIT 3").toArray();
    for (const row of last.reverse()) {
      server.send(row.line);
    }
`;
var C5_CHAT_SAVE = `    this.ctx.storage.sql.exec(
      "INSERT INTO messages (line) " +
      "VALUES (?)", line);
`;
var C5_CHAT = (stage) => C5_IMP + `
export class Chat extends DurableObject {
` + (stage === 0 ? `  // accept each socket, keep its name with
  // it, and pass every message to everyone
` : (stage >= 2 ? C5_CHAT_CTOR : '') + (stage === 3 ? C5_CHAT_TELL : '') + C5_ACCEPT('client', `    server.serializeAttachment({ name });
` + (stage === 3 ? `    this.tell(name + " joined", server);
` : '') + (stage >= 2 ? C5_CHAT_HISTORY : '')) + `
  async webSocketMessage(ws, message) {
    const { name } =
      ws.deserializeAttachment();
` + (stage === 1 ? C5_TO_ALL('name + ": " + message') : `    const line = name + ": " + message;
` + C5_CHAT_SAVE + (stage === 3 ? `    this.tell(line);
` : C5_TO_ALL('line'))) + `  }
` + (stage === 3 ? `
  async webSocketClose(ws, code, reason) {
    const { name } =
      ws.deserializeAttachment();
    this.tell(name + " left", ws);
    ws.close(code, reason);
  }
` : '')) + `}
` + C5_DOOR('CHATS', C5_ROOMPICK);
var C5_ENTER = (who, room) => 'open ' + who.toLowerCase() + ' /chat/' + (room || 'tea') + '?name=' + who;

COURSE_CF.units.push(
  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'c19', title: 'Real time',
    lessons: [
      {
        id: 'c19l1', title: 'A line that stays open', blurb: 'WebSockets, with a Durable Object at the far end',
        steps: [
          { t: 'learn', h: 'Ask, answer, and stay',
            md: 'An ordinary request ends with its answer. A WebSocket starts as a request too, a GET with the header `Upgrade: websocket`, and if it’s answered `101 Switching Protocols`, the connection stays open. Then either end can send a message whenever it likes.\n\nIn these lessons, `open ann /` is a person called ann connecting, `send ann Hello` is ann sending a message, and the lines under it show what each person receives. Here the Worker passes the connection to a Durable Object, which answers every message.',
            dos: { ECHO: 'Echo' }, req: ['GET /', 'open ann /', 'send ann Hello', 'send ann Anyone there?'],
            code: C5_ECHO('client') },
          { t: 'choice', q: 'Which answer to the first request means the WebSocket is open?',
            opts: ['101 Switching Protocols', '200 OK', '201 Created', '426 Upgrade Required'], a: 0,
            why: '101 says the connection is switching from HTTP to the WebSocket protocol. 426 is the Worker saying it wanted a WebSocket and didn’t get one.' },
          { t: 'learn', h: 'Two ends',
            md: '`new WebSocketPair()` makes a connection with two ends. `Object.values(pair)` gives them as `[client, server]`. The server’s end stays in the object, accepted with `this.ctx.acceptWebSocket(server)`; the client’s end goes back in the answer, `{ status: 101, webSocket: client }`, and from there to the browser.\n\nAfter that, each message from the browser calls the object’s `webSocketMessage(ws, message)`, and `ws.send(text)` sends one back.',
            norun: true, code: `const pair = new WebSocketPair();\nconst [client, server] =\n  Object.values(pair);\nthis.ctx.acceptWebSocket(server);\nreturn new Response(null,\n  { status: 101, webSocket: client });` },
          { t: 'learn', h: 'The wrong end', oops: true,
            md: 'Hand back the server’s end, which the object has just accepted, and the runtime refuses: that end belongs to the object, and the browser needs the other one.',
            dos: { ECHO: 'Echo' }, req: ['open ann /'],
            code: C5_ECHO('server') },
          { t: 'blank', q: 'Keep the server’s end in the object', code: `const [client, server] =\n  Object.values(new WebSocketPair());\nthis.ctx.___(server);`, gaps: ['acceptWebSocket'],
            opts: ['acceptWebSocket', 'accept', 'connect', 'listen'],
            why: 'The server’s end also has its own `accept()`, the standard way. `this.ctx.acceptWebSocket` is the one that lets the object sleep while the connection stays open, as the next lesson shows.' },
          { t: 'learn', h: 'Check at the door',
            md: 'Durable Objects are billed for each request they receive. So the Worker checks the `Upgrade` header first, and turns anything else away with 426, before an object is woken for nothing.\n\nThe Worker then picks the object, here one for each room named in the address, and hands the whole request to it with `stub.fetch(request)`. The object’s own `fetch` makes the pair and accepts it.' },
          { t: 'choice', q: 'Why does the Worker check the `Upgrade` header, rather than leaving it to the object?',
            opts: ['A refused request never reaches the object, which bills per request', 'Durable Objects can’t read the headers of a request', 'The object would answer 200 to a plain GET, not 426', 'Only the Worker in front is allowed to send a 101'], a: 0,
            why: 'The Worker turns bad requests away cheaply. The object only sees the ones it has work to do for.' },
          { t: 'code', q: 'The `Room` class is written: it accepts a socket and numbers each message it hears. Write the Worker. Turn away anything without `Upgrade: websocket` with 426 and the text `Expected a WebSocket`. Pass the rest to the object for the room named in the address, /room/NAME, with `stub.fetch(request)`.',
            dos: { ROOMS: 'Room' }, reqs: ['GET /room/tea', 'open ann /room/tea', 'send ann Hello', 'open bo /room/cake', 'send bo Hi', 'send ann Still here'],
            starter: C5_COUNTER(false),
            must: [[/\.fetch\s*\(\s*request\s*\)/, 'Hand the request to the room’s object: `env.ROOMS.getByName(room).fetch(request)`.']],
            nudge: 'Two jobs: the check at the door, then the room’s name from the path, and the object for that name.',
            hint: '`if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 });`, then `const room = new URL(request.url).pathname.split("/")[2];` and `return env.ROOMS.getByName(room).fetch(request);`.',
            sol: C5_COUNTER(true) }
        ]
      },
      {
        id: 'c19l2', title: 'Everyone in the room', blurb: 'Send to every socket, know who’s who, and let the object sleep',
        steps: [
          { t: 'learn', h: 'Send it to everyone',
            md: '`this.ctx.getWebSockets()` lists every socket the object has accepted and that is still open. Sending a message to each of them is a broadcast.\n\nAnn and Bo are in the tea room, and Cy is in another room, with an object of its own, so only Ann and Bo hear.',
            dos: { ROOMS: 'Room' }, req: [C5_JOIN('Ann'), C5_JOIN('Bo'), C5_JOIN('Cy', 'cake'), 'send ann Hello'],
            code: C5_BROADCAST },
          { t: 'choice', q: 'Ann sends a message, and the object sends it to every socket from `getWebSockets()`. Who receives it?',
            opts: ['Everyone in Ann’s room, Ann included', 'Everyone in the room except Ann', 'Only Ann', 'Everyone connected to any room'], a: 0,
            why: 'Ann’s own socket is in the list too. Leave it out with `if (s !== ws)` if the sender shouldn’t get their message back.' },
          { t: 'learn', h: 'Hibernation',
            md: 'An object holding sockets accepted with `acceptWebSocket` doesn’t have to stay in memory. After about ten seconds with nothing to do, it hibernates: it’s removed from memory, and the sockets stay connected. The next message wakes it, the constructor runs again, and its fields start from scratch. That saves money, because a hibernating object isn’t billed for its time.\n\nThis room kept the names in a `Map`. After a quiet half-minute, it has forgotten them.',
            dos: { ROOMS: 'Room' }, req: [C5_JOIN('Ann'), C5_JOIN('Bo'), 'send ann Hello', 'wait 30', 'send bo Hi Ann'],
            code: C5_NAMED(false, false) },
          { t: 'learn', h: 'Attachments',
            md: 'A socket can carry a small value of its own that survives hibernation: `server.serializeAttachment({ name })` stores it, and `ws.deserializeAttachment()` gives it back, or `null` if there’s none. It’s copied, and kept up to 16 KB.\n\nNow the names survive the quiet half-minute.',
            dos: { ROOMS: 'Room' }, req: [C5_JOIN('Ann'), C5_JOIN('Bo'), 'send ann Hello', 'wait 30', 'send bo Hi Ann'],
            code: C5_NAMED(true, false) },
          { t: 'choice', q: 'A room’s object hibernates, and wakes for a new message. What has it still got?',
            opts: ['Its sockets and their attachments; its fields start again', 'Its fields; the sockets have to reconnect', 'Everything, exactly as it was', 'Nothing: every socket is closed when it sleeps'], a: 0,
            why: 'Hibernation keeps the connections and what’s attached to them, and its storage. Anything only in memory goes.' },
          { t: 'learn', h: 'When someone leaves',
            md: 'When a client closes its end, the object’s `webSocketClose(ws, code, reason, wasClean)` runs. Reply with `ws.close(code, reason)` to finish the closing handshake, and tell the others.\n\nThe closing socket can still be in `getWebSockets()` while this runs, so it’s left out by hand.',
            dos: { ROOMS: 'Room' }, req: [C5_JOIN('Ann'), C5_JOIN('Bo'), 'close ann', 'send bo Anyone?'],
            code: C5_NAMED(true, true) },
          { t: 'order', q: 'Put the lines of the object’s `fetch` in order',
            lines: ['const pair = new WebSocketPair();', 'const [client, server] = Object.values(pair);', 'this.ctx.acceptWebSocket(server);', 'return new Response(null, { status: 101, webSocket: client });'],
            why: 'Make the pair, take its two ends, keep the server’s, and send the client’s back in the 101.' },
          { t: 'code', q: 'This room keeps names in a `Map`, so after it hibernates every message comes from `undefined`. Keep each name with its socket instead: `serializeAttachment({ name })` when it’s accepted, and `deserializeAttachment()` when a message arrives.',
            dos: { ROOMS: 'Room' }, reqs: [C5_JOIN('Ann'), C5_JOIN('Bo'), 'send ann Hello', 'wait 30', 'send bo Hi Ann', 'send ann Hi Bo'],
            starter: C5_NAMED(false, false),
            nudge: 'The name has to travel with the socket, not live in the object’s memory.',
            hint: 'In `fetch`, after accepting: `server.serializeAttachment({ name });`. In `webSocketMessage`: `const { name } = ws.deserializeAttachment();`. The `Map` can go.',
            sol: C5_NAMED(true, false) }
        ]
      },
      {
        id: 'c19l3', title: 'Build: a chat room', blurb: 'Three stages: talk, catch up on what was said, and hear who comes and goes', build: true,
        steps: [
          { t: 'learn', h: 'A room of your own',
            md: 'This build makes a chat room: one Durable Object for each room, holding everyone’s connection, with the history in its SQL storage so a newcomer can catch up. The Worker in front is written for you: it checks the `Upgrade` header and passes /chat/ROOM to that room’s object, with the person’s name in `?name=`.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write the `Chat` class. Its `fetch` accepts the server’s end with `acceptWebSocket`, keeps the `name` from the address as the socket’s attachment, and answers 101 with the client’s end. Its `webSocketMessage` sends `Name: message`, such as `Ann: Hello`, to everyone in the room.',
            dos: { CHATS: 'Chat' }, reqs: [C5_ENTER('Ann'), C5_ENTER('Bo'), 'send ann Hello', 'send bo Hi Ann', C5_ENTER('Cy', 'cake'), 'send cy Anyone?'],
            starter: C5_CHAT(0),
            must: [[/acceptWebSocket\s*\(/, 'Accept the server’s end in a way that lets the room hibernate: `this.ctx.acceptWebSocket(server)`.']],
            nudge: 'It’s the last lesson’s room, with the name in an attachment.',
            hint: 'In `fetch`: read `name` from `new URL(request.url).searchParams`, make the pair, `this.ctx.acceptWebSocket(server); server.serializeAttachment({ name });` and return the 101. In `webSocketMessage`: `const { name } = ws.deserializeAttachment();` and send `name + ": " + message` to each of `this.ctx.getWebSockets()`.',
            sol: C5_CHAT(1) },
          { t: 'code', carry: true, q: 'Stage 2. Keep every line in the object’s SQL storage, in a `messages` table made in the constructor with an `id INTEGER PRIMARY KEY` and a `line`. Save each line, such as `Ann: Hello`, before sending it. When someone joins, send them the last three lines, oldest first.',
            dos: { CHATS: 'Chat' }, reqs: [C5_ENTER('Ann'), 'send ann One', 'send ann Two', 'wait 300', 'send ann Three', 'send ann Four', C5_ENTER('Bo'), 'send bo Hi'],
            starter: C5_CHAT(1) + `\n`,
            must: [[/sql\.exec\s*\(/, 'Keep the lines in the object’s SQL storage: `this.ctx.storage.sql.exec(…)`.'], [/CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS/i, 'Make the table in the constructor with `CREATE TABLE IF NOT EXISTS messages (…)`: the constructor runs again each time the room wakes.']],
            nudge: 'The newest three, in reverse: `ORDER BY id DESC LIMIT 3`, then turn the list round before sending.',
            hint: 'Constructor: `super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, line TEXT)");`. In `webSocketMessage`: `const line = name + ": " + message;`, then `INSERT INTO messages (line) VALUES (?)` with `line`, then send `line` to everyone. In `fetch`, after accepting: `const last = this.ctx.storage.sql.exec("SELECT line FROM messages ORDER BY id DESC LIMIT 3").toArray();` and `for (const row of last.reverse()) server.send(row.line);`.',
            sol: C5_CHAT(2) },
          { t: 'code', carry: true, q: 'Stage 3. Comings and goings. When someone joins, everyone else hears `Bo joined`. When someone closes their connection, the others hear `Ann left`, and the object replies with `ws.close(code, reason)`. A helper method, `tell(text, except)`, that sends to every socket but one, keeps it short.',
            dos: { CHATS: 'Chat' }, reqs: [C5_ENTER('Ann'), C5_ENTER('Bo'), 'send bo Hi Ann', 'close ann', C5_ENTER('Cy'), 'send cy Hello Bo'],
            starter: C5_CHAT(2) + `\n`,
            must: [[/async\s+webSocketClose\s*\(/, 'Add `async webSocketClose(ws, code, reason) { … }` to tell the others, and reply with `ws.close(code, reason)`.']],
            nudge: 'The newcomer’s own socket is already in `getWebSockets()` when the others are told, so leave it out.',
            hint: '`tell(text, except) { for (const s of this.ctx.getWebSockets()) { if (s !== except) s.send(text); } }`. In `fetch`, after the attachment: `this.tell(name + " joined", server);`. Then `async webSocketClose(ws, code, reason) { const { name } = ws.deserializeAttachment(); this.tell(name + " left", ws); ws.close(code, reason); }`.',
            sol: C5_CHAT(3),
            why: 'A real chat room: one object per room, so everyone in it sees the same conversation in the same order; history in its own database, so latecomers catch up; and hibernation, so a quiet room costs almost nothing while everyone stays connected.' }
        ]
      }
    ]
  }
);

/* ── c20: in production ── */
var C5_REPORT = (staged, logged) => `async function report(env) {
  const text = await env.STORE.get("report");
  if (!text) {
    throw new Error("Report not found");
  }
  return text;
}

export default {
  async fetch(request, env) {
    try {
      return new Response(await report(env));
    } catch (err) {
` + (logged ? `      console.error(err);
` : '') + `      const body =
        { error: "Something went wrong" };
` + (staged ? `      if (env.ENVIRONMENT === "staging") {
        body.detail = err.message;
      }
` : `      body.detail = err.message;
`) + `      return Response.json(body,
        { status: 500 });
    }
  },
};`;
var C5_LOG_EX = `export default {
  async fetch(request) {
    const url = new URL(request.url);
    const res = Response.json({ ok: true });
    console.log({
      method: request.method,
      path: url.pathname,
      status: res.status,
    });
    return res;
  },
};`;
var C5_LIMIT_EX = `export default {
  async fetch(request, env) {
    const key =
      request.headers.get("X-API-Key");
    const { success } =
      await env.LIMITER.limit({ key });
    if (!success) {
      return Response.json(
        { error: "Too many requests" },
        { status: 429 });
    }
    return Response.json({ ok: true });
  },
};`;
var C5_ORDER_LOG = (fixed) => `export default {
  async fetch(request) {
    const { tea, qty } = await request.json();
    console.log(` + (fixed ? `{ event: "order", tea, qty }` : `"Order: " + qty + " " + tea`) + `);
    return Response.json({ ok: true },
      { status: 201 });
  },
};`;
var C5_ORDER_LIMIT = (fixed) => `export default {
  async fetch(request, env) {
` + (fixed ? `    const key =
      request.headers.get("X-API-Key");
    const { success } =
      await env.LIMITER.limit({ key });
    if (!success) {
      return Response.json(
        { error: "Too many orders" },
        { status: 429 });
    }
` : '') + `    const { tea, qty } = await request.json();
    return Response.json(
      { ordered: tea, qty }, { status: 201 });
  },
};`;
var C5_BUY = (who, tea, qty) => 'POST /orders {"tea":"' + tea + '","qty":' + qty + '} | X-API-Key: ' + who;
/* c20l3: ready for launch */
var C5_SHIP_POST = (limit) => `  if (request.method === "POST") {
` + (limit ? `    const key =
      request.headers.get("X-API-Key");
    const { success } =
      await env.LIMITER.limit({ key });
    if (!success) {
      return Response.json(
        { error: "Too many orders" },
        { status: 429 });
    }
` : '') + `    const { id, tea, qty } =
      await request.json();
    if (!tea) {
      throw new Error("No tea given");
    }
    await env.ORDERS.put("order:" + id,
      JSON.stringify({ tea, qty,
        at: Date.now() }));
    return Response.json({ id },
      { status: 201 });
  }
  const list = await env.ORDERS
    .list({ prefix: "order:" });
  return Response.json(
    list.keys.map((k) => k.name.slice(6)));
`;
var C5_SHIP0 = `export default {
  async fetch(request, env) {
` + C5_SHIP_POST(false).replace(/^/gm, '  ').replace(/^ +$/gm, '') + `  },
};`;
var C5_SHIP_FETCH = `  async fetch(request, env) {
    let res;
    try {
      res = await handle(request, env);
    } catch (err) {
      console.error(err);
      res = Response.json(
        { error: "Something went wrong" },
        { status: 500 });
    }
    console.log({
      method: request.method,
      path: new URL(request.url).pathname,
      status: res.status,
    });
    return res;
  },
`;
var C5_SHIP_JOBS = `const DAY = 24 * 60 * 60 * 1000;

async function tidy(env) {
  const list = await env.ORDERS
    .list({ prefix: "order:" });
  for (const k of list.keys) {
    const order =
      await env.ORDERS.get(k.name, "json");
    if (Date.now() - order.at > DAY) {
      await env.ORDERS.delete(k.name);
    }
  }
}

async function weekly(env) {
  const list = await env.ORDERS
    .list({ prefix: "order:" });
  console.log({ event: "weekly",
    orders: list.keys.length });
}

`;
var C5_SHIP_CRON = `
  async scheduled(controller, env) {
    switch (controller.cron) {
      case "0 * * * *":
        await tidy(env);
        break;
      case "0 9 * * 1":
        await weekly(env);
        break;
    }
  },
`;
var C5_SHIP = (limit, jobs) => (jobs ? C5_SHIP_JOBS : '') + `async function handle(request, env) {
` + C5_SHIP_POST(limit) + `}

export default {
` + C5_SHIP_FETCH + (jobs ? C5_SHIP_CRON : '') + `};`;
var C5_SHIP1 = C5_SHIP(false, false), C5_SHIP2 = C5_SHIP(true, false), C5_SHIP3 = C5_SHIP(true, true);
var C5_PLACE = (id, tea, who) => 'POST /orders {"id":"' + id + '"' + (tea ? ',"tea":"' + tea + '","qty":1' : '') + '}' + (who ? ' | X-API-Key: ' + who : '');

COURSE_CF.units.push(
  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'c20', title: 'In production',
    lessons: [
      {
        id: 'c20l1', title: 'Staging and production', blurb: 'One Worker, deployed more than once, with settings for each',
        steps: [
          { t: 'learn', h: 'Two copies of one Worker',
            md: 'Before a change reaches customers, it’s worth trying somewhere that looks just like the real thing. Wrangler’s environments do that: each section under `env` describes another copy of the same Worker.\n\n`npx wrangler deploy --env staging` deploys a separate Worker called `tea-shop-staging`, with that section’s settings; `--env production` deploys `tea-shop-production`. The code is the same; `env.ENVIRONMENT` says which copy it’s running in.',
            norun: true, code: `{\n  "name": "tea-shop",\n  "main": "src/index.js",\n  "vars": { "ENVIRONMENT": "development" },\n  "env": {\n    "staging": {\n      "vars": { "ENVIRONMENT": "staging" }\n    },\n    "production": {\n      "vars": { "ENVIRONMENT": "production" }\n    }\n  }\n}` },
          { t: 'learn', h: 'What isn’t inherited',
            md: 'An environment inherits some settings from the top of the file, such as `main`. But `vars` and bindings (KV namespaces, D1 databases, queues and the rest) aren’t inherited: each environment lists its own, or has none. That’s deliberate: staging shouldn’t write to production’s database by accident.\n\nSecrets belong to one environment too. Set one with `--env`; it takes effect at once, as a new version. On your own computer, `wrangler dev` reads secrets from `.dev.vars`, or `.dev.vars.staging` for staging.',
            norun: true, code: `npx wrangler secret put KEY --env staging\nnpx wrangler secret put KEY --env production\nnpx wrangler dev --env staging` },
          { t: 'choice', q: 'The top of the Wrangler file has `"vars": { "API_HOST": "example.com" }`. The staging section has no `vars`. What does the staging Worker get?',
            opts: ['No `API_HOST` at all: vars aren’t inherited', '`API_HOST` set to example.com, copied from the top', '`API_HOST` set to staging.example.com', 'An error from Wrangler when it deploys'], a: 0,
            why: 'Variables and bindings must be listed in every environment that needs them. A missing one is `undefined` in the Worker, so check each environment’s list.' },
          { t: 'type', q: 'Type the command that deploys the staging environment of a Worker. It starts with npx wrangler.',
            answers: ['npx wrangler deploy --env staging', 'npx wrangler deploy -e staging', 'npx wrangler deploy --env=staging', 'npx wrangler deploy -e=staging', 'wrangler deploy --env staging', 'wrangler deploy -e staging'],
            why: '`--env` (or `-e`) picks the section. Without it, Wrangler deploys the settings at the top of the file.' },
          { t: 'learn', h: 'Same code, different settings',
            md: 'Here a report is missing, and the Worker answers 500. On staging, the people testing want the reason in the answer; on production, customers should see only the polite message, while the reason goes to the logs with `console.error`.\n\nThis run is the staging copy, so `env.ENVIRONMENT` is `staging`.',
            vars: { ENVIRONMENT: 'staging' }, kv: { STORE: {} }, req: ['GET /report'],
            code: C5_REPORT(true, true) },
          { t: 'learn', h: 'A new version, a little at a time',
            md: 'Even after staging, a change can misbehave under real traffic. A gradual deployment sends it a share of the requests first. `npx wrangler versions upload` makes a new version without sending it any traffic; `npx wrangler versions deploy` asks how to split the traffic between two versions, say 10 per cent to the new one, and later 100.\n\nIf the errors climb, `npx wrangler rollback` puts a version you choose back on all the traffic. Bindings aren’t rolled back with it, so data that a new version changed stays changed.',
            norun: true, code: `npx wrangler versions upload\nnpx wrangler versions deploy\nnpx wrangler rollback` },
          { t: 'order', q: 'Try a change on staging, then roll it out to production a little at a time. Put the commands in order.',
            lines: ['npx wrangler deploy --env staging', 'npx wrangler versions upload --env production', 'npx wrangler versions deploy --env production'],
            why: 'Staging first. Then upload the version to production without traffic, and deploy it with a share of the traffic.' },
          { t: 'choice', q: 'Ten minutes into a gradual deployment, errors from the new version climb. What’s the quickest way back?',
            opts: ['`npx wrangler rollback` to the version before', 'Delete the Worker, and deploy the old code again', 'Wait for the deployment to reach 100 per cent', '`npx wrangler secret put` to reset the settings'], a: 0,
            why: 'A rollback makes a new deployment that sends all the traffic to the version you pick, without building anything.' },
          { t: 'code', q: 'This Worker puts the error’s message into every answer, production included, and logs nothing. Add `detail: err.message` to the answer only when `env.ENVIRONMENT` is `staging`, and always log the error with `console.error(err)`, first thing in the `catch`.',
            vars: { ENVIRONMENT: 'staging' }, kv: { STORE: {} }, logs: true, reqs: ['GET /report'],
            alt: { vars: { ENVIRONMENT: 'production' }, msg: 'On production, the answer must hold only `{ error: "Something went wrong" }`: add the detail only when `env.ENVIRONMENT === "staging"`.' },
            starter: C5_REPORT(false, false),
            nudge: 'The same code runs on both copies, so the decision has to be made from `env`, while the request is answered.',
            hint: 'In the `catch`: `console.error(err);`, then `const body = { error: "Something went wrong" };` and `if (env.ENVIRONMENT === "staging") body.detail = err.message;`, then return it with status 500.',
            sol: C5_REPORT(true, true) }
        ]
      },
      {
        id: 'c20l2', title: 'Logs and limits', blurb: 'Logs you can search, and a rate limit that’s built in',
        steps: [
          { t: 'learn', h: 'Logs you can search',
            md: 'Workers Logs keeps what your Worker logs, and lets you search it in the dashboard. New Workers have it switched on; older ones need `"observability": { "enabled": true }` in the Wrangler file.\n\nLog objects, not sentences. Each key of a logged object becomes a field you can filter and count by: every request with `status` 500, every order for one tea. A sentence can only be searched as text.',
            req: ['GET /teas', 'POST /orders'],
            code: C5_LOG_EX },
          { t: 'choice', q: 'Which line lets you filter Workers Logs by `user_id`?',
            opts: ['console.log({ user_id: 123 })', 'console.log("user_id: " + 123)', 'console.log("user", 123)', 'console.log(`user_id=${123}`)'], a: 0, mono: true,
            why: 'Only a logged object gives Workers Logs a field called `user_id`. The others are one message each, searchable only as text.' },
          { t: 'learn', h: 'Errors that get noticed',
            md: '`console.error(err)` logs at the error level, with the error and where it was thrown, which is what Cloudflare’s error tracking, Workers Issues, looks for when it groups failures. `head_sampling_rate` keeps a share of requests’ logs when there are too many to keep them all: 0.1 is one in ten.\n\nFor watching live, `npx wrangler tail` streams each request and its logs to your terminal, as Level 2 showed.',
            norun: true, code: `{\n  "observability": {\n    "enabled": true,\n    "head_sampling_rate": 0.1\n  }\n}` },
          { t: 'learn', h: 'A limit that’s built in',
            md: 'Level 3 counted requests in KV to limit them. The Rate Limiting binding does the counting for you. In the Wrangler file, `ratelimits` names the binding, gives it a `namespace_id`, and sets `simple: { limit, period }`, where the period is 10 or 60 seconds. `await env.LIMITER.limit({ key })` counts one call for that key, and says whether it’s within the limit with `success`.\n\nThe real limits are counted in each Cloudflare location separately, and updated in the background, so a burst can go a little over. Here the limit is two a minute, counted exactly.',
            limits: { LIMITER: { limit: 2, period: 60 } }, req: ['GET / | X-API-Key: ann', 'GET / | X-API-Key: ann', 'GET / | X-API-Key: ann', 'GET / | X-API-Key: bo', 'wait 60', 'GET / | X-API-Key: ann'],
            code: C5_LIMIT_EX },
          { t: 'blank', q: 'Count this call against the caller’s limit', code: `const { success } =\n  await env.LIMITER.___({ key: user });`, gaps: ['limit'],
            opts: ['limit', 'check', 'count', 'allow'],
            why: '`limit` both counts the call and answers. `success` is `false` once the key has used up its share of the period.' },
          { t: 'choice', q: 'Which `period` can a rate limiting binding have?',
            opts: ['10 or 60 seconds', 'Any number of seconds', 'One minute, one hour or one day', 'Whatever the `limit` is'], a: 0,
            why: 'The binding takes `period: 10` or `period: 60`, and nothing else. For longer windows, count yourself, in KV or a Durable Object.' },
          { t: 'choice', q: 'Why might a caller get a few more requests through than the binding’s limit?',
            opts: ['Each location counts separately, and the counts catch up in the background', 'The first request of every minute isn’t counted', 'The limit only counts requests that succeed', 'Requests with a body are counted as half'], a: 0,
            why: 'It’s built to be fast rather than exact. For a limit that must never be exceeded, such as stock, count in one Durable Object instead.' },
          { t: 'code', q: 'This Worker logs each order as a sentence. Log one object instead: `{ event: "order", tea, qty }`.',
            logs: true, reqs: ['POST /orders {"tea":"Mint","qty":2}', 'POST /orders {"tea":"Green","qty":1}'],
            starter: C5_ORDER_LOG(false),
            nudge: 'The object’s keys can be written short: `{ tea }` is the same as `{ tea: tea }`.',
            hint: '`console.log({ event: "order", tea, qty });`.',
            sol: C5_ORDER_LOG(true) },
          { t: 'code', q: 'Limit each caller to three orders a minute with the binding `env.LIMITER`, keyed by the `X-API-Key` header. Over the limit, answer 429 with `{ error: "Too many orders" }`.',
            limits: { LIMITER: { limit: 3, period: 60 } }, reqs: [C5_BUY('ann', 'Mint', 1), C5_BUY('ann', 'Green', 2), C5_BUY('ann', 'Mint', 1), C5_BUY('ann', 'Mint', 3), C5_BUY('bo', 'Green', 1), 'wait 60', C5_BUY('ann', 'Mint', 1)],
            starter: C5_ORDER_LIMIT(false),
            must: [[/env\.LIMITER\.limit\s*\(/, 'Count with the binding: `await env.LIMITER.limit({ key })`.']],
            nudge: 'Ask the limiter first, and only take the order if `success` is true.',
            hint: '`const key = request.headers.get("X-API-Key"); const { success } = await env.LIMITER.limit({ key }); if (!success) return Response.json({ error: "Too many orders" }, { status: 429 });`, before reading the order.',
            sol: C5_ORDER_LIMIT(true) }
        ]
      },
      {
        id: 'c20l3', title: 'Build: ready for launch', blurb: 'Three stages: a log line and a safe answer for every request, a limit, and jobs on a timetable', build: true,
        steps: [
          { t: 'learn', h: 'Before the doors open',
            md: 'This build takes a small orders API and makes it ready for real customers: every request leaves a line in the logs that can be searched, a mistake gives a polite answer and an error someone will see, no one caller can flood it, and two jobs run on a timetable.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Move the body of `fetch` into `async function handle(request, env)`. `fetch` calls it inside `try`. If it throws, log the error with `console.error(err)` and answer 500 with `{ error: "Something went wrong" }`. Either way, then log one object, `{ method, path, status }`, and return the answer.',
            kv: { ORDERS: {} }, stored: true, logs: true, reqs: [C5_PLACE('o1', 'Mint'), C5_PLACE('o2'), 'GET /orders'],
            starter: C5_SHIP0,
            must: [[/async\s+function\s+handle\s*\(/, 'Move the work into `async function handle(request, env) { … }`.'], [/console\.error\s*\(/, 'Log a thrown error with `console.error(err)`.']],
            nudge: 'Keep the answer in a variable, `let res;`, so that one log line after the `try` covers both paths.',
            hint: '`let res; try { res = await handle(request, env); } catch (err) { console.error(err); res = Response.json({ error: "Something went wrong" }, { status: 500 }); } console.log({ method: request.method, path: new URL(request.url).pathname, status: res.status }); return res;`.',
            sol: C5_SHIP1 },
          { t: 'code', carry: true, q: 'Stage 2. Before taking an order, check the caller’s limit with `env.LIMITER`, keyed by the `X-API-Key` header: two orders a minute. Over the limit, answer 429 with `{ error: "Too many orders" }`, and save nothing.',
            kv: { ORDERS: {} }, stored: true, logs: true, limits: { LIMITER: { limit: 2, period: 60 } },
            reqs: [C5_PLACE('o1', 'Mint', 'ann'), C5_PLACE('o2', 'Green', 'ann'), C5_PLACE('o3', 'Mint', 'ann'), C5_PLACE('o4', 'Mint', 'bo'), 'GET /orders'],
            starter: C5_SHIP1 + `\n`,
            must: [[/env\.LIMITER\.limit\s*\(/, 'Count with the binding: `await env.LIMITER.limit({ key })`.']],
            nudge: 'The check goes at the top of the POST branch of `handle`, so a refused order never reaches `put`.',
            hint: 'In `handle`, first thing for a POST: `const key = request.headers.get("X-API-Key"); const { success } = await env.LIMITER.limit({ key }); if (!success) return Response.json({ error: "Too many orders" }, { status: 429 });`.',
            sol: C5_SHIP2 },
          { t: 'code', carry: true, q: 'Stage 3. Two Cron Triggers call one `scheduled(controller, env)`. Tell them apart with `controller.cron`. `"0 * * * *"`, every hour, deletes orders whose `at` is more than a day old. `"0 9 * * 1"`, Mondays at 9:00 UTC, logs `{ event: "weekly", orders }` with the number of orders kept.',
            kv: { ORDERS: {} }, stored: true, logs: true, limits: { LIMITER: { limit: 2, period: 60 } },
            reqs: [C5_PLACE('o1', 'Mint', 'ann'), 'wait 90000', C5_PLACE('o2', 'Green', 'ann'), 'cron 0 * * * *', 'GET /orders', 'cron 0 9 * * 1'],
            starter: C5_SHIP2 + `\n`,
            must: [[/async\s+scheduled\s*\(/, 'Add `async scheduled(controller, env) { … }` beside `fetch`.'], [/controller\.cron/, 'Tell the two schedules apart with `controller.cron`.']],
            nudge: 'A `switch` on `controller.cron`, with a function for each job. A day is `24 * 60 * 60 * 1000` milliseconds, as `Date.now()` counts.',
            hint: '`async scheduled(controller, env) { switch (controller.cron) { case "0 * * * *": await tidy(env); break; case "0 9 * * 1": await weekly(env); break; } }`. `tidy` lists `order:` keys, reads each with `get(k.name, "json")`, and deletes it if `Date.now() - order.at > DAY`. `weekly` lists them and logs `{ event: "weekly", orders: list.keys.length }`. In the Wrangler file: `"triggers": { "crons": ["0 * * * *", "0 9 * * 1"] }`.',
            sol: C5_SHIP3,
            why: 'Ready for real customers: every request leaves a log line you can search, a mistake becomes a polite 500 and an error someone will see, no caller can flood the orders, and the tidying and the weekly report run by themselves. That completes Level 5, and the Cloudflare course.' }
        ]
      }
    ]
  }
);
