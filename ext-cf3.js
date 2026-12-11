/* Cloudflare, Level 3 (units 9 to 12): checking input, one shape for errors, rate limits, cache headers and ETags,
   cookies, sessions and signed links, middleware, and requests that are safe to send twice.
   The practice runtime gained crypto.randomUUID, crypto.subtle (SHA-256 and HMAC), TextEncoder, and a clock that the lesson controls, for this level. */
var C3_TEAS = "CREATE TABLE teas (id INTEGER PRIMARY KEY, name TEXT, price REAL); INSERT INTO teas (name, price) VALUES ('Green', 3), ('Mint', 4), ('Chai', 6);";
var C3_NOTES = "CREATE TABLE notes (id INTEGER PRIMARY KEY, owner TEXT, text TEXT); INSERT INTO notes (owner, text) VALUES ('asha', 'Order more chai'), ('ben', 'Fix the till');";
var C3_ORDERS = "CREATE TABLE orders (id INTEGER PRIMARY KEY, tea TEXT, qty INTEGER);";
var c3ip = function (line, ip) { return line + ' | CF-Connecting-IP: ' + ip; };
var C3_SIG = '9641ffb697fbf16b4cb1f3ff8712e3d61caa1bb80352345495902e8182d37417';      // HMAC-SHA256 of /files/report.pdf with the key tea-seal-4821
var C3_SIG_EXP = 'd9d783a9a8c8f754aa60f773854cf39e9b319e30a9343f9b577193eba5ca37f7';  // … of /files/report.pdf:1796631000
var C3_TOOLS = `const enc = new TextEncoder();
const fromHex = (hex) => new Uint8Array(
  (hex.match(/../g) || [])
    .map((h) => parseInt(h, 16)));
const keyFrom = (secret) =>
  crypto.subtle.importKey(
    "raw", enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false, ["sign", "verify"]);
`;
var C3_COOKIE = `const cookie = (request, name) => {
  const all =
    request.headers.get("Cookie") || "";
  for (const part of all.split("; ")) {
    const [k, v] = part.split("=");
    if (k === name) return v;
  }
  return null;
};
`;
/* The three stages of the first build: a read API with a cache header, then an ETag, then a rate limit. */
var C3_B1 = `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/teas") {
      return Response.json(
        { error: "Not found" },
        { status: 404 });
    }
    const { results } = await env.DB
      .prepare("SELECT name, price FROM teas")
      .all();
    return Response.json(results, {
      headers: {
        "Cache-Control": "public, max-age=60",
      },
    });
  },
};`;
var C3_B2 = `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/teas") {
      return Response.json(
        { error: "Not found" },
        { status: 404 });
    }
    const etag = '"teas-' +
      (await env.STORE.get("version")) + '"';
    const headers = {
      "Cache-Control": "public, max-age=60",
      ETag: etag,
    };
    if (request.headers
      .get("If-None-Match") === etag) {
      return new Response(null,
        { status: 304, headers });
    }
    const { results } = await env.DB
      .prepare("SELECT name, price FROM teas")
      .all();
    return Response.json(results, { headers });
  },
};`;
var C3_B3 = `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/teas") {
      return Response.json(
        { error: "Not found" },
        { status: 404 });
    }
    const key = "rate:" +
      request.headers.get("CF-Connecting-IP");
    const used =
      Number(await env.STORE.get(key) || 0);
    if (used >= 3) {
      return Response.json(
        { error: "Slow down" },
        { status: 429,
          headers: { "Retry-After": "60" } });
    }
    await env.STORE.put(key, String(used + 1),
      { expirationTtl: 60 });
    const etag = '"teas-' +
      (await env.STORE.get("version")) + '"';
    const headers = {
      "Cache-Control": "public, max-age=60",
      ETag: etag,
    };
    if (request.headers
      .get("If-None-Match") === etag) {
      return new Response(null,
        { status: 304, headers });
    }
    const { results } = await env.DB
      .prepare("SELECT name, price FROM teas")
      .all();
    return Response.json(results, { headers });
  },
};`;
/* The three stages of the last build: sign in, a private list, and one shape for every refusal. */
var C3_P0 = C3_COOKIE + `const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    return json({ error: "Not found" }, 404);
  },
};`;
var C3_P1 = C3_COOKIE + `const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/login" &&
      request.method === "POST") {
      const body = await request.json();
      if (body.password !== env.PASSWORD) {
        return json({ error: "Wrong password" }, 401);
      }
      const id = crypto.randomUUID();
      await env.SESSIONS.put(
        "session:" + id, body.user,
        { expirationTtl: 3600 });
      return json({ ok: true }, 200, {
        "Set-Cookie": "sid=" + id +
          "; HttpOnly; Secure; SameSite=Lax; Path=/",
      });
    }
    const sid = cookie(request, "sid");
    const user = sid &&
      await env.SESSIONS.get("session:" + sid);
    if (url.pathname === "/me") {
      if (!user) return json({ error: "Sign in" }, 401);
      return json({ user });
    }
    return json({ error: "Not found" }, 404);
  },
};`;
var C3_P2 = C3_P1.replace(`    return json({ error: "Not found" }, 404);
  },
};`, `    if (url.pathname === "/notes") {
      if (!user) return json({ error: "Sign in" }, 401);
      if (request.method === "POST") {
        const body = await request.json();
        if (typeof body.text !== "string" ||
          body.text.trim() === "" ||
          body.text.length > 200) {
          return json({ error: "Check the text" }, 422);
        }
        await env.DB.prepare(
          "INSERT INTO notes (owner, text) VALUES (?, ?)")
          .bind(user, body.text.trim()).run();
        return json({ ok: true }, 201);
      }
      const { results } = await env.DB.prepare(
        "SELECT text FROM notes WHERE owner = ?")
        .bind(user).all();
      return json(results);
    }
    return json({ error: "Not found" }, 404);
  },
};`);
var C3_P3 = C3_COOKIE + `const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers });

const handle = async (request, env) => {
  const url = new URL(request.url);
  if (url.pathname === "/login" &&
    request.method === "POST") {
    const body = await request.json();
    if (body.password !== env.PASSWORD) {
      return json({ error: "Wrong password" }, 401);
    }
    const id = crypto.randomUUID();
    await env.SESSIONS.put(
      "session:" + id, body.user,
      { expirationTtl: 3600 });
    return json({ ok: true }, 200, {
      "Set-Cookie": "sid=" + id +
        "; HttpOnly; Secure; SameSite=Lax; Path=/",
    });
  }
  const sid = cookie(request, "sid");
  const user = sid &&
    await env.SESSIONS.get("session:" + sid);
  if (url.pathname === "/me") {
    if (!user) return json({ error: "Sign in" }, 401);
    return json({ user });
  }
  if (url.pathname === "/notes") {
    if (!user) return json({ error: "Sign in" }, 401);
    if (request.method === "POST") {
      const body = await request.json();
      if (typeof body.text !== "string" ||
        body.text.trim() === "" ||
        body.text.length > 200) {
        return json({ error: "Check the text" }, 422);
      }
      await env.DB.prepare(
        "INSERT INTO notes (owner, text) VALUES (?, ?)")
        .bind(user, body.text.trim()).run();
      return json({ ok: true }, 201);
    }
    const { results } = await env.DB.prepare(
      "SELECT text FROM notes WHERE owner = ?")
      .bind(user).all();
    return json(results);
  }
  return json({ error: "Not found" }, 404);
};

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (e) {
      console.error(e.message);
      return json(
        { error: "Something went wrong" }, 500);
    }
  },
};`;
var C3_SID = 'ebb19873-d853-4ae8-8155-a11ccedba4bc';     // the first id the practice runtime hands out
COURSE_CF.units.push(
  /* ───────────────────────── Unit 9 ───────────────────────── */
  {
    id: 'c9', title: 'APIs that hold up',
    lessons: [
      {
        id: 'c9l1', title: 'Checking what comes in', blurb: 'Bad JSON, missing fields and the wrong kinds of value',
        steps: [
          { t: 'learn', h: 'Never trust the body',
            md: 'A Worker that takes data from the outside will be sent rubbish sooner or later: by a bug in somebody’s app, or by somebody poking at it. This one assumes that every body has a `name`.\n\nThe first request is fine. The second has no `name`, so `tea.name` is undefined, and the Worker falls over. A real caller would get an error page from Cloudflare, with nothing to say what they did wrong.',
            req: ['POST /teas {"name":" Mint "}', 'POST /teas {"title":"Mint"}'], oops: true,
            code: `export default {
  async fetch(request, env) {
    const tea = await request.json();
    return Response.json(
      { saved: tea.name.trim() },
      { status: 201 });
  },
};` },
          { t: 'learn', h: 'Broken JSON: 400',
            md: 'The first thing that can go wrong is the JSON itself. `request.json()` throws when the body isn’t valid JSON, so it goes inside `try`. The catch answers with status 400, which means “I couldn’t read what you sent”.',
            req: ['POST /teas {"name":"Mint"}', 'POST /teas name=Mint'],
            code: `export default {
  async fetch(request, env) {
    let tea;
    try {
      tea = await request.json();
    } catch (e) {
      return Response.json(
        { error: "Send JSON" },
        { status: 400 });
    }
    return Response.json(tea, { status: 201 });
  },
};` },
          { t: 'learn', h: 'Readable, and still wrong: 422',
            md: 'JSON that parses can still be the wrong shape. Check each field for its kind and its limits before using it. `typeof` gives the kind, and a length or a range gives the limits.\n\nThe status for “I read it, and it isn’t acceptable” is 422. Say which field is at fault: the person calling can’t see your code.',
            req: ['POST /teas {"name":"Mint","price":4}', 'POST /teas {"name":"","price":4}', 'POST /teas {"name":"Mint","price":"4"}'],
            code: `export default {
  async fetch(request, env) {
    const tea = await request.json();
    if (typeof tea.name !== "string" ||
      tea.name.trim() === "") {
      return Response.json(
        { error: "name is required" },
        { status: 422 });
    }
    if (typeof tea.price !== "number" ||
      tea.price <= 0) {
      return Response.json(
        { error: "price must be above 0" },
        { status: 422 });
    }
    return Response.json(tea, { status: 201 });
  },
};` },
          { t: 'choice', q: 'A caller sends `{"name": "Mint", "price": "four"}`. The JSON is valid, and the price isn’t a number. Which status fits best?',
            opts: ['422', '400', '404', '500'], a: 0,
            why: 'The body could be read, so it isn’t a 400. It’s the content that’s unacceptable, which is what 422 says. A 500 would blame the server for the caller’s mistake.' },
          { t: 'learn', h: 'Keep only what you asked for',
            md: 'Checking the fields you want isn’t enough if you then store the whole body. A caller can add fields of their own, such as `"free": true`, and they’d be saved along with the rest.\n\nBuild a new object from the fields you checked, and store that.',
            req: ['POST /teas {"name":" Mint ","price":4,"free":true}'],
            code: `export default {
  async fetch(request, env) {
    const data = await request.json();
    const tea = {
      name: String(data.name).trim(),
      price: Number(data.price),
    };
    return Response.json(tea, { status: 201 });
  },
};` },
          { t: 'choice', q: 'A caller sends `{"name": "Mint", "price": 4, "admin": true}` to an API that stores teas. What should be stored?',
            opts: ['The name and the price only', 'All three fields, as sent', 'Nothing: the request should crash', 'The admin field only'], a: 0,
            why: 'Store the fields the API defines, built into a fresh object. Anything else in the body is ignored, however it’s spelt.' },
          { t: 'blank', q: 'Turn away a price that isn’t a number', code: `if (typeof tea.price !== "___") {\n  return Response.json(\n    { error: "price must be a number" },\n    { status: 422 });\n}`, gaps: ['number'],
            opts: ['number', 'Number', 'int', 'price'],
            why: '`typeof` gives the kind as a word in small letters: `"number"`, `"string"`, `"boolean"`.' },
          { t: 'code', q: 'Make this Worker careful. If the body isn’t JSON, answer `{ error: "Send JSON" }` with 400. If name isn’t a piece of text with something in it, answer `{ error: "name is required" }` with 422. If price isn’t a number above 0, answer `{ error: "price must be above 0" }` with 422. Otherwise answer 201 with only the name, trimmed, and the price.',
            reqs: ['POST /teas {"name":" Mint ","price":4}', 'POST /teas {"price":4}', 'POST /teas {"name":"   ","price":4}', 'POST /teas {"name":"Mint","price":"4"}', 'POST /teas {"name":"Mint","price":0}', 'POST /teas {"name":"Chai","price":6,"free":true}', 'POST /teas name=Mint'],
            starter: `export default {
  async fetch(request, env) {
    const data = await request.json();
    return Response.json(data, { status: 201 });
  },
};`,
            nudge: 'Three guards before the last line, in order: a `try` round `request.json()`, a test on the name, and a test on the price. The last line then builds a new object from the two fields.',
            hint: 'Wrap the read in `try { data = await request.json(); } catch (e) { return Response.json({ error: "Send JSON" }, { status: 400 }); }`. Test `typeof data.name !== "string" || data.name.trim() === ""`, and then `typeof data.price !== "number" || data.price <= 0`. Finish with `Response.json({ name: data.name.trim(), price: data.price }, { status: 201 })`.',
            sol: `export default {
  async fetch(request, env) {
    let data;
    try {
      data = await request.json();
    } catch (e) {
      return Response.json(
        { error: "Send JSON" },
        { status: 400 });
    }
    if (typeof data.name !== "string" ||
      data.name.trim() === "") {
      return Response.json(
        { error: "name is required" },
        { status: 422 });
    }
    if (typeof data.price !== "number" ||
      data.price <= 0) {
      return Response.json(
        { error: "price must be above 0" },
        { status: 422 });
    }
    return Response.json(
      { name: data.name.trim(),
        price: data.price },
      { status: 201 });
  },
};` },
          { t: 'code', q: 'An order has a tea, which is text, and a qty, which must be a whole number from 1 to 20. Collect the names of the fields that are wrong in a list. If the list isn’t empty, answer `{ error: "Check the order", fields: [...] }` with 422. Otherwise answer 201 with the tea and the qty.',
            reqs: ['POST /orders {"tea":"Mint","qty":2}', 'POST /orders {"tea":"Mint","qty":2.5}', 'POST /orders {"tea":"","qty":50}', 'POST /orders {"qty":0}', 'POST /orders {"tea":"Chai","qty":20}', 'POST /orders {"tea":7,"qty":"3"}'],
            starter: `export default {
  async fetch(request, env) {
    const data = await request.json();
    const fields = [];

    return Response.json(
      { tea: data.tea, qty: data.qty },
      { status: 201 });
  },
};`,
            nudge: 'Two tests, and each one pushes a field’s name onto the list when it fails. `Number.isInteger` says whether a value is a whole number. After both, one `if` looks at the list’s length.',
            hint: '`if (typeof data.tea !== "string" || data.tea === "") fields.push("tea");` and `if (!Number.isInteger(data.qty) || data.qty < 1 || data.qty > 20) fields.push("qty");`. Then `if (fields.length > 0) return Response.json({ error: "Check the order", fields }, { status: 422 });`.',
            sol: `export default {
  async fetch(request, env) {
    const data = await request.json();
    const fields = [];
    if (typeof data.tea !== "string" ||
      data.tea === "") {
      fields.push("tea");
    }
    if (!Number.isInteger(data.qty) ||
      data.qty < 1 || data.qty > 20) {
      fields.push("qty");
    }
    if (fields.length > 0) {
      return Response.json(
        { error: "Check the order", fields },
        { status: 422 });
    }
    return Response.json(
      { tea: data.tea, qty: data.qty },
      { status: 201 });
  },
};` }
        ]
      },
      {
        id: 'c9l2', title: 'One shape for every error', blurb: 'A helper, the right status, and nothing leaked',
        steps: [
          { t: 'learn', h: 'A helper for saying no',
            md: 'An app that calls your API has to deal with its refusals. That’s far easier when every refusal looks the same: JSON, with one `error` field, and a status that says what kind of problem it was.\n\nA two-line helper makes that the easy path. Every refusal in the Worker goes through it.',
            req: ['GET /teas', 'GET /coffees'],
            code: `const fail = (status, message) =>
  Response.json({ error: message }, { status });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/teas") {
      return Response.json(["Green", "Mint"]);
    }
    return fail(404, "Not found");
  },
};` },
          { t: 'learn', h: '405, and the Allow header',
            md: 'A path that exists, asked for with a method it doesn’t take, is a different mistake from a path that doesn’t exist. Its status is 405, “method not allowed”, and the `Allow` header lists the methods that would work.',
            req: ['GET /teas', 'DELETE /teas', 'DELETE /coffees'],
            code: `const fail = (status, message, headers = {}) =>
  Response.json(
    { error: message }, { status, headers });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/teas") {
      return fail(404, "Not found");
    }
    if (request.method !== "GET") {
      return fail(405, "Method not allowed",
        { Allow: "GET" });
    }
    return Response.json(["Green", "Mint"]);
  },
};` },
          { t: 'choice', q: 'An API has a `/teas` path that only takes GET. Somebody sends `DELETE /teas`. Which status says what went wrong?',
            opts: ['405', '404', '400', '403'], a: 0,
            why: 'The path is there, so it isn’t a 404. The method is the problem, and 405 says so. A 403 would mean “you, in particular, may not”.' },
          { t: 'learn', h: 'When your own code breaks',
            md: 'Some failures are yours: a bug, or stored data that isn’t what you expected. Here the stored menu is damaged, and `JSON.parse` throws.\n\nA `try` round the whole handler catches anything that gets that far. The caller is told only that something went wrong, with status 500. The detail goes to the log with `console.error`, where you can read it and they can’t.',
            kv: { STORE: { menu: '["Green", "Mint"' } },
            req: ['GET /menu'],
            code: `const fail = (status, message) =>
  Response.json({ error: message }, { status });

export default {
  async fetch(request, env) {
    try {
      const text = await env.STORE.get("menu");
      return Response.json(JSON.parse(text));
    } catch (e) {
      console.error("menu failed:", e.message);
      return fail(500, "Something went wrong");
    }
  },
};` },
          { t: 'choice', q: 'Why does the caller get “Something went wrong”, and not the real error message?',
            opts: ['Error messages can give away how the system is built', 'Callers can’t read English', 'A 500 isn’t allowed to have a body', 'It makes the response faster'], a: 0,
            why: 'An error message can name tables, files, keys and services. That’s useful to you, and useful to anybody looking for a way in. Log the detail, and send the caller something bland.' },
          { t: 'learn', h: 'A number to quote',
            md: 'A bland message leaves the caller with nothing to report. Give each request an id: put it in a header on the way out, and in the log line. When somebody says “I got an error, id 4ae8”, you can find the line.\n\n`crypto.randomUUID()` makes an id that’s as good as unique.',
            req: ['GET /'],
            code: `export default {
  async fetch(request, env) {
    const id = crypto.randomUUID();
    console.log("request", id, request.method);
    return Response.json({ ok: true },
      { headers: { "X-Request-Id": id } });
  },
};` },
          { t: 'blank', q: 'Answer a method that this path doesn’t take', code: `return Response.json(\n  { error: "Method not allowed" },\n  { status: ___, headers: { Allow: "GET, POST" } });`, gaps: ['405'],
            opts: ['405', '404', '401', '500'],
            why: '405 means the path is right and the method is wrong. The `Allow` header says which methods would work.' },
          { t: 'code', q: 'This API refuses in plain text, with the wrong statuses. Give every refusal the same shape through `fail`. An unknown path answers `{ error: "Not found" }` with 404. A method other than GET on /teas answers `{ error: "Method not allowed" }` with 405 and the header `Allow: GET`.',
            reqs: ['GET /teas', 'POST /teas {"name":"Chai"}', 'GET /coffees', 'DELETE /coffees'],
            starter: `const fail = (status, message, headers = {}) =>
  Response.json(
    { error: message }, { status, headers });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/teas") {
      return new Response("no such page");
    }
    if (request.method !== "GET") {
      return new Response("can't do that",
        { status: 400 });
    }
    return Response.json(["Green", "Mint"]);
  },
};`,
            nudge: 'The two plain-text answers each become a call to `fail`: a status, a message, and for the second one a third part holding the header.',
            hint: '`return fail(404, "Not found");` and `return fail(405, "Method not allowed", { Allow: "GET" });`.',
            sol: `const fail = (status, message, headers = {}) =>
  Response.json(
    { error: message }, { status, headers });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/teas") {
      return fail(404, "Not found");
    }
    if (request.method !== "GET") {
      return fail(405, "Method not allowed",
        { Allow: "GET" });
    }
    return Response.json(["Green", "Mint"]);
  },
};` },
          { t: 'fix', q: 'The price list in KV is damaged for one tea, and this Worker falls over when it’s asked for. Catch whatever goes wrong: log the error’s message with `console.error`, and answer `{ error: "Something went wrong" }` with 500. Good requests must work as before.',
            kv: { STORE: { 'price:mint': '{"price": 4}', 'price:chai': '{"price": 6' } },
            reqs: ['GET /price/mint', 'GET /price/chai'],
            starter: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const tea = url.pathname.split("/")[2];
    const text =
      await env.STORE.get("price:" + tea);
    return Response.json(JSON.parse(text));
  },
};`,
            nudge: 'Put the body of `fetch` inside `try`. The `catch` logs, and then returns the bland answer with its status.',
            hint: 'Wrap the five lines in `try { … } catch (e) { console.error(e.message); return Response.json({ error: "Something went wrong" }, { status: 500 }); }`.',
            sol: `export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      const tea = url.pathname.split("/")[2];
      const text =
        await env.STORE.get("price:" + tea);
      return Response.json(JSON.parse(text));
    } catch (e) {
      console.error(e.message);
      return Response.json(
        { error: "Something went wrong" },
        { status: 500 });
    }
  },
};` }
        ]
      },
      {
        id: 'c9l3', title: 'Rate limits', blurb: 'Count the callers, and slow down the greedy ones',
        steps: [
          { t: 'learn', h: 'Counting in KV',
            md: 'An open API will meet a script that calls it a thousand times a minute. A rate limit counts each caller’s requests, and refuses once they pass a number.\n\nCloudflare puts the caller’s address in the `CF-Connecting-IP` header. The count lives in KV under that address, and `expirationTtl` makes it vanish after a minute. Here the same caller sends four requests, waits a minute, and tries again.',
            kv: { LIMITS: {} },
            req: [c3ip('GET /', '203.0.113.9'), c3ip('GET /', '203.0.113.9'), c3ip('GET /', '203.0.113.9'), c3ip('GET /', '203.0.113.9'), 'wait 60', c3ip('GET /', '203.0.113.9')],
            code: `export default {
  async fetch(request, env) {
    const ip =
      request.headers.get("CF-Connecting-IP");
    const key = "rate:" + ip;
    const used =
      Number(await env.LIMITS.get(key) || 0);
    if (used >= 3) {
      return new Response("Slow down",
        { status: 429 });
    }
    await env.LIMITS.put(key, String(used + 1),
      { expirationTtl: 60 });
    return new Response("Hello");
  },
};` },
          { t: 'learn', h: '429, and when to come back',
            md: 'The status for “too many requests” is 429. A polite refusal also says when it’s worth trying again, in a `Retry-After` header that counts seconds. Well-behaved programs read it, and wait.',
            kv: { LIMITS: { 'rate:203.0.113.9': '3' } },
            req: [c3ip('GET /', '203.0.113.9')],
            code: `export default {
  async fetch(request, env) {
    const key = "rate:" +
      request.headers.get("CF-Connecting-IP");
    const used =
      Number(await env.LIMITS.get(key) || 0);
    if (used >= 3) {
      return Response.json(
        { error: "Slow down" },
        { status: 429,
          headers: { "Retry-After": "60" } });
    }
    return new Response("Hello");
  },
};` },
          { t: 'choice', q: 'Which status tells a caller that they’ve sent too many requests?',
            opts: ['429', '403', '503', '400'], a: 0,
            why: '429 means “too many requests”. A 403 would say they aren’t allowed at all, and a 503 that the service itself is down.' },
          { t: 'learn', h: 'Whose count is it?',
            md: 'An address is the only handle on an anonymous caller, and it’s a rough one: a whole office can share one address. Where callers have an API key, count by the key. Each customer then gets their own allowance, wherever they call from.\n\nTwo keys call here, and each has its own count.',
            kv: { LIMITS: {} },
            req: ['GET / | X-Api-Key: key-asha', 'GET / | X-Api-Key: key-asha', 'GET / | X-Api-Key: key-asha', 'GET / | X-Api-Key: key-ben'],
            code: `export default {
  async fetch(request, env) {
    const who = request.headers.get("X-Api-Key");
    const key = "rate:" + who;
    const used =
      Number(await env.LIMITS.get(key) || 0);
    if (used >= 2) {
      return new Response("Slow down",
        { status: 429 });
    }
    await env.LIMITS.put(key, String(used + 1),
      { expirationTtl: 60 });
    return new Response("Hello, " + who);
  },
};` },
          { t: 'choice', q: 'Two requests from one caller arrive at the same instant, and both read a count of 2 before either writes 3. What does that mean for a KV rate limit?',
            opts: ['It can let a few extra requests through', 'It blocks the caller for ever', 'It makes the Worker crash', 'It loses the count for every caller'], a: 0,
            why: 'KV doesn’t promise that a write is seen at once everywhere, so a count kept in it is approximate. That’s fine for holding back abuse. For limits that must be exact, Cloudflare has Durable Objects, which Level 4 covers.' },
          { t: 'blank', q: 'Make a caller’s count disappear after a minute', code: `await env.LIMITS.put(key, String(used + 1),\n  { expirationTtl: ___ });`, gaps: ['60'],
            opts: ['60', '1', '"1m"', '0'],
            why: 'The time is in seconds, and KV won’t take less than 60.' },
          { t: 'code', q: 'Limit each caller to 3 requests a minute. Count by the `CF-Connecting-IP` header, under the key `rate:` followed by the address, in the KV namespace LIMITS. A caller over the limit gets `{ error: "Slow down" }`, status 429 and the header `Retry-After: 60`.',
            kv: { LIMITS: {} },
            reqs: [c3ip('GET /', '203.0.113.9'), c3ip('GET /', '203.0.113.9'), c3ip('GET /', '203.0.113.9'), c3ip('GET /', '203.0.113.9'), c3ip('GET /', '198.51.100.4'), 'wait 60', c3ip('GET /', '203.0.113.9')],
            starter: `export default {
  async fetch(request, env) {
    return Response.json({ tea: "Green" });
  },
};`,
            nudge: 'Before the answer: build the key, read the count as a number, refuse if it’s already 3, and otherwise save the count plus one with a life of 60 seconds.',
            hint: '`const key = "rate:" + request.headers.get("CF-Connecting-IP");`, then `const used = Number(await env.LIMITS.get(key) || 0);`. If `used >= 3`, return `Response.json({ error: "Slow down" }, { status: 429, headers: { "Retry-After": "60" } })`. Otherwise `await env.LIMITS.put(key, String(used + 1), { expirationTtl: 60 });`.',
            sol: `export default {
  async fetch(request, env) {
    const key = "rate:" +
      request.headers.get("CF-Connecting-IP");
    const used =
      Number(await env.LIMITS.get(key) || 0);
    if (used >= 3) {
      return Response.json(
        { error: "Slow down" },
        { status: 429,
          headers: { "Retry-After": "60" } });
    }
    await env.LIMITS.put(key, String(used + 1),
      { expirationTtl: 60 });
    return Response.json({ tea: "Green" });
  },
};` },
          { t: 'fix', q: 'This limit counts by address, and customers behind one office address are blocking each other. Count by the `X-Api-Key` header instead, under `rate:` and the key. A request with no key gets `{ error: "Send your API key" }` and 401, and isn’t counted. The limit stays at 2 a minute.',
            kv: { LIMITS: {} },
            reqs: [c3ip('GET / | X-Api-Key: key-asha', '203.0.113.9'), c3ip('GET / | X-Api-Key: key-ben', '203.0.113.9'), c3ip('GET / | X-Api-Key: key-asha', '203.0.113.9'), c3ip('GET / | X-Api-Key: key-asha', '203.0.113.9'), c3ip('GET /', '203.0.113.9'), c3ip('GET / | X-Api-Key: key-ben', '203.0.113.9')],
            starter: `export default {
  async fetch(request, env) {
    const who =
      request.headers.get("CF-Connecting-IP");
    const key = "rate:" + who;
    const used =
      Number(await env.LIMITS.get(key) || 0);
    if (used >= 2) {
      return Response.json(
        { error: "Slow down" },
        { status: 429 });
    }
    await env.LIMITS.put(key, String(used + 1),
      { expirationTtl: 60 });
    return Response.json({ ok: true });
  },
};`,
            nudge: 'Change which header `who` is read from. Straight after reading it, turn away a request that has none, before anything is counted.',
            hint: '`const who = request.headers.get("X-Api-Key");` and then `if (!who) return Response.json({ error: "Send your API key" }, { status: 401 });`.',
            sol: `export default {
  async fetch(request, env) {
    const who =
      request.headers.get("X-Api-Key");
    if (!who) {
      return Response.json(
        { error: "Send your API key" },
        { status: 401 });
    }
    const key = "rate:" + who;
    const used =
      Number(await env.LIMITS.get(key) || 0);
    if (used >= 2) {
      return Response.json(
        { error: "Slow down" },
        { status: 429 });
    }
    await env.LIMITS.put(key, String(used + 1),
      { expirationTtl: 60 });
    return Response.json({ ok: true });
  },
};` }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 10 ───────────────────────── */
  {
    id: 'c10', title: 'Faster answers',
    lessons: [
      {
        id: 'c10l1', title: 'Telling caches what to do', blurb: 'Cache-Control: who may keep a copy, and for how long',
        steps: [
          { t: 'learn', h: 'Who keeps a copy?',
            md: 'Between your Worker and a person’s screen sit caches: the browser’s own, and, once Workers Cache is switched on, Cloudflare’s at the edge, which Level 5 shows. A cache that holds a fresh copy answers without troubling your Worker at all.\n\nThe `Cache-Control` header is how you instruct them. `public` means any cache may keep the answer, and `max-age` says for how many seconds.',
            req: ['GET /menu'],
            code: `export default {
  async fetch(request, env) {
    return Response.json(
      ["Green", "Mint", "Chai"],
      { headers: {
        "Cache-Control": "public, max-age=300",
      } });
  },
};` },
          { t: 'learn', h: 'Answers meant for one person',
            md: 'A basket, an account page, anything behind a sign-in: these must never be handed to the next visitor from a shared cache.\n\n`private` says that only the person’s own browser may keep a copy. `no-store` goes further, and says that nobody keeps one. Use `no-store` for anything sensitive.',
            req: ['GET /basket | Authorization: Bearer asha-token'],
            code: `export default {
  async fetch(request, env) {
    return Response.json(
      { items: ["Chai"], total: 6 },
      { headers: {
        "Cache-Control": "private, no-store",
      } });
  },
};` },
          { t: 'choice', q: 'Which answer is safe to mark `public, max-age=600`?',
            opts: ['The shop’s menu', 'A signed-in person’s basket', 'A page showing somebody’s address', 'The answer to a sign-in request'], a: 0,
            why: 'The menu is the same for everybody, so any cache may hand it out. The other three are about one person, and a shared cache would show them to the next.' },
          { t: 'learn', h: 'Two clocks',
            md: '`max-age` is for every cache. `s-maxage` is for shared caches only, such as Cloudflare’s, and overrides `max-age` there.\n\nA common pairing: browsers keep the copy for a minute, so people see changes soon, and the edge keeps it for an hour, so your Worker is rarely asked.',
            req: ['GET /menu'],
            code: `export default {
  async fetch(request, env) {
    return Response.json(
      ["Green", "Mint", "Chai"],
      { headers: {
        "Cache-Control":
          "public, max-age=60, s-maxage=3600",
      } });
  },
};` },
          { t: 'learn', h: 'Don’t let a failure stick',
            md: 'A cached 404 or 500 goes on being served after the problem is fixed. Mark refusals and errors `no-store`, and only cache the answers you’d be happy to see repeated.',
            req: ['GET /menu', 'GET /nothing'],
            code: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/menu") {
      return Response.json(
        { error: "Not found" },
        { status: 404, headers: {
          "Cache-Control": "no-store" } });
    }
    return Response.json(["Green", "Mint"],
      { headers: {
        "Cache-Control": "public, max-age=300",
      } });
  },
};` },
          { t: 'choice', q: 'A response carries `Cache-Control: public, max-age=60, s-maxage=3600`. How long may Cloudflare’s edge cache keep it?',
            opts: ['An hour', 'A minute', 'For ever', 'Not at all'], a: 0,
            why: '`s-maxage` speaks to shared caches, and wins over `max-age` there: 3,600 seconds. A browser follows `max-age`, and keeps it for 60.' },
          { t: 'blank', q: 'Make sure nobody keeps a copy of this answer', code: `return Response.json(account,\n  { headers: { "Cache-Control": "___" } });`, gaps: ['no-store'],
            opts: ['no-store', 'public', 'max-age=0', 'cache'],
            why: '`no-store` tells every cache, the browser’s included, not to keep the response.' },
          { t: 'code', q: 'Give each route the right instructions. GET /menu may be kept by any cache for 300 seconds. GET /basket belongs to one person: `private, no-store`. Anything else is `{ error: "Not found" }` with 404, and must not be stored.',
            reqs: ['GET /menu', 'GET /basket', 'GET /offers'],
            starter: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/menu") {
      return Response.json(["Green", "Mint"]);
    }
    if (url.pathname === "/basket") {
      return Response.json({ items: ["Chai"] });
    }
    return Response.json(
      { error: "Not found" }, { status: 404 });
  },
};`,
            nudge: 'Each `Response.json` needs a `headers` object with a `Cache-Control` in it. The 404 has a second argument already, so the headers go in beside the status.',
            hint: 'The menu: `{ headers: { "Cache-Control": "public, max-age=300" } }`. The basket: `{ headers: { "Cache-Control": "private, no-store" } }`. The 404: `{ status: 404, headers: { "Cache-Control": "no-store" } }`.',
            sol: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/menu") {
      return Response.json(["Green", "Mint"],
        { headers: {
          "Cache-Control": "public, max-age=300",
        } });
    }
    if (url.pathname === "/basket") {
      return Response.json({ items: ["Chai"] },
        { headers: {
          "Cache-Control": "private, no-store",
        } });
    }
    return Response.json(
      { error: "Not found" },
      { status: 404, headers: {
        "Cache-Control": "no-store" } });
  },
};` },
          { t: 'fix', q: 'This Worker tells every cache to keep each person’s account page for an hour, so one customer could be shown another’s. Put that right. The prices at /prices are the same for everyone: let browsers keep them for 60 seconds, and shared caches for 3600.',
            reqs: ['GET /account | Authorization: Bearer asha-token', 'GET /prices'],
            starter: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/account") {
      return Response.json({ name: "Asha" },
        { headers: {
          "Cache-Control": "public, max-age=3600",
        } });
    }
    return Response.json({ Green: 3, Mint: 4 },
      { headers: {
        "Cache-Control": "no-store",
      } });
  },
};`,
            nudge: 'The two headers are the wrong way round, more or less. The account is one person’s and sensitive. The prices suit two clocks: one for browsers, and one for shared caches.',
            hint: 'The account: `"private, no-store"`. The prices: `"public, max-age=60, s-maxage=3600"`.',
            sol: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/account") {
      return Response.json({ name: "Asha" },
        { headers: {
          "Cache-Control": "private, no-store",
        } });
    }
    return Response.json({ Green: 3, Mint: 4 },
      { headers: {
        "Cache-Control":
          "public, max-age=60, s-maxage=3600",
      } });
  },
};` }
        ]
      },
      {
        id: 'c10l2', title: 'ETags', blurb: 'Send the answer again only when it has changed',
        steps: [
          { t: 'learn', h: 'A fingerprint for an answer',
            md: 'When a cached copy runs out of time, the browser asks again. Often nothing has changed, and sending the whole answer once more is wasted effort.\n\nAn `ETag` is a short label for one version of an answer, in double quotes. Here it’s built from a version number that’s stored beside the menu.',
            kv: { STORE: { menu: '["Green","Mint","Chai"]', version: '7' } },
            req: ['GET /menu'],
            code: `export default {
  async fetch(request, env) {
    const etag = '"menu-' +
      (await env.STORE.get("version")) + '"';
    const menu = await env.STORE.get("menu");
    return new Response(menu, {
      headers: {
        "Content-Type": "application/json",
        ETag: etag,
      },
    });
  },
};` },
          { t: 'learn', h: 'If-None-Match, and 304',
            md: 'Next time, the browser sends the label back in an `If-None-Match` header: “I have this version. Is it still good?”.\n\nIf the labels match, the Worker answers 304, “not modified”, with no body at all. The browser carries on with its copy. The second request here has the current label, and the third has an old one.',
            kv: { STORE: { menu: '["Green","Mint","Chai"]', version: '7' } },
            req: ['GET /menu', 'GET /menu | If-None-Match: "menu-7"', 'GET /menu | If-None-Match: "menu-6"'],
            code: `export default {
  async fetch(request, env) {
    const etag = '"menu-' +
      (await env.STORE.get("version")) + '"';
    if (request.headers
      .get("If-None-Match") === etag) {
      return new Response(null,
        { status: 304, headers: { ETag: etag } });
    }
    const menu = await env.STORE.get("menu");
    return new Response(menu, {
      headers: {
        "Content-Type": "application/json",
        ETag: etag,
      },
    });
  },
};` },
          { t: 'choice', q: 'What does a 304 response carry in its body?',
            opts: ['Nothing', 'The whole answer again', 'Only the parts that changed', 'An error message'], a: 0,
            why: '304 means “what you have is still right”. Sending no body is the whole saving.' },
          { t: 'learn', h: 'The label must change with the data',
            md: 'An ETag is a promise: same label, same content. So whatever changes the data must change the label too. Here a PUT saves the new menu and adds one to the version, and the next GET carries a new ETag.\n\nA hash of the content works as well as a version number. What matters is that the label can’t stay the same when the content doesn’t.',
            kv: { STORE: { menu: '["Green","Mint"]', version: '7' } },
            req: ['PUT /menu ["Green","Mint","Chai"]', 'GET /menu | If-None-Match: "menu-7"'],
            code: `export default {
  async fetch(request, env) {
    const old =
      Number(await env.STORE.get("version"));
    if (request.method === "PUT") {
      await env.STORE.put("menu",
        await request.text());
      await env.STORE.put("version",
        String(old + 1));
      return new Response("Saved");
    }
    const etag = '"menu-' + old + '"';
    if (request.headers
      .get("If-None-Match") === etag) {
      return new Response(null, { status: 304 });
    }
    return new Response(
      await env.STORE.get("menu"),
      { headers: { ETag: etag } });
  },
};` },
          { t: 'choice', q: 'The data behind an answer changes, and its ETag stays the same. What goes wrong?',
            opts: ['Browsers keep showing the old answer', 'Browsers download the answer twice', 'The Worker answers 500', 'Nothing: ETags are only labels'], a: 0,
            why: 'The browser asks “is this label still good?”, the Worker says yes with a 304, and the stale copy stays on screen. The label has to change whenever the content does.' },
          { t: 'blank', q: 'Tell the browser that its copy is still good', code: `if (request.headers.get("If-None-Match") === etag) {\n  return new Response(null, { status: ___ });\n}`, gaps: ['304'],
            opts: ['304', '204', '200', '412'],
            why: '304 is “not modified”. A 204 would also have no body, and would tell the browser that the answer is now empty.' },
          { t: 'code', q: 'Add an ETag to this price list. The label is `"prices-` and the number stored under `version`, with a closing double quote. Send it as the `ETag` header on every answer. When the request’s `If-None-Match` equals it, answer 304 with no body.',
            kv: { STORE: { prices: '{"Green":3,"Mint":4}', version: '12' } }, alt: { kv: { STORE: { prices: '{"Green":3,"Mint":5}', version: '13' } } },
            reqs: ['GET /prices', 'GET /prices | If-None-Match: "prices-12"', 'GET /prices | If-None-Match: "prices-13"', 'GET /prices | If-None-Match: "prices-1"'],
            starter: `export default {
  async fetch(request, env) {
    const prices = await env.STORE.get("prices");
    return new Response(prices, {
      headers: {
        "Content-Type": "application/json",
      },
    });
  },
};`,
            nudge: 'Build the label first, from the stored version. Compare it with the request’s header and answer early with a 304. Add the label to the headers of the full answer too.',
            hint: '`const etag = \'"prices-\' + (await env.STORE.get("version")) + \'"\';`. Then `if (request.headers.get("If-None-Match") === etag) return new Response(null, { status: 304, headers: { ETag: etag } });`, and `ETag: etag` in the last headers.',
            sol: `export default {
  async fetch(request, env) {
    const etag = '"prices-' +
      (await env.STORE.get("version")) + '"';
    if (request.headers
      .get("If-None-Match") === etag) {
      return new Response(null,
        { status: 304, headers: { ETag: etag } });
    }
    const prices = await env.STORE.get("prices");
    return new Response(prices, {
      headers: {
        "Content-Type": "application/json",
        ETag: etag,
      },
    });
  },
};` },
          { t: 'fix', q: 'A PUT to this Worker saves a new price list, and browsers go on showing the old one, because the ETag never changes. Make the PUT add one to the stored `version` as well.',
            kv: { STORE: { prices: '{"Green":3}', version: '4' } }, stored: true,
            reqs: ['GET /prices | If-None-Match: "prices-4"', 'PUT /prices {"Green":3,"Mint":4}', 'GET /prices | If-None-Match: "prices-4"', 'GET /prices | If-None-Match: "prices-5"'],
            starter: `export default {
  async fetch(request, env) {
    const version =
      Number(await env.STORE.get("version"));
    if (request.method === "PUT") {
      await env.STORE.put("prices",
        await request.text());
      return new Response("Saved");
    }
    const etag = '"prices-' + version + '"';
    if (request.headers
      .get("If-None-Match") === etag) {
      return new Response(null,
        { status: 304, headers: { ETag: etag } });
    }
    return new Response(
      await env.STORE.get("prices"),
      { headers: { ETag: etag } });
  },
};`,
            nudge: 'The PUT stores the prices and nothing else. It needs a second `put`, for the version, one higher than it was. KV holds text, so the number has to be turned into a string.',
            hint: 'After the first `put`, add `await env.STORE.put("version", String(version + 1));`.',
            sol: `export default {
  async fetch(request, env) {
    const version =
      Number(await env.STORE.get("version"));
    if (request.method === "PUT") {
      await env.STORE.put("prices",
        await request.text());
      await env.STORE.put("version",
        String(version + 1));
      return new Response("Saved");
    }
    const etag = '"prices-' + version + '"';
    if (request.headers
      .get("If-None-Match") === etag) {
      return new Response(null,
        { status: 304, headers: { ETag: etag } });
    }
    return new Response(
      await env.STORE.get("prices"),
      { headers: { ETag: etag } });
  },
};` }
        ]
      },
      {
        id: 'c10l3', title: 'Build: a quick and careful API', blurb: 'Three stages: a cache header, an ETag and a rate limit', build: true,
        steps: [
          { t: 'learn', h: 'Fast for the many, firm with the few',
            md: 'This build takes a plain read API and makes it fit for the public. Caches get permission to hold the answer. Browsers get a label, so that an unchanged answer isn’t sent twice. And a caller who hammers it is told to wait.\n\nIt’s built in three stages, and your code carries over from each stage to the next.',
            d1: { DB: C3_TEAS },
            req: ['GET /teas'],
            code: `export default {
  async fetch(request, env) {
    const { results } = await env.DB
      .prepare("SELECT name, price FROM teas")
      .all();
    return Response.json(results);
  },
};` },
          { t: 'code', q: 'Stage 1. Answer GET /teas with the name and price of every tea in the D1 database DB, and let any cache keep it for 60 seconds. Any other path gets `{ error: "Not found" }` and 404.',
            d1: { DB: C3_TEAS }, kv: { STORE: { version: '3' } },
            reqs: ['GET /teas', 'GET /coffees'],
            starter: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const { results } = await env.DB
      .prepare("SELECT name, price FROM teas")
      .all();
    return Response.json(results);
  },
};`,
            nudge: 'A guard on the path comes first, with the 404. The last line then needs a second argument, holding the `Cache-Control` header.',
            hint: '`if (url.pathname !== "/teas") return Response.json({ error: "Not found" }, { status: 404 });`. Then `return Response.json(results, { headers: { "Cache-Control": "public, max-age=60" } });`.',
            sol: C3_B1 },
          { t: 'code', carry: true, q: 'Stage 2. Add an ETag. The label is `"teas-` and the number under `version` in the KV namespace STORE, with a closing double quote. Send it on the answer, beside the cache header. When `If-None-Match` equals it, answer 304 with no body and the same two headers.',
            d1: { DB: C3_TEAS }, kv: { STORE: { version: '3' } }, alt: { kv: { STORE: { version: '8' } } },
            reqs: ['GET /teas', 'GET /teas | If-None-Match: "teas-3"', 'GET /teas | If-None-Match: "teas-8"', 'GET /coffees'],
            starter: C3_B1 + `\n`,
            nudge: 'Work the label out after the 404 guard. Put both headers in one object, so that the 304 and the full answer can share it.',
            hint: '`const etag = \'"teas-\' + (await env.STORE.get("version")) + \'"\';` and `const headers = { "Cache-Control": "public, max-age=60", ETag: etag };`. Then `if (request.headers.get("If-None-Match") === etag) return new Response(null, { status: 304, headers });`, and finish with `Response.json(results, { headers })`.',
            sol: C3_B2 },
          { t: 'code', carry: true, q: 'Stage 3. Add a rate limit of 3 requests a minute for each caller, counted in STORE under `rate:` and the `CF-Connecting-IP` header. A caller over the limit gets `{ error: "Slow down" }`, 429 and `Retry-After: 60`. Requests for unknown paths aren’t counted.',
            d1: { DB: C3_TEAS }, kv: { STORE: { version: '3' } },
            reqs: [c3ip('GET /teas', '203.0.113.9'), c3ip('GET /teas | If-None-Match: "teas-3"', '203.0.113.9'), c3ip('GET /coffees', '203.0.113.9'), c3ip('GET /teas', '203.0.113.9'), c3ip('GET /teas', '203.0.113.9'), c3ip('GET /teas', '198.51.100.4'), 'wait 60', c3ip('GET /teas', '203.0.113.9')],
            starter: C3_B2 + `\n`,
            nudge: 'The count goes after the 404 guard and before the ETag. Read it as a number, refuse at 3, and otherwise store one more with a life of 60 seconds.',
            hint: '`const key = "rate:" + request.headers.get("CF-Connecting-IP");` and `const used = Number(await env.STORE.get(key) || 0);`. If `used >= 3`, return `Response.json({ error: "Slow down" }, { status: 429, headers: { "Retry-After": "60" } })`. Otherwise `await env.STORE.put(key, String(used + 1), { expirationTtl: 60 });`.',
            sol: C3_B3,
            why: 'A cache header, a label and a counter: about twenty lines between a toy and an API that can face the public. Most visitors now never reach the database, and the few who would overwhelm it are told when to come back.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 11 ───────────────────────── */
  {
    id: 'c11', title: 'Who goes there?',
    lessons: [
      {
        id: 'c11l1', title: 'Cookies', blurb: 'A note that the browser hands back each time',
        steps: [
          { t: 'learn', h: 'A note the browser keeps',
            md: 'HTTP has no memory: each request arrives as if from a stranger. A cookie is how a site recognises a returning browser.\n\nThe Worker sends a `Set-Cookie` header with a name and a value. The browser stores it, and sends it back in a `Cookie` header with every later request to the same site. `Max-Age` says how many seconds to keep it, and `Path=/` says it’s for the whole site.',
            req: ['GET /theme/dark'],
            code: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const theme = url.pathname.split("/")[2];
    return new Response("Theme saved", {
      headers: {
        "Set-Cookie": "theme=" + theme +
          "; Path=/; Max-Age=31536000",
      },
    });
  },
};` },
          { t: 'learn', h: 'Reading it back',
            md: 'The `Cookie` header holds every cookie for the site in one line, as `name=value` pairs with a semicolon and a space between them. A small function splits the line up and finds the one you want.\n\nThe first request has two cookies, and the second has none.',
            req: ['GET / | Cookie: theme=dark; lang=en', 'GET /'],
            code: C3_COOKIE + `
export default {
  async fetch(request, env) {
    const theme =
      cookie(request, "theme") || "light";
    return Response.json({ theme });
  },
};` },
          { t: 'choice', q: 'A browser holds the cookies `theme=dark` and `lang=en` for a site. What does it send with its next request there?',
            opts: ['`Cookie: theme=dark; lang=en`', '`Set-Cookie: theme=dark`', 'Two `Cookie` headers, one for each', 'Nothing, until the site asks'], a: 0,
            why: 'The browser sends one `Cookie` header with every pair in it. `Set-Cookie` only ever travels the other way, from the server.' },
          { t: 'learn', h: 'Three words worth adding',
            md: 'A cookie that matters, such as one that proves who’s signed in, needs protecting.\n\n`HttpOnly` hides it from JavaScript on the page, so that a rogue script can’t steal it. `Secure` means it’s only sent over HTTPS. `SameSite=Lax` stops it being sent when another site makes a request to yours behind the person’s back.',
            req: ['POST /login'],
            code: `export default {
  async fetch(request, env) {
    return new Response("Signed in", {
      headers: {
        "Set-Cookie": "sid=abc123; HttpOnly;" +
          " Secure; SameSite=Lax; Path=/",
      },
    });
  },
};` },
          { t: 'choice', q: 'What does `HttpOnly` on a cookie prevent?',
            opts: ['JavaScript on the page from reading it', 'The cookie from being sent over HTTP', 'Other sites from setting it', 'The browser from storing it'], a: 0,
            why: '`HttpOnly` keeps the cookie out of reach of scripts. Keeping it off plain HTTP is the job of `Secure`.' },
          { t: 'learn', h: 'Taking one back',
            md: 'There’s no header that deletes one cookie. You set it again with nothing in it and a `Max-Age` of 0, and the browser throws it away at once.',
            req: ['POST /forget | Cookie: theme=dark'],
            code: `export default {
  async fetch(request, env) {
    return new Response("Forgotten", {
      headers: {
        "Set-Cookie": "theme=; Path=/; Max-Age=0",
      },
    });
  },
};` },
          { t: 'blank', q: 'Keep this cookie away from scripts on the page', code: `"Set-Cookie": "sid=" + id +\n  "; ___; Secure; SameSite=Lax; Path=/"`, gaps: ['HttpOnly'],
            opts: ['HttpOnly', 'NoScript', 'Hidden', 'Private'],
            why: '`HttpOnly` means the cookie is sent with requests and never shown to JavaScript.' },
          { t: 'code', q: 'Remember a visitor’s language. A request to /lang/ and a code, such as /lang/fr, answers `Saved` and sets the cookie `lang` to that code, with `Path=/` and `Max-Age=2592000`. Any other request answers with JSON holding the `lang` from the cookie, or `en` when there’s none.',
            reqs: ['GET /lang/fr', 'GET / | Cookie: lang=fr', 'GET /', 'GET /about | Cookie: theme=dark; lang=de'],
            starter: C3_COOKIE + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const parts = url.pathname.split("/");

    return Response.json({ lang: "en" });
  },
};`,
            nudge: 'Two cases. When the second piece of the path is `lang`, send a `Set-Cookie`. Otherwise read the cookie with the `cookie` function, with `en` to fall back on.',
            hint: '`if (parts[1] === "lang") return new Response("Saved", { headers: { "Set-Cookie": "lang=" + parts[2] + "; Path=/; Max-Age=2592000" } });`. Then `return Response.json({ lang: cookie(request, "lang") || "en" });`.',
            sol: C3_COOKIE + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const parts = url.pathname.split("/");
    if (parts[1] === "lang") {
      return new Response("Saved", {
        headers: {
          "Set-Cookie": "lang=" + parts[2] +
            "; Path=/; Max-Age=2592000",
        },
      });
    }
    return Response.json(
      { lang: cookie(request, "lang") || "en" });
  },
};` },
          { t: 'fix', q: 'This sign-in cookie can be read by any script on the page, and would travel over plain HTTP. Add the three protections: `HttpOnly`, `Secure` and `SameSite=Lax`, in that order, before the `Path`.',
            reqs: ['POST /login'],
            starter: `export default {
  async fetch(request, env) {
    return new Response("Signed in", {
      headers: {
        "Set-Cookie": "sid=abc123; Path=/",
      },
    });
  },
};`,
            nudge: 'Each protection is a word in the cookie’s text, with a semicolon and a space between one and the next.',
            hint: '`"Set-Cookie": "sid=abc123; HttpOnly; Secure; SameSite=Lax; Path=/"`.',
            sol: `export default {
  async fetch(request, env) {
    return new Response("Signed in", {
      headers: {
        "Set-Cookie": "sid=abc123; HttpOnly;" +
          " Secure; SameSite=Lax; Path=/",
      },
    });
  },
};` }
        ]
      },
      {
        id: 'c11l2', title: 'Sessions', blurb: 'The cookie holds a ticket, and the server holds the rest',
        steps: [
          { t: 'learn', h: 'A ticket, not a name',
            md: 'A cookie that said `user=asha` would be a gift: anybody can edit their own cookies, and become Asha.\n\nA session puts a long random id in the cookie, and keeps what it stands for on the server. Here the id comes from `crypto.randomUUID()`, and KV stores who it belongs to, for an hour. A guessed id matches nothing.',
            vars: { PASSWORD: 'kettle-42' }, kv: { SESSIONS: {} },
            req: ['POST /login {"user":"asha","password":"kettle-42"}'],
            code: `export default {
  async fetch(request, env) {
    const body = await request.json();
    if (body.password !== env.PASSWORD) {
      return new Response("No", { status: 401 });
    }
    const id = crypto.randomUUID();
    await env.SESSIONS.put(
      "session:" + id, body.user,
      { expirationTtl: 3600 });
    return new Response("Signed in", {
      headers: {
        "Set-Cookie": "sid=" + id + "; HttpOnly;" +
          " Secure; SameSite=Lax; Path=/",
      },
    });
  },
};` },
          { t: 'learn', h: 'Who is this?',
            md: 'On every later request, the Worker reads the id from the cookie and looks it up. A hit says who’s calling. No cookie, or an id that KV doesn’t know, means nobody is signed in, and the answer is 401.\n\nThe second request here has an id that somebody made up.',
            kv: { SESSIONS: { 'session:7f3a9c': 'asha' } },
            req: ['GET /me | Cookie: sid=7f3a9c', 'GET /me | Cookie: sid=guess', 'GET /me'],
            code: C3_COOKIE + `
export default {
  async fetch(request, env) {
    const sid = cookie(request, "sid");
    const user = sid &&
      await env.SESSIONS.get("session:" + sid);
    if (!user) {
      return Response.json(
        { error: "Sign in" }, { status: 401 });
    }
    return Response.json({ user });
  },
};` },
          { t: 'choice', q: 'Why does the cookie hold a random id, and not the person’s username?',
            opts: ['A username can be typed in by anybody, and an id can’t be guessed', 'Usernames are too long to fit in a cookie', 'Cookies can only hold numbers, not names', 'It makes looking up the session faster'], a: 0,
            why: 'People control their own cookies. A value that means something can be forged. A long random id means nothing by itself, and only the server knows whose it is.' },
          { t: 'learn', h: 'Signing out',
            md: 'Signing out has two halves. Delete the session from KV, so that the id stops working even for somebody who copied it. And clear the cookie in the browser.\n\nThe second request uses the old id again, and is turned away.',
            kv: { SESSIONS: { 'session:7f3a9c': 'asha' } },
            req: ['POST /logout | Cookie: sid=7f3a9c', 'GET /me | Cookie: sid=7f3a9c'],
            code: C3_COOKIE + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const sid = cookie(request, "sid");
    if (url.pathname === "/logout") {
      await env.SESSIONS.delete("session:" + sid);
      return new Response("Signed out", {
        headers: {
          "Set-Cookie": "sid=; Path=/; Max-Age=0",
        },
      });
    }
    const user = sid &&
      await env.SESSIONS.get("session:" + sid);
    return new Response(user || "Nobody",
      { status: user ? 200 : 401 });
  },
};` },
          { t: 'choice', q: 'A sign-out only clears the cookie in the browser, and leaves the session in KV. What’s the risk?',
            opts: ['A copy of the id would still work', 'The person can’t sign in again', 'KV fills up at once', 'Other people are signed out too'], a: 0,
            why: 'If the id was copied before the sign-out, from a shared computer say, it’s still a valid ticket. Deleting it on the server is what really ends the session.' },
          { t: 'blank', q: 'Make an id for a new session that can’t be guessed', code: `const id = crypto.___();\nawait env.SESSIONS.put("session:" + id, user,\n  { expirationTtl: 3600 });`, gaps: ['randomUUID'],
            opts: ['randomUUID', 'random', 'newId', 'uuid'],
            why: '`crypto.randomUUID()` gives a long random id. `Math.random()` is no good for this: its numbers can be predicted.' },
          { t: 'code', q: 'Write the sign-in. A POST to /login has JSON with a user and a password. If the password isn’t `env.PASSWORD`, answer `{ error: "Wrong password" }` with 401. Otherwise make an id with `crypto.randomUUID()`, store the user under `session:` and the id in SESSIONS for 3600 seconds, and answer `{ ok: true }` with the cookie `sid` set to the id, followed by `; HttpOnly; Secure; SameSite=Lax; Path=/`.',
            vars: { PASSWORD: 'kettle-42' }, kv: { SESSIONS: {} }, stored: true,
            reqs: ['POST /login {"user":"asha","password":"kettle-42"}', 'POST /login {"user":"ben","password":"guess"}'],
            starter: `export default {
  async fetch(request, env) {
    const body = await request.json();

    return Response.json({ ok: true });
  },
};`,
            nudge: 'Check the password first. Then three things in a row: make the id, put the user in KV with a life of an hour, and send the id in a `Set-Cookie` header on the answer.',
            hint: 'After the password check: `const id = crypto.randomUUID();`, then `await env.SESSIONS.put("session:" + id, body.user, { expirationTtl: 3600 });`, and return `Response.json({ ok: true }, { headers: { "Set-Cookie": "sid=" + id + "; HttpOnly; Secure; SameSite=Lax; Path=/" } })`.',
            sol: `export default {
  async fetch(request, env) {
    const body = await request.json();
    if (body.password !== env.PASSWORD) {
      return Response.json(
        { error: "Wrong password" },
        { status: 401 });
    }
    const id = crypto.randomUUID();
    await env.SESSIONS.put(
      "session:" + id, body.user,
      { expirationTtl: 3600 });
    return Response.json({ ok: true }, {
      headers: {
        "Set-Cookie": "sid=" + id + "; HttpOnly;" +
          " Secure; SameSite=Lax; Path=/",
      },
    });
  },
};` },
          { t: 'code', q: 'Finish the other two routes. GET /me answers `{ user }` for a valid session, and `{ error: "Sign in" }` with 401 otherwise. POST /logout deletes the session from SESSIONS, and answers `{ ok: true }` with the cookie cleared: `sid=; Path=/; Max-Age=0`.',
            kv: { SESSIONS: { 'session:7f3a9c': 'asha', 'session:22bd01': 'ben' } }, stored: true,
            reqs: ['GET /me | Cookie: sid=7f3a9c', 'GET /me | Cookie: sid=nonsense', 'GET /me', 'POST /logout | Cookie: sid=7f3a9c', 'GET /me | Cookie: sid=7f3a9c', 'GET /me | Cookie: sid=22bd01'],
            starter: C3_COOKIE + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const sid = cookie(request, "sid");

    return Response.json(
      { error: "Not found" }, { status: 404 });
  },
};`,
            nudge: 'For /logout: delete the key, and answer with a `Set-Cookie` that empties the cookie. For /me: look the id up, and answer by whether anything came back. An id of `null` shouldn’t be looked up at all.',
            hint: 'Logout: `await env.SESSIONS.delete("session:" + sid);` and `Response.json({ ok: true }, { headers: { "Set-Cookie": "sid=; Path=/; Max-Age=0" } })`. Me: `const user = sid && await env.SESSIONS.get("session:" + sid);`, then 401 with `{ error: "Sign in" }` if there’s no user, and `Response.json({ user })` if there is.',
            sol: C3_COOKIE + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const sid = cookie(request, "sid");
    if (url.pathname === "/logout") {
      await env.SESSIONS.delete("session:" + sid);
      return Response.json({ ok: true }, {
        headers: {
          "Set-Cookie": "sid=; Path=/; Max-Age=0",
        },
      });
    }
    if (url.pathname === "/me") {
      const user = sid &&
        await env.SESSIONS.get("session:" + sid);
      if (!user) {
        return Response.json(
          { error: "Sign in" }, { status: 401 });
      }
      return Response.json({ user });
    }
    return Response.json(
      { error: "Not found" }, { status: 404 });
  },
};` }
        ]
      },
      {
        id: 'c11l3', title: 'Signed links', blurb: 'A seal that only your Worker can make',
        steps: [
          { t: 'learn', h: 'A seal on a message',
            md: 'Sometimes you hand a link to somebody who isn’t signed in: a download, or a link to confirm an email address. How does the Worker know later that it made the link, and that nobody has altered it?\n\nIt signs it. An HMAC mixes the text with a secret key and gives a fingerprint, the signature. Without the key, nobody can work out the signature for a different text.\n\n`crypto.subtle` is the Web Crypto API, which Workers share with browsers. This Worker signs a path, and shows the signature as hex.',
            vars: { SIGNING_KEY: 'tea-seal-4821' },
            req: ['GET /files/report.pdf', 'GET /files/menu.pdf'],
            code: `const enc = new TextEncoder();
const toHex = (buf) =>
  [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const key = await crypto.subtle.importKey(
      "raw", enc.encode(env.SIGNING_KEY),
      { name: "HMAC", hash: "SHA-256" },
      false, ["sign", "verify"]);
    const sig = await crypto.subtle.sign(
      "HMAC", key, enc.encode(url.pathname));
    return new Response(toHex(sig));
  },
};` },
          { t: 'choice', q: 'Somebody has a signed link to /files/report.pdf, and changes the path to /files/salaries.pdf. Why does the link stop working?',
            opts: ['The signature was made from the old path, and a new one needs the key', 'The Worker keeps a list of every link it has made', 'Paths can’t be edited in a browser’s address bar', 'The file has been moved somewhere else'], a: 0,
            why: 'The signature fits one exact text. Change a letter, and it no longer matches. Making a matching one needs the secret, which never leaves the Worker.' },
          { t: 'learn', h: 'Checking the seal',
            md: '`crypto.subtle.verify` does the checking. It takes the key, the signature that arrived and the text, and says true or false. It also compares in a way that gives nothing away through timing, which a plain `===` on two strings doesn’t.\n\nThe signature travels as hex in the link, so `fromHex` turns it back into bytes. The second request has a path that the signature wasn’t made for.',
            vars: { SIGNING_KEY: 'tea-seal-4821' },
            req: ['GET /files/report.pdf?sig=' + C3_SIG, 'GET /files/salaries.pdf?sig=' + C3_SIG],
            code: C3_TOOLS + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const sig = url.searchParams.get("sig") || "";
    const ok = await crypto.subtle.verify(
      "HMAC", await keyFrom(env.SIGNING_KEY),
      fromHex(sig), enc.encode(url.pathname));
    if (!ok) {
      return new Response("Bad signature",
        { status: 403 });
    }
    return new Response("Here is your file");
  },
};` },
          { t: 'learn', h: 'Links that run out',
            md: 'A signed link works for ever, unless the signed text includes a time. Put an expiry in the link, as seconds since 1970, and sign the path and the expiry together. Nobody can push the date back without breaking the seal.\n\nThe Worker checks the seal first, and then the clock. The same link is tried twice here, an hour apart.',
            vars: { SIGNING_KEY: 'tea-seal-4821' },
            req: ['GET /files/report.pdf?expires=1796631000&sig=' + C3_SIG_EXP, 'wait 3600', 'GET /files/report.pdf?expires=1796631000&sig=' + C3_SIG_EXP],
            code: C3_TOOLS + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const expires =
      url.searchParams.get("expires") || "";
    const sig = url.searchParams.get("sig") || "";
    const ok = await crypto.subtle.verify(
      "HMAC", await keyFrom(env.SIGNING_KEY),
      fromHex(sig),
      enc.encode(url.pathname + ":" + expires));
    if (!ok) {
      return new Response("Bad signature",
        { status: 403 });
    }
    if (Date.now() / 1000 > Number(expires)) {
      return new Response("Link expired",
        { status: 403 });
    }
    return new Response("Here is your file");
  },
};` },
          { t: 'choice', q: 'Why is the expiry part of the text that gets signed?',
            opts: ['So that nobody can change the date without breaking the signature', 'So that the link is shorter', 'Because dates can’t go in a URL otherwise', 'So that the Worker needn’t check the clock'], a: 0,
            why: 'Anything in the link that isn’t signed can be edited freely. An expiry outside the signature could be set to next year by whoever holds the link.' },
          { t: 'choice', q: 'Where should the signing key live?',
            opts: ['In a secret, read from `env`', 'In the Worker’s code', 'In the link, beside the signature', 'In a cookie'], a: 0,
            why: 'Whoever has the key can sign anything. It belongs in a secret, set with Wrangler, and never in code that gets shared or in anything sent to a browser.' },
          { t: 'blank', q: 'Check a signature against the text it should belong to', code: `const ok = await crypto.subtle.___(\n  "HMAC", key, fromHex(sig), enc.encode(text));`, gaps: ['verify'],
            opts: ['verify', 'sign', 'check', 'digest'],
            why: '`verify` takes the signature and the text, and answers true or false. `sign` makes a signature.' },
          { t: 'code', q: 'Guard these downloads. The link carries a `sig` in its query string, made from the path with the key in `env.SIGNING_KEY`. Check it with `crypto.subtle.verify`. If it doesn’t match, answer `Bad signature` with 403. If it does, answer `File: ` and the path.',
            vars: { SIGNING_KEY: 'tea-seal-4821' }, alt: { vars: { SIGNING_KEY: 'other-key-77' }, msg: 'That works for one key only. Read the key from `env.SIGNING_KEY`, and check the signature with `crypto.subtle.verify`.' },
            reqs: ['GET /files/report.pdf?sig=' + C3_SIG, 'GET /files/salaries.pdf?sig=' + C3_SIG, 'GET /files/report.pdf', 'GET /files/report.pdf?sig=abc123'],
            starter: C3_TOOLS + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const sig = url.searchParams.get("sig") || "";

    return new Response("File: " + url.pathname);
  },
};`,
            nudge: 'The helpers at the top do the fiddly parts. `keyFrom` makes the key, `fromHex` turns the signature into bytes, and `enc.encode` does the same for the path. Hand all three to `verify`, and refuse when it says false.',
            hint: '`const ok = await crypto.subtle.verify("HMAC", await keyFrom(env.SIGNING_KEY), fromHex(sig), enc.encode(url.pathname));` and then `if (!ok) return new Response("Bad signature", { status: 403 });`.',
            sol: C3_TOOLS + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const sig = url.searchParams.get("sig") || "";
    const ok = await crypto.subtle.verify(
      "HMAC", await keyFrom(env.SIGNING_KEY),
      fromHex(sig), enc.encode(url.pathname));
    if (!ok) {
      return new Response("Bad signature",
        { status: 403 });
    }
    return new Response("File: " + url.pathname);
  },
};` },
          { t: 'fix', q: 'These links carry an `expires` time, in seconds, and the Worker ignores it. The signature is made from the path, a colon and the expiry, so check it over that text. Then turn away a link whose time has passed, with `Link expired` and 403.',
            vars: { SIGNING_KEY: 'tea-seal-4821' },
            reqs: ['GET /files/report.pdf?expires=1796631000&sig=' + C3_SIG_EXP, 'GET /files/report.pdf?expires=1899999999&sig=' + C3_SIG_EXP, 'GET /files/report.pdf?sig=' + C3_SIG, 'wait 3600', 'GET /files/report.pdf?expires=1796631000&sig=' + C3_SIG_EXP],
            starter: C3_TOOLS + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const expires =
      url.searchParams.get("expires") || "";
    const sig = url.searchParams.get("sig") || "";
    const ok = await crypto.subtle.verify(
      "HMAC", await keyFrom(env.SIGNING_KEY),
      fromHex(sig), enc.encode(url.pathname));
    if (!ok) {
      return new Response("Bad signature",
        { status: 403 });
    }
    return new Response("File: " + url.pathname);
  },
};`,
            nudge: 'Two changes. The text handed to `verify` gains a colon and the expiry. And after the seal is checked, compare the clock, in seconds, with the expiry as a number.',
            hint: 'Verify over `enc.encode(url.pathname + ":" + expires)`. Then add `if (Date.now() / 1000 > Number(expires)) return new Response("Link expired", { status: 403 });`.',
            sol: C3_TOOLS + `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const expires =
      url.searchParams.get("expires") || "";
    const sig = url.searchParams.get("sig") || "";
    const ok = await crypto.subtle.verify(
      "HMAC", await keyFrom(env.SIGNING_KEY),
      fromHex(sig),
      enc.encode(url.pathname + ":" + expires));
    if (!ok) {
      return new Response("Bad signature",
        { status: 403 });
    }
    if (Date.now() / 1000 > Number(expires)) {
      return new Response("Link expired",
        { status: 403 });
    }
    return new Response("File: " + url.pathname);
  },
};` }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 12 ───────────────────────── */
  {
    id: 'c12', title: 'Built to last',
    lessons: [
      {
        id: 'c12l1', title: 'Middleware', blurb: 'Write a check once, and wrap it round every route',
        steps: [
          { t: 'learn', h: 'The same lines, again and again',
            md: 'Two routes here need a token, and each begins with the same four lines. A third route will need them too. Copies drift: one day somebody fixes the check in one place and forgets the other.',
            vars: { TOKEN: 'tea-4821' },
            req: ['GET /orders | Authorization: Bearer tea-4821', 'GET /stock'],
            code: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const auth =
      request.headers.get("Authorization");
    if (url.pathname === "/orders") {
      if (auth !== "Bearer " + env.TOKEN) {
        return new Response("Sign in",
          { status: 401 });
      }
      return Response.json(["Chai x2"]);
    }
    if (url.pathname === "/stock") {
      if (auth !== "Bearer " + env.TOKEN) {
        return new Response("Sign in",
          { status: 401 });
      }
      return Response.json({ Chai: 14 });
    }
    return new Response("Hello");
  },
};` },
          { t: 'learn', h: 'A function that wraps a function',
            md: 'A handler is a function that takes a request and gives back a response. `withAuth` takes a handler and returns a new one: the same, with the check in front. This kind of wrapper is called middleware.\n\nThe check is now written once. Each route says, in one word, whether it’s guarded.',
            vars: { TOKEN: 'tea-4821' },
            req: ['GET /orders | Authorization: Bearer tea-4821', 'GET /stock', 'GET /'],
            code: `const withAuth = (handler) =>
  async (request, env) => {
    const auth =
      request.headers.get("Authorization");
    if (auth !== "Bearer " + env.TOKEN) {
      return new Response("Sign in",
        { status: 401 });
    }
    return handler(request, env);
  };

const orders = withAuth(
  async () => Response.json(["Chai x2"]));
const stock = withAuth(
  async () => Response.json({ Chai: 14 }));

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/orders") {
      return orders(request, env);
    }
    if (url.pathname === "/stock") {
      return stock(request, env);
    }
    return new Response("Hello");
  },
};` },
          { t: 'choice', q: 'What does `withAuth(handler)` give back?',
            opts: ['A new handler, which checks the token and then calls the old one', 'A response, from the old handler', 'True or false, for whether the token is good', 'The token, read from the request'], a: 0,
            why: 'It’s a function that makes a function. Nothing is checked when `withAuth` is called. The check runs later, each time the new handler gets a request.' },
          { t: 'learn', h: 'Work after the answer, too',
            md: 'A wrapper can also act on the way out. This one lets the handler run, and then adds a header to whatever came back. Every route wrapped in it gets the header, with nothing added to the routes themselves.',
            req: ['GET /'],
            code: `const withRequestId = (handler) =>
  async (request, env) => {
    const response = await handler(request, env);
    response.headers.set(
      "X-Request-Id", crypto.randomUUID());
    return response;
  };

const hello = withRequestId(
  async () => new Response("Hello"));

export default {
  async fetch(request, env) {
    return hello(request, env);
  },
};` },
          { t: 'learn', h: 'Wrappers inside wrappers',
            md: 'Wrappers stack. The outermost one sees the request first and the response last. Here `withErrors` is on the outside, so it catches whatever goes wrong in the token check and in the handler alike.\n\nThe handler below has a bug, and the caller still gets a tidy answer.',
            vars: { TOKEN: 'tea-4821' },
            req: ['GET / | Authorization: Bearer tea-4821', 'GET /'],
            code: `const withErrors = (handler) =>
  async (request, env) => {
    try {
      return await handler(request, env);
    } catch (e) {
      console.error(e.message);
      return Response.json(
        { error: "Something went wrong" },
        { status: 500 });
    }
  };
const withAuth = (handler) =>
  async (request, env) => {
    if (request.headers.get("Authorization")
      !== "Bearer " + env.TOKEN) {
      return Response.json(
        { error: "Sign in" }, { status: 401 });
    }
    return handler(request, env);
  };

const report = withErrors(withAuth(
  async () => Response.json(missing.total)));

export default {
  async fetch(request, env) {
    return report(request, env);
  },
};` },
          { t: 'choice', q: 'A route is built as `withErrors(withAuth(handler))`. A request arrives with no token. Which code runs?',
            opts: ['`withErrors`, then `withAuth`, which refuses: the handler never runs', 'The handler, then `withAuth`, then `withErrors`', 'Only the handler', 'Only `withErrors`'], a: 0,
            why: 'The request goes in from the outside. `withErrors` starts its `try` and calls `withAuth`, which answers 401 without calling the handler.' },
          { t: 'blank', q: 'Pass the request on to the handler that was wrapped', code: `const withAuth = (handler) =>\n  async (request, env) => {\n    if (!allowed(request, env)) {\n      return new Response("Sign in", { status: 401 });\n    }\n    return ___(request, env);\n  };`, gaps: ['handler'],
            opts: ['handler', 'withAuth', 'fetch', 'next'],
            why: 'The wrapper was given `handler`, and calls it once the check has passed. Calling `withAuth` again would only make another wrapper.' },
          { t: 'code', q: 'Write `withAuth`. It takes a handler and returns a new one. The new one answers `{ error: "Sign in" }` with 401 unless the `Authorization` header is `Bearer ` and `env.TOKEN`, and otherwise calls the handler it was given. The routes below already use it.',
            vars: { TOKEN: 'tea-4821' }, alt: { vars: { TOKEN: 'mug-9002' }, msg: 'That works for one token only. Compare the header with `"Bearer " + env.TOKEN`.' },
            reqs: ['GET /orders | Authorization: Bearer tea-4821', 'GET /orders', 'GET /stock | Authorization: Bearer wrong', 'GET /stock | Authorization: Bearer mug-9002', 'GET /'],
            starter: `const withAuth = (handler) =>
  async (request, env) => {

    return handler(request, env);
  };

const orders = withAuth(
  async () => Response.json(["Chai x2"]));
const stock = withAuth(
  async () => Response.json({ Chai: 14 }));

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/orders") {
      return orders(request, env);
    }
    if (url.pathname === "/stock") {
      return stock(request, env);
    }
    return new Response("Hello");
  },
};`,
            nudge: 'One `if` goes in the gap. It compares the header with the word Bearer, a space and the token, and returns the 401 when they differ.',
            hint: '`if (request.headers.get("Authorization") !== "Bearer " + env.TOKEN) return Response.json({ error: "Sign in" }, { status: 401 });`.',
            sol: `const withAuth = (handler) =>
  async (request, env) => {
    if (request.headers.get("Authorization")
      !== "Bearer " + env.TOKEN) {
      return Response.json(
        { error: "Sign in" }, { status: 401 });
    }
    return handler(request, env);
  };

const orders = withAuth(
  async () => Response.json(["Chai x2"]));
const stock = withAuth(
  async () => Response.json({ Chai: 14 }));

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/orders") {
      return orders(request, env);
    }
    if (url.pathname === "/stock") {
      return stock(request, env);
    }
    return new Response("Hello");
  },
};` },
          { t: 'code', q: 'Write `withErrors`, and wrap the `prices` handler in it. It calls the handler inside a `try`. If anything is thrown, it logs the error’s message with `console.error`, and answers `{ error: "Something went wrong" }` with 500. One of the stored prices is damaged.',
            kv: { STORE: { 'price:mint': '{"price": 4}', 'price:chai': '{"price": 6' } },
            reqs: ['GET /mint', 'GET /chai'],
            starter: `const withErrors = (handler) =>
  async (request, env) => {
    return handler(request, env);
  };

const prices = async (request, env) => {
  const tea = new URL(request.url).pathname.slice(1);
  const text = await env.STORE.get("price:" + tea);
  return Response.json(JSON.parse(text));
};

export default {
  async fetch(request, env) {
    return prices(request, env);
  },
};`,
            nudge: 'Inside the wrapper, the call to the handler goes in a `try`, with `await`, so that a failure is caught here. Then wrap `prices` where it’s defined, or where it’s called.',
            hint: 'The wrapper’s body: `try { return await handler(request, env); } catch (e) { console.error(e.message); return Response.json({ error: "Something went wrong" }, { status: 500 }); }`. And call `withErrors(prices)(request, env)` in `fetch`.',
            sol: `const withErrors = (handler) =>
  async (request, env) => {
    try {
      return await handler(request, env);
    } catch (e) {
      console.error(e.message);
      return Response.json(
        { error: "Something went wrong" },
        { status: 500 });
    }
  };

const prices = async (request, env) => {
  const tea = new URL(request.url).pathname.slice(1);
  const text = await env.STORE.get("price:" + tea);
  return Response.json(JSON.parse(text));
};

export default {
  async fetch(request, env) {
    return withErrors(prices)(request, env);
  },
};` }
        ]
      },
      {
        id: 'c12l2', title: 'Safe to send twice', blurb: 'Idempotency keys, for requests that might be repeated',
        steps: [
          { t: 'learn', h: 'The order that arrived twice',
            md: 'A phone sends an order, the signal drops, and no answer comes back. Did it arrive? The app can’t tell, so it sends the order again. If the first one did arrive, the customer now has two orders.\n\nThis Worker has no defence. The same request, sent twice, makes two rows.',
            d1: { DB: C3_ORDERS },
            req: ['POST /orders {"tea":"Chai","qty":2}', 'POST /orders {"tea":"Chai","qty":2}', 'GET /orders'],
            code: `export default {
  async fetch(request, env) {
    if (request.method === "POST") {
      const o = await request.json();
      await env.DB.prepare(
        "INSERT INTO orders (tea, qty) VALUES (?, ?)")
        .bind(o.tea, o.qty).run();
      return Response.json(
        { ok: true }, { status: 201 });
    }
    const { results } = await env.DB
      .prepare("SELECT tea, qty FROM orders").all();
    return Response.json(results);
  },
};` },
          { t: 'learn', h: 'A key for each intention',
            md: 'The cure is for the app to make up a unique key for each thing it means to do, and send it in an `Idempotency-Key` header. A retry carries the same key.\n\nThe Worker remembers each key it has handled, with the answer it gave. When a key comes back, it sends the remembered answer and does nothing else. “Idempotent” means that doing it twice comes to the same as doing it once.',
            d1: { DB: C3_ORDERS }, kv: { SEEN: {} },
            req: ['POST /orders {"tea":"Chai","qty":2} | Idempotency-Key: a1b2', 'POST /orders {"tea":"Chai","qty":2} | Idempotency-Key: a1b2', 'POST /orders {"tea":"Mint","qty":1} | Idempotency-Key: c3d4', 'GET /orders'],
            code: `export default {
  async fetch(request, env) {
    if (request.method === "POST") {
      const key = "idem:" +
        request.headers.get("Idempotency-Key");
      const before = await env.SEEN.get(key);
      if (before) {
        return new Response(before, {
          status: 201, headers: {
            "Content-Type": "application/json" } });
      }
      const o = await request.json();
      const made = await env.DB.prepare(
        "INSERT INTO orders (tea, qty) VALUES (?, ?)")
        .bind(o.tea, o.qty).run();
      const answer = JSON.stringify(
        { id: made.meta.last_row_id });
      await env.SEEN.put(key, answer,
        { expirationTtl: 86400 });
      return new Response(answer, {
        status: 201, headers: {
          "Content-Type": "application/json" } });
    }
    const { results } = await env.DB
      .prepare("SELECT tea, qty FROM orders").all();
    return Response.json(results);
  },
};` },
          { t: 'choice', q: 'An app sends an order with the key `a1b2`, gets no answer, and tries again. Which key does the retry carry?',
            opts: ['`a1b2` again', 'A new key', 'No key', 'The order’s id'], a: 0,
            why: 'The key stands for one intention: this order. A retry is the same intention, so it has the same key. A new key would say “this is another order”.' },
          { t: 'learn', h: 'Which requests need one?',
            md: 'Some methods are safe to repeat by their nature. A GET changes nothing. A PUT says “make it exactly this”, and saying so twice changes nothing more. A DELETE of something already deleted has nothing left to do.\n\nA POST that creates something is the odd one out: each one makes another. That’s where a key earns its place, and payment APIs, Stripe’s among them, take one.',
            kv: { STORE: { 'stock:chai': '14' } },
            req: ['PUT /stock/chai 9', 'PUT /stock/chai 9', 'GET /stock/chai'],
            code: `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const key =
      "stock:" + url.pathname.split("/")[2];
    if (request.method === "PUT") {
      await env.STORE.put(key,
        await request.text());
      return new Response("Saved");
    }
    return new Response(await env.STORE.get(key));
  },
};` },
          { t: 'choice', q: 'Which of these most needs an idempotency key?',
            opts: ['`POST /payments`', '`GET /menu`', '`PUT /stock/chai`', '`DELETE /notes/7`'], a: 0,
            why: 'A repeated POST takes a second payment. The other three leave things the same however many times they’re sent.' },
          { t: 'choice', q: 'How long should a Worker remember an idempotency key?',
            opts: ['As long as a retry might still arrive: a day is common', 'For one second, then it’s forgotten', 'For ever, so no key is ever reused', 'Until the next request arrives'], a: 0,
            why: 'Retries come within seconds or minutes, and a day gives a wide margin. Keeping keys for ever would fill the store for no benefit, which is why they’re saved with a time to live.' },
          { t: 'blank', q: 'Read the key that says which intention this request belongs to', code: `const key = "idem:" +\n  request.headers.get("___");`, gaps: ['Idempotency-Key'],
            opts: ['Idempotency-Key', 'Retry-After', 'If-None-Match', 'X-Request-Id'],
            why: '`Idempotency-Key` is the usual name for it. A request id is different: it’s made fresh for every attempt.' },
          { t: 'code', q: 'Make this POST safe to send twice. Read the `Idempotency-Key` header, and look in the KV namespace SEEN under `idem:` and the key. If an answer is stored there, send it again with status 201, and add nothing. Otherwise insert the order, store the answer for 86400 seconds, and send it.',
            d1: { DB: C3_ORDERS }, kv: { SEEN: {} }, types: true,
            reqs: ['POST /orders {"tea":"Chai","qty":2} | Idempotency-Key: a1b2', 'POST /orders {"tea":"Chai","qty":2} | Idempotency-Key: a1b2', 'POST /orders {"tea":"Mint","qty":1} | Idempotency-Key: c3d4', 'POST /orders {"tea":"Chai","qty":2} | Idempotency-Key: a1b2', 'GET /orders'],
            starter: `const sent = (text) => new Response(text, {
  status: 201,
  headers: { "Content-Type": "application/json" },
});

export default {
  async fetch(request, env) {
    if (request.method === "POST") {
      const o = await request.json();
      const made = await env.DB.prepare(
        "INSERT INTO orders (tea, qty) VALUES (?, ?)")
        .bind(o.tea, o.qty).run();
      const answer = JSON.stringify(
        { id: made.meta.last_row_id });
      return sent(answer);
    }
    const { results } = await env.DB
      .prepare("SELECT tea, qty FROM orders").all();
    return Response.json(results);
  },
};`,
            nudge: 'Two additions to the POST. At its top: build the key, look it up, and answer early if something is there. Just before the last `return`: save the answer under the key, with a life of a day.',
            hint: 'At the top: `const key = "idem:" + request.headers.get("Idempotency-Key");`, `const before = await env.SEEN.get(key);` and `if (before) return sent(before);`. Before the return: `await env.SEEN.put(key, answer, { expirationTtl: 86400 });`.',
            sol: `const sent = (text) => new Response(text, {
  status: 201,
  headers: { "Content-Type": "application/json" },
});

export default {
  async fetch(request, env) {
    if (request.method === "POST") {
      const key = "idem:" +
        request.headers.get("Idempotency-Key");
      const before = await env.SEEN.get(key);
      if (before) return sent(before);
      const o = await request.json();
      const made = await env.DB.prepare(
        "INSERT INTO orders (tea, qty) VALUES (?, ?)")
        .bind(o.tea, o.qty).run();
      const answer = JSON.stringify(
        { id: made.meta.last_row_id });
      await env.SEEN.put(key, answer,
        { expirationTtl: 86400 });
      return sent(answer);
    }
    const { results } = await env.DB
      .prepare("SELECT tea, qty FROM orders").all();
    return Response.json(results);
  },
};` },
          { t: 'fix', q: 'This Worker treats a missing key as a key called `null`, so every request without one looks like a repeat of the first. Refuse a POST that has no `Idempotency-Key`: answer `{ error: "Send an Idempotency-Key" }` with 400, and add nothing.',
            d1: { DB: C3_ORDERS }, kv: { SEEN: {} },
            reqs: ['POST /orders {"tea":"Chai","qty":2}', 'POST /orders {"tea":"Mint","qty":1}', 'POST /orders {"tea":"Chai","qty":2} | Idempotency-Key: a1b2', 'GET /orders'],
            starter: `export default {
  async fetch(request, env) {
    if (request.method === "POST") {
      const key = "idem:" +
        request.headers.get("Idempotency-Key");
      if (await env.SEEN.get(key)) {
        return Response.json(
          { repeat: true }, { status: 201 });
      }
      const o = await request.json();
      await env.DB.prepare(
        "INSERT INTO orders (tea, qty) VALUES (?, ?)")
        .bind(o.tea, o.qty).run();
      await env.SEEN.put(key, "done",
        { expirationTtl: 86400 });
      return Response.json(
        { ok: true }, { status: 201 });
    }
    const { results } = await env.DB
      .prepare("SELECT tea, qty FROM orders").all();
    return Response.json(results);
  },
};`,
            nudge: 'Read the header into a name of its own first. If it’s missing, answer with the 400 before anything else happens. Then build the key from it.',
            hint: '`const sentKey = request.headers.get("Idempotency-Key");`, then `if (!sentKey) return Response.json({ error: "Send an Idempotency-Key" }, { status: 400 });`, and `const key = "idem:" + sentKey;`.',
            sol: `export default {
  async fetch(request, env) {
    if (request.method === "POST") {
      const sentKey =
        request.headers.get("Idempotency-Key");
      if (!sentKey) {
        return Response.json(
          { error: "Send an Idempotency-Key" },
          { status: 400 });
      }
      const key = "idem:" + sentKey;
      if (await env.SEEN.get(key)) {
        return Response.json(
          { repeat: true }, { status: 201 });
      }
      const o = await request.json();
      await env.DB.prepare(
        "INSERT INTO orders (tea, qty) VALUES (?, ?)")
        .bind(o.tea, o.qty).run();
      await env.SEEN.put(key, "done",
        { expirationTtl: 86400 });
      return Response.json(
        { ok: true }, { status: 201 });
    }
    const { results } = await env.DB
      .prepare("SELECT tea, qty FROM orders").all();
    return Response.json(results);
  },
};` }
        ]
      },
      {
        id: 'c12l3', title: 'Build: a private notes API', blurb: 'Three stages: sign in, a list of your own, and tidy refusals', build: true,
        steps: [
          { t: 'learn', h: 'Yours, and nobody else’s',
            md: 'This build is a small API in which each person signs in and keeps notes that only they can read. It pulls together sessions, checked input, a database and one shape for errors.\n\nIt’s built in three stages, and your code carries over from each stage to the next. The `cookie` function and a `json` helper are provided.',
            d1: { DB: C3_NOTES },
            req: ['GET /notes'],
            code: `export default {
  async fetch(request, env) {
    const { results } = await env.DB
      .prepare("SELECT owner, text FROM notes")
      .all();
    return Response.json(results);
  },
};` },
          { t: 'code', q: 'Stage 1. Sign in, and say who’s there. POST /login takes a user and a password. A password that isn’t `env.PASSWORD` gets `{ error: "Wrong password" }` and 401. Otherwise make an id with `crypto.randomUUID()`, store the user under `session:` and the id in SESSIONS for 3600 seconds, and answer `{ ok: true }` with the cookie `sid`, followed by `; HttpOnly; Secure; SameSite=Lax; Path=/`. GET /me answers `{ user }` for a valid session, and `{ error: "Sign in" }` with 401 otherwise.',
            vars: { PASSWORD: 'kettle-42' }, kv: { SESSIONS: {} }, d1: { DB: C3_NOTES },
            reqs: ['POST /login {"user":"asha","password":"kettle-42"}', 'GET /me | Cookie: sid=' + C3_SID, 'GET /me | Cookie: sid=made-up', 'GET /me', 'POST /login {"user":"ben","password":"nope"}', 'GET /nothing'],
            starter: C3_P0,
            nudge: 'Two blocks go in the gap. The first handles POST /login: check, make the id, store it, set the cookie. The second reads the `sid` cookie, looks the session up, and answers /me.',
            hint: 'Login: `const body = await request.json();`, the password check, then `const id = crypto.randomUUID();`, `await env.SESSIONS.put("session:" + id, body.user, { expirationTtl: 3600 });` and `return json({ ok: true }, 200, { "Set-Cookie": "sid=" + id + "; HttpOnly; Secure; SameSite=Lax; Path=/" });`. Then `const sid = cookie(request, "sid");` and `const user = sid && await env.SESSIONS.get("session:" + sid);`, with /me answering from `user`.',
            sol: C3_P1 },
          { t: 'code', carry: true, q: 'Stage 2. Add the notes. /notes needs a session: without one, answer `{ error: "Sign in" }` and 401. A GET lists the text of the signed-in person’s own notes from the D1 database DB. A POST takes `{ text }`, which must be text with something in it and no more than 200 characters, or the answer is `{ error: "Check the text" }` with 422. A good note is stored with its owner, trimmed, and the answer is `{ ok: true }` with 201.',
            vars: { PASSWORD: 'kettle-42' }, kv: { SESSIONS: { 'session:7f3a9c': 'asha', 'session:22bd01': 'ben' } }, d1: { DB: C3_NOTES },
            reqs: ['GET /notes | Cookie: sid=7f3a9c', 'GET /notes', 'POST /notes {"text":" Ring the supplier "} | Cookie: sid=7f3a9c', 'POST /notes {"text":"   "} | Cookie: sid=7f3a9c', 'POST /notes {"text":42} | Cookie: sid=7f3a9c', 'POST /notes {"text":"Sneaky"}', 'POST /notes {"text":"From Ben","owner":"asha"} | Cookie: sid=22bd01', 'GET /notes | Cookie: sid=7f3a9c', 'GET /notes | Cookie: sid=22bd01'],
            starter: C3_P1 + `\n`,
            nudge: 'A new block for /notes, before the final 404. It refuses without a user. For a POST it checks the text and inserts a row with the owner. For anything else it selects the rows where the owner is the user.',
            hint: 'Inside `if (url.pathname === "/notes") { … }`: the 401 guard, then for POST the check `typeof body.text !== "string" || body.text.trim() === "" || body.text.length > 200`, the insert `INSERT INTO notes (owner, text) VALUES (?, ?)` bound to `user` and `body.text.trim()`, and `json({ ok: true }, 201)`. The list is `SELECT text FROM notes WHERE owner = ?` bound to `user`.',
            sol: C3_P2 },
          { t: 'code', carry: true, q: 'Stage 3. Make it sturdy. Move the whole of the handler into a function called `handle`, and have `fetch` call it inside a `try`. If anything is thrown, log the error’s message with `console.error`, and answer `{ error: "Something went wrong" }` with 500. A body that isn’t JSON is one way to set it off.',
            vars: { PASSWORD: 'kettle-42' }, kv: { SESSIONS: { 'session:7f3a9c': 'asha' } }, d1: { DB: C3_NOTES },
            reqs: ['GET /notes | Cookie: sid=7f3a9c', 'POST /notes not-json | Cookie: sid=7f3a9c', 'POST /login oops', 'GET /me | Cookie: sid=7f3a9c', 'GET /nothing'],
            starter: C3_P2 + `\n`,
            nudge: 'Name the body of `fetch` as a function of its own, taking the same two things. What’s left in `fetch` is a `try` that awaits it, and a `catch` that logs and answers 500.',
            hint: 'Write `const handle = async (request, env) => { … };` above the export, holding everything that was inside `fetch`. Then `fetch` becomes `try { return await handle(request, env); } catch (e) { console.error(e.message); return json({ error: "Something went wrong" }, 500); }`.',
            sol: C3_P3,
            why: 'That completes Level 3. A session that can’t be forged, input that’s checked before it’s stored, rows that each person alone can see, and a net under the whole thing for the day something breaks. That’s the shape of most real APIs, and it now runs at the edge, close to whoever is calling.' }
        ]
      }
    ]
  }
);
