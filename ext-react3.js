/* React, Level 3 (units 9 to 12): forms that check and send; fetching that follows a choice, waits for a pause and ignores late answers;
   wrappers, a store made of a reducer and context, and state that isn't needed; building for keyboards and screen readers, and optimistic updates.
   The pretend network grew for this level: a key can name a method ("POST https://…"), a key ending in "?" takes any query, and an answer can
   be { $: status, body, wait } or a function of the request. Checks can ask what was sent (`sent`), press a key (`key`) and leave a box (`blur`). */
var R3_ERR = '.error,.problem{color:#b00020;font-size:14px;margin:2px 0 10px}.done{color:#0a6b2d}';
var R3_CARD = '.card{border:1px solid #c9ccd6;border-radius:8px;padding:4px 12px;margin:8px 0}.card h2{font-size:18px;margin:6px 0}.card footer{margin:6px 0}';
var R3_TEAS = [{ id: 1, name: 'Green' }, { id: 2, name: 'Mint' }, { id: 3, name: 'Earl Grey' }, { id: 4, name: 'Jasmine' }, { id: 5, name: 'Lemon and ginger' }];
var R3_TEA_FIND = { 'https://api.loop.dev/teas?': function (req) { var q = String(req.query.q || '').toLowerCase(); return R3_TEAS.filter(function (t) { return t.name.toLowerCase().indexOf(q) >= 0; }); } };
var R3_TEA1 = { id: 1, name: 'Green', notes: 'fresh and grassy' }, R3_TEA2 = { id: 2, name: 'Mint', notes: 'cool and sweet' };
var R3_BOOKS = [{ id: 1, title: 'The Long Tide' }, { id: 2, title: 'Moon Harbour' }, { id: 3, title: 'A Quiet Engine' }, { id: 4, title: 'Paper Lanterns' }, { id: 5, title: 'The Glass Orchard' }, { id: 6, title: 'North of the Moon' }];
/* the book search: slow when asked for "the", and broken when asked for "crash" */
var R3_BOOK_FIND = { 'https://api.loop.dev/books?': function (req) {
  var q = String(req.query.q || '').toLowerCase(), list = R3_BOOKS.filter(function (b) { return b.title.toLowerCase().indexOf(q) >= 0; });
  if (q === 'crash') return { $: 500, body: { error: 'The search is down' } };
  return q === 'the' ? { $: 200, wait: 700, body: list } : list;
} };
var R3_IMP = `import { useState } from 'react';

`;
var R3_IMPE = `import { useState, useEffect } from 'react';

`;
/* r9l1: the shared handler that reads a tick box properly */
var R3_CHANGE = `  function change(e) {
    const { name, type, value, checked } = e.target;
    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value,
    });
  }
`;
var R3_CHANGE1 = `  function change(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }
`;
var R3_NEWS = (change) => R3_IMP + `export default function App() {
  const [form, setForm] = useState({
    email: "",
    news: false,
  });

` + change + `
  return (
    <form>
      <input name="email" placeholder="Email"
        value={form.email} onChange={change} />
      <label>
        <input type="checkbox" name="news"
          checked={form.news} onChange={change} />
        Send me the newsletter
      </label>
      <p className="summary">
        Newsletter: {form.news ? "yes" : "no"}
      </p>
    </form>
  );
}`;
var R3_JOIN = (change, submit) => R3_IMP + `export default function App() {
  const [form, setForm] = useState({
    name: "",
    plan: "free",
    terms: false,
  });
  const [done, setDone] = useState("");

` + change + `
` + submit + `
  return (
    <form onSubmit={submit}>
      <input name="name" placeholder="Name"
        value={form.name} onChange={change} />
      <select name="plan" value={form.plan}
        onChange={change}>
        <option value="free">Free</option>
        <option value="pro">Pro</option>
      </select>
      <label>
        <input type="checkbox" name="terms"
          checked={form.terms} onChange={change} />
        I agree to the terms
      </label>
      <button>Join</button>
      <p className="done">{done}</p>
    </form>
  );
}`;
/* r9l2: the booking form */
var R3_BOOKING = (check, submit, e1, e2) => R3_IMP + `function check(form) {
  const errors = {};
` + check + `  return errors;
}

export default function App() {
  const [form, setForm] = useState({
    name: "",
    size: "",
  });
  const [tried, setTried] = useState(false);
  const [booked, setBooked] = useState(false);
  const errors = check(form);

` + R3_CHANGE1 + `
  function submit(e) {
    e.preventDefault();
` + submit + `  }

  if (booked) {
    return <p className="done">Booked for {form.size}</p>;
  }
  return (
    <form onSubmit={submit}>
      <input name="name" placeholder="Name"
        value={form.name} onChange={change} />
` + e1 + `      <input name="size" type="number"
        placeholder="How many?"
        value={form.size} onChange={change} />
` + e2 + `      <button>Book</button>
    </form>
  );
}`;
/* r9l3: the feedback form */
var R3_FEEDBACK = (submit, button) => R3_IMP + `const API = "https://api.loop.dev/feedback";

export default function App() {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("idle");
  const [problem, setProblem] = useState("");

  async function submit(e) {
    e.preventDefault();
` + submit + `  }

  if (status === "done") {
    return <p className="done">Thanks for the feedback</p>;
  }
  return (
    <form onSubmit={submit}>
      <input value={text} placeholder="Your feedback"
        onChange={(e) => setText(e.target.value)} />
` + button + `      {status === "failed" &&
        <p className="error">{problem}</p>}
    </form>
  );
}`;
var R3_SEND = (extra, wait) => R3_IMP + `const API = "https://api.loop.dev/messages";

export default function App() {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("idle");

  async function submit(e) {
    e.preventDefault();
` + extra + `    setStatus("sending");
    const res = await fetch(API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: text }),
    });
    setStatus(res.ok ? "done" : "failed");
  }

  if (status === "done") return <p>Sent. Thank you.</p>;
  return (
    <form onSubmit={submit}>
      <input value={text} placeholder="Message"
        onChange={(e) => setText(e.target.value)} />
      <button disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Send"}
      </button>
      {status === "failed" && <p>That didn’t send.</p>}
    </form>
  );
}`;
/* r10l1: one tea at a time, and one person at a time */
var R3_TEA = (start, effect, chosen) => R3_IMPE + `const API = "https://api.loop.dev/teas/";

export default function App() {
  const [id, setId] = useState(` + start + `);
  const [tea, setTea] = useState(null);

` + effect + `
  return (
    <div>
      <button onClick={() => setId(1)}>Green</button>
      <button onClick={() => setId(2)}>Mint</button>
` + chosen + `      <p>
        {tea ? tea.name + ": " + tea.notes : "Loading…"}
      </p>
    </div>
  );
}`;
var R3_FX_PLAIN = `  useEffect(() => {
    setTea(null);
    fetch(API + id)
      .then((res) => res.json())
      .then((data) => setTea(data));
  }, [id]);
`;
var R3_WHO = (effect) => R3_IMPE + `const API = "https://api.loop.dev/users/";
const PEOPLE = [
  { id: 1, name: "Ada" },
  { id: 2, name: "Bo" },
  { id: 3, name: "Cy" },
];

export default function App() {
  const [id, setId] = useState(2);
  const [user, setUser] = useState(null);

` + effect + `
  return (
    <div>
      {PEOPLE.map((p) => (
        <button key={p.id} onClick={() => setId(p.id)}>
          {p.name}
        </button>
      ))}
      <p className="who">
        {user ? user.name + ", " + user.job : "Loading…"}
      </p>
    </div>
  );
}`;
/* r10l2: a search box, asking on every key and then after a pause */
var R3_SEARCH = (effect) => R3_IMPE + `const API = "https://api.loop.dev/teas?q=";

export default function App() {
  const [query, setQuery] = useState("");
  const [teas, setTeas] = useState([]);

` + effect + `
  return (
    <div>
      <input value={query} placeholder="Search teas"
        onChange={(e) => setQuery(e.target.value)} />
      <ul>
        {teas.map((t) => <li key={t.id}>{t.name}</li>)}
      </ul>
    </div>
  );
}`;
var R3_SLOWHOOK = `function useDebounced(value, ms) {
  const [slow, setSlow] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSlow(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return slow;
}
`;
var R3_NOTE = (hook) => R3_IMPE + `const API = "https://api.loop.dev/notes";

` + hook + `
export default function App() {
  const [text, setText] = useState("");
  const settled = useDebounced(text, 300);

  useEffect(() => {
    if (settled === "") return;
    fetch(API, {
      method: "POST",
      body: JSON.stringify({ text: settled }),
    });
  }, [settled]);

  return (
    <div>
      <textarea value={text}
        onChange={(e) => setText(e.target.value)} />
      <p className="state">
        {text === settled ? "Saved" : "Typing…"}
      </p>
    </div>
  );
}`;
/* r10l3: the book search, stage by stage */
var R3_FIND = (state, effect, body) => R3_IMPE + `const API = "https://api.loop.dev/books?q=";

export default function App() {
  const [query, setQuery] = useState("");
  const [books, setBooks] = useState(null);
` + state + `
` + effect + `  return (
    <div>
      <input value={query} placeholder="Search books"
        onChange={(e) => setQuery(e.target.value)} />
` + body + `    </div>
  );
}`;
var R3_FIND_LIST = `      {books && books.length === 0 &&
        <p className="empty">No matches</p>}
      <ul>
        {books && books.map((b) => (
          <li key={b.id}>{b.title}</li>
        ))}
      </ul>
`;
var R3_F0 = R3_FIND('', '', `      <ul>

      </ul>
`);
var R3_F1 = R3_FIND('', `  useEffect(() => {
    if (query === "") {
      setBooks(null);
      return;
    }
    fetch(API + query)
      .then((res) => res.json())
      .then((data) => setBooks(data));
  }, [query]);

`, R3_FIND_LIST);
var R3_F2 = R3_FIND('', `  useEffect(() => {
    if (query === "") {
      setBooks(null);
      return;
    }
    const id = setTimeout(() => {
      fetch(API + query)
        .then((res) => res.json())
        .then((data) => setBooks(data));
    }, 300);
    return () => clearTimeout(id);
  }, [query]);

`, R3_FIND_LIST);
var R3_F3 = R3_FIND(`  const [status, setStatus] = useState("idle");
`, `  useEffect(() => {
    if (query === "") {
      setBooks(null);
      setStatus("idle");
      return;
    }
    let ignore = false;
    setStatus("searching");
    const id = setTimeout(() => {
      fetch(API + query)
        .then((res) => {
          if (!res.ok) throw new Error("failed");
          return res.json();
        })
        .then((data) => {
          if (ignore) return;
          setBooks(data);
          setStatus("idle");
        })
        .catch(() => {
          if (!ignore) setStatus("failed");
        });
    }, 300);
    return () => {
      ignore = true;
      clearTimeout(id);
    };
  }, [query]);

`, `      {status === "searching" &&
        <p className="status">Searching…</p>}
      {status === "failed" &&
        <p className="error">Search is unavailable</p>}
      {status === "idle" && books && books.length === 0 &&
        <p className="empty">No matches</p>}
      {status !== "failed" && (
        <ul>
          {books && books.map((b) => (
            <li key={b.id}>{b.title}</li>
          ))}
        </ul>
      )}
`);
/* r11l1: three cards written out by hand, and the same three from one wrapper */
var R3_CARDS0 = `export default function App() {
  return (
    <div>
      <section className="card">
        <h2>Green tea</h2>
        <div className="body">
          <p>Fresh and grassy.</p>
        </div>
        <footer><button>Add</button></footer>
      </section>
      <section className="card">
        <h2>Mint tea</h2>
        <div className="body">
          <p>Cool and sweet.</p>
          <p>No caffeine.</p>
        </div>
        <footer><button>Add</button></footer>
      </section>
      <section className="card">
        <h2>Opening hours</h2>
        <div className="body">
          <p>9 to 5, every day.</p>
        </div>
      </section>
    </div>
  );
}`;
var R3_CARDS1 = `function Card({ title, footer, children }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <div className="body">{children}</div>
      {footer && <footer>{footer}</footer>}
    </section>
  );
}

export default function App() {
  return (
    <div>
      <Card title="Green tea"
        footer={<button>Add</button>}>
        <p>Fresh and grassy.</p>
      </Card>
      <Card title="Mint tea"
        footer={<button>Add</button>}>
        <p>Cool and sweet.</p>
        <p>No caffeine.</p>
      </Card>
      <Card title="Opening hours">
        <p>9 to 5, every day.</p>
      </Card>
    </div>
  );
}`;
/* r11l2: a basket store, and a to-do app before and after it gets one */
var R3_CART_TOP = `const BasketContext = createContext(null);
const DispatchContext = createContext(null);

function reducer(basket, action) {
  if (action.type === "add") {
    return [...basket, action.item];
  }
  if (action.type === "clear") return [];
  return basket;
}
`;
var R3_TODO_RED = `function reducer(todos, action) {
  if (action.type === "add") {
    return [...todos, {
      id: todos.length + 1,
      text: action.text,
      done: false,
    }];
  }
  if (action.type === "toggle") {
    return todos.map((t) =>
      t.id === action.id ? { ...t, done: !t.done } : t);
  }
  return todos;
}
`;
var R3_TODO_FORM = (head, extra) => `function AddForm(` + head + `) {
` + extra + `  const [text, setText] = useState("");
  function submit(e) {
    e.preventDefault();
    dispatch({ type: "add", text: text });
    setText("");
  }
  return (
    <form onSubmit={submit}>
      <input value={text}
        onChange={(e) => setText(e.target.value)} />
      <button id="add">Add</button>
    </form>
  );
}
`;
var R3_TODO_LIST = (head, extra) => `function List(` + head + `) {
` + extra + `  return (
    <ul>
      {todos.map((t) => (
        <li key={t.id}>
          <button onClick={() =>
            dispatch({ type: "toggle", id: t.id })}>
            {t.done ? "Done: " : "To do: "}{t.text}
          </button>
        </li>
      ))}
    </ul>
  );
}
`;
var R3_TODO_SUM = (head, extra) => `function Summary(` + head + `) {
` + extra + `  const done = todos.filter((t) => t.done).length;
  return (
    <p className="sum">
      {done} of {todos.length} done
    </p>
  );
}
`;
var R3_TODO0 = `import { useReducer, useState } from 'react';

` + R3_TODO_RED + `
` + R3_TODO_FORM('{ dispatch }', '') + `
` + R3_TODO_LIST('{ todos, dispatch }', '') + `
` + R3_TODO_SUM('{ todos }', '') + `
function Page({ todos, dispatch }) {
  return (
    <main>
      <AddForm dispatch={dispatch} />
      <List todos={todos} dispatch={dispatch} />
      <Summary todos={todos} />
    </main>
  );
}

export default function App() {
  const [todos, dispatch] = useReducer(reducer, []);
  return <Page todos={todos} dispatch={dispatch} />;
}`;
var R3_TODO1 = `import {
  createContext, useContext, useReducer, useState,
} from 'react';

const TodosContext = createContext(null);
const DispatchContext = createContext(null);

` + R3_TODO_RED + `
function TodoProvider({ children }) {
  const [todos, dispatch] = useReducer(reducer, []);
  return (
    <TodosContext.Provider value={todos}>
      <DispatchContext.Provider value={dispatch}>
        {children}
      </DispatchContext.Provider>
    </TodosContext.Provider>
  );
}

` + R3_TODO_FORM('', `  const dispatch = useContext(DispatchContext);
`) + `
` + R3_TODO_LIST('', `  const todos = useContext(TodosContext);
  const dispatch = useContext(DispatchContext);
`) + `
` + R3_TODO_SUM('', `  const todos = useContext(TodosContext);
`) + `
function Page() {
  return (
    <main>
      <AddForm />
      <List />
      <Summary />
    </main>
  );
}

export default function App() {
  return (
    <TodoProvider>
      <Page />
    </TodoProvider>
  );
}`;
/* r11l3: a picked tea kept as a copy, then as an id; and a draft that should start again for each person */
var R3_PICK = (state, set, detail) => R3_IMP + `export default function App() {
  const [teas, setTeas] = useState([
    { id: 1, name: "Green", price: 3 },
    { id: 2, name: "Mint", price: 4 },
  ]);
` + state + `
  function raise() {
    setTeas(teas.map((t) =>
      ({ ...t, price: t.price + 1 })));
  }

  return (
    <div>
      {teas.map((t) => (
        <button key={t.id} className="tea"
          onClick={() => ` + set + `}>
          {t.name} £{t.price}
        </button>
      ))}
      <button id="raise" onClick={raise}>
        Raise prices
      </button>
` + detail + `    </div>
  );
}`;
var R3_PICK0 = R3_PICK(`  const [picked, setPicked] = useState(null);
`, 'setPicked(t)', `      {picked && (
        <p className="detail">
          Picked: {picked.name}, £{picked.price}
        </p>
      )}
`);
var R3_PICK1 = R3_PICK(`  const [pickedId, setPickedId] = useState(null);
  const picked = teas.find((t) => t.id === pickedId);
`, 'setPickedId(t.id)', `      {picked && (
        <p className="detail">
          Picked: {picked.name}, £{picked.price}
        </p>
      )}
`);
var R3_DRAFT = (key) => R3_IMP + `function Draft({ to }) {
  const [text, setText] = useState("");
  return (
    <div>
      <p>Message to {to}</p>
      <textarea value={text}
        onChange={(e) => setText(e.target.value)} />
    </div>
  );
}

export default function App() {
  const [to, setTo] = useState("Ada");
  return (
    <div>
      <button id="ada" onClick={() => setTo("Ada")}>
        Ada
      </button>
      <button id="bo" onClick={() => setTo("Bo")}>
        Bo
      </button>
      <Draft ` + key + `to={to} />
    </div>
  );
}`;
/* r12l1: a question that opens an answer */
var R3_FAQ0 = R3_IMP + `export default function App() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="q"
        onClick={() => setOpen(!open)}>
        When do you deliver?
      </div>
      {open && <p className="a">Monday to Friday.</p>}
    </div>
  );
}`;
var R3_FAQ1 = R3_IMP + `export default function App() {
  const [open, setOpen] = useState(false);
  return (
    <div onKeyDown={(e) => {
      if (e.key === "Escape") setOpen(false);
    }}>
      <button className="q" aria-expanded={open}
        onClick={() => setOpen(!open)}>
        When do you deliver?
      </button>
      {open && <p className="a">Monday to Friday.</p>}
    </div>
  );
}`;
/* r12l2: a heart, and a list of jobs */
var R3_LIKE = (state, toggle, tail) => R3_IMP + `const API = "https://api.loop.dev/likes";

export default function App() {
  const [liked, setLiked] = useState(false);
` + state + `
  async function toggle() {
` + toggle + `  }

  return (
    <div>
      <button onClick={toggle}>
        {liked ? "♥ Liked" : "♡ Like"}
      </button>
` + tail + `    </div>
  );
}`;
var R3_JOBS = (finish) => R3_IMP + `const API = "https://api.loop.dev/tasks/";

export default function App() {
  const [tasks, setTasks] = useState([
    { id: 1, text: "Water the plants", done: false },
    { id: 2, text: "Post the letter", done: false },
  ]);
  const [problem, setProblem] = useState("");

  function mark(id, done) {
    setTasks((now) => now.map((t) =>
      t.id === id ? { ...t, done: done } : t));
  }

  async function finish(id) {
` + finish + `  }

  return (
    <div>
      <ul>
        {tasks.map((t) => (
          <li key={t.id}
            className={t.done ? "done" : ""}>
            {t.text}{" "}
            {!t.done && (
              <button onClick={() => finish(t.id)}>
                Done
              </button>
            )}
          </li>
        ))}
      </ul>
      {problem && <p className="error">{problem}</p>}
    </div>
  );
}`;
/* r12l3: the reading list, stage by stage */
var R3_READ = (state, errors, submit, e1, e2, list, tail) => R3_IMP + `const API = "https://api.loop.dev/books";

export default function App() {
  const [books, setBooks] = useState([]);
  const [form, setForm] = useState({
    title: "",
    author: "",
  });
  const [tried, setTried] = useState(false);
` + state + `
  const errors = {};
` + errors + `
` + R3_CHANGE1 + `
` + submit + `
  return (
    <div>
      <form onSubmit={submit}>
        <label htmlFor="title">Title</label>
        <input id="title" name="title"
          value={form.title} onChange={change} />
` + e1 + `        <label htmlFor="author">Author</label>
        <input id="author" name="author"
          value={form.author} onChange={change} />
` + e2 + `        <button id="add">Add</button>
      </form>
      <ul>
` + list + `      </ul>
` + tail + `    </div>
  );
}`;
var R3_READ_ERRS = `  if (form.title.trim() === "")
    errors.title = "Enter a title";
  if (form.author.trim() === "")
    errors.author = "Enter an author";
`;
var R3_READ_E1 = `        {tried && errors.title &&
          <p className="error">{errors.title}</p>}
`;
var R3_READ_E2 = `        {tried && errors.author &&
          <p className="error">{errors.author}</p>}
`;
var R3_READ_NEW = (extra) => `    if (Object.keys(errors).length > 0) {
      setTried(true);
      return;
    }
    const last = books[books.length - 1];
    const book = {
      id: last ? last.id + 1 : 1,
      title: form.title.trim(),
      author: form.author.trim(),
` + extra + `    };
    setBooks([...books, book]);
    setForm({ title: "", author: "" });
    setTried(false);
`;
var R3_READ_SAVE = `    setProblem("");
    try {
      const res = await fetch(API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(book),
      });
      if (!res.ok) throw new Error("refused");
    } catch (err) {
      setBooks((now) =>
        now.filter((b) => b.id !== book.id));
      setProblem(book.title + " was not saved");
    }
`;
var R3_READ_LIST1 = `        {books.map((b) => (
          <li key={b.id}>{b.title} by {b.author}</li>
        ))}
`;
var R3_READ_PROB = `      {problem &&
        <p className="problem" role="alert">{problem}</p>}
`;
var R3_RD0 = R3_READ('', '', `  function submit(e) {
    e.preventDefault();

  }
`, `
`, `
`, `
`, '');
var R3_RD1 = R3_READ('', R3_READ_ERRS, `  function submit(e) {
    e.preventDefault();
` + R3_READ_NEW('') + `  }
`, R3_READ_E1, R3_READ_E2, R3_READ_LIST1, '');
var R3_RD2 = R3_READ(`  const [problem, setProblem] = useState("");
`, R3_READ_ERRS, `  async function submit(e) {
    e.preventDefault();
` + R3_READ_NEW('') + R3_READ_SAVE + `  }
`, R3_READ_E1, R3_READ_E2, R3_READ_LIST1, R3_READ_PROB);
var R3_RD3 = R3_READ(`  const [problem, setProblem] = useState("");
`, R3_READ_ERRS, `  async function submit(e) {
    e.preventDefault();
` + R3_READ_NEW(`      read: false,
`) + R3_READ_SAVE + `  }

  function toggle(id) {
    setBooks(books.map((b) =>
      b.id === id ? { ...b, read: !b.read } : b));
  }
`, R3_READ_E1, R3_READ_E2, `        {books.map((b) => (
          <li key={b.id}>
            {b.title} by {b.author}{" "}
            <button aria-pressed={b.read}
              onClick={() => toggle(b.id)}>
              {b.read ? "Read" : "Mark as read"}
            </button>
          </li>
        ))}
`, R3_READ_PROB + `      <p role="status">
        {books.filter((b) => b.read).length} of{" "}
        {books.length} read
      </p>
`);
COURSE_REACT.units.push(
  /* ───────────────────────── Unit 9 ───────────────────────── */
  {
    id: 'r9', title: 'Forms that hold up',
    lessons: [
      {
        id: 'r9l1', title: 'One object, one handler', blurb: 'A whole form in a single piece of state',
        steps: [
          { t: 'learn', h: 'A form is one thing',
            md: 'A sign-up form with six boxes could have six pieces of state and six handlers. It’s tidier to keep the whole form in one object.\n\nEach input gets a `name` that matches its key in the object. One handler then serves them all: it copies the form, and replaces the one key that changed. The square brackets in `[e.target.name]` mean “use this value as the key”. Type in both boxes and watch the object.',
            code: R3_IMP + `export default function App() {
  const [form, setForm] = useState({
    name: "",
    email: "",
  });

` + R3_CHANGE1 + `
  return (
    <form>
      <input name="name" placeholder="Name"
        value={form.name} onChange={change} />
      <input name="email" placeholder="Email"
        value={form.email} onChange={change} />
      <p>{JSON.stringify(form)}</p>
    </form>
  );
}` },
          { t: 'choice', q: 'In `{ ...form, [e.target.name]: e.target.value }`, what do the square brackets do?',
            opts: ['Use the input’s name as the key to replace', 'Make a list with one item in it', 'Mark that key as optional', 'Copy the whole form a second time'], a: 0,
            why: 'Without the brackets the key would be the literal word. With them, JavaScript works the key out first, so one line can update whichever box was typed in.' },
          { t: 'learn', h: 'Ticks and menus',
            md: 'A `<select>` works like a text box: it has a `value`, and `onChange` fires when the choice changes. A checkbox is the odd one out. Its answer is in `checked`, which is true or false, and its `value` never changes.\n\nSo the shared handler asks the input what type it is, and reads the right property.',
            code: R3_IMP + `export default function App() {
  const [form, setForm] = useState({
    size: "small",
    gift: false,
  });

` + R3_CHANGE + `
  return (
    <form>
      <select name="size" value={form.size}
        onChange={change}>
        <option value="small">Small</option>
        <option value="large">Large</option>
      </select>
      <label>
        <input type="checkbox" name="gift"
          checked={form.gift} onChange={change} />
        Gift wrap
      </label>
      <p>
        {form.size}, {form.gift ? "wrapped" : "plain"}
      </p>
    </form>
  );
}` },
          { t: 'choice', q: 'Which property of a checkbox says whether it’s ticked?',
            opts: ['`checked`', '`value`', '`ticked`', '`selected`'], a: 0,
            why: '`checked` is true or false. A checkbox does have a `value`, but it’s a fixed label that’s the same whether the box is ticked or not.' },
          { t: 'learn', h: 'Sending the form',
            md: 'A `<form>` has an event of its own, `onSubmit`. It fires when the form’s button is pressed, and also when Enter is pressed in one of its boxes, so one handler covers both.\n\nLeft alone, the browser would then load the page afresh and throw the state away. `e.preventDefault()` tells it not to.',
            code: R3_IMP + `export default function App() {
  const [name, setName] = useState("");
  const [sent, setSent] = useState("");

  function submit(e) {
    e.preventDefault();
    setSent("Thanks, " + name);
  }

  return (
    <form onSubmit={submit}>
      <input value={name} placeholder="Name"
        onChange={(e) => setName(e.target.value)} />
      <button>Send</button>
      <p>{sent}</p>
    </form>
  );
}` },
          { t: 'blank', q: 'Stop the browser reloading the page', code: `function submit(e) {\n  e.___();\n  save(form);\n}`, gaps: ['preventDefault'],
            opts: ['preventDefault', 'stopReload', 'cancel', 'submit'],
            why: 'Reloading is what a form does by default. `preventDefault` switches that off, and leaves the rest to your handler.' },
          { t: 'fix', q: 'Once the newsletter box is ticked, it can’t be unticked. Fix `change` so that a checkbox stores true or false, and the text box still works.',
            starter: R3_NEWS(R3_CHANGE1),
            flow: [{ click: 'input[type=checkbox]' }, { dom: [{ sel: '.summary', text: 'Newsletter: yes', msg: 'Ticking the box should make the line say Newsletter: yes.' }] },
              { click: 'input[type=checkbox]' }, { dom: [{ sel: '.summary', text: 'Newsletter: no', msg: 'A second press should untick the box, and it stayed ticked. The handler stores the checkbox’s `value`, which is always the text on. Store `e.target.checked` for a checkbox.' }] },
              { type: ['input[name=email]', 'sam@example.com'] }, { dom: [{ sel: 'input[name=email]', attr: { value: 'sam@example.com' }, msg: 'The email box should still keep what’s typed. Use `checked` only when `e.target.type` is `"checkbox"`, and `value` otherwise.' }] }],
            nudge: 'A checkbox doesn’t report its answer in `value`. Which of its properties is true or false?',
            hint: 'In `change`, the new value should be `e.target.type === "checkbox" ? e.target.checked : e.target.value`.',
            sol: R3_NEWS(R3_CHANGE) },
          { t: 'code', q: 'Finish the two handlers. `change` keeps all three answers in the one `form` object. `submit` stops the page reloading. Then, if the terms box is ticked, it sets `done` to a line such as `Ada joined on pro`. Without the tick, it sets `done` to `Please agree to the terms`.',
            starter: R3_JOIN(`  function change(e) {

  }
`, `  function submit(e) {

  }
`),
            must: [[/preventDefault\s*\(\s*\)/, 'Start `submit` with `e.preventDefault();`, so that the browser doesn’t reload the page.']],
            flow: [{ type: ['input[name=name]', 'Ada'] }, { dom: [{ sel: 'input[name=name]', attr: { value: 'Ada' }, msg: 'The name box should keep what’s typed. In `change`: `setForm({ ...form, [e.target.name]: … })`.' }] },
              { type: ['select', 'pro'] }, { dom: [{ sel: 'select', attr: { value: 'pro' }, msg: 'Choosing Pro should stick. The same `change` handler serves the menu: it has a `name` and a `value` like a text box.' }] },
              { click: 'button' }, { dom: [{ sel: '.done', text: 'Please agree to the terms', msg: 'With the terms box empty, pressing Join should show Please agree to the terms.' }] },
              { click: 'input[type=checkbox]' }, { click: 'button' },
              { dom: [{ sel: '.done', text: 'Ada joined on pro', msg: 'With the box ticked, Join should show Ada joined on pro. Store `checked` for the checkbox, then build the line from `form.name` and `form.plan`.' }] },
              { click: 'input[type=checkbox]' }, { click: 'button' },
              { dom: [{ sel: '.done', text: 'Please agree to the terms', msg: 'With the box unticked again, Join should go back to Please agree to the terms. A checkbox’s `value` is always the text on, so store its `checked` instead.' }] }],
            nudge: 'One handler can serve a text box, a menu and a tick box, as long as it reads `checked` from the tick box.',
            hint: '`change`: `const { name, type, value, checked } = e.target;` then `setForm({ ...form, [name]: type === "checkbox" ? checked : value });`. `submit`: `e.preventDefault();`, then `if (!form.terms) { setDone("Please agree to the terms"); return; }`, then `setDone(form.name + " joined on " + form.plan);`.',
            sol: R3_JOIN(R3_CHANGE, `  function submit(e) {
    e.preventDefault();
    if (!form.terms) {
      setDone("Please agree to the terms");
      return;
    }
    setDone(form.name + " joined on " + form.plan);
  }
`) }
        ]
      },
      {
        id: 'r9l2', title: 'Checking as you go', blurb: 'Say what’s wrong, at the right moment',
        steps: [
          { t: 'learn', h: 'Errors are worked out, not stored',
            md: 'The rules of a form are a calculation: given these values, what’s wrong with them? So the errors don’t belong in state. A plain function works them out on every draw, like any other derived value, and they can never fall out of step with what’s been typed.\n\nType in the boxes, and each message goes as soon as its box is right.', css: R3_ERR,
            code: R3_IMP + `function check(form) {
  const errors = {};
  if (form.name.trim() === "")
    errors.name = "Enter your name";
  if (!form.email.includes("@"))
    errors.email = "Enter an email address";
  return errors;
}

export default function App() {
  const [form, setForm] = useState({
    name: "",
    email: "",
  });
  const errors = check(form);

` + R3_CHANGE1 + `
  return (
    <form>
      <input name="name" placeholder="Name"
        value={form.name} onChange={change} />
      <p className="error">{errors.name}</p>
      <input name="email" placeholder="Email"
        value={form.email} onChange={change} />
      <p className="error">{errors.email}</p>
    </form>
  );
}` },
          { t: 'choice', q: 'Why work the errors out on each draw, and not keep them in state?',
            opts: ['They follow from the values, so a stored copy could only go stale', 'State can’t hold an object of messages', 'A function runs faster than reading state', 'Errors in state can’t be shown in JSX'], a: 0,
            why: 'Anything that can be worked out from state shouldn’t be state as well. Two copies of one fact are two things to keep in step.' },
          { t: 'learn', h: 'Not too soon',
            md: 'That form complains before anyone has typed a letter. Better manners: stay quiet until the visitor has had a go.\n\n`onBlur` fires when a box loses the focus, which is the moment someone moves on from it. Remember that in state, and show the message only once the box has been touched. Tap in the first box, then tap the second.', css: R3_ERR,
            code: R3_IMP + `export default function App() {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const error = email.includes("@")
    ? "" : "Enter an email address";

  return (
    <form>
      <input placeholder="Email" value={email}
        onChange={(e) => setEmail(e.target.value)}
        onBlur={() => setTouched(true)} />
      {touched && error &&
        <p className="error">{error}</p>}
      <input placeholder="Another box" />
    </form>
  );
}` },
          { t: 'choice', q: 'When does `onBlur` fire?',
            opts: ['When the visitor leaves the box', 'Each time a key is pressed', 'When the box first appears', 'When the form is sent'], a: 0,
            why: 'A box has the focus while it’s being typed in. Moving on, with a tap elsewhere or the Tab key, blurs it.' },
          { t: 'learn', h: 'Stopping a bad send',
            md: 'The other moment to speak up is when someone presses the button. The handler notes that they’ve tried, and stops if anything is wrong. From then on the message shows, and it goes by itself once the box is put right.\n\nIt’s tempting to disable the button until the form is valid. But a greyed-out button doesn’t say what’s wrong.', css: R3_ERR,
            code: R3_IMP + `export default function App() {
  const [name, setName] = useState("");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const error = name.trim() === ""
    ? "Enter your name" : "";

  function submit(e) {
    e.preventDefault();
    setTried(true);
    if (error) return;
    setSent(true);
  }

  if (sent) return <p>Thanks, {name}</p>;
  return (
    <form onSubmit={submit}>
      <input placeholder="Name" value={name}
        onChange={(e) => setName(e.target.value)} />
      {tried && error &&
        <p className="error">{error}</p>}
      <button>Send</button>
    </form>
  );
}` },
          { t: 'choice', q: 'A form keeps its Send button disabled until every box is valid, and shows no messages. What’s the problem?',
            opts: ['Nobody can tell what still needs fixing', 'A disabled button still sends the form', 'The boxes can’t be typed in', 'The form reloads the page'], a: 0,
            why: 'A button that does nothing, with no explanation, leaves people guessing. Let them press it, then say plainly what to fix.' },
          { t: 'blank', q: 'True when there are no errors at all', code: `const errors = check(form);\nconst ok = Object.___(errors).length === 0;`, gaps: ['keys'],
            opts: ['keys', 'size', 'count', 'all'],
            why: '`Object.keys` lists the keys of an object. An errors object with no keys has nothing to report.' },
          { t: 'code', q: 'Finish the booking form. `check` should put `Enter a name` under the key `name` when the name is empty, and `Between 1 and 8 people` under `size` when the number isn’t from 1 to 8. Show each message in a `<p className="error">` under its box, but only once Book has been pressed. Book goes through only when there are no errors.',
            css: R3_ERR,
            starter: R3_BOOKING(`
`, `
`, `
`, `
`),
            flow: [{ dom: [{ sel: '.error', count: 0, msg: 'No messages should show before Book is pressed. Draw each one only when `tried` is true and there’s a message: `{tried && errors.name && <p className="error">…</p>}`.' }] },
              { click: 'button' },
              { dom: [{ sel: '.done', count: 0, msg: 'An empty form shouldn’t be booked. In `submit`, stop when `Object.keys(errors).length > 0`.' }, { sel: '.error', text: 'Enter a name', msg: 'After Book is pressed on an empty form, a `<p className="error">` under the name box should say Enter a name. Set `errors.name` in `check`, and call `setTried(true)` in `submit`.' }, { sel: '.error', text: 'Between 1 and 8 people', msg: 'With no number, a second `<p className="error">` should say Between 1 and 8 people. In `check`: `const n = Number(form.size);` and test `n >= 1 && n <= 8`.' }] },
              { type: ['input[name=name]', 'Sam'] },
              { dom: [{ sel: '.error', count: 1, msg: 'The name message should go as soon as a name is typed. Work the errors out from the form on every draw, and draw a paragraph only when its message exists.' }] },
              { type: ['input[name=size]', '9'] }, { dom: [{ sel: '.error', text: 'Between 1 and 8 people', count: 1, msg: 'A party of 9 is one too many, so the size message should still show. Test `n >= 1 && n <= 8`.' }] },
              { type: ['input[name=size]', '0'] }, { dom: [{ sel: '.error', text: 'Between 1 and 8 people', count: 1, msg: 'A party of 0 is too few, so the size message should still show.' }] },
              { type: ['input[name=size]', '8'] },
              { dom: [{ sel: '.error', count: 0, msg: 'With a name and a party of 8, no messages should be left. Eight is allowed.' }, { sel: '.done', count: 0, msg: 'Filling the form in shouldn’t book it. Only `submit` should call `setBooked(true)`.' }] },
              { click: 'button' }, { dom: [{ sel: '.done', text: 'Booked for 8', msg: 'With everything right, Book should go through and show Booked for 8. After the check in `submit`, call `setBooked(true)`.' }] }],
            nudge: 'Three places need lines: `check` decides what’s wrong, `submit` notes the try and stops a bad one, and each box gets a paragraph that only appears when it has something to say.',
            hint: 'In `check`: `if (form.name.trim() === "") errors.name = "Enter a name";`, then `const n = Number(form.size);` and `if (!(n >= 1 && n <= 8)) errors.size = "Between 1 and 8 people";`. In `submit`: `setTried(true);`, `if (Object.keys(errors).length > 0) return;`, `setBooked(true);`. Under each box: `{tried && errors.name && <p className="error">{errors.name}</p>}`, and the same for `size`.',
            sol: R3_BOOKING(`  if (form.name.trim() === "")
    errors.name = "Enter a name";
  const n = Number(form.size);
  if (!(n >= 1 && n <= 8))
    errors.size = "Between 1 and 8 people";
`, `    setTried(true);
    if (Object.keys(errors).length > 0) return;
    setBooked(true);
`, `      {tried && errors.name &&
        <p className="error">{errors.name}</p>}
`, `      {tried && errors.size &&
        <p className="error">{errors.size}</p>}
`) }
        ]
      },
      {
        id: 'r9l3', title: 'Sending, and what comes back', blurb: 'Waiting, success and failure, without the muddle',
        steps: [
          { t: 'learn', h: 'One status, not three flags',
            md: 'Sending a form means a request to a server: `method: "POST"` says that data is going up, and `body` carries it as JSON text. That takes time, and it can fail.\n\nIt’s tempting to track this with three true-or-false flags for sending, done and failed. But three flags have eight combinations, and most of them are nonsense. One `status` can only ever be one thing.',
            net: { 'POST https://api.loop.dev/messages': { $: 201, wait: 900, body: { id: 1 } } },
            code: R3_SEND('', 900) },
          { t: 'choice', q: 'What’s wrong with keeping `isSending`, `isDone` and `isFailed` as three separate pieces of state?',
            opts: ['They can contradict each other, such as sending and done at once', 'React allows only two pieces of state', 'True-or-false values can’t be used in JSX', 'Each one needs an effect of its own'], a: 0,
            why: 'Every handler has to remember to set all three correctly. One status with named values makes the impossible states impossible to write.' },
          { t: 'learn', h: 'Once is enough',
            md: 'Look at `disabled={status === "sending"}` on the button. Someone impatient will press Send twice, and without it the message goes twice. Enter submits a form too, so the handler checks as well.\n\nThis pretend server is slow. Press Send several times quickly, and watch the log: one request.',
            net: { 'POST https://api.loop.dev/messages': { $: 201, wait: 1800, body: { id: 1 } } },
            code: R3_SEND(`    if (status === "sending") return;
    console.log("Sending: " + text);
`, 1800) },
          { t: 'choice', q: 'Why disable the button while a request is on its way?',
            opts: ['So that a second press can’t send it twice', 'So that the request travels faster', 'Because fetch fails if the button is enabled', 'To clear what was typed in the box'], a: 0,
            why: 'Two presses would mean two orders, two messages or two payments. The changed label also tells the visitor that something is happening.' },
          { t: 'learn', h: 'When the answer is no',
            md: 'There are two ways to fail. The server can answer with a refusal: `res.ok` is false, and the body often says why. Or the request never arrives, and `fetch` throws. One `try` and `catch` handles both, as long as a refusal is turned into a thrown error.\n\nThis pretend server already has a sam. Try that name, then a different one.', css: R3_ERR,
            net: { 'POST https://api.loop.dev/names': function (req) { return req.body && String(req.body.name).toLowerCase() === 'sam' ? { $: 409, body: { error: 'That name is taken' } } : { $: 201, body: { ok: true } }; } },
            code: R3_IMP + `const API = "https://api.loop.dev/names";

export default function App() {
  const [name, setName] = useState("");
  const [status, setStatus] = useState("idle");
  const [problem, setProblem] = useState("");

  async function submit(e) {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch(API, {
        method: "POST",
        body: JSON.stringify({ name: name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStatus("done");
    } catch (err) {
      setProblem(err.message);
      setStatus("failed");
    }
  }

  if (status === "done") return <p>Welcome, {name}</p>;
  return (
    <form onSubmit={submit}>
      <input value={name} placeholder="Pick a name"
        onChange={(e) => setName(e.target.value)} />
      <button disabled={status === "sending"}>Join</button>
      {status === "failed" &&
        <p className="error">{problem}</p>}
    </form>
  );
}` },
          { t: 'blank', q: 'Send data to the server, not just ask for some', code: `fetch(API, {\n  method: "___",\n  body: JSON.stringify(form),\n});`, gaps: ['POST'],
            opts: ['POST', 'GET', 'SEND', 'PUSH'],
            why: '`GET` asks for data and is what `fetch` does when no method is given. `POST` sends something new, with the data in the body.' },
          { t: 'order', norun: true, q: 'Put the lines of a submit handler in order.',
            lines: ['async function submit(e) {', '  e.preventDefault();', '  setStatus("sending");', '  const res = await fetch(API, options);', '  setStatus(res.ok ? "done" : "failed");', '}'],
            why: 'Stop the reload, say that it’s sending, make the request, and record how it went.' },
          { t: 'code', q: 'Finish the form. On submit, POST the text to `API` as JSON in the shape `{ "text": … }`. While the answer is on its way, the button is disabled and reads `Sending…`. If the server refuses, put the `error` from its answer in `problem`, set the status to `"failed"`, and let them try again. This practice server refuses the first try and accepts the second.',
            css: R3_ERR,
            net: { 'POST https://api.loop.dev/feedback': function (req) { return req.n === 0 ? { $: 503, wait: 150, body: { error: 'Server is busy' } } : { $: 201, wait: 150, body: { id: 7 } }; } },
            starter: R3_FEEDBACK(`
`, `      <button>Send</button>
`),
            flow: [{ type: ['input', 'Great app'] }, { click: 'button' },
              { dom: [{ sel: 'button[disabled]', text: /^Sending(…|\.\.\.)$/, msg: 'Straight after Send is pressed, the button should be disabled and read Sending…. Call `setStatus("sending")` first, and give the button `disabled={status === "sending"}`.' }] },
              { sent: 'POST https://api.loop.dev/feedback', body: /"text"\s*:\s*"Great app"/, msg: 'The text should be sent with `fetch(API, { method: "POST", body: JSON.stringify({ text: text }) })`.' },
              { wait: 280 },
              { dom: [{ sel: '.error', text: 'Server is busy', msg: 'The first try is refused, so the server’s message, Server is busy, should show. Read the answer with `await res.json()`, and when `res.ok` is false put its `error` in `problem` and set the status to `"failed"`.' }, { sel: 'button:not([disabled])', text: 'Send', msg: 'After a refusal the button should say Send and be ready to press again.' }] },
              { click: 'button' }, { wait: 280 },
              { dom: [{ sel: '.done', text: 'Thanks for the feedback', msg: 'The second try is accepted, so the thank-you line should replace the form. Set the status to `"done"` when `res.ok` is true.' }] },
              { sent: 'POST https://api.loop.dev/feedback', count: 2, msg: 'Each press of Send should make exactly one request.' }],
            nudge: 'The status moves from idle to sending, and then to done or failed. Each of those moments is one call to `setStatus`.',
            hint: 'In `submit`: `setStatus("sending");`, then inside `try`: `const res = await fetch(API, { method: "POST", body: JSON.stringify({ text: text }) });`, `const data = await res.json();`, `if (!res.ok) throw new Error(data.error);`, `setStatus("done");`. In `catch (err)`: `setProblem(err.message); setStatus("failed");`. The button: `<button disabled={status === "sending"}>{status === "sending" ? "Sending…" : "Send"}</button>`.',
            sol: R3_FEEDBACK(`    if (status === "sending") return;
    setStatus("sending");
    try {
      const res = await fetch(API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStatus("done");
    } catch (err) {
      setProblem(err.message);
      setStatus("failed");
    }
`, `      <button disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Send"}
      </button>
`) }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 10 ───────────────────────── */
  {
    id: 'r10', title: 'Talking to a server',
    lessons: [
      {
        id: 'r10l1', title: 'Fetch when something changes', blurb: 'Follow a choice, and ignore answers that arrive late',
        steps: [
          { t: 'learn', h: 'An effect that follows a value',
            md: 'In Level 2 an effect fetched once, when the app started. More often, what to fetch depends on a choice: which tab, which product, which person.\n\nPut the choice in the effect’s list, and React fetches again each time it changes. Setting the tea to `null` first brings back the Loading line while the new one is on its way.',
            net: { 'https://api.loop.dev/teas/1': R3_TEA1, 'https://api.loop.dev/teas/2': R3_TEA2 },
            code: R3_TEA('1', R3_FX_PLAIN, '') },
          { t: 'choice', q: 'The effect ends with `}, [id]);`. When does it run?',
            opts: ['After the first draw, and again whenever id changes', 'Once only, after the first draw', 'After every draw, whatever changed', 'Only when a button is pressed twice'], a: 0,
            why: 'The list names what the effect depends on. A different `id` means a different address, so the effect has to run again.' },
          { t: 'learn', h: 'The answer that arrives late',
            md: 'Answers don’t have to come back in the order the questions went out. On this pretend server Green takes a second and a half, and Mint is quick.\n\nPress Green, then Mint straight away. Mint shows, and then Green’s late answer lands on top of it. The choice says Mint, and the screen says Green.',
            net: { 'https://api.loop.dev/teas/1': { $: 200, wait: 1500, body: R3_TEA1 }, 'https://api.loop.dev/teas/2': R3_TEA2 },
            code: R3_TEA('2', R3_FX_PLAIN, `      <p>Chosen: {id === 1 ? "Green" : "Mint"}</p>
`) },
          { t: 'choice', q: 'Why does the wrong tea end up on the screen?',
            opts: ['The older request finished last, and its answer went into state', 'The server mixed up the two teas', 'React drew the buttons in the wrong order', 'The effect only ever runs once'], a: 0,
            why: 'Both requests were still in the air. Whichever answer lands last wins, and nothing in the code asks whether it’s still wanted.' },
          { t: 'learn', h: 'Ignoring a stale answer',
            md: 'The clean-up function is the cure. Each run of the effect has its own `ignore` variable. When `id` changes, React first calls the clean-up from the previous run, which sets that run’s `ignore` to true. Its answer still arrives, sees the flag, and does nothing.\n\nTry Green then Mint again. This time the screen stays on Mint.',
            net: { 'https://api.loop.dev/teas/1': { $: 200, wait: 1500, body: R3_TEA1 }, 'https://api.loop.dev/teas/2': R3_TEA2 },
            code: R3_TEA('2', `  useEffect(() => {
    let ignore = false;
    setTea(null);
    fetch(API + id)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) setTea(data);
      });
    return () => {
      ignore = true;
    };
  }, [id]);
`, `      <p>Chosen: {id === 1 ? "Green" : "Mint"}</p>
`) },
          { t: 'blank', q: 'Mark this run of the effect as out of date', code: `useEffect(() => {\n  let ignore = false;\n  load(id, ignore);\n  return () => {\n    ignore = ___;\n  };\n}, [id]);`, gaps: ['true'],
            opts: ['true', 'false', 'null', 'id'],
            why: 'The clean-up belongs to one run of the effect. Setting its flag to true tells that run’s late answer to stay away.' },
          { t: 'choice', q: 'When does React call an effect’s clean-up function?',
            opts: ['Before the effect runs again, and when the component goes', 'Straight after the effect, every time', 'Only when the page is closed', 'Each time state is set anywhere'], a: 0,
            why: 'That timing is what makes the flag work: by the time the new request goes out, the old one has already been told it’s stale.' },
          { t: 'fix', q: 'This viewer shows the wrong person when you switch quickly, because Ada’s answer is slow. Press Ada and then Cy, and Ada ends up showing. Make the effect ignore an answer that’s out of date.',
            net: { 'https://api.loop.dev/users/1': { $: 200, wait: 350, body: { id: 1, name: 'Ada', job: 'baker' } }, 'https://api.loop.dev/users/2': { id: 2, name: 'Bo', job: 'gardener' }, 'https://api.loop.dev/users/3': { id: 3, name: 'Cy', job: 'pilot' } },
            starter: R3_WHO(`  useEffect(() => {
    setUser(null);
    fetch(API + id)
      .then((res) => res.json())
      .then((data) => setUser(data));
  }, [id]);
`),
            flow: [{ wait: 130 }, { dom: [{ sel: '.who', text: 'Bo, gardener', msg: 'The viewer should start by loading Bo.' }] },
              { click: 'button' }, { click: 'button', nth: 2 }, { wait: 160 },
              { dom: [{ sel: '.who', text: 'Cy, pilot', msg: 'After pressing Ada and then Cy, Cy’s details should show once they arrive.' }] }, { wait: 420 },
              { dom: [{ sel: '.who', text: 'Cy, pilot', msg: 'Ada’s slow answer arrived after Cy’s and replaced it. In the effect, declare `let ignore = false;`, only call `setUser` when it’s still false, and return a clean-up that sets it to true.' }] },
              { click: 'button' }, { wait: 480 },
              { dom: [{ sel: '.who', text: 'Ada, baker', msg: 'When Ada is the one chosen, her answer should still be shown once it arrives.' }] }],
            nudge: 'The effect needs a way to know that it’s been replaced. Its clean-up runs at exactly that moment.',
            hint: 'Inside the effect: `let ignore = false;` at the top, `.then((data) => { if (!ignore) setUser(data); })`, and at the end `return () => { ignore = true; };`.',
            sol: R3_WHO(`  useEffect(() => {
    let ignore = false;
    setUser(null);
    fetch(API + id)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) setUser(data);
      });
    return () => {
      ignore = true;
    };
  }, [id]);
`) }
        ]
      },
      {
        id: 'r10l2', title: 'Waiting for the typing to stop', blurb: 'One request per pause, not one per key',
        steps: [
          { t: 'learn', h: 'A request for every letter',
            md: 'A search box that fetches as you type sends a request for every key. Typing mint asks the server four times, and three of the answers are thrown away at once.\n\nType a word and count the lines in the log.',
            net: R3_TEA_FIND,
            code: R3_SEARCH(`  useEffect(() => {
    if (query === "") return;
    let ignore = false;
    console.log("Asking for " + query);
    fetch(API + query)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) setTeas(data);
      });
    return () => {
      ignore = true;
    };
  }, [query]);
`) },
          { t: 'learn', h: 'Wait for a pause',
            md: 'The cure is called debouncing, and it’s the timer and clean-up from Level 2 doing a new job. Each key starts a timer. The next key’s effect begins by cleaning up the last one, which cancels its timer. Only when the typing pauses does a timer live long enough to fire.\n\nType the same word again: one line in the log.',
            net: R3_TEA_FIND,
            code: R3_SEARCH(`  useEffect(() => {
    if (query === "") return;
    let ignore = false;
    const id = setTimeout(() => {
      console.log("Asking for " + query);
      fetch(API + query)
        .then((res) => res.json())
        .then((data) => {
          if (!ignore) setTeas(data);
        });
    }, 400);
    return () => {
      ignore = true;
      clearTimeout(id);
    };
  }, [query]);
`) },
          { t: 'choice', q: 'Someone types four letters quickly and then stops. How many requests does the debounced effect send?',
            opts: ['One, after the pause', 'Four, one for each letter', 'Two: the first letter and the last', 'None, until Enter is pressed'], a: 0,
            why: 'The first three timers are cancelled before they fire. Only the last one survives the wait.' },
          { t: 'choice', q: 'What cancels the timer that the previous key started?',
            opts: ['The clean-up of the previous effect', 'The browser, when the box changes', 'The next call to setTimeout', 'Nothing: it fires, and its answer is dropped'], a: 0,
            why: 'React runs the old effect’s clean-up before the new effect. `clearTimeout(id)` in there stops the request ever being made.' },
          { t: 'learn', h: 'A hook for it',
            md: 'Waiting for a value to settle is useful in many places, so it makes a good custom hook. `useDebounced` returns a copy of a value that lags behind, and only catches up when the value has stopped changing.\n\nAny effect can then depend on the settled copy, and never mention a timer.',
            code: R3_IMPE + R3_SLOWHOOK + `
export default function App() {
  const [text, setText] = useState("");
  const settled = useDebounced(text, 600);
  return (
    <div>
      <input value={text} placeholder="Type quickly"
        onChange={(e) => setText(e.target.value)} />
      <p>Typed: {text}</p>
      <p>Settled: {settled}</p>
    </div>
  );
}` },
          { t: 'blank', q: 'Cancel the timer when the value changes again', code: `useEffect(() => {\n  const id = setTimeout(() => setSlow(value), ms);\n  return () => ___(id);\n}, [value, ms]);`, gaps: ['clearTimeout'],
            opts: ['clearTimeout', 'stopTimeout', 'setTimeout', 'cancel'],
            why: '`setTimeout` hands back an id, and `clearTimeout` uses it to call the timer off before it fires.' },
          { t: 'order', norun: true, q: 'Put the lines of a debounced effect in order.',
            lines: ['useEffect(() => {', '  const id = setTimeout(search, 300);', '  return () => clearTimeout(id);', '}, [query]);'],
            why: 'Start a timer, hand back the function that cancels it, and list the value that restarts the wait.' },
          { t: 'code', q: 'This note saves itself once the typing stops, but `useDebounced` hasn’t been written. Write it. It takes a value and a number of milliseconds, and returns a copy of the value that only catches up when the value has stopped changing for that long.',
            net: { 'POST https://api.loop.dev/notes': { $: 201, body: { ok: true } } },
            starter: R3_NOTE(`// write useDebounced here
`),
            flow: [{ type: ['textarea', 'B'] }, { type: ['textarea', 'Bu'] }, { type: ['textarea', 'Buy'] },
              { dom: [{ sel: '.state', text: /^Typing/, msg: 'Straight after typing, the settled copy should still be behind, so the line should say Typing…. Keep the copy in state of its own, and only update it from a timer.' }] },
              { sent: 'POST https://api.loop.dev/notes', count: 0, msg: 'Nothing should be sent while the typing is still going. The hook should hold the old value until the timer fires.' },
              { wait: 440 },
              { dom: [{ sel: '.state', text: 'Saved', msg: 'Once the typing has stopped for 300 milliseconds the copy should catch up, and the line should say Saved. In the hook’s effect: `setTimeout(() => setSlow(value), ms)`.' }] },
              { sent: 'POST https://api.loop.dev/notes', count: 1, body: /"text"\s*:\s*"Buy"/, msg: 'Three quick keys should lead to one save, of the finished text. More than one means the earlier timers weren’t cancelled: return `() => clearTimeout(id)` from the effect.' }],
            nudge: 'The hook keeps a second copy of the value in state, and a timer is the only thing allowed to update it.',
            hint: '`function useDebounced(value, ms) { const [slow, setSlow] = useState(value); useEffect(() => { const id = setTimeout(() => setSlow(value), ms); return () => clearTimeout(id); }, [value, ms]); return slow; }`.',
            sol: R3_NOTE(R3_SLOWHOOK) }
        ]
      },
      {
        id: 'r10l3', title: 'Build: a search that behaves', blurb: 'Three stages: ask, wait for a pause, and cope with trouble', build: true,
        steps: [
          { t: 'learn', h: 'The search box, done properly',
            md: 'Nearly every app has a box that searches as you type. A rough one hammers the server and shows answers in the wrong order. This build makes a good one, using everything from this unit: an effect that follows the query, a pause before asking, and care over late answers and failures.\n\nIt’s built in three stages, and your code carries over from each stage to the next. The pretend server has six books.' },
          { t: 'code', q: 'Stage 1. When the query changes, fetch `API + query` and put the answer in `books`. Show each book’s title in a list item. If the answer is an empty list, show `<p className="empty">No matches</p>`. With an empty box, set `books` back to `null` and don’t ask the server for anything.',
            net: R3_BOOK_FIND,
            starter: R3_F0,
            flow: [{ wait: 110 }, { sent: /books/, count: 0, msg: 'With an empty box, nothing should be asked for. Start the effect with `if (query === "") { setBooks(null); return; }`.' },
              { type: ['input', 'moon'] }, { wait: 130 },
              { dom: [{ sel: 'li', count: 2, msg: 'Searching for moon should list two books. In an effect with `[query]` as its list: `fetch(API + query)`, then `res.json()`, then `setBooks(data)`. Draw them with `books.map`.' }, { sel: 'li', text: 'Moon Harbour', msg: 'Each list item should show a book’s `title`.' }] },
              { type: ['input', 'zzz'] }, { wait: 130 },
              { dom: [{ sel: 'li', count: 0, msg: 'Nothing matches zzz, so the list should be empty.' }, { sel: '.empty', text: 'No matches', msg: 'When the answer is an empty list, show `<p className="empty">No matches</p>`. Test `books && books.length === 0`.' }] },
              { type: ['input', ''] }, { wait: 60 },
              { dom: [{ sel: '.empty', count: 0, msg: 'With the box emptied there’s been no search, so No matches shouldn’t show. Set `books` back to `null` when the query is empty.' }, { sel: 'li', count: 0, msg: 'With the box emptied, the list should be empty too.' }] }],
            nudge: 'There are three things `books` can be: `null` before any search, an empty list, or a list with books in it. Each one draws differently.',
            hint: 'Above the `return`: `useEffect(() => { if (query === "") { setBooks(null); return; } fetch(API + query).then((res) => res.json()).then((data) => setBooks(data)); }, [query]);`. In the JSX: `{books && books.length === 0 && <p className="empty">No matches</p>}`, and in the list `{books && books.map((b) => <li key={b.id}>{b.title}</li>)}`.',
            sol: R3_F1 },
          { t: 'code', carry: true, q: 'Stage 2. Typing moon asks the server four times. Wait until the typing has paused for 300 milliseconds before asking, so that a burst of keys sends one request.',
            net: R3_BOOK_FIND,
            starter: R3_F1 + `\n`,
            flow: [{ type: ['input', 'm'] }, { type: ['input', 'mo'] }, { type: ['input', 'moo'] }, { type: ['input', 'moon'] }, { wait: 150 },
              { sent: /books/, count: 0, msg: 'Nothing should be asked for while the typing is still going. Put the `fetch` inside `setTimeout(() => { … }, 300)`.' },
              { wait: 360 },
              { sent: /books/, msg: 'Once the typing has paused for 300 milliseconds, the request should go. Check the number given to `setTimeout`.' },
              { sent: /books/, count: 1, msg: 'Four quick keys should lead to one request. More than one means the earlier timers weren’t cancelled: keep the timer’s id, and return `() => clearTimeout(id)` from the effect.' },
              { sent: /books\?q=moon$/, msg: 'The one request should be for the finished word, moon.' },
              { dom: [{ sel: 'li', count: 2, msg: 'Once the answer arrives, the two moon books should be listed as before.' }] },
              { type: ['input', ''] }, { wait: 60 }, { dom: [{ sel: 'li', count: 0, msg: 'Emptying the box should still clear the list straight away.' }] }],
            nudge: 'It’s a timer started in the effect, and cancelled by the effect’s clean-up.',
            hint: 'In the effect, after the empty check: `const id = setTimeout(() => { fetch(API + query).then((res) => res.json()).then((data) => setBooks(data)); }, 300);` and then `return () => clearTimeout(id);`.',
            sol: R3_F2 },
          { t: 'code', carry: true, q: 'Stage 3. Three finishing touches. Show `<p className="status">Searching…</p>` from the moment the query changes until its answer arrives. Ignore any answer that’s out of date. And if the server fails, show `<p className="error">Search is unavailable</p>` with no list. The practice server is slow when asked for `the`, and fails when asked for `crash`.',
            css: R3_ERR, net: R3_BOOK_FIND,
            starter: R3_F2 + `\n`,
            flow: [{ type: ['input', 'moon'] },
              { dom: [{ sel: '.status', text: /^Searching/, msg: 'As soon as the query changes, `<p className="status">Searching…</p>` should show. Keep a `status` in state, and set it to `"searching"` at the top of the effect.' }] },
              { wait: 440 },
              { dom: [{ sel: 'li', count: 2, msg: 'The moon books should be listed once the answer arrives.' }, { sel: '.status', count: 0, msg: 'Once the answer has arrived, Searching… should go. Set the status back to `"idle"` beside `setBooks(data)`.' }] },
              { type: ['input', 'the'] }, { wait: 340 }, { type: ['input', 'paper'] }, { wait: 460 },
              { dom: [{ sel: 'li', text: 'Paper Lanterns', count: 1, msg: 'After typing the and then paper, the list should show Paper Lanterns.' }] }, { wait: 360 },
              { dom: [{ sel: 'li', text: 'Paper Lanterns', count: 1, msg: 'The slow answer for the arrived after the answer for paper, and replaced it. Declare `let ignore = false;` in the effect, set it to true in the clean-up, and skip `setBooks` when it’s true.' }, { sel: 'li', count: 1, msg: 'Only the paper results should be showing.' }] },
              { type: ['input', 'crash'] }, { wait: 440 },
              { dom: [{ sel: '.error', text: 'Search is unavailable', msg: 'When the server fails, show `<p className="error">Search is unavailable</p>`. Check `res.ok` and throw when it’s false, then set the status to `"failed"` in a `catch`.' }, { sel: 'li', count: 0, msg: 'While the error shows there should be no list items.' }, { sel: '.status', count: 0, msg: 'Searching… should go when a search fails, too.' }] },
              { type: ['input', 'moon'] }, { wait: 440 },
              { dom: [{ sel: '.error', count: 0, msg: 'A new search that works should clear the error.' }, { sel: 'li', count: 2, msg: 'After the failure, searching for moon should list its two books again.' }] }],
            nudge: 'One more piece of state, a `status`, can say which of three things is going on: idle, searching or failed.',
            hint: 'Add `const [status, setStatus] = useState("idle");`. In the effect: `let ignore = false; setStatus("searching");`, and in the timer `fetch(API + query).then((res) => { if (!res.ok) throw new Error("failed"); return res.json(); }).then((data) => { if (ignore) return; setBooks(data); setStatus("idle"); }).catch(() => { if (!ignore) setStatus("failed"); });`. The clean-up sets `ignore = true` and clears the timer. Draw the status and error paragraphs from `status`, and leave the list out when it’s `"failed"`.',
            sol: R3_F3,
            why: 'That’s a search box that could go into a real product. It asks once per pause, never shows an answer to an old question, and says so when the server lets it down.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 11 ───────────────────────── */
  {
    id: 'r11', title: 'Components that fit together',
    lessons: [
      {
        id: 'r11l1', title: 'Wrappers and slots', blurb: 'Components that take other components inside them',
        steps: [
          { t: 'learn', h: 'What goes between the tags',
            md: 'So far every component has been written as a single tag, such as `<Greeting />`. A component can also have an opening and a closing tag, with JSX in between. Whatever is in between arrives as a prop called `children`, and the component decides where to put it.\n\nThat makes a wrapper. `Card` knows about the border, and nothing about what’s inside it.', css: R3_CARD,
            code: `function Card({ children }) {
  return (
    <section className="card">{children}</section>
  );
}

export default function App() {
  return (
    <div>
      <Card>
        <h2>Green tea</h2>
        <p>Fresh and grassy.</p>
      </Card>
      <Card>
        <button>Add to basket</button>
      </Card>
    </div>
  );
}` },
          { t: 'choice', q: 'Where does the JSX between `<Card>` and `</Card>` arrive?',
            opts: ['In a prop called `children`', 'In a prop called `content`', 'In the component’s state', 'Nowhere: it’s drawn after the card'], a: 0,
            why: 'React collects whatever sits between the tags and passes it as `children`. If the component doesn’t draw `{children}`, it never appears.' },
          { t: 'learn', h: 'More than one slot',
            md: '`children` is one hole to fill. When a component has several, pass JSX as ordinary props. JSX is a value like any other, so it can go anywhere a number or a string could.\n\nThis `Panel` has three slots: a title, some actions for its top corner, and its children.', css: R3_CARD + '.card header{display:flex;justify-content:space-between;align-items:center}',
            code: `function Panel({ title, actions, children }) {
  return (
    <section className="card">
      <header>
        <h2>{title}</h2>
        {actions}
      </header>
      {children}
    </section>
  );
}

export default function App() {
  return (
    <Panel title="Basket"
      actions={<button>Empty</button>}>
      <p>2 items</p>
    </Panel>
  );
}` },
          { t: 'choice', q: 'Is `actions={<button>Empty</button>}` allowed?',
            opts: ['Yes: JSX is a value, and can be passed as any prop', 'No: JSX can only be passed as children', 'Only if the prop is called `children`', 'Only inside a list'], a: 0,
            why: 'A piece of JSX is an ordinary JavaScript value. It can be put in a variable, returned from a function, or handed over as a prop.' },
          { t: 'learn', h: 'Skipping the middle, without context',
            md: 'In Level 2, a name was threaded through components that never used it, and context was the cure. Children are often a simpler one.\n\nHere `App` builds the `<Badge>` itself, with the name already in it, and hands the finished element down. `Layout` and `Sidebar` pass along a box they never open.', css: R3_CARD,
            code: `function Badge({ name }) {
  return <p>Signed in as {name}</p>;
}

function Sidebar({ children }) {
  return <aside className="card">{children}</aside>;
}

function Layout({ children }) {
  return (
    <main>
      <Sidebar>{children}</Sidebar>
    </main>
  );
}

export default function App() {
  const name = "Sam";
  return (
    <Layout>
      <Badge name={name} />
    </Layout>
  );
}` },
          { t: 'choice', q: 'A prop is being handed down through two components that don’t use it. What’s worth trying first?',
            opts: ['Build the element higher up, and pass it down as children', 'Put the value in localStorage', 'Copy the value into state in each component', 'Give every component a context of its own'], a: 0,
            why: 'If the components in the middle only place what they’re given, they don’t need to know what’s inside. Context is for data that many scattered components read.' },
          { t: 'blank', q: 'Take whatever is put between the tags', code: `function Card({ ___ }) {\n  return <section>{children}</section>;\n}`, gaps: ['children'],
            opts: ['children', 'content', 'inside', 'slot'],
            why: 'The name is fixed. React always passes the JSX between a component’s tags as `children`.' },
          { t: 'code', q: 'The same card markup is written out three times. Write a `Card` component that takes a `title`, a `footer` and `children`, and use it for all three. The page should come out the same as before, and the third card should still have no `<footer>` at all.',
            css: R3_CARD,
            starter: R3_CARDS0,
            must: [[/function\s+Card\b|(const|let|var)\s+Card\s*=/, 'Write a component called `Card`, above `App`: `function Card({ title, footer, children }) { … }`.'], [/<Card[\s>]/, 'Use `<Card>` in `App` in place of each `<section>`.']],
            mustNot: [[/<section[\s\S]*<section/, 'Only `Card` should contain a `<section>` now. Replace all three in `App` with `<Card title="…">`.']],
            dom: [{ sel: 'section.card', count: 3, msg: 'There should still be three cards, each a `<section className="card">` drawn by `Card`.' },
              { sel: 'section.card > h2', text: 'Mint tea', msg: 'Each card’s `title` should be drawn in its `<h2>`.' }, { sel: 'section.card > h2', count: 3, msg: 'Every card should have its title in an `<h2>`.' },
              { sel: 'section.card > .body p', count: 4, msg: 'The paragraphs between the tags should be drawn inside `<div className="body">`, with `{children}`.' },
              { sel: 'section.card > footer button', count: 2, msg: 'The first two cards should each have their Add button in a `<footer>`. Pass it as `footer={<button>Add</button>}`.' },
              { sel: 'section.card > footer', count: 2, msg: 'The third card has no footer, so it shouldn’t have a `<footer>` tag. Draw it only when one is passed: `{footer && <footer>{footer}</footer>}`.' }],
            nudge: 'What changes from card to card? Those are the props. Everything else belongs inside `Card`.',
            hint: '`function Card({ title, footer, children }) { return (<section className="card"><h2>{title}</h2><div className="body">{children}</div>{footer && <footer>{footer}</footer>}</section>); }`. Then `<Card title="Green tea" footer={<button>Add</button>}><p>Fresh and grassy.</p></Card>`, and so on.',
            sol: R3_CARDS1 }
        ]
      },
      {
        id: 'r11l2', title: 'A store for the whole app', blurb: 'A reducer and context, working as a pair',
        steps: [
          { t: 'learn', h: 'Two tools, one job',
            md: 'Level 2 covered `useReducer`, which gathers every way that state can change into one function, and context, which makes data available to a whole tree. Put together they make a small store.\n\nThe state goes on one context and `dispatch` on another. Any component can then read the basket, or send an action, with no props in between.',
            code: `import {
  createContext, useContext, useReducer,
} from 'react';

` + R3_CART_TOP + `
function AddButton({ item }) {
  const dispatch = useContext(DispatchContext);
  return (
    <button onClick={() =>
      dispatch({ type: "add", item: item })}>
      Add {item}
    </button>
  );
}

function Count() {
  const basket = useContext(BasketContext);
  return <p>In the basket: {basket.join(", ")}</p>;
}

export default function App() {
  const [basket, dispatch] = useReducer(reducer, []);
  return (
    <BasketContext.Provider value={basket}>
      <DispatchContext.Provider value={dispatch}>
        <AddButton item="Tea" />
        <AddButton item="Jam" />
        <Count />
      </DispatchContext.Provider>
    </BasketContext.Provider>
  );
}` },
          { t: 'choice', q: 'Why put the state and `dispatch` on two separate contexts?',
            opts: ['A component that only sends actions isn’t redrawn when the state changes', 'A context can only hold one kind of value', 'Reducers don’t work with a single context', 'It stops the state from being changed by mistake'], a: 0,
            why: '`dispatch` is the same function for the life of the app. A button that reads only that context has no reason to draw again when the basket grows.' },
          { t: 'learn', h: 'Hide the wiring',
            md: 'Two providers and two contexts are a lot to repeat. Tuck them away: a `BasketProvider` component holds the reducer and wraps its `children`, and two tiny hooks read the contexts.\n\nThe rest of the app then says `useBasket()` and `useBasketDispatch()`, and never mentions context at all.',
            code: `import {
  createContext, useContext, useReducer,
} from 'react';

` + R3_CART_TOP + `
function BasketProvider({ children }) {
  const [basket, dispatch] = useReducer(reducer, []);
  return (
    <BasketContext.Provider value={basket}>
      <DispatchContext.Provider value={dispatch}>
        {children}
      </DispatchContext.Provider>
    </BasketContext.Provider>
  );
}

function useBasket() {
  return useContext(BasketContext);
}

function useBasketDispatch() {
  return useContext(DispatchContext);
}

function Shelf() {
  const dispatch = useBasketDispatch();
  return (
    <div>
      <button onClick={() =>
        dispatch({ type: "add", item: "Tea" })}>
        Add tea
      </button>
      <button onClick={() =>
        dispatch({ type: "clear" })}>
        Empty
      </button>
    </div>
  );
}

function Count() {
  return <p>{useBasket().length} in the basket</p>;
}

export default function App() {
  return (
    <BasketProvider>
      <Shelf />
      <Count />
    </BasketProvider>
  );
}` },
          { t: 'choice', q: 'What does `BasketProvider` draw?',
            opts: ['Its `children`, wrapped in both providers', 'The basket, as a list', 'Nothing: it only holds state', 'A copy of every component in the app'], a: 0,
            why: 'It’s a wrapper, like `Card` in the last lesson. It adds the two providers round whatever it’s given, and draws nothing of its own.' },
          { t: 'learn', h: 'Not everything belongs in the store',
            md: 'A store is for state that distant parts of the app share: the basket, the signed-in user, the list being edited. Putting everything in it makes every small change a public event.\n\nThe text in a box, whether one menu is open, which tab is showing: these belong to one component, so keep them there with `useState`. Start local, and move state up only when a second component needs it.' },
          { t: 'choice', q: 'Which of these belongs in a component’s own state, not in an app-wide store?',
            opts: ['Whether one dropdown menu is open', 'The items in the shopping basket', 'The signed-in user’s name', 'The list of to-dos, shown on three screens'], a: 0,
            why: 'Nothing else in the app cares whether that menu is open. The other three are read in several places, which is what a store is for.' },
          { t: 'blank', q: 'Give the reducer its starting state, an empty list', code: `function BasketProvider({ children }) {\n  const [basket, dispatch] = ___(reducer, []);\n  …\n}`, gaps: ['useReducer'],
            opts: ['useReducer', 'useContext', 'useState', 'createContext'],
            why: '`useReducer` takes the reducer function and the first state, and hands back the current state with `dispatch`.' },
          { t: 'code', q: 'Every component here is handed `todos` or `dispatch` as a prop, and `Page` only passes them on. Make two contexts, and a `TodoProvider` that holds the reducer and provides both. Then have AddForm, List and Summary take what they need with `useContext`, so that nothing is given `todos` or `dispatch` as a prop.',
            starter: R3_TODO0,
            must: [[/createContext\s*\([^)]*\)[\s\S]*createContext\s*\(/, 'Make two contexts above the components: one for the to-dos, and one for `dispatch`.'], [/function\s+TodoProvider\b|(const|let|var)\s+TodoProvider\s*=/, 'Write `function TodoProvider({ children })`. It calls `useReducer`, and wraps `{children}` in both providers.'], [/useContext\s*\(/, 'Read the contexts with `useContext` inside AddForm, List and Summary.'], [/<TodoProvider\s*>/, 'In `App`, wrap the page in `<TodoProvider>`.']],
            mustNot: [[/\b(todos|dispatch)\s*=\s*\{/, 'No component should be handed `todos` or `dispatch` as a prop now. Take the props off, and read each one from its context.'], [/function\s+(Page|AddForm|List|Summary)\s*\(\s*\{/, 'Page, AddForm, List and Summary shouldn’t take any props now. Write `function Page()`, and so on.']],
            flow: [{ type: ['input', 'Tea'] }, { click: '#add' }, { type: ['input', 'Jam'] }, { click: '#add' },
              { dom: [{ sel: 'li', count: 2, msg: 'Adding two to-dos should still list two. `AddForm` needs `dispatch` from its context, and `List` needs the to-dos from theirs.' }, { sel: '.sum', text: '0 of 2 done', msg: 'The summary should say 0 of 2 done. `Summary` reads the to-dos with `useContext`.' }] },
              { click: 'li button' },
              { dom: [{ sel: '.sum', text: '1 of 2 done', msg: 'Pressing a to-do should mark it done, and the summary should follow. `List` needs both the to-dos and `dispatch`.' }, { sel: 'li button', text: /^Done: Tea/, msg: 'The pressed to-do should now read Done: Tea.' }] }],
            nudge: 'The reducer moves out of `App` and into a provider component. After that, each component asks the context for what it used to be handed.',
            hint: '`const TodosContext = createContext(null);` and `const DispatchContext = createContext(null);`. `function TodoProvider({ children }) { const [todos, dispatch] = useReducer(reducer, []); return (<TodosContext.Provider value={todos}><DispatchContext.Provider value={dispatch}>{children}</DispatchContext.Provider></TodosContext.Provider>); }`. In each component: `const todos = useContext(TodosContext);` or `const dispatch = useContext(DispatchContext);`. `App` returns `<TodoProvider><Page /></TodoProvider>`.',
            sol: R3_TODO1 }
        ]
      },
      {
        id: 'r11l3', title: 'State you don’t need', blurb: 'Fewer pieces of state, fewer ways to go wrong',
        steps: [
          { t: 'learn', h: 'Two copies can disagree',
            md: 'Here the list is in state, and so is its length. `add` updates both. `removeLast` forgets one. Press Remove and read the line.\n\nThe cure isn’t to remember harder. It’s to delete the second piece of state. `items.length` is always right, because it’s worked out from the list on every draw.',
            code: R3_IMP + `export default function App() {
  const [items, setItems] = useState(["Tea", "Jam"]);
  const [count, setCount] = useState(2);

  function add() {
    setItems([...items, "Milk"]);
    setCount(count + 1);
  }

  function removeLast() {
    setItems(items.slice(0, -1));
  }

  return (
    <div>
      <p>{count} items: {items.join(", ")}</p>
      <button onClick={add}>Add</button>
      <button onClick={removeLast}>Remove</button>
    </div>
  );
}` },
          { t: 'choice', q: 'A list of prices is in state. Which of these should be state as well?',
            opts: ['The text typed in a search box', 'The total of the prices', 'How many prices there are', 'Whether the list is empty'], a: 0,
            why: 'The other three can be worked out from the list whenever they’re needed. What the visitor has typed can’t be worked out from anything.' },
          { t: 'learn', h: 'Keep the id, not the item',
            md: 'A subtler copy: the picked tea is stored as a whole object. It’s a snapshot from the moment of the press. Pick Mint, then raise the prices. The button shows the new price, and the Picked line still shows the old one.\n\nStore the id instead, and look the tea up on each draw with `teas.find`. Then there’s one copy of every tea, and nothing to disagree with.',
            code: R3_PICK0 },
          { t: 'choice', q: 'A list is in state, and one of its items can be selected. What’s best to keep in state for the selection?',
            opts: ['The id of the selected item', 'A copy of the selected item', 'The item’s position on the screen', 'A second list with one item in it'], a: 0,
            why: 'An id stays true while the item changes. The item itself is then found in the list, where its latest version lives.' },
          { t: 'learn', h: 'Start again with a key',
            md: 'React keeps a component’s state for as long as it stays in the same place on the page. Type a message to Ada, then press Bo. The words are still there, because to React it’s the same `Draft` with a different prop. Sending Ada’s message to Bo is a real bug.\n\nA `key` isn’t only for lists. Give the component `key={to}`, and a new name makes it a new component, with fresh state. Add it to `<Draft>` and run this again.',
            code: R3_DRAFT('') },
          { t: 'choice', q: 'What does React do when a component’s `key` changes?',
            opts: ['Throws the old one away and makes a new one, with fresh state', 'Draws it again, and keeps its state', 'Moves it to the top of the page', 'Ignores the change until the page reloads'], a: 0,
            why: 'A key is the component’s identity. A different key means a different component, so nothing is carried over.' },
          { t: 'spot', q: 'Which line holds state that isn’t needed?',
            code: `export default function App() {\n  const [first, setFirst] = useState("");\n  const [last, setLast] = useState("");\n  const [full, setFull] = useState("");\n  return <p>{first} {last}</p>;\n}`, a: 4,
            why: 'The full name is the first and last names joined together. Work it out on each draw: `const full = first + " " + last;`.' },
          { t: 'fix', q: 'Pick Mint, then raise the prices: the Picked line shows the old price, because `picked` holds a copy of the tea. Keep the picked tea’s id in state instead, and look the tea up in `teas` on each draw.',
            starter: R3_PICK0,
            must: [[/\.(find|filter)\s*\(/, 'Look the picked tea up in the list on each draw, with `teas.find((t) => t.id === pickedId)`.']],
            flow: [{ dom: [{ sel: '.detail', count: 0, msg: 'Before anything is picked, there should be no Picked line.' }] },
              { click: '.tea', nth: 1 }, { dom: [{ sel: '.detail', text: 'Picked: Mint, £4', msg: 'Pressing Mint should show Picked: Mint, £4.' }] },
              { click: '#raise' }, { dom: [{ sel: '.detail', text: 'Picked: Mint, £5', msg: 'After the prices go up, the Picked line should say £5. Store `t.id` when a tea is pressed, and find the tea in `teas` on each draw.' }] },
              { click: '.tea' }, { dom: [{ sel: '.detail', text: 'Picked: Green, £4', msg: 'Pressing Green should then show Picked: Green, £4.' }] }],
            nudge: 'The list already holds the up-to-date tea. The state only needs to say which one.',
            hint: 'Change the state to `const [pickedId, setPickedId] = useState(null);`, press with `setPickedId(t.id)`, and add `const picked = teas.find((t) => t.id === pickedId);` under it.',
            sol: R3_PICK1 },
          { t: 'fix', q: 'A message that’s half written for Ada is still in the box after switching to Bo. Make each person start with an empty box.',
            starter: R3_DRAFT(''),
            flow: [{ type: ['textarea', 'Lunch on Friday?'] }, { click: '#bo' },
              { dom: [{ sel: 'p', text: 'Message to Bo', msg: 'Pressing Bo should still switch the heading to Message to Bo.' }, { sel: 'textarea', attr: { value: /^$/ }, msg: 'After switching to Bo, the box should be empty. Give `<Draft>` a `key` that changes with the person: `key={to}`.' }] },
              { type: ['textarea', 'Hello Bo'] }, { click: '#ada' },
              { dom: [{ sel: 'textarea', attr: { value: /^$/ }, msg: 'Switching back to Ada should start with an empty box as well.' }] }],
            nudge: 'React thinks it’s the same component with a new prop. What tells React that a component is a different one?',
            hint: 'Write `<Draft key={to} to={to} />`.',
            sol: R3_DRAFT('key={to} ') }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 12 ───────────────────────── */
  {
    id: 'r12', title: 'Finished apps',
    lessons: [
      {
        id: 'r12l1', title: 'Keyboards and screen readers', blurb: 'Interfaces that everyone can use',
        steps: [
          { t: 'learn', h: 'Start with the right element',
            md: 'Both of these respond to a tap. Only one of them is a button. A `<div>` with `onClick` can’t be reached with the Tab key, ignores Enter and Space, and a screen reader reads its text without ever saying it can be pressed.\n\nA real `<button>` gets all of that from the browser for nothing. The first rule of building for everyone is to use the element that already does the job.', css: '.fake{display:inline-block;border:1px solid #888;border-radius:6px;padding:4px 10px;margin:0 0 8px;cursor:pointer}',
            code: R3_IMP + `export default function App() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <div className="fake"
        onClick={() => setCount(count + 1)}>
        A div dressed as a button
      </div>
      <button onClick={() => setCount(count + 1)}>
        A real button
      </button>
      <p>Pressed {count} times</p>
    </div>
  );
}` },
          { t: 'choice', q: 'What does a `<button>` give you that a `<div>` with `onClick` doesn’t?',
            opts: ['Keyboard focus, Enter and Space, and being announced as a button', 'A faster response to taps and clicks on phones', 'The ability to hold state, like a component', 'Nothing: they behave exactly the same way'], a: 0,
            why: 'People who use a keyboard, a switch or a screen reader can only press things that the browser knows are pressable.' },
          { t: 'learn', h: 'Labels that belong to their boxes',
            md: 'A box needs a name that software can read. A placeholder is a poor one: it vanishes as soon as you type. A `<label>` is, once it’s tied to its box with `htmlFor` on the label and a matching `id` on the input. Tap the word Email, and the cursor lands in its box.\n\n`useId` makes an id that’s unique on the page, so the component can be used twice without two boxes sharing one.',
            code: `import { useId } from 'react';

function Field({ label, type }) {
  const id = useId();
  return (
    <p>
      <label htmlFor={id}>{label}</label>{" "}
      <input id={id} type={type} />
    </p>
  );
}

export default function App() {
  return (
    <form>
      <Field label="Email" type="email" />
      <Field label="Password" type="password" />
    </form>
  );
}` },
          { t: 'choice', q: 'Why use `useId()` in a reusable component, and not write `id="email"`?',
            opts: ['Used twice, the component would put the same id on the page twice', 'Ids written by hand make the page slower', 'An id can’t contain letters, only numbers', 'Labels only work with ids that React generates'], a: 0,
            why: 'An id has to be unique on the page. With two matching ids, a label would point at the wrong box, or at neither.' },
          { t: 'learn', h: 'Say what just happened',
            md: 'Someone looking at the screen can see that a panel opened, or that the word Saved appeared. Someone listening can’t, unless the page says so.\n\n`aria-expanded` on a button tells a screen reader whether the thing it controls is open, and it’s read out with the button. `role="status"` marks a region whose text is announced whenever it changes, wherever the listener happens to be.',
            code: R3_IMP + `export default function App() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <div>
      <button aria-expanded={open}
        onClick={() => setOpen(!open)}>
        Delivery details
      </button>
      {open && <p>Monday to Friday, 9 to 5.</p>}
      <button onClick={() => setSaved(true)}>
        Save
      </button>
      <p role="status">{saved ? "Saved" : ""}</p>
    </div>
  );
}` },
          { t: 'choice', q: 'What is `role="status"` for?',
            opts: ['A screen reader announces its text when the text changes', 'It makes the text bold', 'It stops the text from being changed', 'It hides the text from everyone'], a: 0,
            why: 'A message such as Saved, or 3 results, appears without the listener moving to it. The role asks the screen reader to read it out anyway.' },
          { t: 'learn', h: 'Escape closes it',
            md: 'Anything that opens should also close from the keyboard, and the key people reach for is Escape. `onKeyDown` reports each key pressed inside an element, and `e.key` names it.\n\nPut the handler on the element that wraps the button and the panel, and it hears keys pressed in either.',
            code: R3_IMP + `export default function App() {
  const [open, setOpen] = useState(false);
  return (
    <div onKeyDown={(e) => {
      if (e.key === "Escape") setOpen(false);
    }}>
      <button aria-expanded={open}
        onClick={() => setOpen(!open)}>
        Menu
      </button>
      {open && (
        <ul>
          <li><button>Rename</button></li>
          <li><button>Delete</button></li>
        </ul>
      )}
    </div>
  );
}` },
          { t: 'blank', q: 'Tie the label to the box with the matching id', code: `<label ___={id}>Email</label>\n<input id={id} type="email" />`, gaps: ['htmlFor'],
            opts: ['htmlFor', 'for', 'name', 'labels'],
            why: 'In HTML the attribute is `for`. That’s a reserved word in JavaScript, so JSX spells it `htmlFor`, just as `class` became `className`.' },
          { t: 'fix', q: 'This question is built from a `<div>`, so it only works with a mouse or a finger. Make it work for everyone. The question must be a real `<button>`, still with the class `q`, that says whether the answer is open with `aria-expanded`. And pressing Escape must close the answer.',
            starter: R3_FAQ0,
            flow: [{ dom: [{ sel: 'button.q', msg: 'The question should be a real button: change the `<div className="q">` to a `<button className="q">`.' }, { sel: 'button.q[aria-expanded="false"]', msg: 'While the answer is closed, the button should carry `aria-expanded` set to false. Write `aria-expanded={open}`.' }] },
              { click: '.q' }, { dom: [{ sel: '.a', count: 1, msg: 'Pressing the question should still show the answer.' }, { sel: 'button.q[aria-expanded="true"]', msg: 'While the answer is open, `aria-expanded` should be true. Write `aria-expanded={open}` on the button.' }] },
              { key: ['.q', 'Escape'] }, { dom: [{ sel: '.a', count: 0, msg: 'Pressing Escape should close the answer. Add `onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}` to the outer `<div>`.' }, { sel: 'button.q[aria-expanded="false"]', msg: 'Once Escape has closed the answer, `aria-expanded` should be false again.' }] },
              { key: ['.q', 'Escape'] }, { dom: [{ sel: '.a', count: 0, msg: 'Escape should only ever close the answer. Call `setOpen(false)`, not `setOpen(!open)`.' }] },
              { key: ['.q', 'a'] }, { click: '.q' }, { dom: [{ sel: '.a', count: 1, msg: 'After Escape, pressing the question should open the answer again.' }] },
              { key: ['.q', 'a'] }, { dom: [{ sel: '.a', count: 1, msg: 'Only Escape should close the answer. Check `e.key === "Escape"` before closing.' }] }],
            nudge: 'Three changes: the element that’s pressed, an attribute that reports open or closed, and a key handler.',
            hint: 'Make the question `<button className="q" aria-expanded={open} onClick={() => setOpen(!open)}>`, and put `onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}` on the outer `<div>`.',
            sol: R3_FAQ1 }
        ]
      },
      {
        id: 'r12l2', title: 'Change first, confirm after', blurb: 'Updates that feel instant, and undo themselves if the server says no',
        steps: [
          { t: 'learn', h: 'Waiting feels broken',
            md: 'This Like button plays safe. It asks the server, waits for a yes, and only then fills the heart. The pretend server takes over a second to answer.\n\nPress it. For that second nothing happens, and it feels as if the press was missed.',
            net: { 'POST https://api.loop.dev/likes': { $: 200, wait: 1300, body: { ok: true } } },
            code: R3_LIKE('', `    const res = await fetch(API, { method: "POST" });
    if (res.ok) setLiked(!liked);
`, '') },
          { t: 'learn', h: 'Assume the answer is yes',
            md: 'An optimistic update assumes that the server will agree, because it nearly always does. Change the screen at once, then send the request. Only if it fails, put things back the way they were, and say so.\n\nThis server refuses every second request. Press the heart twice, and watch the second press undo itself.',
            net: { 'POST https://api.loop.dev/likes': function (req) { return { $: req.n % 2 ? 500 : 200, wait: 1300, body: {} }; } },
            code: R3_LIKE(`  const [problem, setProblem] = useState("");
`, `    const before = liked;
    setLiked(!before);
    setProblem("");
    try {
      const res = await fetch(API, { method: "POST" });
      if (!res.ok) throw new Error("refused");
    } catch (err) {
      setLiked(before);
      setProblem("That didn’t save");
    }
`, `      <p role="status">{problem}</p>
`) },
          { t: 'choice', q: 'In an optimistic update, what happens first?',
            opts: ['The screen changes', 'The request is sent, and the code waits', 'The old value is thrown away', 'An error message is prepared'], a: 0,
            why: 'The change shows straight away, as if it had already worked. The request follows, and usually just confirms it.' },
          { t: 'choice', q: 'The server refuses an optimistic change. What must the code do?',
            opts: ['Put the old value back, and tell the person', 'Leave the screen as it is', 'Reload the whole page', 'Send the same request for ever'], a: 0,
            why: 'Otherwise the screen is showing something that never happened. The old value has to be kept somewhere so that it can be restored.' },
          { t: 'learn', h: 'Remember what to put back',
            md: 'With a list, keep the old list in a variable before changing it, so that there’s something to restore. This server won’t let Jam go.\n\nOne caution: putting a whole old list back also undoes any other change made while the request was away. A busy app restores just the one item.', css: R3_ERR,
            net: { 'DELETE https://api.loop.dev/items/1': { $: 200, wait: 700, body: {} }, 'DELETE https://api.loop.dev/items/2': { $: 500, wait: 700, body: {} }, 'DELETE https://api.loop.dev/items/3': { $: 200, wait: 700, body: {} } },
            code: R3_IMP + `const API = "https://api.loop.dev/items/";

export default function App() {
  const [items, setItems] = useState([
    { id: 1, name: "Tea" },
    { id: 2, name: "Jam" },
    { id: 3, name: "Milk" },
  ]);
  const [problem, setProblem] = useState("");

  async function remove(item) {
    const before = items;
    setItems(items.filter((x) => x.id !== item.id));
    setProblem("");
    try {
      const res = await fetch(API + item.id, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("refused");
    } catch (err) {
      setItems(before);
      setProblem(item.name + " is still here");
    }
  }

  return (
    <div>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.name}{" "}
            <button onClick={() => remove(item)}>
              Remove
            </button>
          </li>
        ))}
      </ul>
      <p className="error" role="status">{problem}</p>
    </div>
  );
}` },
          { t: 'choice', q: 'Which of these is a poor fit for an optimistic update?',
            opts: ['Taking a payment', 'Liking a post', 'Ticking off a to-do', 'Starring an email'], a: 0,
            why: 'Showing Paid and then taking it back is alarming, and people act on it in the meantime. Where being wrong is costly, wait for the server.' },
          { t: 'order', norun: true, q: 'Put the lines of an optimistic handler in order.',
            lines: ['async function toggle() {', '  const before = liked;', '  setLiked(!before);', '  const res = await fetch(API, { method: "POST" });', '  if (!res.ok) setLiked(before);', '}'],
            why: 'Remember the old value, show the new one, ask the server, and go back only if it says no.' },
          { t: 'code', q: 'Pressing Done waits for the server before anything changes, and a refusal is quietly ignored. Make it optimistic. Mark the task done at once, then send the request. If the server refuses, mark it not done again, and set `problem` to `Not saved. Try again.` This practice server accepts the first task and refuses the second.',
            css: R3_ERR + 'li.done{text-decoration:line-through;color:#667}',
            net: { 'POST https://api.loop.dev/tasks/1/done': { $: 200, wait: 200, body: {} }, 'POST https://api.loop.dev/tasks/2/done': { $: 500, wait: 200, body: {} } },
            starter: R3_JOBS(`    const res = await fetch(API + id + "/done", {
      method: "POST",
    });
    if (res.ok) mark(id, true);
`),
            flow: [{ click: 'li button' },
              { dom: [{ sel: 'li.done', count: 1, msg: 'The first task should be marked done the moment its button is pressed, before the server answers. Call `mark(id, true)` before the `fetch`.' }] },
              { sent: 'POST https://api.loop.dev/tasks/1/done', count: 1, msg: 'The request should still be sent, with `fetch(API + id + "/done", { method: "POST" })`.' },
              { wait: 330 },
              { dom: [{ sel: 'li.done', count: 1, msg: 'The server accepted the first task, so it should stay done.' }, { sel: '.error', count: 0, msg: 'When the server accepts, there’s no problem to report.' }] },
              { click: 'li button' },
              { dom: [{ sel: 'li.done', count: 2, msg: 'The second task should be marked done at once, too.' }] },
              { wait: 330 },
              { dom: [{ sel: 'li.done', count: 1, msg: 'The server refused the second task, so it should go back to not done. When `res.ok` is false, call `mark(id, false)`.' }, { sel: '.error', text: 'Not saved. Try again.', msg: 'After a refusal, `problem` should be set to Not saved. Try again.' }, { sel: 'li:nth-child(2) button', msg: 'Once the second task is not done again, its Done button should be back.' }] }],
            nudge: 'The order of the lines is the whole trick: show the change, then ask, then go back only if the answer is no.',
            hint: 'In `finish`: `mark(id, true); setProblem("");`, then `try { const res = await fetch(API + id + "/done", { method: "POST" }); if (!res.ok) throw new Error("refused"); } catch (err) { mark(id, false); setProblem("Not saved. Try again."); }`.',
            sol: R3_JOBS(`    mark(id, true);
    setProblem("");
    try {
      const res = await fetch(API + id + "/done", {
        method: "POST",
      });
      if (!res.ok) throw new Error("refused");
    } catch (err) {
      mark(id, false);
      setProblem("Not saved. Try again.");
    }
`) }
        ]
      },
      {
        id: 'r12l3', title: 'Build: a reading list', blurb: 'Three stages: add with checks, save without waiting, finish for everyone', build: true,
        steps: [
          { t: 'learn', h: 'A small app with the rough edges taken off',
            md: 'This build makes a reading list that behaves the way finished apps do. Its form says what’s missing. A new book appears at once and saves itself behind the scenes, and comes back out if the server says no. And it works for someone using a keyboard or a screen reader.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Both boxes are needed. Work out `errors` on each draw: `Enter a title` under `title` and `Enter an author` under `author`, when a box is empty or only spaces. Once Add has been pressed, show each message in a `<p className="error">` under its box. A complete book joins the list as a line such as `Dune Road by A. Reed`. Then the boxes empty, and the messages stay hidden until the next bad try.',
            css: R3_ERR + 'label{display:block}',
            starter: R3_RD0,
            flow: [{ dom: [{ sel: '.error', count: 0, msg: 'No messages should show before Add is pressed. Draw each one only when `tried` is true: `{tried && errors.title && <p className="error">…</p>}`.' }] },
              { click: '#add' },
              { dom: [{ sel: 'li', count: 0, msg: 'An empty form shouldn’t add a book. In `submit`, stop when `Object.keys(errors).length > 0`.' }, { sel: '.error', text: 'Enter a title', msg: 'After Add is pressed on an empty form, a `<p className="error">` under the title box should say Enter a title. Set `errors.title` when `form.title.trim() === ""`, and call `setTried(true)`.' }, { sel: '.error', text: 'Enter an author', msg: 'A second `<p className="error">`, under the author box, should say Enter an author.' }] },
              { type: ['#title', 'Dune Road'] }, { dom: [{ sel: '.error', count: 1, msg: 'The title message should go as soon as a title is typed. Work the errors out from the form on every draw.' }] },
              { type: ['#author', 'A. Reed'] }, { click: '#add' },
              { dom: [{ sel: 'li', count: 1, msg: 'A complete book should join the list. In `submit`: `setBooks([...books, { id: …, title: form.title.trim(), author: form.author.trim() }])`, and draw the list with `books.map`.' }, { sel: 'li', text: /^Dune Road by A\. Reed/, msg: 'Each list item should read like Dune Road by A. Reed: `{b.title} by {b.author}`.' },
                { sel: '#title', attr: { value: /^$/ }, msg: 'After a book is added, empty both boxes: `setForm({ title: "", author: "" })`.' }, { sel: '.error', count: 0, msg: 'After a book is added the boxes are empty again, which would bring the messages straight back. Set `tried` back to false at the same time.' }] },
              { click: '#add' }, { dom: [{ sel: '.error', count: 2, msg: 'Pressing Add on the emptied form should show both messages again.' }, { sel: 'li', count: 1, msg: 'An empty form shouldn’t add a second book.' }] },
              { type: ['#title', '   '] }, { type: ['#author', 'B. Lowe'] }, { click: '#add' },
              { dom: [{ sel: 'li', count: 1, msg: 'A title made only of spaces isn’t a title. Test `form.title.trim() === ""`.' }, { sel: '.error', text: 'Enter a title', count: 1, msg: 'With spaces for a title and a real author, only Enter a title should show.' }] }],
            nudge: 'It’s the form from Unit 9: errors worked out on each draw, a `tried` flag that decides whether they show, and a `submit` that stops when there are any.',
            hint: 'Under `const errors = {};`: `if (form.title.trim() === "") errors.title = "Enter a title";` and the same for the author. In `submit`: `if (Object.keys(errors).length > 0) { setTried(true); return; }`, then `const last = books[books.length - 1];`, `setBooks([...books, { id: last ? last.id + 1 : 1, title: form.title.trim(), author: form.author.trim() }]);`, `setForm({ title: "", author: "" });` and `setTried(false);`. Under each box: `{tried && errors.title && <p className="error">{errors.title}</p>}`. In the list: `{books.map((b) => <li key={b.id}>{b.title} by {b.author}</li>)}`.',
            sol: R3_RD1 },
          { t: 'code', carry: true, q: 'Stage 2. Save each new book. Show it in the list at once, then POST it to `API` as JSON. If the server refuses, take that book back out of the list, and show `<p className="problem" role="alert">` with a line such as `Dune Road was not saved`. Clear that line at the next try. The practice server refuses any title that contains the word `fail`.',
            css: R3_ERR + 'label{display:block}',
            net: { 'POST https://api.loop.dev/books': function (req) { return /fail/i.test(String((req.body && req.body.title) || '')) ? { $: 422, wait: 200, body: { error: 'Refused' } } : { $: 201, wait: 200, body: { ok: true } }; } },
            starter: R3_RD1 + `\n`,
            flow: [{ type: ['#title', 'Dune Road'] }, { type: ['#author', 'A. Reed'] }, { click: '#add' },
              { dom: [{ sel: 'li', count: 1, msg: 'The new book should be in the list at once, before the server answers. Keep `setBooks([...books, book])` ahead of the `fetch`.' }] },
              { sent: 'POST https://api.loop.dev/books', count: 1, body: /"title"\s*:\s*"Dune Road"/, msg: 'The book should be sent with `fetch(API, { method: "POST", body: JSON.stringify(book) })`. Make `submit` an `async` function.' },
              { wait: 330 },
              { dom: [{ sel: 'li', count: 1, msg: 'The server accepted Dune Road, so it should stay in the list.' }, { sel: '.problem', count: 0, msg: 'When the server accepts a book, no problem line should show.' }] },
              { type: ['#title', 'Sure to fail'] }, { type: ['#author', 'B. Lowe'] }, { click: '#add' },
              { dom: [{ sel: 'li', count: 2, msg: 'The second book should also appear at once.' }] },
              { wait: 330 },
              { dom: [{ sel: 'li', count: 1, msg: 'The server refused the second book, so it should come back out of the list. When `res.ok` is false: `setBooks((now) => now.filter((b) => b.id !== book.id))`.' }, { sel: 'li', text: /^Dune Road/, msg: 'Only the refused book should be taken out. Dune Road should still be listed.' },
                { sel: '.problem[role=alert]', text: 'Sure to fail was not saved', msg: 'After a refusal, show `<p className="problem" role="alert">` saying Sure to fail was not saved. Keep the line in state, and set it to `book.title + " was not saved"`.' }] },
              { type: ['#title', 'North Light'] }, { type: ['#author', 'C. Abara'] }, { click: '#add' }, { wait: 330 },
              { dom: [{ sel: '.problem', count: 0, msg: 'The problem line should clear when the next book is added. Call `setProblem("")` before the `fetch`.' }, { sel: 'li', count: 2, msg: 'The third book was accepted, so the list should now hold two.' }] }],
            nudge: 'It’s the optimistic pattern from the last lesson: add the book, send it, and take it back out only if the answer is no.',
            hint: 'Add `const [problem, setProblem] = useState("");` and make it `async function submit(e)`. Keep the new book in a variable, `const book = { … };`, and after adding it: `setProblem("");`, then `try { const res = await fetch(API, { method: "POST", body: JSON.stringify(book) }); if (!res.ok) throw new Error("refused"); } catch (err) { setBooks((now) => now.filter((b) => b.id !== book.id)); setProblem(book.title + " was not saved"); }`. Under the list: `{problem && <p className="problem" role="alert">{problem}</p>}`.',
            sol: R3_RD2 },
          { t: 'code', carry: true, q: 'Stage 3. Finish it for everyone. Give each book a button that marks it as read, and unmarks it when pressed again. The button says `Mark as read` or `Read`, and carries `aria-pressed` set to false or true to match. Under the list, add a `<p role="status">` that says how many are read, such as `1 of 2 read`, worked out from the list.',
            css: R3_ERR + 'label{display:block}',
            net: { 'POST https://api.loop.dev/books': function (req) { return /fail/i.test(String((req.body && req.body.title) || '')) ? { $: 422, wait: 200, body: { error: 'Refused' } } : { $: 201, wait: 200, body: { ok: true } }; } },
            starter: R3_RD2 + `\n`,
            flow: [{ dom: [{ sel: 'p[role=status]', text: '0 of 0 read', msg: 'Under the list, add `<p role="status">` saying how many books are read. With no books it should say 0 of 0 read.' }] },
              { type: ['#title', 'Dune Road'] }, { type: ['#author', 'A. Reed'] }, { click: '#add' }, { wait: 300 },
              { type: ['#title', 'North Light'] }, { type: ['#author', 'C. Abara'] }, { click: '#add' }, { wait: 300 },
              { dom: [{ sel: 'li', count: 2, msg: 'Adding two books should still list two.' }, { sel: 'li button', text: 'Mark as read', count: 2, msg: 'Each book needs a button that says Mark as read.' }, { sel: 'li button[aria-pressed="false"]', count: 2, msg: 'A book that isn’t read should have `aria-pressed` set to false on its button. Start each new book with `read: false`, and write `aria-pressed={b.read}`.' }, { sel: 'p[role=status]', text: '0 of 2 read', msg: 'With two books and none read, the status line should say 0 of 2 read.' }] },
              { click: 'li button' },
              { dom: [{ sel: 'li button[aria-pressed="true"]', text: 'Read', count: 1, msg: 'Pressing a book’s button should mark it: the button says Read, with `aria-pressed` true. Flip `read` for that book with `books.map`.' }, { sel: 'li', text: /^Dune Road by A\. Reed/, msg: 'Each list item should still begin with the title and author.' }, { sel: 'p[role=status]', text: '1 of 2 read', msg: 'The status line should now say 1 of 2 read. Count with `books.filter((b) => b.read).length`.' }] },
              { click: 'li button' },
              { dom: [{ sel: 'li button[aria-pressed="true"]', count: 0, msg: 'Pressing the button again should unmark the book.' }, { sel: 'p[role=status]', text: '0 of 2 read', msg: 'With the book unmarked, the status line should be back to 0 of 2 read.' }] }],
            nudge: 'Each book needs one more fact about it, and a button that flips it. The count is worked out, not stored.',
            hint: 'Give a new book `read: false`. Add `function toggle(id) { setBooks(books.map((b) => b.id === id ? { ...b, read: !b.read } : b)); }`. In each list item, after the title and author: `<button aria-pressed={b.read} onClick={() => toggle(b.id)}>{b.read ? "Read" : "Mark as read"}</button>`. Under the list: `<p role="status">{books.filter((b) => b.read).length} of {books.length} read</p>`.',
            sol: R3_RD3,
            why: 'That completes Level 3. The list checks what’s typed, saves without making anyone wait, owns up when a save fails, and tells a screen reader what changed. Those habits are what separate a demo from an app people can rely on.' }
        ]
      }
    ]
  }
);
