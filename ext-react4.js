/* React, Level 4 (units 13 to 16): drawing less often with memo and useCallback, and keeping typing quick with useDeferredValue and
   useTransition; error boundaries, and code that loads when it's needed with lazy and Suspense; state over time, from stale closures to undo
   and redo; and data from outside: pages of results, a store outside React with useSyncExternalStore, and a cache that refreshes itself.
   Some examples call slowDown, a loop that waits a few milliseconds, to stand in for a component that's costly to draw. */
var R4_IMP = (names) => {
  var one = 'import { ' + names.replace(/\n\s*/g, ' ') + " } from 'react';";
  if (one.length <= 46) return one + '\n\n';
  var lines = [], cur = '';
  names.replace(/\n\s*/g, ' ').split(', ').forEach(function (n) { if (cur && (cur + ', ' + n).length > 40) { lines.push(cur + ','); cur = n; } else cur = cur ? cur + ', ' + n : n; });
  lines.push(cur + ',');
  return 'import {\n  ' + lines.join('\n  ') + "\n} from 'react';\n\n";
};
var R4_SLOW = `function slowDown(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {}
}
`;
/* r13l1: rows that count their own draws */
var R4_ROW = (memo) => (memo ? `const Row = memo(function Row({ name }) {` : `function Row({ name }) {`) + `
  const draws = useRef(0);
  draws.current += 1;
  return (
    <li>{name}, drawn {draws.current}</li>
  );
}` + (memo ? ');' : '') + `
`;
var R4_ROWAPP = (props, extra) => `
export default function App() {
  const [note, setNote] = useState("");
` + extra + `  return (
    <div>
      <input value={note} placeholder="Type here"
        onChange={(e) => setNote(e.target.value)} />
      <ul>
        <Row name="Tea"` + props + ` />
        <Row name="Jam"` + props + ` />
        <Row name="Milk"` + props + ` />
      </ul>
    </div>
  );
}`;
var R4_PICKROW = `const Row = memo(function Row({ name, onPick }) {
  const draws = useRef(0);
  draws.current += 1;
  return (
    <li>
      {name}, drawn {draws.current}{" "}
      <button onClick={() => onPick(name)}>
        Pick
      </button>
    </li>
  );
});
`;
var R4_PICKER = (head, row, pick) => head + row + `
export default function App() {
  const [note, setNote] = useState("");
  const [picked, setPicked] = useState("none");
` + pick + `  return (
    <div>
      <input value={note} placeholder="Note"
        onChange={(e) => setNote(e.target.value)} />
      <p className="picked">Picked: {picked}</p>
      <ul>
        {["Tea", "Jam", "Milk"].map((n) => (
          <Row key={n} name={n} onPick={pick} />
        ))}
      </ul>
    </div>
  );
}`;
var R4_PICK_FN = `  function pick(name) {
    setPicked(name);
  }
`;
var R4_PICK_CB = `  const pick = useCallback((name) => {
    setPicked(name);
  }, []);
`;
var R4_TASKROW = (memo) => (memo ? `const Row = memo(function Row({ name, onPick }) {` : `function Row({ name, onPick }) {`) + `
  const draws = useRef(0);
  draws.current += 1;
  return (
    <li>
      {name}
      <button onClick={() => onPick(name)}>
        Pick
      </button>
      <span className="draws">
        {draws.current}
      </span>
    </li>
  );
}` + (memo ? ');' : '') + `
`;
/* r13l2: a list of towns that's slow to draw */
var R4_TOWNS = `const TOWNS = ["Alnwick", "Ashford",
  "Bakewell", "Barnstaple", "Bath", "Beverley",
  "Bideford", "Bognor", "Brixham", "Buxton",
  "Chester", "Cromer", "Dartmouth", "Deal",
  "Dover", "Durham", "Ely", "Exeter",
  "Falmouth", "Frome", "Hexham", "Hythe",
  "Kendal", "Ledbury", "Lewes", "Looe",
  "Ludlow", "Malton", "Margate", "Penzance",
  "Ripon", "Rye", "Settle", "Sherborne",
  "Skipton", "Stamford", "Thirsk", "Wells",
  "Whitby", "York"];
`;
var R4_RESULTS = (memo) => `
// slowDown stands in for a row
// that is costly to draw
function Town({ name }) {
  slowDown(4);
  return <li>{name}</li>;
}

` + (memo ? `const Results = memo(function Results({ query }) {` : `function Results({ query }) {`) + `
  const q = query.toLowerCase();
  const found = TOWNS.filter((t) =>
    t.toLowerCase().includes(q));
  return (
    <ul>
      {found.map((t) => (
        <Town key={t} name={t} />
      ))}
    </ul>
  );
}` + (memo ? ');' : '') + `
`;
var R4_TOWNAPP = (imp, memo, body, list) => R4_IMP(imp) + R4_TOWNS + '\n' + R4_SLOW + R4_RESULTS(memo) + `
export default function App() {
  const [query, setQuery] = useState("");
` + body + `  return (
    <div>
      <input value={query}
        placeholder="Search"
        onChange={(e) => setQuery(e.target.value)} />
` + list + `    </div>
  );
}`;
var R4_TABS = R4_IMP('useState, useTransition') + R4_SLOW + `
function Post({ n }) {
  slowDown(4);
  return <li>Post number {n}</li>;
}

function Posts() {
  const items = [];
  for (let n = 1; n <= 40; n++) {
    items.push(<Post key={n} n={n} />);
  }
  return <ul>{items}</ul>;
}

export default function App() {
  const [tab, setTab] = useState("home");
  const [pending, startTransition] = useTransition();
  function show(next) {
    startTransition(() => setTab(next));
  }
  return (
    <div>
      <button onClick={() => show("home")}>Home</button>
      <button onClick={() => show("posts")}>
        Posts
      </button>
      {pending && <p>Loading…</p>}
      {tab === "home" ? <p>Welcome back</p> : <Posts />}
    </div>
  );
}`;
/* r13l3: the product finder */
var R4_PRODUCTS = `const COLOURS = ["Red", "Blue", "Green",
  "Black", "White", "Grey"];
const THINGS = ["mug", "lamp", "chair",
  "desk", "rug", "vase", "clock", "shelf",
  "stool", "bowl"];
const PRODUCTS = COLOURS.flatMap((c, i) =>
  THINGS.map((t, j) => ({
    id: i * 10 + j + 1,
    name: c + " " + t,
    price: 4 + ((i * 7 + j * 13) % 40),
  })));
`;
var R4_PROW = (memo) => `
` + (memo ? `const Row = memo(function Row({ item, onAdd }) {` : `function Row({ item, onAdd }) {`) + `
  const draws = useRef(0);
  draws.current += 1;
  slowDown(4);
  return (
    <li>
      {item.name} £{item.price}{" "}
      <button onClick={() => onAdd(item.id)}>
        Add
      </button>
      <span className="draws">
        {draws.current}
      </span>
    </li>
  );
}` + (memo ? ');' : '') + `
`;
var R4_FINDER = (imp, memo, add, shown, ul) => R4_IMP(imp) + R4_PRODUCTS + '\n' + R4_SLOW + R4_PROW(memo) + `
export default function App() {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("name");
  const [basket, setBasket] = useState([]);

` + add + `
` + shown + `
  return (
    <div>
      <input id="q" value={query}
        placeholder="Search"
        onChange={(e) => setQuery(e.target.value)} />
      <select id="sort" value={sort}
        onChange={(e) => setSort(e.target.value)}>
        <option value="name">Name</option>
        <option value="price">Price</option>
      </select>
      <p className="basket">
        Basket: {basket.length}
      </p>
      <p className="count">
        {shown.length} of {PRODUCTS.length}
      </p>
      ` + ul + `
        {shown.map((p) => (
          <Row key={p.id} item={p}
            onAdd={add} />
        ))}
      </ul>
    </div>
  );
}`;
var R4_ADD0 = `  function add(id) {
    setBasket([...basket, id]);
  }
`;
var R4_ADD1 = `  const add = useCallback((id) => {
    setBasket((b) => [...b, id]);
  }, []);
`;
var R4_SHOWN0 = `  const shown = PRODUCTS;
`;
var R4_SHOWN = (q) => `  const shown = useMemo(() => {
    const q = ` + q + `.toLowerCase();
    const found = PRODUCTS.filter((p) =>
      p.name.toLowerCase().includes(q));
    return [...found].sort((a, b) =>
      sort === "price"
        ? a.price - b.price
        : a.name.localeCompare(b.name));
  }, [` + q + `, sort]);
`;
var R4_PF0 = R4_FINDER('useState, useRef', false, R4_ADD0, R4_SHOWN0, '<ul>');
var R4_PF1 = R4_FINDER('useState, useRef, useMemo', false, R4_ADD0, R4_SHOWN('query'), '<ul>');
var R4_PF2 = R4_FINDER('useState, useRef, useMemo, memo,\n  useCallback', true, R4_ADD1, R4_SHOWN('query'), '<ul>');
var R4_PF3 = R4_FINDER('useState, useRef, useMemo, memo,\n  useCallback, useDeferredValue', true, R4_ADD1, `  const later = useDeferredValue(query);
  const stale = query !== later;
` + R4_SHOWN('later'), '<ul className={stale ? "stale" : ""}>');
var R4_STALE = '.stale{opacity:.5}';

COURSE_REACT.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'r13', title: 'Fast enough',
    lessons: [
      {
        id: 'r13l1', title: 'Drawing less often', blurb: 'See what React draws again, and skip what hasn’t changed',
        steps: [
          { t: 'learn', h: 'Every draw goes all the way down',
            md: 'When a component’s state changes, React draws it again, and every component inside it too, whether or not their props have changed.\n\nEach row here counts its own draws with a ref. Changing anything while drawing is against the rules, so this is a trick for learning only. Type in the box and watch every row’s count climb.',
            code: R4_IMP('useState, useRef') + R4_ROW(false) + R4_ROWAPP('', '') },
          { t: 'choice', q: 'The app’s state changes. Which components does React draw again?',
            opts: ['The app and every component inside it', 'Only the components whose props changed', 'Only the input box', 'None, until the page is reloaded'], a: 0,
            why: 'By default a draw goes all the way down. It’s usually quick, and it means everything on screen stays up to date without any thought.' },
          { t: 'learn', h: '`memo`: skip it if nothing changed',
            md: 'Wrapping a component in `memo` tells React to skip drawing it when every prop is the same as last time. Each prop is compared with the one before, the way `Object.is` compares: equal numbers and strings match, but objects and functions only match if they’re the very same one.\n\nType in the box. The rows stay at one draw.',
            code: R4_IMP('useState, useRef, memo') + R4_ROW(true) + R4_ROWAPP('', '') },
          { t: 'choice', q: 'A component wrapped in `memo` is given `name="Tea"` on two draws in a row. What happens on the second?',
            opts: ['React keeps the last drawing and skips this one', 'React draws it twice to be sure', 'React stops with an error, because props can’t repeat', 'The component loses its state'], a: 0,
            why: 'Every prop matches the last draw’s, so the last result still stands. Nothing inside the component runs.' },
          { t: 'learn', h: 'A new function every time',
            md: 'Now each row is handed a function, `pick`. The rows are still wrapped in `memo`, but the app makes a brand new `pick` every time it draws. To `memo`, a new function is a changed prop, so every row draws anyway.\n\nType in the box to see the counts climb again.',
            code: R4_PICKER(R4_IMP('useState, useRef, memo'), R4_PICKROW, R4_PICK_FN) },
          { t: 'choice', q: 'Why does `memo` stop helping once each row is handed `pick`?',
            opts: ['Each draw of the app makes a new `pick`, so the prop never matches', '`memo` only works on components with no props', 'Functions can’t be passed as props', 'The rows hold state, which `memo` ignores'], a: 0,
            why: 'Two functions with the same code are still two different functions. `memo` compares them with `Object.is`, and they differ.' },
          { t: 'learn', h: '`useCallback` keeps the same function',
            md: '`useCallback` hands back the same function on every draw, until something in its list changes. With an empty list, it’s made once. That’s safe here because `pick` only calls `setPicked`, and React promises that a setter never changes.\n\nType in the box, then pick something. The rows stay at one draw. `useMemo`, from Level 2, is the same idea for a value instead of a function.',
            code: R4_PICKER(R4_IMP('useState, useRef, memo, useCallback'), R4_PICKROW, R4_PICK_CB) },
          { t: 'blank', q: 'Keep the same handler between draws', code: `const remove = ___((id) => {\n  setItems((all) =>\n    all.filter((x) => x.id !== id));\n}, []);`, gaps: ['useCallback'],
            opts: ['useCallback', 'useMemo', 'useRef', 'memo'],
            why: '`useCallback` remembers a function. Because it uses the updater form, `(all) => …`, it never reads `items`, so its list can stay empty.' },
          { t: 'learn', h: 'Measure first',
            md: 'Most draws are quick, and `memo` has a cost of its own: React has to compare every prop, every time. It’s worth it for a component that’s slow to draw, or one there are hundreds of, once the Profiler in React’s developer tools has shown where the time goes.\n\nThe React Compiler, which reached version 1.0 in October 2025, can add this remembering for you when a project is built. You’ll still meet `memo`, `useMemo` and `useCallback` in a great deal of code, so it pays to know what they do.' },
          { t: 'choice', q: 'When is wrapping a component in `memo` worth it?',
            opts: ['When it’s slow or plentiful, and often drawn with the same props', 'Always, for every component', 'Only for the App component', 'When its props are objects made fresh on every draw'], a: 0,
            why: '`memo` saves the draws where nothing changed. If the props are new every time, it does the comparing and the drawing as well.' },
          { t: 'fix', q: 'Typing a note draws every row again, and each row shows how often it’s been drawn. Stop the rows drawing while you type, and when Pick is pressed, without stopping Pick from working.',
            starter: R4_PICKER(R4_IMP('useState, useRef'), R4_TASKROW(false), R4_PICK_FN),
            must: [[/draws\.current\s*(\+=\s*1|\+\+)/, 'Keep the line that counts the draws, `draws.current += 1;`, so that each row can show it.'],
              [/memo\s*\(/, 'Wrap the Row component in `memo`: `const Row = memo(function Row({ name, onPick }) { … });`, and add `memo` to the import.']],
            flow: [{ type: ['input', 'a'] }, { type: ['input', 'ab'] }, { type: ['input', 'abc'] },
              { dom: [{ sel: '.draws', count: 3, msg: 'Keep the three rows, each showing its count in `<span className="draws">`.' }, { sel: '.draws', text: '1', count: 3, msg: 'Typing a note still draws the rows again, because each draw of the app makes a new `pick`. Make it with `useCallback`, with an empty list: `const pick = useCallback((name) => { setPicked(name); }, []);`.' }] },
              { click: 'li button' },
              { dom: [{ sel: '.picked', text: 'Picked: Tea', msg: 'Pressing Pick beside Tea should still say Picked: Tea.' }, { sel: '.draws', text: '1', count: 3, msg: 'Picking changes the app’s state, and the rows were drawn again. `pick` has to stay the same function: give `useCallback` an empty list.' }] }],
            nudge: 'Two things have to change: the rows need to be able to skip a draw, and the function they’re handed has to stay the same.',
            hint: 'Import `memo` and `useCallback`. Write `const Row = memo(function Row({ name, onPick }) { … });`, with a `);` after the function’s last curly bracket. Then replace `function pick` with `const pick = useCallback((name) => { setPicked(name); }, []);`.',
            sol: R4_PICKER(R4_IMP('useState, useRef, memo, useCallback'), R4_TASKROW(true), R4_PICK_CB) }
        ]
      },
      {
        id: 'r13l2', title: 'Keeping typing quick', blurb: 'Let urgent updates go first, and slow ones catch up',
        steps: [
          { t: 'learn', h: 'A box that sticks',
            md: 'Each town in this list takes a few milliseconds to draw, the way a chart or a long table can. Every key typed in the box draws the whole list again, and the letter can’t appear until the list has finished.\n\nType quickly, and the letters arrive in lumps.',
            code: R4_TOWNAPP('useState', false, '', `      <Results query={query} />
`) },
          { t: 'choice', q: 'Why does the box feel sticky?',
            opts: ['The new letter can’t show until the slow list has been drawn', 'The browser limits how fast anyone can type', 'The list is fetched from a server on every key', 'Every input box in React lags'], a: 0,
            why: 'Typing and the list are drawn together, as one update. The quick part has to wait for the slow part.' },
          { t: 'learn', h: 'A copy that’s allowed to lag',
            md: '`useDeferredValue(query)` gives back a copy of `query` that’s allowed to fall behind. After each key, React first draws with the old copy, which is quick, so the letter appears at once. Then it draws the list with the new copy in the background, and drops that work if another key arrives.\n\nThe quick draw is only quick if the list can be skipped, so `Results` is wrapped in `memo`: with the old copy, its prop hasn’t changed. Type quickly now.',
            code: R4_TOWNAPP('useState, useDeferredValue, memo', true, `  const later = useDeferredValue(query);
`, `      <Results query={later} />
`) },
          { t: 'choice', q: 'Which part should be given the deferred copy?',
            opts: ['The slow list', 'The input box', 'Both, so that they stay in step', 'Neither: it belongs in an effect'], a: 0,
            why: 'The box has to show exactly what’s been typed. Only the slow part can afford to catch up a moment later.' },
          { t: 'learn', h: 'Showing that it’s behind',
            md: 'While the copy is behind, `query` and `later` are different. Comparing them says the list is out of date, so it can be dimmed until it catches up.',
            css: R4_STALE,
            code: R4_TOWNAPP('useState, useDeferredValue, memo', true, `  const later = useDeferredValue(query);
  const stale = query !== later;
`, `      <div className={stale ? "stale" : ""}>
        <Results query={later} />
      </div>
`) },
          { t: 'blank', q: 'Dim the results while they’re catching up', code: `const later = useDeferredValue(query);\nconst stale = query ___ later;`, gaps: ['!=='],
            opts: ['!==', '===', '&&', '||'],
            why: 'The two are only different while the background draw is still to come.' },
          { t: 'learn', h: 'Transitions',
            md: '`useDeferredValue` suits a value you’ve been handed. When it’s your own code that sets the state, `useTransition` does the same job. Setting state inside `startTransition` marks that update as one that can wait: presses and typing still go first, and `pending` is true while the slow draw is under way.\n\nPress Posts, then Home straight away. Home answers at once.',
            code: R4_TABS },
          { t: 'choice', q: 'What does `startTransition(() => setTab("posts"))` change?',
            opts: ['The update can be interrupted by more urgent ones', 'The tab changes after exactly one second', 'The state is saved in localStorage', 'React skips drawing the posts'], a: 0,
            why: 'The new tab is still drawn, but as background work. A press that arrives meanwhile goes first, and the half-drawn tab is dropped.' },
          { t: 'code', q: 'Typing in this search box sticks, because every key draws the slow list again. Give `Results` a deferred copy of the query, and wrap `Results` in `memo` so that the quick draw can skip it. While the list is behind, give the `<div>` around it the class `stale`.',
            css: R4_STALE,
            starter: R4_TOWNAPP('useState', false, '', `      <div>
        <Results query={query} />
      </div>
`),
            must: [[/useDeferredValue\s*\(\s*query\s*\)/, 'Make a deferred copy with `const later = useDeferredValue(query);`, and add `useDeferredValue` to the import.'],
              [/memo\s*\(/, 'Wrap `Results` in `memo`: `const Results = memo(function Results({ query }) { … });`. Without it, the quick draw after each key draws the slow list anyway.']],
            flow: [{ type: ['input', 'zz'] }, { wait: 300 }, { type: ['input', 'e'] },
              { dom: [{ sel: 'input', attr: { value: 'e' }, msg: 'The box should show exactly what’s been typed. Keep `value={query}` on the input.' }, { sel: 'div.stale', msg: 'Straight after a key, the list is still catching up, so the `<div>` around it should have the class stale. Pass `later` to Results, and give the `<div>` `className={query !== later ? "stale" : ""}`.' }] },
              { wait: 800 },
              { dom: [{ sel: 'div.stale', count: 0, msg: 'Once the list has caught up, the `<div>` should lose the class stale.' }, { sel: 'li', count: 23, msg: 'Once it has caught up, the list should show the 23 towns with an e in them. Pass the deferred copy, `later`, to Results.' }] }],
            nudge: 'The box keeps `query`. The list gets a copy of it that’s allowed to lag, and comparing the two says whether it’s behind.',
            hint: 'Import `useDeferredValue` and `memo`. Write `const Results = memo(function Results({ query }) { … });`. In App: `const later = useDeferredValue(query);` and `const stale = query !== later;`. Then `<div className={stale ? "stale" : ""}><Results query={later} /></div>`.',
            sol: R4_TOWNAPP('useState, useDeferredValue, memo', true, `  const later = useDeferredValue(query);
  const stale = query !== later;
`, `      <div className={stale ? "stale" : ""}>
        <Results query={later} />
      </div>
`) }
        ]
      },
      {
        id: 'r13l3', title: 'Build: a quick product finder', blurb: 'Three stages: filter and sort, add without redrawing, and keep the box quick', build: true,
        steps: [
          { t: 'learn', h: 'Sixty products, and no waiting',
            md: 'This build makes a product finder: a search box, a choice of order, and a basket. Each row is slow to draw, on purpose, and shows how often it’s been drawn, so you can see your work pay off.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Work out `shown` with `useMemo`: the products whose name contains what’s typed in the box, whatever the capitals, sorted by name or by price as the menu says. List them only when the query or the order changes.',
            starter: R4_PF0,
            must: [[/useMemo\s*\(/, 'Work `shown` out inside `useMemo(() => { … }, [query, sort])`, and add `useMemo` to the import.']],
            flow: [{ dom: [{ sel: '.count', text: '60 of 60', msg: 'With an empty box, all 60 products should show.' }, { sel: 'li:first-child', text: /^Black bowl/, msg: 'Sorted by name, Black bowl should come first. Sort with `a.name.localeCompare(b.name)`.' }] },
              { type: ['#q', 'blue'] },
              { dom: [{ sel: 'li', count: 10, msg: 'Searching for blue should leave the ten blue products. Filter with `p.name.toLowerCase().includes(q)`, where `q` is the query in lower case.' }, { sel: '.count', text: '10 of 60', msg: 'The count should say 10 of 60.' }] },
              { type: ['#sort', 'price'] },
              { dom: [{ sel: 'li:first-child', text: /^Blue bowl £8/, msg: 'Sorted by price, the cheapest blue product, Blue bowl at £8, should come first. When `sort` is `"price"`, sort with `a.price - b.price`.' }] },
              { type: ['#q', 'MUG'] },
              { dom: [{ sel: 'li', count: 6, msg: 'Searching for MUG should find the six mugs, whatever the capitals.' }, { sel: 'li:first-child', text: /^Red mug £4/, msg: 'The cheapest mug, Red mug at £4, should come first.' }] }],
            nudge: 'Filter first, then sort a copy. `sort` changes the array it’s given, and the products list should stay as it is.',
            hint: '`const shown = useMemo(() => { const q = query.toLowerCase(); const found = PRODUCTS.filter((p) => p.name.toLowerCase().includes(q)); return [...found].sort((a, b) => sort === "price" ? a.price - b.price : a.name.localeCompare(b.name)); }, [query, sort]);`',
            sol: R4_PF1 },
          { t: 'code', carry: true, q: 'Stage 2. Pressing Add draws every row again, as their counts show. Wrap `Row` in `memo`, and make `add` with `useCallback`, so that adding to the basket leaves the rows alone. The basket must still count every press.',
            starter: R4_PF1 + `\n`,
            must: [[/draws\.current\s*(\+=\s*1|\+\+)/, 'Keep the line that counts the draws, `draws.current += 1;`.'],
              [/memo\s*\(/, 'Wrap `Row` in `memo`: `const Row = memo(function Row({ item, onAdd }) { … });`.']],
            flow: [{ click: 'li button' }, { click: 'li button', nth: 2 },
              { dom: [{ sel: '.basket', text: 'Basket: 2', msg: 'Two presses of Add should put two things in the basket. With `useCallback` and an empty list, `basket` inside `add` is stuck at its first value, so use the updater: `setBasket((b) => [...b, id])`.' }, { sel: '.draws', text: /^([2-9]|\d\d+)$/, count: 0, msg: 'Adding to the basket drew the rows again. Make `add` with `useCallback`, with an empty list, so the rows are handed the same function every time.' }] },
              { type: ['#q', 'red'] },
              { dom: [{ sel: 'li', count: 10, msg: 'Searching for red should still list the ten red products.' }, { sel: '.draws', text: /^([2-9]|\d\d+)$/, count: 0, msg: 'Searching shouldn’t draw again the rows that were already showing: their product and `add` haven’t changed.' }] }],
            nudge: 'It’s the pair from the first lesson: `memo` on the row, and a function that stays the same. The updater form lets it stay the same forever.',
            hint: 'Import `memo` and `useCallback`. `const Row = memo(function Row({ item, onAdd }) { … });`, and `const add = useCallback((id) => { setBasket((b) => [...b, id]); }, []);`.',
            sol: R4_PF2 },
          { t: 'code', carry: true, q: 'Stage 3. Keep the box quick. Work `shown` out from a deferred copy of the query, and give the `<ul>` the class `stale` while it’s behind.',
            css: R4_STALE,
            starter: R4_PF2 + `\n`,
            must: [[/useDeferredValue\s*\(\s*query\s*\)/, 'Make a deferred copy with `const later = useDeferredValue(query);`, and add `useDeferredValue` to the import.']],
            flow: [{ type: ['#q', 'zz'] }, { wait: 300 }, { type: ['#q', 'b'] },
              { dom: [{ sel: '#q', attr: { value: 'b' }, msg: 'The box should show exactly what’s typed.' }, { sel: 'ul.stale', msg: 'Straight after a key, the list is still catching up, so the `<ul>` should have the class stale. Use `later` in `useMemo`, both inside it and in its list, and give the `<ul>` `className={query !== later ? "stale" : ""}`.' }] },
              { wait: 900 },
              { dom: [{ sel: 'ul.stale', count: 0, msg: 'Once the list has caught up, the `<ul>` should lose the class stale.' }, { sel: 'li', count: 24, msg: 'Once it has caught up, the list should show the 24 products with a b in their name.' }, { sel: '.count', text: '24 of 60', msg: 'The count should say 24 of 60.' }] },
              { click: 'li button' }, { dom: [{ sel: '.basket', text: 'Basket: 1', msg: 'Add should still work.' }] }],
            nudge: 'The rows are already `memo`, so the quick draw after each key can skip them, as long as `shown` is worked out from the copy that lags.',
            hint: 'Import `useDeferredValue`. Under the state: `const later = useDeferredValue(query);` and `const stale = query !== later;`. In `useMemo`, use `later` instead of `query`, in the list too. Then `<ul className={stale ? "stale" : ""}>`.',
            sol: R4_PF3,
            why: 'That’s a finder that stays quick however much is on it. Rows draw only when their product changes, and the box never waits for the list.' }
        ]
      }
    ]
  }
);

/* r14: errors and loading */
var R4_BOUND = (fallback) => `class Boundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error: error };
  }

  render() {
    if (this.state.error) {
` + fallback + `    }
    return this.props.children;
  }
}
`;
var R4_FB_PART = `      return (
        <p className="oops">
          This part is unavailable
        </p>
      );
`;
var R4_WEATHER = `function Weather({ broken }) {
  if (broken) {
    throw new Error("No forecast today");
  }
  return <p>Sunny, 21°C</p>;
}
`;
var R4_DAY = (imp, top, wrap) => R4_IMP(imp) + top + R4_WEATHER + `
export default function App() {
  const [broken, setBroken] = useState(false);
  return (
    <div>
      <h2>Your day</h2>
      ` + (wrap ? `<Boundary>
        <Weather broken={broken} />
      </Boundary>` : `<Weather broken={broken} />`) + `
      <p>3 new messages</p>
      <button onClick={() => setBroken(true)}>
        Break the weather
      </button>
    </div>
  );
}`;
var R4_NEWS = (top, body) => R4_IMP(top ? 'useState, Component' : 'useState') + (top || `// write Boundary here
`) + `
function News({ fail }) {
  if (fail) throw new Error("The news feed broke");
  return <p className="news">Bridge reopens</p>;
}

function Weather() {
  return <p className="weather">Sunny, 21°C</p>;
}

export default function App() {
  const [fail, setFail] = useState(false);
  return (
    <div>
      <button id="break" onClick={() => setFail(true)}>
        Break the news
      </button>
` + body + `    </div>
  );
}`;
var R4_FB_PANEL = `      return (
        <p className="oops">This panel is unavailable</p>
      );
`;
var R4_CHART = (loader, show) => R4_IMP(show ? 'useState, lazy, Suspense' : 'useState, Component, lazy,\n  Suspense') + (show ? '' : R4_BOUND(`      return <p>The chart could not be loaded</p>;
`) + '\n') + `function Chart() {
  return <p>Sales are up 12% this week</p>;
}

// stands in for import("./Chart.jsx")
function download() {
  return new Promise((done, fail) => {
    setTimeout(() => {
` + loader + `    }, 800);
  });
}

const LazyChart = lazy(download);

export default function App() {
  const [show, setShow] = useState(false);
  return (
    <div>
      <button onClick={() => setShow(!show)}>
        {show ? "Hide" : "Show"} the chart
      </button>
      {show && (
` + (show ? `        <Suspense fallback={<p>Loading chart…</p>}>
          <LazyChart />
        </Suspense>
` : `        <Boundary>
          <Suspense fallback={<p>Loading chart…</p>}>
            <LazyChart />
          </Suspense>
        </Boundary>
`) + `      )}
    </div>
  );
}`;
var R4_SETTINGS = (imp, made, panel) => R4_IMP(imp) + `function SettingsPanel() {
  return (
    <div>
      <h2>Settings</h2>
      <label>
        <input type="checkbox" /> Dark mode
      </label>
    </div>
  );
}

// stands in for import("./Settings.jsx")
function loadSettings() {
  return new Promise((done) => {
    setTimeout(() => {
      done({ default: SettingsPanel });
    }, 300);
  });
}
` + made + `
export default function App() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button id="toggle"
        onClick={() => setOpen(!open)}>
        {open ? "Close" : "Open"} settings
      </button>
` + panel + `    </div>
  );
}`;
/* r14l3: the dashboard */
var R4_DASH_TOP = `// the shares feed is down for a moment
// after the page opens
let feedUp = false;
setTimeout(() => {
  feedUp = true;
}, 400);

function Shares() {
  if (!feedUp) {
    throw new Error("The shares feed is down");
  }
  return (
    <p className="shares">Shares up 0.4%</p>
  );
}

const FORECASTS = {
  Leeds: "Rain, 9°C",
  Bath: "Cloudy, 12°C",
};

function Weather({ city }) {
  const f = FORECASTS[city];
  if (!f) {
    throw new Error("No forecast for " + city);
  }
  return (
    <p className="weather">{city}: {f}</p>
  );
}

function Sales() {
  return (
    <p className="sales">
      Sales: 1,204 this week
    </p>
  );
}

// for stage 3, standing in for
// import("./Chart.jsx")
function ChartPanel() {
  return (
    <p className="chart">
      Busiest day: Friday
    </p>
  );
}
function loadChart() {
  return new Promise((done) => {
    setTimeout(() => {
      done({ default: ChartPanel });
    }, 300);
  });
}
`;
var R4_DFB1 = `      return (
        <p className="oops">
          {this.props.name} is unavailable
        </p>
      );
`;
var R4_DFB2 = `      return (
        <div className="oops">
          {this.props.name} is unavailable{" "}
          <button className="retry"
            onClick={() => this.setState({ error: null })}>
            Try again
          </button>
        </div>
      );
`;
var R4_DASH = (imp, bound, after, panels) => R4_IMP(imp) + R4_DASH_TOP + (bound ? '\n' + bound : '') + after + `
export default function App() {
  const [city, setCity] = useState("Leeds");
  return (
    <div>
      <select value={city}
        onChange={(e) => setCity(e.target.value)}>
        <option>Leeds</option>
        <option>Bath</option>
        <option>Atlantis</option>
      </select>
` + panels + `    </div>
  );
}`;
var R4_PANELS0 = `      <Sales />
      <Weather city={city} />
      <Shares />
`;
var R4_PANELS1 = `      <Boundary name="Sales">
        <Sales />
      </Boundary>
      <Boundary name="Weather">
        <Weather city={city} />
      </Boundary>
      <Boundary name="Shares">
        <Shares />
      </Boundary>
`;
var R4_PANELS2 = R4_PANELS1.replace('<Boundary name="Weather">', '<Boundary name="Weather" key={city}>');
var R4_PANELS3 = R4_PANELS2 + `      <Boundary name="Chart">
        <Suspense fallback={
          <p className="wait">Loading chart…</p>
        }>
          <Chart />
        </Suspense>
      </Boundary>
`;
var R4_D0 = R4_DASH('useState, Component', '', '', R4_PANELS0);
var R4_D1 = R4_DASH('useState, Component', R4_BOUND(R4_DFB1), '', R4_PANELS1);
var R4_D2 = R4_DASH('useState, Component', R4_BOUND(R4_DFB2), '', R4_PANELS2);
var R4_D3 = R4_DASH('useState, Component, lazy, Suspense', R4_BOUND(R4_DFB2), `
const Chart = lazy(loadChart);
`, R4_PANELS3);
var R4_OOPS = '.oops{color:#b00020;margin:6px 0}';

COURSE_REACT.units.push(
  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'r14', title: 'When things go wrong',
    lessons: [
      {
        id: 'r14l1', title: 'Catching errors in components', blurb: 'One broken part shouldn’t empty the whole page',
        steps: [
          { t: 'learn', h: 'One mistake, an empty page',
            md: 'If a component throws an error while it’s being drawn, React can’t trust anything it was about to show, so it takes the whole app off the page. One broken panel takes everything else with it.\n\nPress the button, and the whole day goes.',
            code: R4_DAY('useState', '', false) },
          { t: 'learn', h: 'An error boundary',
            md: 'An error boundary is a component that catches errors thrown while the components inside it are drawn, and shows something else in their place. The rest of the page carries on.\n\nIt has to be written as a class, the older way of writing components, because React has no hook for this. Three parts matter. `state` holds the error. `getDerivedStateFromError` turns a caught error into new state. And `render` draws either the fallback or `this.props.children`.\n\nPress the button now.',
            css: R4_OOPS,
            code: R4_DAY('useState, Component', R4_BOUND(R4_FB_PART) + '\n', true) },
          { t: 'choice', q: 'What does `getDerivedStateFromError` give back?',
            opts: ['New state, which records that something went wrong', 'The JSX to show instead', 'A message for the console', 'Nothing: it only notes the error'], a: 0,
            why: 'React merges what it returns into the boundary’s state, then calls `render`, which sees the error and draws the fallback.' },
          { t: 'blank', q: 'Finish the boundary', code: `class Boundary extends Component {\n  state = { error: null };\n  static ___(error) {\n    return { error: error };\n  }\n}`, gaps: ['getDerivedStateFromError'],
            opts: ['getDerivedStateFromError', 'componentDidMount', 'getInitialState', 'catchError'],
            why: 'It’s `static` because React calls it on the class itself, before the fallback is drawn.' },
          { t: 'choice', q: 'Which of these errors will a boundary catch?',
            opts: ['One thrown while a component inside it is being drawn', 'One thrown in an `onClick` handler', 'One thrown inside a `setTimeout`', 'One from a failed `fetch` in an effect'], a: 0,
            why: 'Boundaries catch errors during drawing. A handler, a timer or a request runs afterwards, outside React’s drawing, so those need an ordinary `try` and `catch`, and state that says what went wrong.' },
          { t: 'learn', h: 'Where to put them',
            md: 'A boundary replaces everything inside it with the fallback. Wrap each panel in a boundary of its own, and one failure costs one panel.\n\nOne round the whole app is still worth having, as a last line of defence, so that the page says something rather than going blank.\n\nReact still reports a caught error in the console, so that you can find it. Real apps often add a `componentDidCatch(error, info)` method to the boundary, and send the error to a service that collects them.' },
          { t: 'choice', q: 'A page has a menu, a news panel and a chat panel, all inside one boundary. The chat panel breaks. What shows?',
            opts: ['The fallback, in place of all three', 'The menu and news, with the fallback for the chat', 'An empty page', 'All three, with the chat frozen'], a: 0,
            why: 'A boundary can’t tell which child broke. It replaces everything it holds. A boundary round each panel would have saved the other two.' },
          { t: 'code', q: 'The news panel breaks when the button is pressed, and takes the whole page with it. Write a `Boundary` class, and give each panel a boundary of its own, so that a broken panel shows `<p className="oops">This panel is unavailable</p>` and the rest carries on.',
            css: R4_OOPS,
            starter: R4_NEWS('', `      <News fail={fail} />
      <Weather />
`),
            must: [[/class\s+Boundary\s+extends\s+(React\.)?Component\b/, 'Write the boundary as a class, `class Boundary extends Component { … }`, and add `Component` to the import.'],
              [/static\s+getDerivedStateFromError\s*\(/, 'The boundary needs `static getDerivedStateFromError(error) { return { error: error }; }`, to turn a caught error into state.']],
            flow: [{ dom: [{ sel: '.news', text: 'Bridge reopens', msg: 'Before anything breaks, the news should show.' }, { sel: '.weather', msg: 'Before anything breaks, the weather should show.' }] },
              { click: '#break' },
              { dom: [{ sel: '.oops', text: 'This panel is unavailable', count: 1, msg: 'When the news breaks, its place should show `<p className="oops">This panel is unavailable</p>`. In `render`: `if (this.state.error) return <p className="oops">This panel is unavailable</p>;`, then `return this.props.children;`. And wrap `<News fail={fail} />` in `<Boundary>`.' },
                { sel: '.weather', text: 'Sunny, 21°C', msg: 'The weather should carry on when the news breaks. Give each panel a boundary of its own, rather than one round both.' },
                { sel: '#break', msg: 'The button should still be there: only the broken panel should be replaced.' }] }],
            nudge: 'The class needs a `state` with room for an error, the static method that fills it in, and a `render` that chooses between the fallback and `this.props.children`.',
            hint: '`class Boundary extends Component { state = { error: null }; static getDerivedStateFromError(error) { return { error: error }; } render() { if (this.state.error) return <p className="oops">This panel is unavailable</p>; return this.props.children; } }`. Then `<Boundary><News fail={fail} /></Boundary>` and `<Boundary><Weather /></Boundary>`.',
            sol: R4_NEWS(R4_BOUND(R4_FB_PANEL), `      <Boundary>
        <News fail={fail} />
      </Boundary>
      <Boundary>
        <Weather />
      </Boundary>
`) }
        ]
      },
      {
        id: 'r14l2', title: 'Loading code when it’s needed', blurb: 'Split an app into parts that download as they’re used',
        steps: [
          { t: 'learn', h: 'Download it later',
            md: 'A big app is a lot of code to download before anything shows. Parts that are rarely used, such as settings or a chart, can wait until they’re needed.\n\nIn a real project, `lazy(() => import("./Chart.jsx"))` tells the tools that build your app to put the chart in a file of its own, downloaded the first time it’s drawn. Loop runs everything in one page, so here a timer stands in for the download.\n\nWhile the code is on its way, the nearest `<Suspense>` above it shows its `fallback`. Show the chart, hide it, and show it again.',
            code: R4_CHART(`      done({ default: Chart });
`, true) },
          { t: 'choice', q: 'When is the chart’s code downloaded?',
            opts: ['The first time the chart is drawn', 'When the page first opens', 'Every time the chart is drawn', 'When the Suspense tag is pressed'], a: 0,
            why: 'Once it has arrived it’s kept, so the second time, the chart draws straight away.' },
          { t: 'choice', q: 'What does `<Suspense fallback={…}>` do?',
            opts: ['Shows the fallback while something inside it is still loading', 'Catches errors thrown inside it', 'Waits a fixed time before drawing', 'Hides its children until they’re pressed'], a: 0,
            why: 'A lazy component that isn’t ready yet tells the nearest Suspense above it to wait. When it’s ready, React draws it in the fallback’s place.' },
          { t: 'blank', q: 'Show a message while the settings load', code: `<Suspense ___={<p>Loading…</p>}>\n  <Settings />\n</Suspense>`, gaps: ['fallback'],
            opts: ['fallback', 'loading', 'placeholder', 'wait'],
            why: '`fallback` takes any JSX: a line of text, a spinner, or a grey shape of the thing to come.' },
          { t: 'learn', h: 'When the download fails',
            md: 'A download can fail, on a train going into a tunnel for instance. Then the lazy component throws the error, and it’s caught by the nearest error boundary, just like an error while drawing. Suspense handles the waiting, and the boundary handles the failing, so the two are often used together.\n\nThis download always fails. Show the chart.',
            code: R4_CHART(`      fail(new Error("You are offline"));
`, false) },
          { t: 'order', norun: true, q: 'Put the lines in order: make a lazy component, then show it with a fallback.',
            lines: ['const Map = lazy(() => import("./Map.jsx"));', 'function Page() {', '  return (', '    <Suspense fallback={<p>Loading…</p>}>', '      <Map />', '    </Suspense>', '  );', '}'],
            why: 'The lazy component is made once, at the top level. The page then draws it inside a Suspense, which covers the wait.' },
          { t: 'code', q: 'Settings are rarely opened, so load them only when they’re needed. Make a lazy `Settings` from `loadSettings`, and show it inside a `<Suspense>` whose fallback is `<p className="wait">Loading settings…</p>`.',
            starter: R4_SETTINGS('useState', '', `      {open && <SettingsPanel />}
`),
            must: [[/lazy\s*\(\s*(loadSettings|\(\)\s*=>\s*loadSettings\(\))\s*\)/, 'Make the lazy component with `const Settings = lazy(loadSettings);`, and add `lazy` to the import.']],
            flow: [{ dom: [{ sel: 'h2', count: 0, msg: 'The settings shouldn’t show until they’re opened.' }] },
              { click: '#toggle' },
              { dom: [{ sel: '.wait', text: /^Loading settings/, msg: 'While the settings are on their way, the fallback should show. Draw `<Settings />` inside `<Suspense fallback={<p className="wait">Loading settings…</p>}>`, and add `Suspense` to the import.' }, { sel: 'h2', count: 0, msg: 'The settings shouldn’t show until their code has arrived. Draw the lazy `Settings`, not `SettingsPanel`.' }] },
              { wait: 450 },
              { dom: [{ sel: 'h2', text: 'Settings', msg: 'Once the code has arrived, the settings should show.' }, { sel: '.wait', count: 0, msg: 'Once the settings are showing, the fallback should go.' }] },
              { click: '#toggle' }, { dom: [{ sel: 'h2', count: 0, msg: 'Close settings should hide them.' }] }, { click: '#toggle' },
              { dom: [{ sel: 'h2', text: 'Settings', msg: 'The second time, the code is already here, so the settings should show at once. Make `Settings` once, at the top level, outside `App`, so that the same lazy component is used each time.' }, { sel: '.wait', count: 0, msg: 'The second time, there’s nothing to wait for, so the fallback shouldn’t show.' }] }],
            nudge: 'Two pieces: a lazy component made once, outside `App`, and a Suspense round the place where it’s drawn.',
            hint: 'Import `lazy` and `Suspense`. Above `App`: `const Settings = lazy(loadSettings);`. In place of `<SettingsPanel />`: `{open && (<Suspense fallback={<p className="wait">Loading settings…</p>}><Settings /></Suspense>)}`.',
            sol: R4_SETTINGS('useState, lazy, Suspense', `
const Settings = lazy(loadSettings);
`, `      {open && (
        <Suspense fallback={
          <p className="wait">Loading settings…</p>
        }>
          <Settings />
        </Suspense>
      )}
`) }
        ]
      },
      {
        id: 'r14l3', title: 'Build: a dashboard that keeps going', blurb: 'Three stages: contain each failure, recover, and load a panel later', build: true,
        steps: [
          { t: 'learn', h: 'A dashboard with weak spots',
            md: 'A dashboard pulls together panels from different places, and some of them will fail. This one has a shares feed that’s down when the page opens, and a weather panel that breaks for a city it doesn’t know. As it stands, either one empties the page.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write a `Boundary` class whose fallback says which panel is down, in the form `<p className="oops">Shares is unavailable</p>`, using a `name` prop. Wrap each of the three panels in a boundary of its own, named Sales, Weather and Shares.',
            css: R4_OOPS,
            starter: R4_D0,
            must: [[/class\s+Boundary\s+extends\s+(React\.)?Component\b/, 'Write `class Boundary extends Component { … }`, as in the first lesson of this unit.'],
              [/static\s+getDerivedStateFromError\s*\(/, 'The boundary needs `static getDerivedStateFromError(error) { return { error: error }; }`.']],
            flow: [{ dom: [{ sel: '.oops', text: 'Shares is unavailable', msg: 'The shares feed is down when the page opens, so its panel should say `Shares is unavailable`. In the fallback, use the name: `<p className="oops">{this.props.name} is unavailable</p>`, and wrap Shares in `<Boundary name="Shares">`.' },
                { sel: '.sales', msg: 'The sales panel should show while the shares are down. Give each panel a boundary of its own.' }, { sel: '.weather', text: 'Leeds: Rain, 9°C', msg: 'The weather for Leeds should show while the shares are down.' }] },
              { type: ['select', 'Atlantis'] },
              { dom: [{ sel: '.oops', text: 'Weather is unavailable', msg: 'There’s no forecast for Atlantis, so the weather panel should say `Weather is unavailable`. Wrap it in `<Boundary name="Weather">`.' }, { sel: '.sales', msg: 'The sales should still show when the weather breaks.' }, { sel: 'select', msg: 'The city menu should still be there.' }] }],
            nudge: 'It’s the boundary from the first lesson, with one change: the fallback reads `this.props.name`.',
            hint: '`class Boundary extends Component { state = { error: null }; static getDerivedStateFromError(error) { return { error: error }; } render() { if (this.state.error) return <p className="oops">{this.props.name} is unavailable</p>; return this.props.children; } }`, then `<Boundary name="Sales"><Sales /></Boundary>` and the same for the other two.',
            sol: R4_D1 },
          { t: 'code', carry: true, q: 'Stage 2. Give the fallback a Try again button, `<button className="retry">`, that clears the error so the panel tries again. And when a different city is chosen, the weather panel should try again by itself: give its boundary `key={city}`.',
            css: R4_OOPS,
            starter: R4_D1 + `\n`,
            flow: [{ dom: [{ sel: '.oops', text: /^Shares is unavailable/, msg: 'The shares should still be unavailable when the page opens.' }, { sel: '.retry', text: 'Try again', msg: 'The fallback needs a button, `<button className="retry">Try again</button>`. Since it now holds a button too, a `<div className="oops">` round both suits it better than a `<p>`.' }] },
              { wait: 500 }, { click: '.retry' },
              { dom: [{ sel: '.shares', text: 'Shares up 0.4%', msg: 'By now the feed is back, so Try again should bring the shares in. Its `onClick` should call `this.setState({ error: null })`.' }, { sel: '.oops', count: 0, msg: 'Once the shares are back, no fallback should show.' }] },
              { type: ['select', 'Atlantis'] },
              { dom: [{ sel: '.oops', text: /^Weather is unavailable/, msg: 'Choosing Atlantis should still break the weather panel.' }] },
              { type: ['select', 'Bath'] },
              { dom: [{ sel: '.weather', text: 'Bath: Cloudy, 12°C', msg: 'Choosing Bath should bring the weather back by itself. A boundary keeps its error until it’s told otherwise, but a new `key` makes React start a fresh one: `<Boundary name="Weather" key={city}>`.' }, { sel: '.oops', count: 0, msg: 'With Bath chosen, no fallback should show.' }] }],
            nudge: 'Clearing the error is a `setState` call on the boundary. A key that changes with the city swaps the old boundary for a new one, which starts without an error.',
            hint: 'In the fallback: `<div className="oops">{this.props.name} is unavailable <button className="retry" onClick={() => this.setState({ error: null })}>Try again</button></div>`. And `<Boundary name="Weather" key={city}>`.',
            sol: R4_D2 },
          { t: 'code', carry: true, q: 'Stage 3. Add the chart from `loadChart` as a fourth panel, loaded only when it’s drawn. Make a lazy `Chart`, and draw it inside a `<Suspense>` whose fallback is `<p className="wait">Loading chart…</p>`, inside a boundary named Chart.',
            css: R4_OOPS,
            starter: R4_D2 + `\n`,
            must: [[/lazy\s*\(\s*(loadChart|\(\)\s*=>\s*loadChart\(\))\s*\)/, 'Make the lazy component at the top level with `const Chart = lazy(loadChart);`, and add `lazy` to the import.'],
              [/<Boundary\s+name=["']Chart["']/, 'Put the chart inside a boundary of its own, `<Boundary name="Chart">`, so that a failed download is caught too.']],
            flow: [{ dom: [{ sel: '.wait', text: /^Loading chart/, msg: 'While the chart’s code is on its way, `<p className="wait">Loading chart…</p>` should show. Draw `<Chart />` inside `<Suspense fallback={…}>`, and add `Suspense` to the import.' }, { sel: '.sales', msg: 'The other panels should show while the chart loads. Keep the Suspense round the chart alone.' }] },
              { wait: 450 },
              { dom: [{ sel: '.chart', text: 'Busiest day: Friday', msg: 'Once its code has arrived, the chart should show.' }, { sel: '.wait', count: 0, msg: 'Once the chart is showing, the fallback should go.' }] },
              { type: ['select', 'Atlantis'] },
              { dom: [{ sel: '.wait', count: 0, msg: 'Choosing a city made the chart load all over again. Make `Chart` once, at the top level, outside `App`, so that every draw uses the same lazy component.' }, { sel: '.chart', msg: 'The chart should carry on when the weather breaks.' }, { sel: '.oops', text: /^Weather is unavailable/, msg: 'Atlantis should still break the weather panel alone.' }] }],
            nudge: 'It’s the settings from the last lesson: a lazy component made once, and a Suspense round it. The boundary goes outside, so that a failed download is caught too.',
            hint: 'Import `lazy` and `Suspense`. At the top level: `const Chart = lazy(loadChart);`. Then a fourth panel: `<Boundary name="Chart"><Suspense fallback={<p className="wait">Loading chart…</p>}><Chart /></Suspense></Boundary>`.',
            sol: R4_D3,
            why: 'That’s a dashboard that degrades gracefully: each panel fails on its own, says so, recovers when it can, and the rarely needed chart costs nothing until it’s shown.' }
        ]
      }
    ]
  }
);

/* r15: state over time */
var R4_CLOCK = (set) => R4_IMP('useState, useEffect') + `export default function App() {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      ` + set + `;
    }, 1000);
    return () => clearInterval(id);
  }, []);
  return <p>Seconds: {secs}</p>;
}`;
var R4_THREE = R4_IMP('useState') + `export default function App() {
  const [score, setScore] = useState(0);
  function addThree() {
    setScore(score + 1);
    setScore(score + 1);
    setScore(score + 1);
  }
  function addThreeProperly() {
    setScore((s) => s + 1);
    setScore((s) => s + 1);
    setScore((s) => s + 1);
  }
  return (
    <div>
      <p>Score: {score}</p>
      <button onClick={addThree}>Add three</button>
      <button onClick={addThreeProperly}>
        Add three properly
      </button>
    </div>
  );
}`;
var R4_LATEST = R4_IMP('useState, useEffect, useRef') + `export default function App() {
  const [text, setText] = useState("");
  const latest = useRef(text);

  useEffect(() => {
    latest.current = text;
  }, [text]);

  useEffect(() => {
    const id = setInterval(() => {
      console.log("Saving: " + latest.current);
    }, 2000);
    return () => clearInterval(id);
  }, []);

  return (
    <textarea value={text} placeholder="Write a note"
      onChange={(e) => setText(e.target.value)} />
  );
}`;
var R4_WATCH = (set) => R4_IMP('useState, useEffect') + `export default function App() {
  const [tenths, setTenths] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      ` + set + `;
    }, 100);
    return () => clearInterval(id);
  }, [running]);

  function reset() {
    setRunning(false);
    setTenths(0);
  }

  return (
    <div>
      <p className="time">
        {(tenths / 10).toFixed(1)} s
      </p>
      <button id="go"
        onClick={() => setRunning(!running)}>
        {running ? "Stop" : "Start"}
      </button>
      <button id="reset" onClick={reset}>Reset</button>
    </div>
  );
}`;
var R4_HIST_SET = `  if (action.type === "set") {
    return {
      past: [...h.past, h.now],
      now: action.value,
      future: [],
    };
  }
`;
var R4_HIST_UNDO = `  if (action.type === "undo") {
    return {
      past: h.past.slice(0, -1),
      now: h.past[h.past.length - 1],
      future: [h.now, ...h.future],
    };
  }
`;
var R4_HIST_REDO = `  if (action.type === "redo") {
    return {
      past: [...h.past, h.now],
      now: h.future[0],
      future: h.future.slice(1),
    };
  }
`;
var R4_HIST = (redo) => `function history(h, action) {
` + R4_HIST_SET + R4_HIST_UNDO + (redo ? R4_HIST_REDO : '') + `  return h;
}
`;
var R4_COUNTH = (redo) => R4_IMP('useReducer') + `const start = { past: [], now: 0, future: [] };

` + R4_HIST(redo) + `
export default function App() {
  const [h, dispatch] = useReducer(history, start);
  const set = (value) =>
    dispatch({ type: "set", value: value });
  return (
    <div>
      <p>Count: {h.now}</p>
      <button onClick={() => set(h.now + 1)}>+1</button>
      <button onClick={() => set(h.now + 10)}>+10</button>
      <button disabled={h.past.length === 0}
        onClick={() => dispatch({ type: "undo" })}>
        Undo
      </button>
` + (redo ? `      <button disabled={h.future.length === 0}
        onClick={() => dispatch({ type: "redo" })}>
        Redo
      </button>
` : '') + `      <p>Before: {h.past.join(", ")}</p>
` + (redo ? `      <p>Undone: {h.future.join(", ")}</p>
` : '') + `    </div>
  );
}`;
var R4_SWATCH0 = R4_IMP('useState') + `const COLOURS = ["Red", "Green", "Blue"];

export default function App() {
  const [colour, setColour] = useState("White");
  return (
    <div>
      <p className="swatch">{colour}</p>
      {COLOURS.map((c) => (
        <button key={c} className="pick"
          onClick={() => setColour(c)}>
          {c}
        </button>
      ))}
    </div>
  );
}`;
var R4_SWATCH1 = R4_IMP('useReducer') + `const COLOURS = ["Red", "Green", "Blue"];

` + R4_HIST(true) + `
const start = { past: [], now: "White", future: [] };

export default function App() {
  const [h, dispatch] = useReducer(history, start);
  return (
    <div>
      <p className="swatch">{h.now}</p>
      {COLOURS.map((c) => (
        <button key={c} className="pick"
          onClick={() => dispatch({ type: "set", value: c })}>
          {c}
        </button>
      ))}
      <button id="undo" disabled={h.past.length === 0}
        onClick={() => dispatch({ type: "undo" })}>
        Undo
      </button>
      <button id="redo" disabled={h.future.length === 0}
        onClick={() => dispatch({ type: "redo" })}>
        Redo
      </button>
    </div>
  );
}`;
/* r15l3: the pixel painter */
var R4_PXCSS = '.grid{display:grid;grid-template-columns:repeat(6,34px);gap:3px;margin:8px 0}.px{width:34px;height:34px;margin:0;padding:0;border:1px solid #888;border-radius:4px}.ink[aria-pressed=true]{outline:3px solid #2457d6}';
var R4_PXGRID = (cells) => `      <div className="grid">
        {` + cells + `.map((c, i) => (
          <button key={i} className="px" data-c={c}
            aria-label={"Square " + (i + 1)}
            style={{ background: c || "white" }}
            onClick={() => paint(i)} />
        ))}
      </div>
`;
var R4_INKS = `      <div className="inks">
        {INKS.map((c) => (
          <button key={c} className="ink"
            aria-pressed={ink === c}
            onClick={() => setInk(c)}>
            {c}
          </button>
        ))}
      </div>
`;
var R4_PX0 = R4_IMP('useState') + `const INKS = ["black", "red", "gold"];
const EMPTY = Array(36).fill("");

export default function App() {
  const [ink, setInk] = useState("black");
  const [cells, setCells] = useState(EMPTY);

  function paint(i) {
  }

  const painted = 0;

  return (
    <div>
` + R4_INKS + R4_PXGRID('cells') + `      <p className="count">{painted} painted</p>
    </div>
  );
}`;
var R4_PX1 = R4_IMP('useState') + `const INKS = ["black", "red", "gold"];
const EMPTY = Array(36).fill("");

export default function App() {
  const [ink, setInk] = useState("black");
  const [cells, setCells] = useState(EMPTY);

  function paint(i) {
    setCells(cells.map((c, j) => (j === i ? ink : c)));
  }

  const painted = cells.filter((c) => c !== "").length;

  return (
    <div>
` + R4_INKS + R4_PXGRID('cells') + `      <p className="count">{painted} painted</p>
    </div>
  );
}`;
var R4_PXH = (limit) => R4_IMP('useState, useReducer') + `const INKS = ["black", "red", "gold"];
const EMPTY = Array(36).fill("");

function history(h, action) {
  if (action.type === "set") {
    return {
      past: ` + (limit ? `[...h.past, h.now].slice(-5)` : `[...h.past, h.now]`) + `,
      now: action.value,
      future: [],
    };
  }
` + R4_HIST_UNDO + R4_HIST_REDO + `  return h;
}

const start = { past: [], now: EMPTY, future: [] };

export default function App() {
  const [ink, setInk] = useState("black");
  const [h, dispatch] = useReducer(history, start);
  const cells = h.now;

  function paint(i) {
    const next = cells.map((c, j) => (j === i ? ink : c));
    dispatch({ type: "set", value: next });
  }

  const painted = cells.filter((c) => c !== "").length;

  return (
    <div>
` + R4_INKS + R4_PXGRID('cells') + `      <p className="count">{painted} painted</p>
      <button id="undo" disabled={h.past.length === 0}
        onClick={() => dispatch({ type: "undo" })}>
        Undo
      </button>
      <button id="redo" disabled={h.future.length === 0}
        onClick={() => dispatch({ type: "redo" })}>
        Redo
      </button>
` + (limit ? `      <button id="clear"
        onClick={() => dispatch({ type: "set", value: EMPTY })}>
        Clear
      </button>
` : '') + `    </div>
  );
}`;
var R4_PX2 = R4_PXH(false), R4_PX3 = R4_PXH(true);
var R4_CLICKS = (sel, n) => { var a = []; for (var i = 0; i < n; i++) a.push({ click: sel }); return a; };

COURSE_REACT.units.push(
  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'r15', title: 'State over time',
    lessons: [
      {
        id: 'r15l1', title: 'Old values in new code', blurb: 'Why a timer can see an old draw’s state, and how to fix it',
        steps: [
          { t: 'learn', h: 'A clock that sticks',
            md: 'This clock goes from 0 to 1, and stops there. The function given to `setInterval` was made during the first draw, when `secs` was 0, and it keeps seeing that 0 for ever. Every second, it sets the state to 0 plus 1 again.\n\nA function remembers the variables around it as they were when it was made. When it lives on in a timer, it’s looking at an old draw. This is called a stale closure.',
            code: R4_CLOCK('setSecs(secs + 1)') },
          { t: 'choice', q: 'Why does the clock stick at 1?',
            opts: ['The timer’s function still sees `secs` from the first draw', '`setInterval` only runs its function twice', 'React ignores state set from a timer', 'The effect runs again on every draw'], a: 0,
            why: 'The effect ran once, with an empty list, so its function was made once. The `secs` it sees is the one from that first draw: 0.' },
          { t: 'learn', h: 'Ask for the newest value',
            md: 'Hand the setter a function instead of a value. React calls it with the newest state, whichever draw the timer came from. The timer no longer reads `secs` at all, so the empty list is honest.',
            code: R4_CLOCK('setSecs((s) => s + 1)') },
          { t: 'blank', q: 'Count up from the newest value', code: `setInterval(() => {\n  setSecs((s) => ___);\n}, 1000);`, gaps: ['s + 1'],
            opts: ['s + 1', 'secs + 1', 's++', '1'],
            why: '`s` is whatever the state is when React gets round to this update. `secs` would be the stale value from the first draw.' },
          { t: 'learn', h: 'Several changes in one go',
            md: 'The same trap is in ordinary handlers. All three lines of `addThree` read the same `score`, from the draw the button belongs to, so all three ask for the same number.\n\nThe updater form queues three changes, each starting from the result of the one before.',
            code: R4_THREE },
          { t: 'choice', q: 'The score is 5. A handler calls `setScore(score + 1)` twice, then `setScore((s) => s * 2)`. What’s the score after?',
            opts: ['12', '14', '6', '10'], a: 0,
            why: 'Both of the first two ask for 6. The updater then starts from that 6 and doubles it.' },
          { t: 'learn', h: 'When a timer needs to read',
            md: 'Sometimes a timer has to read the newest state, not change it: an autosave, say. A ref helps. An effect copies the text into `latest.current` whenever it changes, and the timer reads the ref, which is always the same object, so the timer never goes stale.\n\nWrite something and wait for the next save. React 19.2 added a hook made for this, `useEffectEvent`. The ref works in every version.',
            code: R4_LATEST },
          { t: 'choice', q: 'A timer needs the current text, not the text from when it started. What can it read?',
            opts: ['A ref that an effect keeps up to date', 'The `text` variable from the first draw', 'A new piece of state made inside the timer', 'Nothing: timers can’t read state'], a: 0,
            why: 'The ref object stays the same from draw to draw, and its `current` is updated after every change, so reading it later gives the newest value.' },
          { t: 'fix', q: 'This stopwatch counts in tenths of a second, but it sticks at 0.1 s. Fix it so that it keeps counting while it runs.',
            starter: R4_WATCH('setTenths(tenths + 1)'),
            must: [[/setTenths\s*\(\s*\(?\s*\w+\s*\)?\s*=>/, 'Hand the setter a function, so that each tick starts from the newest value: `setTenths((t) => t + 1)`. Keep the effect’s list as `[running]`.']],
            flow: [{ click: '#go' }, { wait: 700 },
              { dom: [{ sel: '.time', text: /^(0\.[3-9]|[1-9]\.\d) s$/, msg: 'After a moment of running, the time should have passed 0.2 s. Hand the setter a function: `setTenths((t) => t + 1)`.' }] },
              { click: '#go' }, { click: '#reset' },
              { dom: [{ sel: '.time', text: '0.0 s', msg: 'Reset should put the time back to 0.0 s.' }] }, { wait: 250 },
              { dom: [{ sel: '.time', text: '0.0 s', msg: 'After Reset, the time should stay at 0.0 s. Keep the clean-up that clears the timer.' }] }],
            nudge: 'Every tick asks for the same number, because the timer’s function only knows the `tenths` from the draw where Start was pressed.',
            hint: 'Change `setTenths(tenths + 1)` to `setTenths((t) => t + 1)`.',
            sol: R4_WATCH('setTenths((t) => t + 1)') }
        ]
      },
      {
        id: 'r15l2', title: 'Undo and redo', blurb: 'Keep the past, and walk back through it',
        steps: [
          { t: 'learn', h: 'Keep every version',
            md: 'To undo, an app has to remember what came before. Keep three things: the versions before this one, this one, and the versions that have been undone, which are what Redo brings back.\n\nA reducer suits it, because every change goes through one place. Setting a new value pushes the current one onto `past`, and empties `future`.\n\nAdd a few times, then undo.',
            code: R4_COUNTH(false) },
          { t: 'choice', q: 'Why does a new change empty `future`?',
            opts: ['The undone versions belong to a path you’ve left', 'To save memory', 'A reducer can only hold two arrays', 'It doesn’t have to: it’s a matter of taste'], a: 0,
            why: 'Undo twice and then do something new, and you’ve started a different story. Redoing the old steps on top of it would mix the two.' },
          { t: 'learn', h: 'Redo is undo in reverse',
            md: 'Undo moves the present to the front of `future`, and takes the last of `past`. Redo does the opposite: it moves the present to the end of `past`, and takes the first of `future`.\n\nEach button is disabled when its list is empty, so it can never ask for something that isn’t there.',
            code: R4_COUNTH(true) },
          { t: 'blank', q: 'Finish the redo', code: `return {\n  past: [...h.past, h.now],\n  now: h.future[0],\n  future: h.future.___(1),\n};`, gaps: ['slice'],
            opts: ['slice', 'splice', 'push', 'pop'],
            why: '`slice(1)` makes a new array without the first item, and leaves the old one untouched, as state should be.' },
          { t: 'spot', q: 'This undo works, but it breaks one of React’s rules. Which line changes the old state, instead of making new state?',
            code: `function history(h, action) {\n  if (action.type === "undo") {\n    const prev = h.past.pop();\n    return {\n      past: h.past,\n      now: prev,\n      future: [h.now, ...h.future],\n    };\n  }\n  return h;\n}`, a: 3,
            why: '`pop` removes the last item from the array that belongs to the old state. In Strict Mode, React runs reducers twice to catch exactly this, and two versions would vanish. `h.past.slice(0, -1)` makes a new array instead.' },
          { t: 'choice', q: 'The history is `past: [1, 2]`, `now: 3`, `future: []`. You undo twice, then set 7. What’s in `past` and `future`?',
            opts: ['`past: [1]` and `future: []`', '`past: [1, 2, 3]` and `future: []`', '`past: []` and `future: [2, 3]`', '`past: [1]` and `future: [2, 3]`'], a: 0,
            why: 'Two undos leave `now` at 1, with `past` empty and `future` holding 2 and 3. Setting 7 pushes 1 onto `past`, and empties `future`.' },
          { t: 'code', q: 'Add Undo and Redo to this colour picker. Keep the colours in a history with `useReducer`, starting from White. Give the buttons the ids `undo` and `redo`, and disable each one when there’s nothing for it to do.',
            starter: R4_SWATCH0,
            must: [[/useReducer\s*\(/, 'Keep the history in a reducer: `const [h, dispatch] = useReducer(history, start);`, and add `useReducer` to the import.']],
            flow: [{ dom: [{ sel: '.swatch', text: 'White', msg: 'The swatch should start at White.' }, { sel: '#undo', msg: 'Add an Undo button with `id="undo"`.' }, { sel: '#redo', msg: 'Add a Redo button with `id="redo"`.' }, { sel: '#undo[disabled]', msg: 'With nothing done yet, Undo should be disabled: `disabled={h.past.length === 0}`.' }, { sel: '#redo[disabled]', msg: 'With nothing undone, Redo should be disabled: `disabled={h.future.length === 0}`.' }] },
              { click: '.pick' }, { click: '.pick', nth: 2 },
              { dom: [{ sel: '.swatch', text: 'Blue', msg: 'Choosing Red and then Blue should show Blue. Each colour button should dispatch `{ type: "set", value: c }`.' }] },
              { click: '#undo' },
              { dom: [{ sel: '.swatch', text: 'Red', msg: 'Undo should go back to the colour before, Red. Take the last item of `past`, and move `now` to the front of `future`.' }] },
              { click: '#undo' },
              { dom: [{ sel: '.swatch', text: 'White', msg: 'A second Undo should go back to White.' }, { sel: '#undo[disabled]', msg: 'Back at the start, Undo should be disabled again.' }] },
              { click: '#redo' },
              { dom: [{ sel: '.swatch', text: 'Red', msg: 'Redo should bring Red back. Take the first item of `future`, and move `now` onto the end of `past`.' }] },
              { click: '.pick', nth: 1 },
              { dom: [{ sel: '.swatch', text: 'Green', msg: 'Choosing Green should show Green.' }, { sel: '#redo[disabled]', msg: 'A new choice should empty the redo trail, so Redo is disabled. Set `future: []` when setting a colour.' }] },
              { click: '#undo' }, { dom: [{ sel: '.swatch', text: 'Red', msg: 'Undo after choosing Green should go back to Red.' }] }],
            nudge: 'The reducer from this lesson works for colours as well as numbers. Only the starting value and the buttons change.',
            hint: 'Copy the `history` reducer, with set, undo and redo. Then `const [h, dispatch] = useReducer(history, { past: [], now: "White", future: [] });`. Show `h.now`, make each colour button `dispatch({ type: "set", value: c })`, and add `<button id="undo" disabled={h.past.length === 0} onClick={() => dispatch({ type: "undo" })}>Undo</button>`, and the same for Redo with `h.future`.',
            sol: R4_SWATCH1 }
        ]
      },
      {
        id: 'r15l3', title: 'Build: a pixel painter', blurb: 'Three stages: paint, undo and redo, and a history with a limit', build: true,
        steps: [
          { t: 'learn', h: 'Thirty-six squares',
            md: 'This build makes a small pixel painter: three inks, a six by six grid, and a history you can walk through. Painting is a change to an array in state, made the way React likes: a new array each time.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Make a square take the chosen ink when it’s pressed, by setting `cells` to a new array where only that square has changed. Work out `painted`, the number of squares that aren’t empty.',
            css: R4_PXCSS,
            starter: R4_PX0,
            flow: [{ dom: [{ sel: '.count', text: '0 painted', msg: 'Before anything is painted, the line should say 0 painted.' }] },
              { click: '.px' },
              { dom: [{ sel: '.px[data-c="black"]', count: 1, msg: 'Pressing the first square should paint it black. In `paint`: `setCells(cells.map((c, j) => (j === i ? ink : c)));`.' }, { sel: '.count', text: '1 painted', msg: 'With one square painted, the line should say 1 painted. Count with `cells.filter((c) => c !== "").length`.' }] },
              { click: '.ink', nth: 1 }, { click: '.px', nth: 7 },
              { dom: [{ sel: '.px[data-c="red"]', count: 1, msg: 'After choosing red, pressing a square should paint it red.' }, { sel: '.px[data-c="black"]', count: 1, msg: 'Painting a second square should leave the first one as it was.' }, { sel: '.count', text: '2 painted', msg: 'The line should now say 2 painted.' }] },
              { click: '.px' },
              { dom: [{ sel: '.px[data-c="red"]', count: 2, msg: 'Painting over the black square in red should turn it red.' }, { sel: '.count', text: '2 painted', msg: 'Painting over a square doesn’t add one, so the line should still say 2 painted.' }] }],
            nudge: 'Make a new array the same as the old one, except at position `i`. `map` hands over each position as its second argument.',
            hint: 'In `paint`: `setCells(cells.map((c, j) => (j === i ? ink : c)));`. And `const painted = cells.filter((c) => c !== "").length;`.',
            sol: R4_PX1 },
          { t: 'code', carry: true, q: 'Stage 2. Add Undo and Redo, with the ids `undo` and `redo`, each disabled when there’s nothing for it to do. Keep the grid in a history reducer: `now` is the array of squares, and painting sets a new one.',
            css: R4_PXCSS,
            starter: R4_PX1 + `\n`,
            must: [[/useReducer\s*\(/, 'Keep the squares in a history reducer, `useReducer(history, start)`, and add `useReducer` to the import.']],
            flow: [{ dom: [{ sel: '#undo[disabled]', msg: 'Add `<button id="undo">`, disabled while there’s nothing to undo: `disabled={h.past.length === 0}`.' }, { sel: '#redo[disabled]', msg: 'Add `<button id="redo">`, disabled while there’s nothing to redo.' }] },
              { click: '.px' }, { click: '.px', nth: 1 }, { click: '.px', nth: 2 },
              { dom: [{ sel: '.count', text: '3 painted', msg: 'Painting three squares should say 3 painted. In `paint`, work out the new array and `dispatch({ type: "set", value: next })`.' }] },
              { click: '#undo' },
              { dom: [{ sel: '.count', text: '2 painted', msg: 'Undo should take back the last square painted.' }, { sel: '.px[data-c="black"]', count: 2, msg: 'After Undo, only the first two squares should still be painted.' }] },
              { click: '#undo' }, { click: '#redo' },
              { dom: [{ sel: '.count', text: '2 painted', msg: 'Undo and then Redo should leave two squares painted.' }] },
              { click: '.px', nth: 9 },
              { dom: [{ sel: '.count', text: '3 painted', msg: 'Painting again should add to the picture.' }, { sel: '#redo[disabled]', msg: 'Painting something new should empty the redo trail, so Redo is disabled.' }] }],
            nudge: 'The reducer from the last lesson doesn’t care what `now` holds. Here it holds a whole array of squares.',
            hint: 'Add the `history` reducer, and `const [h, dispatch] = useReducer(history, { past: [], now: EMPTY, future: [] });` in place of the `cells` state, then `const cells = h.now;`. In `paint`: `const next = cells.map((c, j) => (j === i ? ink : c)); dispatch({ type: "set", value: next });`. Then the two buttons, as in the last lesson.',
            sol: R4_PX2 },
          { t: 'code', carry: true, q: 'Stage 3. Keep at most the last 5 versions in `past`, so the history can’t grow for ever. And add a Clear button, `id="clear"`, that empties the grid in a way that can be undone.',
            css: R4_PXCSS,
            starter: R4_PX2 + `\n`,
            flow: R4_CLICKS('.px', 1).concat([{ click: '.px', nth: 1 }, { click: '.px', nth: 2 }, { click: '.px', nth: 3 }, { click: '.px', nth: 4 }, { click: '.px', nth: 5 }, { click: '.px', nth: 6 },
              { dom: [{ sel: '.count', text: '7 painted', msg: 'Painting seven squares should say 7 painted.' }] }], R4_CLICKS('#undo', 7), [
              { dom: [{ sel: '.count', text: '2 painted', msg: 'Only the last 5 versions should be kept, so pressing Undo again and again should stop with 2 squares painted. When setting, keep `[...h.past, h.now].slice(-5)`.' }, { sel: '#undo[disabled]', msg: 'Once the 5 kept versions have been undone, Undo should be disabled.' }] }], R4_CLICKS('#redo', 5), [
              { dom: [{ sel: '.count', text: '7 painted', msg: 'Redoing all 5 should bring back all 7 squares.' }] },
              { click: '#clear' },
              { dom: [{ sel: '.count', text: '0 painted', msg: 'Clear should empty the grid. Make it dispatch `{ type: "set", value: EMPTY }`, so that it goes into the history.' }] },
              { click: '#undo' },
              { dom: [{ sel: '.count', text: '7 painted', msg: 'Undo after Clear should bring the picture back. Clearing should be an ordinary set, not a fresh start.' }] }]),
            nudge: 'A negative number in `slice` counts from the end. And Clear is just another picture: an empty one.',
            hint: 'In the reducer’s set: `past: [...h.past, h.now].slice(-5),`. Then `<button id="clear" onClick={() => dispatch({ type: "set", value: EMPTY })}>Clear</button>`.',
            sol: R4_PX3,
            why: 'That’s the heart of every editor’s undo button: versions kept as values, a reducer that walks through them, and a limit so the past doesn’t fill the memory.' }
        ]
      }
    ]
  }
);

/* r16: data from outside */
var R4_TITLES = ['Tide times for the weekend', 'The market moves to Saturdays', 'A new path along the river', 'Swimming pool opening hours', 'Library books go digital',
  'Choir looks for new voices', 'Roadworks on the high street', 'Allotments open for sign-up', 'Bus timetable changes', 'Litter pick this Sunday',
  'Cinema shows silent films', 'Bake sale raises £400', 'Bridge reopens after repairs'];
var R4_POSTS = R4_TITLES.map(function (t, i) { return { id: i + 1, title: t }; });
var R4_PAGES = { 'https://api.loop.dev/posts?': function (req) {
  var p = +req.query.page || 1, items = R4_POSTS.slice((p - 1) * 5, p * 5);
  return { $: 200, wait: 150, body: { items: items, next: p * 5 < R4_POSTS.length ? p + 1 : null } };
} };
var R4_POSTAPP = (more, button) => R4_IMP('useState') + `const API = "https://api.loop.dev/posts?page=";

export default function App() {
  const [posts, setPosts] = useState([]);
  const [next, setNext] = useState(1);
  const [busy, setBusy] = useState(false);

  async function more() {
` + more + `  }

  return (
    <div>
      <ul>
        {posts.map((p) => (
          <li key={p.id}>{p.title}</li>
        ))}
      </ul>
` + button + `    </div>
  );
}`;
var R4_MORE = `    setBusy(true);
    const res = await fetch(API + next);
    const page = await res.json();
    setPosts((old) => [...old, ...page.items]);
    setNext(page.next);
    setBusy(false);
`;
var R4_MOREBTN = `      {next !== null && (
        <button onClick={more} disabled={busy}>
          {busy ? "Loading…" : "Load more"}
        </button>
      )}
`;
var R4_BASKET = R4_IMP('useSyncExternalStore') + `let items = [];
const listeners = new Set();

const basket = {
  read: () => items,
  add(name) {
    items = [...items, name];
    listeners.forEach((tell) => tell());
  },
  subscribe(tell) {
    listeners.add(tell);
    return () => listeners.delete(tell);
  },
};

function useBasket() {
  return useSyncExternalStore(
    basket.subscribe, basket.read);
}

function Badge() {
  const list = useBasket();
  return <p>Basket: {list.length}</p>;
}

function Shop() {
  return (
    <div>
      <button onClick={() => basket.add("Tea")}>
        Add tea
      </button>
      <button onClick={() => basket.add("Jam")}>
        Add jam
      </button>
    </div>
  );
}

function Summary() {
  const list = useBasket();
  return <p>In it: {list.join(", ") || "nothing"}</p>;
}

export default function App() {
  return (
    <div>
      <Badge />
      <Shop />
      <Summary />
    </div>
  );
}`;
var R4_THEME = (imp, hook, read) => R4_IMP(imp) + `let current = "light";
const listeners = new Set();

const themes = {
  read: () => current,
  flip() {
    current = current === "light" ? "dark" : "light";
    listeners.forEach((tell) => tell());
  },
  subscribe(tell) {
    listeners.add(tell);
    return () => listeners.delete(tell);
  },
};

` + hook + `
function Header() {
  const theme = ` + read + `;
  return <h2>Theme: {theme}</h2>;
}

function Footer() {
  const theme = ` + read + `;
  return (
    <p className="foot">
      {theme === "dark" ? "Dark" : "Light"} mode is on
    </p>
  );
}

export default function App() {
  return (
    <div>
      <Header />
      <button id="flip" onClick={() => themes.flip()}>
        Switch theme
      </button>
      <Footer />
    </div>
  );
}`;
/* r16l3: a feed with a cache */
var R4_FEED_NET = { 'https://api.loop.dev/feed/news': function (req) {
  var base = [{ id: 1, title: 'Bridge reopens after repairs' }, { id: 2, title: 'The market moves to Saturdays' }, { id: 3, title: 'A new path along the river' }];
  if (req.n === 2) return { $: 500, wait: 120, body: { error: 'The feed is down' } };
  return { $: 200, wait: 120, body: { items: req.n === 0 ? base : [{ id: 4, title: 'Late trains for the festival' }].concat(base) } };
}, 'https://api.loop.dev/feed/sport': { $: 200, wait: 120, body: { items: [{ id: 11, title: 'Town win the cup' }, { id: 12, title: 'Pool reopens in May' }] } } };
var R4_LOAD1 = `  async load(topic) {
    const res = await fetch(API + topic);
    const data = await res.json();
    feed.save(topic, { items: data.items });
  },
`;
var R4_LOAD2 = `  async load(topic) {
    const old = feed.read(topic);
    if (old) feed.save(topic, { ...old, updating: true });
    const res = await fetch(API + topic);
    const data = await res.json();
    feed.save(topic, { items: data.items });
  },
`;
var R4_LOAD3 = `  async load(topic) {
    const old = feed.read(topic);
    if (old) feed.save(topic, { ...old, updating: true });
    try {
      const res = await fetch(API + topic);
      if (!res.ok) throw new Error("failed");
      const data = await res.json();
      feed.save(topic, { items: data.items });
    } catch (err) {
      const saved = feed.read(topic);
      feed.save(topic, {
        items: saved ? saved.items : [],
        failed: true,
      });
    }
  },
`;
var R4_FEED0 = `function Feed({ topic }) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    setItems(null);
    fetch(API + topic)
      .then((res) => res.json())
      .then((data) => setItems(data.items));
  }, [topic]);
  if (!items) return <p className="wait">Loading…</p>;
  return (
    <ul>
      {items.map((x) => <li key={x.id}>{x.title}</li>)}
    </ul>
  );
}
`;
var R4_FEEDX = (effect, extra) => `function Feed({ topic }) {
  const entry = useSyncExternalStore(
    feed.subscribe, () => feed.read(topic));
  useEffect(() => {
` + effect + `  }, [topic]);
  if (!entry) return <p className="wait">Loading…</p>;
  return (
    <div>
` + extra + `      <ul>
        {entry.items.map((x) => (
          <li key={x.id}>{x.title}</li>
        ))}
      </ul>
    </div>
  );
}
`;
var R4_FEEDAPP = (imp, load, comp, refresh) => R4_IMP(imp) + `const API = "https://api.loop.dev/feed/";

const cache = new Map();
const listeners = new Set();

const feed = {
  read: (topic) => cache.get(topic),
  save(topic, entry) {
    cache.set(topic, entry);
    listeners.forEach((tell) => tell());
  },
  subscribe(tell) {
    listeners.add(tell);
    return () => listeners.delete(tell);
  },
` + load + `};

` + comp + `
export default function App() {
  const [topic, setTopic] = useState("news");
  return (
    <div>
      <button id="news"
        onClick={() => setTopic("news")}>
        News
      </button>
      <button id="sport"
        onClick={() => setTopic("sport")}>
        Sport
      </button>
` + refresh + `      <Feed topic={topic} />
    </div>
  );
}`;
var R4_UPD = `      {entry.updating && (
        <p className="updating">Updating…</p>
      )}
`;
var R4_FAILED = `      {entry.failed && (
        <p className="problem" role="alert">
          Showing saved stories
        </p>
      )}
`;
var R4_REFRESH = `      <button id="refresh"
        onClick={() => feed.load(topic)}>
        Refresh
      </button>
`;
var R4_FD0 = R4_FEEDAPP('useState, useEffect, useSyncExternalStore', R4_LOAD1, R4_FEED0, '');
var R4_FD1 = R4_FEEDAPP('useState, useEffect, useSyncExternalStore', R4_LOAD1, R4_FEEDX(`    if (!feed.read(topic)) feed.load(topic);
`, ''), '');
var R4_FD2 = R4_FEEDAPP('useState, useEffect, useSyncExternalStore', R4_LOAD2, R4_FEEDX(`    feed.load(topic);
`, R4_UPD), '');
var R4_FD3 = R4_FEEDAPP('useState, useEffect, useSyncExternalStore', R4_LOAD3, R4_FEEDX(`    feed.load(topic);
`, R4_UPD + R4_FAILED), R4_REFRESH);
var R4_ALERT = '.problem{color:#b00020}.updating{color:#555;font-size:14px}';

COURSE_REACT.units.push(
  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'r16', title: 'Data from outside',
    lessons: [
      {
        id: 'r16l1', title: 'Page by page', blurb: 'Load a long list a page at a time',
        steps: [
          { t: 'learn', h: 'A page at a time',
            md: 'A long list, such as a feed or a set of search results, arrives a page at a time. Each answer holds some items, and says which page comes next, or `null` when there are no more.\n\nLoad more adds the next page to the end of the list. Keep pressing until the button goes.',
            net: R4_PAGES,
            code: R4_POSTAPP(R4_MORE, R4_MOREBTN) },
          { t: 'choice', q: 'Why `setPosts((old) => [...old, ...page.items])`, rather than `setPosts([...posts, ...page.items])`?',
            opts: ['The page arrives later, and by then `posts` may be out of date', 'The spread doesn’t work on state', 'It makes the request quicker', 'React won’t take a plain array after an `await`'], a: 0,
            why: '`more` is a function from one draw, and it waits for the network. Whatever else happens meanwhile, the updater starts from the newest list.' },
          { t: 'choice', q: 'The answer says `next: null`. What should the app do?',
            opts: ['Take the Load more button away: there are no more pages', 'Ask the server for page `null` next', 'Start again from page 1 and load it all', 'Show an error, because the answer is broken'], a: 0,
            why: 'The server is the one that knows where the list ends. `null` is its way of saying so.' },
          { t: 'learn', h: 'Pressing twice',
            md: 'Press Load more twice in quick succession, and both presses ask for the same page, because `next` hasn’t changed yet. The list would get the same posts twice, and React would complain about two items with the same key.\n\nThat’s why the button is disabled while `busy` is true. It closes the gap between asking and hearing back.' },
          { t: 'blank', q: 'Stop a second press while a page is loading', code: `<button onClick={more} ___={busy}>\n  Load more\n</button>`, gaps: ['disabled'],
            opts: ['disabled', 'hidden', 'busy', 'readOnly'],
            why: 'A disabled button ignores presses, and looks it, so nobody wonders why nothing happened.' },
          { t: 'learn', h: 'Cursors',
            md: 'Many real APIs hand back a cursor instead of a page number: a string that marks where the last page ended, such as `"after": "p_812"`. The next request sends it back, with something like `?after=p_812`.\n\nIt’s used just like `next`, but it copes better when new posts arrive while someone is reading. With page numbers, a new post at the top pushes everything down one, and the next page starts with a post they’ve already seen.' },
          { t: 'choice', q: 'Why do feeds that change often prefer cursors to page numbers?',
            opts: ['A cursor marks a place that stays put when new items arrive', 'Cursors are shorter to type than page numbers', 'Page numbers can’t go above 99 in most APIs', 'Cursors make the server skip the database'], a: 0,
            why: '“Page 2” means different posts once the list has grown. “After post p_812” still means the same place.' },
          { t: 'code', q: 'Make Load more work. Each press fetches `API + next`, adds that page’s `items` to the end of the list, and remembers the `next` it sends back. While a page is loading, disable the button. Once `next` is null, take the button away.',
            net: R4_PAGES,
            starter: R4_POSTAPP(`    // fetch the next page here
`, `      <button onClick={more}>Load more</button>
`),
            flow: [{ click: 'button' }, { wait: 260 },
              { dom: [{ sel: 'li', count: 5, msg: 'The first press should list the first page’s five posts. In `more`: `const res = await fetch(API + next);`, `const page = await res.json();`, then `setPosts((old) => [...old, ...page.items]);`.' }, { sel: 'li', text: 'Tide times for the weekend', msg: 'The first post should be Tide times for the weekend.' }] },
              { click: 'button' }, { click: 'button' }, { wait: 300 },
              { sent: /page=2$/, msg: 'The second press should ask for page 2. Remember where to go next with `setNext(page.next);`.' },
              { sent: /page=2$/, count: 1, msg: 'Two quick presses asked for page 2 twice. Disable the button while a page is loading: `setBusy(true)` before the `fetch`, `setBusy(false)` after, and `disabled={busy}` on the button.' },
              { dom: [{ sel: 'li', count: 10, msg: 'After the second page, ten posts should be listed, each once.' }] },
              { click: 'button' }, { wait: 300 },
              { dom: [{ sel: 'li', count: 13, msg: 'The third page has the last three posts, so 13 should be listed.' }, { sel: 'button', count: 0, msg: 'After the last page, `next` is null, so Load more should go: `{next !== null && <button …>Load more</button>}`.' }] }],
            nudge: 'Three pieces of state are already there: the posts so far, the page to ask for next, and whether a request is out.',
            hint: 'In `more`: `setBusy(true); const res = await fetch(API + next); const page = await res.json(); setPosts((old) => [...old, ...page.items]); setNext(page.next); setBusy(false);`. Then `{next !== null && <button onClick={more} disabled={busy}>Load more</button>}`.',
            sol: R4_POSTAPP(R4_MORE, R4_MOREBTN) }
        ]
      },
      {
        id: 'r16l2', title: 'A store outside React', blurb: 'Share data that doesn’t belong to any one component',
        steps: [
          { t: 'learn', h: 'A store',
            md: 'Some data doesn’t belong to any one component: who’s signed in, what’s in the basket, whether the device is online. It can live in an ordinary object outside React, called a store, as long as components hear when it changes.\n\nThis store has three parts: `read` gives the current value, `add` changes it, and `subscribe` lets a listener ask to be told about changes. Add some things, and both parts of the page keep up.',
            code: R4_BASKET },
          { t: 'learn', h: '`useSyncExternalStore`',
            md: '`useSyncExternalStore(subscribe, read)` connects a component to a store. React subscribes when the component appears, and unsubscribes when it goes. Whenever the store says something changed, React calls `read`, and draws the component again if the answer is different.\n\nWrapping it in a hook of your own, `useBasket`, keeps the details in one place. This is how libraries such as Redux and Zustand connect their stores to React.' },
          { t: 'blank', q: 'Connect a component to the basket', code: `const list = useSyncExternalStore(\n  basket.___, basket.read);`, gaps: ['subscribe'],
            opts: ['subscribe', 'add', 'listeners', 'read'],
            why: 'The first argument signs up for news of changes. The second reads the value when there is news.' },
          { t: 'choice', q: 'Why does `add` make a new array, rather than pushing onto `items`?',
            opts: ['React compares what `read` gives back, and the same array looks unchanged', 'Arrays kept outside React can’t be pushed to', '`push` is too slow for a store with listeners', 'Listeners can only be told about brand new arrays'], a: 0,
            why: 'React checks the answer from `read` against the last one with `Object.is`. Push onto the same array, and nothing seems to have changed, so nothing is drawn again.' },
          { t: 'choice', q: 'What must `read` never do?',
            opts: ['Give back a new object when nothing has changed', 'Give back an array of items', 'Be called more than once per draw', 'Give back a number or a string'], a: 0,
            why: 'React calls `read` on every draw. If the answer is new every time, React thinks the store is always changing, and draws again and again until it gives up with an error.' },
          { t: 'code', q: 'This page has a theme store, but the header and footer don’t change when the theme is switched. Write a hook, `useTheme`, that returns the store’s current theme with `useSyncExternalStore`, and use it in both `Header` and `Footer`.',
            starter: R4_THEME('useSyncExternalStore', `// write useTheme here
`, 'themes.read()'),
            must: [[/function\s+useTheme\s*\(|const\s+useTheme\s*=/, 'Write a hook called `useTheme`: `function useTheme() { … }`.'],
              [/useSyncExternalStore\s*\(/, 'Inside `useTheme`, return `useSyncExternalStore(themes.subscribe, themes.read)`.']],
            flow: [{ dom: [{ sel: 'h2', text: 'Theme: light', msg: 'The header should start by saying Theme: light.' }] },
              { click: '#flip' },
              { dom: [{ sel: 'h2', text: 'Theme: dark', msg: 'After the switch, the header should say Theme: dark. In `Header`, get the theme from `useTheme()`, which returns `useSyncExternalStore(themes.subscribe, themes.read)`.' }, { sel: '.foot', text: 'Dark mode is on', msg: 'The footer should change too. Use `useTheme()` in `Footer` as well.' }] },
              { click: '#flip' },
              { dom: [{ sel: 'h2', text: 'Theme: light', msg: 'Switching again should go back to Theme: light.' }, { sel: '.foot', text: 'Light mode is on', msg: 'The footer should say Light mode is on again.' }] }],
            nudge: 'Reading the store once gives its value at that moment, and nothing more. The hook also signs the component up for changes.',
            hint: '`function useTheme() { return useSyncExternalStore(themes.subscribe, themes.read); }`. Then in both components, `const theme = useTheme();`.',
            sol: R4_THEME('useSyncExternalStore', `function useTheme() {
  return useSyncExternalStore(
    themes.subscribe, themes.read);
}
`, 'useTheme()') }
        ]
      },
      {
        id: 'r16l3', title: 'Build: a feed with a memory', blurb: 'Three stages: a cache, quick return visits, and a refresh that can fail', build: true,
        steps: [
          { t: 'learn', h: 'Fetch less, show more',
            md: 'Going back to a page you’ve just seen shouldn’t mean staring at Loading… again. This build keeps every answer in a store outside React, a cache, so that a return visit is instant. Then it keeps the cache fresh, and copes when the server lets it down.\n\nLibraries such as TanStack Query do this in real apps. Building a small one shows what they’re doing for you.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. `Feed` asks the server on every visit. Use the store instead: read the topic’s entry with `useSyncExternalStore`, and in the effect, call `feed.load(topic)` only when the cache has nothing for that topic yet. While there’s no entry, show Loading… as now, and otherwise list `entry.items`.',
            net: R4_FEED_NET,
            starter: R4_FD0,
            flow: [{ wait: 220 },
              { dom: [{ sel: 'li', count: 3, msg: 'The news should load at the start, and list three stories.' }] },
              { click: '#sport' }, { wait: 220 },
              { dom: [{ sel: 'li', count: 2, msg: 'Sport should list two stories.' }] },
              { click: '#news' },
              { dom: [{ sel: 'li', count: 3, msg: 'Going back to news should show its three stories at once, from the cache, with no Loading… in between. Read the entry with `useSyncExternalStore(feed.subscribe, () => feed.read(topic))`.' }, { sel: '.wait', count: 0, msg: 'News is already in the cache, so Loading… shouldn’t show.' }] },
              { sent: 'https://api.loop.dev/feed/news', count: 1, msg: 'News was already in the cache, so it shouldn’t be asked for again. In the effect: `if (!feed.read(topic)) feed.load(topic);`.' }],
            nudge: 'The store already knows how to load and save. `Feed` only has to read from it, and ask it to load when there’s nothing there.',
            hint: 'Replace the state and effect in `Feed` with `const entry = useSyncExternalStore(feed.subscribe, () => feed.read(topic));` and `useEffect(() => { if (!feed.read(topic)) feed.load(topic); }, [topic]);`. Then `if (!entry) return <p className="wait">Loading…</p>;`, and map over `entry.items`.',
            sol: R4_FD1 },
          { t: 'code', carry: true, q: 'Stage 2. Show what’s cached at once, but check the server for news in the background too. Call `feed.load(topic)` on every visit. In `load`, if there’s an entry already, save a copy of it with `updating: true` before asking, so the old stories stay on screen. Show `<p className="updating">Updating…</p>` above the list while it’s updating.',
            css: R4_ALERT, net: R4_FEED_NET,
            starter: R4_FD1 + `\n`,
            flow: [{ wait: 220 }, { click: '#sport' }, { wait: 220 }, { click: '#news' },
              { dom: [{ sel: 'li', count: 3, msg: 'Going back to news should still show the cached stories at once.' }, { sel: '.updating', text: /^Updating/, msg: 'While news is checked again, `<p className="updating">Updating…</p>` should show above the stories. In `load`: `const old = feed.read(topic); if (old) feed.save(topic, { ...old, updating: true });` before the `fetch`, and draw the line when `entry.updating` is true.' }] },
              { wait: 260 },
              { sent: 'https://api.loop.dev/feed/news', count: 2, msg: 'News should be asked for again on the second visit. Call `feed.load(topic)` in the effect every time.' },
              { dom: [{ sel: 'li', count: 4, msg: 'When the fresh answer arrives, the newer list of four stories should replace the cached one.' }, { sel: 'li', text: 'Late trains for the festival', msg: 'The new story, Late trains for the festival, should be in the list.' }, { sel: '.updating', count: 0, msg: 'Once the fresh stories are in, Updating… should go. Save the new entry without `updating`.' }] }],
            nudge: 'This pattern is called stale while revalidate: show the old answer straight away, and swap in the new one when it comes.',
            hint: 'In the effect: just `feed.load(topic);`. At the top of `load`: `const old = feed.read(topic); if (old) feed.save(topic, { ...old, updating: true });`. In `Feed`, above the list: `{entry.updating && <p className="updating">Updating…</p>}`. Put the line and the list inside a `<div>`.',
            sol: R4_FD2 },
          { t: 'code', carry: true, q: 'Stage 3. Add a Refresh button, `id="refresh"`, that loads the current topic again. If a request fails, keep the saved stories, and save the entry with `failed: true`. While it has failed, show `<p className="problem" role="alert">Showing saved stories</p>`. The next good answer clears it. The practice server fails the third time it’s asked for news.',
            css: R4_ALERT, net: R4_FEED_NET,
            starter: R4_FD2 + `\n`,
            flow: [{ wait: 220 }, { click: '#sport' }, { wait: 220 }, { click: '#news' }, { wait: 260 },
              { dom: [{ sel: 'li', count: 4, msg: 'The second visit to news should still bring in four stories.' }, { sel: '#refresh', text: 'Refresh', msg: 'Add a button, `<button id="refresh">Refresh</button>`, that calls `feed.load(topic)`.' }] },
              { click: '#refresh' }, { wait: 260 },
              { sent: 'https://api.loop.dev/feed/news', count: 3, msg: 'Refresh should ask for the current topic again.' },
              { dom: [{ sel: 'li', count: 4, msg: 'The refresh failed, so the four saved stories should stay. Wrap the request in `try`, throw when `res.ok` is false, and in the `catch` save the old items again.' }, { sel: '.problem[role=alert]', text: 'Showing saved stories', msg: 'After a failed refresh, show `<p className="problem" role="alert">Showing saved stories</p>`. In the `catch`, save `{ items: …, failed: true }`, and draw the line when `entry.failed` is true.' }, { sel: '.updating', count: 0, msg: 'A failed refresh has finished, so Updating… should go. Leave `updating` out of the entry saved in the `catch`.' }] },
              { click: '#refresh' }, { wait: 260 },
              { dom: [{ sel: '.problem', count: 0, msg: 'The next refresh worked, so the problem line should go. Save the fresh entry without `failed`.' }, { sel: 'li', count: 4, msg: 'After a good refresh, the four stories should show.' }] }],
            nudge: 'A failed request should change only two things: it stops updating, and it says that the stories shown are the saved ones.',
            hint: 'In `load`, after the `updating` line: `try { const res = await fetch(API + topic); if (!res.ok) throw new Error("failed"); const data = await res.json(); feed.save(topic, { items: data.items }); } catch (err) { const saved = feed.read(topic); feed.save(topic, { items: saved ? saved.items : [], failed: true }); }`. Draw `{entry.failed && <p className="problem" role="alert">Showing saved stories</p>}`, and add `<button id="refresh" onClick={() => feed.load(topic)}>Refresh</button>` to App.',
            sol: R4_FD3,
            why: 'That completes Level 4. Your apps can now stay quick with a great deal on screen, survive their own errors, undo what people do, and handle data that arrives in pages, lives outside React, and goes stale. That’s the everyday work of a React developer.' }
        ]
      }
    ]
  }
);
