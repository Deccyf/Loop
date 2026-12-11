/* React, Level 2 (units 5 to 8): effects, timers and fetching; lifting state, objects in state and derived values; useRef, useReducer and custom hooks; context and keys.
   The preview gained a pretend network (the `net` of a step), a small localStorage that lasts between runs, and timed checks for this level. */
var R2_IMP = `import { useState, useEffect } from 'react';\n\n`;
var R2_PRODUCTS = `const PRODUCTS = [\n  { id: 1, name: "Tea", price: 3 },\n  { id: 2, name: "Jam", price: 2 },\n  { id: 3, name: "Mug", price: 6 },\n];\n\n`;
var R2_SHOP = `      <ul className="products">\n        {PRODUCTS.map((p) => (\n          <li key={p.id}>\n            {p.name} £{p.price}{" "}\n            <button onClick={() => add(p)}>Add</button>\n          </li>\n        ))}\n      </ul>\n      <h2>Basket</h2>\n`;
var R2_B0 = `import { useState } from 'react';\n\n` + R2_PRODUCTS + `export default function App() {\n\n  function add(product) {\n\n  }\n\n  return (\n    <div>\n` + R2_SHOP + `      <ul className="basket">\n\n      </ul>\n    </div>\n  );\n}`;
var R2_B1 = `import { useState } from 'react';\n\n` + R2_PRODUCTS + `export default function App() {\n  const [basket, setBasket] = useState([]);\n\n  function add(product) {\n    setBasket([...basket, { ...product, qty: 1 }]);\n  }\n\n  return (\n    <div>\n` + R2_SHOP + `      <ul className="basket">\n        {basket.map((l, i) => (\n          <li key={i}>{l.name} x {l.qty}</li>\n        ))}\n      </ul>\n    </div>\n  );\n}`;
var R2_ADD = `  function add(product) {\n    const line = basket.find((l) => l.id === product.id);\n    if (line) {\n      setBasket(basket.map((l) =>\n        l.id === product.id ? { ...l, qty: l.qty + 1 } : l\n      ));\n    } else {\n      setBasket([...basket, { ...product, qty: 1 }]);\n    }\n  }\n\n`;
var R2_TOTAL = `  const total = basket.reduce(\n    (sum, l) => sum + l.price * l.qty, 0\n  );\n\n`;
var R2_B2 = `import { useState } from 'react';\n\n` + R2_PRODUCTS + `export default function App() {\n  const [basket, setBasket] = useState([]);\n\n` + R2_ADD + R2_TOTAL + `  return (\n    <div>\n` + R2_SHOP + `      <ul className="basket">\n        {basket.map((l) => (\n          <li key={l.id}>{l.name} x {l.qty}</li>\n        ))}\n      </ul>\n      <p className="total">Total: £{total}</p>\n    </div>\n  );\n}`;
var R2_B3 = `import { useState } from 'react';\n\n` + R2_PRODUCTS + `export default function App() {\n  const [basket, setBasket] = useState([]);\n\n` + R2_ADD + `  function remove(id) {\n    setBasket(basket.filter((l) => l.id !== id));\n  }\n\n` + R2_TOTAL + `  return (\n    <div>\n` + R2_SHOP + `      {basket.length === 0 ? (\n        <p className="empty">Your basket is empty</p>\n      ) : (\n        <ul className="basket">\n          {basket.map((l) => (\n            <li key={l.id}>\n              {l.name} x {l.qty}{" "}\n              <button onClick={() => remove(l.id)}>Remove</button>\n            </li>\n          ))}\n        </ul>\n      )}\n      <p className="total">Total: £{total}</p>\n    </div>\n  );\n}`;
var R2_N0 = `import { useState } from 'react';\n\nexport default function App() {\n  const [notes, setNotes] = useState([]);\n  const [text, setText] = useState("");\n\n  function add() {\n\n  }\n\n  return (\n    <div>\n      <input id="new" value={text}\n        onChange={(e) => setText(e.target.value)} />\n      <button id="add" onClick={add}>Add</button>\n      <ul>\n\n      </ul>\n    </div>\n  );\n}`;
var R2_NADD = `  function add() {\n    if (text.trim() === "") return;\n    const last = notes[notes.length - 1];\n    setNotes([...notes, { id: last ? last.id + 1 : 1, text: text }]);\n    setText("");\n  }\n\n`;
var R2_NROW = `          <li key={n.id}>\n            {n.text}{" "}\n            <button onClick={() =>\n              setNotes(notes.filter((x) => x.id !== n.id))}>\n              Delete\n            </button>\n          </li>\n`;
var R2_NTOP = `      <input id="new" value={text}\n        onChange={(e) => setText(e.target.value)} />\n      <button id="add" onClick={add}>Add</button>\n`;
var R2_N1 = `import { useState } from 'react';\n\nexport default function App() {\n  const [notes, setNotes] = useState([]);\n  const [text, setText] = useState("");\n\n` + R2_NADD + `  return (\n    <div>\n` + R2_NTOP + `      <ul>\n        {notes.map((n) => (\n` + R2_NROW + `        ))}\n      </ul>\n    </div>\n  );\n}`;
var R2_NSHOWN = `  const shown = notes.filter((n) =>\n    n.text.toLowerCase().includes(query.toLowerCase())\n  );\n\n`;
var R2_NBODY = `  return (\n    <div>\n` + R2_NTOP + `      <input id="search" placeholder="Search" value={query}\n        onChange={(e) => setQuery(e.target.value)} />\n      <ul>\n        {shown.map((n) => (\n` + R2_NROW + `        ))}\n      </ul>\n      <p>{shown.length} of {notes.length} notes</p>\n    </div>\n  );\n}`;
var R2_N2 = `import { useState } from 'react';\n\nexport default function App() {\n  const [notes, setNotes] = useState([]);\n  const [text, setText] = useState("");\n  const [query, setQuery] = useState("");\n\n` + R2_NADD + R2_NSHOWN + R2_NBODY;
var R2_N3 = R2_IMP + `export default function App() {\n  const [notes, setNotes] = useState(\n    () => JSON.parse(localStorage.getItem("notes") || "[]")\n  );\n  const [text, setText] = useState("");\n  const [query, setQuery] = useState("");\n\n  useEffect(() => {\n    localStorage.setItem("notes", JSON.stringify(notes));\n  }, [notes]);\n\n` + R2_NADD + R2_NSHOWN + R2_NBODY;
COURSE_REACT.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'r5', title: 'Effects',
    lessons: [
      {
        id: 'r5l1', title: 'useEffect', blurb: 'Run code after React has drawn',
        steps: [
          { t: 'learn', h: 'After the drawing is done',
            md: 'The body of a component has one job: work out what to show. Anything that reaches outside the component, such as a timer, a request to a server, saved data or a log line, belongs in an effect.\n\n`useEffect` takes a function, and React runs it after the component has been drawn. Press the button, and watch the log under the preview.',
            code: R2_IMP + `export default function App() {\n  const [count, setCount] = useState(0);\n\n  useEffect(() => {\n    console.log("Drawn with count " + count);\n  }, [count]);\n\n  return (\n    <button onClick={() => setCount(count + 1)}>\n      Pressed {count} times\n    </button>\n  );\n}` },
          { t: 'learn', h: 'The list at the end',
            md: 'The array after the function is the list of things the effect depends on. React runs the effect again only when something in the list has changed.\n\nHere the effect lists `count`, so typing a name doesn’t set it off. An empty list, `[]`, means run once, after the first draw. No list at all means run after every draw, which is rarely what you want.',
            code: R2_IMP + `export default function App() {\n  const [count, setCount] = useState(0);\n  const [name, setName] = useState("");\n\n  useEffect(() => {\n    console.log("The count is now " + count);\n  }, [count]);\n\n  return (\n    <div>\n      <input value={name} placeholder="Name"\n        onChange={(e) => setName(e.target.value)} />\n      <button onClick={() => setCount(count + 1)}>\n        Count: {count}\n      </button>\n    </div>\n  );\n}` },
          { t: 'choice', q: 'An effect ends with `}, []);`. When does it run?',
            opts: ['Once, after the first draw', 'After every single draw', 'Only when the page closes', 'Each time a button is pressed'], a: 0,
            why: 'With nothing in the list, nothing can change, so React never has a reason to run it again.' },
          { t: 'choice', q: 'Why not put a request to a server straight in the body of a component?',
            opts: ['The body runs on every draw, so the request would repeat', 'The body only runs once, which is too early', 'Function calls aren’t allowed in the body', 'The request would block the import line'], a: 0,
            why: 'A component is drawn again every time its state changes. An effect, with its list, puts you in charge of when the outside world is touched.' },
          { t: 'learn', h: 'Remembering between visits',
            md: 'Browsers give every site a small store called `localStorage`, which keeps text under named keys. An effect can save state there each time it changes, and `useState` can start from what was saved.\n\nPress the button a few times, then press Run again. The count picks up where it left off.',
            code: R2_IMP + `export default function App() {\n  const [count, setCount] = useState(\n    () => Number(localStorage.getItem("count")) || 0\n  );\n\n  useEffect(() => {\n    localStorage.setItem("count", String(count));\n  }, [count]);\n\n  return (\n    <button onClick={() => setCount(count + 1)}>\n      Pressed {count} times\n    </button>\n  );\n}` },
          { t: 'blank', q: 'Run the effect each time name changes', code: `useEffect(() => {\n  console.log("Hello, " + name);\n}, [___]);`, gaps: ['name'],
            opts: ['name', 'count', 'true', 'useState'],
            why: 'Whatever the effect reads goes in the list, so that it runs again when that value changes.' },
          { t: 'code', q: 'Each time the count changes, save it in localStorage under the key `clicks`. Use an effect.',
            starter: R2_IMP + `export default function App() {\n  const [count, setCount] = useState(0);\n\n  return (\n    <button onClick={() => setCount(count + 1)}>\n      Pressed {count} times\n    </button>\n  );\n}`,
            must: [[/useEffect\s*\(/, 'Do the saving inside `useEffect(() => { … }, [count]);`.']],
            flow: [{ click: 'button' }, { click: 'button' }, { saved: ['clicks', '2'], msg: 'After two presses, the key `clicks` should hold 2. In the effect: `localStorage.setItem("clicks", String(count));`, with `[count]` as the list.' }],
            hint: 'Between the state and the `return`: `useEffect(() => { localStorage.setItem("clicks", String(count)); }, [count]);`.',
            sol: R2_IMP + `export default function App() {\n  const [count, setCount] = useState(0);\n\n  useEffect(() => {\n    localStorage.setItem("clicks", String(count));\n  }, [count]);\n\n  return (\n    <button onClick={() => setCount(count + 1)}>\n      Pressed {count} times\n    </button>\n  );\n}` }
        ]
      },
      {
        id: 'r5l2', title: 'Timers and tidying up', blurb: 'Start something, and stop it again',
        steps: [
          { t: 'learn', h: 'An effect that keeps going',
            md: 'An effect can start something that carries on, such as a timer that ticks every second. Anything started this way has to be stopped, so the effect returns a second function, the clean-up. React calls it when the component leaves the page, and before running the effect again.\n\nIn a real project, React’s Strict Mode runs each new effect, its clean-up and the effect again, in development only, to check that the clean-up works.',
            code: R2_IMP + `export default function App() {\n  const [seconds, setSeconds] = useState(0);\n\n  useEffect(() => {\n    const id = setInterval(() => {\n      setSeconds((s) => s + 1);\n    }, 1000);\n    return () => clearInterval(id);\n  }, []);\n\n  return <p>Open for {seconds} seconds</p>;\n}` },
          { t: 'learn', h: 'Asking for the latest value',
            md: 'That timer wrote `setSeconds((s) => s + 1)`, with a function. The effect ran once, when `seconds` was 0, and that’s the only value it ever saw. `setSeconds(seconds + 1)` would set 1, again and again.\n\nGiving the setter a function says “take whatever the value is now, and add one”.' },
          { t: 'choice', q: 'Inside a timer that’s set up once, why write `setSeconds((s) => s + 1)`?',
            opts: ['The effect only ever saw the first value of seconds', 'A setter must always be given a function', 'It makes the timer tick faster', 'It stops the timer after one tick'], a: 0,
            why: 'The function form is handed the current value by React, so it can’t go stale.' },
          { t: 'learn', h: 'Starting and stopping',
            md: 'Put a piece of state in the list, and the effect follows it. When `running` becomes true the effect starts the timer. When it becomes false, React calls the clean-up, which stops it.',
            code: R2_IMP + `export default function App() {\n  const [ticks, setTicks] = useState(0);\n  const [running, setRunning] = useState(false);\n\n  useEffect(() => {\n    if (!running) return;\n    const id = setInterval(() => {\n      setTicks((t) => t + 1);\n    }, 500);\n    return () => clearInterval(id);\n  }, [running]);\n\n  return (\n    <div>\n      <p>{ticks}</p>\n      <button onClick={() => setRunning(!running)}>\n        {running ? "Stop" : "Start"}\n      </button>\n    </div>\n  );\n}` },
          { t: 'choice', q: 'An effect starts a timer and returns no clean-up. What goes wrong?',
            opts: ['The timer keeps running after the component has gone', 'React refuses to draw the component', 'The timer never starts at all', 'The timer runs once and stops'], a: 0,
            why: 'Nothing ever stops it. Each time the effect runs again, another timer is added, and the app slowly fills with them.' },
          { t: 'order', norun: true, q: 'Put the lines of a ticking effect in order.',
            lines: ['useEffect(() => {', '  const id = setInterval(tick, 1000);', '  return () => clearInterval(id);', '}, []);'],
            why: 'Start the timer, hand back the function that stops it, and close with the list.' },
          { t: 'code', q: 'Make the stopwatch work. While it’s running, the number goes up by 1 every 100 milliseconds. Pressing Stop must stop it.',
            starter: R2_IMP + `export default function App() {\n  const [ticks, setTicks] = useState(0);\n  const [running, setRunning] = useState(false);\n\n  return (\n    <div>\n      <p>{ticks}</p>\n      <button onClick={() => setRunning(!running)}>\n        {running ? "Stop" : "Start"}\n      </button>\n    </div>\n  );\n}`,
            flow: [{ click: 'button' }, { wait: 460 }, { click: 'button' },
              { dom: [{ sel: 'p', text: /^[2-6]$/, msg: 'After running for about half a second, the number should be around 4. In an effect, start `setInterval(() => setTicks((t) => t + 1), 100)` when `running` is true.' }] }, { wait: 700 },
              { dom: [{ sel: 'p', text: /^[2-6]$/, msg: 'After Stop, the number should stay still. Return a clean-up from the effect: `return () => clearInterval(id);`, and put `running` in the list.' }] }],
            hint: 'An effect with `[running]` as its list. Inside: `if (!running) return;`, then `const id = setInterval(() => setTicks((t) => t + 1), 100);`, then `return () => clearInterval(id);`.',
            sol: R2_IMP + `export default function App() {\n  const [ticks, setTicks] = useState(0);\n  const [running, setRunning] = useState(false);\n\n  useEffect(() => {\n    if (!running) return;\n    const id = setInterval(() => {\n      setTicks((t) => t + 1);\n    }, 100);\n    return () => clearInterval(id);\n  }, [running]);\n\n  return (\n    <div>\n      <p>{ticks}</p>\n      <button onClick={() => setRunning(!running)}>\n        {running ? "Stop" : "Start"}\n      </button>\n    </div>\n  );\n}` }
        ]
      },
      {
        id: 'r5l3', title: 'Fetching data', blurb: 'Load from a server, and say what’s happening',
        steps: [
          { t: 'learn', h: 'Ask, wait, show',
            md: 'Most apps show data that lives on a server. `fetch` asks for it, and the answer arrives a moment later. So the component is drawn twice: first with nothing, and again when the data lands in state.\n\nThe empty list makes the request happen once. This preview has a small pretend server at api.loop.dev.',
            net: NX_NET,
            code: R2_IMP + `export default function App() {\n  const [teas, setTeas] = useState(null);\n\n  useEffect(() => {\n    fetch("https://api.loop.dev/teas")\n      .then((res) => res.json())\n      .then((data) => setTeas(data));\n  }, []);\n\n  if (!teas) return <p>Loading…</p>;\n  return (\n    <ul>\n      {teas.map((t) => (\n        <li key={t.id}>{t.name}: £{t.price}</li>\n      ))}\n    </ul>\n  );\n}` },
          { t: 'choice', q: 'What happens if a fetching effect is written with no list at all?',
            opts: ['It fetches, sets state, draws, and fetches again without end', 'It fetches once, the same as with an empty list', 'It never fetches anything', 'It waits for a button to be pressed'], a: 0,
            why: 'Setting state causes a draw, and with no list every draw runs the effect. It’s a classic way to send a server thousands of requests by accident.' },
          { t: 'learn', h: 'Three states, not two',
            md: 'A request can also fail. A server that answers “not found” doesn’t make `fetch` throw: it sets `res.ok` to false, and it’s up to you to check. A dead connection does throw, and `catch` handles both.\n\nSo there are three things to show: waiting, failed, or the data. This address doesn’t exist.',
            net: NX_NET,
            code: R2_IMP + `export default function App() {\n  const [teas, setTeas] = useState(null);\n  const [error, setError] = useState("");\n\n  useEffect(() => {\n    fetch("https://api.loop.dev/coffees")\n      .then((res) => {\n        if (!res.ok) throw new Error("Status " + res.status);\n        return res.json();\n      })\n      .then((data) => setTeas(data))\n      .catch((e) => setError(e.message));\n  }, []);\n\n  if (error) return <p>Couldn’t load: {error}</p>;\n  if (!teas) return <p>Loading…</p>;\n  return <p>{teas.length} teas</p>;\n}` },
          { t: 'choice', q: 'A server answers a `fetch` with 404, not found. What does `fetch` do?',
            opts: ['Succeeds, with `res.ok` set to false', 'Throws an error straight away', 'Tries the request again', 'Hands back an empty list'], a: 0,
            why: 'From fetch’s point of view the server answered, so the request worked. Checking `res.ok` is your job.' },
          { t: 'learn', h: 'The same thing with await',
            md: '`await` reads more plainly than a chain of `then`. An effect’s own function can’t be marked `async`, so the usual pattern is to write an `async` function inside it, and call it straight away.',
            net: NX_NET,
            code: R2_IMP + `export default function App() {\n  const [shop, setShop] = useState(null);\n\n  useEffect(() => {\n    async function load() {\n      const res = await fetch("https://api.loop.dev/shop");\n      setShop(await res.json());\n    }\n    load();\n  }, []);\n\n  if (!shop) return <p>Loading…</p>;\n  return <p>{shop.name}, open {shop.hours}</p>;\n}` },
          { t: 'blank', q: 'Treat an answer such as 404 as a failure', code: `if (!res.___) throw new Error("Request failed");`, gaps: ['ok'],
            opts: ['ok', 'json', 'done', 'data'],
            why: '`res.ok` is true for the status codes that mean success, from 200 to 299.' },
          { t: 'code', q: 'When the app starts, load the games from https://api.loop.dev/games and put them in state. The Loading paragraph and the list are already written.',
            net: NX_NET,
            starter: R2_IMP + `export default function App() {\n  const [games, setGames] = useState(null);\n\n  if (!games) return <p>Loading…</p>;\n  return (\n    <ul>\n      {games.map((g) => (\n        <li key={g.id}>{g.title}</li>\n      ))}\n    </ul>\n  );\n}`,
            must: [[/useEffect\s*\(/, 'Make the request inside `useEffect(() => { … }, []);`.']],
            flow: [{ dom: [{ sel: 'p', text: /Loading/, msg: 'Before the data arrives, the Loading paragraph should show.' }] }, { wait: 220 },
              { dom: [{ sel: 'li', count: 3, msg: 'Once the games arrive there should be three list items. In the effect, fetch the address, turn the answer into data with `res.json()`, and pass it to `setGames`.' }, { sel: 'li', text: 'Pixel Quest', msg: 'Each list item should show a game’s title.' }] }],
            hint: 'Above the `if`: `useEffect(() => { fetch("https://api.loop.dev/games").then((res) => res.json()).then((data) => setGames(data)); }, []);`.',
            sol: R2_IMP + `export default function App() {\n  const [games, setGames] = useState(null);\n\n  useEffect(() => {\n    fetch("https://api.loop.dev/games")\n      .then((res) => res.json())\n      .then((data) => setGames(data));\n  }, []);\n\n  if (!games) return <p>Loading…</p>;\n  return (\n    <ul>\n      {games.map((g) => (\n        <li key={g.id}>{g.title}</li>\n      ))}\n    </ul>\n  );\n}` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'r6', title: 'Sharing and shaping state',
    lessons: [
      {
        id: 'r6l1', title: 'Lifting state up', blurb: 'One piece of state, two components',
        steps: [
          { t: 'learn', h: 'Find the shared parent',
            md: 'State belongs to one component. When two components need the same value, it moves up to the nearest parent they share. The parent hands the value down as a prop, and hands down a function for changing it.\n\nHere the button and the total both use one count, which lives in `App`.',
            code: `import { useState } from 'react';\n\nfunction AddButton({ count, onAdd }) {\n  return <button onClick={onAdd}>Add ({count})</button>;\n}\n\nfunction Total({ count }) {\n  return <p>Total so far: {count}</p>;\n}\n\nexport default function App() {\n  const [count, setCount] = useState(0);\n  return (\n    <div>\n      <AddButton count={count}\n        onAdd={() => setCount(count + 1)} />\n      <Total count={count} />\n    </div>\n  );\n}` },
          { t: 'choice', q: 'Two sibling components need the same piece of state. Where should it live?',
            opts: ['In the closest parent they share', 'In both, kept in step by hand', 'In whichever one is drawn first', 'In a variable outside React'], a: 0,
            why: 'One copy, in one place, handed to whoever needs it. Two copies always drift apart sooner or later.' },
          { t: 'learn', h: 'Data down, events up',
            md: 'A child never changes a prop. When something happens in the child, it calls the function it was given, and the parent decides what to do. By custom those function props are named for the event: `onAdd`, `onRemove`, `onChange`.\n\nThis one-way flow is what makes a React app easy to follow: to find out why something changed, look upwards.' },
          { t: 'choice', q: 'A child component wants the parent’s state to change. What does it do?',
            opts: ['Calls a function the parent passed down as a prop', 'Assigns a new value to the prop it was given', 'Calls the parent’s setter by importing it', 'Changes its own copy, and waits for React'], a: 0,
            why: 'Props are read-only. The child reports what happened, and the component that owns the state changes it.' },
          { t: 'blank', q: 'Hand the child a way to ask for one more', code: `<AddButton count={count}\n  ___={() => setCount(count + 1)} />`, gaps: ['onAdd'],
            opts: ['onAdd', 'setCount', 'state', 'useState'],
            why: 'The prop’s name has to match the one the child reads: `function AddButton({ count, onAdd })`.' },
          { t: 'code', q: 'These two buttons each keep a count of their own. Move the state up into App, so that pressing either button raises one shared count, and both show it.',
            starter: `import { useState } from 'react';\n\nfunction LikeButton() {\n  const [likes, setLikes] = useState(0);\n  return (\n    <button onClick={() => setLikes(likes + 1)}>\n      Likes: {likes}\n    </button>\n  );\n}\n\nexport default function App() {\n  return (\n    <div>\n      <LikeButton />\n      <LikeButton />\n    </div>\n  );\n}`,
            flow: [{ dom: [{ sel: 'button', count: 2, msg: 'Keep both buttons.' }] }, { click: 'button' }, { click: 'button', nth: 1 },
              { dom: [{ sel: 'button', text: 'Likes: 2', count: 2, msg: 'After one press on each button, both should say Likes: 2. Keep the count in `App`, and pass it down along with a function that raises it.' }] }],
            hint: 'Move the `useState` line into `App`. Give each button two props: `<LikeButton likes={likes} onLike={() => setLikes(likes + 1)} />`, and read them with `function LikeButton({ likes, onLike })`.',
            sol: `import { useState } from 'react';\n\nfunction LikeButton({ likes, onLike }) {\n  return (\n    <button onClick={onLike}>\n      Likes: {likes}\n    </button>\n  );\n}\n\nexport default function App() {\n  const [likes, setLikes] = useState(0);\n  const like = () => setLikes(likes + 1);\n  return (\n    <div>\n      <LikeButton likes={likes} onLike={like} />\n      <LikeButton likes={likes} onLike={like} />\n    </div>\n  );\n}` }
        ]
      },
      {
        id: 'r6l2', title: 'Objects and derived values', blurb: 'Change one field, and work the rest out',
        steps: [
          { t: 'learn', h: 'Copy, then change',
            md: 'State often holds an object. As with arrays, it must never be changed in place. Make a new object: the three dots copy every field of the old one, and anything written after them replaces a field.',
            code: `import { useState } from 'react';\n\nexport default function App() {\n  const [user, setUser] = useState({ name: "Sam", plan: "Free" });\n  return (\n    <div>\n      <p>{user.name} is on {user.plan}</p>\n      <button onClick={() => setUser({ ...user, plan: "Pro" })}>\n        Upgrade\n      </button>\n    </div>\n  );\n}` },
          { t: 'choice', q: 'What does `{ ...user, plan: "Pro" }` make?',
            opts: ['A new object with user’s fields, and plan set to Pro', 'The same user object, with its plan changed', 'An object holding nothing but a plan', 'An array of user and the word Pro'], a: 0,
            why: 'The spread copies, and the later field wins. The old object is left untouched, which is how React can tell that something changed.' },
          { t: 'learn', h: 'One item in a list',
            md: 'To change one object in an array, `map` over it. Return a changed copy for the one that matches, and every other item as it was.',
            code: `import { useState } from 'react';\n\nexport default function App() {\n  const [tasks, setTasks] = useState([\n    { id: 1, text: "Wash up", done: false },\n    { id: 2, text: "Feed cat", done: false },\n  ]);\n\n  function toggle(id) {\n    setTasks(tasks.map((t) =>\n      t.id === id ? { ...t, done: !t.done } : t\n    ));\n  }\n\n  return (\n    <ul>\n      {tasks.map((t) => (\n        <li key={t.id} onClick={() => toggle(t.id)}>\n          {t.done ? "✓ " : ""}{t.text}\n        </li>\n      ))}\n    </ul>\n  );\n}` },
          { t: 'learn', h: 'Don’t store what you can work out',
            md: 'How many tasks are left? It’s tempting to keep that number in state too. Then every change has to update two things, and one day they disagree.\n\nIf a value can be worked out from state, work it out while drawing: `const left = tasks.filter((t) => !t.done).length;`. It’s always right, because it’s never stored.' },
          { t: 'choice', q: 'A list of tasks is in state. Where should the number of unfinished tasks come from?',
            opts: ['Worked out from the list on each draw', 'A second piece of state, updated alongside', 'A variable kept outside the component', 'A count saved in localStorage'], a: 0,
            why: 'State is for what can’t be worked out. Everything else is a calculation, and calculations can’t go out of date.' },
          { t: 'blank', q: 'Mark one task as done, leaving the others alone', code: `setTasks(tasks.___((t) =>\n  t.id === id ? { ...t, done: true } : t\n));`, gaps: ['map'],
            opts: ['map', 'filter', 'push', 'find'],
            why: '`map` makes a new array of the same length. `filter` would throw the other tasks away.' },
          { t: 'code', q: 'Make each Done button mark its own task as done, by setting that task’s `done` to true. Then make the paragraph show how many tasks are left, worked out from the list.',
            starter: `import { useState } from 'react';\n\nexport default function App() {\n  const [tasks, setTasks] = useState([\n    { id: 1, text: "Wash up", done: false },\n    { id: 2, text: "Feed cat", done: false },\n    { id: 3, text: "Post letter", done: false },\n  ]);\n\n  return (\n    <div>\n      <p>3 left</p>\n      <ul>\n        {tasks.map((t) => (\n          <li key={t.id}>\n            {t.done ? "✓ " : ""}{t.text}{" "}\n            <button>Done</button>\n          </li>\n        ))}\n      </ul>\n    </div>\n  );\n}`,
            mustNot: [[/\.done\s*=\s*true/, 'Don’t change the task in place. Make a copy with `{ ...t, done: true }` inside a `map`.']],
            flow: [{ dom: [{ sel: 'p', text: '3 left', msg: 'The paragraph should start at 3 left.' }] }, { click: 'li:nth-child(2) button' },
              { dom: [{ sel: 'li:nth-child(2)', text: /✓/, msg: 'The second task should show a tick once its button is pressed. Give the button an `onClick` that maps over the tasks.' }, { sel: 'li:nth-child(1)', text: /^Wash up/, msg: 'Only the task whose button was pressed should change.' }, { sel: 'p', text: '2 left', msg: 'After one task is done, the paragraph should say 2 left. Work it out with `tasks.filter((t) => !t.done).length`.' }] }],
            hint: 'Above the `return`: `const left = tasks.filter((t) => !t.done).length;`, and show `{left} left`. On the button: `onClick={() => setTasks(tasks.map((x) => x.id === t.id ? { ...x, done: true } : x))}`.',
            sol: `import { useState } from 'react';\n\nexport default function App() {\n  const [tasks, setTasks] = useState([\n    { id: 1, text: "Wash up", done: false },\n    { id: 2, text: "Feed cat", done: false },\n    { id: 3, text: "Post letter", done: false },\n  ]);\n\n  function finish(id) {\n    setTasks(tasks.map((t) =>\n      t.id === id ? { ...t, done: true } : t\n    ));\n  }\n\n  const left = tasks.filter((t) => !t.done).length;\n\n  return (\n    <div>\n      <p>{left} left</p>\n      <ul>\n        {tasks.map((t) => (\n          <li key={t.id}>\n            {t.done ? "✓ " : ""}{t.text}{" "}\n            <button onClick={() => finish(t.id)}>Done</button>\n          </li>\n        ))}\n      </ul>\n    </div>\n  );\n}` }
        ]
      },
      {
        id: 'r6l3', title: 'Build: a shopping basket', blurb: 'Three stages, one basket that adds itself up', build: true,
        steps: [
          { t: 'learn', h: 'The heart of every shop',
            md: 'A basket is a list of objects in state, changed by adding, counting and removing, with a total that’s worked out and never stored. It uses everything in this unit.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Keep the basket in state, starting empty. Make `add` put the product into the basket as a copy with a `qty` of 1. Show each basket line in the second list, as its name, an x and its quantity, such as Tea x 1.',
            starter: R2_B0,
            flow: [{ dom: [{ sel: 'ul.basket li', count: 0, msg: 'The basket should start empty.' }] }, { click: 'ul.products li:nth-child(1) button' }, { click: 'ul.products li:nth-child(3) button' },
              { dom: [{ sel: 'ul.basket li', count: 2, msg: 'After adding Tea and a Mug, the basket list should have two lines. In `add`: `setBasket([...basket, { ...product, qty: 1 }])`.' }, { sel: 'ul.basket li', text: /^Tea x 1$/, msg: 'A basket line should read like Tea x 1: `{l.name} x {l.qty}`.' }] }],
            hint: '`const [basket, setBasket] = useState([]);`. In `add`: `setBasket([...basket, { ...product, qty: 1 }]);`. In the basket list: `{basket.map((l, i) => <li key={i}>{l.name} x {l.qty}</li>)}`.',
            sol: R2_B1 },
          { t: 'code', carry: true, q: 'Stage 2. Adding a product that’s already in the basket should raise its quantity, and not add a second line. Under the basket, show the total cost in a paragraph with the class `total`, such as Total: £12.',
            starter: R2_B1 + `\n`,
            flow: [{ click: 'ul.products li:nth-child(1) button' }, { click: 'ul.products li:nth-child(1) button' }, { click: 'ul.products li:nth-child(3) button' },
              { dom: [{ sel: 'ul.basket li', count: 2, msg: 'Adding Tea twice and a Mug once should leave two lines. In `add`, look for the product with `basket.find((l) => l.id === product.id)` first.' }, { sel: 'ul.basket li', text: /^Tea x 2$/, msg: 'The Tea line should say Tea x 2. Map over the basket, and return `{ ...l, qty: l.qty + 1 }` for the matching line.' }, { sel: 'p.total', text: 'Total: £12', msg: 'Two teas at £3 and a mug at £6 should show Total: £12 in `<p className="total">`. Work it out with `reduce`: the price times the quantity of each line, added up.' }] }],
            hint: 'In `add`: if `basket.find(…)` finds a line, `setBasket(basket.map((l) => l.id === product.id ? { ...l, qty: l.qty + 1 } : l))`, else add it as before. For the total: `basket.reduce((sum, l) => sum + l.price * l.qty, 0)`. Use `key={l.id}` now that each product appears once.',
            sol: R2_B2 },
          { t: 'code', carry: true, q: 'Stage 3. Give each basket line a Remove button that takes the whole line out. When the basket is empty, show a paragraph with the class `empty` that says Your basket is empty, in place of the list.',
            starter: R2_B2 + `\n`,
            flow: [{ dom: [{ sel: 'p.empty', text: 'Your basket is empty', msg: 'With nothing in the basket, show `<p className="empty">Your basket is empty</p>`.' }] }, { click: 'ul.products li:nth-child(1) button' }, { click: 'ul.products li:nth-child(2) button' },
              { dom: [{ sel: 'ul.basket li button', text: 'Remove', count: 2, msg: 'Each basket line needs a button that says Remove.' }, { sel: 'p.empty', count: 0, msg: 'Once something is in the basket, the empty message should go.' }] }, { click: 'ul.basket li:nth-child(1) button' },
              { dom: [{ sel: 'ul.basket li', count: 1, msg: 'Pressing Remove on the first line should leave one line. Use `basket.filter((l) => l.id !== id)`.' }, { sel: 'ul.basket li', text: /^Jam x 1/, msg: 'The line that’s left should be the Jam.' }, { sel: 'p.total', text: 'Total: £2', msg: 'The total should follow the basket down to £2.' }] }, { click: 'ul.basket li:nth-child(1) button' },
              { dom: [{ sel: 'p.empty', msg: 'Removing the last line should bring the empty message back.' }] }],
            hint: 'A `remove(id)` function that filters the basket. Inside each line, `<button onClick={() => remove(l.id)}>Remove</button>`. Around the list: `{basket.length === 0 ? <p className="empty">Your basket is empty</p> : <ul className="basket">…</ul>}`.',
            sol: R2_B3,
            why: 'One array in state, changed only by making new arrays, and a total that’s worked out on every draw. Every basket on the web is some version of this.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'r7', title: 'More hooks',
    lessons: [
      {
        id: 'r7l1', title: 'useRef', blurb: 'Reach a page element, or keep a value quietly',
        steps: [
          { t: 'learn', h: 'A handle on a real element',
            md: 'Now and then you need the element itself: to put the cursor in a box, play a video or measure something. `useRef` makes a holder, and the `ref` attribute tells React to put the element in it. After the first draw, `box.current` is the real input.',
            code: `import { useRef } from 'react';\n\nexport default function App() {\n  const box = useRef(null);\n  return (\n    <div>\n      <input ref={box} placeholder="Your name" />\n      <button onClick={() => box.current.focus()}>\n        Edit name\n      </button>\n    </div>\n  );\n}` },
          { t: 'choice', q: 'After the first draw, what does `box.current` hold?',
            opts: ['The real input element on the page', 'The text that’s been typed in the box', 'Nothing: it stays null for ever', 'A copy of the whole component'], a: 0,
            why: 'It’s the element itself, with everything a page element can do: `focus()`, `scrollIntoView()` and the rest.' },
          { t: 'learn', h: 'A value that doesn’t cause a draw',
            md: 'A ref can hold any value, and keeps it between draws, as state does. The difference is that changing a ref doesn’t make React draw again. That suits things the page never shows, such as a timer’s id.',
            code: `import { useState, useRef } from 'react';\n\nexport default function App() {\n  const [ticks, setTicks] = useState(0);\n  const timer = useRef(null);\n\n  function start() {\n    if (timer.current) return;\n    timer.current = setInterval(() => {\n      setTicks((t) => t + 1);\n    }, 500);\n  }\n\n  function stop() {\n    clearInterval(timer.current);\n    timer.current = null;\n  }\n\n  return (\n    <div>\n      <p>{ticks}</p>\n      <button onClick={start}>Start</button>\n      <button onClick={stop}>Stop</button>\n    </div>\n  );\n}` },
          { t: 'choice', q: 'Which is true of a ref, and not of state?',
            opts: ['Changing it doesn’t make React draw again', 'It’s set back to its start on every draw', 'It can only hold a page element', 'Every component shares the same one'], a: 0,
            why: 'A ref is a quiet notebook. If the page should change when the value does, it belongs in state.' },
          { t: 'learn', h: 'Refs are the exception',
            md: 'Most of the time, React should be the one changing the page: you change state, and it redraws. Reach for a ref when you need something React doesn’t offer, such as focus, scrolling, or working with a library that wants a real element.\n\nSetting an element’s text or style through a ref works, but React doesn’t know about it: the next time React changes that part itself, yours is lost.' },
          { t: 'blank', q: 'Tell React to put this input in the holder', code: `const box = useRef(null);\n\n<input ___={box} />`, gaps: ['ref'],
            opts: ['ref', 'id', 'key', 'value'],
            why: '`ref` is a special attribute. React fills in `box.current` once the element is on the page.' },
          { t: 'code', q: 'Clear empties the search box already. Make it put the cursor back in the box as well: add a ref to the input, and focus it in `clear`.',
            starter: `import { useState, useRef } from 'react';\n\nexport default function App() {\n  const [text, setText] = useState("");\n\n  function clear() {\n    setText("");\n  }\n\n  return (\n    <div>\n      <input value={text}\n        onChange={(e) => setText(e.target.value)} />\n      <button onClick={clear}>Clear</button>\n    </div>\n  );\n}`,
            must: [[/useRef\s*\(/, 'Make a holder with `const box = useRef(null);`.'], [/ref\s*=\s*\{/, 'Attach it to the input: `<input ref={box} … />`.'], [/\.current\s*\.\s*focus\s*\(\s*\)/, 'In `clear`, call `box.current.focus();`.']],
            flow: [{ type: ['input', 'tea'] }, { click: 'button' }, { dom: [{ sel: 'input', attr: { value: /^$/ }, msg: 'Clear should still empty the box.' }] }],
            hint: '`const box = useRef(null);` at the top, `ref={box}` on the input, and `box.current.focus();` as a second line in `clear`.',
            sol: `import { useState, useRef } from 'react';\n\nexport default function App() {\n  const [text, setText] = useState("");\n  const box = useRef(null);\n\n  function clear() {\n    setText("");\n    box.current.focus();\n  }\n\n  return (\n    <div>\n      <input ref={box} value={text}\n        onChange={(e) => setText(e.target.value)} />\n      <button onClick={clear}>Clear</button>\n    </div>\n  );\n}` }
        ]
      },
      {
        id: 'r7l2', title: 'useReducer', blurb: 'Every way state can change, in one place',
        steps: [
          { t: 'learn', h: 'Actions, and a function that handles them',
            md: 'When state can change in several ways, the setters end up scattered through the component. `useReducer` gathers them. Each change is described by an action, a small object with a `type`. One function, the reducer, takes the current state and an action, and returns the next state.\n\n`dispatch` is how an action is sent.',
            code: `import { useReducer } from 'react';\n\nfunction reducer(count, action) {\n  if (action.type === "add") return count + action.by;\n  if (action.type === "reset") return 0;\n  return count;\n}\n\nexport default function App() {\n  const [count, dispatch] = useReducer(reducer, 0);\n  return (\n    <div>\n      <p>{count}</p>\n      <button onClick={() => dispatch({ type: "add", by: 1 })}>\n        +1\n      </button>\n      <button onClick={() => dispatch({ type: "add", by: 5 })}>\n        +5\n      </button>\n      <button onClick={() => dispatch({ type: "reset" })}>\n        Reset\n      </button>\n    </div>\n  );\n}` },
          { t: 'choice', q: 'What does `dispatch` do?',
            opts: ['Sends an action to the reducer, which returns the next state', 'Changes the state directly, like a setter', 'Draws every component in the app again', 'Saves the current state to the server'], a: 0,
            why: 'The buttons say what happened. The reducer alone decides what that does to the state.' },
          { t: 'learn', h: 'The same rules as before',
            md: 'A reducer returns new state, and never changes the old. It also does nothing else: no requests, no timers, no saving. Given the same state and action, it always gives the same answer, which makes it easy to test.\n\nFor a list, each kind of action becomes a short branch.',
            code: `import { useReducer } from 'react';\n\nfunction reducer(items, action) {\n  switch (action.type) {\n    case "add":\n      return [...items, action.name];\n    case "remove":\n      return items.filter((x) => x !== action.name);\n    case "clear":\n      return [];\n    default:\n      return items;\n  }\n}\n\nexport default function App() {\n  const [items, dispatch] = useReducer(reducer, ["Tea"]);\n  return (\n    <div>\n      <button onClick={() =>\n        dispatch({ type: "add", name: "Jam" })}>Add jam</button>\n      <button onClick={() =>\n        dispatch({ type: "clear" })}>Clear</button>\n      <p>{items.join(", ") || "Nothing"}</p>\n    </div>\n  );\n}` },
          { t: 'choice', q: 'A reducer is handed a list, and an action that adds an item. What must it return?',
            opts: ['A new list, with the item added', 'The same list, after a push', 'Nothing: it changes the list in place', 'True, to say that it worked'], a: 0,
            why: 'Whatever the reducer returns becomes the state. As with a setter, React only notices a new array.' },
          { t: 'learn', h: 'Which to choose',
            md: '`useState` suits values that change in simple, separate ways: a text box, a switch. `useReducer` earns its keep when several values change together, or when there are many kinds of change. The component then reads as a list of things that can happen, and the logic sits in one function beside it.' },
          { t: 'blank', q: 'Get the state, and the function that sends actions', code: `const [count, ___] = useReducer(reducer, 0);`, gaps: ['dispatch'],
            opts: ['dispatch', 'setCount', 'action', 'reducer'],
            why: '`useReducer` hands back the state and `dispatch`. There’s no setter: every change goes through the reducer.' },
          { t: 'code', q: 'Teach this reducer a third kind of action: `{ type: "double" }` should double the count. Then add a button that says Double, which sends it.',
            starter: `import { useReducer } from 'react';\n\nfunction reducer(count, action) {\n  if (action.type === "add") return count + 1;\n  if (action.type === "reset") return 0;\n  return count;\n}\n\nexport default function App() {\n  const [count, dispatch] = useReducer(reducer, 0);\n  return (\n    <div>\n      <p>{count}</p>\n      <button onClick={() => dispatch({ type: "add" })}>\n        Add\n      </button>\n      <button onClick={() => dispatch({ type: "reset" })}>\n        Reset\n      </button>\n    </div>\n  );\n}`,
            must: [[/["']double["']/, 'The new action’s type is the text `"double"`.']],
            flow: [{ dom: [{ sel: 'button', text: 'Double', msg: 'Add a third button that says Double.' }] }, { click: 'button' }, { click: 'button' }, { click: 'button' }, { click: 'button', nth: 2 },
              { dom: [{ sel: 'p', text: '6', msg: 'After three presses of Add and one of Double, the count should be 6. Put the Double button last, and in the reducer add `if (action.type === "double") return count * 2;`.' }] }, { click: 'button', nth: 1 },
              { dom: [{ sel: 'p', text: '0', msg: 'Reset should still set the count to 0.' }] }],
            hint: 'In the reducer: `if (action.type === "double") return count * 2;`. After the Reset button: `<button onClick={() => dispatch({ type: "double" })}>Double</button>`.',
            sol: `import { useReducer } from 'react';\n\nfunction reducer(count, action) {\n  if (action.type === "add") return count + 1;\n  if (action.type === "reset") return 0;\n  if (action.type === "double") return count * 2;\n  return count;\n}\n\nexport default function App() {\n  const [count, dispatch] = useReducer(reducer, 0);\n  return (\n    <div>\n      <p>{count}</p>\n      <button onClick={() => dispatch({ type: "add" })}>\n        Add\n      </button>\n      <button onClick={() => dispatch({ type: "reset" })}>\n        Reset\n      </button>\n      <button onClick={() => dispatch({ type: "double" })}>\n        Double\n      </button>\n    </div>\n  );\n}` }
        ]
      },
      {
        id: 'r7l3', title: 'Hooks of your own', blurb: 'Package some logic, and use it anywhere',
        steps: [
          { t: 'learn', h: 'A function that uses hooks',
            md: 'When two components need the same piece of logic, lift it out into a function of its own. If that function calls hooks, it’s a custom hook, and by rule its name starts with `use`.\n\nEach call gets state of its own. These two switches don’t affect each other.',
            code: `import { useState } from 'react';\n\nfunction useToggle(start) {\n  const [on, setOn] = useState(start);\n  const flip = () => setOn(!on);\n  return [on, flip];\n}\n\nexport default function App() {\n  const [open, flipOpen] = useToggle(false);\n  const [bold, flipBold] = useToggle(true);\n  return (\n    <div>\n      <button onClick={flipOpen}>Details</button>\n      <button onClick={flipBold}>Bold</button>\n      {open && <p>{bold ? <b>Here they are</b> : "Here they are"}</p>}\n    </div>\n  );\n}` },
          { t: 'choice', q: 'Two components each call `useToggle(false)`. Do they share one on-or-off value?',
            opts: ['No: every call has state of its own', 'Yes: a hook’s state is shared', 'Only when they’re side by side', 'Only the first call gets any state'], a: 0,
            why: 'A custom hook shares logic, not data. To share the data itself, lift the state up or use context.' },
          { t: 'learn', h: 'The two rules',
            md: 'Hooks must be called at the top level of a component or a hook: never inside an `if`, a loop or a nested function. And they must only be called from components and other hooks.\n\nReact tells one hook from the next by the order they’re called in, so the order has to be the same on every draw.' },
          { t: 'spot', q: 'Which line breaks the rules of hooks?',
            code: `export default function App() {\n  const [count, setCount] = useState(0);\n  if (count > 3) {\n    const [note, setNote] = useState("");\n  }\n  return <p>{count}</p>;\n}`, a: 4,
            why: 'That `useState` only runs on some draws, which throws the order out. Declare it at the top, and put the `if` around how it’s used.' },
          { t: 'learn', h: 'A hook with an effect inside',
            md: 'A custom hook can hold effects as well as state. This one behaves like `useState`, and quietly keeps its value in localStorage. Any component can now have a value that survives a reload, in one line.',
            code: R2_IMP + `function useSaved(key, start) {\n  const [value, setValue] = useState(\n    () => localStorage.getItem(key) || start\n  );\n  useEffect(() => {\n    localStorage.setItem(key, value);\n  }, [key, value]);\n  return [value, setValue];\n}\n\nexport default function App() {\n  const [name, setName] = useSaved("name", "");\n  return (\n    <div>\n      <input value={name} placeholder="Your name"\n        onChange={(e) => setName(e.target.value)} />\n      <p>Hello, {name || "stranger"}</p>\n    </div>\n  );\n}` },
          { t: 'choice', q: 'Why do the names of hooks start with `use`?',
            opts: ['So that people and tools can see the hook rules apply', 'JavaScript requires it of any function', 'It makes the function run faster', 'It keeps the function private to one file'], a: 0,
            why: 'The name is a signal. React’s checking tools look for it, and warn when a `use` function is called somewhere the rules forbid.' },
          { t: 'code', q: 'App uses a hook called `useCounter` that hasn’t been written. Write it. It takes a starting number, and returns three things in an array: the count, a function that adds 1, and a function that sets the count back to the start.',
            starter: `import { useState } from 'react';\n\n// write useCounter here\n\nexport default function App() {\n  const [likes, addLike] = useCounter(0);\n  const [stars, addStar, resetStars] = useCounter(10);\n  return (\n    <div>\n      <button id="like" onClick={addLike}>Likes: {likes}</button>\n      <button id="star" onClick={addStar}>Stars: {stars}</button>\n      <button id="reset" onClick={resetStars}>Reset stars</button>\n    </div>\n  );\n}`,
            flow: [{ click: '#like' }, { click: '#like' }, { click: '#star' },
              { dom: [{ sel: '#like', text: 'Likes: 2', msg: 'After two presses, the first button should say Likes: 2. Return the count, and a function that calls `setCount(count + 1)`.' }, { sel: '#star', text: 'Stars: 11', msg: 'The stars start at 10, so one press should give Stars: 11. Start the state from the number the hook is given.' }] }, { click: '#reset' },
              { dom: [{ sel: '#star', text: 'Stars: 10', msg: 'Reset should put the stars back to 10, the number the hook was started with.' }, { sel: '#like', text: 'Likes: 2', msg: 'Resetting the stars shouldn’t touch the likes.' }] }],
            hint: '`function useCounter(start) { const [count, setCount] = useState(start); return [count, () => setCount(count + 1), () => setCount(start)]; }`.',
            sol: `import { useState } from 'react';\n\nfunction useCounter(start) {\n  const [count, setCount] = useState(start);\n  const add = () => setCount(count + 1);\n  const reset = () => setCount(start);\n  return [count, add, reset];\n}\n\nexport default function App() {\n  const [likes, addLike] = useCounter(0);\n  const [stars, addStar, resetStars] = useCounter(10);\n  return (\n    <div>\n      <button id="like" onClick={addLike}>Likes: {likes}</button>\n      <button id="star" onClick={addStar}>Stars: {stars}</button>\n      <button id="reset" onClick={resetStars}>Reset stars</button>\n    </div>\n  );\n}` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'r8', title: 'Bigger apps',
    lessons: [
      {
        id: 'r8l1', title: 'Context', blurb: 'Data for a whole tree of components',
        steps: [
          { t: 'learn', h: 'Skipping the middle',
            md: 'Props pass from parent to child. When a deep component needs something from the top, every component in between has to pass it along, whether it cares or not.\n\nContext is the way round that. `createContext` makes a channel. A `Provider` puts a value on it, and any component underneath can read the value with `useContext`. `Page` here knows nothing about the name.',
            code: `import { createContext, useContext } from 'react';\n\nconst UserContext = createContext(null);\n\nfunction Greeting() {\n  const user = useContext(UserContext);\n  return <p>Hello, {user}</p>;\n}\n\nfunction Page() {\n  return <main><Greeting /></main>;\n}\n\nexport default function App() {\n  return (\n    <UserContext.Provider value="Sam">\n      <Page />\n    </UserContext.Provider>\n  );\n}` },
          { t: 'choice', q: 'What does a component get from `useContext(UserContext)`?',
            opts: ['The value from the nearest UserContext provider above it', 'The props that its parent was given', 'Every piece of state in the whole app', 'A private copy that nothing else sees'], a: 0,
            why: 'React looks up the tree for the closest provider of that context, and hands back its value.' },
          { t: 'learn', h: 'Context that changes',
            md: 'The value can come from state. When it changes, every component that reads the context draws again. Putting the setter in the value as well lets a deep component change it.',
            code: `import { createContext, useContext, useState } from 'react';\n\nconst ThemeContext = createContext(null);\n\nfunction Switch() {\n  const { dark, setDark } = useContext(ThemeContext);\n  return (\n    <button onClick={() => setDark(!dark)}>\n      Switch to {dark ? "light" : "dark"}\n    </button>\n  );\n}\n\nfunction Card() {\n  const { dark } = useContext(ThemeContext);\n  const look = dark\n    ? { background: "#222", color: "white", padding: 12 }\n    : { background: "#eee", color: "black", padding: 12 };\n  return <div style={look}>A card</div>;\n}\n\nexport default function App() {\n  const [dark, setDark] = useState(false);\n  return (\n    <ThemeContext.Provider value={{ dark, setDark }}>\n      <Switch />\n      <Card />\n    </ThemeContext.Provider>\n  );\n}` },
          { t: 'choice', q: 'When is context the right tool?',
            opts: ['When many components, at different depths, need the same data', 'Whenever a component takes more than one prop', 'For every piece of state, to keep things tidy', 'Only for data that came from a server'], a: 0,
            why: 'The theme, the signed-in user and the language are the classic cases. For data that only travels a level or two, props are clearer.' },
          { t: 'learn', h: 'Use it sparingly',
            md: 'A component that takes props shows what it needs in its first line. One that reads context hides that, and only works inside the right provider, which makes it harder to reuse and to test.\n\nSo pass props by default. Reach for context when the same props are being threaded through components that never use them.' },
          { t: 'blank', q: 'Read the value from the nearest provider', code: `function Greeting() {\n  const user = ___(UserContext);\n  return <p>Hello, {user}</p>;\n}`, gaps: ['useContext'],
            opts: ['useContext', 'useState', 'createContext', 'useProvider'],
            why: '`createContext` makes the channel, once. `useContext` reads from it, in any component that wants the value.' },
          { t: 'code', q: 'The name is handed down through Page and Panel, which never use it. Make a context for it. Provide the name from App, read it in Badge, and take the `name` prop off Page and Panel altogether.',
            starter: `import { createContext, useContext } from 'react';\n\nfunction Badge({ name }) {\n  return <p className="badge">Signed in as {name}</p>;\n}\n\nfunction Panel({ name }) {\n  return <section><Badge name={name} /></section>;\n}\n\nfunction Page({ name }) {\n  return <main><Panel name={name} /></main>;\n}\n\nexport default function App() {\n  return <Page name="Sam" />;\n}`,
            must: [[/createContext\s*\(/, 'Make the channel with `const NameContext = createContext(null);`, above the components.'], [/\.Provider\b/, 'In `App`, wrap `<Page />` in the context’s `Provider`, with `value="Sam"`.'], [/useContext\s*\(/, 'In `Badge`, read the name with `useContext`.']],
            mustNot: [[/function\s+(Page|Panel)\s*\(\s*\{/, 'Page and Panel shouldn’t take any props now: write `function Page()` and `function Panel()`.'], [/<(Page|Panel|Badge)\s+name\s*=/, 'Nothing needs to be handed a `name` prop any more. The Provider carries it.']],
            dom: [{ sel: 'main section p.badge', text: 'Signed in as Sam', msg: 'The badge should still say Signed in as Sam, inside the section inside main.' }],
            hint: '`const NameContext = createContext(null);`. In `Badge`: `const name = useContext(NameContext);`. In `App`: `<NameContext.Provider value="Sam"><Page /></NameContext.Provider>`. Then remove `{ name }` and `name={name}` from Page and Panel.',
            sol: `import { createContext, useContext } from 'react';\n\nconst NameContext = createContext(null);\n\nfunction Badge() {\n  const name = useContext(NameContext);\n  return <p className="badge">Signed in as {name}</p>;\n}\n\nfunction Panel() {\n  return <section><Badge /></section>;\n}\n\nfunction Page() {\n  return <main><Panel /></main>;\n}\n\nexport default function App() {\n  return (\n    <NameContext.Provider value="Sam">\n      <Page />\n    </NameContext.Provider>\n  );\n}` }
        ]
      },
      {
        id: 'r8l2', title: 'Keys and speed', blurb: 'Help React keep track of what’s what',
        steps: [
          { t: 'learn', h: 'What a key is for',
            md: 'When a list is drawn again, React uses the keys to match each new item to an old one. With the position as the key, “item 1” means whatever happens to be second, so removing the first row makes every row inherit its neighbour’s leftovers.\n\nType a note beside Jam, then remove Tea. The note ends up beside Milk.',
            code: `import { useState } from 'react';\n\nexport default function App() {\n  const [items, setItems] = useState([\n    { id: 1, name: "Tea" },\n    { id: 2, name: "Jam" },\n    { id: 3, name: "Milk" },\n  ]);\n  return (\n    <ul>\n      {items.map((item, i) => (\n        <li key={i}>\n          {item.name} <input placeholder="note" />{" "}\n          <button onClick={() =>\n            setItems(items.filter((x) => x.id !== item.id))}>\n            Remove\n          </button>\n        </li>\n      ))}\n    </ul>\n  );\n}` },
          { t: 'choice', q: 'What makes a good key?',
            opts: ['Something that stays with the item, such as its id', 'The item’s position in the list', 'A random number, made on each draw', 'The same value for every item'], a: 0,
            why: 'A key should answer “which item is this?”, and keep giving the same answer as the list changes. A random key makes React rebuild every row on every draw.' },
          { t: 'learn', h: 'When the position is fine',
            md: 'For a list that’s only ever shown, or only added to at the end, the position does no harm. The trouble starts when items can be removed, reordered or put in at the start. Data from a database nearly always has an id. Use it.' },
          { t: 'learn', h: 'When React draws again',
            md: 'A component is drawn again when its state changes, or when its parent draws. That’s usually fast, and nothing needs doing. For the rare slow case there are two tools.\n\n`useMemo` remembers the result of a heavy calculation, and only repeats it when its inputs change: `useMemo(() => sortAll(items), [items])`. `memo` wraps a component, so that it’s skipped when its props are the same as last time.' },
          { t: 'choice', q: 'What does `useMemo(() => total(items), [items])` do?',
            opts: ['Recalculates only when items has changed', 'Runs the calculation on a timer', 'Saves the answer in localStorage', 'Stops items from being changed'], a: 0,
            why: 'On draws where `items` is the same array as before, the last answer is reused. The list works as it does for an effect.' },
          { t: 'choice', q: 'When is it worth adding `useMemo` to a calculation?',
            opts: ['When measuring has shown that it’s slow and repeated', 'Always, on every calculation, to be safe', 'Only inside the top component of the app', 'Whenever the calculation uses props'], a: 0,
            why: 'Remembering has a cost of its own, and makes code harder to read. The Profiler in React’s developer tools shows what’s really slow.' },
          { t: 'fix', q: 'Each row has a box for a note. As written, removing the first row leaves the notes beside the wrong items. Fix the key.',
            starter: `import { useState } from 'react';\n\nexport default function App() {\n  const [items, setItems] = useState([\n    { id: 1, name: "Tea" },\n    { id: 2, name: "Jam" },\n    { id: 3, name: "Milk" },\n  ]);\n  return (\n    <ul>\n      {items.map((item, i) => (\n        <li key={i}>\n          {item.name} <input placeholder="note" />{" "}\n          <button onClick={() =>\n            setItems(items.filter((x) => x.id !== item.id))}>\n            Remove\n          </button>\n        </li>\n      ))}\n    </ul>\n  );\n}`,
            flow: [{ type: ['li:nth-child(2) input', 'for Gran'] }, { click: 'li:nth-child(1) button' },
              { dom: [{ sel: 'li', count: 2, msg: 'Removing a row should leave two.' }, { sel: 'li:nth-child(1) input', attr: { value: 'for Gran' }, msg: 'The note typed beside Jam should still be beside Jam after Tea is removed. Give each row a key that belongs to its item: `key={item.id}`.' }] }],
            hint: 'Change `key={i}` to `key={item.id}`.',
            sol: `import { useState } from 'react';\n\nexport default function App() {\n  const [items, setItems] = useState([\n    { id: 1, name: "Tea" },\n    { id: 2, name: "Jam" },\n    { id: 3, name: "Milk" },\n  ]);\n  return (\n    <ul>\n      {items.map((item) => (\n        <li key={item.id}>\n          {item.name} <input placeholder="note" />{" "}\n          <button onClick={() =>\n            setItems(items.filter((x) => x.id !== item.id))}>\n            Remove\n          </button>\n        </li>\n      ))}\n    </ul>\n  );\n}` }
        ]
      },
      {
        id: 'r8l3', title: 'Build: a notes app', blurb: 'Three stages: add, search, and remember', build: true,
        steps: [
          { t: 'learn', h: 'A small app that keeps its data',
            md: 'This build makes a notes app that lets you add, delete and search, and still has your notes when you come back. It brings together lists of objects, derived values and an effect.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. A note is an object with an `id` and some `text`. Make Add put a new note at the end of the list, with an id one more than the last note’s, or 1 for the first. Empty the box afterwards, and ignore an empty box. Each note shows its text, and a Delete button that removes that one note.',
            starter: R2_N0,
            flow: [{ click: '#add' }, { dom: [{ sel: 'li', count: 0, msg: 'Pressing Add with an empty box shouldn’t add anything. Start `add` with `if (text.trim() === "") return;`.' }] },
              { type: ['#new', 'Buy milk'] }, { click: '#add' }, { type: ['#new', 'Call Jo'] }, { click: '#add' },
              { dom: [{ sel: 'li', count: 2, msg: 'After adding two notes there should be two list items. In `add`: `setNotes([...notes, { id: …, text: text }])`, and show them with `notes.map`.' }, { sel: 'li button', text: 'Delete', count: 2, msg: 'Each note needs a button that says Delete.' }, { sel: '#new', attr: { value: /^$/ }, msg: 'Empty the box after adding, with `setText("")`.' }] }, { click: 'li:nth-child(1) button' },
              { dom: [{ sel: 'li', count: 1, msg: 'Delete should remove one note. Use `notes.filter((x) => x.id !== n.id)`.' }, { sel: 'li', text: /^Call Jo/, msg: 'Deleting the first note should leave the second, Call Jo.' }] }],
            hint: 'In `add`: skip an empty box, then `const last = notes[notes.length - 1];` and `setNotes([...notes, { id: last ? last.id + 1 : 1, text: text }]);`, then `setText("")`. In the list: `notes.map((n) => <li key={n.id}>{n.text} <button onClick={…}>Delete</button></li>)`.',
            sol: R2_N1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a search box with the id `search`. The list should show only the notes whose text contains what’s typed there, whatever the capitals. Under the list, a paragraph says how many are showing, in the form 1 of 2 notes.',
            starter: R2_N1 + `\n`,
            flow: [{ dom: [{ sel: '#search', msg: 'Add a second input, with `id="search"`.' }] }, { type: ['#new', 'Buy milk'] }, { click: '#add' }, { type: ['#new', 'Call Jo'] }, { click: '#add' },
              { dom: [{ sel: 'p', text: '2 of 2 notes', msg: 'With nothing in the search box, the paragraph should say 2 of 2 notes.' }] }, { type: ['#search', 'MILK'] },
              { dom: [{ sel: 'li', count: 1, msg: 'Searching for MILK should leave one note showing. Filter with `n.text.toLowerCase().includes(query.toLowerCase())`.' }, { sel: 'li', text: /^Buy milk/, msg: 'The note left showing should be Buy milk.' }, { sel: 'p', text: '1 of 2 notes', msg: 'The paragraph should now say 1 of 2 notes: `{shown.length} of {notes.length} notes`.' }] }, { type: ['#search', ''] },
              { dom: [{ sel: 'li', count: 2, msg: 'Emptying the search box should bring every note back. Keep all the notes in state, and work the shown ones out on each draw.' }] }],
            hint: 'A third piece of state, `query`, for the search box. Above the `return`: `const shown = notes.filter((n) => n.text.toLowerCase().includes(query.toLowerCase()));`. Map over `shown` in the list, and add `<p>{shown.length} of {notes.length} notes</p>`.',
            sol: R2_N2 },
          { t: 'code', carry: true, q: 'Stage 3. Make the notes last. Whenever the list changes, save it in localStorage under the key `notes`, as JSON. And start from whatever is saved there, or an empty list if there’s nothing.',
            starter: R2_N2 + `\n`, stored: { notes: '[{"id":7,"text":"Saved earlier"}]' },
            flow: [{ dom: [{ sel: 'li', count: 1, msg: 'The app should start with the note that’s already saved. Begin the state with `useState(() => JSON.parse(localStorage.getItem("notes") || "[]"))`.' }, { sel: 'li', text: /^Saved earlier/, msg: 'The saved note should show its text.' }] },
              { type: ['#new', 'A new one'] }, { click: '#add' },
              { saved: ['notes', /Saved earlier.*A new one/], msg: 'After adding a note, the key `notes` should hold both notes. In an effect: `localStorage.setItem("notes", JSON.stringify(notes));`, with `[notes]` as its list.' },
              { dom: [{ sel: 'li', count: 2, msg: 'The new note should join the saved one in the list.' }] }],
            hint: 'Import `useEffect`. Start the state from storage: `useState(() => JSON.parse(localStorage.getItem("notes") || "[]"))`. Then `useEffect(() => { localStorage.setItem("notes", JSON.stringify(notes)); }, [notes]);`.',
            sol: R2_N3,
            why: 'That completes Level 2. Add some notes and press Run again: they’re still there. State, derived values, effects and saved data are the working parts of nearly every React app you’ll meet.' }
        ]
      }
    ]
  }
);
