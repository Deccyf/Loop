/* Next.js, Level 3, part two (units 11 and 12): a cache that can be seen working ("use cache", cacheLife, cacheTag, updateTag, revalidateTag),
   and the finishing touches (an API that checks who is asking, optimistic removal, messages a screen reader hears), ending in a notice board.
   The practice engine keeps one answer for each set of arguments of a function that starts with "use cache", until a tag or a path is cleared.
   Facts checked against nextjs.org on 8 December 2026: the "use cache" directive, cacheTag, and the Revalidating guide. Uses N3_* from ext-next3.js. */
/* n11l1: what a cache keeps */
var N3_CACHE_EX = `// lib/db.js
let asked = 0;
const dishes = { 1: "Soup", 2: "Pie" };

export async function readDish(id) {
  asked++;
  return dishes[id];
}

export const timesAsked = () => asked;

// lib/data.js
import { cacheLife } from 'next/cache';
import { readDish } from '@/lib/db';

export async function getDish(id) {
  "use cache";
  cacheLife("hours");
  return readDish(id);
}

// app/page.js
import Link from 'next/link';
import { getDish } from '@/lib/data';
import { timesAsked } from '@/lib/db';

export default async function Home() {
  const a = await getDish(1);
  const b = await getDish(2);
  const c = await getDish(1);
  return (
    <main>
      <p>{a}, {b}, {c}</p>
      <p>Database asked: {timesAsked()} times</p>
      <Link href="/">Open the page again</Link>
    </main>
  );
}`;
var N3_MENU1 = (cache) => `// lib/db.js
let asked = 0;

export async function readMenu() {
  asked++;
  return ["Soup", "Pie", "Salad"];
}

export const timesAsked = () => asked;

// lib/data.js
import { cacheLife } from 'next/cache';
import { readMenu } from '@/lib/db';

export async function getMenu() {
` + cache + `  return readMenu();
}

// app/page.js
import Link from 'next/link';

export default function Home() {
  return <Link href="/menu">See the menu</Link>;
}

// app/menu/page.js
import Link from 'next/link';
import { getMenu } from '@/lib/data';
import { timesAsked } from '@/lib/db';

export default async function Menu() {
  const menu = await getMenu();
  return (
    <main>
      <ul>
        {menu.map((d) => <li key={d}>{d}</li>)}
      </ul>
      <p>
        Kitchen asked:{" "}
        <b className="asked">{timesAsked()}</b>
      </p>
      <Link href="/">Home</Link>
    </main>
  );
}`;
var N3_DISH = (data, imp, call) => `// lib/db.js
const dishes = { 1: "Soup", 2: "Pie", 3: "Salad" };

export async function readDish(id) {
  return dishes[id];
}

// lib/data.js
import { cacheLife } from 'next/cache';
import { readDish } from '@/lib/db';
` + data + `
// app/dish/[id]/page.js
import { ` + imp + ` } from '@/lib/data';

export default async function Dish({ params }) {
  const { id } = await params;
` + call + `
  return <h1>{dish}</h1>;
}

// app/page.js
import Link from 'next/link';

export default function Home() {
  return (
    <nav>
      <Link href="/dish/1">One</Link>{" "}
      <Link href="/dish/2">Two</Link>{" "}
      <Link href="/dish/3">Three</Link>
    </nav>
  );
}`;
var N3_DISH0 = N3_DISH(`
let current = 1;

export function choose(id) {
  current = id;
}

export async function getDish() {
  "use cache";
  cacheLife("hours");
  return readDish(current);
}
`, 'getDish, choose', `  choose(Number(id));
  const dish = await getDish();`);
var N3_DISH1 = N3_DISH(`
export async function getDish(id) {
  "use cache";
  cacheLife("hours");
  return readDish(id);
}
`, 'getDish', `  const dish = await getDish(Number(id));`);
/* n11l2: tags. `imp` keeps the imports in a starter that doesn't use them yet */
var N3_MENU2 = (tag, clear, imp) => `// lib/db.js
let asked = 0;
export const dishes = ["Soup", "Pie"];

export async function readMenu() {
  asked++;
  return [...dishes];
}

export const timesAsked = () => asked;

// lib/data.js
import { cacheLife` + (tag || imp ? `, cacheTag` : ``) + ` } from 'next/cache';
import { readMenu } from '@/lib/db';

export async function getMenu() {
  "use cache";
  cacheLife("hours");
` + (tag ? `  cacheTag("menu");
` : imp ? `
` : ``) + `  return readMenu();
}

// app/actions.js
"use server";
` + (clear || imp ? `import { updateTag } from 'next/cache';
` : ``) + `import { dishes } from '@/lib/db';

export async function addDish(formData) {
  dishes.push(String(formData.get("name")));
` + (clear ? `  updateTag("menu");
` : imp ? `
` : ``) + `}

// app/page.js
import { getMenu } from '@/lib/data';
import { addDish } from '@/app/actions';
import { timesAsked } from '@/lib/db';

export default async function Home() {
  const menu = await getMenu();
  return (
    <main>
      <ul>
        {menu.map((d, i) => <li key={i}>{d}</li>)}
      </ul>
      <form action={addDish}>
        <input name="name" placeholder="Dish" />
        <button>Add</button>
      </form>
      <p>
        Kitchen asked:{" "}
        <b className="asked">{timesAsked()}</b>
      </p>
    </main>
  );
}`;
var N3_STOCK = (imp, line) => `// lib/db.js
export const stock = { left: 5 };

// lib/data.js
import { cacheLife, cacheTag } from 'next/cache';
import { stock } from '@/lib/db';

export async function getStock() {
  "use cache";
  cacheLife("hours");
  cacheTag("stock");
  return stock.left;
}

// app/api/stock/route.js
` + imp + `import { stock } from '@/lib/db';

export async function POST(request) {
  const body = await request.json();
  stock.left = Number(body.left);
` + line + `  return Response.json({ ok: true });
}

// app/page.js
import { getStock } from '@/lib/data';

export default async function Home() {
  const left = await getStock();
  return (
    <p>
      In stock: <b className="left">{left}</b>
    </p>
  );
}`;
/* n11l3: a tag for each thing */
var N3_TAGS_EX = `// lib/db.js
export const prices = { 1: 4, 2: 6 };
export const asked = { 1: 0, 2: 0 };

// lib/data.js
import { cacheLife, cacheTag } from 'next/cache';
import { prices, asked } from '@/lib/db';

export async function getPrice(id) {
  "use cache";
  cacheLife("hours");
  cacheTag("prices", "price-" + id);
  asked[id]++;
  return prices[id];
}

// app/actions.js
"use server";
import { updateTag } from 'next/cache';
import { prices } from '@/lib/db';

export async function raise(id) {
  prices[id]++;
  updateTag("price-" + id);
}

// app/page.js
import { getPrice } from '@/lib/data';
import { raise } from '@/app/actions';
import { asked } from '@/lib/db';

export default async function Home() {
  const soup = await getPrice(1);
  const pie = await getPrice(2);
  return (
    <main>
      <p>Soup £{soup}, asked for {asked[1]} times</p>
      <p>Pie £{pie}, asked for {asked[2]} times</p>
      <form action={raise.bind(null, 2)}>
        <button>Pie costs more</button>
      </form>
    </main>
  );
}`;
var N3_DISHES = (tag) => `// lib/db.js
export const dishes = {
  1: { name: "Soup", price: 4 },
  2: { name: "Pie", price: 6 },
  3: { name: "Salad", price: 5 },
};
export const asked = { 1: 0, 2: 0, 3: 0 };

// lib/data.js
import { cacheLife, cacheTag } from 'next/cache';
import { dishes, asked } from '@/lib/db';

export async function getDish(id) {
  "use cache";
  cacheLife("hours");
  cacheTag(` + tag + `);
  asked[id]++;
  return { ...dishes[id] };
}

// app/actions.js
"use server";
import { updateTag } from 'next/cache';
import { dishes } from '@/lib/db';

export async function raise(id) {
  dishes[id].price++;
  updateTag(` + tag + `);
}

// app/page.js
import { getDish } from '@/lib/data';
import { raise } from '@/app/actions';
import { asked } from '@/lib/db';

export default async function Home() {
  const rows = [];
  for (const id of [1, 2, 3]) {
    rows.push({ id, ...(await getDish(id)) });
  }
  return (
    <ul>
      {rows.map((d) => (
        <li key={d.id}>
          {d.name}{" "}
          <b className="price">£{d.price}</b>{" "}
          <small className="asked">{asked[d.id]}</small>
          <form action={raise.bind(null, d.id)}>
            <button>+£1</button>
          </form>
        </li>
      ))}
    </ul>
  );
}`;
var N3_RENAME = (clear) => `// lib/db.js
export const dishes = [
  { id: 1, name: "Soup" },
  { id: 2, name: "Pie" },
];

// lib/data.js
import { cacheLife, cacheTag } from 'next/cache';
import { dishes } from '@/lib/db';

export async function getMenu() {
  "use cache";
  cacheLife("hours");
  cacheTag("menu");
  return dishes.map((d) => ({ ...d }));
}

export async function getDish(id) {
  "use cache";
  cacheLife("hours");
  cacheTag("dish-" + id);
  return { ...dishes.find((d) => d.id === id) };
}

// app/actions.js
"use server";
import { updateTag } from 'next/cache';
import { dishes } from '@/lib/db';

export async function rename(id, formData) {
  const dish = dishes.find((d) => d.id === id);
  dish.name = String(formData.get("name"));
  updateTag("dish-" + id);
` + clear + `}

// app/page.js
import Link from 'next/link';
import { getMenu } from '@/lib/data';

export default async function Home() {
  const menu = await getMenu();
  return (
    <ul>
      {menu.map((d) => (
        <li key={d.id}>
          <Link href={"/dish/" + d.id}>{d.name}</Link>
        </li>
      ))}
    </ul>
  );
}

// app/dish/[id]/page.js
import Link from 'next/link';
import { getDish } from '@/lib/data';
import { rename } from '@/app/actions';

export default async function Dish({ params }) {
  const id = Number((await params).id);
  const dish = await getDish(id);
  return (
    <main>
      <h1>{dish.name}</h1>
      <form action={rename.bind(null, id)}>
        <input name="name" placeholder="New name" />
        <button>Rename</button>
      </form>
      <Link href="/">Back to the menu</Link>
    </main>
  );
}`;
/* n12l1: an API that checks who is asking */
var N3_API_EX = `// app/api/me/route.js
import { cookies } from 'next/headers';

export async function GET() {
  const jar = await cookies();
  const name = jar.get("session")?.value;
  if (!name) {
    return Response.json(
      { error: "Sign in first" },
      { status: 401 }
    );
  }
  return Response.json({ name: name });
}

// app/ask.js
"use client";
import { useState } from 'react';

export default function Ask() {
  const [answer, setAnswer] = useState("");

  async function ask() {
    const res = await fetch("/api/me");
    const data = await res.json();
    setAnswer(res.status + " " + JSON.stringify(data));
  }

  return (
    <div>
      <button onClick={ask}>Ask /api/me</button>
      <p>{answer}</p>
    </div>
  );
}

// app/page.js
import { cookies } from 'next/headers';
import Ask from './ask';

export default function Home() {
  async function signIn() {
    "use server";
    const jar = await cookies();
    jar.set("session", "Sam", { httpOnly: true });
  }
  return (
    <main>
      <Ask />
      <form action={signIn}>
        <button>Sign in as Sam</button>
      </form>
    </main>
  );
}`;
var N3_API_DB = `// lib/db.js
export const notes = [
  { id: 1, by: "Sam", text: "Buy milk" },
  { id: 2, by: "Ann", text: "Call the bank" },
  { id: 3, by: "Sam", text: "Fix the bike" },
];
`;
var N3_API_HOME = `
// app/page.js
import { cookies } from 'next/headers';

export default function Home() {
  async function signIn() {
    "use server";
    const jar = await cookies();
    jar.set("session", "Sam", { httpOnly: true });
  }
  return (
    <form action={signIn}>
      <button>Sign in as Sam</button>
    </form>
  );
}`;
var N3_API_GET = (body) => N3_API_DB + `
// app/api/notes/route.js
import { cookies } from 'next/headers';
import { notes } from '@/lib/db';

export async function GET() {
` + body + `}
` + N3_API_HOME;
var N3_API_DEL = (body) => N3_API_DB + `
// app/api/notes/route.js
import { notes } from '@/lib/db';

export async function GET() {
  return Response.json(notes);
}

// app/api/notes/[id]/route.js
import { cookies } from 'next/headers';
import { notes } from '@/lib/db';

const fail = (error, status) =>
  Response.json({ error }, { status });

export async function DELETE(request, { params }) {
  const { id } = await params;
  const at = notes.findIndex(
    (n) => n.id === Number(id)
  );
` + body + `  notes.splice(at, 1);
  return Response.json({ ok: true });
}
` + N3_API_HOME;
var N3_SAMS = [{ id: 1, by: 'Sam', text: 'Buy milk' }, { id: 3, by: 'Sam', text: 'Fix the bike' }];
/* n12l2: removing at once, and saying what happened */
var N3_DONE = (wait, list) => `// lib/db.js
` + N3_PAUSE + `export const jobs = [
  { id: 1, text: "Buy milk" },
  { id: 2, text: "Fix the bike" },
  { id: 3, text: "Call Sam" },
];

// app/actions.js
"use server";
import { revalidatePath } from 'next/cache';
import { pause, jobs } from '@/lib/db';

export async function finish(id) {
  await pause(` + wait + `);
  const at = jobs.findIndex((j) => j.id === id);
  if (at >= 0) jobs.splice(at, 1);
  revalidatePath("/");
}

// app/list.js
"use client";
` + list + `

// app/page.js
import { jobs } from '@/lib/db';
import { finish } from '@/app/actions';
import List from './list';

export default function Home() {
  return <List jobs={jobs} finish={finish} />;
}`;
var N3_DONE_L0 = `
export default function List({ jobs, finish }) {

  return (
    <ul>
      {jobs.map((j) => (
        <li key={j.id}>
          {j.text}
          <form action={async () => {
            await finish(j.id);
          }}>
            <button>Done</button>
          </form>
        </li>
      ))}
    </ul>
  );
}`;
var N3_DONE_L1 = `import { useOptimistic } from 'react';

export default function List({ jobs, finish }) {
  const [shown, hide] = useOptimistic(
    jobs,
    (all, id) => all.filter((j) => j.id !== id)
  );

  return (
    <ul>
      {shown.map((j) => (
        <li key={j.id}>
          {j.text}
          <form action={async () => {
            hide(j.id);
            await finish(j.id);
          }}>
            <button>Done</button>
          </form>
        </li>
      ))}
    </ul>
  );
}`;
var N3_SAY_EX = `// app/actions.js
"use server";

export async function save(prev, formData) {
  const text = String(formData.get("text")).trim();
  if (!text) return "Nothing to save yet.";
  return "Saved: " + text;
}

// app/form.js
"use client";
import { useActionState } from 'react';
import { save } from '@/app/actions';

export default function Form() {
  const [message, formAction] =
    useActionState(save, "");
  return (
    <form action={formAction}>
      <input name="text" aria-label="A thought"
        placeholder="A thought" />
      <button>Save</button>
      <p role="status" className="note">{message}</p>
    </form>
  );
}

// app/page.js
import Form from './form';

export default function Home() {
  return <Form />;
}`;
var N3_SAY = (input, note) => `// lib/db.js
export const jobs = ["Buy milk"];

// app/actions.js
"use server";
import { revalidatePath } from 'next/cache';
import { jobs } from '@/lib/db';

export async function addJob(prev, formData) {
  const text = String(formData.get("text")).trim();
  if (!text) return "Type a job first.";
  jobs.push(text);
  revalidatePath("/");
  return "Added " + text + ".";
}

// app/add.js
"use client";
import { useActionState } from 'react';
import { addJob } from '@/app/actions';

export default function Add() {
  const [message, formAction] =
    useActionState(addJob, "");
  return (
    <form action={formAction}>
` + input + `
      <button>Add</button>
` + note + `
    </form>
  );
}

// app/page.js
import { jobs } from '@/lib/db';
import Add from './add';

export default function Home() {
  return (
    <main>
      <ul>
        {jobs.map((j, i) => <li key={i}>{j}</li>)}
      </ul>
      <Add />
    </main>
  );
}`;
/* n12l3: the notice board, in three stages */
var N3_B = (cache, post, remove, form, row) => `// lib/db.js
` + N3_PAUSE + `export const notices = [
  { id: 1, by: "Ann", text: "Quiz night on Friday" },
  { id: 2, by: "Sam", text: "Lost: one blue scarf" },
];
let next = 3;
export const nextId = () => next++;
let asked = 0;

export async function readNotices() {
  asked++;
  return notices.map((n) => ({ ...n }));
}

export const timesAsked = () => asked;

` + N3_SESSION(N3_USER) + `
// lib/data.js
import { cacheLife, cacheTag } from 'next/cache';
import { readNotices } from '@/lib/db';

export async function getNotices() {
` + cache + `  return readNotices();
}

// app/actions.js
"use server";
import { updateTag } from 'next/cache';
import { notices, nextId, pause } from '@/lib/db';
import { getUser } from '@/lib/session';

export async function post(prev, formData) {
  const text = String(formData.get("text")).trim();
  await pause(300);
` + post + `}

export async function remove(id) {
` + remove + `}

// app/board/form.js
"use client";
import { useActionState } from 'react';
import { post } from '@/app/actions';

export default function PostForm() {
` + form + `
}

// app/board/page.js
import { getNotices } from '@/lib/data';
import { timesAsked } from '@/lib/db';
import { getUser } from '@/lib/session';
import { remove } from '@/app/actions';
import PostForm from './form';

export default async function Board() {
  const name = await getUser();
  const notices = await getNotices();
  return (
    <main>
      <h1>Notice board</h1>
      <ul>
        {notices.map((n) => (
          <li key={n.id}>
            {n.by}: {n.text}
` + row + `          </li>
        ))}
      </ul>
      <PostForm />
      <p>
        {name}, the board has been read{" "}
        <b className="asked">{timesAsked()}</b> times.
      </p>
    </main>
  );
}

// app/login/page.js
export default function Login() {
  return <h1>Please sign in</h1>;
}`;
var N3_B_CACHE = `  "use cache";
  cacheLife("hours");
  cacheTag("notices");
`;
var N3_B_FORM = (hook, action, button, note) => hook + `  return (
    <form` + action + `>
      <input name="text" aria-label="Your notice"
        placeholder="Your notice" />
` + button + `
      <p className="note" role="status">` + note + `</p>
    </form>
  );`;
var N3_B_FORM0 = N3_B_FORM(`
`, ``, `      <button>Post</button>`, ``);
var N3_B_FORM1 = N3_B_FORM(`  const [message, formAction] =
    useActionState(post, "");
`, ` action={formAction}`, `      <button>Post</button>`, `{message}`);
var N3_B_FORM2 = N3_B_FORM(`  const [message, formAction, pending] =
    useActionState(post, "");
`, ` action={formAction}`, `      <button disabled={pending}>
        {pending ? "Posting…" : "Post"}
      </button>`, `{message}`);
var N3_B_POST1 = `  const by = await getUser();
  notices.push({ id: nextId(), by: by, text: text });
  updateTag("notices");
  return "Posted.";
`;
var N3_B_POST2 = `  const by = await getUser();
  if (!text) return "Write something first.";
  if (text.length > 60) {
    return "Keep it under 60 characters.";
  }
  notices.push({ id: nextId(), by: by, text: text });
  updateTag("notices");
  return "Posted.";
`;
var N3_B_REMOVE = `  const name = await getUser();
  const at = notices.findIndex((n) => n.id === id);
  if (at < 0 || notices[at].by !== name) return;
  notices.splice(at, 1);
  updateTag("notices");
`;
var N3_B_ROW = `            <form action={remove.bind(null, n.id)}>
              <button>Remove</button>
            </form>
`;
var N3_B0 = N3_B(`
`, `
`, `
`, N3_B_FORM0, ``);
var N3_B1 = N3_B(N3_B_CACHE, N3_B_POST1, `
`, N3_B_FORM1, ``);
var N3_B2 = N3_B(N3_B_CACHE, N3_B_POST2, `
`, N3_B_FORM2, ``);
var N3_B3 = N3_B(N3_B_CACHE, N3_B_POST2, N3_B_REMOVE, N3_B_FORM2, N3_B_ROW);

COURSE_NEXT.units.push(
  {
    id: 'n11', title: 'Data that stays fresh',
    lessons: [
      {
        id: 'n11l1', title: 'What a cache keeps', blurb: 'One answer for each set of arguments',
        steps: [
          { t: 'learn', h: 'One answer for each question',
            md: 'Level 2 met `"use cache"`: put it at the top of an async function, and Next.js keeps the answer for next time. In this level the preview does the same, so the effect can be seen.\n\nWhat’s kept is one answer for each set of arguments. This page asks for dish 1, dish 2, and dish 1 again. The third call is answered from the cache, so the database is only asked twice. Open the page again with the link, and the count doesn’t move at all.\n\nIn a project of your own, this needs `cacheComponents: true` in `next.config.js`.',
            code: N3_CACHE_EX },
          { t: 'choice', q: 'A page calls `getDish(1)`, `getDish(2)` and `getDish(1)`, and `getDish` is cached. How many times does its body run?',
            opts: ['Twice', 'Once', 'Three times', 'Not at all'], a: 0,
            why: 'There are two different questions, so two answers are worked out and kept. The third call matches the first.' },
          { t: 'learn', h: 'How long?',
            md: 'A kept answer shouldn’t be kept for ever. `cacheLife` says how long, by naming a profile: `"seconds"`, `"minutes"`, `"hours"`, `"days"`, `"weeks"` or `"max"`. With `cacheLife("hours")`, Next.js works out a fresh answer about once an hour.\n\nLeave it out and a default applies, which refreshes about every fifteen minutes. The docs advise writing it every time, so that nobody has to guess.',
            norun: true, code: `import { cacheLife } from 'next/cache';\n\nexport async function getMenu() {\n  "use cache";\n  cacheLife("hours");\n  return readMenu();\n}` },
          { t: 'learn', h: 'What can’t go inside',
            md: 'A cached answer is shared between everyone who asks the same question. So a cached function can’t read anything that belongs to one visitor: `cookies()`, `headers()` and a page’s `searchParams` are all refused inside it.\n\nThe way round is to read the value outside, and pass it in. It then becomes part of the question, and each value gets an answer of its own.',
            norun: true, code: `// the page reads the cookie…\nconst jar = await cookies();\nconst city = jar.get("city")?.value || "London";\n\n// …and hands it to the cached function\nconst weather = await getWeather(city);` },
          { t: 'spot', q: 'Which line will fail when this runs?',
            code: `import { cookies } from 'next/headers';\n\nexport async function getBasket() {\n  "use cache";\n  const jar = await cookies();\n  const id = jar.get("basket")?.value;\n  return readBasket(id);\n}`, a: 5,
            why: 'A cached function can’t read cookies. Read the id in the page, and pass it in: `getBasket(id)`.' },
          { t: 'code', q: 'The kitchen is asked for the menu on every visit, though the menu rarely changes. Make `getMenu` keep its answer for hours. The number on the page counts how often the kitchen was really asked.',
            starter: N3_MENU1(`
`),
            must: [[/["']use cache["']/, 'Make `"use cache";` the first line of `getMenu`.'], [/cacheLife\s*\(\s*["']hours["']\s*\)/, 'Say how long to keep it: `cacheLife("hours");` on the line after `"use cache";`.']],
            flow: [{ go: '/menu' }, { dom: [{ sel: 'li', count: 3, msg: 'The menu should list three dishes.' }, { sel: '.asked', text: '1', msg: 'On the first visit, the kitchen should have been asked once.' }] }, { go: '/' }, { go: '/menu' },
              { dom: [{ sel: '.asked', text: '1', msg: 'On the second visit, the count should still be 1: the answer should come from the cache. `"use cache";` has to be the very first line inside `getMenu`.' }] }, { go: '/menu' },
              { dom: [{ sel: '.asked', text: '1', msg: 'However often the page is opened, the kitchen should only have been asked once.' }] }],
            nudge: 'Two lines at the top of the function: one to keep the answer, and one to say for how long.',
            hint: 'Inside `getMenu`, before the `return`: `"use cache";` and then `cacheLife("hours");`.',
            sol: N3_MENU1(`  "use cache";
  cacheLife("hours");
`) },
          { t: 'fix', q: 'Every dish page shows Soup. The pages worked before `getDish` was cached. Keep the cache, and fix what it’s keeping.',
            starter: N3_DISH0,
            must: [[/["']use cache["']/, 'Keep `"use cache";` in `getDish`. The fix is in what the function is given, not in switching the cache off.']],
            flow: [{ go: '/dish/1' }, { dom: [{ sel: 'h1', text: 'Soup', msg: 'Dish 1 should be Soup.' }] }, { go: '/dish/2' },
              { dom: [{ sel: 'h1', text: 'Pie', msg: 'Dish 2 should be Pie, and it still says something else. The cache keeps one answer for each set of arguments, and `getDish` takes none, so there’s only ever one answer.' }] },
              { go: '/dish/3' }, { dom: [{ sel: 'h1', text: 'Salad', msg: 'Dish 3 should be Salad.' }] }, { go: '/dish/2' }, { dom: [{ sel: 'h1', text: 'Pie', msg: 'Going back to dish 2 should show Pie again.' }] }],
            nudge: 'What does the cache use to tell one question from another? Look at what `getDish` is handed when it’s called.',
            hint: 'Give `getDish` the id as an argument: `export async function getDish(id) { "use cache"; cacheLife("hours"); return readDish(id); }`. In the page: `const dish = await getDish(Number(id));`. The `current` variable and `choose` can go.',
            sol: N3_DISH1,
            why: 'Whatever an answer depends on has to come in through the arguments, because the arguments are how the cache tells one question from another.' }
        ]
      },
      {
        id: 'n11l2', title: 'Fresh on demand', blurb: 'Tag what you keep, and clear the tag when the data changes',
        steps: [
          { t: 'learn', h: 'The cache doesn’t know',
            md: 'Add a dish here, and nothing seems to happen. The dish was saved. But the page is drawing the kept answer, and nobody has told the cache that it’s out of date.',
            code: N3_MENU2(false, false, false) },
          { t: 'learn', h: 'A tag, and a way to clear it',
            md: 'Inside the cached function, `cacheTag("menu")` gives the answer a label. After the change, `updateTag("menu")` in the Server Function throws away every answer with that label and draws the page again, so that the visitor sees their own change at once.\n\nThe count shows the cache still at work: it only moves when a dish is added.',
            code: N3_MENU2(true, true, false) },
          { t: 'choice', q: 'Where can `updateTag` be called?',
            opts: ['Only in a Server Function', 'In any Server Component', 'In a Client Component', 'Only in `proxy.js`'], a: 0,
            why: 'It’s for the moment just after a visitor has changed something and needs to see the result. Anywhere else, `revalidateTag` is the tool.' },
          { t: 'learn', h: 'When a little stale is fine',
            md: '`revalidateTag("menu", "max")` is gentler. It marks the answers as stale. The next visitor still gets the kept answer at once, while a fresh one is worked out behind the scenes, so nobody waits.\n\nIt also works in a Route Handler, where `updateTag` doesn’t. That’s the place for news from outside: a stock system, say, calling your app to report that the numbers have changed.',
            norun: true, code: `// app/api/stock/route.js\nimport { revalidateTag } from 'next/cache';\n\nexport async function POST(request) {\n  const body = await request.json();\n  await saveStock(body);\n  revalidateTag("stock", "max");\n  return Response.json({ ok: true });\n}` },
          { t: 'choice', q: 'A warehouse system calls a Route Handler in your app whenever prices change. Which call belongs in the handler?',
            opts: ['`revalidateTag("prices", "max")`', '`updateTag("prices")`', '`cacheTag("prices")`', '`cacheLife("max")`'], a: 0,
            why: '`updateTag` only works in a Server Function. `cacheTag` and `cacheLife` belong inside the cached function itself.' },
          { t: 'blank', q: 'Label the answer, then clear the label',
            code: `export async function getMenu() {\n  "use cache";\n  ___("menu");\n  return readMenu();\n}\n\nexport async function addDish(formData) {\n  "use server";\n  await saveDish(formData);\n  ___("menu");\n}`, gaps: ['cacheTag', 'updateTag'],
            opts: ['cacheTag', 'updateTag', 'cacheLife', 'redirect'],
            why: 'The tag goes on when the answer is made, and it’s cleared when the data changes.' },
          { t: 'code', q: 'A new dish is saved, but the menu on the page doesn’t change. Tag the kept menu as `"menu"`, and clear that tag when a dish is added.',
            starter: N3_MENU2(false, false, true),
            must: [[/cacheTag\s*\(\s*["']menu["']\s*\)/, 'In `getMenu`, label the answer: `cacheTag("menu");`.'], [/updateTag\s*\(\s*["']menu["']\s*\)/, 'In `addDish`, after the push, clear the label: `updateTag("menu");`.']],
            flow: [{ dom: [{ sel: 'li', count: 2, msg: 'The menu should start with two dishes.' }, { sel: '.asked', text: '1', msg: 'The kitchen should have been asked once so far.' }] }, { type: ['input[name="name"]', 'Salad'] }, { click: 'form button' },
              { dom: [{ sel: 'li', count: 3, msg: 'After adding Salad, the menu should show three dishes. The cached answer has to be thrown away with `updateTag("menu")`.' }, { sel: '.asked', text: '2', msg: 'Adding a dish should make the kitchen answer once more, and only once.' }] }, { go: '/' },
              { dom: [{ sel: '.asked', text: '2', msg: 'Opening the page again shouldn’t ask the kitchen again: keep `"use cache"` in place.' }, { sel: 'li', count: 3, msg: 'The menu should still show three dishes.' }] }],
            nudge: 'Two lines, in two files: one where the answer is made, and one where the data changes.',
            hint: 'In `getMenu`, after `cacheLife("hours");`: `cacheTag("menu");`. In `addDish`, after the push: `updateTag("menu");`.',
            sol: N3_MENU2(true, true, false) },
          { t: 'code', q: 'The warehouse reports stock by sending a POST to `/api/stock`. The handler saves the number, but the page keeps showing the old one. Mark the kept answer as stale from the handler. The tag is `"stock"`.',
            starter: N3_STOCK(``, `
`),
            must: [[/revalidateTag\s*\(\s*["']stock["']\s*,\s*["']max["']\s*\)/, 'In the handler, after saving: `revalidateTag("stock", "max");`. It’s imported from `next/cache`. (`updateTag` only works in a Server Function.)']],
            flow: [{ dom: [{ sel: '.left', text: '5', msg: 'The page should start by showing 5 in stock.' }] }, { api: '/api/stock', method: 'POST', body: { left: 2 }, json: { ok: true }, msg: 'The handler should still answer with `{ ok: true }`.' }, { go: '/' }, { go: '/' },
              { dom: [{ sel: '.left', text: '2', msg: 'After the warehouse reports 2, the page should be showing 2 by the second visit. The first visitor may still be given the old answer while a fresh one is made.' }] }],
            nudge: 'The handler changes the data and tells nobody. Which of the two clearing functions is allowed in a Route Handler?',
            hint: 'At the top of the route file: `import { revalidateTag } from \'next/cache\';`. In `POST`, after the number is saved: `revalidateTag("stock", "max");`.',
            sol: N3_STOCK(`import { revalidateTag } from 'next/cache';
`, `  revalidateTag("stock", "max");
`) }
        ]
      },
      {
        id: 'n11l3', title: 'A tag for each thing', blurb: 'Clear one answer and leave the rest alone',
        steps: [
          { t: 'learn', h: 'Too big a broom',
            md: 'One tag for everything means that every small change empties the whole cache. A tag can be built from the arguments instead, and an answer can carry more than one: `cacheTag("prices", "price-" + id)`.\n\nHere each price has a tag of its own. Raise the pie’s, and only the pie is asked for again.',
            code: N3_TAGS_EX },
          { t: 'choice', q: 'An answer is tagged `cacheTag("menu", "dish-7")`. Which call clears it?',
            opts: ['Either `updateTag("menu")` or `updateTag("dish-7")`', 'Only `updateTag("menu")`', 'Only `updateTag("dish-7")`', 'Neither: both tags have to be cleared together'], a: 0,
            why: 'An answer with several tags goes when any one of them is cleared. That’s what lets one change clear a single dish, and another clear the whole menu.' },
          { t: 'learn', h: 'The blunt tool',
            md: 'Level 2 called `revalidatePath("/")` after every change. It still works: it throws away everything that one address used. For a small app that’s fine, and it’s a single line.\n\nTags are finer. They follow the data, not the page, so an answer that’s used on five pages is cleared once, wherever the change came from.' },
          { t: 'blank', q: 'Give each dish a tag of its own',
            code: `export async function getDish(id) {\n  "use cache";\n  cacheTag("dish-" + ___);\n  return readDish(id);\n}\n\nexport async function rename(id, formData) {\n  "use server";\n  await saveName(id, formData);\n  updateTag("___" + id);\n}`, gaps: ['id', 'dish-'],
            opts: ['id', 'dish-', 'dish', 'name'],
            why: 'The two strings have to match exactly. A tag that’s one character out clears nothing, and nothing warns you.' },
          { t: 'code', q: 'Raising one price makes the kitchen answer for all three dishes again, because they share a tag. Give each dish’s answer a tag of its own, and clear only that one. The small number beside each dish counts how often the kitchen was asked for it.',
            css: N3_CSS, starter: N3_DISHES('"dishes"'),
            flow: [{ dom: [{ sel: 'li:nth-child(1) .asked', text: '1', msg: 'Each dish should start by having been asked for once.' }, { sel: 'li:nth-child(2) .price', text: '£6', msg: 'The pie should start at £6.' }] }, { click: 'li:nth-child(2) button' },
              { dom: [{ sel: 'li:nth-child(2) .price', text: '£7', msg: 'After pressing +£1 on the pie, it should cost £7. The tag cleared in `raise` has to match the tag given in `getDish` exactly.' }, { sel: 'li:nth-child(2) .asked', text: '2', msg: 'The pie should have been asked for a second time.' },
                { sel: 'li:nth-child(1) .asked', text: '1', msg: 'Only the pie changed, so the soup shouldn’t have been asked for again. Build the tag from the id, such as `"dish-" + id`, in both places.' }, { sel: 'li:nth-child(3) .asked', text: '1', msg: 'The salad shouldn’t have been asked for again either.' }] }],
            nudge: 'Both functions are handed the id. It can be part of the tag.',
            hint: 'In `getDish`: `cacheTag("dish-" + id);`. In `raise`: `updateTag("dish-" + id);`.',
            sol: N3_DISHES('"dish-" + id') },
          { t: 'fix', q: 'Rename a dish, and its own page is right, but the menu still shows the old name. Find out why, and fix it.',
            starter: N3_RENAME(``),
            flow: [{ dom: [{ sel: 'li:nth-child(1)', text: 'Soup', msg: 'The menu should start with Soup.' }] }, { go: '/dish/1' }, { dom: [{ sel: 'h1', text: 'Soup', msg: 'The first dish’s page should say Soup.' }] },
              { type: ['input[name="name"]', 'Broth'] }, { click: 'form button' }, { dom: [{ sel: 'h1', text: 'Broth', msg: 'After renaming, the dish’s own page should say Broth.' }] }, { go: '/' },
              { dom: [{ sel: 'li:nth-child(1)', text: 'Broth', msg: 'The menu should say Broth too, and it still shows the old name. Two cached answers hold this dish’s name, and `rename` only clears one of them.' }, { sel: 'li:nth-child(2)', text: 'Pie', msg: 'The second dish should still be Pie.' }] }],
            nudge: 'Count the cached functions that return this dish’s name. Then count the tags that `rename` clears.',
            hint: 'The menu is kept under the tag `"menu"`. In `rename`, add `updateTag("menu");` beside the one that’s there.',
            sol: N3_RENAME(`  updateTag("menu");
`),
            why: 'When data is kept in two places, a change has to reach both. Listing the tags to clear is part of writing any function that changes something.' }
        ]
      }
    ]
  },
  {
    id: 'n12', title: 'Finishing touches',
    lessons: [
      {
        id: 'n12l1', title: 'Protecting an API', blurb: 'Route handlers check who is asking, too',
        steps: [
          { t: 'learn', h: 'Another public door',
            md: 'A Route Handler has an address, so anyone can call it, with or without your pages. It needs the same check as a Server Function, and `cookies()` works there too.\n\nThe difference is in the answer. A page sends a stranger off to sign in. An API answers with a status code: 401 means “I don’t know who you are”.\n\nAsk the API here, then sign in and ask again.',
            code: N3_API_EX },
          { t: 'choice', q: 'A signed-in member asks an API to delete somebody else’s note. Which status fits?',
            opts: ['403: I know who you are, and you’re not allowed', '401: I don’t know who you are', '404: there’s no such note', '200: all is well, the request was fine'], a: 0,
            why: '401 is for a missing or bad sign-in. 403 is for someone who is signed in and still mustn’t do this.' },
          { t: 'learn', h: 'Three questions, in order',
            md: 'A handler that changes data asks three questions in a fixed order. Who is this? Does the thing exist? Is it theirs? Each failure returns at once with a status of its own, so that the lines below can rely on everything above them.',
            norun: true, code: `const fail = (error, status) =>\n  Response.json({ error }, { status });\n\nexport async function DELETE(request, { params }) {\n  const jar = await cookies();\n  const name = jar.get("session")?.value;\n  if (!name) return fail("Sign in first", 401);\n\n  const { id } = await params;\n  const note = notes.find((n) => n.id === Number(id));\n  if (!note) return fail("No such note", 404);\n  if (note.by !== name) return fail("Not your note", 403);\n\n  // safe to delete from here on\n}` },
          { t: 'blank', q: 'Refuse a stranger', code: `if (!name) {\n  return Response.json(\n    { error: "Sign in first" },\n    { ___: ___ }\n  );\n}`, gaps: ['status', '401'],
            opts: ['status', '401', 'code', '403'],
            why: 'The second argument to `Response.json` carries the status, and 401 is the one for “not signed in”.' },
          { t: 'code', q: 'This API hands every note to anyone who asks. Make `GET` answer a stranger with status 401 and `{ error: "Sign in first" }`, and a signed-in member with only the notes whose `by` is their name.',
            starter: N3_API_GET(`
  return Response.json(notes);
`),
            flow: [{ api: '/api/notes', status: 401, json: { error: 'Sign in first' }, msg: 'A stranger should get status 401 and `{ error: "Sign in first" }`. Read the `session` cookie first, and return early when it’s missing.' }, { click: 'button' },
              { api: '/api/notes', json: N3_SAMS, msg: 'Once signed in as Sam, the answer should be Sam’s two notes and nobody else’s: `notes.filter((n) => n.by === name)`.' }],
            nudge: 'The handler has to know who is asking before it decides what to send. The cookie jar works here just as it does in a page.',
            hint: '`const jar = await cookies(); const name = jar.get("session")?.value;` then `if (!name) { return Response.json({ error: "Sign in first" }, { status: 401 }); }` and finally `return Response.json(notes.filter((n) => n.by === name));`.',
            sol: N3_API_GET(`  const jar = await cookies();
  const name = jar.get("session")?.value;
  if (!name) {
    return Response.json(
      { error: "Sign in first" },
      { status: 401 }
    );
  }
  return Response.json(
    notes.filter((n) => n.by === name)
  );
`) },
          { t: 'code', q: 'This `DELETE` removes any note for anyone. Add the three checks, in order, using `fail`: a stranger gets `"Sign in first"` with 401, a missing note gets `"No such note"` with 404, and somebody else’s note gets `"Not your note"` with 403.',
            starter: N3_API_DEL(`
`),
            flow: [{ api: '/api/notes/1', method: 'DELETE', status: 401, json: { error: 'Sign in first' }, msg: 'A stranger’s DELETE should get status 401 and `{ error: "Sign in first" }`, before anything is removed.' }, { click: 'button' },
              { api: '/api/notes/9', method: 'DELETE', status: 404, json: { error: 'No such note' }, msg: 'Deleting note 9, which doesn’t exist, should get status 404 and `{ error: "No such note" }`. `findIndex` returns -1 when nothing matches.' },
              { api: '/api/notes/2', method: 'DELETE', status: 403, json: { error: 'Not your note' }, msg: 'Sam deleting Ann’s note should get status 403 and `{ error: "Not your note" }`.' },
              { api: '/api/notes/1', method: 'DELETE', json: { ok: true }, msg: 'Sam deleting Sam’s own note should work, and answer `{ ok: true }`.' },
              { api: '/api/notes', json: [{ id: 2, by: 'Ann', text: 'Call the bank' }, { id: 3, by: 'Sam', text: 'Fix the bike' }], msg: 'After all that, exactly one note should have gone: Sam’s first one.' }],
            nudge: 'Who is this, does it exist, is it theirs: one line each, and each returns early.',
            hint: 'Before the `splice`: `const jar = await cookies(); const name = jar.get("session")?.value; if (!name) return fail("Sign in first", 401); if (at < 0) return fail("No such note", 404); if (notes[at].by !== name) return fail("Not your note", 403);`.',
            sol: N3_API_DEL(`  const jar = await cookies();
  const name = jar.get("session")?.value;
  if (!name) return fail("Sign in first", 401);
  if (at < 0) return fail("No such note", 404);
  if (notes[at].by !== name) {
    return fail("Not your note", 403);
  }
`) }
        ]
      },
      {
        id: 'n12l2', title: 'Removing, and saying so', blurb: 'Optimistic removal, and messages that a screen reader can hear',
        steps: [
          { t: 'learn', h: 'Gone at once',
            md: 'Optimistic updates aren’t only for adding. The function given to `useOptimistic` can return any new list, so removing is a `filter`.\n\nThe Server Function arrives as a prop, and the Client Component calls it with the id. Press Done: the row goes at once, and the server catches up.',
            css: N3_CSS, code: N3_DONE('900', N3_DONE_L1) },
          { t: 'choice', q: 'A row was hidden optimistically, and then the server refuses to remove it. What does the visitor see?',
            opts: ['The row comes back when the action finishes', 'The row stays hidden until the page is reloaded', 'An error page', 'Two copies of the row'], a: 0,
            why: 'The real list never lost the row. When the action ends, the optimistic version is dropped and the real one is drawn.' },
          { t: 'learn', h: 'Say it out loud',
            md: 'A message that appears after a form is sent is easy to see, and silent to a screen reader, unless the page says that it matters. `role="status"` on its element does that: whatever text arrives there is read out when the reader next pauses. `role="alert"` is for errors that can’t wait.\n\nThe element has to be on the page from the start, empty. A region that only appears along with its message is often missed.\n\nA placeholder isn’t a label either. `aria-label` gives the box a name that’s read out.',
            css: N3_CSS, code: N3_SAY_EX },
          { t: 'choice', q: 'Which is the right way to announce Saved. after a form is sent?',
            opts: ['Keep `<p role="status">` on the page, and put the text in it', 'Draw `<p role="status">Saved.</p>` only when there’s something to say', 'Call `alert("Saved.")`', 'Make the text bold and green'], a: 0,
            why: 'A screen reader watches a status region for changes, so the region has to be there before the change. Colour alone says nothing to someone who can’t see it.' },
          { t: 'code', q: 'Pressing Done takes a moment to work. Make the row go at once: use `useOptimistic` to hide the job with that id, and draw the list the hook gives you.',
            css: N3_CSS, starter: N3_DONE('400', N3_DONE_L0),
            must: [[/useOptimistic\s*\(/, 'Call `useOptimistic(jobs, …)` in `List`. It’s imported from `react`.']],
            flow: [{ dom: [{ sel: 'li', count: 3, msg: 'The list should start with three jobs.' }] },
              { click: 'li:nth-child(2) button', during: [{ sel: 'li', count: 2, msg: 'The row should go the moment Done is pressed, while the server is still working. Call the hook’s function before awaiting `finish`, and draw the hook’s list, not `jobs`.' }, { sel: 'li', text: /Fix the bike/, count: 0, msg: 'The row that goes should be the one that was pressed: Fix the bike.' }] },
              { dom: [{ sel: 'li', count: 2, msg: 'Once the server has finished, there should be two jobs.' }, { sel: 'li', text: /Fix the bike/, count: 0, msg: 'Fix the bike should stay gone.' }] }],
            nudge: 'The new list is the old one without one id. That’s a `filter`.',
            hint: '`const [shown, hide] = useOptimistic(jobs, (all, id) => all.filter((j) => j.id !== id));`. In the form’s action, call `hide(j.id);` before `await finish(j.id);`, and draw `shown.map(…)`.',
            sol: N3_DONE('400', N3_DONE_L1) },
          { t: 'code', q: 'This form tells sighted visitors what happened, and tells a screen reader nothing. Keep the paragraph on the page all the time and give it `role="status"`. Then give the box a name that’s read out: `aria-label="New job"`.',
            css: N3_CSS, starter: N3_SAY(`      <input name="text" placeholder="Job" />`, `      {message && <p className="note">{message}</p>}`),
            flow: [{ dom: [{ sel: 'p.note[role="status"]', count: 1, msg: 'The paragraph should be on the page from the start, even while it’s empty, and carry `role="status"`.' }, { sel: 'input[name="text"]', attr: { 'aria-label': 'New job' }, msg: 'Give the input `aria-label="New job"`.' }] }, { click: 'form button' },
              { dom: [{ sel: 'p.note[role="status"]', text: 'Type a job first.', msg: 'Pressing Add with the box empty should put Type a job first. in the status paragraph.' }] }, { type: ['input[name="text"]', 'Call Sam'] }, { click: 'form button' },
              { dom: [{ sel: 'p.note[role="status"]', text: 'Added Call Sam.', msg: 'After adding a job, the status paragraph should say Added Call Sam.' }, { sel: 'li', count: 2, msg: 'The job should still be added.' }] }],
            nudge: 'The message is only drawn when there is one. A screen reader needs the element to be there first.',
            hint: 'Replace the last line of the form with `<p className="note" role="status">{message}</p>`, and add `aria-label="New job"` to the input.',
            sol: N3_SAY(`      <input name="text" placeholder="Job"
        aria-label="New job" />`, `      <p className="note" role="status">{message}</p>`) }
        ]
      },
      {
        id: 'n12l3', title: 'Build: a notice board', blurb: 'Three stages: a cached board, posting with care, removing your own', build: true,
        steps: [
          { t: 'learn', h: 'Everything at once',
            md: 'The last build of the course uses all of Level 3: a session, a cached list with a tag, a form that answers back, and a function that checks whose notice it’s removing.\n\nYou’re signed in as Sam throughout. The page counts how often the board has really been read, so that the cache can be seen working.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Cache the board, and post to it. In `getNotices`, add `"use cache"`, `cacheLife("hours")` and the tag `"notices"`. In `post`, add a notice with `id: nextId()`, the name from `getUser()` as `by`, and the text. Then clear the tag and return `Posted.` In the form, use `useActionState` with `post`, and show the message in the paragraph.',
            css: N3_CSS, cookies: { session: 'Sam' }, starter: N3_B0,
            must: [[/cacheTag\s*\(\s*["']notices["']\s*\)/, 'In `getNotices`, label the answer: `cacheTag("notices");`.'], [/updateTag\s*\(\s*["']notices["']\s*\)/, 'In `post`, after the push, clear the label: `updateTag("notices");`.']],
            flow: [{ go: '/board' }, { dom: [{ sel: 'li', count: 2, msg: 'The board should start with two notices.' }] }, { go: '/board' },
              { dom: [{ sel: '.asked', text: '1', msg: 'Opening the board twice should only read it once. `"use cache";` has to be the first line inside `getNotices`.' }] },
              { type: ['input[name="text"]', 'Hello'] }, { click: 'main > form button' },
              { dom: [{ sel: 'li', count: 3, msg: 'Posting should add a third notice. In `post`: push `{ id: nextId(), by: by, text: text }`, then `updateTag("notices")`. In the form: `action={formAction}`.' }, { sel: 'li:last-child', text: 'Sam: Hello', msg: 'The new notice should be signed with the name from `getUser()`: Sam: Hello.' },
                { sel: '.note', text: 'Posted.', msg: 'After posting, the paragraph should say Posted. Return that from `post`, and put `{message}` in the paragraph.' }, { sel: '.asked', text: '2', msg: 'Posting should make the board be read once more, and only once.' }] }],
            nudge: 'Three files, one job each: keep the list, change it and clear the tag, and give the form its hook.',
            hint: 'In `getNotices`: `"use cache"; cacheLife("hours"); cacheTag("notices");`. In `post`: `const by = await getUser(); notices.push({ id: nextId(), by: by, text: text }); updateTag("notices"); return "Posted.";`. In `PostForm`: `const [message, formAction] = useActionState(post, "");`, `<form action={formAction}>` and `{message}` in the paragraph.',
            sol: N3_B1 },
          { t: 'code', carry: true, q: 'Stage 2. Post with care. Refuse an empty notice with `Write something first.` and one of more than 60 characters with `Keep it under 60 characters.` While `post` is running, the button should be disabled and read `Posting…`.',
            css: N3_CSS, cookies: { session: 'Sam' }, starter: N3_B1 + `\n`,
            flow: [{ go: '/board' }, { click: 'main > form button' }, { dom: [{ sel: '.note', text: 'Write something first.', msg: 'Posting nothing should show Write something first.' }, { sel: 'li', count: 2, msg: 'An empty notice shouldn’t be added.' }] },
              { type: ['input[name="text"]', 'x'.repeat(61)] }, { click: 'main > form button' }, { dom: [{ sel: '.note', text: 'Keep it under 60 characters.', msg: 'A notice of 61 characters should show Keep it under 60 characters.' }, { sel: 'li', count: 2, msg: 'A notice that’s too long shouldn’t be added.' }] },
              { type: ['input[name="text"]', 'Hello'] },
              { click: 'main > form button', during: [{ sel: 'main > form button', text: N3_DOTS('Posting'), msg: 'While `post` runs, the button should read Posting…' }, { sel: 'main > form button', attr: { disabled: '' }, msg: 'While `post` runs, the button should be disabled.' }] },
              { dom: [{ sel: 'li', count: 3, msg: 'A proper notice should still be added.' }, { sel: 'main > form button', text: 'Post', msg: 'Afterwards the button should read Post again.' }, { sel: '.note', text: 'Posted.', msg: 'A proper notice should still be answered with Posted.' }] }],
            nudge: 'The refusals are early returns in `post`. The button needs the hook’s third value.',
            hint: 'In `post`, before the push: `if (!text) return "Write something first.";` and `if (text.length > 60) return "Keep it under 60 characters.";`. In the form: `const [message, formAction, pending] = useActionState(post, "");` and `<button disabled={pending}>{pending ? "Posting…" : "Post"}</button>`.',
            sol: N3_B2 },
          { t: 'code', carry: true, q: 'Stage 3. Removing. Give every notice a Remove button, in a form whose action is `remove` with the notice’s id bound in. Anyone can press it, so `remove` has to check: find the notice, and do nothing unless its `by` is the name from `getUser()`. Otherwise take it out and clear the tag.',
            css: N3_CSS, cookies: { session: 'Sam' }, starter: N3_B2 + `\n`,
            must: [[/remove\s*\.\s*bind\s*\(\s*null\s*,/, 'Hand the id over with `remove.bind(null, n.id)` as each form’s action.']],
            flow: [{ go: '/board' }, { dom: [{ sel: 'li form button', text: 'Remove', count: 2, msg: 'Each notice needs a form holding a button that says Remove.' }] }, { click: 'li:nth-child(1) form button' },
              { dom: [{ sel: 'li', count: 2, msg: 'Sam pressed Remove on Ann’s notice, and it should still be there. In `remove`, return early unless the notice’s `by` matches the name from `getUser()`.' }] }, { click: 'li:nth-child(2) form button' },
              { dom: [{ sel: 'li', count: 1, msg: 'Sam pressed Remove on Sam’s own notice, and it should have gone. `splice` it out, then `updateTag("notices")`.' }, { sel: 'li', text: /^Ann: Quiz night on Friday/, count: 1, msg: 'Ann’s notice should be the one that’s left.' }] },
              { type: ['input[name="text"]', 'Hello'] }, { click: 'main > form button' }, { dom: [{ sel: 'li', count: 2, msg: 'Posting should still work.' }] }],
            nudge: 'The button is for everyone, and the check is on the server. It’s the same three questions as the API: who is this, does it exist, is it theirs?',
            hint: 'In `remove`: `const name = await getUser(); const at = notices.findIndex((n) => n.id === id); if (at < 0 || notices[at].by !== name) return; notices.splice(at, 1); updateTag("notices");`. In each `<li>`: `<form action={remove.bind(null, n.id)}><button>Remove</button></form>`.',
            sol: N3_B3,
            why: 'That completes Level 3. A session, a cache that’s cleared at the right moment, forms that answer back, and a server that checks every request for itself. A real app would also hide the buttons that won’t work, but the check on the server is the part nobody can skip.' }
        ]
      }
    ]
  }
);
