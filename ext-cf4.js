/* Cloudflare, Level 4 (units 13 to 16): Durable Objects (one instance for each name, its storage, SQL and alarms), Queues (work done
   after the answer, with retries), and a whole site (static assets in front of a Worker, and a Worker in front of them).
   The practice runtime gained Durable Objects (`dos: { BINDING: 'Class' }`), queues (`queues: { BINDING: 'name' }` with a `queue NAME`
   step that delivers a batch), and static assets (`assets: { '/path': 'body' }`, with `workerFirst`). An object left idle for two minutes
   or more is put to sleep: its memory goes and its storage stays, as in the real thing.
   Facts checked against developers.cloudflare.com on 8 December 2026: Durable Objects get started and SQL storage, Queues batching and
   retries, and static assets routing. */
var C4_IMP = `import { DurableObject } from "cloudflare:workers";
`;
var C4_NAME = `    const name = new URL(request.url)
      .pathname.slice(1);
`;
var C4_LIKES = (body) => C4_IMP + `
export class Post extends DurableObject {
` + body + `}

export default {
  async fetch(request, env) {
` + C4_NAME + `    const post = env.POSTS.getByName(name);
    const likes = await post.like();
    return Response.json({ post: name, likes });
  },
};`;
var C4_LIKE_MEM = `  likes = 0;

  async like() {
    this.likes += 1;
    return this.likes;
  }
`;
var C4_LIKE_STORE = `  async like() {
    const now =
      (await this.ctx.storage.get("likes")) || 0;
    await this.ctx.storage.put("likes", now + 1);
    return now + 1;
  }
`;
var C4_LIKE_LOAD = `  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.likes =
        (await ctx.storage.get("likes")) || 0;
    });
  }

  async like() {
    this.likes += 1;
    await this.ctx.storage.put("likes", this.likes);
    return this.likes;
  }
`;
var C4_ROOMPATH = `    const room = new URL(request.url)
      .pathname.split("/")[2];
`;
var C4_VISITS0 = `// visits counted in this Worker's own memory
const visits = new Map();

export default {
  async fetch(request, env) {
` + C4_ROOMPATH + `    const n = (visits.get(room) || 0) + 1;
    visits.set(room, n);
    return Response.json({ room, visits: n });
  },
};`;
var C4_VISITS = (body) => C4_IMP + `
export class Room extends DurableObject {
` + body + `}

export default {
  async fetch(request, env) {
` + C4_ROOMPATH + `    const stub = env.ROOMS.getByName(room);
    const n = await stub.visit();
    return Response.json({ room, visits: n });
  },
};`;
var C4_VISIT_MEM = `  visits = 0;

  async visit() {
    this.visits += 1;
    return this.visits;
  }
`;
var C4_VISIT_STORE = `  async visit() {
    const n =
      ((await this.ctx.storage.get("visits")) || 0) + 1;
    await this.ctx.storage.put("visits", n);
    return n;
  }
`;
/* c13l3: a poll */
var C4_POLL_WORKER = (voter) => `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const [, , id, action] = url.pathname.split("/");
    const poll = env.POLLS.getByName(id);
    if (request.method === "POST" && action === "vote") {
      const { option } = await request.json();
` + (voter ? `      const voter = request.headers.get("X-Voter");
      const ok = await poll.vote(voter, option);
      if (!ok) {
        return Response.json(
          { error: "You have voted already" },
          { status: 409 });
      }
` : `      await poll.vote(option);
`) + `      return Response.json({ ok: true });
    }
    return Response.json(await poll.results());
  },
};`;
var C4_POLL = (cls, voter) => C4_IMP + `
export class Poll extends DurableObject {
` + cls + `}
` + C4_POLL_WORKER(voter);
var C4_POLL0 = C4_POLL(`  // write vote(option) and results() here
`, false);
var C4_POLL1 = C4_POLL(`  votes = {};

  async vote(option) {
    this.votes[option] = (this.votes[option] || 0) + 1;
  }

  async results() {
    return this.votes;
  }
`, false);
var C4_POLL2 = C4_POLL(`  async vote(option) {
    const votes =
      (await this.ctx.storage.get("votes")) || {};
    votes[option] = (votes[option] || 0) + 1;
    await this.ctx.storage.put("votes", votes);
  }

  async results() {
    return (await this.ctx.storage.get("votes")) || {};
  }
`, false);
var C4_POLL3 = C4_POLL(`  async vote(voter, option) {
    const key = "voter:" + voter;
    if (await this.ctx.storage.get(key)) return false;
    await this.ctx.storage.put(key, true);
    const votes =
      (await this.ctx.storage.get("votes")) || {};
    votes[option] = (votes[option] || 0) + 1;
    await this.ctx.storage.put("votes", votes);
    return true;
  }

  async results() {
    return (await this.ctx.storage.get("votes")) || {};
  }
`, true);
var C4_VOTE = (id, option, who) => 'POST /poll/' + id + '/vote {"option":"' + option + '"}' + (who ? ' | X-Voter: ' + who : '');

COURSE_CF.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'c13', title: 'Durable Objects',
    lessons: [
      {
        id: 'c13l1', title: 'One object for each thing', blurb: 'A single instance for each name, that every request can reach',
        steps: [
          { t: 'learn', h: 'When copies aren’t enough',
            md: 'A Worker runs in hundreds of places at once, and KV copies its data round the world. That suits data that’s read far more than it’s written. It goes wrong when two people change the same thing at the same moment: two likes, read and saved at once, can come out as one.\n\nA Durable Object is the answer. You write a class, and Cloudflare keeps exactly one instance of it for each name, in one place. Every request about the post called tea reaches the same object, and it handles them one after another.',
            dos: { POSTS: 'Post' }, req: ['GET /tea', 'GET /tea', 'GET /cake', 'GET /tea'],
            code: C4_LIKES(C4_LIKE_MEM) },
          { t: 'choice', q: 'Requests arrive for /tea, /cake and /tea again. How many `Post` objects are there?',
            opts: ['Two: one called tea and one called cake', 'One, shared by every post', 'Three, one for each request', 'None: objects only last for one request'], a: 0,
            why: 'There’s one object for each name. Both requests for tea reach the same one, which is why its count goes up to 2.' },
          { t: 'learn', h: 'Stubs, and calling methods',
            md: '`env.POSTS.getByName("tea")` hands back a stub: a stand-in for the object called tea, wherever it happens to be running. Calling a method on the stub sends the call to the object, runs it there, and brings the answer back. That’s RPC, a remote procedure call, and it always gives a promise, so it’s always awaited.\n\nArguments and answers are copied as they travel, so pass plain data: numbers, text, arrays and objects.' },
          { t: 'blank', q: 'Reach the counter called home', code: `const counter = env.COUNTERS.___("home");\nconst n = await counter.add(1);`, gaps: ['getByName'],
            opts: ['getByName', 'get', 'fetch', 'idFromName'],
            why: '`getByName` makes the stub in one go. The older way takes two steps: `env.COUNTERS.get(env.COUNTERS.idFromName("home"))`.' },
          { t: 'learn', h: 'Setting one up',
            md: 'The class is exported from the Worker’s file, extends `DurableObject` from `cloudflare:workers`, and calls `super(ctx, env)` if it has a constructor of its own. In the Wrangler file, the class is declared as a Durable Object with SQLite storage, and a binding gives the Worker its name for it, such as `POSTS`.\n\nInside the class, `this.ctx` is the object’s own state, its storage among it, and `this.env` holds the same bindings as the Worker.' },
          { t: 'choice', q: 'Why does a like counter belong in a Durable Object rather than in KV?',
            opts: ['Every change to one post goes through one object, so none is lost', 'Durable Objects are free and KV isn’t', 'KV can’t store numbers', 'A Durable Object is faster to read from anywhere in the world'], a: 0,
            why: 'KV is quick to read everywhere, but two writes at once can overwrite each other. A Durable Object takes the changes one at a time.' },
          { t: 'code', q: 'This Worker counts visits to each room in a `Map` in its own memory, so each copy of the Worker has its own count. Move the count into a Durable Object: write `export class Room extends DurableObject` with an `async visit()` method that adds one and returns the total, and have the Worker call it through `env.ROOMS.getByName(room)`.',
            dos: { ROOMS: 'Room' }, reqs: ['GET /visit/kitchen', 'GET /visit/kitchen', 'GET /visit/hall', 'GET /visit/kitchen'],
            starter: C4_VISITS0,
            must: [[/class\s+Room\s+extends\s+DurableObject/, 'Write the class: `export class Room extends DurableObject { … }`, and import `DurableObject` from `cloudflare:workers` on the first line.'],
              [/async\s+visit\s*\(/, 'Give the class a method, `async visit() { … }`, that adds one to the count and returns it.'],
              [/getByName\s*\(|idFromName\s*\(/, 'Reach the room’s object with `env.ROOMS.getByName(room)`, and call `visit()` on it.']],
            nudge: 'The count moves into the class, as a field. The Worker keeps the reading of the address, and asks the right object to count.',
            hint: '`export class Room extends DurableObject { visits = 0; async visit() { this.visits += 1; return this.visits; } }`. In `fetch`: `const stub = env.ROOMS.getByName(room);` and `const n = await stub.visit();`. The `Map` can go.',
            sol: C4_VISITS(C4_VISIT_MEM) }
        ]
      },
      {
        id: 'c13l2', title: 'Storage that lasts', blurb: 'An object forgets when it sleeps, and its storage doesn’t',
        steps: [
          { t: 'learn', h: 'Objects go to sleep',
            md: 'An object that hasn’t been used for a little while is shut down, and everything in its memory goes with it. The next request starts a fresh instance, and its fields start from scratch.\n\nHere the tea post gets two likes, nobody visits for five minutes, and the count is back to 1.',
            dos: { POSTS: 'Post' }, req: ['GET /tea', 'GET /tea', 'wait 300', 'GET /tea'],
            code: C4_LIKES(C4_LIKE_MEM) },
          { t: 'learn', h: '`ctx.storage`',
            md: 'Every object has storage of its own, which survives sleeping, restarts and new versions of your code. `this.ctx.storage.get(key)` reads a value, and `put(key, value)` saves one. Values can be numbers, text, arrays or objects.\n\nNothing else can see an object’s storage: not the Worker, and not other objects. Now the likes survive.',
            dos: { POSTS: 'Post' }, req: ['GET /tea', 'GET /tea', 'wait 300', 'GET /tea'],
            code: C4_LIKES(C4_LIKE_STORE) },
          { t: 'choice', q: 'An object has a field, `this.count`, and a value in `ctx.storage`. It sleeps, and wakes for a new request. What’s left?',
            opts: ['The stored value; the field starts again', 'Both', 'The field; the stored value is cleared', 'Neither'], a: 0,
            why: 'Fields live in memory, which goes when the object is shut down. Storage is written to disk, so it’s still there for the next instance.' },
          { t: 'blank', q: 'Save the new total', code: `const n = (await this.ctx.storage.get("n")) || 0;\nawait this.ctx.storage.___("n", n + 1);`, gaps: ['put'],
            opts: ['put', 'set', 'save', 'write'],
            why: 'The storage API reads with `get` and writes with `put`, as KV does. Unlike KV, an object’s writes are seen at once by its next read.' },
          { t: 'learn', h: 'Load once, when it wakes',
            md: 'Reading storage on every call is fine. Another way is to load what’s needed once, in the constructor, and keep it in a field. `blockConcurrencyWhile` holds every call back until the loading is done, so none of them sees a half-loaded object.\n\nWrites still go to storage straight away, so nothing is lost if the object is shut down.',
            dos: { POSTS: 'Post' }, req: ['GET /tea', 'GET /tea', 'wait 300', 'GET /tea'],
            code: C4_LIKES(C4_LIKE_LOAD) },
          { t: 'choice', q: 'What does `ctx.blockConcurrencyWhile(fn)` in a constructor do?',
            opts: ['Holds calls back until `fn` has finished', 'Runs `fn` on every call', 'Stops the object from ever sleeping', 'Makes `fn` run in another object'], a: 0,
            why: 'Without it, a call could arrive while the stored value was still being read, and see a field that hadn’t been set yet.' },
          { t: 'fix', q: 'The room counter from the last lesson forgets its visits whenever a room goes quiet for a few minutes. Keep the count in the object’s storage instead, under the key `visits`, so that it survives.',
            dos: { ROOMS: 'Room' }, reqs: ['GET /visit/kitchen', 'GET /visit/kitchen', 'wait 300', 'GET /visit/kitchen', 'GET /visit/hall'],
            starter: C4_VISITS(C4_VISIT_MEM),
            must: [[/ctx\.storage\.(get|put)|ctx\.storage\.kv\.(get|put)/, 'Keep the count in storage: read it with `this.ctx.storage.get("visits")` and save it with `this.ctx.storage.put("visits", n)`.']],
            nudge: 'Read the stored count, add one, save it, and return it. The field isn’t needed any more.',
            hint: 'In `visit`: `const n = ((await this.ctx.storage.get("visits")) || 0) + 1; await this.ctx.storage.put("visits", n); return n;`. Remove `visits = 0;`.',
            sol: C4_VISITS(C4_VISIT_STORE) }
        ]
      },
      {
        id: 'c13l3', title: 'Build: a poll', blurb: 'Three stages: count the votes, keep them, and one vote each', build: true,
        steps: [
          { t: 'learn', h: 'Tea or coffee?',
            md: 'This build makes a poll that anyone can vote in. Each poll is a Durable Object, so votes cast at the same moment from opposite sides of the world are all counted. The Worker’s routes are written for you: `POST /poll/ID/vote` with an option, and `GET /poll/ID` for the results.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write the `Poll` class’s two methods. `vote(option)` adds one to that option’s count, in an object such as `{ tea: 2, coffee: 1 }`, and `results()` returns the object.',
            dos: { POLLS: 'Poll' }, reqs: [C4_VOTE('drinks', 'tea'), C4_VOTE('drinks', 'coffee'), C4_VOTE('drinks', 'tea'), 'GET /poll/drinks', C4_VOTE('cake', 'lemon'), 'GET /poll/cake'],
            starter: C4_POLL0,
            must: [[/async\s+vote\s*\(/, 'Add `async vote(option) { … }` to the class.'], [/async\s+results\s*\(/, 'Add `async results() { … }` to the class.']],
            nudge: 'A field holding an object of counts, a method that adds to it, and one that hands it back.',
            hint: 'In the class: `votes = {};`, then `async vote(option) { this.votes[option] = (this.votes[option] || 0) + 1; }` and `async results() { return this.votes; }`.',
            sol: C4_POLL1 },
          { t: 'code', carry: true, q: 'Stage 2. The votes vanish when a poll goes quiet. Keep them in storage instead, under the key `votes`, so that they survive.',
            dos: { POLLS: 'Poll' }, reqs: [C4_VOTE('drinks', 'tea'), C4_VOTE('drinks', 'coffee'), 'wait 300', C4_VOTE('drinks', 'tea'), 'GET /poll/drinks', 'wait 300', 'GET /poll/drinks'],
            starter: C4_POLL1 + `\n`,
            must: [[/ctx\.storage\.(get|put)/, 'Keep the votes in storage: `this.ctx.storage.get("votes")` and `this.ctx.storage.put("votes", votes)`.']],
            nudge: 'Both methods read the counts from storage, and `vote` saves them back.',
            hint: '`async vote(option) { const votes = (await this.ctx.storage.get("votes")) || {}; votes[option] = (votes[option] || 0) + 1; await this.ctx.storage.put("votes", votes); }` and `async results() { return (await this.ctx.storage.get("votes")) || {}; }`.',
            sol: C4_POLL2 },
          { t: 'code', carry: true, q: 'Stage 3. One vote each. The voter’s id comes in the `X-Voter` header: pass it to `vote(voter, option)`. The object remembers who has voted, under keys such as `voter:ann`, and returns `false` for a second vote, without counting it. The Worker then answers 409 with `{ error: "You have voted already" }`. A first vote returns `true`.',
            dos: { POLLS: 'Poll' }, reqs: [C4_VOTE('drinks', 'tea', 'ann'), C4_VOTE('drinks', 'coffee', 'bo'), C4_VOTE('drinks', 'coffee', 'ann'), 'GET /poll/drinks', 'wait 300', C4_VOTE('drinks', 'tea', 'bo'), C4_VOTE('drinks', 'tea', 'cy'), 'GET /poll/drinks'],
            starter: C4_POLL2 + `\n`,
            nudge: 'Before counting, look up the voter’s key. If it’s there, say no. If not, save it, then count as before.',
            hint: 'In the class: `async vote(voter, option) { const key = "voter:" + voter; if (await this.ctx.storage.get(key)) return false; await this.ctx.storage.put(key, true); … count as before …; return true; }`. In the Worker: `const voter = request.headers.get("X-Voter");`, `const ok = await poll.vote(voter, option);`, and if `!ok`, return `Response.json({ error: "You have voted already" }, { status: 409 })`.',
            sol: C4_POLL3,
            why: 'That’s a fair poll: every vote lands, however many arrive at once, nothing is lost when it’s quiet, and nobody votes twice. The same shape works for bookings, game rooms and stock counts.' }
        ]
      }
    ]
  }
);

/* c14: SQL inside an object, and alarms */
var C4_CHAT = C4_IMP + `
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS messages " +
      "(id INTEGER PRIMARY KEY, who TEXT, " +
      "text TEXT)");
  }

  async post(who, text) {
    this.ctx.storage.sql.exec(
      "INSERT INTO messages (who, text) " +
      "VALUES (?, ?)", who, text);
  }

  async latest() {
    return this.ctx.storage.sql.exec(
      "SELECT who, text FROM messages " +
      "ORDER BY id DESC LIMIT 3").toArray();
  }
}

export default {
  async fetch(request, env) {
    const room = new URL(request.url)
      .pathname.split("/")[2];
    const stub = env.ROOMS.getByName(room);
    if (request.method === "POST") {
      const { who, text } = await request.json();
      await stub.post(who, text);
      return new Response(null, { status: 201 });
    }
    return Response.json(await stub.latest());
  },
};`;
var C4_SAY = (room, who, text) => 'POST /room/' + room + ' {"who":"' + who + '","text":"' + text + '"}';
var C4_GAME = (cls) => C4_IMP + `
export class Game extends DurableObject {
` + cls + `}

export default {
  async fetch(request, env) {
    const id = new URL(request.url)
      .pathname.split("/")[2];
    const game = env.GAMES.getByName(id);
    if (request.method === "POST") {
      const { player, points } = await request.json();
      await game.add(player, points);
      return new Response(null, { status: 201 });
    }
    return Response.json(await game.top());
  },
};`;
var C4_GAME0 = C4_GAME(`  // make the table in a constructor, then
  // write add(player, points) and top()
`);
var C4_GAME1 = C4_GAME(`  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS scores " +
      "(id INTEGER PRIMARY KEY, player TEXT, " +
      "points INTEGER)");
  }

  async add(player, points) {
    this.ctx.storage.sql.exec(
      "INSERT INTO scores (player, points) " +
      "VALUES (?, ?)", player, points);
  }

  async top() {
    return this.ctx.storage.sql.exec(
      "SELECT player, points FROM scores " +
      "ORDER BY points DESC LIMIT 3").toArray();
  }
`);
var C4_SCORE = (game, player, points) => 'POST /game/' + game + ' {"player":"' + player + '","points":' + points + '}';
var C4_LOCK = C4_IMP + `
export class Lock extends DurableObject {
  async take(who) {
    const holder =
      await this.ctx.storage.get("holder");
    if (holder && holder !== who) return holder;
    await this.ctx.storage.put("holder", who);
    await this.ctx.storage.setAlarm(
      Date.now() + 10 * 60 * 1000);
    return who;
  }

  async alarm() {
    await this.ctx.storage.delete("holder");
  }
}

export default {
  async fetch(request, env) {
    const room = new URL(request.url)
      .pathname.split("/")[2];
    const who = request.headers.get("X-Who");
    const lock = env.LOCKS.getByName(room);
    const holder = await lock.take(who);
    if (holder !== who) {
      return Response.json({ heldBy: holder },
        { status: 409 });
    }
    return Response.json({ holder: who });
  },
};`;
var C4_BASKET = (add, alarm) => C4_IMP + `
export class Basket extends DurableObject {
  async add(item) {
    const items =
      (await this.ctx.storage.get("items")) || [];
    items.push(item);
    await this.ctx.storage.put("items", items);
` + add + `  }

  async items() {
    return (await this.ctx.storage.get("items")) || [];
  }
` + alarm + `}

export default {
  async fetch(request, env) {
    const id = new URL(request.url)
      .pathname.split("/")[2];
    const basket = env.BASKETS.getByName(id);
    if (request.method === "POST") {
      const { item } = await request.json();
      await basket.add(item);
    }
    return Response.json(await basket.items());
  },
};`;
var C4_BASKET_ADD = `    await this.ctx.storage.setAlarm(
      Date.now() + 30 * 60 * 1000);
`;
var C4_BASKET_ALARM = `
  async alarm() {
    await this.ctx.storage.delete("items");
  }
`;
var C4_ADD = (id, item) => 'POST /basket/' + id + ' {"item":"' + item + '"}';
/* c14l3: the booking desk */
var C4_DESK_WORKER = (pay) => `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const [, , show, action] = url.pathname.split("/");
    const desk = env.DESKS.getByName(show);
    if (request.method === "POST" && action === "book") {
      const { seat, name } = await request.json();
      if (!(await desk.book(seat, name))) {
        return Response.json({ error: "Seat taken" },
          { status: 409 });
      }
      return Response.json({ seat, name },
        { status: 201 });
    }
` + (pay ? `    if (request.method === "POST" && action === "pay") {
      const { seat } = await request.json();
      if (!(await desk.pay(seat))) {
        return Response.json(
          { error: "No booking for " + seat },
          { status: 404 });
      }
      return Response.json({ paid: seat });
    }
` : '') + `    return Response.json({ free: await desk.free() });
  },
};`;
var C4_DESK_CTOR = `  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS bookings " +
      "(seat TEXT PRIMARY KEY, name TEXT, " +
      "paid INTEGER DEFAULT 0, made INTEGER)");
  }
`;
var C4_DESK_BOOK = (alarm) => `
  async book(seat, name) {
    const sql = this.ctx.storage.sql;
    const taken = sql.exec(
      "SELECT seat FROM bookings WHERE seat = ?",
      seat).toArray();
    if (taken.length > 0) return false;
    sql.exec("INSERT INTO bookings " +
      "(seat, name, made) VALUES (?, ?, ?)",
      seat, name, Date.now());
` + (alarm ? `    if ((await this.ctx.storage.getAlarm()) === null) {
      await this.ctx.storage.setAlarm(
        Date.now() + HOLD);
    }
` : '') + `    return true;
  }

  async free() {
    const rows = this.ctx.storage.sql.exec(
      "SELECT seat FROM bookings").toArray();
    const booked = rows.map((r) => r.seat);
    return SEATS.filter((s) => !booked.includes(s));
  }
`;
var C4_DESK_PAY = `
  async pay(seat) {
    const done = this.ctx.storage.sql.exec(
      "UPDATE bookings SET paid = 1 WHERE seat = ?",
      seat);
    return done.rowsWritten > 0;
  }
`;
var C4_DESK_ALARM = `
  async alarm() {
    const sql = this.ctx.storage.sql;
    sql.exec("DELETE FROM bookings " +
      "WHERE paid = 0 AND made <= ?",
      Date.now() - HOLD);
    const next = sql.exec("SELECT MIN(made) AS m " +
      "FROM bookings WHERE paid = 0").one().m;
    if (next !== null) {
      await this.ctx.storage.setAlarm(next + HOLD);
    }
  }
`;
var C4_DESK = (body, pay, hold) => C4_IMP + `
const SEATS = ["A1", "A2", "A3", "A4"];
` + (hold ? `const HOLD = 10 * 60 * 1000;
` : '') + `
export class Desk extends DurableObject {
` + body + `}
` + C4_DESK_WORKER(pay);
var C4_DESK0 = C4_DESK(C4_DESK_CTOR + `
  // write book(seat, name) and free() here
`, false, false);
var C4_DESK1 = C4_DESK(C4_DESK_CTOR + C4_DESK_BOOK(false), false, false);
var C4_DESK2 = C4_DESK(C4_DESK_CTOR + C4_DESK_BOOK(false) + C4_DESK_PAY, true, false);
var C4_DESK3 = C4_DESK(C4_DESK_CTOR + C4_DESK_BOOK(true) + C4_DESK_PAY + C4_DESK_ALARM, true, true);
var C4_BOOK = (seat, name) => 'POST /show/play/book {"seat":"' + seat + '","name":"' + name + '"}';
var C4_PAY = (seat) => 'POST /show/play/pay {"seat":"' + seat + '"}';

COURSE_CF.units.push(
  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'c14', title: 'Objects that keep time',
    lessons: [
      {
        id: 'c14l1', title: 'SQL inside an object', blurb: 'Every object has a small SQLite database of its own',
        steps: [
          { t: 'learn', h: 'A database for each object',
            md: 'Each Durable Object’s storage is a small SQLite database, and `this.ctx.storage.sql.exec` runs SQL on it directly. That suits anything shaped like rows: messages in a chat room, scores in a game, bookings for a show.\n\nEach room here has its own table of messages. The table is made in the constructor, with `IF NOT EXISTS`, because the constructor runs every time the object wakes.',
            dos: { ROOMS: 'Room' }, req: [C4_SAY('kitchen', 'ann', 'Kettle on'), C4_SAY('kitchen', 'bo', 'Two sugars'), C4_SAY('hall', 'cy', 'Hello?'), 'GET /room/kitchen', 'GET /room/hall'],
            code: C4_CHAT },
          { t: 'choice', q: 'Why does the constructor say `CREATE TABLE IF NOT EXISTS`?',
            opts: ['It runs on every wake, and after the first the table is already there', 'SQLite needs it before any other statement can run', 'It makes the table faster to read and write', 'It shares the one table with every other room'], a: 0,
            why: 'Without `IF NOT EXISTS`, the second time the object woke, making the table again would fail.' },
          { t: 'learn', h: 'Values go in separately',
            md: '`exec` takes the SQL, then a value for each `?` in it, in order. Never paste a value into the SQL as text: a message containing a quote mark would break the statement, or worse, change what it does.\n\n`exec` gives back a cursor. `toArray()` gives every row as an object. `one()` gives the single row when there must be exactly one, and fails otherwise. `rowsWritten` says how many rows a change touched.',
            norun: true, code: `const sql = this.ctx.storage.sql;\nsql.exec("INSERT INTO messages (who, text) VALUES (?, ?)", who, text);\nconst n = sql.exec("SELECT COUNT(*) AS n FROM messages").one().n;` },
          { t: 'blank', q: 'Read a count, from a query that gives exactly one row', code: `const total = this.ctx.storage.sql\n  .exec("SELECT COUNT(*) AS n FROM scores")\n  .___().n;`, gaps: ['one'],
            opts: ['one', 'first', 'toArray', 'get'],
            why: 'A `COUNT(*)` query always gives exactly one row, so `one()` suits it. `toArray()` would give an array holding that one row.' },
          { t: 'choice', q: 'Which is the safe way to insert someone’s message?',
            opts: ['exec("INSERT INTO m (text) VALUES (?)", text)', 'exec("INSERT INTO m (text) VALUES (\'" + text + "\')")', 'exec("INSERT INTO m (text) VALUES (" + text + ")")', 'exec(text)'], a: 0, mono: true,
            why: 'With a `?`, the value is handed over separately, so whatever it contains is stored as text, never run as SQL.' },
          { t: 'code', q: 'Each game keeps a scoreboard in its own object. Write the `Game` class: a constructor that makes a `scores` table with `id`, `player` and `points`, `add(player, points)` that inserts a row, and `top()` that returns the best three as `[{ player, points }, …]`, highest first. The Worker is written for you.',
            dos: { GAMES: 'Game' }, reqs: [C4_SCORE('chess', 'ann', 40), C4_SCORE('chess', 'bo', 75), C4_SCORE('chess', 'cy', 10), C4_SCORE('chess', 'di', 60), C4_SCORE('darts', 'ed', 99), 'GET /game/chess', 'wait 300', 'GET /game/darts'],
            starter: C4_GAME0,
            must: [[/sql\.exec\s*\(/, 'Use the object’s SQL storage: `this.ctx.storage.sql.exec(…)`.'], [/CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS/i, 'Make the table in the constructor with `CREATE TABLE IF NOT EXISTS scores (…)`, so that it’s only made once.']],
            nudge: 'Three pieces: the table, made when the object starts; an insert with two `?`; and a select that sorts and stops at three.',
            hint: 'Constructor: `super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS scores (id INTEGER PRIMARY KEY, player TEXT, points INTEGER)");`. Then `async add(player, points) { this.ctx.storage.sql.exec("INSERT INTO scores (player, points) VALUES (?, ?)", player, points); }` and `async top() { return this.ctx.storage.sql.exec("SELECT player, points FROM scores ORDER BY points DESC LIMIT 3").toArray(); }`.',
            sol: C4_GAME1 }
        ]
      },
      {
        id: 'c14l2', title: 'Alarms', blurb: 'An object can wake itself up later',
        steps: [
          { t: 'learn', h: 'Wake me in ten minutes',
            md: 'An object can set an alarm: `this.ctx.storage.setAlarm(time)`, with the time in milliseconds, as `Date.now()` gives it. When the time comes, Cloudflare calls the object’s `alarm()` method, waking it first if it’s asleep.\n\nThis lock for a meeting room lets go by itself ten minutes after it was taken. Ann takes it, Bo is turned away, and ten minutes later Bo gets it.',
            dos: { LOCKS: 'Lock' }, req: ['POST /lock/blue | X-Who: ann', 'POST /lock/blue | X-Who: bo', 'wait 600', 'POST /lock/blue | X-Who: bo'],
            code: C4_LOCK },
          { t: 'choice', q: 'The lock was taken, and its object fell asleep. What happens when the alarm’s time comes?',
            opts: ['The object is woken, and its `alarm()` method runs', 'Nothing, until a request wakes it', 'The alarm is lost, because memory was cleared', 'The Worker’s `fetch` runs instead'], a: 0,
            why: 'Alarms are kept in storage, not in memory, so they survive sleep. That’s what makes them useful for clean-up.' },
          { t: 'learn', h: 'One alarm each',
            md: 'Each object has one alarm. Setting it again moves it to the new time, `getAlarm()` says when it’s set for, or `null` if it isn’t, and `deleteAlarm()` cancels it.\n\nIf `alarm()` throws an error, Cloudflare tries it again later, so the clean-up still happens. For several jobs at different times, keep a list in storage, and set the alarm for whichever is due first.' },
          { t: 'blank', q: 'Run `alarm()` one minute from now', code: `await this.ctx.storage.___(Date.now() + 60 * 1000);`, gaps: ['setAlarm'],
            opts: ['setAlarm', 'setTimeout', 'schedule', 'alarm'],
            why: 'A `setTimeout` would be lost when the object went to sleep. An alarm is stored, so it goes off however long the object has been idle.' },
          { t: 'choice', q: 'An object calls `setAlarm` for 3 o’clock, and then again for 4 o’clock. When does `alarm()` run?',
            opts: ['Once, at 4 o’clock', 'At 3 and at 4', 'Once, at 3 o’clock', 'Never: two alarms cancel out'], a: 0,
            why: 'There’s one alarm, and setting it again moves it. That makes “half an hour after the last change” easy to write.' },
          { t: 'code', q: 'A shop wants baskets to empty themselves after 30 minutes without a change. Each time something is added, set the basket’s alarm for 30 minutes from now, and add an `alarm()` method that deletes the stored `items`.',
            dos: { BASKETS: 'Basket' }, reqs: [C4_ADD('b7', 'tea'), 'wait 1200', C4_ADD('b7', 'jam'), 'wait 1200', 'GET /basket/b7', 'wait 900', 'GET /basket/b7'],
            starter: C4_BASKET('', ''),
            must: [[/setAlarm\s*\(/, 'In `add`, set the alarm: `await this.ctx.storage.setAlarm(Date.now() + 30 * 60 * 1000);`.'], [/async\s+alarm\s*\(/, 'Add an `async alarm() { … }` method, for the object to run when the time comes.']],
            nudge: 'Every change moves the alarm on to 30 minutes after it. When the alarm finally goes off, the basket has been left alone for half an hour.',
            hint: 'At the end of `add`: `await this.ctx.storage.setAlarm(Date.now() + 30 * 60 * 1000);`. Then `async alarm() { await this.ctx.storage.delete("items"); }`.',
            sol: C4_BASKET(C4_BASKET_ADD, C4_BASKET_ALARM) }
        ]
      },
      {
        id: 'c14l3', title: 'Build: a booking desk', blurb: 'Three stages: book seats once only, take payment, and release what isn’t paid for', build: true,
        steps: [
          { t: 'learn', h: 'Four seats, no double bookings',
            md: 'This build makes the booking desk for a small show: four seats, booked over the web. Because each show is one object, two people trying for the last seat at the same moment can’t both get it. Unpaid bookings are released after ten minutes, with an alarm.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. The table is made for you. Write `book(seat, name)`: if the seat is in `bookings` already, return `false`; otherwise insert it, with `made` set to `Date.now()`, and return `true`. And write `free()`, which returns the `SEATS` that aren’t booked.',
            dos: { DESKS: 'Desk' }, reqs: ['GET /show/play', C4_BOOK('A2', 'ann'), C4_BOOK('A2', 'bo'), C4_BOOK('A4', 'bo'), 'GET /show/play', 'wait 300', 'GET /show/play'],
            starter: C4_DESK0,
            must: [[/async\s+book\s*\(/, 'Add `async book(seat, name) { … }` to the class.'], [/async\s+free\s*\(/, 'Add `async free() { … }` to the class.']],
            nudge: 'Look for the seat first. Only if nothing comes back is it free to insert.',
            hint: 'In `book`: `const taken = this.ctx.storage.sql.exec("SELECT seat FROM bookings WHERE seat = ?", seat).toArray(); if (taken.length > 0) return false;`, then the insert with `Date.now()`, then `return true;`. In `free`: read every booked seat, and `return SEATS.filter((s) => !booked.includes(s));`.',
            sol: C4_DESK1 },
          { t: 'code', carry: true, q: 'Stage 2. Add `pay(seat)`, which sets `paid` to 1 for that seat’s booking and returns `true`, or `false` if the seat isn’t booked. Use `rowsWritten` to tell. Add a route for it: `POST /show/ID/pay` with `{ "seat": … }` answers `{ paid: seat }`, or 404 with `{ error: "No booking for A3" }`.',
            dos: { DESKS: 'Desk' }, reqs: [C4_BOOK('A1', 'ann'), C4_PAY('A1'), C4_PAY('A3'), 'GET /show/play'],
            starter: C4_DESK1 + `\n`,
            must: [[/async\s+pay\s*\(/, 'Add `async pay(seat) { … }` to the class.']],
            nudge: 'An `UPDATE` that matches no row writes nothing, and `rowsWritten` says so.',
            hint: '`async pay(seat) { const done = this.ctx.storage.sql.exec("UPDATE bookings SET paid = 1 WHERE seat = ?", seat); return done.rowsWritten > 0; }`. In the Worker, before the last line: if it’s a POST to `pay`, read `{ seat }`, and answer 404 with `{ error: "No booking for " + seat }` when `pay` returns false, or `{ paid: seat }`.',
            sol: C4_DESK2 },
          { t: 'code', carry: true, q: 'Stage 3. A booking that isn’t paid for within ten minutes is released. Add `const HOLD = 10 * 60 * 1000;`. When `book` adds a booking and no alarm is set, set one for `HOLD` from now. In `alarm()`, delete the unpaid bookings made at least `HOLD` ago, then, if unpaid ones are left, set the alarm for the oldest one’s `made` plus `HOLD`.',
            dos: { DESKS: 'Desk' }, reqs: [C4_BOOK('A1', 'ann'), C4_BOOK('A3', 'bo'), C4_PAY('A3'), 'wait 300', C4_BOOK('A2', 'cy'), 'wait 300', 'GET /show/play', 'wait 300', 'GET /show/play'],
            starter: C4_DESK2 + `\n`,
            must: [[/setAlarm\s*\(/, 'Set the alarm from `book`: `await this.ctx.storage.setAlarm(Date.now() + HOLD);`.'], [/async\s+alarm\s*\(/, 'Add an `async alarm() { … }` method that releases the unpaid bookings.']],
            nudge: 'One alarm serves every booking: it goes off when the oldest unpaid one runs out, clears what’s due, and points itself at the next.',
            hint: 'In `book`, after the insert: `if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + HOLD);`. In `alarm()`: `DELETE FROM bookings WHERE paid = 0 AND made <= ?` with `Date.now() - HOLD`, then `const next = sql.exec("SELECT MIN(made) AS m FROM bookings WHERE paid = 0").one().m;` and if it isn’t `null`, `setAlarm(next + HOLD)`.',
            sol: C4_DESK3,
            why: 'That’s the core of every ticket site: one place where each seat is decided, a payment step, and a clock that hands back what was never paid for.' }
        ]
      }
    ]
  }
);

/* c15: queues */
var C4_SIGNUP = 'POST /signup {"email":"ann@example.com"}', C4_SIGNUP2 = 'POST /signup {"email":"bo@example.com"}';
var C4_WELCOME = `export default {
  async fetch(request, env) {
    if (request.method === "POST") {
      const { email } = await request.json();
      await env.SIGNUPS.send({ email });
      return Response.json({ queued: email },
        { status: 202 });
    }
    const list =
      await env.SENT.list({ prefix: "welcomed:" });
    return Response.json(
      list.keys.map((k) => k.name.slice(9)));
  },

  async queue(batch, env) {
    for (const msg of batch.messages) {
      const email = msg.body.email;
      // sending an email is slow, so it's done
      // here, not while the visitor waits
      console.log("Welcome email to " + email);
      await env.SENT.put("welcomed:" + email, "yes");
    }
  },
};`;
var C4_ORDER = (id, email) => 'POST /orders {"id":"' + id + '","email":"' + email + '"}';
var C4_CONFIRM0 = `export default {
  async fetch(request, env) {
    const { id, email } = await request.json();
    // the confirmation email is sent while the
    // customer waits for the answer
    console.log("Confirmation to " + email);
    await env.SENT.put("confirmed:" + id, email);
    return Response.json({ done: id },
      { status: 201 });
  },
};`;
var C4_CONFIRM1 = `export default {
  async fetch(request, env) {
    const { id, email } = await request.json();
    await env.ORDERS.send({ id, email });
    return Response.json({ queued: id },
      { status: 202 });
  },

  async queue(batch, env) {
    for (const msg of batch.messages) {
      const { id, email } = msg.body;
      console.log("Confirmation to " + email);
      await env.SENT.put("confirmed:" + id, email);
    }
  },
};`;
var C4_MAILER = `// the mail service turns down some addresses
async function sendMail(email) {
  if (email.endsWith("@down.test")) {
    throw new Error("Mail server refused " + email);
  }
  console.log("Sent to " + email);
}
`;
var C4_MAIL = (consume) => C4_MAILER + `
export default {
  async fetch(request, env) {
    const { email } = await request.json();
    await env.MAIL.send({ email });
    return new Response(null, { status: 202 });
  },

  async queue(batch, env) {
` + consume + `  },
};`;
var C4_MAIL_THROW = `    for (const msg of batch.messages) {
      await sendMail(msg.body.email);
    }
`;
var C4_MAIL_EACH = (delay) => `    for (const msg of batch.messages) {
      try {
        await sendMail(msg.body.email);
        msg.ack();
      } catch (err) {
        msg.retry({ delaySeconds: ` + delay + ` });
      }
    }
`;
var C4_MAILTO = (e) => 'POST /mail {"email":"' + e + '"}';
/* c15l3: an order pipeline */
var C4_PACK = `// the warehouse can't pack what isn't in stock
async function pack(item) {
  if (item === "kite") {
    throw new Error("No kites in stock");
  }
}
`;
var C4_PIPE_FETCH = `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "POST") {
      const { id, item } = await request.json();
      await env.STATUS.put("order:" + id, "queued");
      await env.ORDERS.send({ id, item });
      return Response.json({ queued: id },
        { status: 202 });
    }
    const id = url.pathname.split("/")[2];
    const status =
      await env.STATUS.get("order:" + id);
    return Response.json({ id, status });
  },
`;
var C4_PIPE = (consume) => C4_PACK + C4_PIPE_FETCH + `
  async queue(batch, env) {
` + consume + `  },
};`;
var C4_PIPE0 = C4_PIPE(`    // pack each order, and record its status
`);
var C4_PIPE1 = C4_PIPE(`    for (const msg of batch.messages) {
      const { id, item } = msg.body;
      await pack(item);
      await env.STATUS.put("order:" + id, "packed");
    }
`);
var C4_PIPE_TRY = (dead) => (dead ? `    if (batch.queue === "orders-failed") {
      for (const msg of batch.messages) {
        await env.STATUS.put(
          "order:" + msg.body.id, "cancelled");
      }
      return;
    }
` : '') + `    for (const msg of batch.messages) {
      const { id, item } = msg.body;
      try {
        await pack(item);
        await env.STATUS.put("order:" + id, "packed");
        msg.ack();
      } catch (err) {
        await env.STATUS.put("order:" + id, "waiting");
        msg.retry({ delaySeconds: 60 * msg.attempts });
      }
    }
`;
var C4_PIPE2 = C4_PIPE(C4_PIPE_TRY(false)), C4_PIPE3 = C4_PIPE(C4_PIPE_TRY(true));
var C4_PLACE = (id, item) => 'POST /orders {"id":"' + id + '","item":"' + item + '"}';

COURSE_CF.units.push(
  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'c15', title: 'Queues',
    lessons: [
      {
        id: 'c15l1', title: 'Send now, work later', blurb: 'Answer at once, and do the slow part afterwards',
        steps: [
          { t: 'learn', h: 'A queue between two jobs',
            md: 'Some work is slow, or likely to fail now and then: sending an email, resizing a photo, calling someone else’s service. Nobody should wait for it before they get an answer.\n\nA queue splits the job in two. The Worker’s `fetch` puts a message on the queue and answers straight away. Later, Cloudflare hands the waiting messages, in batches, to the Worker’s `queue` function, which does the work. Here, the welcomes only happen when the batch is delivered.',
            queues: { SIGNUPS: 'signups' }, kv: { SENT: {} }, req: [C4_SIGNUP, C4_SIGNUP2, 'GET /welcomed', 'queue signups', 'GET /welcomed'],
            code: C4_WELCOME },
          { t: 'choice', q: 'Why does the sign-up answer with 202 rather than 201 or 200?',
            opts: ['202 means accepted, but not finished yet', '202 means the address was wrong', '202 is the only status a queue allows', '202 means it was saved in KV'], a: 0,
            why: 'The request has been taken on, and the work will happen. 201 would claim the thing was already made.' },
          { t: 'learn', h: 'Producer and consumer',
            md: 'In the Wrangler file, a producer binding gives the Worker a name for the queue, such as `SIGNUPS`, and `env.SIGNUPS.send(message)` puts a message on it. A message can be text, a number, or an object.\n\nA consumer is a Worker with a `queue(batch, env)` function. It doesn’t have to be the same Worker. Messages are delivered in batches: by default up to 10 at a time, or whatever has arrived within 5 seconds.' },
          { t: 'blank', q: 'Put a message on the queue', code: `await env.SIGNUPS.___({ email });\nreturn Response.json({ queued: email }, { status: 202 });`, gaps: ['send'],
            opts: ['send', 'put', 'push', 'enqueue'],
            why: '`send` puts one message on the queue. `sendBatch` puts several on at once.' },
          { t: 'learn', h: 'What a batch holds',
            md: '`batch.messages` is a list. Each message has a `body`, which is what was sent, an `id`, and `attempts`, the number of times it has been delivered. If `queue` finishes without an error, every message in the batch counts as done, and is taken off the queue.' },
          { t: 'choice', q: 'The `queue` function handles a batch of three, and finishes without an error. What happens to the three messages?',
            opts: ['They’re all taken off the queue as done', 'They stay, and are delivered again', 'Only the first is taken off', 'They’re moved to KV'], a: 0,
            why: 'Finishing normally acknowledges the whole batch. Messages only come back if `queue` throws, or asks for them again.' },
          { t: 'code', q: 'This shop sends the order confirmation while the customer waits. Move it to a queue. `fetch` sends `{ id, email }` to `env.ORDERS` and answers 202 with `{ queued: id }`. A new `queue` function does the work for each message: logs the confirmation, and saves the email in `SENT` under `confirmed:` and the id.',
            queues: { ORDERS: 'orders' }, kv: { SENT: {} }, stored: true,
            reqs: [C4_ORDER('o1', 'ann@example.com'), C4_ORDER('o2', 'bo@example.com'), 'queue orders', C4_ORDER('o3', 'cy@example.com'), 'queue orders'],
            starter: C4_CONFIRM0,
            must: [[/env\.ORDERS\.send\s*\(/, 'In `fetch`, put the order on the queue: `await env.ORDERS.send({ id, email });`.'], [/async\s+queue\s*\(/, 'Add an `async queue(batch, env) { … }` function beside `fetch`, to do the work.']],
            nudge: '`fetch` keeps only the quick part: read the order, put it on the queue, answer. Everything slow moves into `queue`, inside a loop over the messages.',
            hint: 'In `fetch`: `await env.ORDERS.send({ id, email }); return Response.json({ queued: id }, { status: 202 });`. Then `async queue(batch, env) { for (const msg of batch.messages) { const { id, email } = msg.body; console.log("Confirmation to " + email); await env.SENT.put("confirmed:" + id, email); } }`.',
            sol: C4_CONFIRM1 }
        ]
      },
      {
        id: 'c15l2', title: 'When the work fails', blurb: 'Retry one message, without repeating the rest',
        steps: [
          { t: 'learn', h: 'One failure, three repeats',
            md: 'If `queue` throws, every message in the batch goes back on the queue, including the ones that had already worked. Here the mail service refuses one address, so the whole batch is retried, and the first address is sent twice.\n\nWatch the console.',
            queues: { MAIL: 'mail' }, req: [C4_MAILTO('ann@example.com'), C4_MAILTO('bo@down.test'), C4_MAILTO('cy@example.com'), 'queue mail', 'queue mail'],
            code: C4_MAIL(C4_MAIL_THROW) },
          { t: 'learn', h: '`ack` and `retry`, one at a time',
            md: 'Each message can be settled on its own. `msg.ack()` says it’s done, so it won’t come back whatever happens next. `msg.retry()` sends it back to be tried again, and `delaySeconds` says how long to wait first.\n\nNow only the refused address is tried again, a minute later.',
            queues: { MAIL: 'mail' }, req: [C4_MAILTO('ann@example.com'), C4_MAILTO('bo@down.test'), C4_MAILTO('cy@example.com'), 'queue mail', 'queue mail', 'wait 60', 'queue mail'],
            code: C4_MAIL(C4_MAIL_EACH('60')) },
          { t: 'choice', q: 'A batch holds A, B and C. A is acknowledged, then the code throws on B. Which messages come back?',
            opts: ['B and C', 'A, B and C', 'Only B', 'None'], a: 0,
            why: 'Throwing sends back every message that wasn’t settled. A was acknowledged first, so it stays done.' },
          { t: 'learn', h: 'Giving up',
            md: 'A message that keeps failing isn’t retried for ever. After `max_retries` retries, 3 unless you set another number, it’s deleted. Or, if the queue has a dead letter queue, it’s moved there, where a different job can deal with it: tell someone, or record that it failed.\n\n`msg.attempts` counts deliveries, starting at 1, which makes it handy for waiting longer each time.' },
          { t: 'blank', q: 'Wait longer after each failure', code: `msg.retry({\n  delaySeconds: 30 * msg.___,\n});`, gaps: ['attempts'],
            opts: ['attempts', 'id', 'body', 'retries'],
            why: 'After the first delivery fails, the wait is 30 seconds, then 60, then 90. Waiting longer each time gives a struggling service room to recover. It’s called backoff.' },
          { t: 'choice', q: 'Why retry a failed email later rather than at once?',
            opts: ['The service that failed may need time to recover', 'Queues can only deliver once a minute', 'Retrying at once is against the rules', 'A message has to wait before it can be acknowledged'], a: 0,
            why: 'A service that’s overloaded or briefly down is likely to fail again straight away. A pause gives it a chance.' },
          { t: 'fix', q: 'When the mail service refuses an address, this consumer throws, so every email in the batch is sent again. Settle each message on its own: acknowledge it when it’s sent, and otherwise retry it after `30 * msg.attempts` seconds.',
            queues: { MAIL: 'mail' }, reqs: [C4_MAILTO('ann@example.com'), C4_MAILTO('bo@down.test'), C4_MAILTO('cy@example.com'), 'queue mail', 'queue mail', 'wait 30', 'queue mail', 'wait 30', 'queue mail', 'wait 30', 'queue mail'],
            starter: C4_MAIL(C4_MAIL_THROW),
            must: [[/\.retry\s*\(/, 'Send a failed message back with `msg.retry({ delaySeconds: 30 * msg.attempts })`.']],
            nudge: 'Wrap the sending in `try` and `catch`. Success and failure each settle the message their own way.',
            hint: '`for (const msg of batch.messages) { try { await sendMail(msg.body.email); msg.ack(); } catch (err) { msg.retry({ delaySeconds: 30 * msg.attempts }); } }`.',
            sol: C4_MAIL(C4_MAIL_EACH('30 * msg.attempts')) }
        ]
      },
      {
        id: 'c15l3', title: 'Build: an order pipeline', blurb: 'Three stages: queue the orders, retry what can’t be packed, and cancel what never can', build: true,
        steps: [
          { t: 'learn', h: 'From click to parcel',
            md: 'This build makes the back end of a shop’s orders. Placing an order answers at once, and a queue carries it to the warehouse, which packs it, or can’t yet. Every order has a status that the customer can check.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. `fetch` is written for you: it saves each order’s status as `queued`, and puts it on the queue. Write the `queue` function: for each message, `pack` the item, then save the order’s status, under `order:` and its id, as `packed`.',
            queues: { ORDERS: 'orders' }, kv: { STATUS: {} }, stored: true,
            reqs: [C4_PLACE('o1', 'mug'), C4_PLACE('o2', 'teapot'), 'GET /orders/o1', 'queue orders', 'GET /orders/o1', 'GET /orders/o2'],
            starter: C4_PIPE0,
            nudge: 'A loop over `batch.messages`, reading each order from `msg.body`.',
            hint: '`for (const msg of batch.messages) { const { id, item } = msg.body; await pack(item); await env.STATUS.put("order:" + id, "packed"); }`.',
            sol: C4_PIPE1 },
          { t: 'code', carry: true, q: 'Stage 2. Kites are out of stock, and `pack` throws for them, which sends the whole batch back. Settle each message on its own. When packing works, save `packed` and acknowledge it. When it fails, save the status `waiting`, and retry it after `60 * msg.attempts` seconds.',
            queues: { ORDERS: 'orders' }, kv: { STATUS: {} }, stored: true,
            reqs: [C4_PLACE('o1', 'mug'), C4_PLACE('o2', 'kite'), C4_PLACE('o3', 'teapot'), 'queue orders', 'GET /orders/o2', 'queue orders', 'wait 60', 'queue orders'],
            starter: C4_PIPE1 + `\n`,
            must: [[/\.retry\s*\(/, 'Send an order that couldn’t be packed back with `msg.retry({ delaySeconds: 60 * msg.attempts })`.']],
            nudge: 'It’s the pattern from the last lesson, with a status saved on each side.',
            hint: 'Inside the loop: `try { await pack(item); await env.STATUS.put("order:" + id, "packed"); msg.ack(); } catch (err) { await env.STATUS.put("order:" + id, "waiting"); msg.retry({ delaySeconds: 60 * msg.attempts }); }`.',
            sol: C4_PIPE2 },
          { t: 'code', carry: true, q: 'Stage 3. The orders queue now gives up after 2 retries, and moves the message to a dead letter queue called `orders-failed`, which is delivered to the same `queue` function. When `batch.queue` is `"orders-failed"`, set each order’s status to `cancelled`, and do nothing else.',
            queues: { ORDERS: { name: 'orders', maxRetries: 2, dlq: 'orders-failed' } }, kv: { STATUS: {} }, stored: true,
            reqs: [C4_PLACE('o1', 'kite'), C4_PLACE('o2', 'mug'), 'queue orders', 'wait 60', 'queue orders', 'wait 120', 'queue orders', 'GET /orders/o1', 'queue orders-failed', 'GET /orders/o1', 'GET /orders/o2'],
            starter: C4_PIPE2 + `\n`,
            must: [[/batch\.queue/, 'Tell the two queues apart with `batch.queue`: the dead letter queue’s messages arrive with `batch.queue` set to `"orders-failed"`.']],
            nudge: 'One function now serves two queues. Check which one a batch came from before doing anything else.',
            hint: 'At the top of `queue`: `if (batch.queue === "orders-failed") { for (const msg of batch.messages) { await env.STATUS.put("order:" + msg.body.id, "cancelled"); } return; }`.',
            sol: C4_PIPE3,
            why: 'That’s a pipeline that behaves: customers never wait for the warehouse, a short hold-up is retried with growing pauses, and an order that can never be filled ends with an honest status instead of being lost.' }
        ]
      }
    ]
  }
);

/* c16: a whole site */
var C4_SITE_FILES = { '/index.html': '<h1>The Tea Room</h1>', '/about.html': '<h1>About us</h1>', '/menu.html': '<h1>Menu</h1>' };
var C4_TIME = `export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/api/time") {
      return Response.json(
        { time: new Date().toISOString() });
    }
    return Response.json({ error: "Not found" },
      { status: 404 });
  },
};`;
var C4_MENU0 = `export default {
  async fetch(request) {
    return new Response("Hello from the Worker");
  },
};`;
var C4_MENU1 = `const MENU = ["Green tea", "Scone", "Soup"];

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/api/menu") {
      return Response.json(MENU);
    }
    return Response.json({ error: "Not found" },
      { status: 404 });
  },
};`;
var C4_MEMBERS_FILES = { '/index.html': '<h1>Book club</h1>', '/members/index.html': '<h1>This month: Dune Road</h1>', '/members/notes.html': '<h1>Meeting notes</h1>' };
var C4_MEMBERS = (guard) => `export default {
  async fetch(request, env) {
` + guard + `    return env.ASSETS.fetch(request);
  },
};`;
var C4_GUARD = `    const cookie = request.headers.get("Cookie") || "";
    if (!cookie.includes("member=yes")) {
      return new Response("Members only",
        { status: 401 });
    }
`;
/* c16l3: the tea shop's site */
var C4_SHOP_FILES = { '/index.html': '<div id="app"></div>', '/assets/app.3f9a1c.js': 'start()', '/assets/site.7b2e4d.css': 'body{margin:0}' };
var C4_TEAS = `const TEAS = [
  { id: 1, name: "Green", price: 3 },
  { id: 2, name: "Mint", price: 4 },
];
`;
var C4_SHOP_API = `    if (url.pathname === "/api/teas") {
      return Response.json(TEAS);
    }
    if (url.pathname.startsWith("/api/")) {
      return Response.json({ error: "Not found" },
        { status: 404 });
    }
`;
var C4_SHOP = (rest) => C4_TEAS + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
` + C4_SHOP_API + rest + `  },
};`;
var C4_SHOP0 = C4_TEAS + `
export default {
  async fetch(request, env) {
    // the Worker runs first for every request
    return new Response("Not written yet",
      { status: 501 });
  },
};`;
var C4_SHOP1 = C4_SHOP(`    return env.ASSETS.fetch(request);
`);
var C4_SPA = `    const res = await env.ASSETS.fetch(request);
    if (res.status === 404 &&
      !url.pathname.includes(".")) {
      return env.ASSETS.fetch(
        new URL("/index.html", request.url));
    }
`;
var C4_SHOP2 = C4_SHOP(C4_SPA + `    return res;
`);
var C4_SHOP3 = C4_SHOP(`    let res = await env.ASSETS.fetch(request);
    if (res.status === 404 &&
      !url.pathname.includes(".")) {
      res = await env.ASSETS.fetch(
        new URL("/index.html", request.url));
    }
    if (res.status !== 200) return res;
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control",
      url.pathname.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : "no-cache");
    return out;
`);

COURSE_CF.units.push(
  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'c16', title: 'A whole site',
    lessons: [
      {
        id: 'c16l1', title: 'Files first', blurb: 'Static files, and a Worker for everything else',
        steps: [
          { t: 'learn', h: 'Pages and an API, in one Worker',
            md: 'A Worker can serve a website’s files as well as its code. In the Wrangler file, `assets` names a folder, such as `./public`, and everything in it is uploaded with the Worker.\n\nWhen a request comes in, Cloudflare looks for a matching file first. Only if there isn’t one does the Worker run. Here the pages come from files, without the Worker seeing them, and the Worker answers the API.',
            assets: C4_SITE_FILES, req: ['GET /', 'GET /about', 'GET /api/time', 'GET /nope'],
            code: C4_TIME },
          { t: 'choice', q: 'The folder has `about.html`. A request arrives for /about. What runs?',
            opts: ['Nothing of yours: the file is sent straight back', 'The Worker’s `fetch`, which has to send the file', 'Both, one after the other', 'Neither: /about needs a route'], a: 0,
            why: 'Files are matched first, and /about matches about.html. Serving it costs no Worker time at all.' },
          { t: 'learn', h: 'Why files go first',
            md: 'Files are served from Cloudflare’s cache, close to the visitor, and cost nothing to run. The Worker only wakes for what the files can’t answer: the API, forms, and anything worked out per request.\n\nIt also means the Worker can’t change a file on its way out. The next lesson shows how to make the Worker go first, for the requests that need it.' },
          { t: 'blank', q: 'Name the folder of files in the Wrangler file', code: `{\n  "name": "tea-room",\n  "main": "src/index.js",\n  "___": { "directory": "./public" }\n}`, gaps: ['assets'],
            opts: ['assets', 'site', 'public', 'files'],
            why: '`assets` turns the folder into files the Worker serves. Older projects used Workers Sites or Pages for the same job.' },
          { t: 'code', q: 'The site’s pages are files, and the Worker should answer only its API. Make `/api/menu` answer with the `MENU` list as JSON, and any other path that reaches the Worker answer 404 with `{ error: "Not found" }`. The pages still come from the files.',
            assets: C4_SITE_FILES, reqs: ['GET /', 'GET /menu', 'GET /api/menu', 'GET /api/drinks', 'GET /old-page'],
            starter: `const MENU = ["Green tea", "Scone", "Soup"];\n\n` + C4_MENU0,
            nudge: 'The Worker only sees what the files didn’t answer, so it needs one route and a polite refusal for the rest.',
            hint: '`const url = new URL(request.url); if (url.pathname === "/api/menu") return Response.json(MENU); return Response.json({ error: "Not found" }, { status: 404 });`.',
            sol: C4_MENU1 }
        ]
      },
      {
        id: 'c16l2', title: 'When the Worker goes first', blurb: 'Guard files, and serve them yourself with env.ASSETS',
        steps: [
          { t: 'learn', h: 'Files behind a door',
            md: 'Some files are only for some visitors. In the Wrangler file, `run_worker_first` lists the paths where the Worker runs before any file is matched, such as `["/members/*"]`.\n\nThe Worker can then check the visitor, and if they may see it, hand the request to `env.ASSETS.fetch(request)`, which serves the file just as Cloudflare would have.',
            assets: C4_MEMBERS_FILES, workerFirst: ['/members/*'], req: ['GET /', 'GET /members/', 'GET /members/ | Cookie: member=yes', 'GET /members/notes | Cookie: member=yes'],
            code: C4_MEMBERS(C4_GUARD) },
          { t: 'choice', q: 'With `run_worker_first: ["/members/*"]`, a request arrives for /index.html. What runs?',
            opts: ['The file is served, and the Worker doesn’t run', 'The Worker runs first', 'The Worker runs after the file', 'Nothing: it’s refused'], a: 0,
            why: 'Only the paths in the list go to the Worker first. Everything else is still matched against the files first.' },
          { t: 'learn', h: 'Single-page apps',
            md: 'A single-page app has one HTML page, and draws every address in the browser: /teas/2 isn’t a file, but it should still load the app. With `not_found_handling` set to `"single-page-application"`, Cloudflare answers addresses like that with index.html.\n\nA Worker that goes first can do the same by hand: ask `env.ASSETS` for the file, and if there isn’t one, ask for `/index.html` instead. The build at the end of this unit does exactly that.' },
          { t: 'blank', q: 'Serve the file, once the visitor has been checked', code: `if (!allowed) {\n  return new Response("No", { status: 401 });\n}\nreturn env.___.fetch(request);`, gaps: ['ASSETS'],
            opts: ['ASSETS', 'FILES', 'SITE', 'KV'],
            why: '`ASSETS` is the binding the Wrangler file gives the files. Its `fetch` takes a request, or a URL, and answers with the file.' },
          { t: 'choice', q: 'Why let the files go first for most of a site, rather than running the Worker on every request?',
            opts: ['Files then cost nothing and arrive faster', 'A Worker can’t read files', 'Running first is only allowed on one path', 'It makes the files private'], a: 0,
            why: 'Every request that runs the Worker uses Worker time. Keep that for the requests that need a decision.' },
          { t: 'code', q: 'A book club keeps its members’ pages under /members/, and the Worker runs first for them. Let a visitor through only if their `Cookie` header contains `member=yes`, by passing the request to `env.ASSETS.fetch`. Anyone else gets 401 with `Members only`.',
            assets: C4_MEMBERS_FILES, workerFirst: ['/members/*'], reqs: ['GET /', 'GET /members/', 'GET /members/notes | Cookie: theme=dark', 'GET /members/notes | Cookie: theme=dark; member=yes'],
            starter: C4_MEMBERS(''),
            must: [[/env\.ASSETS\.fetch\s*\(/, 'Serve the file with `env.ASSETS.fetch(request)` once the visitor has been checked.']],
            nudge: 'Read the cookie header, which may be missing, and turn away anyone without the member cookie before the file is fetched.',
            hint: '`const cookie = request.headers.get("Cookie") || ""; if (!cookie.includes("member=yes")) return new Response("Members only", { status: 401 });`, then `return env.ASSETS.fetch(request);`.',
            sol: C4_MEMBERS(C4_GUARD) }
        ]
      },
      {
        id: 'c16l3', title: 'Build: a site with an API', blurb: 'Three stages: the API and the files, a single-page app, and caching that’s safe', build: true,
        steps: [
          { t: 'learn', h: 'One Worker, the whole site',
            md: 'This build serves a tea shop’s whole site from one Worker: an API under /api, a single-page app, and its script and style files. The Worker runs first for every request, so that it decides everything.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. `/api/teas` answers with the `TEAS` list as JSON, and any other path under /api/ with 404 and `{ error: "Not found" }`. Everything else goes to `env.ASSETS.fetch(request)`.',
            assets: C4_SHOP_FILES, workerFirst: true, reqs: ['GET /api/teas', 'GET /api/cakes', 'GET /', 'GET /assets/app.3f9a1c.js'],
            starter: C4_SHOP0,
            must: [[/env\.ASSETS\.fetch\s*\(/, 'Hand everything that isn’t the API to `env.ASSETS.fetch(request)`.']],
            nudge: 'Two API checks first, then the files for the rest.',
            hint: '`const url = new URL(request.url);`, then `if (url.pathname === "/api/teas") return Response.json(TEAS);`, `if (url.pathname.startsWith("/api/")) return Response.json({ error: "Not found" }, { status: 404 });`, and `return env.ASSETS.fetch(request);`.',
            sol: C4_SHOP1 },
          { t: 'code', carry: true, q: 'Stage 2. The app draws addresses like /teas/2 itself, so they should load index.html. When `env.ASSETS` answers 404 and the path has no dot in it, answer with the file `/index.html` instead. A missing file with a dot, such as /logo.png, stays a 404.',
            assets: C4_SHOP_FILES, workerFirst: true, reqs: ['GET /teas/2', 'GET /basket', 'GET /logo.png', 'GET /assets/app.3f9a1c.js', 'GET /api/teas'],
            starter: C4_SHOP1 + `\n`,
            nudge: 'Keep the answer from `env.ASSETS` in a variable, and look at its status before deciding.',
            hint: '`const res = await env.ASSETS.fetch(request); if (res.status === 404 && !url.pathname.includes(".")) return env.ASSETS.fetch(new URL("/index.html", request.url)); return res;`.',
            sol: C4_SHOP2 },
          { t: 'code', carry: true, q: 'Stage 3. Files under /assets/ have a fingerprint in their names, so they never change. Give them `Cache-Control: public, max-age=31536000, immutable`. Give every other file, index.html included, `Cache-Control: no-cache`, so that a new version shows at once. Copy the response with `new Response(res.body, res)` to change its headers, and leave anything that isn’t a 200 as it is.',
            assets: C4_SHOP_FILES, workerFirst: true, reqs: ['GET /assets/app.3f9a1c.js', 'GET /assets/site.7b2e4d.css', 'GET /', 'GET /teas/2', 'GET /logo.png', 'GET /api/teas'],
            starter: C4_SHOP2 + `\n`,
            must: [[/Cache-Control/i, 'Set the `Cache-Control` header on the copy: `out.headers.set("Cache-Control", …)`.']],
            nudge: 'The app’s own page, served for addresses like /teas/2, needs the header too, so the fallback should feed into the same ending rather than return early. And a response from `env.ASSETS` can’t have its headers changed, so make a copy first.',
            hint: 'Make `res` a `let`, and let the fallback replace it rather than return: `res = await env.ASSETS.fetch(new URL("/index.html", request.url));`. Then: `if (res.status !== 200) return res; const out = new Response(res.body, res); out.headers.set("Cache-Control", url.pathname.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache"); return out;`.',
            sol: C4_SHOP3,
            why: 'That completes Level 4. Your Workers can now keep state in exactly one place with Durable Objects, run SQL and alarms inside them, hand slow work to queues that retry and give up gracefully, and serve a whole site with its API. That’s most of what a real Cloudflare app is made of.' }
        ]
      }
    ]
  }
);
