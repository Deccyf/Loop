// Tests for what the practice Workers runtime gained for Level 5 of the Cloudflare course: Workers Cache in front of the Worker
// (Cf-Cache-Status, Age, what's bypassed, stale-while-revalidate, Cache-Tag, purge and invalidate), the Cache API (caches.default and
// caches.open, with workerd's own errors and a body that can be read once), WebSockets ended in a Durable Object (the Hibernation API,
// attachments and tags, the standard accept(), closing), the Rate Limiting binding, Request copies, and a checker that compares the
// console (`logs: true`) and what each WebSocket client receives.
// Run: node t_cf5.js
const fs = require('fs'), vm = require('vm'), initSqlJs = require('./vendor/sql-asm.js');
const c = { console, window: {}, initSqlJs, setTimeout, clearTimeout, Promise, URL, URLSearchParams, TextEncoder, TextDecoder, btoa, atob, unescape, encodeURIComponent }; c.self = c; c.globalThis = c; vm.createContext(c);
['sval.patched.js', 'logic.js', 'sim-sh.js', 'sim-pc.js', 'core.js'].forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const CF = vm.runInContext('CORE', c).cf;
let pass = 0, fail = 0;
const W = body => 'export default {\n  async fetch(request, env, ctx) {\n' + body + '\n  },\n};';
const DO = (cls, worker) => 'import { DurableObject } from "cloudflare:workers";\n' + cls + '\n' + (worker || W('    return env.ROOMS.getByName("r").fetch(request);'));
async function has(name, code, opts, bits) {          // what the run shows includes every one of these, in this order
  const r = await CF.run(code, opts); const s = r.screen + (r.err ? '\n[' + r.err + ']' : ''); let at = 0, miss = null;
  for (const b of bits) { const i = s.indexOf(b, at); if (i < 0) { miss = b; break; } at = i + b.length; }
  if (!miss) pass++; else { fail++; console.log('FAIL ' + name + '\n  missing (in order): ' + JSON.stringify(miss) + '\n  got: ' + JSON.stringify(s)); }
}
async function hasnt(name, code, opts, bit) {
  const r = await CF.run(code, opts); const s = r.screen + (r.err ? '\n[' + r.err + ']' : '');
  if (s.indexOf(bit) < 0) pass++; else { fail++; console.log('FAIL ' + name + '\n  should not show: ' + JSON.stringify(bit) + '\n  got: ' + JSON.stringify(s)); }
}
async function judged(name, step, code, ok, msgBit) {
  const r = await CF.check(step, code), good = !!r.ok === ok && (!msgBit || String(r.msg || '').indexOf(msgBit) >= 0);
  if (good) pass++; else { fail++; console.log('FAIL ' + name + '\n  got: ' + JSON.stringify(r)); }
}
const KEEP = (cc, extra) => W('    console.log("ran");\n    return new Response("menu", { headers: { "Cache-Control": "' + cc + '"' + (extra || '') + ' } });');

(async () => {
  /* ── Workers Cache ── */
  const on = { cache: true };
  await has('a miss, then a hit that never runs the Worker', KEEP('public, max-age=60'), Object.assign({ reqs: ['GET /m', 'GET /m'] }, on), ['cf-cache-status: MISS', 'age: 0', 'cf-cache-status: HIT', 'console:\nran']);
  await hasnt('the hit logs nothing', KEEP('public, max-age=60'), Object.assign({ reqs: ['GET /m', 'GET /m'] }, on), 'ran\nran');
  await has('expired after max-age', KEEP('public, max-age=60'), Object.assign({ reqs: ['GET /m', 'wait 61', 'GET /m'] }, on), ['MISS', 'cf-cache-status: EXPIRED']);
  await has('Age counts on the practice clock', KEEP('public, max-age=600'), Object.assign({ reqs: ['GET /m', 'wait 90', 'GET /m'] }, on), ['age: 90', 'HIT']);
  await has('private is bypassed', KEEP('private'), Object.assign({ reqs: ['GET /m', 'GET /m'] }, on), ['BYPASS', 'BYPASS']);
  await has('no-store is bypassed', KEEP('no-store'), Object.assign({ reqs: ['GET /m', 'GET /m'] }, on), ['BYPASS', 'BYPASS']);
  await has('Set-Cookie is bypassed', KEEP('public, max-age=60', ', "Set-Cookie": "a=1"'), Object.assign({ reqs: ['GET /m', 'GET /m'] }, on), ['BYPASS', 'BYPASS']);
  await has('private="set-cookie" stores it without the cookie', KEEP('public, max-age=60, private=\\"set-cookie\\"', ', "Set-Cookie": "a=1"'), Object.assign({ reqs: ['GET /m', 'GET /m'] }, on), ['MISS', 'set-cookie: a=1', 'cf-cache-status: HIT\nmenu']);
  await has('Authorization: kept only if public', KEEP('max-age=60'), Object.assign({ reqs: ['GET /m | Authorization: Bearer x', 'GET /m | Authorization: Bearer x'] }, on), ['BYPASS', 'BYPASS']);
  await has('Authorization with public is kept', KEEP('public, max-age=60'), Object.assign({ reqs: ['GET /m | Authorization: Bearer x', 'GET /m'] }, on), ['MISS', 'HIT']);
  await has('no Cache-Control: a 200 is kept two hours', W('    return new Response("x");'), Object.assign({ reqs: ['GET /m', 'wait 7000', 'GET /m', 'wait 300', 'GET /m'] }, on), ['MISS', 'HIT', 'EXPIRED']);
  await has('no Cache-Control: a 404 for three minutes', W('    return new Response("x", { status: 404 });'), Object.assign({ reqs: ['GET /m', 'wait 170', 'GET /m', 'wait 20', 'GET /m'] }, on), ['MISS', 'HIT', 'EXPIRED']);
  await has('a 500 with no Cache-Control is not kept', W('    return new Response("x", { status: 500 });'), Object.assign({ reqs: ['GET /m', 'GET /m'] }, on), ['BYPASS', 'BYPASS']);
  await has('the query string, in order, is part of the key', KEEP('public, max-age=60'), Object.assign({ reqs: ['GET /t?a=1&b=2', 'GET /t?b=2&a=1', 'GET /t?a=1&b=2'] }, on), ['MISS', 'MISS', 'HIT']);
  await has('cookies are not part of the key', KEEP('public, max-age=60'), Object.assign({ reqs: ['GET /m | Cookie: u=a', 'GET /m | Cookie: u=b'] }, on), ['MISS', 'HIT']);
  await has('stale-while-revalidate: UPDATING, then the new copy', W('    return new Response(String(Date.now()), { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=600" } });'), Object.assign({ reqs: ['GET /n', 'wait 120', 'GET /n', 'GET /n'] }, on), ['MISS\n1796630400000', 'age: 120', 'UPDATING\n1796630400000', 'HIT\n1796630520000']);
  await has('past the stale window: EXPIRED', KEEP('public, max-age=60, stale-while-revalidate=60'), Object.assign({ reqs: ['GET /n', 'wait 200', 'GET /n'] }, on), ['MISS', 'EXPIRED']);
  await has('s-maxage switches stale-while-revalidate off', KEEP('public, s-maxage=60, stale-while-revalidate=600'), Object.assign({ reqs: ['GET /n', 'wait 120', 'GET /n'] }, on), ['MISS', 'EXPIRED']);
  await has('must-revalidate switches it off too', KEEP('public, max-age=60, must-revalidate, stale-while-revalidate=600'), Object.assign({ reqs: ['GET /n', 'wait 120', 'GET /n'] }, on), ['MISS', 'EXPIRED']);
  await has('no-cache is stored, and checked every time', KEEP('no-cache'), Object.assign({ reqs: ['GET /n', 'GET /n'] }, on), ['MISS', 'EXPIRED']);
  await hasnt('Cache-Tag is taken off the answer', KEEP('public, max-age=60', ', "Cache-Tag": "menu"'), Object.assign({ reqs: ['GET /m'] }, on), 'cache-tag');
  await has('Cache-Tag stays when caching is off', KEEP('public, max-age=60', ', "Cache-Tag": "menu"'), { reqs: ['GET /m'] }, ['cache-tag: menu']);
  await hasnt('no cache status when caching is off', KEEP('public, max-age=60'), { reqs: ['GET /m', 'GET /m'] }, 'cf-cache-status');
  await hasnt('a POST is never cached', KEEP('public, max-age=60'), Object.assign({ reqs: ['POST /m', 'POST /m'] }, on), 'cf-cache-status');
  const PURGE = W('    const url = new URL(request.url);\n    if (request.method === "POST") {\n      const r = await ctx.cache.purge(await request.json());\n      return Response.json(r);\n    }\n    return new Response(url.pathname, { headers: { "Cache-Control": "public, max-age=600", "Cache-Tag": url.pathname.startsWith("/menu") ? "Menu" : "other" } });');
  await has('purge by tag, without minding case, answers success', PURGE, Object.assign({ reqs: ['GET /menu', 'GET /drinks', 'POST /p {"tags":["menu"]}', 'GET /menu', 'GET /drinks'] }, on), ['{"success":true,"errors":[]}', 'MISS\n/menu', 'HIT\n/drinks']);
  await has('purge by path prefix', PURGE, Object.assign({ reqs: ['GET /menu/soup', 'GET /menus', 'GET /drinks', 'POST /p {"pathPrefixes":["/menu"]}', 'GET /menu/soup', 'GET /menus', 'GET /drinks'] }, on), ['MISS\n/menu/soup', 'MISS\n/menus', 'HIT\n/drinks']);
  await has('purge everything', PURGE, Object.assign({ reqs: ['GET /drinks', 'POST /p {"purgeEverything":true}', 'GET /drinks'] }, on), ['MISS', 'MISS']);
  const ETAG = W('    if (request.method === "POST") {\n      await ctx.cache.invalidate({ tags: ["t"] });\n      return new Response("ok");\n    }\n    if (request.headers.get("If-None-Match") === "\\"v1\\"") {\n      return new Response(null, { status: 304 });\n    }\n    return new Response("body", { headers: { "Cache-Control": "public, max-age=600", "Cache-Tag": "t", ETag: "\\"v1\\"" } });');
  await has('invalidate, then a 304 from the Worker: REVALIDATED', ETAG, Object.assign({ reqs: ['GET /e', 'POST /x', 'GET /e', 'GET /e'] }, on), ['MISS', 'cf-cache-status: REVALIDATED', 'body', 'HIT']);
  /* ── the Cache API ── */
  const CA = (body) => W('    const cache = caches.default;\n' + body);
  await has('match gives undefined, then the stored copy', CA('    const before = await cache.match("https://x.test/a");\n    await cache.put("https://x.test/a", new Response("kept", { headers: { "Cache-Control": "max-age=60" } }));\n    const after = await cache.match("https://x.test/a");\n    return new Response(String(before) + " " + await after.text());'), { reqs: ['GET /'] }, ['undefined kept']);
  await has('it runs out on the practice clock', CA('    const k = await cache.match("https://x.test/a");\n    if (k) return k;\n    await cache.put("https://x.test/a", new Response("fresh", { headers: { "Cache-Control": "max-age=60" } }));\n    return new Response("made");'), { reqs: ['GET /', 'GET /', 'wait 61', 'GET /'] }, ['made', 'fresh', 'made']);
  await has('delete says whether it was there', CA('    await cache.put("https://x.test/a", new Response("x", { headers: { "Cache-Control": "max-age=60" } }));\n    return new Response(await cache.delete("https://x.test/a") + " " + await cache.delete("https://x.test/a"));'), { reqs: ['GET /'] }, ['true false']);
  await has('no-store is not stored, and put still resolves', CA('    await cache.put("https://x.test/a", new Response("x", { headers: { "Cache-Control": "no-store" } }));\n    return new Response(String(await cache.match("https://x.test/a")));'), { reqs: ['GET /'] }, ['undefined']);
  await has('caches.open is a store of its own', CA('    const mine = await caches.open("mine");\n    await mine.put("https://x.test/a", new Response("x", { headers: { "Cache-Control": "max-age=60" } }));\n    return new Response(String(await cache.match("https://x.test/a")) + " " + await (await mine.match("https://x.test/a")).text());'), { reqs: ['GET /'] }, ['undefined x']);
  await has('a POST request can\'t be a key', CA('    await cache.put(request, new Response("x"));\n    return new Response("no");'), { reqs: ['POST /'] }, ['TypeError: Cannot cache response to non-GET request.']);
  await has('a 206 can\'t be stored', CA('    await cache.put("https://x.test/a", new Response("x", { status: 206 }));\n    return new Response("no");'), { reqs: ['GET /'] }, ['Cannot cache response to a range request (206 Partial Content).']);
  await has('Vary: * can\'t be stored', CA('    await cache.put("https://x.test/a", new Response("x", { headers: { Vary: "*" } }));\n    return new Response("no");'), { reqs: ['GET /'] }, ['Cannot cache response with \'Vary: *\' header.']);
  await has('put takes the body: sending it fails', CA('    const res = new Response("x");\n    await cache.put(request, res);\n    return res;'), { reqs: ['GET /'] }, ['TypeError: Body has already been used. It can only be used once. Use tee() first if you need to read it twice.']);
  await has('put takes the body: reading it fails', CA('    const res = new Response("x");\n    ctx.waitUntil(cache.put(request, res));\n    return new Response(await res.text());'), { reqs: ['GET /'] }, ['Body has already been used']);
  await has('a clone is stored, and the original sent', CA('    const res = new Response("x", { headers: { "Cache-Control": "max-age=60" } });\n    ctx.waitUntil(cache.put(request, res.clone()));\n    return res;'), { reqs: ['GET /'] }, ['200 OK', 'x']);
  await has('Cache-Tag is left off a matched copy', CA('    await cache.put("https://x.test/a", new Response("x", { headers: { "Cache-Control": "max-age=60", "Cache-Tag": "t" } }));\n    const m = await cache.match("https://x.test/a");\n    return new Response(String(m.headers.get("Cache-Tag")));'), { reqs: ['GET /'] }, ['null']);
  /* ── Requests ── */
  await has('new Request(url, request) copies the method and headers', W('    const r = new Request("https://x.test/k", request);\n    return new Response(r.method + " " + r.url + " " + r.headers.get("X-A"));'), { reqs: ['POST /p | X-A: one'] }, ['POST https://x.test/k one']);
  /* ── WebSockets ── */
  const ACC = '  async fetch(request) {\n    const [client, server] = Object.values(new WebSocketPair());\n    this.ctx.acceptWebSocket(server, [new URL(request.url).searchParams.get("t") || "none"]);\n    server.serializeAttachment({ n: new URL(request.url).searchParams.get("n") });\n    return new Response(null, { status: 101, webSocket: client });\n  }\n';
  const ROOM = (more) => DO('export class Room extends DurableObject {\n  seen = 0;\n  constructor(ctx, env) { super(ctx, env); console.log("wakes"); }\n' + ACC + more + '}');
  const TALK = ROOM('  async webSocketMessage(ws, m) {\n    this.seen += 1;\n    for (const s of this.ctx.getWebSockets()) s.send(ws.deserializeAttachment().n + ":" + m + ":" + this.seen);\n  }\n  async webSocketClose(ws, code, reason, clean) {\n    for (const s of this.ctx.getWebSockets()) if (s !== ws) s.send("bye " + code + " " + reason + " " + clean);\n    ws.close(code, reason);\n  }\n');
  const dos = { dos: { ROOMS: 'Room' } };
  await has('open, send and receive', TALK, Object.assign({ reqs: ['open ann /?n=A', 'open bo /?n=B', 'send ann hi'] }, dos), ['ann opens a WebSocket to /?n=A\n101 Switching Protocols', 'ann sends: hi\nann receives: A:hi:1\nbo receives: A:hi:1']);
  await has('hibernation after ten seconds: fields go, attachments stay', TALK, Object.assign({ reqs: ['open ann /?n=A', 'send ann x', 'wait 30', 'send ann y'] }, dos), ['A:x:1', 'A:y:1', 'console:\nwakes\nwakes']);
  await has('not under ten seconds', TALK, Object.assign({ reqs: ['open ann /?n=A', 'send ann x', 'wait 5', 'send ann y'] }, dos), ['A:x:1', 'A:y:2']);
  await has('a close reaches webSocketClose, with its code and reason', TALK, Object.assign({ reqs: ['open ann /?n=A', 'open bo /?n=B', 'close ann 4000 gone', 'send ann z'] }, dos), ['ann closes the WebSocket (4000 gone)\nbo receives: bye 4000 gone true', 'ann has no open WebSocket']);
  await has('nobody receives anything', ROOM('  async webSocketMessage(ws, m) { }\n'), Object.assign({ reqs: ['open ann /', 'send ann hi'] }, dos), ['ann sends: hi\n(nobody receives anything)']);
  await has('tags: getWebSockets(tag) and getTags', ROOM('  async webSocketMessage(ws, m) {\n    for (const s of this.ctx.getWebSockets("red")) s.send(this.ctx.getTags(ws).join(","));\n  }\n'), Object.assign({ reqs: ['open ann /?t=red', 'open bo /?t=blue', 'send bo hi'] }, dos), ['bo sends: hi\nann receives: blue']);
  await has('the server closes a client', ROOM('  async webSocketMessage(ws, m) { ws.close(1000, "Bye"); }\n'), Object.assign({ reqs: ['open ann /', 'send ann hi', 'send ann again'] }, dos), ['ann is disconnected by the server (1000 Bye)', 'ann has no open WebSocket']);
  const STD = DO('export class Room extends DurableObject {\n  seen = 0;\n  async fetch(request) {\n    const [client, server] = Object.values(new WebSocketPair());\n    server.accept();\n    server.addEventListener("message", (e) => { this.seen += 1; server.send(e.data + ":" + this.seen); });\n    return new Response(null, { status: 101, webSocket: client });\n  }\n}');
  await has('the standard accept() keeps the object awake', STD, Object.assign({ reqs: ['open ann /', 'send ann a', 'wait 300', 'send ann b'] }, dos), ['a:1', 'b:2']);
  await has('sending before accepting', DO('export class Room extends DurableObject {\n  async fetch(request) {\n    const [client, server] = Object.values(new WebSocketPair());\n    server.send("hi");\n    return new Response(null, { status: 101, webSocket: client });\n  }\n}'), Object.assign({ reqs: ['open ann /'] }, dos), ['You must call one of accept() or state.acceptWebSocket() on this WebSocket before sending messages.']);
  await has('handing back the accepted end', DO('export class Room extends DurableObject {\n  async fetch(request) {\n    const [client, server] = Object.values(new WebSocketPair());\n    this.ctx.acceptWebSocket(server);\n    return new Response(null, { status: 101, webSocket: server });\n  }\n}'), Object.assign({ reqs: ['open ann /'] }, dos), ["TypeError: Can't return WebSocket in a Response after calling acceptWebSocket()."]);
  await has('101 needs a WebSocket', W('    return new Response(null, { status: 101 });'), { reqs: ['GET /'] }, ['RangeError: Responses may only be constructed with status codes in the range 200 to 599, inclusive.']);
  await has('a WebSocket needs 101', W('    const [client] = Object.values(new WebSocketPair());\n    return new Response(null, { webSocket: client });'), { reqs: ['GET /'] }, ['RangeError: Responses with a WebSocket must have status code 101.']);
  await has('an upgrade bypasses Workers Cache', TALK, Object.assign({ reqs: ['open ann /?n=A', 'send ann hi'], cache: true }, dos), ['101 Switching Protocols\n\nann sends']);
  /* ── the Rate Limiting binding ── */
  const LIM = W('    const { success } = await env.L.limit({ key: request.headers.get("K"), delta: Number(request.headers.get("D") || 1) });\n    return new Response(String(success));');
  await has('counts per key, in windows of the period', LIM, { limits: { L: { limit: 2, period: 60 } }, reqs: ['GET / | K: a', 'GET / | K: a', 'GET / | K: a', 'GET / | K: b', 'wait 60', 'GET / | K: a'] }, ['true', 'true', 'false', 'true', 'true']);
  await has('delta counts more than one', LIM, { limits: { L: { limit: 3, period: 10 } }, reqs: ['GET / | K: a | D: 3', 'GET / | K: a', 'wait 10', 'GET / | K: a'] }, ['true', 'false', 'true']);
  await has('a missing key is refused', W('    await env.L.limit({});\n    return new Response("x");'), { limits: { L: { limit: 2, period: 60 } }, reqs: ['GET /'] }, ['LIMITKEY:L']);
  /* ── the checker ── */
  const logStep = { reqs: ['GET /'], logs: true, sol: W('    console.log({ a: 1, b: "x" });\n    return new Response("ok");') };
  await judged('logs: keys in any order', logStep, W('    console.log({ b: "x", a: 1 });\n    return new Response("ok");'), true);
  await judged('logs: a different value', logStep, W('    console.log({ a: 2, b: "x" });\n    return new Response("ok");'), false, 'Line 1 of the console should be');
  await judged('logs: a line too many', logStep, W('    console.log({ a: 1, b: "x" });\n    console.log("more");\n    return new Response("ok");'), false, 'shows a line it shouldn’t');
  await judged('logs are ignored without logs: true', { reqs: ['GET /'], sol: logStep.sol }, W('    return new Response("ok");'), true);
  const wsStep = Object.assign({ reqs: ['open ann /?n=A', 'open bo /?n=B', 'send ann hi'], sol: TALK }, dos);
  await judged('clients may be served in any order', wsStep, TALK.replace('for (const s of this.ctx.getWebSockets())', 'for (const s of this.ctx.getWebSockets().reverse())'), true);
  await judged('a client left out is noticed', wsStep, TALK.replace('for (const s of this.ctx.getWebSockets()) s.send', 'ws.send'), false, 'the clients should receive');
  console.log(pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('crashed:', e); process.exit(2); });
