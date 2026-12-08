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
  const JSX_BASE = '.pv-page{font:16px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif}.pv-page button{font:inherit;padding:6px 12px;margin:2px 4px 2px 0;border-radius:8px;border:1px solid #8a8a8a;background:#f2f2f2;color:#111}.pv-page input,.pv-page select{font:inherit;padding:6px 8px;margin:2px 4px 2px 0}.pv-page ul{padding-left:22px}';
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
    return K.friendly('js', err, code);
  }
  /* Draws a component inside a preview frame. Resolves to { ok, page, logs, unmount } or { err, line, logs }. */
  async function mountJsx(frame, code, o) {
    o = o || {};
    const logs = [];
    if (!(await loadReact())) return { err: 'ENGINE', logs: logs };
    const c = compileJsx(code);
    if (c.err) return { err: c.err, line: c.line, logs: logs };
    const say = function () { const t = Array.prototype.map.call(arguments, v => typeof v === 'string' ? v : (() => { try { return JSON.stringify(v); } catch (e) { return String(v); } })()).join(' '); logs.push(t); if (o.onLog) o.onLog(t); };
    const timers = [];
    let App = null;
    try {
      const RX = guardReact(React, e => { frame.__thrown = e; if (o.onThrow) o.onThrow(e); });
      const it = new Sval({ ecmaVer: 'latest', sandBox: true }), mods = { react: RX, 'react-dom': ReactDOM, 'react-dom/client': ReactDOM };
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
        if (rep) { if (rep.$ === 0) throw new TypeError('Failed to fetch'); return SimResponse.json(rep.body === undefined ? null : rep.body, { status: rep.$ }); }
        if (key) return SimResponse.json(ans);
        if (/^https?:\/\/api\.loop\.dev\//.test(url)) return new SimResponse('Not found', { status: 404 });
        throw new TypeError('Failed to fetch');
      };
      it.import({ React: RX, console: { log: say, error: say, warn: say, info: say }, fetch: jsxFetch, JSON: JSON, Promise: Promise,
        localStorage: { getItem: k => Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null, setItem: (k, v) => { store[String(k)] = String(v); }, removeItem: k => { delete store[k]; }, clear: () => { Object.keys(store).forEach(k => delete store[k]); } },
        require: n => { if (!mods[n]) throw new Error('There’s no module called ' + n + ' here'); return mods[n]; },
        setTimeout: (f, ms) => { const id = setTimeout(f, Math.min(+ms || 0, 5000)); timers.push(id); return id; }, clearTimeout: id => clearTimeout(id),
        setInterval: (f, ms) => { const id = setInterval(f, Math.max(+ms || 0, 50)); timers.push(id); return id; }, clearInterval: id => clearInterval(id) });
      it.run(c.js + '\n;exports.__App = typeof App !== "undefined" ? App : undefined;');
      App = it.exports.default || it.exports.__App;
    } catch (e) { return { err: errText(e), logs: logs }; }
    if (typeof App !== 'function') return { err: 'NOAPP', logs: logs };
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
    try { ReactDOM.flushSync(() => root.render(React.createElement(Boundary, null, React.createElement(App)))); }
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
    m = await mountJsx(host, code, { css: s.css, net: s.net });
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
        } else if (st.type) {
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
