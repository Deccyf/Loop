  /* ── Next.js: a simulation of the App Router, built on the React engine ──
     One piece of code holds several files, each starting with a comment such as "// app/about/page.js".
     Pages, layouts, dynamic folders, Link, metadata, notFound, route handlers and server/client components behave as they do in Next. */
  const NX_FILE = /^\/\/\s+((?:[\w@.()\[\]-]+\/)*[\w.()\[\]-]+\.(?:jsx?|tsx?))\s*$/;
  const NX_BASE = '.nx-bar{display:flex;flex-direction:column;gap:3px;padding:7px 10px;background:#eceef4;border-bottom:1px solid #d3d7e3;font:12px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#3d4152}.nx-tab{font-weight:700;color:#1c1f2b}.nx-url{font-family:ui-monospace,Menlo,Consolas,monospace;background:#fff;border:1px solid #d3d7e3;border-radius:999px;padding:3px 10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pv-page nav a{margin-right:10px}.nx-404{text-align:center;padding:18px 0}.nx-404 h1{margin:0 0 4px}';
  class SimResponse {
    constructor(body, init) { this._b = body === undefined || body === null ? '' : String(body); this.status = (init && init.status) || 200;
      this.ok = this.status >= 200 && this.status < 300; this.headers = new Headers((init && init.headers) || {});
      if ((body !== undefined && body !== null) && [101, 103, 204, 205, 304].indexOf(this.status) >= 0) throw new TypeError('Response constructor: Invalid response status code ' + this.status);   // as on the server: these answers can't carry a body
    }
    static json(data, init) { const h = new Headers((init && init.headers) || {}); if (!h.has('content-type')) h.set('content-type', 'application/json'); return new SimResponse(JSON.stringify(data === undefined ? null : data), Object.assign({}, init || {}, { headers: h })); }
    static redirect(url, init) { const r = new SimResponse('', { status: typeof init === 'number' ? init : (init && init.status) || 307 }); try { const u = new URL(String(url), 'http://localhost:3000'); r.__to = u.pathname + u.search; } catch (e) { r.__to = String(url); } return r; }
    static next() { const r = new SimResponse(''); r.__next = true; return r; }
    json() { return Promise.resolve().then(() => JSON.parse(this._b)); }
    text() { return Promise.resolve(this._b); }
  }
  function nextFiles(code) {
    const files = {}, starts = {}; let cur = null;
    String(code).split('\n').forEach((ln, i) => {
      const m = NX_FILE.exec(ln);
      if (m) { cur = m[1]; files[cur] = ''; starts[cur] = i + 1; }
      else if (cur !== null) files[cur] += ln + '\n';
      else if (ln.trim()) { cur = 'app/page.js'; files[cur] = ln + '\n'; starts[cur] = i; }
    });
    return { files: files, starts: starts };
  }
  /* A function whose first line is "use cache" keeps its answer. The source is rewritten so that the body runs through __cached, which mountNext provides.
     Line numbers are left as they were. Only function declarations are handled; anywhere else the directive is ignored, which is safe. */
  function cacheWrap(src) {
    const re = /((?:export\s+)?(?:default\s+)?async\s+function\s+(\w+)\s*\([^)]*\)\s*\{)(\s*)(['"])use cache\4;?/g;
    let out = '', last = 0, m;
    while ((m = re.exec(src))) {
      let i = re.lastIndex, depth = 1, q = null;
      for (; i < src.length && depth; i++) {
        const ch = src[i];
        if (q) { if (ch === '\\') i++; else if (ch === q) q = null; }
        else if (ch === '"' || ch === "'" || ch === '`') q = ch;
        else if (ch === '/' && src[i + 1] === '/') { const n = src.indexOf('\n', i); i = n < 0 ? src.length : n; }
        else if (ch === '{') depth++; else if (ch === '}') depth--;
      }
      if (depth) break;
      out += src.slice(last, m.index) + m[1] + m[3] + 'return __cached(' + JSON.stringify(m[2]) + ', arguments, async () => {' + src.slice(re.lastIndex, i - 1) + '}); }';
      last = i; re.lastIndex = i;
    }
    return out + src.slice(last);
  }
  /* ── Level 5: robots.txt and sitemap.xml written from robots.js and sitemap.js, the tags metadata puts in the head, next.config.js ── */
  const nxArr = v => v === undefined || v === null ? [] : Array.isArray(v) ? v : [v];
  function nxRobots(data) {                              // as Next.js 16 writes robots.txt from what robots.js returns
    let out = '';
    nxArr(data.rules).forEach(rule => {
      nxArr(rule.userAgent || ['*']).forEach(a => { out += 'User-Agent: ' + a + '\n'; });
      nxArr(rule.allow).forEach(a => { out += 'Allow: ' + a + '\n'; });
      nxArr(rule.disallow).forEach(a => { out += 'Disallow: ' + a + '\n'; });
      if (rule.crawlDelay) out += 'Crawl-delay: ' + rule.crawlDelay + '\n';
      out += '\n';
    });
    if (data.host) out += 'Host: ' + data.host + '\n';
    nxArr(data.sitemap).forEach(x => { out += 'Sitemap: ' + x + '\n'; });
    return out;
  }
  function nxSitemap(data) {                             // and sitemap.xml from what sitemap.js returns
    const list = nxArr(data), alt = list.some(i => i && i.alternates && Object.keys(i.alternates.languages || i.alternates).length > 0), img = list.some(i => i && i.images && i.images.length);
    let out = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
    if (img) out += ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"';
    out += alt ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' : '>\n';
    list.forEach(i => {
      out += '<url>\n<loc>' + i.url + '</loc>\n';
      const langs = i.alternates && i.alternates.languages;
      if (langs) Object.keys(langs).forEach(l => { out += '<xhtml:link rel="alternate" hreflang="' + l + '" href="' + langs[l] + '" />\n'; });
      nxArr(i.images).forEach(im => { out += '<image:image>\n<image:loc>' + im + '</image:loc>\n</image:image>\n'; });
      if (i.lastModified) out += '<lastmod>' + (i.lastModified instanceof Date ? i.lastModified.toISOString() : i.lastModified) + '</lastmod>\n';
      if (i.changeFrequency) out += '<changefreq>' + i.changeFrequency + '</changefreq>\n';
      if (typeof i.priority === 'number') out += '<priority>' + i.priority + '</priority>\n';
      out += '</url>\n';
    });
    return out + '</urlset>\n';
  }
  /* A URL in metadata made whole with metadataBase, as Next.js does: a path is always added to the end of the base. */
  const nxAbs = (base, u) => { const x = String(u && u.href ? u.href : u); if (/^[a-z][a-z0-9+.-]*:/i.test(x) || !base) return x; const b = String(base && base.href ? base.href : base).replace(/\/+$/, ''), q = x.replace(/^(\.{1,2}\/|\/)+/, ''); return q ? b + '/' + q : b; };
  /* The tags for the head, from metadata merged from the root layout down to the page. Objects such as openGraph are replaced whole by a
     later segment, never merged, as the Next.js docs warn. Social images with no metadataBase fall back to localhost:3000, as in development. */
  function nxHead(md, title) {
    const tags = [], base = md.metadataBase, add = (tag, attrs) => tags.push({ tag: tag, attrs: attrs });
    if (title) add('title', { text: title });
    if (md.description) add('meta', { name: 'description', content: String(md.description) });
    const rb = md.robots;
    if (rb) { const v = typeof rb === 'string' ? rb : [rb.index ? 'index' : rb.index === false ? 'noindex' : '', rb.follow ? 'follow' : rb.follow === false ? 'nofollow' : ''].filter(Boolean).join(', '); if (v) add('meta', { name: 'robots', content: v }); }
    const al = md.alternates || {};
    if (al.canonical) add('link', { rel: 'canonical', href: nxAbs(base, al.canonical) });
    Object.keys(al.languages || {}).forEach(l => add('link', { rel: 'alternate', hreflang: l, href: nxAbs(base, al.languages[l]) }));
    const og = md.openGraph;
    if (og) {
      const p = (k, v) => { if (v !== undefined && v !== null && v !== '') add('meta', { property: k, content: String(v) }); };
      p('og:title', og.title && typeof og.title === 'object' ? og.title.default || og.title.absolute : og.title); p('og:description', og.description);
      p('og:url', og.url !== undefined ? nxAbs(base, og.url) : undefined); p('og:site_name', og.siteName); p('og:locale', og.locale);
      nxArr(og.images).forEach(im => { const o = im && typeof im === 'object' && !im.href ? im : { url: im }; if (!base && !/^[a-z][a-z0-9+.-]*:/i.test(String(o.url && o.url.href ? o.url.href : o.url))) tags.warn = 'metadataBase property in metadata export is not set for resolving social open graph or twitter images, using "http://localhost:3000". See https://nextjs.org/docs/app/api-reference/functions/generate-metadata#metadatabase'; p('og:image', nxAbs(base || 'http://localhost:3000', o.url)); p('og:image:width', o.width); p('og:image:height', o.height); p('og:image:alt', o.alt); });
      p('og:type', og.type);
    }
    return tags;
  }
  const nxTagText = t => t.tag === 'title' ? '<title>' + t.attrs.text + '</title>' : '<' + t.tag + Object.keys(t.attrs).map(k => ' ' + k + '="' + t.attrs[k] + '"').join('') + ' />';
  /* images.remotePatterns from next.config.js: a URL object, or { protocol, hostname, port, pathname, search }, with * and ** */
  function nxRemoteOk(patterns, src) {
    let u; try { u = new URL(src); } catch (e) { return false; }
    const glob = (pat, val, sep) => { if (pat === undefined || pat === null) return true; const re = String(pat).split(sep).map(part => part === '**' ? '.*' : part === '*' ? '[^' + sep + ']+' : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(sep === '.' ? '\\.' : '/'); return new RegExp('^' + re + '$').test(val); };
    return nxArr(patterns).some(pt => {
      const o = pt && pt.href ? { protocol: pt.protocol.replace(':', ''), hostname: pt.hostname, port: pt.port, pathname: pt.pathname, search: pt.search } : pt || {};
      return (!o.protocol || o.protocol.replace(':', '') === u.protocol.replace(':', '')) && glob(o.hostname, u.hostname, '.') && (o.port === undefined || o.port === u.port) &&
        glob(o.pathname, u.pathname, '/') && (o.search === undefined || o.search === u.search);
    });
  }
  function compileNext(code) {
    const split = nextFiles(code), out = {}, names = Object.keys(split.files);
    for (let i = 0; i < names.length; i++) {
      const f = names[i];
      try { out[f] = Babel.transform(cacheWrap(split.files[f]), { presets: /\.tsx?$/.test(f) ? [['react', { runtime: 'classic' }], ['typescript', { isTSX: true, allExtensions: true }]] : [['react', { runtime: 'classic' }]], plugins: ['transform-modules-commonjs'], filename: f, retainLines: true, compact: false }).code; }
      catch (e) {
        const m = String((e && e.message) || e), pos = /\((\d+):(\d+)\)/.exec(m);
        return { err: 'SyntaxError: ' + m.split('\n')[0].replace(/^\/?[^:]+:\s*/, '').replace(/\s*\(\d+:\d+\)\s*$/, ''), line: pos ? +pos[1] + split.starts[f] : null, file: f };
      }
    }
    return { js: out, files: split.files };
  }
  function friendlyNext(err, code, line) {
    const m = String(err); let x;
    if ((x = /NEXTNOEXPORT:(\S+)/.exec(m))) return { name: 'Nothing to show', line: null, detail: '', tip: '`' + x[1] + '` needs a default export, such as `export default function Page() { … }`.' };
    if ((x = /NEXTHOOK:(\w+)/.exec(m))) return { name: 'Server Component', line: null, detail: x[1] + ' needs a Client Component', tip: '`' + x[1] + '` only works in a Client Component. Make `"use client";` the first line of the file that uses it.' };
    if ((x = /NEXTMOD:(\S+)/.exec(m))) return { name: 'Module not found', line: null, detail: 'Can’t resolve ' + x[1], tip: 'Nothing matches the import `' + x[1] + '`. Check it against the file names in the comments, and the packages Next provides.' };
    if ((x = /NEXTERRCLIENT:(\S+)/.exec(m))) return { name: 'error.js must be a Client Component', line: null, detail: '', tip: '`' + x[1] + '` has to start with `"use client";`, because it can offer a button that tries again.' };
    if (/NEXTAFTERREQ/.test(m)) return { name: 'Request data can’t be read inside after here', line: null, detail: '', tip: 'In a page or a layout, read `cookies()` or `headers()` before calling `after`, and use the values inside it.' };
    if (/NEXTCACHEREQ/.test(m)) return { name: 'Cookies can’t be read in a cached function', line: null, detail: '', tip: 'A cached answer is shared between visitors, so it can’t depend on one visitor’s cookies. Read the cookie outside the function, and pass the value in as an argument.' };
    if (/NEXTCOOKIE/.test(m)) return { name: 'Cookies can’t be changed here', line: null, detail: '', tip: 'A page can read cookies, but only a Server Function or a Route Handler can set or delete one. Move the change into a function that a form calls.' };
    if (/NEXTMIDDLE/.test(m)) return { name: 'middleware.js has a new name', line: null, detail: '', tip: 'Since Next.js 16 the file is called `proxy.js`, and the function it exports is called `proxy`.' };
    if (/NEXTPROXY/.test(m)) return { name: 'proxy.js exports nothing to run', line: null, detail: '', tip: '`proxy.js` needs `export function proxy(request) { … }`.' };
    if (/NEXTUPDATETAG/.test(m)) return { name: 'updateTag can’t be used here', line: null, detail: '', tip: '`updateTag` only works inside a Server Function. In a Route Handler, use `revalidateTag`.' };
    if (/NEXTCACHETAG/.test(m)) return { name: 'cacheTag needs a cached function', line: null, detail: '', tip: '`cacheTag` only works inside a function that starts with `"use cache"`.' };
    if ((x = /NEXTSERVERONLY:(\S+)/.exec(m))) return { name: 'Build error', line: null, detail: '\'server-only\' cannot be imported from a Client Component module. It should only be used from a Server Component.', tip: '`' + x[1] + '` is marked `server-only`, and a Client Component imports it, directly or through another file. Keep that import in Server Components, and hand the Client Component only the values it needs, as props.' };
    if ((x = /(Image with src "[^"]*" (?:is missing required "(?:width|height)" property|has both "(?:width|height)" and "fill" properties)[^\n]*)/.exec(m))) return { name: 'Error', line: null, detail: x[1], tip: '`next/image` needs `width` and `height`, the picture’s size in pixels, so that it can keep the space while it loads. If the size isn’t known, use `fill` instead, inside a box with `position: relative`.' };
    if ((x = /Invalid response status code (\d+)/.exec(m))) return { name: 'TypeError', line: null, detail: 'Response constructor: Invalid response status code ' + x[1], tip: 'A ' + x[1] + ' answer can’t carry a body, and `Response.json` always has one. Use `new Response(null, { status: ' + x[1] + ' })`.' };
    if ((x = /hostname "([^"]+)" is not configured under images/.exec(m))) return { name: 'Error', line: null, detail: 'Invalid src prop on `next/image`, hostname "' + x[1] + '" is not configured under images in your `next.config.js`', tip: 'Pictures from another site have to be allowed first. In `next.config.js`, add the host to `images.remotePatterns`, as narrowly as you can.' };
    if (/NEXTROOT/.test(m)) return { name: 'Missing root layout tags', line: null, detail: '', tip: 'The root layout has to return the `<html>` and `<body>` tags, with `{children}` inside the body.' };
    if (/fetch failed/.test(m)) return { name: 'fetch failed', line: null, detail: '', tip: 'Nothing answers at the address being fetched. Check the spelling of the URL.' };
    if (/(#31\b|not valid as a React child)[\s\S]*Promise/.test(m)) return { name: 'React can’t wait for that', line: null, detail: '', tip: 'A component that uses `await` is being drawn somewhere this practice setup can’t wait for it. Keep `async` to pages and layouts, and pass the data down as props.' };
    return friendlyJsx(err, code, line);
  }
  /* Draws a Next app inside a preview frame. Resolves to { ok | err, page, logs, unmount, nav, where, title, api, settled, error }. */
  async function mountNext(frame, code, o) {
    o = o || {};
    const logs = [];
    if (!(await loadReact())) return { err: 'ENGINE', logs: logs };
    const c = compileNext(code);
    if (c.err) return { err: c.err, line: c.line, logs: logs };
    const files = c.files, names = Object.keys(files), mods = {}, timers = [];
    const say = function () { const t = Array.prototype.map.call(arguments, v => typeof v === 'string' ? v : (() => { try { return JSON.stringify(v); } catch (e) { return String(v); } })()).join(' '); logs.push(t); if (o.onLog) o.onLog(t); };
    const isClient = f => /^\s*(?:\/\/[^\n]*\n\s*)*(['"])use client\1/.test(files[f]);
    const isActions = f => /^\s*(?:\/\/[^\n]*\n\s*)*(['"])use server\1/.test(files[f]);   // a "use server" file stays on the server, whoever imports its functions
    const ServerReact = Object.assign({}, React);
    ['useState', 'useEffect', 'useReducer', 'useRef', 'useContext', 'useLayoutEffect', 'useMemo', 'useCallback', 'useActionState', 'useOptimistic'].forEach(h => { ServerReact[h] = () => { throw new Error('NEXTHOOK:' + h); }; });
    // the routes, read from the file names
    const pages = [], apis = [], layouts = {}, loadings = {}, errors = {}, notFounds = {}, metaFiles = {}; let notFoundFile = null;
    const segs = dir => dir.split('/').filter(x => x && !/^\(.*\)$/.test(x));
    names.forEach(f => {
      const m = /^app\/(?:(.*)\/)?(page|layout|route|not-found|loading|error)\.(?:jsx?|tsx?)$/.exec(f); if (!m) return;
      const dir = m[1] || '';
      if (m[2] === 'loading') { loadings[dir] = f; return; }
      if (m[2] === 'error') { errors[dir] = f; return; }
      if (m[2] === 'page') pages.push({ file: f, segs: segs(dir), dir: dir }); else if (m[2] === 'route') apis.push({ file: f, segs: segs(dir), dir: dir });
      else if (m[2] === 'layout') layouts[dir] = f; else { notFounds[dir] = f; if (!dir) notFoundFile = f; }   // notFound() finds the nearest one; an address that matches nothing gets the root's
    });
    names.forEach(f => { const m = /^app\/(robots|sitemap|manifest)\.(?:jsx?|tsx?)$/.exec(f); if (m) metaFiles[{ robots: '/robots.txt', sitemap: '/sitemap.xml', manifest: '/manifest.webmanifest' }[m[1]]] = { file: f, kind: m[1] }; });
    const matchSegs = (pat, parts) => {
      const params = {}; let i = 0;
      for (; i < pat.length; i++) {
        const all = /^\[\.\.\.(\w+)\]$/.exec(pat[i]), one = /^\[(\w+)\]$/.exec(pat[i]);
        if (all) { if (parts.length <= i) return null; params[all[1]] = parts.slice(i).map(decodeURIComponent); return params; }
        if (i >= parts.length) return null;
        if (one) params[one[1]] = decodeURIComponent(parts[i]); else if (pat[i] !== parts[i]) return null;
      }
      return i === parts.length ? params : null;
    };
    const find = (list, path) => {
      const parts = path.split('?')[0].split('#')[0].split('/').filter(Boolean), dyn = r => r.segs.filter(x => x.charAt(0) === '[').length;
      const sorted = list.slice().sort((a, b) => dyn(a) - dyn(b));
      for (let i = 0; i < sorted.length; i++) { const params = matchSegs(sorted[i].segs, parts); if (params) return { r: sorted[i], params: params }; }
      return null;
    };
    // navigation state, and the pieces Next provides
    let cur = '/', curParams = {}, curTitle = '', lastErr = null, pending = Promise.resolve(), alive = true, crashes = 0, root = null, caught = null, stale = false, acting = null;
    const ClientReact = guardReact(React, e => { lastErr = e; if (o.onThrow) o.onThrow(e); });   // Client Components: a handler that throws is reported, not lost
    /* ── Level 3: form state, cookies, proxy.js and the cache ── */
    const jar = Object.assign({}, o.cookies || {}), cache = {}, actBus = [];
    let payload = [], head = [], sentEls = new WeakSet();                          // Level 5: the props each Client Component was sent, and the head's tags, for the page on show
    let inAct = 0, cacheNow = null;
    const cookieStore = () => ({
      get: n => (Object.prototype.hasOwnProperty.call(jar, n) ? { name: n, value: jar[n] } : undefined), has: n => Object.prototype.hasOwnProperty.call(jar, n),
      getAll: () => Object.keys(jar).map(n => ({ name: n, value: jar[n] })), toString: () => Object.keys(jar).map(n => n + '=' + jar[n]).join('; '),
      set: (n, v, opt) => { if (!inAct) throw new Error('NEXTCOOKIE'); if (n && typeof n === 'object') { opt = n; v = n.value; n = n.name; } const val = String(v === undefined || v === null ? '' : v);
        if (val === '' || (opt && typeof opt.maxAge === 'number' && opt.maxAge <= 0)) delete jar[String(n)]; else jar[String(n)] = val; stale = true; },   // an empty value or a maxAge of 0 is the other way to delete one
      delete: n => { if (!inAct) throw new Error('NEXTCOOKIE'); delete jar[n]; stale = true; } });
    const cached = async (name, args, fn) => {
      let key; try { key = name + ':' + JSON.stringify(Array.prototype.slice.call(args)); } catch (e) { return fn(); }
      const hit = cache[key];
      if (hit) { if (hit.old) delete cache[key]; return hit.v; }        // marked by revalidateTag: this reader still gets the kept answer, and the next one gets a fresh one
      const entry = { tags: [], v: undefined, old: false }, prev = cacheNow; cacheNow = entry;
      const run = fn(); cacheNow = prev;                                  // cacheTag and cacheLife are called before the first await, so they have been seen by now
      entry.v = await run; cache[key] = entry; return entry.v;
    };
    const clearTag = (tag, soft) => { Object.keys(cache).forEach(k => { if (cache[k].tags.indexOf(String(tag)) >= 0) { if (soft) cache[k].old = true; else delete cache[k]; } }); stale = true; };
    const FormCtx = React.createContext({ pending: false, data: null, method: null, action: null });
    function SimForm(props) {               // a form with a function for its action: knows when that function is running, for useFormStatus
      const st = React.useState(false), on = React.useRef(true), act = props.__act;
      React.useEffect(() => () => { on.current = false; }, []);
      const rest = Object.assign({}, props); delete rest.__act;
      rest.action = React.useCallback(async fd => { st[1](true); try { return await act(fd); } finally { if (on.current) st[1](false); } }, [act]);
      return React.createElement(FormCtx.Provider, { value: { pending: st[0], data: null, method: st[0] ? 'post' : null, action: st[0] ? act : null } }, React.createElement('form', rest));
    }
    const withForms = RX => { const make = RX.createElement; RX.createElement = function (type, props) { if (type === 'form' && props && typeof props.action === 'function') { const a = Array.prototype.slice.call(arguments); a[0] = SimForm; a[1] = Object.assign({}, props, { __act: props.action }); return make.apply(RX, a); } return make.apply(RX, arguments); }; };
    withForms(ServerReact); withForms(ClientReact);
    /* after(job): work kept until the answer has gone. Here that's once the page has been drawn, or once a Server Function or a Route
       Handler has finished. A page's jobs can't read cookies or headers, as in Next. */
    const afterQ = []; let afterPage = 0;
    const runAfter = async fromPage => {
      const jobs = afterQ.splice(0); if (!jobs.length) return;
      if (fromPage) afterPage++;
      try { for (let i = 0; i < jobs.length; i++) { try { await (typeof jobs[i] === 'function' ? jobs[i]() : jobs[i]); } catch (e) { const f = friendlyNext(errText(e)); say('Error in after(): ' + f.name + '. ' + f.tip); if (o.onThrow) o.onThrow(e); } } }
      finally { if (fromPage) afterPage--; }
    };
    /* React.cache: one answer for each set of arguments, for the length of one request (here, one visit to a page) */
    let reqMemo = new Map();
    ServerReact.cache = fn => function () {
      let key; try { key = JSON.stringify(Array.prototype.slice.call(arguments)); } catch (e) { return fn.apply(this, arguments); }
      let byFn = reqMemo.get(fn); if (!byFn) reqMemo.set(fn, (byFn = new Map()));
      if (!byFn.has(key)) byFn.set(key, fn.apply(this, arguments));
      return byFn.get(key);
    };
    /* use(promise) in a Client Component: wait inside the nearest Suspense, then read the value (or throw the error) */
    ClientReact.use = p => {
      if (!p || typeof p.then !== 'function') throw new Error('use() needs a promise here');
      if (p.__st === 'ok') return p.__v;
      if (p.__st === 'bad') throw p.__e;
      if (!p.__st) { p.__st = 'wait'; p.then(v => { p.__st = 'ok'; p.__v = v; }, e => { p.__st = 'bad'; p.__e = e; }); }
      throw p;
    };
    ServerReact.use = ClientReact.use;
    ClientReact.useActionState = (fn, init) => {
      const st = React.useState(init), busy = React.useState(false), ref = React.useRef(st[0]); ref.current = st[0];
      const run = React.useCallback(async fd => { busy[1](true); try { const r = await fn(ref.current, fd); if (alive) st[1](r); } finally { if (alive) busy[1](false); } }, [fn]);
      return [st[0], run, busy[0]];
    };
    ClientReact.useOptimistic = (base, reduce) => {
      const st = React.useState([]);
      React.useEffect(() => { const off = () => st[1]([]); actBus.push(off); return () => { const i = actBus.indexOf(off); if (i >= 0) actBus.splice(i, 1); }; }, []);
      return [st[0].reduce((acc, x) => (typeof reduce === 'function' ? reduce(acc, x) : x), base), x => st[1](a => a.concat([x]))];
    };
    const domLib = client => ({ __esModule: true, useFormStatus: client ? () => React.useContext(FormCtx) : () => { throw new Error('NEXTHOOK:useFormStatus'); } });
    const proxyFile = names.find(f => /^(?:src\/)?proxy\.(?:jsx?|tsx?)$/.test(f)), oldProxy = names.find(f => /^(?:src\/)?middleware\.(?:jsx?|tsx?)$/.test(f));
    const matcherHit = (mt, pathname) => { try { return new RegExp('^' + String(mt).replace(/\/:\w+\*/g, '(?:/.*)?').replace(/:\w+/g, '[^/]+') + '/?$').test(pathname); } catch (e) { return false; } };
    const runProxy = async path => {
      if (oldProxy && !proxyFile) throw new Error('NEXTMIDDLE');
      if (!proxyFile) return null;
      const pm = load(proxyFile), fn = typeof pm.proxy === 'function' ? pm.proxy : typeof pm.default === 'function' ? pm.default : null, pathname = path.split('?')[0];
      if (!fn) throw new Error('NEXTPROXY');
      if (pm.config && pm.config.matcher && ![].concat(pm.config.matcher).some(mt => matcherHit(mt, pathname))) return null;
      const url = 'http://localhost:3000' + path, res = await fn({ url: url, method: 'GET', headers: new Headers(o.headers || {}), nextUrl: new URL(url), cookies: cookieStore() });
      return res && typeof res.__to === 'string' && res.__to !== path ? res.__to : null;
    };
    const nearest = (map, dir) => { const parts = dir.split('/').filter(Boolean); for (let i = parts.length; i >= 0; i--) { const d = parts.slice(0, i).join('/'); if (map[d]) return map[d]; } return null; };
    const env = o.env || {}, publicEnv = {}; Object.keys(env).forEach(k => { if (/^NEXT_PUBLIC_/.test(k)) publicEnv[k] = env[k]; });
    const hist = [], waited = [];
    const quiet = fn => { const loud = console.error; console.error = function () { }; try { fn(); } finally { console.error = loud; } };
    const Link = props => { const rest = Object.assign({}, props); delete rest.children; delete rest.prefetch; delete rest.replace; delete rest.scroll; rest.href = String(props.href); rest.onClick = e => { e.preventDefault(); if (props.onClick) props.onClick(e); nav(String(props.href)); }; return React.createElement('a', rest, props.children); };
    Link.__nxClient = true; SimForm.__nxClient = true;
    const libs = {
      'next/link': { __esModule: true, default: Link },
      'next/navigation': { __esModule: true, useRouter: () => ({ push: p => { nav(String(p)); }, replace: p => { nav(String(p)); }, back: () => { if (hist.length > 1) { hist.pop(); nav(hist.pop()); } }, refresh: () => { nav(cur); }, prefetch: () => { } }), usePathname: () => cur.split('?')[0], useParams: () => curParams, useSearchParams: () => new URLSearchParams(cur.split('?')[1] || ''), notFound: () => { throw { __nx: 'nf' }; }, redirect: to => { throw { __nx: 'go', to: String(to) }; } },
      'next/server': { __esModule: true, NextResponse: SimResponse, after: job => { afterQ.push(job); } },
      'next/cache': { __esModule: true, revalidatePath: () => { Object.keys(cache).forEach(k => { delete cache[k]; }); stale = true; }, revalidateTag: tag => { clearTag(tag, true); }, updateTag: tag => { if (!inAct) throw new Error('NEXTUPDATETAG'); clearTag(tag, false); },
        refresh: () => { stale = true; }, cacheLife: () => { }, cacheTag: function () { if (!cacheNow) throw new Error('NEXTCACHETAG'); Array.prototype.forEach.call(arguments, t => cacheNow.tags.push(String(t))); } },
      'next/headers': { __esModule: true, cookies: () => { if (cacheNow) throw new Error('NEXTCACHEREQ'); if (afterPage) throw new Error('NEXTAFTERREQ'); return Promise.resolve(cookieStore()); }, headers: () => { if (cacheNow) throw new Error('NEXTCACHEREQ'); if (afterPage) throw new Error('NEXTAFTERREQ'); return Promise.resolve(new Headers(o.headers || {})); } },
      'next/image': { __esModule: true, default: NxImage }
    };
    /* next/image, with the checks Next.js makes in development: a size or fill, an alt, and a host that next.config.js allows. The picture
       itself is a grey stand-in of the right shape, since the preview can't fetch it. */
    let config = null;
    const nextConfig = () => {
      if (config) return config;
      config = {};
      const cf = names.find(f => /^next\.config\.(?:js|ts)$/.test(f));
      if (cf) { const mod = { exports: {} }, it = new Sval({ ecmaVer: 'latest', sandBox: true }); it.import({ module: mod, URL: URL, process: { env: Object.assign({ NODE_ENV: 'development' }, env) } }); it.run(c.js[cf]); config = it.exports.default || (mod.exports && Object.keys(mod.exports).length ? mod.exports : {}); }
      return config;
    };
    function NxImage(props) {
      const src = String(props.src && props.src.src ? props.src.src : props.src || ''), fill = !!props.fill;
      if (fill && props.width) throw new Error('Image with src "' + src + '" has both "width" and "fill" properties. Only one should be used.');
      if (fill && props.height) throw new Error('Image with src "' + src + '" has both "height" and "fill" properties. Only one should be used.');
      if (!fill && props.width === undefined) throw new Error('Image with src "' + src + '" is missing required "width" property.');
      if (!fill && props.height === undefined) throw new Error('Image with src "' + src + '" is missing required "height" property.');
      if (/^https?:\/\//.test(src) && !nxRemoteOk(((nextConfig().images || {}).remotePatterns), src)) throw new Error('Invalid src prop (' + src + ') on `next/image`, hostname "' + new URL(src).hostname + '" is not configured under images in your `next.config.js`\nSee more info: https://nextjs.org/docs/messages/next-image-unconfigured-host');
      if (props.alt === undefined) say('Image is missing required "alt" property. Please add Alternative Text to describe the image for screen readers and search engines.');
      const w = +props.width || 300, h = +props.height || 200, lazy = !props.preload && !props.priority && (props.loading === undefined || props.loading === 'lazy');
      const pic = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><rect width="100%" height="100%" fill="#dfe3ee"/></svg>');
      const style = fill ? { position: 'absolute', height: '100%', width: '100%', inset: 0, objectFit: props.style && props.style.objectFit, color: 'transparent' } : Object.assign({ color: 'transparent', maxWidth: '100%', height: 'auto' }, props.style || {});
      return React.createElement('img', { alt: props.alt, loading: lazy ? 'lazy' : undefined, width: fill ? undefined : props.width, height: fill ? undefined : props.height, decoding: 'async', 'data-nimg': fill ? 'fill' : '1', 'data-src': src, sizes: props.sizes, className: props.className, fetchpriority: props.fetchPriority, style: style, src: pic });
    }
    NxImage.__nxClient = true; NxImage.__nxSim = true;
    const resolveFile = (from, spec) => {
      let base;
      if (spec.slice(0, 2) === '@/') base = spec.slice(2);
      else { const parts = from.split('/').slice(0, -1); spec.split('/').forEach(x => { if (x === '..') parts.pop(); else if (x !== '.' && x !== '') parts.push(x); }); base = parts.join('/'); }
      return [base, base + '.js', base + '.jsx', base + '.ts', base + '.tsx', base + '/index.js', base + '/index.jsx'].find(t => t in files) || null;
    };
    const simFetch = async (input, init) => {
      init = init || {};
      const url = String(input && input.url ? input.url : input), local = url.replace(/^https?:\/\/localhost(:\d+)?/, '');
      if (local.charAt(0) === '/') {
        const mf = metaFiles[local.split('?')[0]];
        if (mf) {                                         // robots.js, sitemap.js and manifest.js answer at the addresses Next gives them
          const mm = load(mf.file); if (typeof mm.default !== 'function') throw new Error('NEXTNOEXPORT:' + mf.file);
          const data = await mm.default();
          return mf.kind === 'robots' ? new SimResponse(nxRobots(data || {}), { headers: { 'content-type': 'text/plain' } }) : mf.kind === 'sitemap' ? new SimResponse(nxSitemap(data || []), { headers: { 'content-type': 'application/xml' } }) : new SimResponse(JSON.stringify(data), { headers: { 'content-type': 'application/manifest+json' } });
        }
        const hit = find(apis, local);
        if (!hit) return new SimResponse('Not found', { status: 404 });
        const method = String(init.method || 'GET').toUpperCase(), hm = load(hit.r.file);
        let fn = hm[method];
        if (typeof fn !== 'function' && method === 'HEAD' && typeof hm.GET === 'function') fn = hm.GET;          // as Next does: HEAD is answered by GET, and OPTIONS lists what the route accepts
        if (typeof fn !== 'function' && method === 'OPTIONS') { const has = ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'PATCH'].filter(k => typeof hm[k] === 'function'); if (has.indexOf('GET') >= 0 && has.indexOf('HEAD') < 0) has.push('HEAD'); return new SimResponse(null, { status: 204, headers: { Allow: ['OPTIONS'].concat(has).sort().join(', ') } }); }
        if (typeof fn !== 'function') return new SimResponse(null, { status: 405 });
        inAct++; let res; try { res = await fn({ url: 'http://localhost:3000' + local, cookies: cookieStore(), method: method, headers: new Headers(init.headers || {}), json: () => Promise.resolve().then(() => JSON.parse(init.body || 'null')), text: () => Promise.resolve(String(init.body || '')), nextUrl: { pathname: local.split('?')[0], searchParams: new URLSearchParams(local.split('?')[1] || '') } }, { params: Promise.resolve(hit.params) }); } finally { inAct--; }
        await runAfter(false);
        return res instanceof SimResponse ? res : SimResponse.json(res);
      }
      if (o.net && Object.prototype.hasOwnProperty.call(o.net, url)) { if (/\/slow\//.test(url)) await new Promise(r => { timers.push(setTimeout(r, o.quick ? 160 : 900)); }); return SimResponse.json(o.net[url]); }
      if (/^https?:\/\/api\.loop\.dev\//.test(url)) return new SimResponse('Not found', { status: 404 });
      throw new TypeError('fetch failed');
    };
    /* A module that a Client Component imports, directly or through others, goes to the browser too, so `import "server-only"` anywhere
       along the way stops the build. The imports are read from the source, as a bundler would. */
    const serverOnly = (f, seen) => {
      if (seen[f]) return null; seen[f] = 1;
      const src = files[f] || '', re = /(?:import\s+(?:[^'"]*?\s+from\s+)?|require\s*\(\s*)['"]([^'"]+)['"]/g; let m;
      while ((m = re.exec(src))) { if (m[1] === 'server-only') return f; if (/^(\.|@\/)/.test(m[1])) { const t = resolveFile(f, m[1]); const bad = t && !isClient(t) && !isActions(t) ? serverOnly(t, seen) : null; if (bad) return bad; } }
      return null;
    };
    /* The browser's fetch: when a Route Handler throws, the server answers 500 and logs the error, as it would on a real server. */
    const clientFetch = async (input, init) => {
      try { return await simFetch(input, init); }
      catch (e) { const url = String(input && input.url ? input.url : input); if (!/^(\/|https?:\/\/localhost)/.test(url)) throw e; say('⨯ ' + errText(e)); return new SimResponse(null, { status: 500 }); }
    };
    const load = f => {
      if (mods[f]) return mods[f];
      const client = isClient(f), it = new Sval({ ecmaVer: 'latest', sandBox: true });
      mods[f] = {};
      it.import({ React: client ? ClientReact : ServerReact, console: { log: say, error: say, warn: say, info: say }, fetch: client ? clientFetch : simFetch, Response: SimResponse, JSON: JSON, Promise: Promise, process: { env: Object.assign({ NODE_ENV: 'development' }, client ? publicEnv : env) }, FormData: FormData, URL: URL, URLSearchParams: URLSearchParams, Headers: Headers, __cached: cached,
        setTimeout: (fn, ms) => { const id = setTimeout(fn, Math.min(+ms || 0, 5000)); timers.push(id); return id; }, clearTimeout: id => clearTimeout(id),
        setInterval: (fn, ms) => { const id = setInterval(fn, Math.max(+ms || 0, 50)); timers.push(id); return id; }, clearInterval: id => clearInterval(id),
        require: spec => {
          if (spec === 'react') return client ? ClientReact : ServerReact;
          if (libs[spec]) return libs[spec];
          if (spec === 'react-dom') return domLib(client);
          if (spec === 'server-only' && client) throw new Error('NEXTSERVERONLY:' + f);
          if (spec === 'server-only' || spec === 'client-only') return {};
          if (/^(\.|@\/)/.test(spec)) { const t = resolveFile(f, spec); if (!t) throw new Error('NEXTMOD:' + spec); if (client && !isActions(t)) { const bad = serverOnly(t, {}); if (bad) throw new Error('NEXTSERVERONLY:' + bad); } return load(t); }
          throw new Error('NEXTMOD:' + spec);
        } });
      it.run(c.js[f]);
      mods[f] = it.exports;
      if (client) Object.keys(it.exports).forEach(k => { if (typeof it.exports[k] === 'function') it.exports[k].__nxClient = true; });
      return mods[f];
    };
    /* ── Level 4: Server Components inside Server Components, and streaming ──
       A Server Component's output is walked before it's drawn: every Server Component in it is called, and awaited if it's async, so the
       page waits for it. A <Suspense> stops the walk. In its place goes a Stream, which shows the fallback at once, walks its own part in
       the background, and swaps it in when it's ready, as Next streams the slow parts of a page. Client Components are left for React to
       draw, but the Server Components handed to them as children are walked too. */
    let streams = 0;
    const serverFn = t => typeof t === 'function' && !t.__nxClient && !(t.prototype && t.prototype.isReactComponent);
    const resolveTree = async node => {
      if (Array.isArray(node)) return Promise.all(node.map(resolveTree));
      if (!React.isValidElement(node)) return node;
      const t = node.type;
      if (t === React.Suspense) return React.createElement(Stream, { key: 'nxs' + (++streams), fallback: node.props.fallback, tree: node.props.children });
      if (serverFn(t)) {
        for (let tries = 0; ; tries++) {           // a component that used use() on a promise not yet settled is tried again once it has
          try { return resolveTree(await t(node.props)); }
          catch (e) { if (!(e && typeof e.then === 'function') || tries > 20) throw e; try { await e; } catch (e2) { } }
        }
      }
      if (typeof t === 'function' && t.__nxClient && !t.__nxSim && !sentEls.has(node)) {   // a Client Component: what it's given is sent to the browser
        sentEls.add(node);
        const sent = {}; Object.keys(node.props).forEach(k => { if (k !== 'children') sent[k] = node.props[k]; });
        let text; try { text = JSON.stringify(sent, (k, v) => typeof v === 'function' ? '$F' : v); } catch (e) { text = '{}'; }
        payload.push({ name: t.displayName || t.name || 'Component', props: text });
      }
      const kids = node.props.children;
      if (kids === undefined || kids === null || typeof kids !== 'object') return node;
      return React.cloneElement(node, { children: await resolveTree(kids) });
    };
    function Stream(props) {
      const st = React.useState(null);
      React.useEffect(() => {
        let on = true;
        resolveTree(props.tree).then(x => { if (on && alive) st[1]({ el: x }); runAfter(true); }, e => { if (on && alive) st[1]({ err: e }); });
        return () => { on = false; };
      }, [props.tree]);
      if (st[0] && st[0].err) throw st[0].err;
      const fb = props.fallback === undefined ? null : props.fallback;
      return st[0] ? React.createElement(React.Suspense, { fallback: fb }, st[0].el) : fb;
    }
    Stream.__nxClient = true; Stream.__nxSim = true; Link.__nxSim = true; SimForm.__nxSim = true;
    const call = async (f, Comp, props) => isClient(f) ? React.createElement(Comp, props) : await resolveTree(await Comp(props));
    const build = async (path, waiting) => {
      const hit = find(pages, path); let el = null, title = '';
      const args = () => ({ params: Promise.resolve(hit ? hit.params : {}), searchParams: Promise.resolve(Object.fromEntries(new URLSearchParams(path.split('?')[1] || ''))) });
      const mds = [];
      const meta = async m => {                           // a title from metadata or generateMetadata; a layout's template wraps the title of what's inside it
        let md = m && m.metadata;
        if (m && typeof m.generateMetadata === 'function') md = await m.generateMetadata(args());
        if (md && typeof md === 'object') mds.unshift(md);
        const t = md && md.title;
        if (t && typeof t === 'object') title = title ? (t.template ? String(t.template).replace('%s', title) : title) : String(t.default || '');
        else if (t && !title) title = String(t);
      };
      try {
        if (!hit) {
          const raw = path.split('?')[0];
          if (!waiting && (metaFiles[raw] || find(apis, path))) {     // an address with a route, but no page: the browser shows what the route answers
            const res = await simFetch(path), body = await res.text();
            return { el: React.createElement('pre', { className: 'nx-raw' }, body), title: raw.split('/').pop(), raw: true };
          }
          throw { __nx: 'nf' };
        }
        curParams = hit.params;
        if (waiting) { const lm0 = load(waiting); if (typeof lm0.default !== 'function') throw new Error('NEXTNOEXPORT:' + waiting); el = await call(waiting, lm0.default, {}); }
        else {
          const mod = load(hit.r.file);
          if (typeof mod.default !== 'function') throw new Error('NEXTNOEXPORT:' + hit.r.file);
          if (mod.dynamicParams === false && typeof mod.generateStaticParams === 'function') {   // only the params generateStaticParams lists; any other is a 404
            const made = nxArr(await mod.generateStaticParams({ params: {} }));
            if (!made.some(p => Object.keys(hit.params).every(k => p && String(p[k]) === String(hit.params[k])))) throw { __nx: 'nf' };
          }
          el = await call(hit.r.file, mod.default, args());
          await meta(mod);
        }
      } catch (e) {
        if (e && e.__nx === 'go') return { go: e.to };
        const ef = hit && !(e && e.__nx) ? nearest(errors, hit.r.dir) : null;
        if (ef) {                                         // error.js catches what the page threw, and shows something calmer in its place
          if (!isClient(ef)) throw new Error('NEXTERRCLIENT:' + ef);
          const em = load(ef); if (typeof em.default !== 'function') throw new Error('NEXTNOEXPORT:' + ef);
          say('Caught by ' + ef + ': ' + ((e && e.message) || e));
          /* As in Next.js 16.3 and later: retry fetches the page again and draws it; reset only clears the boundary and redraws what the
             server already sent, so an error the page threw on the server simply shows again, and nothing here changes. */
          el = React.createElement(em.default, { error: e instanceof Error ? e : new Error(String(e)), retry: () => { nav(cur); }, reset: () => { } }); title = 'Error';
        } else
        if (!(e && e.__nx === 'nf')) throw e; else {
        title = '404: This page could not be found';
        const nff = hit ? nearest(notFounds, hit.r.dir) : notFoundFile;
        if (nff) { const nf = load(nff); if (typeof nf.default !== 'function') throw new Error('NEXTNOEXPORT:' + nff); el = await call(nff, nf.default, {}); }
        else el = React.createElement('div', { className: 'nx-404' }, React.createElement('h1', null, '404'), React.createElement('p', null, 'This page could not be found.'));
        }
      }
      const dirs = [''];
      if (hit) hit.r.dir.split('/').filter(Boolean).reduce((acc, x) => { const d = acc ? acc + '/' + x : x; dirs.push(d); return d; }, '');
      for (let i = dirs.length - 1; i >= 0; i--) {
        const lf = layouts[dirs[i]]; if (!lf) continue;
        const lm = load(lf);
        if (typeof lm.default !== 'function') throw new Error('NEXTNOEXPORT:' + lf);
        el = await call(lf, lm.default, { children: el, params: Promise.resolve(hit ? hit.params : {}) });
        await meta(lm);
      }
      const merged = {}; mds.forEach(md => Object.keys(md).forEach(k => { if (k !== 'title') merged[k] = md[k]; }));   // shallow: a later segment's openGraph replaces the whole of an earlier one
      return { el: el, title: title || 'Next app', head: nxHead(merged, title || 'Next app') };
    };
    // the frame: a browser bar, then the page
    if (frame.__un) frame.__un();
    const fresh = !frame.shadowRoot, shadow = frame.shadowRoot || frame.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<style>' + PV_BASE + JSX_BASE + NX_BASE + (o.css || '') + '</style><div class="nx-bar"><span class="nx-tab"></span><span class="nx-url"></span></div><div class="pv-page"></div>';
    if (fresh) {
      shadow.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a'); if (!a || e.defaultPrevented) return; e.preventDefault(); const h = a.getAttribute('href') || ''; if (h.charAt(0) === '/' && frame.__nav) frame.__nav(h); else toast('Links to other sites are switched off in the preview'); });
      shadow.addEventListener('submit', e => { if (frame.__act) frame.__act(e); }, true);
      shadow.addEventListener('submit', e => { e.preventDefault(); });
    }
    const page = shadow.querySelector('.pv-page'), urlEl = shadow.querySelector('.nx-url'), tabEl = shadow.querySelector('.nx-tab');
    class Boundary extends React.Component {
      constructor(props) { super(props); this.state = { bad: false }; }
      static getDerivedStateFromError() { return { bad: true }; }
      componentDidCatch(e) { caught = e; lastErr = e; crashes++; if (o.onError) o.onError(e); }
      render() { return this.state.bad ? null : this.props.children; }
    }
    root = ReactDOM.createRoot(page);
    function nav(path) {
      pending = pending.then(async () => {
        if (!alive) return;
        reqMemo = new Map(); payload = []; sentEls = new WeakSet();
        let out, hops = 0;
        lastErr = null;
        const show = (el, title) => { urlEl.textContent = 'localhost:3000' + (path === '/' ? '' : path); tabEl.textContent = title; caught = null; quiet(() => { try { ReactDOM.flushSync(() => root.render(React.createElement(Boundary, { key: 'b' + crashes }, el))); } catch (e) { caught = caught || e; lastErr = lastErr || e; } }); };
        const h0 = find(pages, path), lf0 = h0 && !proxyFile ? nearest(loadings, h0.r.dir) : null;
        if (lf0) { try { const w = await build(path, lf0); if (w.el && alive) { show(w.el, 'Loading…'); waited.push(path); await new Promise(r => setTimeout(r, 30)); } } catch (e) { } }
        try { let to, ph = 0; while ((to = await runProxy(path)) && ph++ < 5) path = to; out = await build(path); while (out.go && hops++ < 5) { path = out.go; while ((to = await runProxy(path)) && ph++ < 9) path = to; out = await build(path); } }
        catch (e) { lastErr = e; if (o.onError) o.onError(e); out = { el: null, title: 'Error' }; }
        if (!alive) return;
        cur = path; hist.push(path); curTitle = out.title; head = out.head || [];
        if (/payload/.test(o.show || '')) payload.forEach(x => say('Sent to the browser: <' + x.name + '> ' + x.props));
        if (head.warn) say('⚠ ' + head.warn);           // as the development server warns, once
        if (/head/.test(o.show || '') && !out.raw) say('<head> for ' + path + ':\n' + head.map(nxTagText).join('\n'));
        urlEl.textContent = 'localhost:3000' + (path === '/' ? '' : path); tabEl.textContent = out.title;
        caught = null;
        quiet(() => { try { ReactDOM.flushSync(() => root.render(React.createElement(Boundary, { key: 'b' + crashes }, out.el))); } catch (e) { caught = caught || e; lastErr = lastErr || e; } });
        // as in Next itself, the root layout has to supply the html and body tags
        await runAfter(true);                            // after(): what the page scheduled runs once it has been sent
        if (!lastErr && !out.raw && layouts[''] && !page.querySelector('html body')) { lastErr = new Error('NEXTROOT'); if (o.onError) o.onError(lastErr); }
      });
      return pending;
    }
    frame.__nav = nav;
    const propsOf = el => { const k = el ? Object.keys(el).find(x => x.indexOf('__reactProps$') === 0) : null; return k ? el[k] : null; };
    frame.__act = e => {
      const form = e.target, fp = propsOf(form), bp = propsOf(e.submitter);
      const fn = bp && typeof bp.formAction === 'function' ? bp.formAction : fp && typeof fp.action === 'function' ? fp.action : null;
      if (!fn) {                                          // an ordinary search form: its fields go into the address, and the app moves there
        const act = form.getAttribute('action'), method = (form.getAttribute('method') || 'get').toLowerCase();
        if (act !== null && method === 'get' && (act === '' || act.charAt(0) === '/')) { e.preventDefault(); e.stopPropagation(); const qs = new URLSearchParams(new FormData(form)).toString(); acting = nav((act ? act.split('?')[0] : cur.split('?')[0]) + (qs ? '?' + qs : '')); }
        return;
      }
      e.preventDefault(); e.stopPropagation();
      let data; try { data = new FormData(form, e.submitter || undefined); } catch (e0) { data = new FormData(form); }   // the button that was pressed sends its name and value too
      if (e.submitter && e.submitter.name) data.append(e.submitter.name, e.submitter.value);
      const before = acting;
      acting = (async () => {
        if (before) await before;
        let to = null; stale = false; lastErr = null;
        inAct++;
        try { await fn(data); try { form.reset(); } catch (e2) { } }
        catch (err) { if (err && err.__nx === 'go') to = err.to; else if (err && err.__nx === 'nf') to = '/__missing__'; else { lastErr = err; if (o.onError) o.onError(err); return; } }
        finally { inAct--; }
        await runAfter(false);
        if (to !== null) await nav(to); else if (stale) await nav(cur);     // the page is only drawn again if the function asked for fresh data
        actBus.slice().forEach(f => { try { f(); } catch (e3) { } });       // what useOptimistic was showing in the meantime gives way to the real thing
      })();
    };
    const unmount = () => { alive = false; timers.forEach(id => { clearTimeout(id); clearInterval(id); }); quiet(() => { try { root.unmount(); } catch (e) { } }); if (frame.__un === unmount) { frame.__un = null; frame.__nav = null; frame.__act = null; } };
    frame.__un = unmount;
    await nav(o.path || '/');
    const api = { page: page, logs: logs, unmount: unmount, nav: nav, where: () => cur, title: () => curTitle, api: (path, init) => simFetch(path, init), settled: () => Promise.resolve(acting).then(() => pending), error: () => lastErr, waited: () => waited, cookies: () => Object.assign({}, jar), payload: () => payload.slice(), head: () => head.slice() };
    if (lastErr) return Object.assign(api, { err: errText(lastErr) });
    return Object.assign(api, { ok: true });
  }
  /* Judges a Next task by visiting addresses, pressing links, and calling route handlers. */
  async function checkNext(s, code) {
    let i;
    if (!(await loadReact())) return { ok: false, kind: 'err', res: { err: 'ENGINE' } };
    const asMsg = (e, line) => { const f = friendlyNext(e, code, line); return f.name + (f.line ? ' on line ' + f.line : '') + '. ' + f.tip; };
    const pre = compileNext(code);
    if (pre.err) return { ok: false, kind: 'dom', msg: asMsg(pre.err, pre.line) };
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(code)) return { ok: false, kind: 'dom', msg: s.must[i][1] };
    for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(code)) return { ok: false, kind: 'dom', msg: s.mustNot[i][1] };
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-9999px;top:0;width:320px;visibility:hidden';
    document.body.appendChild(host);
    const wait = ms => new Promise(r => setTimeout(r, ms));
    let fail = '', thrown = null;
    const onErr = ev => { thrown = ev.error || ev.message; if (ev.preventDefault) ev.preventDefault(); };
    window.addEventListener('error', onErr);
    let m = null;
    try {                                                 // whatever happens in here, the listener and the hidden page are cleared away afterwards
    const flow = s.flow || [{ dom: s.dom || [] }], skip = flow[0] && flow[0].go && !flow[0].during ? 1 : 0, first = skip ? flow[0].go : '/';
    m = await mountNext(host, code, { css: s.css, net: s.net, env: s.env, cookies: s.cookies, headers: s.headers, path: first, quick: true });
    if (m.err === 'ENGINE') return { ok: false, kind: 'err', res: { err: 'ENGINE' } };
    if (m.err) fail = asMsg(m.err, m.line);
    for (i = skip; i < flow.length && !fail; i++) {
      const st = flow[i];
      if (st.dom) fail = domFail(m.page, st.dom);
      else if (st.go && st.during) { const pn = m.nav(st.go); await wait(90); fail = domFail(m.page, st.during); await pn; await wait(25); }
      else if (st.go) { await m.nav(st.go); await wait(25); }
      else if (st.wait) await wait(st.wait);
      else if (st.click) { const b = st.nth ? m.page.querySelectorAll(st.click)[st.nth] : m.page.querySelector(st.click); if (!b) fail = st.msg || 'There should be something to press here.'; else if (st.during) { b.click(); await wait(st.after || 70); fail = domFail(m.page, st.during); await m.settled(); await wait(25); } else { b.click(); await wait(25); await m.settled(); await wait(25); } }
      else if (st.type) {
        const box = m.page.querySelector(st.type[0]);
        if (!box) fail = st.msg || 'There should be a box to type in.';
        else { Object.getOwnPropertyDescriptor(box.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(box, st.type[1]); box.dispatchEvent(new Event('input', { bubbles: true })); await wait(25); }
      }
      else if (st.cookie) { const jar = m.cookies ? m.cookies() : {}, has = Object.prototype.hasOwnProperty.call(jar, st.cookie[0]), want = st.cookie[1]; if (want === null ? has : !has || (want !== true && jar[st.cookie[0]] !== String(want))) fail = st.msg || (want === null ? 'The `' + st.cookie[0] + '` cookie should be gone by now.' : 'There should be a cookie called `' + st.cookie[0] + '` by now.'); }
      else if (st.url) { if (m.where().split('?')[0] !== st.url) fail = st.msg || 'That should lead to ' + st.url + ', and it led to ' + m.where() + '.'; }
      else if (st.title) { if (m.title().trim().toLowerCase() !== st.title.toLowerCase() && !(st.title === '404' && /^404/.test(m.title()))) fail = st.msg || 'The page’s title should be ' + st.title + '.'; }
      else if (st.api) {
        // { api, method, body (sent as JSON) or raw (sent as it is), headers, status, json, text, header: { name: value or /pattern/ or null } }
        let res = null, data, bad = '', body = '';
        try { res = await m.api(st.api, { method: st.method || 'GET', headers: st.headers, body: st.raw !== undefined ? st.raw : st.body === undefined ? undefined : JSON.stringify(st.body) }); body = await res.text(); if ('json' in st) data = JSON.parse(body); } catch (e) { bad = errText(e); }
        const hd = st.header || {}, hbad = Object.keys(hd).find(k => { const v = res && res.headers.get(k); return hd[k] === null ? v !== null : v === null || !(typeof hd[k] === 'string' ? v === hd[k] : hd[k].test(v)); });
        if (bad && !res) fail = asMsg(bad) + (st.msg ? ' ' + st.msg : '');      // the handler threw: say what went wrong, then what was wanted
        else if (res.status !== (st.status || 200)) fail = st.msg || (res.status === 404 ? 'Nothing answers at ' + st.api + ' yet. It needs a `route.js` file in the matching folder.' : res.status === 405 ? 'The route exists, but doesn’t export a function called ' + (st.method || 'GET') + '.' : 'The route answered with status ' + res.status + '.');
        else if ('json' in st && (bad || JSON.stringify(data) !== JSON.stringify(st.json))) fail = st.msg || 'The route should answer with ' + JSON.stringify(st.json) + '.';
        else if (st.text !== undefined && (typeof st.text === 'string' ? body !== st.text : !st.text.test(body))) fail = st.msg || 'The answer’s text isn’t what it should be.';
        else if (hbad) fail = st.hmsg || st.msg || 'The answer should have the header ' + hbad + '.';
      }
      else if (st.payload) {                              // { payload: /pattern/, none: true }: what was sent to the browser for the Client Components
        const sent = (m.payload ? m.payload() : []).map(x => '<' + x.name + '> ' + x.props).join('\n'), hit = st.payload.test(sent);
        if (st.none ? hit : !hit) fail = st.msg || 'That isn’t what the browser should be sent.';
      }
      else if (st.head) {                                 // { head: [dom rules] }: the tags in the page’s head
        const hel = document.createElement('div');
        (m.head ? m.head() : []).forEach(t => { const e = document.createElement(t.tag === 'title' ? 'x-title' : t.tag); Object.keys(t.attrs).forEach(k => { if (k === 'text') e.textContent = t.attrs[k]; else e.setAttribute(k, t.attrs[k]); }); hel.appendChild(e); });
        fail = domFail(hel, st.head);
      }
      if (!fail && m.error && m.error()) fail = asMsg(errText(m.error()));
      if (!fail && thrown) fail = asMsg(errText(thrown));
    }
    return fail ? { ok: false, kind: 'dom', msg: fail } : { ok: true };
    } catch (e) { return { ok: false, kind: 'dom', msg: 'That couldn’t be checked: ' + errText(e) + '. Press Check to try again.' }; }
    finally { window.removeEventListener('error', onErr); if (m && m.unmount) { try { m.unmount(); } catch (e) { /* already gone */ } } host.remove(); }
  }
  const isRx = lang => lang === 'jsx' || lang === 'next';
  /* The checklist shared by page tasks and React tasks. Returns the first failing rule's message, or ''. */
  function domFail(page, rules) {
    const text = e => e.textContent.replace(/\s+/g, ' ').trim();
    const same = (el, prop, val, want) => {
      const probe = document.createElement('x-probe');
      probe.style.display = 'block'; if (/^border.*width$/.test(prop)) probe.style.borderStyle = 'solid';
      page.appendChild(probe); probe.style.setProperty(prop, val);
      const a = getComputedStyle(probe).getPropertyValue(prop), b = getComputedStyle(el).getPropertyValue(prop);
      probe.remove();
      return (a === b) === want;
    };
    const attrOk = (el, k, want) => {
      const v = k === 'value' && 'value' in el ? el.value : el.getAttribute(el.tagName === 'IMG' && k === 'src' && el.hasAttribute('data-src') ? 'data-src' : k);
      return v !== null && (typeof want === 'string' ? String(v).trim() === want : want.test(v));
    };
    let fail = '';
    (rules || []).some(r => {
      let els = [];
      try { els = r.sel === 'body' ? [page] : Array.prototype.slice.call(page.querySelectorAll(r.sel)); } catch (e) { }
      if (r.text !== undefined) els = els.filter(e => typeof r.text === 'string' ? text(e).toLowerCase() === r.text.toLowerCase() : r.text.test(text(e)));
      if (r.attr) els = els.filter(e => Object.keys(r.attr).every(k => attrOk(e, k, r.attr[k])));
      ['name', 'described'].forEach(k => { if (r[k] !== undefined) els = els.filter(e => { const t = a11yText(e, k); return typeof r[k] === 'string' ? t.toLowerCase() === r[k].toLowerCase() : r[k].test(t); }); });   // what a screen reader says it is, and what it adds
      if (r.fills) els = els.filter(e => { const c = page.querySelector(r.fills); if (!c) return false; const cs = getComputedStyle(c); return e.getBoundingClientRect().width >= c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2; });
      if (r.css) els = els.filter(e => Object.keys(r.css).every(k => same(e, k, r.css[k], true)));
      if (r.cssNot) els = els.filter(e => Object.keys(r.cssNot).every(k => same(e, k, r.cssNot[k], false)));
      const ok = r.count !== undefined ? els.length === r.count : els.length >= 1;
      if (!ok) fail = r.msg;
      return !ok;
    });
    return fail;
  }
  function checkHtml(s, code) {
    let i;
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(code)) return { ok: false, kind: 'dom', msg: s.must[i][1] };
    for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(code)) return { ok: false, kind: 'dom', msg: s.mustNot[i][1] };
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-9999px;top:0;width:320px;visibility:hidden';
    document.body.appendChild(host);
    const fail = domFail(renderPage(host, code).page, s.dom);
    host.remove();
    return fail ? { ok: false, kind: 'dom', msg: fail } : { ok: true };
  }
