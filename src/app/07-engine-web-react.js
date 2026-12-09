  /* ───────── web pages: render the learner's HTML and CSS safely, and judge what it produces ───────── */
  const PV_BASE = ':host{display:block}.pv-page{all:initial;display:block;contain:paint;isolation:isolate;position:relative;box-sizing:border-box;min-height:60px;padding:10px 12px;background:#fff;color:#000;font:16px/1.35 "Times New Roman",Times,serif;overflow-wrap:break-word;overflow:auto}.pv-page img{max-width:100%}';
  const IMG = { cat: '🐱', dog: '🐶', sun: '☀️', tree: '🌳', star: '⭐' };
  const emojiSvg = e => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 100 100"><text x="50" y="54" font-size="78" text-anchor="middle" dominant-baseline="middle">' + e + '</text></svg>');
  function buildPage(code) {
    const doc = new DOMParser().parseFromString(String(code), 'text/html');
    $$('script, iframe, object, embed, link, meta, base', doc).forEach(n => n.remove());
    $$('*', doc).forEach(el => Array.prototype.slice.call(el.attributes).forEach(a => { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) el.removeAttribute(a.name); }));
    $$('img', doc).forEach(im => {
      const src = im.getAttribute('src') || '', known = IMG[src.replace(/\.\w+$/, '').toLowerCase()];
      im.setAttribute('data-src', src); im.setAttribute('src', emojiSvg(known || '🖼️'));
    });
    const css = $$('style', doc).map(st => st.textContent).join('\n').replace(/(^|[\s,{}>+~])(?:body|html)(?=[\s,{.:#\[>+~]|$)/g, '$1.pv-page').replace(/:root\b/g, '.pv-page');
    $$('style', doc).forEach(n => n.remove());
    return { css: css, body: doc.body.innerHTML, title: doc.title };
  }
  function renderPage(host, code) {
    const fresh = !host.shadowRoot, root = host.shadowRoot || host.attachShadow({ mode: 'open' }), pg = buildPage(code);
    root.innerHTML = '<style>' + PV_BASE + '\n' + pg.css + '</style><div class="pv-page">' + pg.body + '</div>';
    if (fresh) {
      root.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a'); if (a) { e.preventDefault(); toast('Links are switched off in the preview'); } });
      root.addEventListener('submit', e => e.preventDefault(), true);
    }
    return { page: root.querySelector('.pv-page'), title: pg.title };
  }
  /* A task lists what the finished page must contain. The first rule that fails supplies the feedback. */
  /* ── React: real components, compiled in the page and run by the same safe interpreter as the JavaScript course ── */
  const JSX_BASE = '.pv-page{font:16px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif}.pv-page button{font:inherit;padding:6px 12px;margin:2px 4px 2px 0;border-radius:8px;border:1px solid #8a8a8a;background:#f2f2f2;color:#111}.pv-page input,.pv-page select{font:inherit;padding:6px 8px;margin:2px 4px 2px 0}.pv-page ul{padding-left:22px}.pv-page .vt ul{list-style:none;padding-left:0;margin:0 0 6px}.vt li{margin:2px 0}.vt-pass{color:#1b7a3a}.vt-fail{color:#b3261e}.vt-msg{white-space:pre-wrap;font:12px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#6b1d17;margin:2px 0 6px 16px}.vt-sum{font-weight:600;margin:4px 0 0;white-space:pre}';
  let reactLoad = null;
  function loadReact() {
    if (window.React && window.ReactDOM && window.Babel) return Promise.resolve(true);
    return reactLoad || (reactLoad = (async () => {
      const urls = typeof LOOP_REACT_URLS !== 'undefined' ? LOOP_REACT_URLS : [];
      for (let i = 0; i < urls.length; i++) { if (!(await refetch(urls[i]))) { reactLoad = null; return false; } }
      const ok = !!(window.React && window.ReactDOM && window.Babel && window.Sval);
      if (!ok) reactLoad = null;
      return ok;
    })());
  }
  const errText = e => e && e.name && e.message !== undefined ? e.name + ': ' + e.message : String(e);
  /* When an error boundary in the learner's code catches an error, React still reports it by passing the error alone to console.error. The
     app never calls console.error itself, so while a learner's components are on screen that report goes to the preview's console, where a
     browser's developer tools would show it. */
  let rxSay = null;
  (function () {
    const real = console.error;
    console.error = function (e) {
      if (rxSay && arguments.length === 1 && e && typeof e === 'object' && typeof e.message === 'string' && 'stack' in e) { rxSay(errText(e)); return; }
      return real.apply(console, arguments);
    };
  })();
  function compileJsx(code) {
    try { return { js: Babel.transform(code, { presets: [['react', { runtime: 'classic' }]], plugins: ['transform-modules-commonjs'], filename: 'App.jsx', retainLines: true, compact: false }).code }; }
    catch (e) {
      const m = String((e && e.message) || e), pos = /\((\d+):(\d+)\)/.exec(m);
      return { err: 'SyntaxError: ' + m.split('\n')[0].replace(/^\/?App\.jsx:\s*/, '').replace(/\s*\(\d+:\d+\)\s*$/, ''), line: pos ? +pos[1] : null };
    }
  }
  function friendlyJsx(err, code, line) {
    const m = String(err); let x;
    if (m === 'ENGINE') return { name: 'React didn’t load', line: null, detail: '', tip: 'The tools that run React couldn’t be downloaded. Check your connection, then press Run again.' };
    if (m === 'NOAPP') return { name: 'Nothing to show', line: null, detail: '', tip: 'There’s no component called App. Write `export default function App() { … }` and return some JSX from it.' };
    if (/^SyntaxError/.test(m)) {
      const tip = /Unterminated JSX/.test(m) ? 'A tag was opened and never closed. Check that every opening tag has its closing partner.'
        : /Adjacent JSX elements/.test(m) ? 'A component can return only one element. Wrap them in a `<div>`, or in an empty pair, `<>` and `</>`.'
        : (x = /closing tag for <([\w.]*)>/.exec(m)) ? 'The closing tag doesn’t match `<' + x[1] + '>`. Tags have to close in the reverse of the order they opened.'
        : /Unterminated string/.test(m) ? 'A piece of text is missing its closing quote.'
        : 'React couldn’t read the code at this point. Look for a missing bracket, curly bracket, quote or closing tag just before it.';
      return { name: 'SyntaxError', line: line || null, detail: m.replace(/^SyntaxError:\s*/, ''), tip: tip };
    }
    if (/#301\b|Too many re-renders/.test(m)) return { name: 'Too many re-renders', line: null, detail: '', tip: 'The component changes its own state while it’s being drawn, so it never finishes. Change state inside an event handler such as `onClick`, not in the body of the component.' };
    if (/#31\b|not valid as a React child/.test(m)) return { name: 'React can’t show that', line: null, detail: '', tip: 'A whole object was put between curly brackets. Show one of its values instead, such as `{user.name}`.' };
    if (/#130\b|Element type is invalid/.test(m)) return { name: 'Unknown component', line: null, detail: '', tip: 'A tag names a component that doesn’t exist. Component names start with a capital letter, and have to be defined before they’re used.' };
    if (/Assignment to constant/.test(m) && /useState\s*\(/.test(String(code || ''))) return { name: 'TypeError', line: null, detail: 'A constant was given a new value', tip: 'If that was a piece of state, it can’t be changed by assigning to it. Call its setter, such as `setCount(count + 1)`, and React draws the page again.' };
    if ((x = /(use[A-Z]\w*) is not defined/.exec(m))) return { name: 'ReferenceError', line: null, detail: x[1] + ' is not defined', tip: /^use(State|Effect|Ref|Reducer|Context|Memo|Callback|LayoutEffect|Id|Transition|DeferredValue|SyncExternalStore)$/.test(x[1]) ? '`' + x[1] + '` has to be imported. Add it to the import on the first line: `import { ' + x[1] + ' } from \'react\';`.' : 'There’s no function called `' + x[1] + '` yet. A hook of your own has to be written, above the component that uses it.' };
    if ((x = /(createContext|memo|Fragment|Component|Suspense|lazy|startTransition) is not defined/.exec(m))) return { name: 'ReferenceError', line: null, detail: x[1] + ' is not defined', tip: '`' + x[1] + '` has to be imported. Add it to the import on the first line: `import { ' + x[1] + ' } from \'react\';`.' };
    if ((x = /\b(test|it|describe|expect|vi) is not defined/.exec(m))) return { name: 'ReferenceError', line: null, detail: x[1] + ' is not defined', tip: '`' + x[1] + '` comes from the test runner. Import it: `import { test, expect } from \'vitest\';`, with `' + x[1] + '` in the list.' };
    if ((x = /\b(renderHook|act) is not defined/.exec(m))) return { name: 'ReferenceError', line: null, detail: x[1] + ' is not defined', tip: '`' + x[1] + '` comes from React Testing Library. Import it: `import { renderHook, act } from \'@testing-library/react\';`.' };
    return K.friendly('js', err, code);
  }
  /* Draws a component inside a preview frame. Resolves to { ok, page, logs, unmount } or { err, line, logs }. */
  async function mountJsx(frame, code, o) {
    o = o || {};
    const logs = [];
    if (!(await loadReact())) return { err: 'ENGINE', logs: logs };
    // a check can add tests of its own after the learner's (o.probe). They run like any other, and are reported apart from the learner's.
    const c = compileJsx(o.probe ? code + '\n;__vtProbe();\n{ const { test, it, describe, expect, vi, renderHook, act } = __vt;\n' + o.probe + '\n}' : code);
    if (c.err) return { err: c.err, line: c.line, logs: logs };
    const say = function () { const t = Array.prototype.map.call(arguments, v => typeof v === 'string' ? v : (() => { try { return JSON.stringify(v); } catch (e) { return String(v); } })()).join(' '); logs.push(t); if (o.onLog) o.onLog(t); };
    const timers = [];
    let App = null, results = null;
    const kit = testKit(timers);
    try {
      const RX = guardReact(React, e => { frame.__thrown = e; if (o.onThrow) o.onThrow(e); });
      const it = new Sval({ ecmaVer: 'latest', sandBox: true }), mods = Object.assign({ react: RX, 'react-dom': ReactDOM, 'react-dom/client': ReactDOM }, kit.mods);
      const store = frame.__store || (frame.__store = {});
      /* A pretend network: the addresses a step lists answer with data, after a short wait. A key is an address, or a method and an address
         ("POST https://…"), and one ending in "?" stands for that address with any query. An answer is data, or { $: status, body, wait } to
         choose the status and the delay ($: 0 is a dead connection), or a function of the request that returns either. Every request is noted,
         so that a check can ask what was sent. */
      const calls = frame.__calls = [];
      const jsxFetch = async (input, init) => {
        init = init || {};
        const url = String(input && input.url ? input.url : input), method = String(init.method || (input && input.method) || 'GET').toUpperCase();
        const net = o.net || {}, bare = url.split('?')[0], key = [method + ' ' + url, method + ' ' + bare + '?', url, bare + '?'].find(k => Object.prototype.hasOwnProperty.call(net, k));
        let body = null; if (typeof init.body === 'string') { try { body = JSON.parse(init.body); } catch (e) { body = init.body; } }
        const n = calls.filter(c => c.key === key).length;
        calls.push({ method: method, url: url, key: key, body: init.body === undefined || init.body === null ? '' : String(init.body) });
        let ans = key ? net[key] : undefined;
        if (typeof ans === 'function') ans = ans({ method: method, url: url, query: Object.fromEntries(new URLSearchParams(url.split('?')[1] || '')), body: body, n: n });
        const rep = ans && typeof ans === 'object' && typeof ans.$ === 'number' ? ans : null, sig = init.signal;
        const gone = () => new DOMException('The request was cancelled', 'AbortError');
        if (sig && sig.aborted) throw gone();
        await new Promise((res, rej) => { const id = setTimeout(res, rep && rep.wait ? Math.min(+rep.wait || 0, 3000) : 40); timers.push(id); if (sig) sig.addEventListener('abort', () => { clearTimeout(id); rej(gone()); }); });
        if (rep) { if (rep.$ === 0) throw new TypeError('Failed to fetch'); if ([204, 205, 304].indexOf(rep.$) >= 0) return new SimResponse(null, { status: rep.$ }); return SimResponse.json(rep.body === undefined ? null : rep.body, { status: rep.$ }); }
        if (key) return SimResponse.json(ans);
        if (/^https?:\/\/api\.loop\.dev\//.test(url)) return new SimResponse('Not found', { status: 404 });
        throw new TypeError('Failed to fetch');
      };
      it.import({ React: RX, console: { log: say, error: say, warn: say, info: say }, fetch: jsxFetch, JSON: JSON, Promise: Promise,
        localStorage: { getItem: k => Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null, setItem: (k, v) => { store[String(k)] = String(v); }, removeItem: k => { delete store[k]; }, clear: () => { Object.keys(store).forEach(k => delete store[k]); } },
        require: n => { if (!mods[n]) throw new Error('There’s no module called ' + n + ' here'); return mods[n]; },
        setTimeout: kit.timer((f, ms) => { const id = setTimeout(f, Math.min(+ms || 0, 5000)); timers.push(id); return id; }), clearTimeout: kit.unTimer(id => clearTimeout(id)),
        setInterval: kit.timer((f, ms) => { const id = setInterval(f, Math.max(+ms || 0, 50)); timers.push(id); return id; }, true), clearInterval: kit.unTimer(id => clearInterval(id)),
        __vt: kit.all, __vtProbe: kit.probe });
      it.run(c.js + '\n;exports.__App = typeof App !== "undefined" ? App : undefined;');
      App = it.exports.default || it.exports.__App;
      if (kit.tests.length) results = await kit.run();
    } catch (e) { return { err: errText(e), logs: logs }; }
    frame.__tests = results ? results.filter(r => !r.hidden) : null; frame.__probe = results ? results.filter(r => r.hidden) : null;
    if (typeof App !== 'function' && !(results && results.length)) return { err: 'NOAPP', logs: logs };
    if (frame.__un) frame.__un();
    const fresh = !frame.shadowRoot, shadow = frame.shadowRoot || frame.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<style>' + PV_BASE + JSX_BASE + (o.css || '') + '</style><div class="pv-page"></div>';
    if (fresh) shadow.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a'); if (a) { e.preventDefault(); toast('Links are switched off in the preview'); } });
    if (fresh) shadow.addEventListener('submit', e => { e.preventDefault(); });   // a form in the preview must never reload the app
    const page = shadow.querySelector('.pv-page');
    let caught = null;
    class Boundary extends React.Component {
      constructor(props) { super(props); this.state = { bad: false }; }
      static getDerivedStateFromError() { return { bad: true }; }
      componentDidCatch(e) { caught = e; if (o.onError) o.onError(e); }
      render() { return this.state.bad ? null : this.props.children; }
    }
    const root = ReactDOM.createRoot(page), loud = console.error;
    console.error = function () { };
    const mine = results ? results.filter(r => !r.hidden) : [];
    const tree = !results ? React.createElement(Boundary, null, React.createElement(App))
      : React.createElement(React.Fragment, null, typeof App === 'function' ? React.createElement(Boundary, null, React.createElement(App)) : null, mine.length ? React.createElement(VtReport, { results: mine }) : null);
    try { ReactDOM.flushSync(() => root.render(tree)); }
    catch (e) { caught = caught || e; }
    finally { console.error = loud; }
    rxSay = say;
    const unmount = () => { if (rxSay === say) rxSay = null; timers.forEach(id => { clearTimeout(id); clearInterval(id); }); const q = console.error; console.error = function () { }; try { root.unmount(); } catch (e) { } console.error = q; if (frame.__un === unmount) frame.__un = null; };
    frame.__un = unmount;
    if (caught) return { err: errText(caught), logs: logs, page: page, unmount: unmount };
    return { ok: true, page: page, logs: logs, unmount: unmount };
  }
  /* Learner code gets React through this. An error thrown inside an event handler would otherwise surface as a bare "Script error.", with
     nothing to explain. Here it is caught where the handler is called, handed to `seen`, and goes no further. */
  function guardReact(base, seen) {
    const guard = f => f.__g || (f.__g = function () { try { return f.apply(this, arguments); } catch (e) { seen(e); } });
    const RX = Object.assign(Object.create(base), base);   // own copies, so that `import React, { … }` finds them too
    RX.createElement = function (type, props) {
      if (props && typeof type === 'string') {
        let p = null;
        for (const k in props) if (/^on[A-Z]/.test(k) && typeof props[k] === 'function') { p = p || Object.assign({}, props); p[k] = guard(props[k]); }
        if (p) { const a = Array.prototype.slice.call(arguments); a[1] = p; return base.createElement.apply(base, a); }
      }
      return base.createElement.apply(base, arguments);
    };
    return RX;
  }
  /* ── Level 5: tests, as Vitest and React Testing Library run them ──
     A file can hold tests: `test`, `describe`, `expect` and `vi` from 'vitest', and `renderHook` and `act` from '@testing-library/react'.
     They run one after another before the page is drawn, and the preview shows the runner's report, with the first line of each failure
     as Vitest prints it. vi.useFakeTimers() fakes only the timers the file itself starts; React's own scheduling is left alone. */
  function vtShow(value, o) {                            // loupe, which Vitest uses for its messages: [ 1, 2 ], { a: 'x' }, +0, [Function inc], …(3)
    o = o || { truncate: 40, seen: [] };
    const cut = (s, n) => s.length > n && s.length > 1 ? (1 > n ? '…' : s.slice(0, Math.max(0, n - 1)) + '…') : s;
    const list = (items, each) => {
      if (!items.length) return '';
      const orig = o.truncate; let out = '', peek = '', tr = '';
      for (let i = 0; i < items.length; i++) {
        const last = i + 1 === items.length, second = i + 2 === items.length;
        tr = '…(' + (items.length - i) + ')';
        o.truncate = orig - out.length - (last ? 0 : 2);
        const s = peek || each(items[i]) + (last ? '' : ', ');
        const next = out.length + s.length, trl = next + tr.length;
        if (last && next > orig && out.length + tr.length <= orig) break;
        if (!last && !second && trl > orig) break;
        peek = last ? '' : each(items[i + 1]) + (second ? '' : ', ');
        if (!last && second && trl > orig && next + peek.length > orig) break;
        out += s;
        if (!last && !second && next + peek.length >= orig) { tr = '…(' + (items.length - i - 1) + ')'; break; }
        tr = '';
      }
      return out + tr;
    };
    const prop = kv => { o.truncate -= 2; const k = /^[a-zA-Z_][a-zA-Z_0-9]*$/.test(kv[0]) ? kv[0] : JSON.stringify(kv[0]).replace(/'/g, '\\\'').replace(/\\"/g, '"').replace(/(^"|"$)/g, '\''); o.truncate -= k.length; return k + ': ' + vtShow(kv[1], o); };
    if (value === null) return 'null';
    if (value === undefined) return 'undefined';
    if (typeof value === 'number') return isNaN(value) ? 'NaN' : value === Infinity ? 'Infinity' : value === -Infinity ? '-Infinity' : value === 0 ? (1 / value === Infinity ? '+0' : '-0') : cut(String(value), o.truncate);
    if (typeof value === 'string') return '\'' + cut(value.replace(/['\\\n\t\r\b\f]/g, c => ({ '\'': '\\\'', '\\': '\\\\', '\n': '\\n', '\t': '\\t', '\r': '\\r', '\b': '\\b', '\f': '\\f' })[c]), o.truncate - 2) + '\'';
    if (typeof value === 'boolean') return String(value);
    if (typeof value === 'function') return value.name ? '[Function ' + cut(value.name, o.truncate - 11) + ']' : '[Function]';
    if (Array.isArray(value)) { if (!value.length) return '[]'; o.truncate -= 4; return '[ ' + list(value, v => vtShow(v, o)) + ' ]'; }
    if (typeof value === 'object') {
      const keys = Object.getOwnPropertyNames(value); if (!keys.length) return '{}';
      if (o.seen.indexOf(value) >= 0) return '[Circular]';
      o.truncate -= 4; o.seen.push(value);
      const s = list(keys.map(k => [k, value[k]]), prop); o.seen.pop();
      return '{ ' + s + ' }';
    }
    return String(value);
  }
  function vtEqual(a, b) {                               // toEqual: the same shape and values, ignoring properties that are undefined
    if (Object.is(a, b)) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
    if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => vtEqual(x, b[i]));
    const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
    return ka.length === kb.length && ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && vtEqual(a[k], b[k]));
  }
  function testKit(timers) {
    const tests = [], roots = [], fk = { on: false, now: 0, id: 1e9, q: [] };
    let group = '', hidden = false;
    const AE = msg => { const e = new Error(msg); e.name = 'AssertionError'; return e; };
    const show = v => vtShow(v);
    const spyName = f => '"' + (f.__vtName || 'vi.fn()') + '"';
    const expect = got => {
      const make = neg => {
        const need = (ok, yes, no) => { if (ok === neg) throw AE(neg ? no : yes); };
        const calls = () => { if (!got || !got.mock) throw new TypeError(show(got) + ' is not a spy or a call to a spy!'); return got.mock.calls; };
        return {
          toBe: w => need(Object.is(got, w), 'expected ' + show(got) + ' to be ' + show(w) + ' // Object.is equality', 'expected ' + show(got) + ' not to be ' + show(w) + ' // Object.is equality'),
          toEqual: w => need(vtEqual(got, w), 'expected ' + show(got) + ' to deeply equal ' + show(w), 'expected ' + show(got) + ' to not deeply equal ' + show(w)),
          toStrictEqual: w => need(vtEqual(got, w), 'expected ' + show(got) + ' to strictly equal ' + show(w), 'expected ' + show(got) + ' to not strictly equal ' + show(w)),
          toHaveLength: n => need(got !== null && got !== undefined && got.length === n, 'expected ' + show(got) + ' to have a length of ' + n + ' but got ' + (got && got.length), 'expected ' + show(got) + ' to not have a length of ' + n),
          toContain: x => { const str = typeof got === 'string'; need(!!got && got.indexOf(x) >= 0, 'expected ' + show(got) + ' to ' + (str ? 'contain ' : 'include ') + show(x), 'expected ' + show(got) + ' to not ' + (str ? 'contain ' : 'include ') + show(x)); },
          toMatch: re => need(typeof re === 'string' ? String(got).indexOf(re) >= 0 : re.test(String(got)), 'expected ' + show(got) + ' to match ' + (typeof re === 'string' ? show(re) : String(re)), 'expected ' + show(got) + ' not to match ' + (typeof re === 'string' ? show(re) : String(re))),
          toBeNull: () => need(got === null, 'expected ' + show(got) + ' to be null', 'expected ' + show(got) + ' not to be null'),
          toBeUndefined: () => need(got === undefined, 'expected ' + show(got) + ' to be undefined', 'expected ' + show(got) + ' not to be undefined'),
          toBeDefined: () => need(got !== undefined, 'expected ' + show(got) + ' to be defined', 'expected ' + show(got) + ' to be undefined'),
          toBeTruthy: () => need(!!got, 'expected ' + show(got) + ' to be truthy', 'expected ' + show(got) + ' to not be truthy'),
          toBeFalsy: () => need(!got, 'expected ' + show(got) + ' to be falsy', 'expected ' + show(got) + ' to not be falsy'),
          toBeGreaterThan: n => need(got > n, 'expected ' + show(got) + ' to be greater than ' + show(n), 'expected ' + show(got) + ' to be not greater than ' + show(n)),
          toBeLessThan: n => need(got < n, 'expected ' + show(got) + ' to be less than ' + show(n), 'expected ' + show(got) + ' to be not less than ' + show(n)),
          toBeGreaterThanOrEqual: n => need(got >= n, 'expected ' + show(got) + ' to be greater than or equal to ' + show(n), 'expected ' + show(got) + ' to be not greater than or equal to ' + show(n)),
          toBeLessThanOrEqual: n => need(got <= n, 'expected ' + show(got) + ' to be less than or equal to ' + show(n), 'expected ' + show(got) + ' to be not less than or equal to ' + show(n)),
          toThrow: want => {
            let err = null, threw = false; try { got(); } catch (e) { threw = true; err = e; }
            const em = err && err.message !== undefined ? String(err.message) : String(err);
            if (want === undefined) need(threw, 'expected [Function] to throw an error', 'expected [Function] to not throw an error but \'' + (err && err.name ? err.name + ': ' + em : em) + '\' was thrown');
            else need(threw && (typeof want === 'string' ? em.indexOf(want) >= 0 : want.test(em)), threw ? 'expected [Function] to throw error ' + (typeof want === 'string' ? 'including ' + show(want) : 'matching ' + String(want)) + ' but got ' + show(em) : 'expected [Function] to throw an error', 'expected [Function] to not throw error ' + (typeof want === 'string' ? 'including ' + show(want) : 'matching ' + String(want)));
          },
          toHaveBeenCalled: () => { const n = calls().length; need(n > 0, 'expected ' + spyName(got) + ' to be called at least once', 'expected ' + spyName(got) + ' to not be called at all, but actually been called ' + n + ' times'); },
          toHaveBeenCalledTimes: t => { const n = calls().length; need(n === t, 'expected ' + spyName(got) + ' to be called ' + t + ' times, but got ' + n + ' times', 'expected ' + spyName(got) + ' to not be called ' + t + ' times'); },
          toHaveBeenCalledWith: function () { const a = Array.prototype.slice.call(arguments); need(calls().some(c => vtEqual(c, a)), 'expected ' + spyName(got) + ' to be called with arguments: ' + show(a), 'expected ' + spyName(got) + ' to not be called with arguments: ' + show(a)); }
        };
      };
      const m = make(false); m.not = make(true); return m;
    };
    const vi = {
      fn: impl => {
        const f = function () { const a = Array.prototype.slice.call(arguments); f.mock.calls.push(a); const r = f.__impl ? f.__impl.apply(this, a) : f.__ret; f.mock.results.push({ type: 'return', value: r }); return r; };
        f.mock = { calls: [], results: [] }; f.__impl = impl || null;
        f.mockReturnValue = v => { f.__ret = v; f.__impl = null; return f; }; f.mockImplementation = g => { f.__impl = g; return f; };
        f.mockName = n => { f.__vtName = String(n); return f; }; f.mockClear = () => { f.mock.calls = []; f.mock.results = []; return f; };
        return f;
      },
      useFakeTimers: () => { fk.on = true; return vi; }, useRealTimers: () => { fk.on = false; fk.q = []; return vi; },
      isFakeTimers: () => fk.on, getTimerCount: () => fk.q.length,
      advanceTimersByTime: ms => { if (!fk.on) throw new Error('Timers are not mocked. Try calling "vi.useFakeTimers()" first.'); const end = fk.now + Math.max(0, +ms || 0); for (let n = 0; n < 10000; n++) { const due = fk.q.filter(t => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!due) break; fk.now = due.at; if (due.every) due.at += due.every; else fk.q.splice(fk.q.indexOf(due), 1); due.f(); } fk.now = end; return vi; },
      runAllTimers: () => { for (let n = 0; n < 10000 && fk.q.length; n++) vi.advanceTimersByTime(Math.max(0, Math.min.apply(null, fk.q.map(t => t.at)) - fk.now)); return vi; }
    };
    const act = cb => {
      let r; ReactDOM.flushSync(() => { r = cb(); });
      if (r && typeof r.then === 'function') return Promise.resolve(r).then(v => new Promise(ok => setTimeout(ok, 0)).then(() => { ReactDOM.flushSync(() => { }); return v; }));
      return { then: (ok, no) => Promise.resolve().then(ok, no) };   // a thenable, as React's act returns, so that `await act(…)` works either way
    };
    const renderHook = (cb, opts) => {
      const result = { current: undefined }, el = document.createElement('div'), root = ReactDOM.createRoot(el);
      function TestComponent(p) { result.current = cb(p.renderCallbackProps); return null; }
      const draw = props => ReactDOM.flushSync(() => root.render(React.createElement(TestComponent, { renderCallbackProps: props })));
      draw(opts && opts.initialProps); roots.push(root);
      return { result: result, rerender: props => draw(props), unmount: () => ReactDOM.flushSync(() => root.unmount()) };
    };
    const cleanup = () => { roots.splice(0).forEach(r => { try { ReactDOM.flushSync(() => r.unmount()); } catch (e) { } }); };
    const describe = (name, fn) => { const was = group; group = (group ? group + ' > ' : '') + String(name); try { fn(); } finally { group = was; } };
    const test = (name, fn) => { tests.push({ name: (group ? group + ' > ' : '') + String(name), fn: fn, hidden: hidden }); };
    const run = async () => {
      const out = [];
      for (let i = 0; i < tests.length; i++) {
        const t = tests[i]; let msg = '';
        try {
          let tid; const p = Promise.resolve().then(() => t.fn());
          await Promise.race([p, new Promise((ok, no) => { tid = setTimeout(() => { const e = new Error('Test timed out in 5000ms.'); e.name = 'TestTimeoutError'; no(e); }, 5000); timers.push(tid); })]).finally(() => clearTimeout(tid));
        } catch (e) { msg = e && e.name && e.message !== undefined ? e.name + ': ' + e.message : 'Error: ' + String(e); }
        finally { const loud = console.error; console.error = function () { }; try { cleanup(); } finally { console.error = loud; } }
        out.push({ name: t.name, ok: !msg, msg: msg, hidden: t.hidden });
      }
      fk.on = false; fk.q = [];
      return out;
    };
    const timer = (real, every) => (f, ms) => { if (!fk.on) return real(f, ms); const t = { id: ++fk.id, at: fk.now + Math.max(0, +ms || 0), every: every ? Math.max(1, +ms || 0) : 0, f: typeof f === 'function' ? f : () => { } }; fk.q.push(t); return t.id; };
    const unTimer = real => id => { const i = fk.q.findIndex(t => t.id === id); if (i >= 0) fk.q.splice(i, 1); else real(id); };
    return { tests: tests, run: run, timer: timer, unTimer: unTimer, probe: () => { hidden = true; },
      mods: { vitest: { __esModule: true, test: test, it: test, describe: describe, expect: expect, vi: vi }, '@testing-library/react': { __esModule: true, renderHook: renderHook, act: act, cleanup: cleanup } },
      all: { test: test, it: test, describe: describe, expect: expect, vi: vi, renderHook: renderHook, act: act } };
  }
  function VtReport(props) {                             // the runner's report: a line for each test, the first line of each failure, and the count
    const h = React.createElement, r = props.results, bad = r.filter(x => !x.ok).length, good = r.length - bad;
    return h('section', { className: 'vt', 'aria-label': 'Test results' },
      h('ul', null, r.map((x, i) => h('li', { key: i, className: x.ok ? 'vt-pass' : 'vt-fail' }, (x.ok ? '✓ ' : '× ') + x.name, x.ok ? null : h('pre', { className: 'vt-msg' }, x.msg)))),
      h('p', { className: 'vt-sum' }, 'Tests  ' + [bad ? bad + ' failed' : '', good ? good + ' passed' : ''].filter(Boolean).join(' | ') + ' (' + r.length + ')'));
  }
  /* The accessible name and description of an element, worked out as a screen reader would for the common cases: aria-labelledby,
     aria-label, a <label>, alt text, then the text inside. Used by the `name` and `described` checks. */
  function a11yText(el, attr) {
    const root = el.getRootNode(), seen = n => n.nodeType === 3 ? n.textContent : n.nodeType !== 1 || n.getAttribute('aria-hidden') === 'true' || n.hidden ? '' : n.tagName === 'IMG' ? n.getAttribute('alt') || '' : Array.prototype.map.call(n.childNodes, seen).join('');
    const txt = e => e ? Array.prototype.map.call(e.childNodes, seen).join('').replace(/\s+/g, ' ').trim() : '';   // text inside, leaving out what's hidden from screen readers
    const refs = v => v.split(/\s+/).filter(Boolean).map(id => txt(root.getElementById ? root.getElementById(id) : null)).join(' ').trim();
    if (attr === 'described') return el.getAttribute('aria-describedby') ? refs(el.getAttribute('aria-describedby')) : '';
    if (el.getAttribute('aria-labelledby')) return refs(el.getAttribute('aria-labelledby'));
    const al = (el.getAttribute('aria-label') || '').trim(); if (al) return al;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      const lab = (el.id && root.querySelector ? root.querySelector('label[for="' + el.id.replace(/"/g, '\\"') + '"]') : null) || el.closest('label');
      if (lab) return txt(lab);
      return (el.getAttribute('title') || el.getAttribute('placeholder') || '').trim();
    }
    if (el.tagName === 'IMG') return (el.getAttribute('alt') || '').trim();
    return txt(el) || (el.getAttribute('title') || '').trim();
  }
  /* Judges a React task: compile, draw, then follow the step's script of presses, typing and checks. */
  async function checkJsx(s, code) {
    let i;
    // a mistake that stops the code compiling is the first thing to hear about
    if (!(await loadReact())) return { ok: false, kind: 'err', res: { err: 'ENGINE' } };
    const pre = compileJsx(code);
    if (pre.err) { const f0 = friendlyJsx(pre.err, code, pre.line); return { ok: false, kind: 'dom', msg: f0.name + (f0.line ? ' on line ' + f0.line : '') + '. ' + f0.tip }; }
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
    if (s.stored) host.__store = Object.assign({}, s.stored);
    host.__thrown = null;
    if ((s.flow || []).some(st => st.focus)) host.style.visibility = 'visible';   // a hidden page can't hold the focus, so a check of where it is needs the page shown (still far off screen)
    m = await mountJsx(host, code, { css: s.css, net: s.net, probe: s.probe });
    if (m.err === 'ENGINE') return { ok: false, kind: 'err', res: { err: 'ENGINE' } };
    const asMsg = (e, line) => { const f = friendlyJsx(e, code, line); return f.name + (f.line ? ' on line ' + f.line : '') + '. ' + f.tip; };
    if (m.err) fail = asMsg(m.err, m.line);
    else {
      const flow = s.flow || [{ dom: s.dom || [] }];
      for (i = 0; i < flow.length && !fail; i++) {
        const st = flow[i];
        if (st.dom) fail = domFail(m.page, st.dom);
        else if (st.wait) await wait(st.wait);
        else if (st.saved) { const v = (host.__store || {})[st.saved[0]]; if (v === undefined || !(typeof st.saved[1] === 'string' ? v === st.saved[1] : st.saved[1].test(v))) fail = st.msg || 'Nothing has been saved under `' + st.saved[0] + '` yet.'; }
        else if (st.sent) {                                 // what the code has asked the pretend network for so far: { sent: 'POST https://…' or /pattern/, count, max, body: /…/ }
          const hits = (host.__calls || []).filter(c => typeof st.sent === 'string' ? (st.sent.indexOf(' ') < 0 ? c.url === st.sent : c.method + ' ' + c.url === st.sent) : st.sent.test(c.method + ' ' + c.url));
          const okN = st.count !== undefined ? hits.length === st.count : st.max !== undefined ? hits.length <= st.max : hits.length >= 1;
          if (!okN || (st.body && !hits.some(c => st.body.test(c.body)))) fail = st.msg || 'The right request hasn’t been sent yet.';
        }
        else if (st.key || st.blur) {                       // a key pressed in a box or on a button, or the moment a box is left
          const el = m.page.querySelector(st.key ? st.key[0] : st.blur);
          if (!el) fail = st.msg || 'There should be something here to use.';
          else { el.dispatchEvent(st.key ? new KeyboardEvent('keydown', { key: st.key[1], bubbles: true, composed: true, cancelable: true }) : new FocusEvent('focusout', { bubbles: true, composed: true })); await wait(25); }
        }
        else if (st.click) {
          const b = st.nth ? m.page.querySelectorAll(st.click)[st.nth] : m.page.querySelector(st.click);
          if (!b) fail = st.msg || 'There should be something to press here.';
          else { b.click(); await wait(25); }
        }
        else if (st.focus) {                                // where the keyboard is: { focus: selector, msg }
          const want = m.page.querySelector(st.focus), now = m.page.getRootNode().activeElement;
          if (!want || now !== want) fail = st.msg || 'The focus should be on ' + st.focus + ' now.';
        }
        else if (st.scroll) {                               // scroll a box: { scroll: [selector, pixels] }
          const box = m.page.querySelector(st.scroll[0]);
          if (!box) fail = st.msg || 'There should be a box that scrolls.';
          else { box.scrollTop = st.scroll[1]; box.dispatchEvent(new Event('scroll')); await wait(40); }
        }
        else if (st.probes) {                               // the step's own tests (s.probe), run against the learner's code: the first that fails gives its name
          const bad = (host.__probe || []).find(r => !r.ok);
          if (!host.__probe || !host.__probe.length) fail = st.msg || 'That couldn’t be tested.';
          else if (bad) fail = bad.name + (st.why ? ' (' + bad.msg + ')' : '');
        }
        else if (st.mutant) {                               // { mutant: [find, put], msg }: the learner's tests must catch a broken copy of the code
          const mcode = typeof st.mutant[0] === 'string' ? code.split(st.mutant[0]).join(st.mutant[1]) : code.replace(st.mutant[0], st.mutant[1]);
          if (mcode !== code) {
            const h2 = document.createElement('div'); h2.style.cssText = host.style.cssText; document.body.appendChild(h2);
            let m2 = null;
            try { m2 = await mountJsx(h2, mcode, { css: s.css, net: s.net }); const mine = h2.__tests || []; if (!m2.err && mine.length && mine.every(r => r.ok)) fail = st.msg || 'Your tests still pass when the code is broken.'; }
            finally { if (m2 && m2.unmount) { try { m2.unmount(); } catch (e) { } } h2.remove(); }
          }
        }
        else if (st.type) {
          const box = m.page.querySelector(st.type[0]);
          if (!box) fail = st.msg || 'There should be a box to type in.';
          else {
            const proto = box.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : box.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
            Object.getOwnPropertyDescriptor(proto, 'value').set.call(box, st.type[1]);
            box.dispatchEvent(new Event(box.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await wait(25);
          }
        }
        if (!fail && (host.__thrown || thrown)) fail = asMsg(errText(host.__thrown || thrown));
      }
    }
    return fail ? { ok: false, kind: 'dom', msg: fail } : { ok: true };
    } catch (e) { return { ok: false, kind: 'dom', msg: 'That couldn’t be checked: ' + errText(e) + '. Press Check to try again.' }; }
    finally { window.removeEventListener('error', onErr); if (m && m.unmount) { try { m.unmount(); } catch (e) { /* already gone */ } } host.remove(); }
  }
