/* Next.js, Level 3, part one (units 9 and 10): forms that answer back (useActionState, useFormStatus, bind, useOptimistic), and signing in
   (cookies, a guarded page, a guarded function, proxy.js). The practice engine gained all of these for the level: see 08-engine-next.js.
   A check can look at the page while a function is still running (`during` on a click) and into the cookie jar (`cookie`); a step can start
   the preview's browser with cookies already in it (`cookies`).
   Facts checked against nextjs.org on 7 and 8 December 2026: the forms guide, the authentication guide, the cookies and proxy.js pages. */
var N3_CSS = '.note,.error{font-size:14px;margin:6px 0;min-height:1em}.error{color:#b00020}.sending{opacity:.55}button[disabled]{opacity:.6}li form{display:inline;margin-left:8px}';
var N3_PAUSE = `export const pause = (ms) =>
  new Promise((r) => setTimeout(r, ms));
`;
/* n9l1: the newsletter form, quick and slow */
var N3_JOIN = (wait) => (wait ? `// lib/db.js
` + N3_PAUSE + `
` : ``) + `// app/actions.js
"use server";
` + (wait ? `import { pause } from '@/lib/db';
` : ``) + `
export async function join(prev, formData) {
` + (wait ? `  await pause(900);
` : ``) + `  const email = String(formData.get("email"));
  if (!email.includes("@")) {
    return "That isn’t an email address.";
  }
  return "You’re on the list.";
}

// app/join.js
"use client";
import { useActionState } from 'react';
import { join } from '@/app/actions';

export default function Join() {
  const [message, formAction` + (wait ? `, pending` : ``) + `] =
    useActionState(join, "");
  return (
    <form action={formAction}>
      <input name="email" placeholder="Email" />
` + (wait ? `      <button disabled={pending}>
        {pending ? "Joining…" : "Join"}
      </button>
` : `      <button>Join</button>
`) + `      <p className="note">{message}</p>
    </form>
  );
}

// app/page.js
import Join from './join';

export default function Home() {
  return (
    <main>
      <h1>Newsletter</h1>
      <Join />
    </main>
  );
}`;
/* n9l1: the guest list */
var N3_GL = (wait, add) => `// lib/db.js
` + (wait ? N3_PAUSE : ``) + `export const guests = ["Ann"];

// app/actions.js
"use server";
import { revalidatePath } from 'next/cache';
import { guests` + (wait ? `, pause` : ``) + ` } from '@/lib/db';

export async function addGuest(prev, formData) {
  const name = String(formData.get("name")).trim();
` + (wait ? `  await pause(400);
` : ``) + `  if (!name) return "Type a name first.";
  if (guests.includes(name)) {
    return name + " is already on the list.";
  }
  guests.push(name);
  revalidatePath("/");
  return "Added " + name + ".";
}

// app/add.js
"use client";
` + add + `

// app/page.js
import { guests } from '@/lib/db';
import Add from './add';

export default function Home() {
  return (
    <main>
      <h1>Guest list</h1>
      <ul>
        {guests.map((g) => <li key={g}>{g}</li>)}
      </ul>
      <Add />
    </main>
  );
}`;
var N3_ADD0 = `import { addGuest } from '@/app/actions';

export default function Add() {

  return (
    <form>
      <input name="name" placeholder="Name" />
      <button>Add</button>
      <p className="note"></p>
    </form>
  );
}`;
var N3_ADD1 = `import { useActionState } from 'react';
import { addGuest } from '@/app/actions';

export default function Add() {
  const [message, formAction] =
    useActionState(addGuest, "");
  return (
    <form action={formAction}>
      <input name="name" placeholder="Name" />
      <button>Add</button>
      <p className="note">{message}</p>
    </form>
  );
}`;
var N3_ADD2 = `import { useActionState } from 'react';
import { addGuest } from '@/app/actions';

export default function Add() {
  const [message, formAction, pending] =
    useActionState(addGuest, "");
  return (
    <form action={formAction}>
      <input name="name" placeholder="Name" />
      <button disabled={pending}>
        {pending ? "Adding…" : "Add"}
      </button>
      <p className="note">{message}</p>
    </form>
  );
}`;
/* n9l2: a button that reports on its own form */
var N3_STATUS_EX = `// lib/db.js
` + N3_PAUSE + `export const teas = ["Green"];

// app/actions.js
"use server";
import { revalidatePath } from 'next/cache';
import { pause, teas } from '@/lib/db';

export async function addTea(formData) {
  await pause(900);
  teas.push(String(formData.get("name")));
  revalidatePath("/");
}

// app/submit.js
"use client";
import { useFormStatus } from 'react-dom';

export default function Submit({ children }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending}>
      {pending ? "Working…" : children}
    </button>
  );
}

// app/page.js
import { teas } from '@/lib/db';
import { addTea } from '@/app/actions';
import Submit from './submit';

export default function Home() {
  return (
    <main>
      <ul>
        {teas.map((t, i) => <li key={i}>{t}</li>)}
      </ul>
      <form action={addTea}>
        <input name="name" placeholder="Tea" />
        <Submit>Add tea</Submit>
      </form>
    </main>
  );
}`;
var N3_BIND_EX = `// lib/db.js
export const teas = [
  { id: 1, name: "Green" },
  { id: 2, name: "Mint" },
  { id: 3, name: "Earl Grey" },
];

// app/actions.js
"use server";
import { revalidatePath } from 'next/cache';
import { teas } from '@/lib/db';

export async function removeTea(id) {
  const at = teas.findIndex((t) => t.id === id);
  if (at >= 0) teas.splice(at, 1);
  revalidatePath("/");
}

// app/page.js
import { teas } from '@/lib/db';
import { removeTea } from '@/app/actions';

export default function Home() {
  return (
    <ul>
      {teas.map((t) => (
        <li key={t.id}>
          {t.name}
          <form action={removeTea.bind(null, t.id)}>
            <button>Remove</button>
          </form>
        </li>
      ))}
    </ul>
  );
}`;
var N3_SAVE = (btn, use) => `// lib/db.js
` + N3_PAUSE + `export const notes = ["Buy milk"];

// app/actions.js
"use server";
import { revalidatePath } from 'next/cache';
import { pause, notes } from '@/lib/db';

export async function addNote(formData) {
  await pause(400);
  notes.push(String(formData.get("text")));
  revalidatePath("/");
}

// app/save-button.js
"use client";
` + btn + `

// app/page.js
import { notes } from '@/lib/db';
import { addNote } from '@/app/actions';
import SaveButton from './save-button';

export default function Home() {
  return (
    <main>
      <ul>
        {notes.map((n, i) => <li key={i}>{n}</li>)}
      </ul>
      <form action={addNote}>
        <input name="text" placeholder="Note" />
        ` + use + `
      </form>
    </main>
  );
}`;
var N3_SAVE_B0 = `
export default function SaveButton() {

  return <button>Save</button>;
}`;
var N3_SAVE_B1 = `import { useFormStatus } from 'react-dom';

export default function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending}>
      {pending ? "Saving…" : "Save"}
    </button>
  );
}`;
var N3_RM = (body, row) => `// lib/db.js
export const notes = [
  { id: 1, text: "Buy milk" },
  { id: 2, text: "Fix the bike" },
  { id: 3, text: "Call Sam" },
];

// app/actions.js
"use server";
import { revalidatePath } from 'next/cache';
import { notes } from '@/lib/db';

export async function removeNote(id) {
` + body + `}

// app/page.js
import { notes } from '@/lib/db';
import { removeNote } from '@/app/actions';

export default function Home() {
  return (
    <ul>
      {notes.map((n) => (
        <li key={n.id}>
          {n.text}
` + row + `        </li>
      ))}
    </ul>
  );
}`;
var N3_RM_BODY = `  const at = notes.findIndex((n) => n.id === id);
  if (at >= 0) notes.splice(at, 1);
  revalidatePath("/");
`;
var N3_RM_ROW = `          <form action={removeNote.bind(null, n.id)}>
            <button>Remove</button>
          </form>
`;
/* n9l3: showing a change before the server has saved it */
var N3_OPT_EX = (strict) => `// lib/db.js
` + N3_PAUSE + `export const messages = ["Hello!"];

// app/actions.js
"use server";
import { revalidatePath } from 'next/cache';
import { pause, messages } from '@/lib/db';

export async function send(formData) {
  await pause(900);
  const text = String(formData.get("text"));
` + (strict ? `  if (text.length > 20) {
    return "Too long: keep it to 20 letters.";
  }
` : ``) + `  messages.push(text);
  revalidatePath("/");
` + (strict ? `  return "";
` : ``) + `}

// app/chat.js
"use client";
import { useOptimistic` + (strict ? `, useState` : ``) + ` } from 'react';

export default function Chat({ messages, send }) {
  const [shown, addShown] = useOptimistic(
    messages,
    (all, text) => [...all, text + " (sending)"]
  );
` + (strict ? `  const [problem, setProblem] = useState("");
` : ``) + `
  async function submit(formData) {
    addShown(String(formData.get("text")));
` + (strict ? `    setProblem(await send(formData));
` : `    await send(formData);
`) + `  }

  return (
    <div>
      <ul>
        {shown.map((m, i) => <li key={i}>{m}</li>)}
      </ul>
      <form action={submit}>
        <input name="text" placeholder="Message" />
        <button>Send</button>
      </form>
` + (strict ? `      <p className="error">{problem}</p>
` : ``) + `    </div>
  );
}

// app/page.js
import { messages } from '@/lib/db';
import { send } from '@/app/actions';
import Chat from './chat';

export default function Home() {
  return <Chat messages={messages} send={send} />;
}`;
var N3_JOBS = (list) => `// lib/db.js
` + N3_PAUSE + `export const jobs = [
  { id: 1, text: "Buy milk" },
];

// app/actions.js
"use server";
import { revalidatePath } from 'next/cache';
import { pause, jobs } from '@/lib/db';

export async function addJob(formData) {
  await pause(400);
  jobs.push({
    id: jobs.length + 1,
    text: String(formData.get("text")),
  });
  revalidatePath("/");
}

// app/list.js
"use client";
` + list + `

// app/page.js
import { jobs } from '@/lib/db';
import { addJob } from '@/app/actions';
import List from './list';

export default function Home() {
  return <List jobs={jobs} add={addJob} />;
}`;
var N3_JOBS_L = (top, name, action) => top + `
  return (
    <div>
      <ul>
        {` + name + `.map((j) => (
          <li key={j.id}
            className={j.sending ? "sending" : ""}>
            {j.text}
          </li>
        ))}
      </ul>
      <form action={` + action + `}>
        <input name="text" placeholder="Job" />
        <button>Add</button>
      </form>
    </div>
  );
}`;
var N3_JOBS_L0 = N3_JOBS_L(`
export default function List({ jobs, add }) {
`, 'jobs', 'add');
var N3_JOBS_L1 = N3_JOBS_L(`import { useOptimistic } from 'react';

export default function List({ jobs, add }) {
  const [shown, addShown] = useOptimistic(
    jobs,
    (all, text) => [
      ...all,
      { id: "new", text: text, sending: true },
    ]
  );

  async function submit(formData) {
    addShown(String(formData.get("text")));
    await add(formData);
  }
`, 'shown', 'submit');
var N3_STAR = (star) => `// lib/db.js
` + N3_PAUSE + `export const film = {
  title: "Moon Harbour",
  starred: false,
};

// app/actions.js
"use server";
import { revalidatePath } from 'next/cache';
import { pause, film } from '@/lib/db';

export async function toggleStar() {
  await pause(400);
  film.starred = !film.starred;
  revalidatePath("/");
}

// app/star.js
"use client";
` + star + `

// app/page.js
import { film } from '@/lib/db';
import { toggleStar } from '@/app/actions';
import Star from './star';

export default function Home() {
  return (
    <main>
      <h1>{film.title}</h1>
      <Star starred={film.starred}
        toggle={toggleStar} />
    </main>
  );
}`;
var N3_STAR0 = `
export default function Star({ starred, toggle }) {

  return (
    <form action={toggle}>
      <button aria-pressed={starred}>
        {starred ? "★ Starred" : "☆ Star"}
      </button>
    </form>
  );
}`;
var N3_STAR1 = `import { useOptimistic } from 'react';

export default function Star({ starred, toggle }) {
  const [shown, setShown] = useOptimistic(
    starred,
    (now, next) => next
  );

  async function press() {
    setShown(!starred);
    await toggle();
  }

  return (
    <form action={press}>
      <button aria-pressed={shown}>
        {shown ? "★ Starred" : "☆ Star"}
      </button>
    </form>
  );
}`;
/* n10l1: cookies */
var N3_CK_READ = `// app/page.js
import { cookies } from 'next/headers';

export default async function Home() {
  const jar = await cookies();
  const name = jar.get("name")?.value;
  return (
    <h1>
      {name ? "Welcome back, " + name : "Hello"}
    </h1>
  );
}`;
var N3_CK_SET = `// app/actions.js
"use server";
import { cookies } from 'next/headers';

export async function setTheme(formData) {
  const jar = await cookies();
  jar.set("theme", String(formData.get("theme")));
}

export async function forgetTheme() {
  const jar = await cookies();
  jar.delete("theme");
}

// app/page.js
import { cookies } from 'next/headers';
import { setTheme, forgetTheme } from '@/app/actions';

export default async function Home() {
  const jar = await cookies();
  const theme = jar.get("theme")?.value;
  return (
    <main>
      <p>Theme cookie: {theme || "none"}</p>
      <form action={setTheme}>
        <button name="theme" value="dark">Dark</button>
        <button name="theme" value="light">Light</button>
      </form>
      <form action={forgetTheme}>
        <button>Forget</button>
      </form>
    </main>
  );
}`;
var N3_HELLO = (set, read, forget, form) => `// app/actions.js
"use server";
import { cookies } from 'next/headers';

export async function remember(formData) {
  const name = String(formData.get("name")).trim();
  if (!name) return;
` + set + `}
` + forget + `
// app/page.js
import { cookies } from 'next/headers';
import { remember` + (form ? `, forget` : ``) + ` } from '@/app/actions';

export default async function Home() {
` + read + `
  return (
    <main>
      <h1>Hello, {name || "stranger"}</h1>
      <form action={remember}>
        <input name="name" placeholder="Your name" />
        <button>Remember me</button>
      </form>
` + form + `    </main>
  );
}`;
var N3_HELLO_SET = `  const jar = await cookies();
  jar.set("name", name);
`;
var N3_HELLO_READ = `  const jar = await cookies();
  const name = jar.get("name")?.value;`;
var N3_HELLO_FORM = `      <form action={forget}>
        <button className="forget">Forget me</button>
      </form>
`;
var N3_HELLO_F0 = `
export async function forget() {

}
`;
var N3_HELLO_F1 = `
export async function forget() {
  const jar = await cookies();
  jar.delete("name");
}
`;
/* n10l2: guarding a page and a function */
var N3_SESSION = (body) => `// lib/session.js
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function getUser() {
` + body + `}
`;
var N3_USER = `  const jar = await cookies();
  const name = jar.get("session")?.value;
  if (!name) redirect("/login");
  return name;
`;
var N3_LOGIN = (to) => `// app/login/page.js
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export default function Login() {
  async function signIn(formData) {
    "use server";
    const name = String(formData.get("name")).trim();
    if (!name) return;
    const jar = await cookies();
    jar.set("session", name, { httpOnly: true });
    redirect("` + to + `");
  }
  return (
    <form action={signIn}>
      <h1>Sign in</h1>
      <input name="name" placeholder="Name" />
      <button>Sign in</button>
    </form>
  );
}`;
var N3_GUARD_EX = `// app/members/page.js
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function Members() {
  const jar = await cookies();
  const name = jar.get("session")?.value;
  if (!name) redirect("/login");
  return <h1>Members only. Hello, {name}</h1>;
}

` + N3_LOGIN('/members');
var N3_PROXY_EX = `// proxy.js
import { NextResponse } from 'next/server';

export function proxy(request) {
  if (!request.cookies.has("session")) {
    return NextResponse.redirect(
      new URL("/login", request.url)
    );
  }
}

export const config = {
  matcher: "/members/:path*",
};

// app/page.js
import Link from 'next/link';

export default function Home() {
  return (
    <nav>
      <Link href="/members">Members</Link>{" "}
      <Link href="/members/photos">Photos</Link>
    </nav>
  );
}

// app/members/page.js
export default function Members() {
  return <h1>Members’ area</h1>;
}

// app/members/photos/page.js
export default function Photos() {
  return <h1>Members’ photos</h1>;
}

// app/login/page.js
export default function Login() {
  return <h1>Please sign in first</h1>;
}`;
var N3_MEM = (user, read) => N3_SESSION(user) + `
` + N3_LOGIN('/members') + `

// app/members/page.js
import { getUser } from '@/lib/session';

export default async function Members() {
` + read + `
  return <h1>Welcome, {name}</h1>;
}`;
var N3_BOARD = (by) => `// lib/db.js
export const posts = [
  { id: 1, by: "Ann", text: "Welcome!" },
];

` + N3_SESSION(N3_USER) + `
// app/actions.js
"use server";
import { revalidatePath } from 'next/cache';
import { posts } from '@/lib/db';
import { getUser } from '@/lib/session';

export async function addPost(formData) {
` + by + `
  posts.push({
    id: posts.length + 1,
    by: by,
    text: String(formData.get("text")),
  });
  revalidatePath("/");
}

// app/page.js
import Link from 'next/link';
import { posts } from '@/lib/db';
import { addPost } from '@/app/actions';

export default function Home() {
  return (
    <main>
      <h1>Board</h1>
      <ul>
        {posts.map((p) => (
          <li key={p.id}>{p.by}: {p.text}</li>
        ))}
      </ul>
      <form action={addPost}>
        <input name="text" placeholder="Say something" />
        <button>Post</button>
      </form>
      <Link href="/login">Sign in</Link>
    </main>
  );
}

` + N3_LOGIN('/');
/* n10l3: the members' area, in three stages */
var N3_M = (sign, user, imp, read, head, out, outForm, tail) => `// lib/db.js
export const notes = [
  { id: 1, by: "Ann", text: "Cake on Friday" },
];

` + N3_SESSION(user) + `
// app/actions.js
"use server";
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function signIn(prev, formData) {
  const name = String(formData.get("name")).trim();
  const code = String(formData.get("code"));
` + sign + `}
` + out + `
// app/login/form.js
"use client";
import { useActionState } from 'react';
import { signIn } from '@/app/actions';

export default function LoginForm() {
  const [error, formAction, pending] =
    useActionState(signIn, "");
  return (
    <form action={formAction}>
      <input name="name" placeholder="Name" />
      <input name="code" type="password"
        placeholder="Club code" />
      <button disabled={pending}>Sign in</button>
      <p className="error" role="alert">{error}</p>
    </form>
  );
}

// app/login/page.js
import LoginForm from './form';

export default function Login() {
  return (
    <main>
      <h1>Sign in</h1>
      <LoginForm />
    </main>
  );
}

// app/members/page.js
import { notes } from '@/lib/db';
` + imp + `
export default async function Members() {
` + read + `  return (
    <main>
      <h1>` + head + `</h1>
      <ul>
        {notes.map((n) => (
          <li key={n.id}>{n.by}: {n.text}</li>
        ))}
      </ul>
` + outForm + `    </main>
  );
}

// app/members/rules/page.js
export default function Rules() {
  return <h1>Club rules</h1>;
}` + tail;
var N3_M_SIGN = `  if (!name) return "Type your name.";
  if (code !== process.env.CLUB_CODE) {
    return "That code is wrong.";
  }
  const jar = await cookies();
  jar.set("session", name, { httpOnly: true });
  redirect("/members");
`;
var N3_M_IMP = `import { getUser } from '@/lib/session';
`, N3_M_IMP3 = `import { getUser } from '@/lib/session';
import { signOut } from '@/app/actions';
`;
var N3_M_READ = `  const name = await getUser();
`;
var N3_M_OUT = `
export async function signOut() {
  const jar = await cookies();
  jar.delete("session");
  redirect("/login");
}
`;
var N3_M_OUTFORM = `      <form action={signOut}>
        <button>Sign out</button>
      </form>
`;
var N3_M_PROXY = `

// proxy.js
import { NextResponse } from 'next/server';

export function proxy(request) {
  if (!request.cookies.has("session")) {
    return NextResponse.redirect(
      new URL("/login", request.url)
    );
  }
}

export const config = {
  matcher: "/members/:path*",
};`;
var N3_M0 = N3_M(`
`, `
`, ``, ``, 'Members’ area', ``, ``, ``);
var N3_M1 = N3_M(N3_M_SIGN, `
`, ``, ``, 'Members’ area', ``, ``, ``);
var N3_M2 = N3_M(N3_M_SIGN, N3_USER, N3_M_IMP, N3_M_READ, 'Hello, {name}', ``, ``, ``);
var N3_M3 = N3_M(N3_M_SIGN, N3_USER, N3_M_IMP3, N3_M_READ, 'Hello, {name}', N3_M_OUT, N3_M_OUTFORM, N3_M_PROXY);
var N3_SIGNIN = [{ type: ['input[name="name"]', 'Sam'] }, { type: ['input[name="code"]', 'maple'] }, { click: 'form button' }];
var N3_DOTS = (w) => new RegExp('^' + w + '(…|\\.\\.\\.)$');

COURSE_NEXT.units.push(
  {
    id: 'n9', title: 'Forms people trust',
    lessons: [
      {
        id: 'n9l1', title: 'Messages from the server', blurb: 'useActionState hands a function’s answer back to its form',
        steps: [
          { t: 'learn', h: 'An answer with nowhere to go',
            md: 'In Level 2, a Server Function that refused bad input simply returned, and the visitor was left guessing. The function could `return` a message, but an ordinary form has nowhere to put one.\n\nReact’s `useActionState` hook is that place. Give it the function and a starting value. It hands back the latest value the function returned, and a new action to put on the form. Try this form with and without an @ sign.',
            css: N3_CSS, code: N3_JOIN(false) },
          { t: 'choice', q: 'A Server Function is used with `useActionState`. What are its arguments?',
            opts: ['`(prev, formData)`: the value it returned last time, then the form’s data', '`(formData)`: the form’s data and nothing else', '`(formData, prev)`: the form’s data, then the last value', '`(event)`: the submit event'], a: 0,
            why: 'The hook slips the previous state in first, so the form’s data moves to second place. Forgetting that is a common mistake with this hook.' },
          { t: 'learn', h: 'Three things come back',
            md: 'The hook returns three things: `const [state, formAction, pending] = useActionState(fn, start)`.\n\n`state` is whatever the function last returned, or the starting value before the first run. `formAction` goes on the form. `pending` is true while the function is running, which is what a button needs in order to say so.\n\nHooks only work in Client Components, so the component holding the form starts with `"use client"`. The function itself still runs on the server. This one takes its time, so that the wait can be seen.',
            css: N3_CSS, code: N3_JOIN(true) },
          { t: 'blank', q: 'Read all three', code: `const [message, formAction, ___] =\n  ___(join, "");`, gaps: ['pending', 'useActionState'],
            opts: ['pending', 'useActionState', 'useState', 'loading'],
            why: 'The third value is the flag that says the function is still running. `useState` couldn’t supply it: it has no idea that a function exists.' },
          { t: 'spot', q: 'This function is handed to `useActionState`. Which line is wrong?',
            code: `"use server";\n\nexport async function join(formData) {\n  const email = formData.get("email");\n  if (!email) return "Type your email.";\n  return "Thanks!";\n}`, a: 3,
            why: 'With `useActionState`, the first argument is the previous state. This function would treat the old message as the form’s data, and `get` would fail. It should start `join(prev, formData)`.' },
          { t: 'code', q: 'The guest list refuses an empty name, and a name that’s already there, but it does so in silence. In `Add`, call `useActionState` with `addGuest` and an empty string. Put the action it gives you on the form, and show the message in the paragraph.',
            css: N3_CSS, starter: N3_GL(false, N3_ADD0),
            must: [[/useActionState\s*\(\s*addGuest\b/, 'Call `useActionState(addGuest, "")` in `Add`. The hook needs importing from `react`.']],
            flow: [{ dom: [{ sel: 'li', count: 1, msg: 'The list should start with Ann.' }] }, { click: 'form button' },
              { dom: [{ sel: '.note', text: 'Type a name first.', msg: 'Pressing Add with the box empty should show Type a name first. in the paragraph. Put `{message}` inside it, and `action={formAction}` on the form.' }] },
              { type: ['input[name="name"]', 'Bo'] }, { click: 'form button' },
              { dom: [{ sel: 'li', count: 2, msg: 'Adding Bo should put a second name on the list.' }, { sel: '.note', text: 'Added Bo.', msg: 'After adding Bo, the paragraph should say Added Bo.' }] },
              { type: ['input[name="name"]', 'Bo'] }, { click: 'form button' },
              { dom: [{ sel: '.note', text: 'Bo is already on the list.', msg: 'Adding Bo a second time should show Bo is already on the list.' }, { sel: 'li', count: 2, msg: 'A name that’s already there shouldn’t be added again.' }] }],
            nudge: 'The function already returns the right messages. What’s missing is somewhere for them to land: the hook, and the action it hands back.',
            hint: 'Import `useActionState` from `react`. In `Add`: `const [message, formAction] = useActionState(addGuest, "");`. Then `<form action={formAction}>` and `<p className="note">{message}</p>`.',
            sol: N3_GL(false, N3_ADD1) },
          { t: 'code', q: 'The same list, with a slower server. While `addGuest` is running, the button should be disabled and read `Adding…`. Take the third value from `useActionState`, and use it on the button.',
            css: N3_CSS, starter: N3_GL(true, N3_ADD1),
            flow: [{ type: ['input[name="name"]', 'Bo'] },
              { click: 'form button', during: [{ sel: 'form button', text: N3_DOTS('Adding'), msg: 'While the function runs, the button should read Adding…' }, { sel: 'form button', attr: { disabled: '' }, msg: 'While the function runs, the button should be disabled: `disabled={pending}`.' }] },
              { dom: [{ sel: 'li', count: 2, msg: 'Bo should still be added.' }, { sel: 'form button', text: 'Add', msg: 'Once the function has finished, the button should read Add again.' }] }],
            nudge: 'The hook returns three values, and this form only takes two of them.',
            hint: '`const [message, formAction, pending] = useActionState(addGuest, "");`, then `<button disabled={pending}>{pending ? "Adding…" : "Add"}</button>`.',
            sol: N3_GL(true, N3_ADD2) }
        ]
      },
      {
        id: 'n9l2', title: 'A button that knows', blurb: 'useFormStatus, and handing a function an extra argument',
        steps: [
          { t: 'learn', h: 'One button for every form',
            md: '`pending` belongs to the component that called `useActionState`. A Save button that’s used in ten forms would need it passed down ten times.\n\n`useFormStatus`, from `react-dom`, lets a component ask a simpler question: is the form I’m inside being sent right now? It has to be called in a component drawn inside the `<form>`, not in the component that draws the form itself.\n\nThe page here is a Server Component with an ordinary Server Function. Only the button runs in the browser.',
            css: N3_CSS, code: N3_STATUS_EX },
          { t: 'choice', q: 'Where does a component that calls `useFormStatus` have to be?',
            opts: ['Inside the `<form>` it reports on, as a component of its own', 'In the same component that draws the `<form>`', 'Anywhere on the page, as long as there’s only one form', 'In the root layout'], a: 0,
            why: 'The hook reads from the form above it in the tree. Called beside the form, in the same component, it has no form above it and always answers false.' },
          { t: 'learn', h: 'Which row?',
            md: 'A Remove button has to say which row it means. Level 2 put the id in a hidden input. The other way is `bind`: `removeTea.bind(null, t.id)` makes a new function with its first argument already filled in. The form’s data, when there is any, arrives after it.\n\nEither way the id comes from the browser, so the function still has to decide whether this visitor may remove that row. Unit 10 comes back to that.',
            css: N3_CSS, code: N3_BIND_EX },
          { t: 'blank', q: 'Fill in the first argument ahead of time', code: `<form action={removeTea.___(null, t.___)}>\n  <button>Remove</button>\n</form>`, gaps: ['bind', 'id'],
            opts: ['bind', 'id', 'call', 'name'],
            why: '`bind` returns a new function without running it. `call` would run `removeTea` straight away, while the page was being drawn.' },
          { t: 'code', q: 'Finish `SaveButton`: while the form it sits in is being sent, it should be disabled and read `Saving…`. Then use it in the page’s form in place of the plain button.',
            css: N3_CSS, starter: N3_SAVE(N3_SAVE_B0, '<button>Save</button>'),
            must: [[/useFormStatus\s*\(/, 'Call `useFormStatus()` inside `SaveButton`. It’s imported from `react-dom`, not from `react`.'], [/<SaveButton\b/, 'Use `<SaveButton />` inside the form on the page, in place of the plain button.']],
            flow: [{ type: ['input[name="text"]', 'Call Sam'] },
              { click: 'form button', during: [{ sel: 'form button', text: N3_DOTS('Saving'), msg: 'While the note is being saved, the button should read Saving…' }, { sel: 'form button', attr: { disabled: '' }, msg: 'While the note is being saved, the button should be disabled.' }] },
              { dom: [{ sel: 'li', count: 2, msg: 'The note should still be added.' }, { sel: 'form button', text: 'Save', msg: 'Afterwards the button should read Save again.' }, { sel: 'form button', count: 1, msg: 'The form should have one button: `<SaveButton />` takes the place of the plain one.' }] }],
            nudge: 'The button can find out for itself whether its form is being sent, as long as it’s drawn inside that form.',
            hint: 'In `save-button.js`: `import { useFormStatus } from \'react-dom\';`, then `const { pending } = useFormStatus();` and `<button disabled={pending}>{pending ? "Saving…" : "Save"}</button>`. On the page, swap `<button>Save</button>` for `<SaveButton />`.',
            sol: N3_SAVE(N3_SAVE_B1, '<SaveButton />') },
          { t: 'code', q: 'Give each note a Remove button. Finish `removeNote`, which is handed the note’s id as its first argument: take that note out of `notes` and call `revalidatePath("/")`. On the page, put a form in each row whose action is `removeNote` with the id bound in.',
            css: N3_CSS, starter: N3_RM(`
`, ``),
            must: [[/removeNote\s*\.\s*bind\s*\(\s*null\s*,/, 'Hand the id over with `removeNote.bind(null, n.id)` as the form’s action.']],
            mustNot: [[/type\s*=\s*["']hidden["']/, 'No hidden input this time: `bind` carries the id.']],
            flow: [{ dom: [{ sel: 'li', count: 3, msg: 'The list should start with three notes.' }, { sel: 'li form button', text: 'Remove', count: 3, msg: 'Each note needs a form holding a button that says Remove.' }] }, { click: 'li form button', nth: 1 },
              { dom: [{ sel: 'li', count: 2, msg: 'Pressing the second Remove should leave two notes. In `removeNote`, find the index with `findIndex`, `splice` it out, and call `revalidatePath("/")`.' }, { sel: 'li', text: /Fix the bike/, count: 0, msg: 'The second note, Fix the bike, should be the one that went.' }] }],
            nudge: 'Two halves: the function needs a body, and each row needs a form that calls it with that row’s id already filled in.',
            hint: 'In `removeNote`: `const at = notes.findIndex((n) => n.id === id); if (at >= 0) notes.splice(at, 1); revalidatePath("/");`. In each `<li>`: `<form action={removeNote.bind(null, n.id)}><button>Remove</button></form>`.',
            sol: N3_RM(N3_RM_BODY, N3_RM_ROW) }
        ]
      },
      {
        id: 'n9l3', title: 'Showing it before it’s saved', blurb: 'useOptimistic shows the change at once, and the server catches up',
        steps: [
          { t: 'learn', h: 'Waiting feels broken',
            md: 'A message that takes most of a second to appear feels like a missed press. An optimistic update shows the change at once, and lets the server catch up.\n\n`useOptimistic(messages, fn)` returns a list to draw and a function to add to it. While a form’s action is running, the list is the real one plus whatever was added. When the action finishes, React drops the additions and draws the real list again, which by then holds the saved message.\n\nSend one here. It appears straight away, marked as sending, and the mark goes once the server has it.',
            css: N3_CSS, code: N3_OPT_EX(false) },
          { t: 'choice', q: 'When does an optimistic addition go away?',
            opts: ['When the action finishes, and the real data is drawn again', 'After one second', 'When the visitor presses the button again', 'Never: it has to be removed by hand'], a: 0,
            why: 'It only lives as long as the action that added it. That’s why there’s nothing to tidy up, even when the server refuses.' },
          { t: 'learn', h: 'When the server says no',
            md: 'There’s nothing to undo when a save fails. The optimistic row was never in the real data, so when the function finishes without adding it, the row simply goes.\n\nWhat the visitor needs is the reason. This function returns one, and the component keeps it in ordinary state. Send something longer than 20 letters to see it.',
            css: N3_CSS, code: N3_OPT_EX(true) },
          { t: 'order', norun: true, q: 'Put the lines of the form’s action in order.',
            lines: ['async function submit(formData) {', '  const text = String(formData.get("text"));', '  addShown(text);', '  await send(formData);', '}'],
            why: 'Show it first, then wait for the server. With those two lines the other way round, nothing would show until the wait was over.' },
          { t: 'code', q: 'A new job takes a moment to save, and until then the list doesn’t change. In `List`, use `useOptimistic` to show it at once: add `{ id: "new", text, sending: true }` to the jobs, draw the list the hook gives you, and make the form’s action a function that adds the job to that list and then awaits `add`.',
            css: N3_CSS, starter: N3_JOBS(N3_JOBS_L0),
            must: [[/useOptimistic\s*\(/, 'Call `useOptimistic(jobs, …)` in `List`. It’s imported from `react`.']],
            flow: [{ dom: [{ sel: 'li', count: 1, msg: 'The list should start with one job.' }] }, { type: ['input[name="text"]', 'Call Sam'] },
              { click: 'form button', during: [{ sel: 'li', count: 2, msg: 'The new job should show at once, while the server is still saving it. Call the function that `useOptimistic` gave you before awaiting `add`, and draw the list it returned, not `jobs`.' }, { sel: 'li.sending', text: 'Call Sam', count: 1, msg: 'While it’s being saved, the new row should have `sending: true`, so that it’s drawn faded.' }] },
              { dom: [{ sel: 'li', count: 2, msg: 'Once saved, there should be two jobs.' }, { sel: 'li.sending', count: 0, msg: 'Once saved, no row should still be marked as sending.' }, { sel: 'li:last-child', text: 'Call Sam', msg: 'The saved job should read Call Sam.' }] }],
            nudge: 'Three changes: the hook, a small function for the form to call, and the list that’s drawn.',
            hint: '`const [shown, addShown] = useOptimistic(jobs, (all, text) => [...all, { id: "new", text: text, sending: true }]);`. Then `async function submit(formData) { addShown(String(formData.get("text"))); await add(formData); }`. Draw `shown.map(…)` and use `<form action={submit}>`.',
            sol: N3_JOBS(N3_JOBS_L1) },
          { t: 'code', q: 'The star takes a moment to change after it’s pressed. Make it change at once. `useOptimistic` can hold a single value as easily as a list: start it from `starred`, and when the button is pressed, set it to the opposite before awaiting `toggle`.',
            css: N3_CSS, starter: N3_STAR(N3_STAR0),
            must: [[/useOptimistic\s*\(/, 'Call `useOptimistic(starred, …)` in `Star`.']],
            flow: [{ dom: [{ sel: 'button', text: '☆ Star', msg: 'The film should start without a star.' }] },
              { click: 'button', during: [{ sel: 'button', text: '★ Starred', msg: 'The button should read ★ Starred the moment it’s pressed, before the server has answered. Draw the value from `useOptimistic`, not `starred`.' }] },
              { dom: [{ sel: 'button', text: '★ Starred', msg: 'Once the server has answered, the star should still be on.' }] },
              { click: 'button', during: [{ sel: 'button', text: '☆ Star', msg: 'Pressing again should take the star off at once.' }] },
              { dom: [{ sel: 'button', text: '☆ Star', msg: 'Once the server has answered, the star should be off.' }] }],
            nudge: 'The hook’s second argument decides the new value. Here the new value is simply whatever it’s handed.',
            hint: '`const [shown, setShown] = useOptimistic(starred, (now, next) => next);`. Then `async function press() { setShown(!starred); await toggle(); }`, `<form action={press}>`, and use `shown` in place of `starred` in the button.',
            sol: N3_STAR(N3_STAR1) }
        ]
      }
    ]
  },
  {
    id: 'n10', title: 'Signing in',
    lessons: [
      {
        id: 'n10l1', title: 'Cookies', blurb: 'A small note the browser sends back with every request',
        steps: [
          { t: 'learn', h: 'How a server remembers you',
            md: 'A web server forgets each visitor the moment it has answered. A cookie is the cure: a small named value that the server asks the browser to keep, and that the browser then sends back with every request to that site.\n\nIn Next.js, `cookies()` from `next/headers` gives you the ones that came with this request. It’s async, so it’s awaited. `get` returns an object with a `name` and a `value`, or `undefined` when there’s no such cookie.\n\nThis preview’s browser already holds a cookie called name.',
            cookies: { name: 'Sam' }, code: N3_CK_READ },
          { t: 'choice', q: 'There is no cookie called `theme`. What does `jar.get("theme")` return?',
            opts: ['`undefined`', 'An empty string', 'An object whose `value` is `null`', 'Nothing: it throws an error'], a: 0,
            why: 'That’s why the examples write `jar.get("theme")?.value`. The `?.` stops the read when there’s nothing there.' },
          { t: 'learn', h: 'Setting one',
            md: 'Cookies travel in the headers of the answer, and by the time a page is being drawn the headers have gone. So a page can read cookies, but only a Server Function or a Route Handler can `set` or `delete` one.\n\nAfter a Server Function changes a cookie, Next.js draws the page again with the new value, in the same round trip.',
            code: N3_CK_SET },
          { t: 'learn', h: 'Options that keep it safe',
            md: 'The third argument to `set` is where a cookie is made safe.\n\n`httpOnly` hides it from JavaScript in the page, so a script that shouldn’t be there can’t steal it. `secure` only sends it over HTTPS. `sameSite: "lax"` keeps it out of most requests started by other sites. `maxAge` is how long to keep it, in seconds. Without it, the cookie usually goes when the browser closes.\n\nA cookie that says who is signed in should always have the first three.',
            norun: true, code: `jar.set("session", token, {\n  httpOnly: true,\n  secure: true,\n  sameSite: "lax",\n  maxAge: 60 * 60 * 24 * 7,\n});` },
          { t: 'choice', q: 'Which option stops JavaScript in the page from reading a cookie?',
            opts: ['`httpOnly`', '`secure`', '`sameSite`', '`maxAge`'], a: 0,
            why: 'An `httpOnly` cookie still goes to the server with every request, but `document.cookie` in the browser can’t see it.' },
          { t: 'spot', q: 'Which line will Next.js refuse to run?',
            code: `import { cookies } from 'next/headers';\n\nexport default async function Home() {\n  const jar = await cookies();\n  const seen = jar.has("seen");\n  jar.set("seen", "yes");\n  return <h1>{seen ? "Hello again" : "Welcome"}</h1>;\n}`, a: 6,
            why: 'A page can read cookies, and `has` is a read. Setting one has to happen in a Server Function or a Route Handler.' },
          { t: 'code', q: 'Make the page remember a name. In `remember`, set a cookie called `name` to the name that was typed. In the page, read that cookie into `name`, so that the heading greets the visitor.',
            starter: N3_HELLO(`
`, `  const name = "";`, ``, ``),
            flow: [{ dom: [{ sel: 'h1', text: 'Hello, stranger', msg: 'With no cookie yet, the heading should read Hello, stranger.' }] }, { type: ['input[name="name"]', 'Sam'] }, { click: 'form button' },
              { cookie: ['name', 'Sam'], msg: 'After pressing Remember me, there should be a cookie called `name` holding Sam. In `remember`: `const jar = await cookies(); jar.set("name", name);`.' },
              { dom: [{ sel: 'h1', text: 'Hello, Sam', msg: 'The heading should now read Hello, Sam. In the page, read the cookie: `jar.get("name")?.value`.' }] }],
            nudge: 'One side writes the cookie and the other reads it. Both start by awaiting `cookies()`.',
            hint: 'In `remember`: `const jar = await cookies(); jar.set("name", name);`. In the page, replace the empty string: `const jar = await cookies(); const name = jar.get("name")?.value;`.',
            sol: N3_HELLO(N3_HELLO_SET, N3_HELLO_READ, ``, ``) },
          { t: 'code', q: 'This browser already has the `name` cookie. Finish `forget`, so that the Forget me button deletes it and the heading goes back to Hello, stranger.',
            cookies: { name: 'Sam' }, starter: N3_HELLO(N3_HELLO_SET, N3_HELLO_READ, N3_HELLO_F0, N3_HELLO_FORM),
            flow: [{ dom: [{ sel: 'h1', text: 'Hello, Sam', msg: 'The page should start by greeting Sam, from the cookie.' }] }, { click: '.forget', msg: 'Keep the Forget me button.' },
              { cookie: ['name', null], msg: 'After pressing Forget me, the `name` cookie should be gone. In `forget`: `const jar = await cookies(); jar.delete("name");`.' },
              { dom: [{ sel: 'h1', text: 'Hello, stranger', msg: 'With the cookie gone, the heading should read Hello, stranger.' }] }],
            nudge: 'The cookie jar has a method for this, and it works in the same places that `set` does.',
            hint: '`export async function forget() { const jar = await cookies(); jar.delete("name"); }`',
            sol: N3_HELLO(N3_HELLO_SET, N3_HELLO_READ, N3_HELLO_F1, N3_HELLO_FORM) }
        ]
      },
      {
        id: 'n10l2', title: 'Guarding a page', blurb: 'Check who is asking, in the page and in every function',
        steps: [
          { t: 'learn', h: 'A session',
            md: 'Signing in comes down to this: check who someone is once, then set a cookie that says so. That cookie is called a session. A page for members reads it, and sends anyone without one to the sign-in page with `redirect`.\n\nThese lessons take two shortcuts, and it’s as well to know them. The sign-in asks for a name and no password. And the cookie holds the name as plain text, which a visitor could edit. A real app keeps a signed or encrypted token there, made by a library, so that it can’t be forged. The Next.js docs list several.',
            path: '/members', code: N3_GUARD_EX },
          { t: 'choice', q: 'A site hides the link to its members’ page from visitors who aren’t signed in. Is the page protected?',
            opts: ['No: anyone can type the address, so the page has to check for itself', 'Yes: a page with no link to it can’t be reached', 'Yes, as long as the link is hidden on the server', 'Only if the page is left out of the menu as well'], a: 0,
            why: 'Hiding a link is a courtesy, not a lock. The check belongs where the data is read.' },
          { t: 'learn', h: 'One place for the check',
            md: 'Every page for members needs the same few lines, and so does every Server Function that changes their data. A Server Function is a public door, as Level 2 said: hiding its form doesn’t stop anyone calling it.\n\nSo the check goes in one helper. `getUser` returns the name, or sends the visitor away. A `redirect` inside it works from a page and from a Server Function alike.',
            norun: true, code: N3_SESSION(N3_USER) + `\n// in a page, or at the top of a Server Function\nconst name = await getUser();` },
          { t: 'blank', q: 'Finish the helper', code: `export async function getUser() {\n  const jar = await ___();\n  const name = jar.get("session")?.value;\n  if (!name) ___("/login");\n  return name;\n}`, gaps: ['cookies', 'redirect'],
            opts: ['cookies', 'redirect', 'headers', 'notFound'],
            why: 'Read the cookie, and send anyone without one to sign in. `notFound` would show a 404, which hides the page but offers no way in.' },
          { t: 'learn', h: 'An early check: proxy.js',
            md: 'A file called `proxy.js`, beside the `app` folder, runs before a request reaches any page. It’s a good place to turn strangers away from a whole section at once. It exports a function called `proxy`, and a `matcher` that says which addresses it covers. Until Next.js 16 the file was called `middleware.js`.\n\nIt’s a first filter and no more. It only looks at whether a cookie is there, so the pages and functions behind it still call `getUser` for themselves.\n\nTry both links. Neither page has a check of its own, and neither can be reached.',
            code: N3_PROXY_EX },
          { t: 'choice', q: 'An app has a `proxy.js` that redirects visitors with no session cookie. What should its Server Functions do?',
            opts: ['Still check who is asking, every time', 'Nothing more: the proxy has already checked', 'Check only when their form is on a public page', 'Check once, when the app starts'], a: 0,
            why: 'The proxy is a quick look at the door. The check that counts is the one beside the data, because that’s the one nobody can walk round.' },
          { t: 'code', q: 'Anyone can open the members’ page. Finish `getUser` in `lib/session.js`: read the `session` cookie, send a visitor without one to `/login`, and return the name. Then use it in the page to fill in `name`.',
            starter: N3_MEM(`
`, `  const name = "";`),
            flow: [{ go: '/members' }, { url: '/login', msg: 'Opening /members without signing in should lead to /login. In `getUser`, call `redirect("/login")` when there’s no `session` cookie, and call `getUser()` from the page.' },
              { type: ['input[name="name"]', 'Sam'] }, { click: 'form button' }, { url: '/members', msg: 'After signing in, the visitor should land on /members.' },
              { dom: [{ sel: 'h1', text: 'Welcome, Sam', msg: 'The members’ page should greet the visitor: Welcome, Sam. In the page: `const name = await getUser();`.' }] }],
            nudge: 'The helper does the reading and the turning away. The page only has to ask it who is there.',
            hint: 'In `getUser`: `const jar = await cookies(); const name = jar.get("session")?.value; if (!name) redirect("/login"); return name;`. In the page: `const name = await getUser();`.',
            sol: N3_MEM(N3_USER, `  const name = await getUser();`) },
          { t: 'code', q: 'Anyone may read this board, but only members should post, and each post should carry its writer’s name. At the moment `addPost` signs everything Somebody. Make it ask `getUser()` who is posting. A stranger will be sent to sign in, and nothing will be added.',
            starter: N3_BOARD(`  const by = "Somebody";`),
            flow: [{ dom: [{ sel: 'li', count: 1, msg: 'The board should start with Ann’s post.' }] }, { type: ['input[name="text"]', 'Hi'] }, { click: 'main > form button' },
              { url: '/login', msg: 'A stranger who presses Post should be sent to /login. Call `getUser()` at the top of `addPost`, before anything is added.' }, { go: '/' },
              { dom: [{ sel: 'li', count: 1, msg: 'Nothing should have been added by the stranger. `getUser()` has to come before the `push`.' }] },
              { go: '/login' }, { type: ['input[name="name"]', 'Sam'] }, { click: 'form button' }, { url: '/', msg: 'After signing in, the visitor should be back on the board.' },
              { type: ['input[name="text"]', 'Hi'] }, { click: 'main > form button' },
              { dom: [{ sel: 'li', count: 2, msg: 'Once signed in, Sam’s post should be added.' }, { sel: 'li:last-child', text: 'Sam: Hi', msg: 'The post should be signed with the name from the session: Sam: Hi.' }] }],
            nudge: 'The function is the door that needs the lock. The helper from the last task is the lock.',
            hint: 'Replace the first line of `addPost` with `const by = await getUser();`. The helper redirects a stranger, which stops the function before it reaches `push`.',
            sol: N3_BOARD(`  const by = await getUser();`) }
        ]
      },
      {
        id: 'n10l3', title: 'Build: a members’ area', blurb: 'Three stages: sign in, keep strangers out, sign out', build: true,
        steps: [
          { t: 'learn', h: 'A club with a door',
            md: 'This build puts the unit together: a sign-in form that explains itself, a page that only members can open, and a way out again.\n\nThe club’s code is kept in a setting, `process.env.CLUB_CODE`, as Level 2 did with secrets. In this practice app it is maple. A real app would check a password against a scrambled copy in its database, and would never keep one as plain text.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Finish `signIn`. With no name, return `Type your name.` If the code isn’t `process.env.CLUB_CODE`, return `That code is wrong.` Otherwise set a cookie called `session` to the name, with `httpOnly: true`, and redirect to `/members`.',
            css: N3_CSS, env: { CLUB_CODE: 'maple' }, starter: N3_M0,
            must: [[/httpOnly\s*:\s*true/, 'Set the cookie with `{ httpOnly: true }`, so that scripts in the page can’t read it.']],
            flow: [{ go: '/login' }, { click: 'form button' }, { dom: [{ sel: '.error', text: 'Type your name.', msg: 'Signing in with no name should show Type your name.' }] },
              { type: ['input[name="name"]', 'Sam'] }, { type: ['input[name="code"]', 'oak'] }, { click: 'form button' },
              { dom: [{ sel: '.error', text: 'That code is wrong.', msg: 'The wrong code should show That code is wrong. Compare it with `process.env.CLUB_CODE`.' }] }, { cookie: ['session', null], msg: 'The wrong code shouldn’t set a cookie.' }].concat(N3_SIGNIN,
              [{ cookie: ['session', 'Sam'], msg: 'The right code should set a cookie called `session` holding the name: `jar.set("session", name, { httpOnly: true })`.' }, { url: '/members', msg: 'After signing in, redirect to /members.' }]),
            nudge: 'Two refusals come first, each a `return` with its message. What’s left only runs for someone who got both right.',
            hint: '`if (!name) return "Type your name.";` then `if (code !== process.env.CLUB_CODE) return "That code is wrong.";` then `const jar = await cookies(); jar.set("session", name, { httpOnly: true }); redirect("/members");`.',
            sol: N3_M1 },
          { t: 'code', carry: true, q: 'Stage 2. Keep strangers out. Finish `getUser` in `lib/session.js`, so that it returns the name from the `session` cookie, or redirects to `/login`. Use it in the members’ page, and change the heading to greet the member: Hello, Sam.',
            css: N3_CSS, env: { CLUB_CODE: 'maple' }, starter: N3_M1 + `\n`,
            flow: [{ go: '/members' }, { url: '/login', msg: 'Opening /members without signing in should lead to /login. The page needs to call `getUser()`, and `getUser` needs to redirect when there’s no cookie.' }].concat(N3_SIGNIN,
              [{ url: '/members', msg: 'Signing in should still lead to /members.' }, { dom: [{ sel: 'h1', text: 'Hello, Sam', msg: 'The heading should greet the member: Hello, Sam.' }, { sel: 'li', count: 1, msg: 'Keep the list of notes.' }] }]),
            nudge: 'The helper is the same one as in the last lesson, and the page has to call it before it draws anything.',
            hint: 'In `getUser`: `const jar = await cookies(); const name = jar.get("session")?.value; if (!name) redirect("/login"); return name;`. In the page, import it from `@/lib/session`, add `const name = await getUser();`, and write `<h1>Hello, {name}</h1>`.',
            sol: N3_M2 },
          { t: 'code', carry: true, q: 'Stage 3. A way out, and a second lock. Add a Server Function called `signOut` that deletes the cookie and redirects to `/login`, and a form on the members’ page with a Sign out button. Then add a file at the bottom, starting with the comment `// proxy.js`, that sends anyone without a `session` cookie to `/login` for every address under `/members`. The rules page has no check of its own.',
            css: N3_CSS, env: { CLUB_CODE: 'maple' }, starter: N3_M2 + `\n`,
            must: [[/\/\/\s*proxy\.js/, 'Add the new file at the bottom, starting with the comment `// proxy.js`.']],
            flow: [{ go: '/login' }].concat(N3_SIGNIN, [{ url: '/members', msg: 'Signing in should still lead to /members.' }, { go: '/members/rules' }, { dom: [{ sel: 'h1', text: 'Club rules', msg: 'A signed-in member should be able to read the rules.' }] }, { go: '/members' },
              { click: 'main form button', msg: 'The members’ page needs a form with a Sign out button.' }, { cookie: ['session', null], msg: 'Pressing Sign out should delete the `session` cookie.' }, { url: '/login', msg: 'After signing out, redirect to /login.' },
              { go: '/members/rules' }, { url: '/login', msg: 'Once signed out, /members/rules should lead to /login too. That’s the proxy’s job: `matcher: "/members/:path*"`, and a redirect when `request.cookies.has("session")` is false.' }]),
            nudge: 'Signing out is `forget` from the cookies lesson with a redirect on the end. The proxy is the one from the last lesson, word for word.',
            hint: 'In `actions.js`: `export async function signOut() { const jar = await cookies(); jar.delete("session"); redirect("/login"); }`. On the page: `<form action={signOut}><button>Sign out</button></form>`. Then `// proxy.js`, with `import { NextResponse } from \'next/server\';`, `export function proxy(request) { if (!request.cookies.has("session")) { return NextResponse.redirect(new URL("/login", request.url)); } }` and `export const config = { matcher: "/members/:path*" };`.',
            sol: N3_M3,
            why: 'A way in that explains itself, a page that checks, a way out, and a filter in front of the whole section. Swap the plain cookie for a signed token from a library, and the code for real passwords, and this is how sign-in works on a real site.' }
        ]
      }
    ]
  }
);
