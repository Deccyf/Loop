/* Cloudflare, Level 2 (units 5 to 8): headers, CORS, tokens and calling other services; KV with JSON, prefixes and expiry; D1 writes, batches and paging;
   waitUntil, Cron Triggers, R2 and the rest of the platform.
   The Worker engine gained for this level: KV expiry on a pretend clock (a request line `wait 600` moves it on), list limits and metadata, R2 buckets (step field `r2`),
   D1 batch as one transaction, fetch answers with a status (`{ $status, $body }`), ctx.waitUntil, Cron Triggers (a request line `cron 0 0 * * *`), new Headers().
   Task fields: `stored: true` also compares what is left in KV, `calls: true` counts calls to other services, `types: true` compares every Content-Type. */
var C2_SUPPLY = { 'https://api.loop.dev/teas': [{ name: 'Green', cost: 1.2, price: 3 }, { name: 'Mint', cost: 1.5, price: 4 }, { name: 'Chai', cost: 2.4, price: 6 }] };
var C2_TEAS = "CREATE TABLE teas (id INTEGER PRIMARY KEY, name TEXT, price REAL); INSERT INTO teas (name, price) VALUES ('Green', 3), ('Mint', 4), ('Chai', 6);";
var C2_SEVEN = "CREATE TABLE teas (id INTEGER PRIMARY KEY, name TEXT, price REAL); INSERT INTO teas (name, price) VALUES ('Green', 3), ('Mint', 4), ('Chai', 6), ('Assam', 4), ('Earl Grey', 5), ('Darjeeling', 7), ('Oolong', 8);";
var C2_STOCK = "CREATE TABLE stock (id INTEGER PRIMARY KEY, name TEXT, qty INTEGER CHECK (qty >= 0)); INSERT INTO stock VALUES (1, 'Green', 5), (2, 'Mint', 1); CREATE TABLE orders (id INTEGER PRIMARY KEY, tea TEXT, qty INTEGER);";
var C2_STOCK2 = "CREATE TABLE stock (id INTEGER PRIMARY KEY, name TEXT, qty INTEGER CHECK (qty >= 0)); INSERT INTO stock VALUES (1, 'Green', 5), (2, 'Mint', 1); CREATE TABLE orders (id INTEGER PRIMARY KEY, tea_id INTEGER, qty INTEGER);";
var C2_VISITS = "CREATE TABLE visits (id INTEGER PRIMARY KEY, path TEXT);";
var C2_FILES = { FILES: { 'menu.txt': { body: 'Green £3\nMint £4', type: 'text/plain' }, 'logo.svg': { body: '<svg viewBox="0 0 8 8"><circle cx="4" cy="4" r="3"/></svg>', type: 'image/svg+xml' } } };
var C2_TODOS = "CREATE TABLE todos (id INTEGER PRIMARY KEY, title TEXT, done INTEGER DEFAULT 0); INSERT INTO todos (title, done) VALUES ('Buy mint', 0), ('Wash teapot', 1);";
var C2_POSTLINK = `      const data = await request.json();
      if (!data.slug || !data.url) {
        return Response.json(
          { error: "A slug and a url are needed" },
          { status: 400 });
      }
      const key = "link:" + data.slug;
`;
var C2_L1 = `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "POST"
        && url.pathname === "/links") {
` + C2_POSTLINK + `      await env.LINKS.put(key, data.url);
      return Response.json(
        { slug: data.slug, url: data.url },
        { status: 201 });
    }
    return new Response("Not found", { status: 404 });
  },
};`;
var C2_L2 = C2_L1.replace(`    return new Response("Not found", { status: 404 });`, `    const target = await env.LINKS.get(
      "link:" + url.pathname.slice(1));
    if (target !== null) {
      return Response.redirect(target, 302);
    }
    return new Response("Not found", { status: 404 });`);
var C2_L3 = C2_L2.replace(`      await env.LINKS.put(key, data.url);`, `      const taken = await env.LINKS.get(key);
      if (taken !== null) {
        return Response.json(
          { error: "That slug is taken" },
          { status: 409 });
      }
      await env.LINKS.put(key, data.url);`).replace(`    const target = await env.LINKS.get(`, `    if (url.pathname === "/links") {
      const found =
        await env.LINKS.list({ prefix: "link:" });
      return Response.json(
        found.keys.map((k) => k.name.slice(5)));
    }
    const target = await env.LINKS.get(`);
var C2_T1 = `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/todos") {
      if (request.method === "POST") {
        const data = await request.json();
        if (!data.title) {
          return Response.json(
            { error: "Title is needed" },
            { status: 400 });
        }
        const out = await env.DB
          .prepare(
            "INSERT INTO todos (title) VALUES (?)")
          .bind(data.title)
          .run();
        return Response.json({
          id: out.meta.last_row_id,
          title: data.title,
          done: 0,
        }, { status: 201 });
      }
      const all = await env.DB
        .prepare(
          "SELECT id, title, done FROM todos ORDER BY id")
        .all();
      return Response.json(all.results);
    }
    return new Response("Not found", { status: 404 });
  },
};`;
var C2_T2 = C2_T1.replace(`    return new Response("Not found", { status: 404 });`, `    const parts = url.pathname.split("/");
    if (parts[1] === "todos" && parts[2]) {
      const id = Number(parts[2]);
      const missing = Response.json(
        { error: "No such to-do" }, { status: 404 });
      if (request.method === "PATCH") {
        const out = await env.DB
          .prepare(
            "UPDATE todos SET done = 1 WHERE id = ?")
          .bind(id)
          .run();
        if (out.meta.changes === 0) return missing;
        return Response.json({ id, done: 1 });
      }
      if (request.method === "DELETE") {
        const out = await env.DB
          .prepare("DELETE FROM todos WHERE id = ?")
          .bind(id)
          .run();
        if (out.meta.changes === 0) return missing;
        return new Response(null, { status: 204 });
      }
    }
    return new Response("Not found", { status: 404 });`);
var C2_T3 = C2_T2.replace(`    const url = new URL(request.url);
`, `    const url = new URL(request.url);
    if (request.method !== "GET") {
      const auth =
        request.headers.get("Authorization");
      if (auth !== "Bearer " + env.API_TOKEN) {
        return Response.json(
          { error: "Sign in first" }, { status: 401 });
      }
    }
`);
COURSE_CF.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'c5', title: 'Requests in depth',
    lessons: [
      {
        id: 'c5l1', title: 'Headers and CORS', blurb: 'The notes that travel with a request',
        steps: [
          { t: 'learn', h: 'Headers on the way in',
            md: 'Every request carries headers: small labelled notes about the request itself. The browser adds most of them. `request.headers.get` reads one by name, and gives `null` if it wasn’t sent. Capitals in the name don’t matter.\n\nTwo requests are sent here. The first says that its reader prefers French.',
            req: [{ method: 'GET', path: '/', headers: { 'Accept-Language': 'fr' } }, 'GET /'],
            code: `export default {
  async fetch(request) {
    const lang =
      request.headers.get("Accept-Language");
    if (lang && lang.startsWith("fr")) {
      return new Response("Bonjour");
    }
    return new Response("Hello");
  },
};` },
          { t: 'choice', q: 'A request has no Accept-Language header. What does `request.headers.get("Accept-Language")` give?',
            opts: ['`null`', 'An empty piece of text', 'The text en', 'An error that stops the Worker'], a: 0,
            why: 'A missing header gives `null`, which is why the example checks `lang` before calling `startsWith` on it.' },
          { t: 'learn', h: 'Headers on the way out',
            md: 'A response has headers too. `Content-Type` tells the browser what the body is. Without it, this page would be shown as plain text, tags and all. `Response.json` sets the type for you, which is why Level 1 never needed to.',
            req: ['GET /'],
            code: `export default {
  async fetch(request) {
    return new Response("<h1>Tea Shop</h1>", {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
      },
    });
  },
};` },
          { t: 'learn', h: 'Why browsers say no',
            md: 'A page on one site isn’t allowed to read answers from another site, unless that other site agrees. The rule protects people: without it, any page you opened could quietly read your webmail.\n\nSo when a page at shop.example calls your Worker, the browser looks at the answer for a header called `Access-Control-Allow-Origin`. A star means that any site may read it. A site’s address means that only that site may. This system is called CORS.',
            req: ['GET /teas'],
            code: `export default {
  async fetch(request) {
    return Response.json(["Green", "Mint"], {
      headers: {
        "Access-Control-Allow-Origin": "*",
      },
    });
  },
};` },
          { t: 'choice', q: 'A page on one site calls an API on another, and the browser blocks the answer. Which header, on the API’s answer, would allow it?',
            opts: ['`Access-Control-Allow-Origin`', '`Cache-Control`', '`Content-Type`', '`Accept-Language`'], a: 0,
            why: 'The API has to say which sites may read its answers. Nothing the page does can grant that for it.' },
          { t: 'learn', h: 'The question before the question',
            md: 'Before a request that could change something, such as a POST carrying JSON, the browser first sends a request with the method OPTIONS, asking what’s allowed. It’s called a preflight.\n\nAnswer it with status 204, which means “fine, and there’s no body”, and headers that list the methods and headers you accept. Only then does the browser send the real request.',
            req: [{ method: 'OPTIONS', path: '/notes' }, { method: 'POST', path: '/notes', body: { text: 'Hi' } }],
            code: `const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST",
  "Access-Control-Allow-Headers": "Content-Type",
};

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null,
        { status: 204, headers: cors });
    }
    return Response.json({ ok: true },
      { headers: cors });
  },
};` },
          { t: 'blank', q: 'Answer the preflight', code: `if (request.method === "___") {\n  return new Response(null,\n    { status: 204, headers: cors });\n}`, gaps: ['OPTIONS'],
            opts: ['OPTIONS', 'GET', 'POST', 'PREFLIGHT'],
            why: 'The browser’s preflight always uses the method OPTIONS.' },
          { t: 'code', q: 'This API answers with a list of teas. Let pages on other sites use it. Answer an OPTIONS request with status 204 and no body. Give every answer, the 204 included, the header `Access-Control-Allow-Origin` with the value `*`.',
            starter: `export default {
  async fetch(request) {
    return Response.json(["Green", "Mint"]);
  },
};`,
            reqs: [{ method: 'OPTIONS', path: '/teas' }, 'GET /teas'],
            hint: 'Above the Worker: `const cors = { "Access-Control-Allow-Origin": "*" };`. For OPTIONS, `return new Response(null, { status: 204, headers: cors });`. Otherwise pass `{ headers: cors }` as the second argument to `Response.json`.',
            sol: `const cors = {
  "Access-Control-Allow-Origin": "*",
};

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null,
        { status: 204, headers: cors });
    }
    return Response.json(["Green", "Mint"],
      { headers: cors });
  },
};` }
        ]
      },
      {
        id: 'c5l2', title: 'Tokens', blurb: 'Know who’s asking, and what they may do',
        steps: [
          { t: 'learn', h: 'A token in a header',
            md: 'Level 1 guarded a route with a key in a made-up header. The usual place is the `Authorization` header, as the word `Bearer`, a space, and the token.\n\n“Bearer” means that whoever holds the token is let in. So it’s only ever sent over HTTPS, and the Worker’s copy lives in a secret, never in the code. Two requests are sent here: one with the token, and one without.',
            vars: { API_TOKEN: 'tea-4821' },
            req: [{ method: 'GET', path: '/', headers: { Authorization: 'Bearer tea-4821' } }, 'GET /'],
            code: `export default {
  async fetch(request, env) {
    const auth =
      request.headers.get("Authorization");
    if (auth !== "Bearer " + env.API_TOKEN) {
      return new Response("No entry",
        { status: 401 });
    }
    return new Response("Welcome");
  },
};` },
          { t: 'choice', q: 'A caller’s token is abc123. What goes in its `Authorization` header?',
            opts: ['`Bearer abc123`', '`abc123 Bearer`', '`Token: abc123`', '`Login abc123`'], a: 0,
            why: 'The scheme comes first, then a space, then the token.' },
          { t: 'learn', h: '401 or 403?',
            md: 'Two status codes say no, and they mean different things. 401 means “I don’t know who you are”: no token was sent, or it isn’t a valid one. 403 means “I know who you are, and you’re not allowed”.\n\nThis Worker knows two tokens. Readers may look, and only the admin may delete. Three DELETE requests are sent: from a reader, from the admin, and from a stranger.',
            vars: { ADMIN_TOKEN: 'boss-77', READER_TOKEN: 'guest-12' },
            req: [{ method: 'DELETE', path: '/teas/2', headers: { Authorization: 'Bearer guest-12' } }, { method: 'DELETE', path: '/teas/2', headers: { Authorization: 'Bearer boss-77' } }, 'DELETE /teas/2'],
            code: `export default {
  async fetch(request, env) {
    const auth =
      request.headers.get("Authorization");
    const admin =
      auth === "Bearer " + env.ADMIN_TOKEN;
    const reader =
      auth === "Bearer " + env.READER_TOKEN;
    if (!admin && !reader) {
      return new Response("Who are you?",
        { status: 401 });
    }
    if (request.method === "DELETE" && !admin) {
      return new Response("Readers may not delete",
        { status: 403 });
    }
    return new Response("Done");
  },
};` },
          { t: 'choice', q: 'A signed-in customer asks to delete another customer’s order. Which status fits?',
            opts: ['403', '401', '201', '502'], a: 0,
            why: 'They’re known, and they’re not allowed. A 401 would wrongly suggest that signing in again might help.' },
          { t: 'learn', h: 'Open to read, closed to write',
            md: 'Most APIs let anyone read, and guard the requests that change things. Check the method first, then the token.\n\nKeep the check in one place near the top. A check that’s repeated inside each route is one that some later route will forget.',
            vars: { API_TOKEN: 'tea-4821' },
            req: ['GET /teas', 'POST /teas', { method: 'POST', path: '/teas', headers: { Authorization: 'Bearer tea-4821' } }],
            code: `export default {
  async fetch(request, env) {
    if (request.method !== "GET") {
      const auth =
        request.headers.get("Authorization");
      if (auth !== "Bearer " + env.API_TOKEN) {
        return new Response("No entry",
          { status: 401 });
      }
    }
    return new Response(
      request.method + " allowed");
  },
};` },
          { t: 'choice', q: 'Why must a bearer token only ever be sent over HTTPS?',
            opts: ['Anyone who reads it on the way can use it', 'Plain HTTP can’t carry any headers', 'Tokens are too long for plain HTTP', 'Cloudflare charges extra for HTTP'], a: 0,
            why: 'The token is the whole proof. HTTPS encrypts the request, headers included, so that nobody between the caller and Cloudflare can copy it.' },
          { t: 'blank', q: 'Compare the header with the secret', code: `const auth =\n  request.headers.get("Authorization");\nif (auth !== "___ " + env.API_TOKEN) {\n  return new Response("No entry",\n    { status: 401 });\n}`, gaps: ['Bearer'],
            opts: ['Bearer', 'Token', 'Secret', 'Key'],
            why: 'The header’s value is the word Bearer, a space, and then the token.' },
          { t: 'code', q: 'Guard this API. Anyone may send a GET. Any other method needs the header `Authorization: Bearer` followed by the secret API_TOKEN. With no `Authorization` header at all, answer `{ error: "Sign in first" }` with status 401. With the wrong token, answer `{ error: "Wrong token" }` with status 403.',
            vars: { API_TOKEN: 'tea-4821' }, alt: { vars: { API_TOKEN: 'leaf-9000' } },
            starter: `export default {
  async fetch(request, env) {

    if (request.method === "GET") {
      return Response.json(["Green", "Mint"]);
    }
    return Response.json({ saved: true },
      { status: 201 });
  },
};`,
            reqs: ['GET /teas', { method: 'POST', path: '/teas', body: { name: 'Chai' } }, { method: 'POST', path: '/teas', body: { name: 'Chai' }, headers: { Authorization: 'Bearer guess' } }, { method: 'POST', path: '/teas', body: { name: 'Chai' }, headers: { Authorization: 'Bearer tea-4821' } }],
            must: [[/env\.API_TOKEN/, 'Compare the header with the secret, `env.API_TOKEN`, so that the token never appears in the code.']],
            hint: 'At the top: `if (request.method !== "GET") { … }`. Inside, read `request.headers.get("Authorization")`. If it’s `null`, return the 401. If it isn’t `"Bearer " + env.API_TOKEN`, return the 403.',
            sol: `export default {
  async fetch(request, env) {
    if (request.method !== "GET") {
      const auth =
        request.headers.get("Authorization");
      if (!auth) {
        return Response.json(
          { error: "Sign in first" }, { status: 401 });
      }
      if (auth !== "Bearer " + env.API_TOKEN) {
        return Response.json(
          { error: "Wrong token" }, { status: 403 });
      }
    }
    if (request.method === "GET") {
      return Response.json(["Green", "Mint"]);
    }
    return Response.json({ saved: true },
      { status: 201 });
  },
};` }
        ]
      },
      {
        id: 'c5l3', title: 'Calling other services', blurb: 'A Worker in the middle',
        steps: [
          { t: 'learn', h: 'A Worker can make requests too',
            md: '`fetch` inside a Worker calls another server, as it does in a browser. The Worker sits in the middle: it asks a service for data, and passes on only what the visitor should have.\n\nThe supplier’s list here includes what each tea costs the shop, which the shop would rather not publish.',
            net: C2_SUPPLY, req: ['GET /menu'],
            code: `export default {
  async fetch(request) {
    const res = await fetch(
      "https://api.loop.dev/teas");
    const teas = await res.json();
    const menu = teas.map((t) => (
      { name: t.name, price: t.price }));
    return Response.json(menu);
  },
};` },
          { t: 'choice', q: 'Why fetch the supplier’s data in the Worker, and not from the page itself?',
            opts: ['The Worker can hold back what visitors shouldn’t see', 'Browsers aren’t able to call other servers', 'Only Workers are able to read JSON', 'It makes the supplier’s server faster'], a: 0,
            why: 'Whatever reaches a browser can be read by its owner. The Worker decides what leaves.' },
          { t: 'learn', h: 'Keeping a key out of the browser',
            md: 'Many services want a key with every call. A key sent from a page can be read by anyone who opens the browser’s tools. Kept in a Worker’s secret, it never leaves Cloudflare: the page calls your Worker, and the Worker calls the service with the key.',
            net: { 'https://api.loop.dev/weather': { city: 'Lisbon', temp: 17 } }, vars: { WEATHER_KEY: 'wk-5521' }, req: ['GET /weather'],
            code: `export default {
  async fetch(request, env) {
    const res = await fetch(
      "https://api.loop.dev/weather", {
        headers: {
          Authorization:
            "Bearer " + env.WEATHER_KEY,
        },
      });
    return Response.json(await res.json());
  },
};` },
          { t: 'learn', h: 'When the other side fails',
            md: 'Other people’s servers break. `res.ok` is true when the status is in the 200s. When it isn’t, don’t pass the mess on. Answer with 502, “bad gateway”, which means “I’m fine, and the server I depend on isn’t”.\n\nThe weather service in this example is down.',
            net: { 'https://api.loop.dev/weather': { $status: 503, $body: { error: 'busy' } } }, req: ['GET /weather'],
            code: `export default {
  async fetch(request) {
    const res = await fetch(
      "https://api.loop.dev/weather");
    if (!res.ok) {
      return Response.json(
        { error: "Weather is unavailable" },
        { status: 502 });
    }
    return Response.json(await res.json());
  },
};` },
          { t: 'choice', q: 'Your Worker calls a payment service, and the service answers 500. Which status should your Worker give its own caller?',
            opts: ['502', '200', '404', '401'], a: 0,
            why: '502 says that the fault lies behind you, and that trying again later may work.' },
          { t: 'blank', q: 'Check that the other server answered well', code: `const res = await fetch(url);\nif (!res.___) {\n  return new Response("Try later",\n    { status: 502 });\n}`, gaps: ['ok'],
            opts: ['ok', 'done', 'json', 'fine'],
            why: '`res.ok` is `true` for any status from 200 to 299.' },
          { t: 'code', q: 'Answer a request such as GET /price?tea=Mint with that tea’s name and price, as JSON such as `{ name: "Mint", price: 4 }`. The teas come from https://api.loop.dev/teas, which also lists what each costs the shop: leave that out. If no tea has that name, answer `{ error: "No such tea" }` with status 404. If the supplier doesn’t answer well, answer `{ error: "Supplier unavailable" }` with status 502.',
            net: C2_SUPPLY,
            alt: { net: { 'https://api.loop.dev/teas': { $status: 500, $body: { error: 'down' } } }, msg: 'That works while the supplier is up. When the supplier answers with an error, the Worker should answer `{ error: "Supplier unavailable" }` with status 502. Check `res.ok` before reading the data.' },
            starter: `export default {
  async fetch(request) {
    const url = new URL(request.url);
    const name = url.searchParams.get("tea");

  },
};`,
            reqs: ['GET /price?tea=Mint', 'GET /price?tea=Chai', 'GET /price?tea=Cocoa'],
            hint: 'Fetch the list and check `res.ok` first. Then `const teas = await res.json();` and `const tea = teas.find((t) => t.name === name);`. No tea means the 404. Otherwise `Response.json({ name: tea.name, price: tea.price })`.',
            sol: `export default {
  async fetch(request) {
    const url = new URL(request.url);
    const name = url.searchParams.get("tea");
    const res = await fetch(
      "https://api.loop.dev/teas");
    if (!res.ok) {
      return Response.json(
        { error: "Supplier unavailable" },
        { status: 502 });
    }
    const teas = await res.json();
    const tea = teas.find((t) => t.name === name);
    if (!tea) {
      return Response.json(
        { error: "No such tea" }, { status: 404 });
    }
    return Response.json(
      { name: tea.name, price: tea.price });
  },
};` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'c6', title: 'KV in depth',
    lessons: [
      {
        id: 'c6l1', title: 'JSON, prefixes and lists', blurb: 'Keep objects, and find them again',
        steps: [
          { t: 'learn', h: 'Objects in KV',
            md: 'KV stores text. To keep an object, turn it into JSON text on the way in. On the way out, pass `"json"` as the second argument to `get`, and KV turns it back for you.',
            kv: { STORE: {} }, req: ['POST /', 'GET /'],
            code: `export default {
  async fetch(request, env) {
    if (request.method === "POST") {
      const user = { name: "Ann", teas: 12 };
      await env.STORE.put(
        "user:ann", JSON.stringify(user));
      return new Response("Saved",
        { status: 201 });
    }
    const user =
      await env.STORE.get("user:ann", "json");
    return new Response(
      user.name + " has bought " + user.teas);
  },
};` },
          { t: 'choice', q: 'A key holds JSON text. What does `env.STORE.get("user:ann", "json")` give?',
            opts: ['A JavaScript object, ready to use', 'The JSON, as one piece of text', 'A Response with a JSON body', 'A list of every key in the store'], a: 0,
            why: 'With `"json"`, KV does the `JSON.parse` for you. A missing key still gives `null`.' },
          { t: 'learn', h: 'Names with a pattern',
            md: 'KV has no tables, so the key’s name does the organising. The custom is a kind, a colon and an id: `user:ann`, `order:1042`.\n\n`list` then finds every key that starts with a given prefix. It gives the names only, in alphabetical order, and at most a thousand at a time.',
            kv: { STORE: { 'user:ann': '{"name":"Ann","teas":12}', 'user:bo': '{"name":"Bo","teas":3}', 'order:1042': '{"total":9}' } }, req: ['GET /'],
            code: `export default {
  async fetch(request, env) {
    const found =
      await env.STORE.list({ prefix: "user:" });
    const names = found.keys.map((k) => k.name);
    return Response.json(names);
  },
};` },
          { t: 'choice', q: 'A store holds the keys order:7, user:ann and user:bo. What does `list({ prefix: "user:" })` find?',
            opts: ['The names user:ann and user:bo', 'The names of all three keys', 'The name order:7 and no others', 'The values stored for ann and bo'], a: 0,
            why: 'Only the keys that start with the prefix, and only their names. Each value needs a `get`.' },
          { t: 'learn', h: 'From names to values',
            md: 'To get the values, `get` each key. `Promise.all` waits for a whole list of promises together, so the reads happen side by side, not one after another.',
            kv: { STORE: { 'user:ann': '{"name":"Ann","teas":12}', 'user:bo': '{"name":"Bo","teas":3}', 'order:1042': '{"total":9}' } }, req: ['GET /'],
            code: `export default {
  async fetch(request, env) {
    const found =
      await env.STORE.list({ prefix: "user:" });
    const users = await Promise.all(
      found.keys.map((k) =>
        env.STORE.get(k.name, "json")));
    return Response.json(users);
  },
};` },
          { t: 'learn', h: 'KV or D1?',
            md: 'KV is superb at one thing: reading a value by its key, anywhere in the world, very fast. It can’t search inside values, sort them, or add them up.\n\nWhen you catch yourself listing every key to find the right one, the data wants a database, and that’s D1.' },
          { t: 'choice', q: 'Which job suits KV better than D1?',
            opts: ['Looking up a site’s settings by name', 'Finding every order over £50', 'Sorting customers by their spending', 'Adding up a month of sales'], a: 0,
            why: 'One key, one value, read often. The other three need a query, which is what a database is for.' },
          { t: 'blank', q: 'Find every key that starts with order:', code: `const found = await env.STORE.list(\n  { ___: "order:" });`, gaps: ['prefix'],
            opts: ['prefix', 'start', 'match', 'key'],
            why: '`list` takes an object, and `prefix` is the start that every key must share.' },
          { t: 'code', q: 'Answer with the names of the teas that are in stock, as a JSON list such as `["Chai", "Mint"]`. Each tea is kept in the KV namespace STORE, under a key that starts `tea:`, as JSON with a name and a stock number. Leave out the teas whose stock is 0.',
            kv: { STORE: { 'tea:chai': '{"name":"Chai","stock":4}', 'tea:green': '{"name":"Green","stock":0}', 'tea:mint': '{"name":"Mint","stock":9}', 'user:ann': '{"name":"Ann"}' } },
            alt: { kv: { STORE: { 'tea:assam': '{"name":"Assam","stock":0}', 'tea:oolong': '{"name":"Oolong","stock":2}', 'order:1': '{"total":4}' } } },
            starter: `export default {
  async fetch(request, env) {

  },
};`,
            reqs: ['GET /'],
            must: [[/\.list\s*\(/, 'Find the keys with `env.STORE.list({ prefix: "tea:" })`.']],
            hint: 'List with the prefix `"tea:"`. Read each one: `await Promise.all(found.keys.map((k) => env.STORE.get(k.name, "json")))`. Then `.filter((t) => t.stock > 0).map((t) => t.name)`.',
            sol: `export default {
  async fetch(request, env) {
    const found =
      await env.STORE.list({ prefix: "tea:" });
    const teas = await Promise.all(
      found.keys.map((k) =>
        env.STORE.get(k.name, "json")));
    const names = teas
      .filter((t) => t.stock > 0)
      .map((t) => t.name);
    return Response.json(names);
  },
};` }
        ]
      },
      {
        id: 'c6l2', title: 'Expiry, and remembering answers', blurb: 'Values that clean up after themselves',
        steps: [
          { t: 'learn', h: 'Values with a lifetime',
            md: 'Some values are only good for a while: a sign-in code, a price that changes hourly. Give `put` a third argument with `expirationTtl`, a number of seconds, and KV deletes the value when the time is up. The shortest lifetime allowed is 60 seconds.\n\nThis example saves a code for five minutes, reads it, and reads it again ten minutes later.',
            kv: { STORE: {} }, req: ['POST /code', 'GET /code', 'wait 600', 'GET /code'],
            code: `export default {
  async fetch(request, env) {
    if (request.method === "POST") {
      await env.STORE.put("code", "4821",
        { expirationTtl: 300 });
      return new Response("Code saved");
    }
    const code = await env.STORE.get("code");
    return new Response(code || "No code");
  },
};` },
          { t: 'choice', q: 'What does `{ expirationTtl: 3600 }` ask KV to do?',
            opts: ['Delete the value after an hour', 'Keep the value for 3,600 days', 'Refuse new writes for an hour', 'Read the value 3,600 times'], a: 0,
            why: 'TTL stands for “time to live”, and it’s counted in seconds. 3,600 seconds is an hour.' },
          { t: 'learn', h: 'Remember an answer',
            md: 'Calling another service on every request is slow, and some services charge for each call. Keep the answer in KV for a while, and most visitors never cause a call at all.\n\nThe pattern is always the same: look in the store, and only if nothing’s there, fetch, save and answer. This Worker logs each real call. Three requests are sent, the third one ten minutes on. The console, at the bottom, shows how many calls were made.',
            kv: { STORE: {} }, net: { 'https://api.loop.dev/rates': { EUR: 1.15, USD: 1.27 } }, req: ['GET /', 'GET /', 'wait 600', 'GET /'],
            code: `export default {
  async fetch(request, env) {
    let text = await env.STORE.get("rates");
    if (text === null) {
      console.log("Asking the rates service");
      const res = await fetch(
        "https://api.loop.dev/rates");
      text = await res.text();
      await env.STORE.put("rates", text,
        { expirationTtl: 300 });
    }
    return new Response(text);
  },
};` },
          { t: 'choice', q: 'A Worker keeps an answer in KV for 300 seconds. A hundred visitors arrive in the next minute. Roughly how many calls reach the other service?',
            opts: ['One', 'A hundred', 'Three hundred', 'Sixty'], a: 0,
            why: 'The first request fetches and saves, and the rest are answered from the store. In real life a few requests can slip in before the first save lands, so it’s sometimes two or three.' },
          { t: 'learn', h: 'Fast to read, slow to agree',
            md: 'KV keeps copies of your data all over the world, which is why reads are quick. The price is that a write takes time to reach every copy: up to a minute. Someone on the other side of the world may briefly see the old value. And one key takes at most one write a second.\n\nSo KV suits things that are read often and changed rarely: settings, remembered answers, redirects. A stock count, or a counter that many visitors bump at once, belongs in D1.' },
          { t: 'choice', q: 'Which of these is a poor fit for KV?',
            opts: ['A stock count that changes with every sale', 'The address that a short link points to', 'A shop’s opening hours for the week', 'A remembered copy of a weather report'], a: 0,
            why: 'Two sales in the same second would each read the old count, and one of the writes would be lost.' },
          { t: 'blank', q: 'Keep the value for ten minutes', code: `await env.STORE.put("rates", text,\n  { ___: 600 });`, gaps: ['expirationTtl'],
            opts: ['expirationTtl', 'maxAge', 'timeout', 'keepFor'],
            why: 'The option is `expirationTtl`, and it counts in seconds.' },
          { t: 'code', q: 'This Worker fetches the menu on every request. Make it remember the menu. Look for the key menu in the KV namespace STORE. If it’s there, answer with it, and the header `X-Cache: HIT`. If not, fetch the menu, save it under menu for 300 seconds, and answer with the header `X-Cache: MISS`.',
            kv: { STORE: {} }, net: { 'https://api.loop.dev/menu': ['Green', 'Mint', 'Chai'] }, calls: true,
            starter: `export default {
  async fetch(request, env) {
    const res = await fetch(
      "https://api.loop.dev/menu");
    const text = await res.text();
    return new Response(text);
  },
};`,
            reqs: ['GET /', 'GET /', 'wait 600', 'GET /'],
            hint: 'Start with `const kept = await env.STORE.get("menu");`. If it isn’t `null`, return it with `{ headers: { "X-Cache": "HIT" } }`. Otherwise fetch, `await env.STORE.put("menu", text, { expirationTtl: 300 })`, and return the text with `"X-Cache": "MISS"`. The third request comes ten minutes later, so it should be a MISS again.',
            sol: `export default {
  async fetch(request, env) {
    const kept = await env.STORE.get("menu");
    if (kept !== null) {
      return new Response(kept,
        { headers: { "X-Cache": "HIT" } });
    }
    const res = await fetch(
      "https://api.loop.dev/menu");
    const text = await res.text();
    await env.STORE.put("menu", text,
      { expirationTtl: 300 });
    return new Response(text,
      { headers: { "X-Cache": "MISS" } });
  },
};` }
        ]
      },
      {
        id: 'c6l3', title: 'Build: a link shortener', blurb: 'Three stages: save a link, follow it, list them', build: true,
        steps: [
          { t: 'learn', h: 'KV’s perfect job',
            md: 'A short link is one small value, looked up by its key, and read far more often than it’s written. That’s exactly what KV is for.\n\nEach link is kept under a key made of `link:` and its short name, such as `link:tea`, and the value is the long address. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Make a POST to /links save a link. Its body is JSON with a slug and a url. Save the url in the KV namespace LINKS, under the key `link:` followed by the slug. Answer with the slug and the url as JSON, and status 201. If either is missing, answer `{ error: "A slug and a url are needed" }` with status 400.',
            kv: { LINKS: {} }, stored: true,
            starter: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "POST"
        && url.pathname === "/links") {

    }
    return new Response("Not found", { status: 404 });
  },
};`,
            reqs: [{ method: 'POST', path: '/links', body: { slug: 'tea', url: 'https://shop.example/teas' } }, { method: 'POST', path: '/links', body: { slug: 'x' } }, { method: 'POST', path: '/links', body: { url: 'https://shop.example' } }],
            hint: 'Read the body with `await request.json()`. If `!data.slug || !data.url`, return the 400. Otherwise `await env.LINKS.put("link:" + data.slug, data.url);`, then `Response.json({ slug: data.slug, url: data.url }, { status: 201 })`.',
            sol: C2_L1 },
          { t: 'code', carry: true, q: 'Stage 2. Make the links work. For any other request, take the slug from the path, so that /tea gives tea, and look up the key `link:` followed by it. If it’s there, answer with `Response.redirect(address, 302)`, which sends the browser on to that address. If not, keep the Not found answer.',
            kv: { LINKS: {} },
            starter: C2_L1 + `\n`,
            reqs: [{ method: 'POST', path: '/links', body: { slug: 'tea', url: 'https://shop.example/teas' } }, 'GET /tea', 'GET /coffee'],
            hint: 'After the POST block: `const target = await env.LINKS.get("link:" + url.pathname.slice(1));`. Then `if (target !== null) { return Response.redirect(target, 302); }`, above the final 404.',
            sol: C2_L2 },
          { t: 'code', carry: true, q: 'Stage 3. Two finishing touches. A POST for a slug that’s already taken is refused: answer `{ error: "That slug is taken" }` with status 409, and leave the old link as it was. And a GET to /links answers with a JSON list of every slug, such as `["mint", "tea"]`.',
            kv: { LINKS: {} }, stored: true,
            starter: C2_L2 + `\n`,
            reqs: [{ method: 'POST', path: '/links', body: { slug: 'tea', url: 'https://shop.example/teas' } }, { method: 'POST', path: '/links', body: { slug: 'tea', url: 'https://other.example' } }, 'GET /tea', { method: 'POST', path: '/links', body: { slug: 'mint', url: 'https://shop.example/mint' } }, 'GET /links'],
            hint: 'Before the `put`: `const taken = await env.LINKS.get(key);`, and return the 409 if it isn’t `null`. For the list, add a block above the redirect: `if (url.pathname === "/links") { … }`. Inside, `const found = await env.LINKS.list({ prefix: "link:" });`, and answer with `found.keys.map((k) => k.name.slice(5))`.',
            sol: C2_L3,
            why: 'Forty lines, and it’s a real product. The same Worker, deployed, would answer from whichever of Cloudflare’s cities is nearest to each person who presses a link.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'c7', title: 'D1 in depth',
    lessons: [
      {
        id: 'c7l1', title: 'Writing rows', blurb: 'Insert, update and delete, and know what happened',
        steps: [
          { t: 'learn', h: 'run, and its report',
            md: 'Level 1 read from D1 with `all` and `first`. To change data, finish the statement with `run`. It gives back a report: `meta.last_row_id` is the id the new row was given, and `meta.changes` is how many rows were affected.\n\nValues still go in with `bind`, never glued into the SQL.',
            d1: { DB: C2_TEAS }, req: [{ method: 'POST', path: '/teas', body: { name: 'Earl Grey', price: 5 } }],
            code: `export default {
  async fetch(request, env) {
    const data = await request.json();
    const out = await env.DB
      .prepare(
        "INSERT INTO teas (name, price) VALUES (?, ?)")
      .bind(data.name, data.price)
      .run();
    return Response.json(
      { id: out.meta.last_row_id, name: data.name },
      { status: 201 });
  },
};` },
          { t: 'choice', q: 'After an INSERT, where is the new row’s id?',
            opts: ['`out.meta.last_row_id`', '`out.results.id`', '`out.meta.changes`', '`out.id`'], a: 0,
            why: 'The report’s `meta` describes what the statement did. `changes` counts the rows it touched.' },
          { t: 'learn', h: 'Did anything change?',
            md: 'An UPDATE or a DELETE for an id that doesn’t exist isn’t an error to the database. It simply changes no rows. `meta.changes` tells you, so that the API can answer 404 honestly.\n\nTwo requests are sent: one for tea 2, and one for tea 99.',
            d1: { DB: C2_TEAS }, req: ['PUT /2', 'PUT /99'],
            code: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const id = url.pathname.slice(1);
    const out = await env.DB
      .prepare(
        "UPDATE teas SET price = 5 WHERE id = ?")
      .bind(id)
      .run();
    if (out.meta.changes === 0) {
      return new Response("No such tea",
        { status: 404 });
    }
    return new Response("Price changed");
  },
};` },
          { t: 'choice', q: 'A DELETE runs for an id that isn’t in the table. What happens?',
            opts: ['It succeeds, and `meta.changes` is 0', 'D1 throws an error, and the Worker stops', 'Every row in the table is deleted', 'The row is created, and then deleted'], a: 0,
            why: 'Deleting nothing is a perfectly good statement. It’s up to the Worker to notice, and to say so.' },
          { t: 'learn', h: 'The right status for each change',
            md: 'Callers rely on the status to know what happened. Use 201 for something created, and 200 with the new version for a change. A delete answers 204, with no body.\n\nWhen the thing isn’t there, answer 404. When what was sent is wrong, answer 400.' },
          { t: 'choice', q: 'A DELETE worked. Which answer is the usual one?',
            opts: ['Status 204, with no body', 'Status 201, with the deleted row', 'Status 404, since it’s now gone', 'Status 400, with a message'], a: 0,
            why: '204 means “done, and there’s nothing to send back”. Make it with `new Response(null, { status: 204 })`.' },
          { t: 'blank', q: 'Finish a statement that changes data', code: `await env.DB\n  .prepare("DELETE FROM teas WHERE id = ?")\n  .bind(id)\n  .___();`, gaps: ['run'],
            opts: ['run', 'all', 'first', 'go'],
            why: '`run` carries the statement out, and reports on it. `all` and `first` are for reading rows.' },
          { t: 'code', q: 'Make a request such as DELETE /teas/2 delete the tea with that id. If a row was deleted, answer with status 204 and no body. If there was no such tea, answer `{ error: "No such tea" }` with status 404. A GET already lists the teas.',
            d1: { DB: C2_TEAS },
            starter: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "DELETE") {
      const id = url.pathname.split("/")[2];

    }
    const all = await env.DB
      .prepare("SELECT id, name FROM teas")
      .all();
    return Response.json(all.results);
  },
};`,
            reqs: ['DELETE /teas/2', 'DELETE /teas/2', 'DELETE /teas/99', 'GET /teas'],
            hint: 'Prepare `"DELETE FROM teas WHERE id = ?"`, `bind(id)`, and `run()` it into `out`. If `out.meta.changes === 0`, return the 404. Otherwise `return new Response(null, { status: 204 });`.',
            sol: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "DELETE") {
      const id = url.pathname.split("/")[2];
      const out = await env.DB
        .prepare("DELETE FROM teas WHERE id = ?")
        .bind(id)
        .run();
      if (out.meta.changes === 0) {
        return Response.json(
          { error: "No such tea" }, { status: 404 });
      }
      return new Response(null, { status: 204 });
    }
    const all = await env.DB
      .prepare("SELECT id, name FROM teas")
      .all();
    return Response.json(all.results);
  },
};` }
        ]
      },
      {
        id: 'c7l2', title: 'All or nothing', blurb: 'Changes that must happen together',
        steps: [
          { t: 'learn', h: 'Two changes that belong together',
            md: 'Selling a tea means two changes: take it off the stock, and record the order. If the first happens and the second fails, the numbers are wrong for good.\n\n`batch` takes a list of prepared statements and runs them as one transaction: either all of them happen, or none do.',
            d1: { DB: C2_STOCK }, req: ['POST /'],
            code: `export default {
  async fetch(request, env) {
    await env.DB.batch([
      env.DB.prepare(
        "UPDATE stock SET qty = qty - 2 WHERE id = 1"),
      env.DB.prepare(
        "INSERT INTO orders (tea, qty) VALUES ('Green', 2)"),
    ]);
    const left = await env.DB
      .prepare("SELECT qty FROM stock WHERE id = 1")
      .first("qty");
    return new Response("Green left: " + left);
  },
};` },
          { t: 'choice', q: 'A batch holds three statements, and the second one fails. What state is the database in afterwards?',
            opts: ['Unchanged: none of the three took effect', 'The first took effect, and the rest didn’t', 'The first and the third took effect', 'Locked, until somebody repairs it'], a: 0,
            why: 'A transaction is all or nothing. The first statement’s change is undone when the second fails.' },
          { t: 'learn', h: 'Let the database say no',
            md: 'The stock table has a rule: `CHECK (qty >= 0)`. An order for more than is left breaks the rule, D1 throws an error, and the whole batch is undone, the order row included.\n\nCatch the error with `try` and `catch`, and answer with something useful. Three orders are sent here: for 2, for 50, and for 1.',
            d1: { DB: C2_STOCK }, req: ['POST /?n=2', 'POST /?n=50', 'POST /?n=1'],
            code: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const n = Number(url.searchParams.get("n"));
    try {
      await env.DB.batch([
        env.DB.prepare(
          "UPDATE stock SET qty = qty - ? WHERE id = 1")
          .bind(n),
        env.DB.prepare(
          "INSERT INTO orders (tea, qty) VALUES ('Green', ?)")
          .bind(n),
      ]);
    } catch (e) {
      return new Response("Not enough stock",
        { status: 409 });
    }
    const count = await env.DB
      .prepare("SELECT COUNT(*) AS n FROM orders")
      .first("n");
    return new Response("Orders so far: " + count);
  },
};` },
          { t: 'choice', q: 'Why put the rule in the table, with CHECK, as well as testing the stock in the Worker?',
            opts: ['Two requests at once can both pass the Worker’s test', 'A CHECK makes every query on the table faster', 'Workers aren’t able to compare two numbers', 'D1 refuses to create a table with no rules'], a: 0,
            why: 'Two buyers can ask for the last tea in the same instant. Each Worker reads a stock of 1, and each thinks it’s fine. Only the database sees both, and it lets one through.' },
          { t: 'learn', h: 'No BEGIN here',
            md: 'Many databases open a transaction with BEGIN and close it with COMMIT. D1 doesn’t take those from a Worker. `batch` is the way: the statements are prepared first, and handed over together.\n\nOne limit follows. A statement in a batch can’t use the answer to an earlier one. When the second step depends on the first, the SQL has to do the deciding itself, as the CHECK does here.' },
          { t: 'blank', q: 'Run both statements as one transaction', code: `await env.DB.___([\n  takeFromStock,\n  addTheOrder,\n]);`, gaps: ['batch'],
            opts: ['batch', 'both', 'all', 'commit'],
            why: '`batch` takes a list of prepared statements, and they succeed or fail together.' },
          { t: 'code', q: 'Make a POST to /orders place an order. Its body is JSON with a tea_id and a qty. In one batch, take the qty off that tea’s row in stock, and add a row to orders with the tea_id and the qty. Answer `{ ok: true }` with status 201. If the batch fails, because there isn’t enough stock, answer `{ error: "Not enough stock" }` with status 409.',
            d1: { DB: C2_STOCK2 },
            starter: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "POST"
        && url.pathname === "/orders") {
      const data = await request.json();

    }
    const stock = await env.DB
      .prepare("SELECT name, qty FROM stock")
      .all();
    const orders = await env.DB
      .prepare("SELECT COUNT(*) AS n FROM orders")
      .first("n");
    return Response.json(
      { stock: stock.results, orders });
  },
};`,
            reqs: [{ method: 'POST', path: '/orders', body: { tea_id: 1, qty: 2 } }, { method: 'POST', path: '/orders', body: { tea_id: 2, qty: 3 } }, 'GET /', { method: 'POST', path: '/orders', body: { tea_id: 2, qty: 1 } }, 'GET /'],
            must: [[/\.batch\s*\(/, 'Run the two statements together, with `env.DB.batch([…])`, so that they succeed or fail as one.']],
            hint: 'Inside `try`: `await env.DB.batch([ … ])` with two prepared statements. One is `"UPDATE stock SET qty = qty - ? WHERE id = ?"` bound to `data.qty, data.tea_id`. The other is `"INSERT INTO orders (tea_id, qty) VALUES (?, ?)"` bound to `data.tea_id, data.qty`. In `catch`, return the 409. After the `try`, return the 201.',
            sol: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "POST"
        && url.pathname === "/orders") {
      const data = await request.json();
      try {
        await env.DB.batch([
          env.DB.prepare(
            "UPDATE stock SET qty = qty - ? WHERE id = ?")
            .bind(data.qty, data.tea_id),
          env.DB.prepare(
            "INSERT INTO orders (tea_id, qty) VALUES (?, ?)")
            .bind(data.tea_id, data.qty),
        ]);
      } catch (e) {
        return Response.json(
          { error: "Not enough stock" },
          { status: 409 });
      }
      return Response.json({ ok: true },
        { status: 201 });
    }
    const stock = await env.DB
      .prepare("SELECT name, qty FROM stock")
      .all();
    const orders = await env.DB
      .prepare("SELECT COUNT(*) AS n FROM orders")
      .first("n");
    return Response.json(
      { stock: stock.results, orders });
  },
};` }
        ]
      },
      {
        id: 'c7l3', title: 'Paging and searching', blurb: 'Big tables, a screenful at a time',
        steps: [
          { t: 'learn', h: 'A page at a time',
            md: 'A table with ten thousand rows can’t be sent in one answer. `LIMIT` says how many rows to give, and `OFFSET` how many to skip first. Page 2, at three to a page, skips three and gives the next three.\n\nAlways add an ORDER BY, or the pages aren’t sure to line up.',
            d1: { DB: C2_SEVEN }, req: ['GET /?page=1', 'GET /?page=2', 'GET /?page=3'],
            code: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const page =
      Number(url.searchParams.get("page")) || 1;
    const out = await env.DB
      .prepare(
        "SELECT name FROM teas ORDER BY name LIMIT 3 OFFSET ?")
      .bind((page - 1) * 3)
      .all();
    return Response.json(
      out.results.map((t) => t.name));
  },
};` },
          { t: 'choice', q: 'At 10 rows a page, which OFFSET gives page 4?',
            opts: ['30', '40', '4', '10'], a: 0,
            why: 'Three full pages come before page 4, so 30 rows are skipped. The sum is the page number, less one, times the page size.' },
          { t: 'learn', h: 'Never trust a number from the address',
            md: 'The page arrives as text, and a visitor can type anything: `?page=banana`, `?page=-5`. `Number` turns nonsense into `NaN`, and `|| 1` swaps that for a 1. `Math.max` stops it going below 1.\n\nBecause the value is bound, and not glued into the SQL, the worst that a visitor can do is see an empty page.',
            norun: true,
            code: `const asked =
  Number(url.searchParams.get("page"));
const page = Math.max(1, Math.floor(asked) || 1);` },
          { t: 'learn', h: 'Searching',
            md: '`LIKE` matches text against a pattern, in which `%` stands for anything. To find the names that contain what was typed, put a `%` on each side of it, and bind the result. The percent signs are added in JavaScript, and the question mark stays alone in the SQL.',
            d1: { DB: C2_SEVEN }, req: ['GET /?q=ar', 'GET /?q=MINT'],
            code: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const q = url.searchParams.get("q") || "";
    const out = await env.DB
      .prepare(
        "SELECT name FROM teas WHERE name LIKE ? ORDER BY name")
      .bind("%" + q + "%")
      .all();
    return Response.json(
      out.results.map((t) => t.name));
  },
};` },
          { t: 'choice', q: 'A visitor searches for gre. What’s bound to the question mark, to find the names that contain it?',
            opts: ['`"%gre%"`', '`"gre"`', '`"gre%"`', '`"?gre?"`'], a: 0,
            why: 'A `%` on each side lets anything come before and after. `"gre%"` alone would only find names that start with it.' },
          { t: 'learn', h: 'Changing the tables safely',
            md: 'Sooner or later a table needs a new column. Changes to a database’s shape are written as migrations: numbered SQL files, kept in the project’s `migrations` folder and committed with the code.\n\nWrangler records which ones each database has had, and applies only the new ones. Try each on your local copy first, and then on the real one.',
            norun: true,
            code: `npx wrangler d1 migrations create shop add_origin
npx wrangler d1 migrations apply shop --local
npx wrangler d1 migrations apply shop --remote` },
          { t: 'choice', q: 'Why keep migrations as numbered files in the project?',
            opts: ['Every copy of the database gets the same changes, in order', 'D1 is unable to run SQL that isn’t kept in a file', 'Numbered files make each query run faster', 'It’s the only way to add rows to a table'], a: 0,
            why: 'Your laptop’s copy, a colleague’s and the live one all reach the same shape by the same steps, and Git shows who changed what.' },
          { t: 'code', q: 'Answer GET /teas with one page of teas: three at a time, ordered by name, as JSON such as `{ page: 1, teas: ["Assam", "Chai", "Darjeeling"] }`. The page number comes from `?page=` in the address. If it’s missing, or isn’t a number of 1 or more, use page 1.',
            d1: { DB: C2_SEVEN },
            starter: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);

  },
};`,
            reqs: ['GET /teas', 'GET /teas?page=2', 'GET /teas?page=3', 'GET /teas?page=banana', 'GET /teas?page=-4'],
            must: [[/\?/, 'Put a question mark in the SQL where the offset goes, and pass the number with `bind`.']],
            hint: '`const asked = Number(url.searchParams.get("page"));` then `const page = Math.max(1, Math.floor(asked) || 1);`. The query is `"SELECT name FROM teas ORDER BY name LIMIT 3 OFFSET ?"`, bound to `(page - 1) * 3`. Answer with `{ page, teas: out.results.map((t) => t.name) }`.',
            sol: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const asked =
      Number(url.searchParams.get("page"));
    const page = Math.max(1, Math.floor(asked) || 1);
    const out = await env.DB
      .prepare(
        "SELECT name FROM teas ORDER BY name LIMIT 3 OFFSET ?")
      .bind((page - 1) * 3)
      .all();
    return Response.json({
      page,
      teas: out.results.map((t) => t.name),
    });
  },
};` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'c8', title: 'Beyond one request',
    lessons: [
      {
        id: 'c8l1', title: 'After the answer, and on a schedule', blurb: 'Work that no visitor waits for',
        steps: [
          { t: 'learn', h: 'Don’t make the visitor wait',
            md: 'Some work matters to you and not to the visitor: recording a visit, writing a log. `fetch` has a third argument, `ctx`. Hand a promise to `ctx.waitUntil`, and Cloudflare keeps the Worker alive until it’s done, for up to 30 seconds after the answer has gone. The visitor gets the page at once.',
            d1: { DB: C2_VISITS }, req: ['GET /', 'GET /teas', 'GET /stats'],
            code: `export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/stats") {
      const n = await env.DB
        .prepare("SELECT COUNT(*) AS n FROM visits")
        .first("n");
      return new Response("Visits: " + n);
    }
    ctx.waitUntil(env.DB
      .prepare("INSERT INTO visits (path) VALUES (?)")
      .bind(url.pathname)
      .run());
    return new Response("Welcome");
  },
};` },
          { t: 'choice', q: 'What is `ctx.waitUntil` for?',
            opts: ['Work that can finish after the answer is sent', 'Work that the answer can’t be written without', 'Pausing the Worker until a certain time', 'Making a visitor wait for a slow page'], a: 0,
            why: 'It takes a promise, with no `await` in front, and lets it finish in the background.' },
          { t: 'choice', q: 'An answer needs a price from the database. Should that query go in `waitUntil`?',
            opts: ['No: await it, because the answer depends on it', 'Yes: every query belongs inside waitUntil', 'Yes: it makes the price arrive sooner', 'No: waitUntil isn’t able to run a query'], a: 0,
            why: 'Anything the response is built from has to be awaited first. `waitUntil` is for what comes afterwards.' },
          { t: 'learn', h: 'Work with no visitor at all',
            md: 'Some jobs belong to the clock, not to a request: a nightly tidy-up, an hourly check. A Worker can export a second function, `scheduled`, beside `fetch`. Cloudflare calls it at the times you set, with details of the trigger, and then `env` and `ctx` as usual.\n\nHere a Cron Trigger fires between two requests, and clears out the day’s visits.',
            d1: { DB: C2_VISITS + " INSERT INTO visits (path) VALUES ('/'), ('/teas'), ('/');" }, req: ['GET /', 'cron 0 0 * * *', 'GET /'],
            code: `export default {
  async fetch(request, env) {
    const n = await env.DB
      .prepare("SELECT COUNT(*) AS n FROM visits")
      .first("n");
    return new Response("Visits today: " + n);
  },

  async scheduled(controller, env, ctx) {
    console.log("Trigger: " + controller.cron);
    await env.DB
      .prepare("DELETE FROM visits")
      .run();
  },
};` },
          { t: 'learn', h: 'Setting the times',
            md: 'The times go in the configuration file, as cron expressions. They have the same five fields that Linux uses: minute, hour, day of the month, month, day of the week. `0 0 * * *` is midnight every day, and `*/30 * * * *` is every half hour.\n\nThe times are in UTC, so in summer a midnight job runs at 1 am by British clocks. A new or changed trigger can take up to 15 minutes to start working.',
            norun: true,
            code: `{
  "name": "tea-shop",
  "main": "src/index.js",
  "compatibility_date": "2026-11-01",
  "triggers": {
    "crons": ["0 0 * * *"]
  }
}` },
          { t: 'choice', q: 'Which cron expression runs at 9 am UTC every day?',
            opts: ['`0 9 * * *`', '`9 0 * * *`', '`* 9 * * *`', '`9 * * * *`'], a: 0,
            why: 'The minute comes first, and then the hour. `* 9 * * *` would run every minute from 9:00 to 9:59.' },
          { t: 'blank', q: 'Name the function that a Cron Trigger calls', code: `export default {\n  async fetch(request, env) {\n    return new Response("OK");\n  },\n\n  async ___(controller, env, ctx) {\n    await tidyUp(env);\n  },\n};`, gaps: ['scheduled'],
            opts: ['scheduled', 'cron', 'timer', 'trigger'],
            why: 'Cloudflare looks for a function with exactly this name, beside `fetch`.' },
          { t: 'code', q: 'Sign-in codes pile up in the table codes. Each row has a column called used, which is 0 or 1. Add a `scheduled` function to the Worker that deletes the used ones. The `fetch` function, which counts the codes, stays as it is.',
            d1: { DB: "CREATE TABLE codes (id INTEGER PRIMARY KEY, code TEXT, used INTEGER); INSERT INTO codes (code, used) VALUES ('4821', 1), ('7730', 0), ('1164', 1), ('9052', 1), ('3318', 0);" },
            alt: { d1: { DB: "CREATE TABLE codes (id INTEGER PRIMARY KEY, code TEXT, used INTEGER); INSERT INTO codes (code, used) VALUES ('1111', 0), ('2222', 0), ('3333', 1), ('4444', 0);" }, msg: 'That leaves the right number of codes here, but not with different rows in the table. Delete by the column: `WHERE used = 1`.' },
            starter: `export default {
  async fetch(request, env) {
    const n = await env.DB
      .prepare("SELECT COUNT(*) AS n FROM codes")
      .first("n");
    return new Response("Codes stored: " + n);
  },

};`,
            reqs: ['GET /', 'cron 0 3 * * *', 'GET /'],
            hint: 'After `fetch`, inside the same object: `async scheduled(controller, env, ctx) { await env.DB.prepare("DELETE FROM codes WHERE used = 1").run(); },`.',
            sol: `export default {
  async fetch(request, env) {
    const n = await env.DB
      .prepare("SELECT COUNT(*) AS n FROM codes")
      .first("n");
    return new Response("Codes stored: " + n);
  },

  async scheduled(controller, env, ctx) {
    await env.DB
      .prepare("DELETE FROM codes WHERE used = 1")
      .run();
  },
};` }
        ]
      },
      {
        id: 'c8l2', title: 'Files, and the rest of the toolbox', blurb: 'R2, queues, logs, and what to reach for',
        steps: [
          { t: 'learn', h: 'R2: storage for whole files',
            md: 'KV holds small values, and D1 holds rows. Photos, PDFs and videos go in R2, which stores whole files, called objects, of almost any size. Each has a key, which usually looks like a path.\n\n`get` gives the object, or `null`. Its `body` goes straight into a response, and `httpMetadata.contentType` says what kind of file it is.',
            r2: C2_FILES, req: ['GET /menu.txt', 'GET /photo.jpg'],
            code: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const key = url.pathname.slice(1);
    const file = await env.FILES.get(key);
    if (file === null) {
      return new Response("No such file",
        { status: 404 });
    }
    return new Response(file.body, {
      headers: {
        "Content-Type":
          file.httpMetadata.contentType,
      },
    });
  },
};` },
          { t: 'choice', q: 'Where does a 40 MB video belong?',
            opts: ['R2', 'KV', 'D1', 'A secret'], a: 0,
            why: 'R2 is built for whole files of any size. KV’s values top out at 25 MB, and are meant to be far smaller.' },
          { t: 'learn', h: 'Saving a file',
            md: '`put` stores an object under a key. Hand it the request’s body as it is, and an upload flows through to R2 without filling the Worker’s memory. The third argument records the kind of file, taken here from the upload’s own Content-Type header.\n\n`list` gives the objects in the bucket, each with its key and its size in bytes.',
            r2: { FILES: {} }, req: [{ method: 'PUT', path: '/notes/monday.txt', body: 'Order more mint', headers: { 'Content-Type': 'text/plain' } }, 'GET /'],
            code: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "PUT") {
      const key = url.pathname.slice(1);
      await env.FILES.put(key, request.body, {
        httpMetadata: {
          contentType:
            request.headers.get("Content-Type"),
        },
      });
      return new Response("Stored " + key,
        { status: 201 });
    }
    const found = await env.FILES.list();
    return Response.json(found.objects.map(
      (o) => ({ key: o.key, size: o.size })));
  },
};` },
          { t: 'learn', h: 'Picking the right store',
            md: 'Settings, remembered answers and redirects go in KV. Rows that you search, sort and join go in D1. Whole files go in R2.\n\nTwo more are worth knowing by name. Queues hold jobs to be done later, such as sending emails: one Worker adds a message, and another works through them. Durable Objects are for one live thing that many people share, such as a chat room or a game, where everybody must see the same state at once.' },
          { t: 'choice', q: 'A Worker must send a welcome email after each sign-up, without slowing the sign-up down. Which tool fits?',
            opts: ['Queues', 'R2', 'KV', 'D1'], a: 0,
            why: 'The sign-up drops a message on the queue and answers at once. A second Worker sends the emails, and tries again if one fails.' },
          { t: 'learn', h: 'Seeing what happened',
            md: 'A live Worker has no screen. Whatever it writes with `console.log` goes to Workers Logs, which new projects have switched on, and which can be searched in the dashboard. `npx wrangler tail` streams the logs to your terminal as requests arrive. Log an object, not a sentence, and each field can be searched for.\n\nNever log secrets, tokens or passwords. Logs are kept, and they’re read by more people than you’d think.',
            req: ['GET /teas'],
            code: `export default {
  async fetch(request) {
    const url = new URL(request.url);
    console.log({
      path: url.pathname,
      method: request.method,
    });
    return new Response("OK");
  },
};` },
          { t: 'type', q: 'Type the command that streams a live Worker’s logs to your terminal. It starts with npx wrangler.',
            answers: ['npx wrangler tail', 'wrangler tail'],
            why: 'It shows each request as it happens, with anything the Worker logged.' },
          { t: 'learn', h: 'The tools keep moving',
            md: 'Cloudflare changes quickly. On 8 December 2026 it released version 1.0 of a new command-line tool, `cf`, which it now recommends over Wrangler. `cf dev` and `cf deploy` do the jobs of `wrangler dev` and `wrangler deploy`, and `cf migrate` moves a Wrangler project across. Until a project is moved, Wrangler goes on working for it.\n\nThe ideas in this course don’t move: a Worker receives a request, bindings appear on `env`, and a configuration file declares them. When a command has changed, developers.cloudflare.com has the current one.\n\nThe free plan is enough to learn on: 100,000 requests a day, with a tight limit on the computing time each may use.' },
          { t: 'code', q: 'Serve the shop’s files from the R2 bucket bound as FILES. A GET to /files/ followed by a key answers with that object’s body, and a Content-Type header taken from the object. If there’s no such object, answer with the text No such file and status 404.',
            r2: C2_FILES, types: true,
            alt: { r2: { FILES: { 'menu.txt': { body: 'Chai £6', type: 'text/plain' }, 'logo.svg': { body: '<svg viewBox="0 0 4 4"><rect width="4" height="4"/></svg>', type: 'image/svg+xml' } } }, msg: 'That gives the right answer for the files shown, but not when the bucket holds different ones. Send the object’s own `body`.' },
            starter: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const key = url.pathname.slice(7);

  },
};`,
            reqs: ['GET /files/menu.txt', 'GET /files/logo.svg', 'GET /files/missing.png'],
            hint: '`const file = await env.FILES.get(key);`. If it’s `null`, return the 404. Otherwise `return new Response(file.body, { headers: { "Content-Type": file.httpMetadata.contentType } });`.',
            sol: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const key = url.pathname.slice(7);
    const file = await env.FILES.get(key);
    if (file === null) {
      return new Response("No such file",
        { status: 404 });
    }
    return new Response(file.body, {
      headers: {
        "Content-Type":
          file.httpMetadata.contentType,
      },
    });
  },
};` }
        ]
      },
      {
        id: 'c8l3', title: 'Build: a to-do API', blurb: 'Three stages: list and add, change and delete, lock it', build: true,
        steps: [
          { t: 'learn', h: 'Everything in one Worker',
            md: 'A database, the right status for every outcome, and a lock on the changes. This is the shape of most real APIs, whatever language they’re written in.\n\nThe table is called todos, and each row has an id, a title, and a done column that’s 0 or 1. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Finish two routes on /todos. A GET answers with every to-do, ordered by id, as JSON with the id, title and done of each. A POST reads a JSON body with a title, adds a row, and answers with the new row, as `{ id, title, done: 0 }`, and status 201. If the title is missing or empty, answer `{ error: "Title is needed" }` with status 400.',
            d1: { DB: C2_TODOS },
            starter: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/todos") {
      if (request.method === "POST") {

      }

    }
    return new Response("Not found", { status: 404 });
  },
};`,
            reqs: ['GET /todos', { method: 'POST', path: '/todos', body: { title: 'Order chai' } }, { method: 'POST', path: '/todos', body: {} }, { method: 'POST', path: '/todos', body: { title: '' } }, 'GET /todos'],
            hint: 'In the POST block: read the body, and return the 400 if `!data.title`. Then run `"INSERT INTO todos (title) VALUES (?)"` bound to the title, and answer with `{ id: out.meta.last_row_id, title: data.title, done: 0 }` and status 201. Below it, for the GET: `"SELECT id, title, done FROM todos ORDER BY id"` with `.all()`, and answer with `all.results`.',
            sol: C2_T1 },
          { t: 'code', carry: true, q: 'Stage 2. Add two routes for one to-do, at /todos/ followed by its id. A PATCH marks it as done, by setting done to 1, and answers `{ id, done: 1 }`, with the id as a number. A DELETE removes it, and answers with status 204 and no body. If no row has that id, both answer `{ error: "No such to-do" }` with status 404.',
            d1: { DB: C2_TODOS },
            starter: C2_T1 + `\n`,
            reqs: ['PATCH /todos/1', 'PATCH /todos/99', 'DELETE /todos/2', 'DELETE /todos/2', 'GET /todos'],
            hint: 'Above the final 404: `const parts = url.pathname.split("/");`. For /todos/7 that gives `["", "todos", "7"]`. So `if (parts[1] === "todos" && parts[2]) { const id = Number(parts[2]); … }`. Inside, one block for PATCH, which runs `"UPDATE todos SET done = 1 WHERE id = ?"`, and one for DELETE. Each checks `out.meta.changes === 0` for the 404.',
            sol: C2_T2 },
          { t: 'code', carry: true, q: 'Stage 3. Lock the changes. Every request that isn’t a GET must carry the header `Authorization: Bearer` followed by the secret API_TOKEN. If it doesn’t, answer `{ error: "Sign in first" }` with status 401, before anything else happens. GET requests stay open to everyone.',
            d1: { DB: C2_TODOS }, vars: { API_TOKEN: 'todo-5150' }, alt: { vars: { API_TOKEN: 'todo-0001' } },
            starter: C2_T2 + `\n`,
            reqs: ['GET /todos', { method: 'POST', path: '/todos', body: { title: 'Order chai' } }, { method: 'PATCH', path: '/todos/1', headers: { Authorization: 'Bearer guess' } }, 'DELETE /todos/1', { method: 'POST', path: '/todos', body: { title: 'Order chai' }, headers: { Authorization: 'Bearer todo-5150' } }, { method: 'PATCH', path: '/todos/1', headers: { Authorization: 'Bearer todo-5150' } }, 'GET /todos'],
            must: [[/env\.API_TOKEN/, 'Compare the header with the secret, `env.API_TOKEN`, so that the token never appears in the code.']],
            hint: 'Straight after the `url` line: `if (request.method !== "GET") { const auth = request.headers.get("Authorization"); if (auth !== "Bearer " + env.API_TOKEN) { return Response.json({ error: "Sign in first" }, { status: 401 }); } }`.',
            sol: C2_T3,
            why: 'That completes Level 2. Routes, a database, honest status codes and a lock: you’ve written the back end of an app. Paired with a page from the React or Next.js course, it’s a whole product, running in hundreds of cities.' }
        ]
      }
    ]
  }
);
