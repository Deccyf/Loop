/* Next.js, Level 5, Expert (units n17 to n20): safe on the server (what a Client Component's props send to the browser, server-only,
   Server Functions that check every value and who owns what they touch); an API that other programs can use (201 with a Location, 204,
   the 405 and OPTIONS that Next.js writes for you, bad JSON, 422 with field errors, only the fields you allow, API keys); found and shared
   (robots.js, sitemap.js, Open Graph and metadataBase, and metadata that's replaced rather than merged); ready for real visitors
   (next/image with its size, alt text, fill, remote patterns in next.config.js and preload; a not-found page for each section;
   generateStaticParams with dynamicParams; settings from the environment).
   The practice engine gained what this level needs: the props each Client Component is sent (a step's `show: 'payload'` lists them, and
   the check `payload` looks in them), `import "server-only"` refused anywhere a Client Component reaches it, robots.txt and sitemap.xml
   written as Next.js 16 writes them, the head's tags from merged metadata (`show: 'head'`, and the check `head`), next/image as an <img>
   with Next's own errors and next.config.js, a not-found.js in any folder, dynamicParams, automatic HEAD and OPTIONS, an empty 405, and
   `api` checks with headers, raw bodies, `text` and `header`. A route's own address shows its answer as text, as a browser would.
   Facts checked against the documentation that ships with Next.js 16.5.1 (node_modules/next/dist/docs) and against its source, on
   9 December 2026: Data Security, server-only, Route Handlers (automatic OPTIONS and 405), robots.js and sitemap.js, generateMetadata
   (metadataBase, openGraph, merging), Image (preload, which replaced priority in Next.js 16; remotePatterns), not-found.js, dynamicParams
   (not available with Cache Components). */
var N5_CSS = '.note{min-height:1em;margin:6px 0;font-size:14px}.card{border:1px solid #bbb;border-radius:8px;padding:6px 10px}li form{display:inline;margin-left:8px}label{margin-right:6px}input{max-width:9em}';
var N5_ROOT = `// app/layout.js
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`;
/* n17l1: what the browser is sent */
var N5_MEM = (only) => `// lib/members.js
` + (only ? `import "server-only";

` : ``) + `export async function getMember(id) {
  return {
    id,
    name: "Ann Lee",
    email: "ann@example.com",
    phone: "07700 900123",
    joined: 2021,
  };
}
`;
var N5_BADGE = (props, show) => `
// app/badge.js
"use client";
import { useState } from 'react';

export default function Badge(` + props + `) {
  const [big, setBig] = useState(false);
  return (
    <p onClick={() => setBig(!big)}
      style={{ fontSize: big ? 24 : 16 }}>
      ` + show + `
    </p>
  );
}

// app/page.js
import Badge from './badge';
import { getMember } from '@/lib/members';

export default async function Page() {
  const member = await getMember(1);
  return (
    <main>
      <h1>Members</h1>
`;
var N5_LEAK = N5_MEM(false) + N5_BADGE('{ member }', '{member.name}, since {member.joined}') + `      <Badge member={member} />
    </main>
  );
}`;
var N5_DTO = N5_MEM(false) + N5_BADGE('{ name, joined }', '{name}, since {joined}') + `      <Badge name={member.name}
        joined={member.joined} />
    </main>
  );
}`;
var N5_POISON = N5_MEM(true) + `
// app/badge.js
"use client";
import { useState, useEffect } from 'react';
import { getMember } from '@/lib/members';

export default function Badge() {
  const [m, setM] = useState(null);
  useEffect(() => {
    getMember(1).then(setM);
  }, []);
  return <p>{m ? m.name : "…"}</p>;
}

// app/page.js
import Badge from './badge';

export default function Page() {
  return <Badge />;
}`;
var N5_PROFILE = (only, props, use, pass) => `// lib/members.js
` + (only ? `import "server-only";

` : ``) + `export async function getMember(id) {
  return {
    id,
    name: "Ann Lee",
    town: "York",
    email: "ann@example.com",
    hash: "$2b$10$x9QfLk2",
  };
}

// app/card.js
"use client";
import { useState } from 'react';

export default function Card(` + props + `) {
  const [waved, setWaved] = useState(false);
  return (
    <div className="card">
      <h2>{` + use + `name}</h2>
      <p>{` + use + `town}</p>
      <button onClick={() => setWaved(true)}>
        {waved ? "Waved" : "Wave"}
      </button>
    </div>
  );
}

// app/page.js
import Card from './card';
import { getMember } from '@/lib/members';

export default async function Page() {
  const member = await getMember(7);
  return (
    <main>
` + pass + `    </main>
  );
}`;
var N5_PROFILE0 = N5_PROFILE(false, '{ member }', 'member.', `      <Card member={member} />
`);
var N5_PROFILE1 = N5_PROFILE(true, '{ name, town }', '', `      <Card name={member.name}
        town={member.town} />
`);
/* n17l2: every field, every time */
var N5_NOTES = `// lib/notes.js
import "server-only";

export const notes = [
  { id: 1, by: "Sam", text: "Buy stamps" },
  { id: 2, by: "Ann", text: "Call the bank" },
  { id: 3, by: "Sam", text: "Fix the bike" },
];
`;
var N5_NOTE_HEAD = `
// app/page.js
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { notes } from '@/lib/notes';
`;
var N5_REMOVE0 = `
async function remove(formData) {
  "use server";
  const id = Number(formData.get("id"));
  const at = notes.findIndex((n) => n.id === id);
  if (at >= 0) notes.splice(at, 1);
  revalidatePath("/");
}
`;
var N5_REMOVE1 = `
async function remove(formData) {
  "use server";
  const jar = await cookies();
  const me = jar.get("session")?.value;
  const id = Number(formData.get("id"));
  const note = notes.find((n) => n.id === id);
  if (!note || note.by !== me) return;
  notes.splice(notes.indexOf(note), 1);
  revalidatePath("/");
}
`;
var N5_ME = `  const jar = await cookies();
  const me = jar.get("session")?.value;
`;
var N5_PLAY = (fn) => N5_NOTES + N5_NOTE_HEAD + fn + `
export default async function Page() {
` + N5_ME + `  return (
    <main>
      <p>Signed in as {me}</p>
      <ul>
        {notes.map((n) => (
          <li key={n.id}>{n.text}, by {n.by}</li>
        ))}
      </ul>
      <form action={remove}>
        <label htmlFor="id">
          Note to remove
        </label>
        <input id="id" name="id"
          defaultValue="1" />
        <button>Remove</button>
      </form>
    </main>
  );
}`;
var N5_OWNED = (fn) => N5_NOTES + N5_NOTE_HEAD + fn + `
export default async function Page() {
` + N5_ME + `  return (
    <ul>
      {notes.map((n) => (
        <li key={n.id}>
          {n.text}, by {n.by}
          {n.by === me && (
            <form action={remove}>
              <input type="hidden" name="id"
                defaultValue={n.id} />
              <button>Remove</button>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}`;
var N5_REMOVE_BAD = `
async function remove(formData) {
  "use server";
  const id = Number(formData.get("id"));
  const at = notes.findIndex((n) => n.id === id);
  notes.splice(at, 1);
  revalidatePath("/");
}
`;
var N5_ORDER = (check) => `// lib/basket.js
import "server-only";

export const basket = [];

// app/actions.js
"use server";
import { revalidatePath } from 'next/cache';
import { basket } from '@/lib/basket';

export async function order(prev, formData) {
  const qty = Number(formData.get("qty"));
` + check + `  basket.push(qty);
  revalidatePath("/");
  return "Added " + qty + ".";
}

// app/order.js
"use client";
import { useActionState } from 'react';
import { order } from '@/app/actions';

export default function Order() {
  const [note, formAction] =
    useActionState(order, "");
  return (
    <form action={formAction}>
      <label htmlFor="qty">Boxes of tea</label>
      <input id="qty" name="qty" />
      <button>Add</button>
      <p className="note">{note}</p>
    </form>
  );
}

// app/page.js
import Order from './order';
import { basket } from '@/lib/basket';

export default function Page() {
  const total = basket.reduce(
    (a, b) => a + b, 0);
  return (
    <main>
      <p className="total">{total} boxes</p>
      <Order />
    </main>
  );
}`;
var N5_ORDER_CHECK = `  if (!Number.isInteger(qty) ||
    qty < 1 || qty > 10) {
    return "Choose between 1 and 10.";
  }
`;
var N5_ORDER_EX = N5_ORDER(`  if (!Number.isInteger(qty) || qty < 1) {
    return "Choose a whole number.";
  }
`);
/* n17l3: a kit cupboard */
var N5_KIT = (only) => `// lib/kit.js
` + (only ? `import "server-only";

` : ``) + `export const ITEMS = ["Ball", "Bibs", "Cones"];
export const loans = [
  { id: 1, item: "Ball", qty: 2, by: "Sam",
    email: "sam@club.example" },
  { id: 2, item: "Bibs", qty: 10, by: "Ann",
    email: "ann@club.example" },
];
let last = 2;
export const nextId = () => ++last;
`;
var N5_BORROW0 = `export async function borrow(prev, formData) {
` + N5_ME + `  const item = String(formData.get("item"));
  const qty = Number(formData.get("qty"));
  loans.push({ id: nextId(), item, qty,
    by: me });
  revalidatePath("/");
  return "Borrowed " + qty + " × " + item + ".";
}
`;
var N5_BORROW1 = `export async function borrow(prev, formData) {
` + N5_ME + `  if (!me) return "Sign in first.";
  const item = String(formData.get("item"));
  const qty = Number(formData.get("qty"));
  if (!ITEMS.includes(item)) {
    return "Choose something from the cupboard.";
  }
  if (!Number.isInteger(qty) ||
    qty < 1 || qty > 5) {
    return "Borrow between 1 and 5.";
  }
  loans.push({ id: nextId(), item, qty,
    by: me });
  revalidatePath("/");
  return "Borrowed " + qty + " × " + item + ".";
}
`;
var N5_GIVEBACK = `
export async function giveBack(formData) {
` + N5_ME + `  const id = Number(formData.get("id"));
  const loan = loans.find((l) => l.id === id);
  if (!loan || loan.by !== me) return;
  loans.splice(loans.indexOf(loan), 1);
  revalidatePath("/");
}
`;
var N5_KIT_ACTIONS = (borrow, back) => `
// app/actions.js
"use server";
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { ITEMS, loans, nextId } from '@/lib/kit';

` + borrow + back;
var N5_KIT_BORROW = `
// app/borrow.js
"use client";
import { useActionState } from 'react';
import { borrow } from '@/app/actions';

export default function Borrow({ items }) {
  const [note, formAction] =
    useActionState(borrow, "");
  return (
    <form action={formAction}>
      <label htmlFor="item">Item</label>
      <input id="item" name="item"
        list="items" />
      <datalist id="items">
        {items.map((i) => (
          <option key={i} value={i} />
        ))}
      </datalist>
      <label htmlFor="qty">How many</label>
      <input id="qty" name="qty" />
      <button>Borrow</button>
      <p className="note">{note}</p>
    </form>
  );
}
`;
var N5_KIT_LIST = (props, mine, extra, imp) => `
// app/list.js
"use client";
import { useState } from 'react';
` + imp + `
export default function LoanList(` + props + `) {
  const [only, setOnly] = useState(false);
  const shown = only
    ? loans.filter((l) => ` + mine + `) : loans;
  return (
    <div>
      <label>
        <input type="checkbox" checked={only}
          onChange={(e) =>
            setOnly(e.target.checked)} />
        Only mine
      </label>
      <ul>
        {shown.map((l) => (
          <li key={l.id}>
            {l.qty} × {l.item}
` + extra + `          </li>
        ))}
      </ul>
    </div>
  );
}
`;
var N5_KIT_RETURN = `            {l.mine && (
              <form action={giveBack}>
                <input type="hidden" name="id"
                  defaultValue={l.id} />
                <button>Return</button>
              </form>
            )}
`;
var N5_KIT_PAGE = (rows, pass) => `
// app/page.js
import { cookies } from 'next/headers';
import LoanList from './list';
import Borrow from './borrow';
import { ITEMS, loans } from '@/lib/kit';

export default async function Page() {
` + N5_ME + rows + `  return (
    <main>
      <h1>Kit cupboard</h1>
      <LoanList ` + pass + ` />
      <Borrow items={ITEMS} />
    </main>
  );
}`;
var N5_ROWS = `  const rows = loans.map((l) => ({
    id: l.id, item: l.item, qty: l.qty,
    mine: l.by === me,
  }));
`;
var N5_KIT0 = N5_KIT(false) + N5_KIT_ACTIONS(N5_BORROW0, '') + N5_KIT_BORROW + N5_KIT_LIST('{ loans, me }', 'l.by === me', '', '') + N5_KIT_PAGE('', 'loans={loans} me={me}');
var N5_KIT1 = N5_KIT(true) + N5_KIT_ACTIONS(N5_BORROW0, '') + N5_KIT_BORROW + N5_KIT_LIST('{ loans }', 'l.mine', '', '') + N5_KIT_PAGE(N5_ROWS, 'loans={rows}');
var N5_KIT2 = N5_KIT(true) + N5_KIT_ACTIONS(N5_BORROW1, '') + N5_KIT_BORROW + N5_KIT_LIST('{ loans }', 'l.mine', '', '') + N5_KIT_PAGE(N5_ROWS, 'loans={rows}');
var N5_KIT3 = N5_KIT(true) + N5_KIT_ACTIONS(N5_BORROW1, N5_GIVEBACK) + N5_KIT_BORROW + N5_KIT_LIST('{ loans }', 'l.mine', N5_KIT_RETURN, `import { giveBack } from '@/app/actions';
`) + N5_KIT_PAGE(N5_ROWS, 'loans={rows}');

COURSE_NEXT.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'n17', title: 'Safe on the server',
    lessons: [
      {
        id: 'n17l1', title: 'What the browser is sent', blurb: 'Props for Client Components travel with the page; send only what they need',
        steps: [
          { t: 'learn', h: 'Shown isn’t the same as sent', show: 'payload',
            md: 'A Server Component can read anything: a database, a secret. A Client Component runs in the browser, so whatever a Server Component hands it as props is sent to the browser too, as data that travels with the page.\n\nThe badge shows only a name and a year, but it was handed the whole record. The preview’s console lists what was sent: the email address and the phone number went with it. On a real site they’d be in the page for anyone who looked at its source.',
            code: N5_LEAK },
          { t: 'choice', q: 'A Server Component passes `user` to a Client Component that only shows `user.name`. What reaches the browser?',
            opts: ['The whole `user` object, every field of it', 'Only `user.name`, since that’s all it shows', 'Nothing: props stay on the server', 'Only the fields that hold text, not numbers'], a: 0,
            why: 'The browser needs the props to draw the component, and it can’t know which fields the code will read, so all of them are sent.' },
          { t: 'learn', h: 'Send only what’s needed', show: 'payload',
            md: 'Hand the Client Component the values it uses, and nothing else. Here the page sends a name and a year. The Next.js docs call a small object made for this purpose a Data Transfer Object: it’s worked out on the server, with only the fields the browser needs.\n\nThe console now lists two harmless values.',
            code: N5_DTO },
          { t: 'learn', h: 'A file that must stay on the server', oops: true,
            md: 'A module can say that it must never reach the browser: `import "server-only";` as its first line. If a Client Component imports it, directly or through another file, the build stops before anything is shipped.\n\nHere the badge imports the members file itself, to fetch the member in the browser, and Next.js refuses. Put the line in every file that reads a database or a secret.',
            code: N5_POISON },
          { t: 'blank', q: 'Keep this file out of the browser, whoever imports it', code: `import "___";\n\nexport async function getSecret() {\n  return process.env.API_KEY;\n}`, gaps: ['server-only'],
            opts: ['server-only', 'use server', 'use client', 'next/server'],
            why: '`server-only` stops the build if browser code imports the file. `"use server"` does the opposite of what’s wanted: it marks functions that the browser is allowed to call.' },
          { t: 'learn', h: 'Settings, and what Next.js refuses',
            md: 'Level 2’s rule still holds: only environment variables named `NEXT_PUBLIC_…` are built into the browser’s code. But a secret that a Server Component reads and passes on as a prop is sent all the same. The name of a variable protects nothing once its value is in a prop.\n\nNext.js does refuse some things outright. A function, unless it’s a Server Function, and an object made from a class can’t be passed to a Client Component: only plain data can, and only the data you choose.' },
          { t: 'choice', q: 'A Server Component reads `process.env.PAY_KEY` and passes it to a Client Component as a prop. Is the key safe?',
            opts: ['No: it’s sent to the browser with the other props', 'Yes: it isn’t named `NEXT_PUBLIC_…`, so it stays hidden', 'Yes: Next.js removes secrets from props on its own', 'Only if the Client Component never shows it'], a: 0,
            why: 'The `NEXT_PUBLIC_` rule is about the browser’s own code reading the variable. A value you hand over yourself goes wherever you send it.' },
          { t: 'code', q: 'The profile page hands the whole member record to `Card`, email and password hash included, and `lib/members.js` doesn’t say it must stay on the server. Make `lib/members.js` server-only, and give `Card` only what it shows: `name` and `town`.',
            css: N5_CSS, show: 'payload',
            starter: N5_PROFILE0,
            flow: [{ dom: [{ sel: 'h2', text: 'Ann Lee', msg: 'The card should still show the name, Ann Lee.' }, { sel: '.card p', text: 'York', msg: 'The card should still show the town, York.' }] },
              { payload: /ann@example|\$2b\$|"email"|"hash"/, none: true, msg: 'The email address or the password hash is still being sent to the browser. Pass `Card` the name and the town only: `<Card name={member.name} town={member.town} />`.' },
              { payload: /"name":"Ann Lee"/, msg: '`Card` should still be sent the name, as a prop of its own.' },
              { click: 'button' }, { dom: [{ sel: 'button', text: 'Waved', msg: 'The Wave button should still work.' }] }],
            must: [[/import\s+["']server-only["']/, 'Make `lib/members.js` server-only: `import "server-only";` as its first line.']],
            nudge: 'Two files change: the data file says where it belongs, and `Card` asks for two strings instead of a whole record.',
            hint: 'Put `import "server-only";` at the top of `lib/members.js`. Write `Card({ name, town })`, with `{name}` and `{town}` inside it, and in the page `<Card name={member.name} town={member.town} />`.',
            sol: N5_PROFILE1 }
        ]
      },
      {
        id: 'n17l2', title: 'Every value, every time', blurb: 'A form can send anything: check each value, and who owns what it touches',
        steps: [
          { t: 'learn', h: 'The form isn’t the only way in', cookies: { session: 'Sam' },
            md: 'Anyone can call a Server Function with any values at all. The form on the page is only the polite way to call it: a hidden field can be changed in the browser’s developer tools, and the request can be sent by hand.\n\nHere the id is in an ordinary box, so you can play the part of someone up to no good. Sam is signed in. Type 2, the number of Ann’s note, and press Remove.',
            code: N5_PLAY(N5_REMOVE0) },
          { t: 'choice', q: 'Sam’s page only shows Remove beside Sam’s own notes. Is Ann’s note safe?',
            opts: ['No: anyone can send any id to the Server Function', 'Yes: there’s no button beside Ann’s note', 'Yes: visitors can’t change hidden fields', 'Only if note ids are long random numbers'], a: 0,
            why: 'The page decides which buttons to show; the function decides what happens. Hiding a button protects nothing if the function trusts what it’s sent.' },
          { t: 'learn', h: 'Check who owns it', cookies: { session: 'Sam' },
            md: 'The function has to ask its own questions, every time: who is calling, does the note exist, and is it theirs? Only then does it change anything. The Next.js docs name the mistake this prevents an insecure direct object reference: acting on whatever id arrives.\n\nTry 2 again. Nothing happens to Ann’s note. Then try 1.',
            code: N5_PLAY(N5_REMOVE1) },
          { t: 'learn', h: 'Every value is text, or missing', css: N5_CSS,
            md: '`formData.get` gives back text, or `null` when the field wasn’t sent at all. A box marked `type="number"` or `min="1"` only asks the browser to help; the function still has to turn the text into a number and check it.\n\n`Number("2.5")` is 2.5, `Number("abc")` is `NaN`, and `Number("")` is 0. `Number.isInteger` is false for all but whole numbers, `NaN` included. Try -3, 2.5 and abc.',
            code: N5_ORDER_EX },
          { t: 'blank', q: 'Refuse anything that isn’t a whole number', code: `const qty = Number(formData.get("qty"));\nif (!Number.___(qty) || qty < 1) {\n  return "Choose a whole number.";\n}`, gaps: ['isInteger'],
            opts: ['isInteger', 'isNaN', 'parseInt', 'isFinite'],
            why: '`Number.isInteger` is false for 2.5, for `NaN` and for anything that isn’t a number, so one test turns all of them away.' },
          { t: 'learn', h: 'What a function gives back is sent too',
            md: 'A Server Function’s return value travels to the browser, just like a Client Component’s props. Returning the updated database row, with its password hash or its private notes, sends all of it.\n\nReturn what the page needs: a message, or `{ ok: true }`. The page can fetch anything else it needs through a Server Component.',
            norun: true, code: `// app/actions.js
"use server";

export async function rename(prev, formData) {
  const me = await getUser();
  if (!me) return { error: "Sign in first." };
  await db.user.update(me.id, {
    name: String(formData.get("name")),
  });
  return { ok: true };
}` },
          { t: 'choice', q: 'A Server Function updates a member and returns the updated row, password hash included. What’s wrong?',
            opts: ['What it returns is sent to the browser, hash and all', 'Server Functions aren’t allowed to return objects', 'The page won’t update unless it returns nothing', 'Nothing: the form never shows the hash'], a: 0,
            why: 'Return values are serialised and sent back to the browser, which is how `useActionState` gets them. Send back the least that will do.' },
          { t: 'code', q: 'Each Remove button sends its note’s id in a hidden field, and `remove` trusts it, so Sam can delete Ann’s note by changing the field. It also removes the last note when the id matches nothing. Make `remove` read who’s signed in from the `session` cookie, and change nothing unless the note exists and is theirs.',
            css: N5_CSS, cookies: { session: 'Sam' },
            starter: N5_OWNED(N5_REMOVE_BAD),
            flow: [{ type: ['li input[name=id]', '2'] }, { click: 'li button' },
              { dom: [{ sel: 'li', text: /^Call the bank/, msg: 'Sam changed the hidden id to 2, Ann’s note, and it was removed. Look the note up, and return without changing anything unless `note.by === me`.' }, { sel: 'li', count: 3, msg: 'Changing the id to someone else’s note should remove nothing.' }] },
              { type: ['li input[name=id]', '99'] }, { click: 'li button' },
              { dom: [{ sel: 'li', count: 3, msg: 'An id that matches no note removed one anyway: `findIndex` gives -1, and `splice(-1, 1)` removes the last. Check that the note exists first.' }] },
              { type: ['li input[name=id]', '1'] }, { click: 'li button' },
              { dom: [{ sel: 'li', text: /^Buy stamps/, count: 0, msg: 'Sam removing Sam’s own note should still work.' }, { sel: 'li', count: 2, msg: 'Removing one of Sam’s notes should leave two.' }] }],
            must: [[/cookies\s*\(\s*\)/, 'Read who is calling inside `remove`, from the cookie: `const jar = await cookies();`.']],
            nudge: 'The page has already worked out who `me` is, but that was a different request. The function has to ask again.',
            hint: 'In `remove`: `const jar = await cookies(); const me = jar.get("session")?.value;`, then `const note = notes.find((n) => n.id === id); if (!note || note.by !== me) return;` and `notes.splice(notes.indexOf(note), 1);`.',
            sol: N5_OWNED(N5_REMOVE1) },
          { t: 'code', q: 'The order form takes -3, 2.5, abc and 500 boxes without complaint. In `order`, refuse anything but a whole number from 1 to 10, returning `Choose between 1 and 10.` and adding nothing. A good number is added as before.',
            css: N5_CSS,
            starter: N5_ORDER(''),
            flow: [{ type: ['#qty', '-3'] }, { click: 'button' },
              { dom: [{ sel: '.note', text: 'Choose between 1 and 10.', msg: '-3 boxes should be refused with Choose between 1 and 10.' }, { sel: '.total', text: '0 boxes', msg: 'A refused order shouldn’t add anything to the basket.' }] },
              { type: ['#qty', '2.5'] }, { click: 'button' },
              { dom: [{ sel: '.note', text: 'Choose between 1 and 10.', msg: '2.5 boxes should be refused: use `Number.isInteger`.' }] },
              { type: ['#qty', 'abc'] }, { click: 'button' },
              { dom: [{ sel: '.note', text: 'Choose between 1 and 10.', msg: 'abc should be refused: `Number("abc")` is `NaN`, which isn’t a whole number.' }] },
              { type: ['#qty', '500'] }, { click: 'button' },
              { dom: [{ sel: '.note', text: 'Choose between 1 and 10.', msg: '500 boxes should be refused: the most is 10.' }, { sel: '.total', text: '0 boxes', msg: 'None of the refused orders should have reached the basket.' }] },
              { type: ['#qty', '3'] }, { click: 'button' },
              { dom: [{ sel: '.note', text: 'Added 3.', msg: '3 boxes should be added, with Added 3.' }, { sel: '.total', text: '3 boxes', msg: 'After a good order the basket should hold 3 boxes.' }] }],
            nudge: 'One `if`, before anything changes, that returns the message for anything outside the rules.',
            hint: 'After the `qty` line: `if (!Number.isInteger(qty) || qty < 1 || qty > 10) { return "Choose between 1 and 10."; }`.',
            sol: N5_ORDER(N5_ORDER_CHECK) }
        ]
      },
      {
        id: 'n17l3', title: 'Build: a kit cupboard, done safely', blurb: 'Three stages: only what the page needs, borrowing with checks, and returns that check the owner', build: true,
        steps: [
          { t: 'learn', h: 'A cupboard with a lock',
            md: 'A club lends out its kit: balls, bibs and cones. Members borrow and return things through the site, so it’s full of the doors you’ve just learnt to guard: props, forms and hidden ids.\n\nIt’s built in three stages, and your code carries over from each stage to the next. Sam is signed in throughout.' },
          { t: 'code', q: 'Stage 1. The page sends every loan, with each member’s name and email, to `LoanList` in the browser, just so it can show Only mine. Make `lib/kit.js` server-only. In the page, make `rows`: for each loan only `id`, `item`, `qty` and `mine`, true when it’s the signed-in member’s, and pass those instead. `LoanList` filters on `mine`.',
            css: N5_CSS, cookies: { session: 'Sam' },
            starter: N5_KIT0,
            flow: [{ dom: [{ sel: 'li', count: 2, msg: 'Both loans should be listed.' }] },
              { payload: /club\.example|"by"|"me"|"Ann"/, none: true, msg: 'Names or emails are still sent to the browser. Pass `LoanList` the `rows` only, each with `id`, `item`, `qty` and `mine`.' },
              { payload: /"mine":true/, msg: 'Each row should carry `mine`, worked out on the server: `mine: l.by === me`.' },
              { click: 'input[type=checkbox]' },
              { dom: [{ sel: 'li', count: 1, msg: 'Only mine should leave Sam’s one loan.' }, { sel: 'li', text: '2 × Ball', msg: 'Sam’s loan is 2 × Ball.' }] }],
            must: [[/import\s+["']server-only["']/, 'Make `lib/kit.js` server-only: `import "server-only";` at its top.']],
            nudge: 'The server knows who’s signed in, so it can answer “is this one mine?” itself, and send a true or false instead of names.',
            hint: 'In the page: `const rows = loans.map((l) => ({ id: l.id, item: l.item, qty: l.qty, mine: l.by === me }));` and `<LoanList loans={rows} />`. In `LoanList`, take `{ loans }` and filter with `(l) => l.mine`.',
            sol: N5_KIT1 },
          { t: 'code', carry: true, q: 'Stage 2. `borrow` takes whatever it’s sent. Make it refuse a stranger with `Sign in first.`, an item that isn’t in `ITEMS` with `Choose something from the cupboard.`, and anything but a whole number from 1 to 5 with `Borrow between 1 and 5.`, changing nothing each time.',
            css: N5_CSS, cookies: { session: 'Sam' },
            starter: N5_KIT1,
            flow: [{ type: ['#item', 'Rope'] }, { type: ['#qty', '2'] }, { click: 'form:not(:has(input[type=checkbox])) button' },
              { dom: [{ sel: '.note', text: 'Choose something from the cupboard.', msg: 'Rope isn’t in the cupboard: `borrow` should refuse it with Choose something from the cupboard. Check `ITEMS.includes(item)`.' }, { sel: 'li', count: 2, msg: 'A refused loan shouldn’t be added.' }] },
              { type: ['#item', 'Cones'] }, { type: ['#qty', '9'] }, { click: 'form:not(:has(input[type=checkbox])) button' },
              { dom: [{ sel: '.note', text: 'Borrow between 1 and 5.', msg: '9 cones is too many: refuse it with Borrow between 1 and 5.' }] },
              { type: ['#item', 'Cones'] }, { type: ['#qty', '1.5'] }, { click: 'form:not(:has(input[type=checkbox])) button' },
              { dom: [{ sel: '.note', text: 'Borrow between 1 and 5.', msg: '1.5 cones should be refused too: use `Number.isInteger`.' }, { sel: 'li', count: 2, msg: 'None of the refused loans should have been added.' }] },
              { type: ['#item', 'Cones'] }, { type: ['#qty', '2'] }, { click: 'form:not(:has(input[type=checkbox])) button' },
              { dom: [{ sel: '.note', text: 'Borrowed 2 × Cones.', msg: 'Two cones should be borrowed, with Borrowed 2 × Cones.' }, { sel: 'li', count: 3, msg: 'The new loan should be listed.' }] }],
            must: [[/ITEMS\.includes\s*\(/, 'Check the item against the cupboard’s list: `ITEMS.includes(item)`.'], [/if\s*\(\s*!me\s*\)/, 'Refuse a stranger first: `if (!me) return "Sign in first.";`.']],
            nudge: 'Three questions before anything changes: who’s asking, is it real, and is the number sensible?',
            hint: 'After reading `me`: `if (!me) return "Sign in first.";`. After reading `item` and `qty`: `if (!ITEMS.includes(item)) return "Choose something from the cupboard.";` and `if (!Number.isInteger(qty) || qty < 1 || qty > 5) return "Borrow between 1 and 5.";`.',
            sol: N5_KIT2 },
          { t: 'code', carry: true, q: 'Stage 3. Give each of your own loans a Return button, in a form whose action is a Server Function `giveBack` in `app/actions.js`, with the loan’s id in a hidden field. `giveBack` returns the loan only if it exists and is the caller’s. Then refresh the page with `revalidatePath`.',
            css: N5_CSS, cookies: { session: 'Sam' },
            starter: N5_KIT2,
            flow: [{ dom: [{ sel: 'li form button', count: 1, msg: 'Only Sam’s own loan should have a Return button: show it when `l.mine` is true.' }] },
              { type: ['li input[name=id]', '2'] }, { click: 'li form button' },
              { dom: [{ sel: 'li', text: /^10 × Bibs/, msg: 'Changing the hidden id to 2 returned Ann’s bibs. In `giveBack`, return early unless `loan.by === me`.' }, { sel: 'li', count: 2, msg: 'Someone else’s loan shouldn’t be returned.' }] },
              { type: ['li input[name=id]', '1'] }, { click: 'li form button' },
              { dom: [{ sel: 'li', count: 1, msg: 'Returning Sam’s own ball should remove it from the list: splice it out, then `revalidatePath("/")`.' }, { sel: 'li', text: /Ball/, count: 0, msg: 'The ball should be gone after it’s returned.' }] }],
            must: [[/export\s+async\s+function\s+giveBack/, 'Write `giveBack` as a Server Function in `app/actions.js`: `export async function giveBack(formData) { … }`.'], [/type="hidden"/, 'Send the loan’s id in a hidden field: `<input type="hidden" name="id" defaultValue={l.id} />`.']],
            nudge: '`LoanList` can import `giveBack` from `app/actions.js`, because that file starts with `"use server"`: the browser only gets a way to call it.',
            hint: 'In `app/actions.js`: `export async function giveBack(formData) { const jar = await cookies(); const me = jar.get("session")?.value; const id = Number(formData.get("id")); const loan = loans.find((l) => l.id === id); if (!loan || loan.by !== me) return; loans.splice(loans.indexOf(loan), 1); revalidatePath("/"); }`. In `LoanList`, import it, and inside each `<li>`: `{l.mine && (<form action={giveBack}><input type="hidden" name="id" defaultValue={l.id} /><button>Return</button></form>)}`.',
            sol: N5_KIT3,
            why: 'Nothing private leaves the server, and every door checks who’s knocking and what they’re asking for. Try changing a hidden field on a real site of yours in the developer tools: it should change nothing.' }
        ]
      }
    ]
  }
);

/* n18: an API other programs can use */
var N5_BOOKS = (owner) => `// lib/books.js
export const books = [
  { id: 1, title: "Emma", read: false` + (owner ? `,
    owner: "Ann"` : ``) + ` },
  { id: 2, title: "Dracula", read: true` + (owner ? `,
    owner: "Ann"` : ``) + ` },
];
export const findBook = (id) =>
  books.find((b) => b.id === Number(id));
let last = 2;
export const nextId = () => ++last;
`;
var N5_TRY = (buttons) => `
// app/page.js
"use client";
import { useState } from 'react';

export default function Page() {
  const [said, setSaid] = useState("");
  async function send(method, url, body) {
    const res = await fetch(url, { method,
      body: typeof body === "string"
        ? body : JSON.stringify(body) });
    const text = await res.text();
    const head = ["Location", "Allow"]
      .filter((h) => res.headers.get(h))
      .map((h) => h + " " + res.headers.get(h));
    setSaid([method + " " + url + ": " +
      res.status, ...head, text]
      .filter(Boolean).join(", "));
  }
  return (
    <main>
` + buttons + `      <p className="said">{said}</p>
    </main>
  );
}`;
var N5_BTN = (label, method, url, body) => `      <button onClick={() =>
        send("` + method + `", "` + url + `"` + (body ? `,
          ` + body : ``) + `)}>
        ` + label + `
      </button>
`;
var N5_POST0 = `export async function POST(request) {
  const { title } = await request.json();
  const book = { id: nextId(), title,
    read: false };
  books.push(book);
  return Response.json(book);
}
`;
var N5_POST1 = `export async function POST(request) {
  const { title } = await request.json();
  const book = { id: nextId(), title,
    read: false };
  books.push(book);
  return Response.json(book, {
    status: 201,
    headers: {
      Location: "/api/books/" + book.id,
    },
  });
}
`;
var N5_LIST = (post) => `
// app/api/books/route.js
import { books, nextId } from '@/lib/books';

export async function GET() {
  return Response.json(books);
}

` + post;
var N5_ONE = (body) => `
// app/api/books/[id]/route.js
import { books, findBook } from '@/lib/books';

` + body;
var N5_MISSING = `const missing = () => Response.json(
  { error: "No such book" }, { status: 404 });

`;
var N5_ONE0 = `export async function GET(request, { params }) {
  const book = findBook((await params).id);
  return Response.json(book);
}

export async function DELETE(request, { params }) {
  const book = findBook((await params).id);
  books.splice(books.indexOf(book), 1);
  return Response.json({ ok: true });
}
`;
var N5_ONE1 = N5_MISSING + `export async function GET(request, { params }) {
  const book = findBook((await params).id);
  if (!book) return missing();
  return Response.json(book);
}

export async function DELETE(request, { params }) {
  const book = findBook((await params).id);
  if (!book) return missing();
  books.splice(books.indexOf(book), 1);
  return new Response(null, { status: 204 });
}
`;
var N5_API_EX1 = N5_BOOKS(false) + N5_LIST(N5_POST1) + N5_TRY(N5_BTN('Add Kim', 'POST', '/api/books', '{ title: "Kim" }') + N5_BTN('List them', 'GET', '/api/books'));
var N5_API_EX2 = N5_BOOKS(false) + N5_LIST(N5_POST1) + N5_ONE(N5_ONE1) + N5_TRY(N5_BTN('Delete book 1', 'DELETE', '/api/books/1') + N5_BTN('Get book 1', 'GET', '/api/books/1'));
var N5_API_OOPS = N5_BOOKS(false) + N5_ONE(N5_MISSING + `export async function DELETE(request, { params }) {
  const book = findBook((await params).id);
  if (!book) return missing();
  books.splice(books.indexOf(book), 1);
  return Response.json({ ok: true },
    { status: 204 });
}
`) + N5_TRY(N5_BTN('Delete book 1', 'DELETE', '/api/books/1'));
var N5_API_EX3 = N5_BOOKS(false) + N5_LIST(N5_POST1) + N5_TRY(N5_BTN('Delete the list', 'DELETE', '/api/books') + N5_BTN('Ask what it allows', 'OPTIONS', '/api/books'));
var N5_API_HOME = `
// app/page.js
export default function Page() {
  return <h1>The bookshelf API</h1>;
}`;
/* n18l2: checking what arrives */
var N5_PATCH0 = `export async function PATCH(request, { params }) {
  const book = findBook((await params).id);
  if (!book) return missing();
  const body = await request.json();
  Object.assign(book, body);
  return Response.json(book);
}
`;
var N5_READ_JSON = `  let body;
  try {
    body = await request.json();
  } catch (e) {
    return Response.json(
      { error: "Send JSON" }, { status: 400 });
  }
`;
var N5_PATCH1 = `export async function PATCH(request, { params }) {
  const book = findBook((await params).id);
  if (!book) return missing();
` + N5_READ_JSON + `  const errors = {};
  if ("title" in body &&
    (typeof body.title !== "string" ||
      !body.title.trim())) {
    errors.title = "Give a title";
  }
  if ("read" in body &&
    typeof body.read !== "boolean") {
    errors.read = "Read must be true or false";
  }
  if (Object.keys(errors).length) {
    return Response.json({ errors },
      { status: 422 });
  }
  if ("title" in body) {
    book.title = body.title.trim();
  }
  if ("read" in body) book.read = body.read;
  return Response.json(book);
}
`;
var N5_BADJSON_EX = N5_BOOKS(false) + `
// app/api/books/route.js
import { books, nextId } from '@/lib/books';

export async function POST(request) {
` + N5_READ_JSON + `  const title = typeof body.title === "string"
    ? body.title.trim() : "";
  if (!title) {
    return Response.json(
      { errors: { title: "Give a title" } },
      { status: 422 });
  }
  const book = { id: nextId(), title,
    read: false };
  books.push(book);
  return Response.json(book, { status: 201 });
}
` + N5_TRY(N5_BTN('Send nonsense', 'POST', '/api/books', '"{oops"') + N5_BTN('No title', 'POST', '/api/books', '{ title: "  " }') + N5_BTN('Add Kim', 'POST', '/api/books', '{ title: "Kim" }'));
var N5_ALLOW_EX = N5_BOOKS(true) + N5_ONE(N5_MISSING + `export async function PATCH(request, { params }) {
  const book = findBook((await params).id);
  if (!book) return missing();
  const body = await request.json();
  if (typeof body.title === "string") {
    book.title = body.title;
  }
  if (typeof body.read === "boolean") {
    book.read = body.read;
  }
  return Response.json(book);
}
`) + N5_TRY(N5_BTN('Rename, and try to steal it', 'PATCH', '/api/books/1', '{ title: "Emma!",\n            owner: "Eve", id: 99 }'));
/* n18l3: a reading list API */
var N5_SHELF_LIST = [['Emma', false], ['Dracula', true], ['Kim', false], ['Middlemarch', false], ['Persuasion', true], ['Kidnapped', false], ['Ivanhoe', true], ['Rebecca', false], ['Beloved', true], ['Ulysses', false], ['Frankenstein', true], ['Orlando', false]];
var N5_SHELF_ROWS = N5_SHELF_LIST.map((b, i) => ({ id: i + 1, title: b[0], read: b[1] }));
var N5_SHELF_DB = `// lib/books.js
export const books = [
` + N5_SHELF_ROWS.map(b => `  { id: ` + b.id + `, title: "` + b.title + `", read: ` + b.read + ` },`).join('\n') + `
];
let last = 12;
export const nextId = () => ++last;
`;
var N5_SH_GET0 = `export async function GET() {
  return Response.json(books);
}
`;
var N5_SH_GET1 = `export async function GET(request) {
  const q = request.nextUrl.searchParams;
  let limit = 10;
  if (q.has("limit")) {
    limit = Number(q.get("limit"));
    if (!Number.isInteger(limit)) {
      return Response.json(
        { error: "limit must be a whole number" },
        { status: 400 });
    }
    limit = Math.min(50, Math.max(1, limit));
  }
  let list = books;
  if (q.get("read") === "true") {
    list = list.filter((b) => b.read);
  }
  if (q.get("read") === "false") {
    list = list.filter((b) => !b.read);
  }
  return Response.json(list.slice(0, limit));
}
`;
var N5_SH_POST0 = `
export async function POST(request) {
  const { title } = await request.json();
  const book = { id: nextId(), title,
    read: false };
  books.push(book);
  return Response.json(book);
}
`;
var N5_SH_POST = (key) => `
export async function POST(request) {
` + key + N5_READ_JSON + `  const title = typeof body.title === "string"
    ? body.title.trim() : "";
  if (!title) {
    return Response.json(
      { errors: { title: "Give a title" } },
      { status: 422 });
  }
  const book = { id: nextId(), title,
    read: false };
  books.push(book);
  return Response.json(book, {
    status: 201,
    headers: {
      Location: "/api/books/" + book.id,
    },
  });
}
`;
var N5_SH_KEYFN = `
function keyOk(request) {
  const key = process.env.SHELF_KEY;
  return Boolean(key) &&
    request.headers.get("x-api-key") === key;
}
`;
var N5_SH_KEY = `  if (!keyOk(request)) {
    return Response.json(
      { error: "Wrong key" }, { status: 401 });
  }
`;
var N5_SH_ROUTE = (get, post, keyfn) => N5_SHELF_DB + `
// app/api/books/route.js
import { books, nextId } from '@/lib/books';
` + keyfn + `
` + get + post + N5_API_HOME;
var N5_SH0 = N5_SH_ROUTE(N5_SH_GET0, N5_SH_POST0, '');
var N5_SH1 = N5_SH_ROUTE(N5_SH_GET1, N5_SH_POST0, '');
var N5_SH2 = N5_SH_ROUTE(N5_SH_GET1, N5_SH_POST(''), '');
var N5_SH3 = N5_SH_ROUTE(N5_SH_GET1, N5_SH_POST(N5_SH_KEY), N5_SH_KEYFN);
var N5_KEY = { 'x-api-key': 'k-2468' };

COURSE_NEXT.units.push(
  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'n18', title: 'An API other programs can use',
    lessons: [
      {
        id: 'n18l1', title: 'The right answer to every request', blurb: 'Status codes and headers that say exactly what happened',
        steps: [
          { t: 'learn', h: '201, and where it went',
            md: 'An API is read by programs, and a program looks at the status code first. Level 3 used 400, 401, 403 and 404. A request that makes something new deserves 201, Created, and a `Location` header saying where the new thing now lives, so the caller can fetch it without guessing.\n\n`Response.json` takes the status and the headers as its second argument. The page here is a Client Component that calls the API and shows what came back.',
            code: N5_API_EX1 },
          { t: 'choice', q: 'A POST makes a new book. Which answer is best?',
            opts: ['201, with a `Location` header saying where it lives', '200, with the word Created somewhere in the body', '204, since there’s nothing more to be said', '302, sending the caller on to the new book'], a: 0,
            why: '201 says something was made, and `Location` says where. A 302 would send a browser off to another page, which a program calling an API doesn’t want.' },
          { t: 'learn', h: 'Nothing to say: 204',
            md: 'A DELETE that worked has nothing to send back. 204, No Content, says so, and such an answer has no body at all: `new Response(null, { status: 204 })`. Asking for something that isn’t there gets 404 with a short reason, here from a small helper, `missing`.\n\nDelete book 1, then ask for it.',
            code: N5_API_EX2 },
          { t: 'learn', h: 'A 204 with a body', oops: true,
            md: '`Response.json` always has a body, if only `null`, so it can’t be a 204. The server refuses to make such an answer, and the handler throws. The caller gets 500, Internal Server Error, and the error goes to the server’s log, which the preview’s console stands in for here. Press the button.',
            code: N5_API_OOPS },
          { t: 'blank', q: 'Answer a successful DELETE with no content', code: `books.splice(books.indexOf(book), 1);\nreturn new Response(___, { status: 204 });`, gaps: ['null'],
            opts: ['null', '"Deleted"', '{}', '204'],
            why: 'The body comes first, and a 204 must have none. `null` says so.' },
          { t: 'learn', h: 'What Next.js answers for you',
            md: 'A `route.js` answers only the methods it exports. Next.js answers anything else with 405, Method Not Allowed, without a body. It also answers OPTIONS for you, with 204 and an `Allow` header listing what the route accepts, and HEAD with the headers GET would send.\n\nThis route exports GET and POST. Try a DELETE, then ask what it allows.',
            code: N5_API_EX3 },
          { t: 'choice', q: 'A `route.js` exports only GET and POST. Someone sends it a DELETE. What happens?',
            opts: ['Next.js answers 405, Method Not Allowed, for you', 'The GET function runs in its place', 'The server stops with an error', 'Next.js answers 404, as if nothing were there'], a: 0,
            why: 'The address exists, so 404 would be wrong. 405 says that this address doesn’t do that, and OPTIONS tells the caller what it does do.' },
          { t: 'code', q: 'Make the bookshelf API answer properly. GET for one book gives the book, or 404 with `{ error: "No such book" }`. DELETE removes it and answers 204 with no body, or the same 404. POST on the list answers 201, with a `Location` header such as `/api/books/3`.',
            starter: N5_BOOKS(false) + N5_LIST(N5_POST0) + N5_ONE(N5_ONE0) + N5_API_HOME,
            flow: [{ api: '/api/books/1', json: { id: 1, title: 'Emma', read: false }, msg: 'GET /api/books/1 should still answer with Emma.' },
              { api: '/api/books/9', status: 404, json: { error: 'No such book' }, msg: 'GET /api/books/9 should answer 404 with `{ error: "No such book" }`. Return early when `findBook` finds nothing.' },
              { api: '/api/books/1', method: 'DELETE', status: 204, text: '', msg: 'DELETE /api/books/1 should answer 204 with no body: `return new Response(null, { status: 204 });`.' },
              { api: '/api/books/1', method: 'DELETE', status: 404, json: { error: 'No such book' }, msg: 'Deleting book 1 a second time should answer 404 with `{ error: "No such book" }`, and remove nothing else.' },
              { api: '/api/books', json: [{ id: 2, title: 'Dracula', read: true }], msg: 'After all that, only Dracula should be left: a missing book must never splice at -1.' },
              { api: '/api/books', method: 'POST', body: { title: 'Kim' }, status: 201, json: { id: 3, title: 'Kim', read: false }, header: { location: /^(https?:\/\/[^/]+)?\/api\/books\/3$/ }, msg: 'POST /api/books should answer 201 with the new book, and a `Location` header, `/api/books/3`.' }],
            nudge: 'Three changes: a 404 in two places, a 204 with `null` for its body, and a second argument to the POST’s `Response.json`.',
            hint: 'Add `const missing = () => Response.json({ error: "No such book" }, { status: 404 });` and `if (!book) return missing();` in GET and DELETE. End DELETE with `return new Response(null, { status: 204 });`, and POST with `return Response.json(book, { status: 201, headers: { Location: "/api/books/" + book.id } });`.',
            sol: N5_BOOKS(false) + N5_LIST(N5_POST1) + N5_ONE(N5_ONE1) + N5_API_HOME }
        ]
      },
      {
        id: 'n18l2', title: 'Checking what arrives', blurb: 'Bad JSON, fields that are wrong, and fields nobody asked for',
        steps: [
          { t: 'learn', h: 'Not JSON at all',
            md: '`await request.json()` throws when the body isn’t JSON, and an error nobody catches becomes a 500: “something broke on the server”. But nothing broke; the caller sent rubbish. Catch it, and answer 400, Bad Request.\n\nIf the JSON is fine but a value in it is wrong, many APIs answer 422, Unprocessable Content, with an `errors` object naming each field, so the caller knows exactly what to fix. Try all three buttons.',
            code: N5_BADJSON_EX },
          { t: 'choice', q: 'A POST arrives with valid JSON, but its `title` is an empty string. Which answer fits?',
            opts: ['422, with `{ errors: { title: "…" } }`', '500, since the server couldn’t carry on', '404, since there’s no such title', '200, with the empty book saved anyway'], a: 0,
            why: 'The request could be read, but what it says can’t be accepted. 422 says that, and the `errors` object says which field. 400 is kept for requests that can’t be read at all.' },
          { t: 'learn', h: 'Only the fields you allow',
            md: '`Object.assign(book, body)` copies everything the caller sends, including fields they were never meant to change, such as `id` or `owner`. Anyone could rename a book, then quietly make it theirs. This mistake has a name, mass assignment.\n\nCopy only the fields that may change, and only when they’re the right type. Press the button: the title changes, and the owner and the id don’t.',
            code: N5_ALLOW_EX },
          { t: 'choice', q: 'Why is `Object.assign(book, await request.json())` dangerous in a PATCH?',
            opts: ['The caller can set any field, such as `owner`', 'It changes the object but not the database', 'It fails when the body is very large', 'It can only copy fields that hold text'], a: 0,
            why: 'Whatever keys arrive are copied. Name the fields that may change, and check each one’s type.' },
          { t: 'blank', q: 'Only accept a title that is text', code: `if (typeof body.title === ___) {\n  book.title = body.title;\n}`, gaps: ['"string"'],
            opts: ['"string"', '"text"', 'String', '"title"'],
            why: '`typeof` gives the name of the type as a string: `"string"`, `"number"`, `"boolean"` and so on.' },
          { t: 'code', q: 'This PATCH copies whatever it’s sent. Rewrite it: answer bad JSON with 400 and `{ error: "Send JSON" }`; a `title` that isn’t non-empty text, or a `read` that isn’t true or false, with 422 and `{ errors: { … } }`, using `Give a title` and `Read must be true or false`; otherwise change only `title`, trimmed, and `read`, and answer the book.',
            starter: N5_BOOKS(true) + N5_ONE(N5_MISSING + N5_PATCH0) + N5_API_HOME,
            flow: [{ api: '/api/books/1', method: 'PATCH', raw: '{oops', status: 400, json: { error: 'Send JSON' }, msg: 'A body that isn’t JSON should get 400 and `{ error: "Send JSON" }`. Wrap `await request.json()` in `try`, and answer from the `catch`.' },
              { api: '/api/books/1', method: 'PATCH', body: { title: '   ' }, status: 422, json: { errors: { title: 'Give a title' } }, msg: 'A title of only spaces should get 422 and `{ errors: { title: "Give a title" } }`.' },
              { api: '/api/books/1', method: 'PATCH', body: { title: 7 }, status: 422, json: { errors: { title: 'Give a title' } }, msg: 'A title that isn’t text should get 422 too: check `typeof body.title !== "string"`.' },
              { api: '/api/books/1', method: 'PATCH', body: { read: 'yes' }, status: 422, json: { errors: { read: 'Read must be true or false' } }, msg: '`read: "yes"` should get 422 and `{ errors: { read: "Read must be true or false" } }`.' },
              { api: '/api/books/1', method: 'PATCH', body: { title: ' Emma! ', read: true, owner: 'Eve', id: 99 }, json: { id: 1, title: 'Emma!', read: true, owner: 'Ann' }, msg: 'A good PATCH should change the title, trimmed, and `read`, and nothing else: the owner and the id must stay as they were.' },
              { api: '/api/books/2', method: 'PATCH', body: { read: false }, json: { id: 2, title: 'Dracula', read: false, owner: 'Ann' }, msg: 'A PATCH with only `read` should change only `read`.' }],
            mustNot: [[/Object\.assign\s*\(\s*book/, 'Don’t copy the whole body onto the book: change `title` and `read` one at a time.']],
            nudge: 'Read, check, then change: the book is only touched once every check has passed.',
            hint: 'Read the body in `try { body = await request.json(); } catch (e) { return Response.json({ error: "Send JSON" }, { status: 400 }); }`. Collect `errors`: `if ("title" in body && (typeof body.title !== "string" || !body.title.trim())) errors.title = "Give a title";`, and the same idea for `read` with `typeof body.read !== "boolean"`. If there are any, `return Response.json({ errors }, { status: 422 });`. Then `if ("title" in body) book.title = body.title.trim(); if ("read" in body) book.read = body.read;`.',
            sol: N5_BOOKS(true) + N5_ONE(N5_MISSING + N5_PATCH1) + N5_API_HOME }
        ]
      },
      {
        id: 'n18l3', title: 'Build: a reading list API', blurb: 'Three stages: a list with limits, adding with checks, and a key for writing', build: true,
        steps: [
          { t: 'learn', h: 'An API for somebody else’s app',
            md: 'This build turns a reading list into an API that another team could build an app on: a list that can be cut short and filtered from the address, books added only when they make sense, and nothing written without a key.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. GET answers every book at once. Read `limit` from the address: 10 when it’s missing, a whole number kept between 1 and 50, and anything else answered with 400 and `{ error: "limit must be a whole number" }`. `read=true` or `read=false` keeps only the books that are, or aren’t, read.',
            starter: N5_SH0,
            flow: [{ api: '/api/books', json: N5_SHELF_ROWS.slice(0, 10), msg: 'With no `limit`, GET should answer the first 10 books.' },
              { api: '/api/books?limit=3', json: N5_SHELF_ROWS.slice(0, 3), msg: '`?limit=3` should answer the first 3 books.' },
              { api: '/api/books?limit=0', json: N5_SHELF_ROWS.slice(0, 1), msg: '`?limit=0` is below the least, 1, so it should answer 1 book: `Math.max(1, limit)`.' },
              { api: '/api/books?limit=999', json: N5_SHELF_ROWS, msg: '`?limit=999` should be cut down to 50, which here is all 12 books: `Math.min(50, limit)`.' },
              { api: '/api/books?limit=lots', status: 400, json: { error: 'limit must be a whole number' }, msg: '`?limit=lots` should get 400 and `{ error: "limit must be a whole number" }`.' },
              { api: '/api/books?read=true', json: N5_SHELF_ROWS.filter(b => b.read), msg: '`?read=true` should answer only the five books that are read.' },
              { api: '/api/books?read=false&limit=2', json: N5_SHELF_ROWS.filter(b => !b.read).slice(0, 2), msg: '`?read=false&limit=2` should answer the first two books that aren’t read: filter first, then cut.' }],
            must: [[/searchParams/, 'Read the address with `request.nextUrl.searchParams`.']],
            nudge: 'Filter first, then cut the list to `limit`. A missing value and a bad value are different things: `has("limit")` tells them apart.',
            hint: '`const q = request.nextUrl.searchParams; let limit = 10; if (q.has("limit")) { limit = Number(q.get("limit")); if (!Number.isInteger(limit)) return Response.json({ error: "limit must be a whole number" }, { status: 400 }); limit = Math.min(50, Math.max(1, limit)); }`. Then filter on `q.get("read")`, and `return Response.json(list.slice(0, limit));`.',
            sol: N5_SH1 },
          { t: 'code', carry: true, q: 'Stage 2. POST adds whatever it’s sent. Answer a body that isn’t JSON with 400 and `{ error: "Send JSON" }`, and a missing or empty title, or one that isn’t text, with 422 and `{ errors: { title: "Give a title" } }`. A good book gets its title trimmed, `read: false`, and 201 with its `Location`.',
            starter: N5_SH1,
            flow: [{ api: '/api/books', method: 'POST', raw: '{', status: 400, json: { error: 'Send JSON' }, msg: 'A body that isn’t JSON should get 400 and `{ error: "Send JSON" }`.' },
              { api: '/api/books', method: 'POST', body: { title: '' }, status: 422, json: { errors: { title: 'Give a title' } }, msg: 'An empty title should get 422 and `{ errors: { title: "Give a title" } }`.' },
              { api: '/api/books', method: 'POST', body: { title: 42 }, status: 422, json: { errors: { title: 'Give a title' } }, msg: 'A title that isn’t text should get 422 as well.' },
              { api: '/api/books', method: 'POST', body: {}, status: 422, json: { errors: { title: 'Give a title' } }, msg: 'A body with no title at all should get 422 as well.' },
              { api: '/api/books', method: 'POST', body: { title: ' Kim ', read: true }, status: 201, json: { id: 13, title: 'Kim', read: false }, header: { location: /^(https?:\/\/[^/]+)?\/api\/books\/13$/ }, msg: 'A good book should get 201, its title trimmed, `read: false` whatever was sent, and `Location: /api/books/13`.' },
              { api: '/api/books?limit=50', json: N5_SHELF_ROWS.concat([{ id: 13, title: 'Kim', read: false }]), msg: 'Only the good book should have been added, at the end of the list.' }],
            nudge: 'The new book is made from values you’ve checked, never from the body itself.',
            hint: 'Start POST with the `try` and `catch` round `await request.json()`. Then `const title = typeof body.title === "string" ? body.title.trim() : "";` and `if (!title) return Response.json({ errors: { title: "Give a title" } }, { status: 422 });`. End with `Response.json(book, { status: 201, headers: { Location: "/api/books/" + book.id } })`.',
            sol: N5_SH2 },
          { t: 'code', carry: true, q: 'Stage 3. Anyone may read, but only a holder of the key may add. Write `keyOk(request)`: true only when the `x-api-key` header matches the `SHELF_KEY` environment variable, and never when that variable isn’t set. POST checks it first, and answers 401 with `{ error: "Wrong key" }` without it.',
            env: { SHELF_KEY: 'k-2468' },
            starter: N5_SH2,
            flow: [{ api: '/api/books', method: 'POST', body: { title: 'Kim' }, status: 401, json: { error: 'Wrong key' }, msg: 'A POST with no key should get 401 and `{ error: "Wrong key" }`.' },
              { api: '/api/books', method: 'POST', body: { title: 'Kim' }, headers: { 'x-api-key': 'guess' }, status: 401, json: { error: 'Wrong key' }, msg: 'A POST with the wrong key should get 401 as well.' },
              { api: '/api/books', method: 'POST', raw: '{', headers: N5_KEY, status: 400, json: { error: 'Send JSON' }, msg: 'With the right key, a body that isn’t JSON should still get 400.' },
              { api: '/api/books', method: 'POST', body: { title: 'Kim' }, headers: N5_KEY, status: 201, json: { id: 13, title: 'Kim', read: false }, msg: 'With the right key, `x-api-key: k-2468`, a good book should be added with 201.' },
              { api: '/api/books?limit=1', json: N5_SHELF_ROWS.slice(0, 1), msg: 'Reading should still need no key.' }],
            must: [[/process\.env\.SHELF_KEY/, 'Read the key from the environment: `process.env.SHELF_KEY`.'], [/headers\.get\s*\(\s*["']x-api-key["']\s*\)/, 'Read the caller’s key with `request.headers.get("x-api-key")`.']],
            nudge: 'If `SHELF_KEY` were missing, `undefined === undefined` would let everyone in. Check that the key exists before comparing.',
            hint: '`function keyOk(request) { const key = process.env.SHELF_KEY; return Boolean(key) && request.headers.get("x-api-key") === key; }`, and first thing in POST: `if (!keyOk(request)) return Response.json({ error: "Wrong key" }, { status: 401 });`.',
            sol: N5_SH3,
            why: 'Every answer says exactly what happened, every value is checked before it’s kept, and writing needs a key that lives in the environment, not the code. Another team could build on this without ever asking you what went wrong.' }
        ]
      }
    ]
  }
);

/* n19: found and shared */
var N5_TEAS = `// lib/teas.js
export const TEAS = [
  { slug: "mint", name: "Mint",
    blurb: "Fresh peppermint leaves.",
    updated: "2026-11-02" },
  { slug: "earl-grey", name: "Earl Grey",
    blurb: "Black tea with bergamot.",
    updated: "2026-11-20" },
  { slug: "sencha", name: "Sencha",
    blurb: "Green tea from Japan.",
    updated: "2026-12-01" },
];
`;
var N5_TEA_HOME = (links) => `
// app/page.js
import Link from 'next/link';
import { TEAS } from '@/lib/teas';

export default function Page() {
  return (
    <main>
      <h1>Teashop</h1>
      <ul>
        {TEAS.map((t) => (
          <li key={t.slug}>
            <Link href={"/teas/" + t.slug}>
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
` + links + `    </main>
  );
}
`;
var N5_LINKS = `      <Link href="/robots.txt">robots.txt</Link>
      {" | "}
      <Link href="/sitemap.xml">
        sitemap.xml
      </Link>
`;
var N5_ROBOTS = (dis) => `
// app/robots.js
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ` + dis + `,
    },
    sitemap: "https://teashop.example/sitemap.xml",
  };
}
`;
var N5_SITEMAP = `
// app/sitemap.js
import { TEAS } from '@/lib/teas';

const SITE = "https://teashop.example";

export default function sitemap() {
  return [
    { url: SITE, changeFrequency: "weekly",
      priority: 1 },
    ...TEAS.map((t) => ({
      url: SITE + "/teas/" + t.slug,
      lastModified: t.updated,
    })),
  ];
}
`;
var N5_BASKET = `
// app/basket/page.js
export const metadata = {
  title: "Your basket",
  robots: { index: false },
};

export default function Basket() {
  return <h1>Your basket</h1>;
}`;
var N5_SHARED = `// lib/shared.js
export const shared = {
  siteName: "Teashop",
  locale: "en_GB",
};
`;
var N5_TS_LAYOUT = (base) => `
// app/layout.js
import { shared } from '@/lib/shared';

export const metadata = {
` + (base ? `  metadataBase:
    new URL("https://teashop.example"),
` : ``) + `  title: {
    template: "%s | Teashop",
    default: "Teashop",
  },
  description: "Loose-leaf tea, sent by post.",
  openGraph: {
    ...shared,
    title: "Teashop",
    images: "/cards/shop.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`;
var N5_TEA_PAGE = (og, desc) => `
// app/teas/[slug]/page.js
` + (/shared/.test(og) ? `import { shared } from '@/lib/shared';
` : ``) + `import { TEAS } from '@/lib/teas';

const find = (slug) =>
  TEAS.find((t) => t.slug === slug);

export async function generateMetadata({ params }) {
  const tea = find((await params).slug);
  return {
    title: tea.name,
` + desc + `    openGraph: ` + og + `,
  };
}

export default async function Tea({ params }) {
  const tea = find((await params).slug);
  return (
    <main>
      <h1>{tea.name}</h1>
      <p>{tea.blurb}</p>
    </main>
  );
}`;
var N5_OG_ALONE = `{ title: tea.name }`;
var N5_OG_SPREAD = `{
      ...shared,
      title: tea.name,
      description: tea.blurb,
      images: "/cards/" + tea.slug + ".png",
    }`;
var N5_TEA_DESC = `    description: tea.blurb,
`;
var N5_OGSITE = (base, page) => N5_TEAS + N5_SHARED + N5_TS_LAYOUT(base) + N5_TEA_HOME('') + page;
/* n19l3: a bakery */
var N5_LOAVES = `// lib/loaves.js
export const LOAVES = [
  { slug: "rye", name: "Dark rye",
    blurb: "Sour, dense, and keeps for days.",
    baked: "2026-12-08" },
  { slug: "spelt", name: "Spelt loaf",
    blurb: "Nutty, with a soft crumb.",
    baked: "2026-12-07" },
];
export const findLoaf = (slug) =>
  LOAVES.find((l) => l.slug === slug);

// lib/site.js
export const SITE = "https://crumb.example";
export const shared = {
  siteName: "Crumb",
  images: "/cards/crumb.png",
};
`;
var N5_CRUMB_LAYOUT = (meta) => `
// app/layout.js
` + (meta ? `import { SITE, shared } from '@/lib/site';

export const metadata = {
  metadataBase: new URL(SITE),
  title: {
    template: "%s | Crumb",
    default: "Crumb",
  },
  description: "Bread baked before dawn.",
  openGraph: { ...shared, title: "Crumb" },
};

` : ``) + `export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`;
var N5_CRUMB_PAGES = (meta) => `
// app/page.js
import Link from 'next/link';
import { LOAVES } from '@/lib/loaves';

export default function Page() {
  return (
    <main>
      <h1>Crumb</h1>
      {LOAVES.map((l) => (
        <p key={l.slug}>
          <Link href={"/loaves/" + l.slug}>
            {l.name}
          </Link>
        </p>
      ))}
    </main>
  );
}

// app/loaves/[slug]/page.js
` + (meta ? `import { shared } from '@/lib/site';
` : ``) + `import { findLoaf } from '@/lib/loaves';
` + (meta ? `
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const loaf = findLoaf(slug);
  return {
    title: loaf.name,
    description: loaf.blurb,
    alternates: { canonical: "/loaves/" + slug },
    openGraph: {
      ...shared,
      title: loaf.name,
      description: loaf.blurb,
      images: "/cards/" + slug + ".png",
    },
  };
}
` : ``) + `
export default async function Loaf({ params }) {
  const loaf = findLoaf((await params).slug);
  return (
    <main>
      <h1>{loaf.name}</h1>
      <p>{loaf.blurb}</p>
    </main>
  );
}
`;
var N5_CRUMB_FILES = `
// app/robots.js
import { SITE } from '@/lib/site';

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: "/orders/",
    },
    sitemap: SITE + "/sitemap.xml",
  };
}

// app/sitemap.js
import { SITE } from '@/lib/site';
import { LOAVES } from '@/lib/loaves';

export default function sitemap() {
  return [
    { url: SITE, priority: 1 },
    ...LOAVES.map((l) => ({
      url: SITE + "/loaves/" + l.slug,
      lastModified: l.baked,
    })),
  ];
}
`;
var N5_CRUMB0 = N5_LOAVES + N5_CRUMB_LAYOUT(false) + N5_CRUMB_PAGES(false);
var N5_CRUMB1 = N5_LOAVES + N5_CRUMB_LAYOUT(true) + N5_CRUMB_PAGES(false);
var N5_CRUMB2 = N5_LOAVES + N5_CRUMB_LAYOUT(true) + N5_CRUMB_PAGES(true);
var N5_CRUMB3 = N5_CRUMB2 + N5_CRUMB_FILES;
var N5_OG = (prop, content, msg) => ({ sel: 'meta[property="' + prop + '"]', attr: { content: content }, msg: msg });

COURSE_NEXT.units.push(
  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'n19', title: 'Found and shared',
    lessons: [
      {
        id: 'n19l1', title: 'Files for search engines', blurb: 'robots.txt and sitemap.xml, written by code from your data',
        steps: [
          { t: 'learn', h: 'Two files every crawler asks for',
            md: 'Before a search engine’s crawler reads a site, it asks for `/robots.txt`, which says where crawlers may and may not go. Many also read `/sitemap.xml`, a list of every page worth finding.\n\nIn Next.js, `app/robots.js` returns an object, and Next.js writes the file from it. Press the robots.txt link: the preview shows the file as a browser would. The sitemap link finds nothing yet.',
            code: N5_TEAS + N5_ROBOTS('"/basket/"') + N5_TEA_HOME(N5_LINKS) },
          { t: 'choice', q: 'Where does `robots.js` go?',
            opts: ['At the root of the `app` folder: `app/robots.js`', 'In the `public` folder, with the pictures', 'In any folder that has a page of its own', 'In `next.config.js`, under a `robots` key'], a: 0,
            why: 'Crawlers only ever ask for `/robots.txt` at the top of a site, so the file that makes it lives at the top of `app`.' },
          { t: 'learn', h: 'A sitemap from your data',
            md: '`app/sitemap.js` returns a list, one entry for each address: its `url`, and if you like, when it last changed and how often it does. Built from the shop’s own data, it can never forget a new tea.\n\nPress the sitemap.xml link to see the file Next.js writes.',
            code: N5_TEAS + N5_ROBOTS('"/basket/"') + N5_SITEMAP + N5_TEA_HOME(N5_LINKS) },
          { t: 'learn', h: 'A request, not a lock', path: '/basket', show: 'head',
            md: '`Disallow` asks polite crawlers to stay out. It protects nothing: anyone can still open the page, and a disallowed page can even turn up in search results, without its text, if other sites link to it.\n\nTo keep a page out of results, say so on the page itself: `robots: { index: false }` in its metadata puts `noindex` in its head, as the console shows. Crawlers have to be allowed in to read it. Private pages need a sign-in, as in Level 3.',
            code: N5_TEAS + N5_ROBOTS('"/account/"') + N5_TEA_HOME('') + N5_BASKET },
          { t: 'choice', q: 'A page must never appear in search results. What does that?',
            opts: ['`robots: { index: false }` in its metadata', '`Disallow` for the page in robots.txt', 'Leaving the page out of the sitemap', 'An address that’s long and hard to guess'], a: 0,
            why: '`noindex` is the page telling a crawler not to list it, and the crawler can only read that if it’s allowed in. The other three only make the page less likely to be found.' },
          { t: 'blank', q: 'Make `/sitemap.xml` from the shop’s data', code: `// app/sitemap.js\nexport default function ___() {\n  return [{ url: "https://teashop.example" }];\n}`, gaps: ['sitemap'],
            opts: ['sitemap', 'GET', 'robots', 'Page'],
            why: 'The file’s name, `sitemap.js`, decides the address. Its default export returns the list; calling it `sitemap` is the custom, and tells readers what it does.' },
          { t: 'code', q: 'Write `app/robots.js`: every crawler may go everywhere, except `/basket/` and `/account/`, and the sitemap is at https://teashop.example/sitemap.xml. Then write `app/sitemap.js`, listing the home page, https://teashop.example, and a page for each tea at https://teashop.example/teas/ and its slug, with the tea’s `updated` date as `lastModified`.',
            starter: N5_TEAS + N5_TEA_HOME(N5_LINKS),
            flow: [{ api: '/robots.txt', text: /^User-Agent: \*$/m, msg: 'robots.txt should start with `User-Agent: *`. Write `app/robots.js`, with `rules: { userAgent: "*", … }`.' },
              { api: '/robots.txt', text: /^Allow: \/$/m, msg: 'robots.txt should say `Allow: /`: `allow: "/"`.' },
              { api: '/robots.txt', text: /^Disallow: \/basket\/$/m, msg: 'robots.txt should say `Disallow: /basket/`. `disallow` can be a list: `["/basket/", "/account/"]`.' },
              { api: '/robots.txt', text: /^Disallow: \/account\/$/m, msg: 'robots.txt should say `Disallow: /account/` as well.' },
              { api: '/robots.txt', text: /^Sitemap: https:\/\/teashop\.example\/sitemap\.xml$/m, msg: 'robots.txt should name the sitemap: `sitemap: "https://teashop.example/sitemap.xml"`.' },
              { api: '/sitemap.xml', text: /<loc>https:\/\/teashop\.example<\/loc>/, msg: 'The sitemap should list the home page, `https://teashop.example`. Write `app/sitemap.js`, returning a list of `{ url }` entries.' },
              { api: '/sitemap.xml', text: /<loc>https:\/\/teashop\.example\/teas\/mint<\/loc>\n<lastmod>2026-11-02(T[\d:.]+Z)?<\/lastmod>/, msg: 'The sitemap should list https://teashop.example/teas/mint, with `lastModified: t.updated`.' },
              { api: '/sitemap.xml', text: /<loc>https:\/\/teashop\.example\/teas\/sencha<\/loc>\n<lastmod>2026-12-01(T[\d:.]+Z)?<\/lastmod>/, msg: 'Every tea should be listed: map over `TEAS`.' }],
            nudge: 'Two small files at the top of `app`, each with a default export that returns plain data. Next.js does the writing.',
            hint: '`app/robots.js`: `export default function robots() { return { rules: { userAgent: "*", allow: "/", disallow: ["/basket/", "/account/"] }, sitemap: "https://teashop.example/sitemap.xml" }; }`. `app/sitemap.js`: return `[{ url: "https://teashop.example" }, ...TEAS.map((t) => ({ url: "https://teashop.example/teas/" + t.slug, lastModified: t.updated }))]`.',
            sol: N5_TEAS + N5_ROBOTS('["/basket/", "/account/"]') + N5_SITEMAP + N5_TEA_HOME(N5_LINKS) }
        ]
      },
      {
        id: 'n19l2', title: 'A card when it’s shared', blurb: 'Open Graph, metadataBase, and metadata that’s replaced rather than merged',
        steps: [
          { t: 'learn', h: 'What a shared link shows', show: 'head',
            md: 'Paste a link into a chat or a social site, and it shows a card: a title, a line of text, a picture. It reads them from Open Graph tags in the page’s head, `og:title`, `og:description` and `og:image`, which `openGraph` in metadata writes.\n\nThe preview’s console lists the head’s tags. There’s a catch here: the picture’s address, `/cards/shop.png`, is only a path, and a card needs a whole address. With nothing to go on, Next.js uses `localhost:3000` while you work, and warns you, which is no use once the site is live.',
            code: N5_OGSITE(false, '') },
          { t: 'learn', h: '`metadataBase`', show: 'head',
            md: '`metadataBase` in the root layout gives every address in metadata a beginning. A path such as `/cards/shop.png` is added to the end of it, so the card now points at the real site.\n\nIt’s usually set once, in the root layout, and every page below shares it.',
            code: N5_OGSITE(true, '') },
          { t: 'choice', q: '`metadataBase` is https://shop.example, and an image is `/cards/tea.png`. What goes in `og:image`?',
            opts: ['https://shop.example/cards/tea.png', '/cards/tea.png, just as it was written', 'https://localhost:3000/cards/tea.png', 'https://shop.example, the base on its own'], a: 0,
            why: 'A path in metadata is joined to the end of `metadataBase` to make a whole address. A whole address that’s written out in full is left alone.' },
          { t: 'learn', h: 'Replaced, not merged', show: 'head', path: '/teas/mint',
            md: 'Metadata from the root layout down to the page is merged, but only one level deep. A page that sets `openGraph` replaces the layout’s `openGraph` whole: the site name, the locale and the picture are all gone, as the console shows, leaving only `og:title`.\n\nThe Next.js docs warn about exactly this. A page that sets no `openGraph` at all keeps the layout’s.',
            code: N5_OGSITE(true, N5_TEA_PAGE(N5_OG_ALONE, '')) },
          { t: 'choice', q: 'The root layout’s `openGraph` has a picture. A page sets `openGraph: { title: "Teas" }`. What does the page’s head get?',
            opts: ['Only `og:title`: its `openGraph` replaces the layout’s', '`og:title` from the page, and the layout’s picture', 'Both titles, the page’s and the layout’s', 'Nothing, since only layouts may set `openGraph`'], a: 0,
            why: 'Each top-level field is replaced by the last segment that sets it. `openGraph` is one field, so the page’s version is all there is.' },
          { t: 'learn', h: 'Share the common part', show: 'head', path: '/teas/mint',
            md: 'The docs’ answer is a shared object: keep the fields every page should have in a module, and spread them into each `openGraph`, before the page’s own. Here `lib/shared.js` holds the site name and the locale, and the tea page adds its title, its line of text and its own picture.',
            code: N5_OGSITE(true, N5_TEA_PAGE(N5_OG_SPREAD, N5_TEA_DESC)) },
          { t: 'blank', q: 'Keep the shared fields, and set the page’s own title', code: `openGraph: {\n  ...___,\n  title: tea.name,\n},`, gaps: ['shared'],
            opts: ['shared', 'metadata', 'openGraph', 'parent'],
            why: 'Spreading `shared` first copies its fields in. Anything written after it, such as `title`, is the page’s own.' },
          { t: 'code', q: 'A tea’s page sets `openGraph` with only a title, so shared links lose the site name, the locale and the picture. In `generateMetadata`, set `description` to the tea’s `blurb`, and make `openGraph` start from `shared`, then add the tea’s name as `title`, its blurb as `description`, and `/cards/` with its slug and `.png` as `images`.',
            path: '/teas/mint', show: 'head',
            starter: N5_OGSITE(true, N5_TEA_PAGE(N5_OG_ALONE, '')),
            flow: [{ go: '/teas/mint' },
              { head: [{ sel: 'x-title', text: 'Mint | Teashop', msg: 'The tab should still say Mint | Teashop.' },
                { sel: 'meta[name=description]', attr: { content: 'Fresh peppermint leaves.' }, msg: 'The page’s description should be the tea’s blurb: `description: tea.blurb`.' },
                N5_OG('og:title', 'Mint', 'The card’s title should be the tea’s name.'),
                N5_OG('og:site_name', 'Teashop', 'The card has lost the site name: start `openGraph` with `...shared`.'),
                N5_OG('og:locale', 'en_GB', 'The card should keep the locale from `shared`.'),
                N5_OG('og:description', 'Fresh peppermint leaves.', 'The card’s text should be the tea’s blurb.'),
                N5_OG('og:image', 'https://teashop.example/cards/mint.png', 'The card’s picture should be `"/cards/" + tea.slug + ".png"`, made whole by `metadataBase`.')] },
              { go: '/' },
              { head: [N5_OG('og:image', 'https://teashop.example/cards/shop.png', 'The home page should still have the shop’s own card.')] }],
            nudge: 'Spread first, then the page’s own fields. Anything after the spread wins.',
            hint: 'Add `import { shared } from \'@/lib/shared\';` to the tea page. Return `{ title: tea.name, description: tea.blurb, openGraph: { ...shared, title: tea.name, description: tea.blurb, images: "/cards/" + tea.slug + ".png" } }`.',
            sol: N5_OGSITE(true, N5_TEA_PAGE(N5_OG_SPREAD, N5_TEA_DESC)) }
        ]
      },
      {
        id: 'n19l3', title: 'Build: a bakery ready to be found', blurb: 'Three stages: the site’s card, a card for every loaf, and the files for crawlers', build: true,
        steps: [
          { t: 'learn', h: 'Fresh bread, easy to find',
            md: 'A small bakery’s site has two loaves and no metadata at all. This build gives it a proper head on every page, a card for every loaf when it’s shared, and the two files that crawlers ask for, all from one place for the site’s address.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. In the root layout, export `metadata`: `metadataBase` from `SITE`, a title template `%s | Crumb` with the default `Crumb`, the description `Bread baked before dawn.`, and an `openGraph` that spreads `shared` and adds the title `Crumb`.',
            show: 'head',
            starter: N5_CRUMB0,
            flow: [{ head: [{ sel: 'x-title', text: 'Crumb', msg: 'The home page’s title should be the default, Crumb: `title: { template: "%s | Crumb", default: "Crumb" }`.' },
              { sel: 'meta[name=description]', attr: { content: 'Bread baked before dawn.' }, msg: 'The description should be Bread baked before dawn.' },
              N5_OG('og:title', 'Crumb', 'The card’s title should be Crumb.'),
              N5_OG('og:site_name', 'Crumb', 'The card should carry the site name from `shared`: spread it into `openGraph`.'),
              N5_OG('og:image', 'https://crumb.example/cards/crumb.png', 'The card’s picture should be a whole address: set `metadataBase: new URL(SITE)`.')] }],
            must: [[/metadataBase\s*:\s*new URL\(\s*SITE\s*\)/, 'Take `metadataBase` from `SITE`: `metadataBase: new URL(SITE)`, with `SITE` imported from `lib/site.js`.']],
            nudge: 'Everything that’s true of every page goes in the root layout, once.',
            hint: 'In `app/layout.js`: `import { SITE, shared } from \'@/lib/site\';` and `export const metadata = { metadataBase: new URL(SITE), title: { template: "%s | Crumb", default: "Crumb" }, description: "Bread baked before dawn.", openGraph: { ...shared, title: "Crumb" } };`.',
            sol: N5_CRUMB1 },
          { t: 'code', carry: true, q: 'Stage 2. Give each loaf’s page `generateMetadata`: the loaf’s name as the title, its blurb as the description, a canonical address of `/loaves/` and the slug, and an `openGraph` that spreads `shared`, then adds the name, the blurb, and `/cards/` with the slug and `.png` as its image.',
            path: '/loaves/rye', show: 'head',
            starter: N5_CRUMB1,
            flow: [{ go: '/loaves/rye' },
              { head: [{ sel: 'x-title', text: 'Dark rye | Crumb', msg: 'The rye page’s title should be Dark rye | Crumb: return `title: loaf.name`.' },
                { sel: 'link[rel=canonical]', attr: { href: 'https://crumb.example/loaves/rye' }, msg: 'The rye page should name its canonical address: `alternates: { canonical: "/loaves/" + slug }`.' },
                N5_OG('og:title', 'Dark rye', 'The rye card’s title should be Dark rye.'),
                N5_OG('og:description', 'Sour, dense, and keeps for days.', 'The rye card’s text should be its blurb.'),
                N5_OG('og:site_name', 'Crumb', 'The rye card has lost the site name: spread `shared` into its `openGraph`.'),
                N5_OG('og:image', 'https://crumb.example/cards/rye.png', 'The rye card’s picture should be `/cards/rye.png`, made whole.')] },
              { go: '/loaves/spelt' },
              { head: [N5_OG('og:image', 'https://crumb.example/cards/spelt.png', 'Every loaf should get a card of its own: spelt’s picture is `/cards/spelt.png`.')] },
              { go: '/' },
              { head: [N5_OG('og:image', 'https://crumb.example/cards/crumb.png', 'The home page should keep the bakery’s own card.')] }],
            must: [[/generateMetadata/, 'Work the loaf’s metadata out with `export async function generateMetadata({ params })`.']],
            nudge: 'The loaf comes from the address, so the metadata has to be worked out, not written down: `generateMetadata` gets the same `params` as the page.',
            hint: '`export async function generateMetadata({ params }) { const { slug } = await params; const loaf = findLoaf(slug); return { title: loaf.name, description: loaf.blurb, alternates: { canonical: "/loaves/" + slug }, openGraph: { ...shared, title: loaf.name, description: loaf.blurb, images: "/cards/" + slug + ".png" } }; }`, with `shared` imported from `lib/site.js`.',
            sol: N5_CRUMB2 },
          { t: 'code', carry: true, q: 'Stage 3. Add `app/robots.js`: every crawler may go everywhere but `/orders/`, and the sitemap is `SITE` with `/sitemap.xml`. Add `app/sitemap.js`: the home page, `SITE`, with priority 1, and each loaf at `SITE` and `/loaves/` and its slug, with `lastModified` from `baked`.',
            starter: N5_CRUMB2,
            flow: [{ api: '/robots.txt', text: /^Disallow: \/orders\/$/m, msg: 'robots.txt should say `Disallow: /orders/`.' },
              { api: '/robots.txt', text: /^Sitemap: https:\/\/crumb\.example\/sitemap\.xml$/m, msg: 'robots.txt should name the sitemap, `SITE + "/sitemap.xml"`.' },
              { api: '/sitemap.xml', text: /<loc>https:\/\/crumb\.example<\/loc>\n<priority>1<\/priority>/, msg: 'The sitemap should list the home page with priority 1: `{ url: SITE, priority: 1 }`.' },
              { api: '/sitemap.xml', text: /<loc>https:\/\/crumb\.example\/loaves\/rye<\/loc>\n<lastmod>2026-12-08(T[\d:.]+Z)?<\/lastmod>/, msg: 'The sitemap should list the rye page, with `lastModified: l.baked`.' },
              { api: '/sitemap.xml', text: /<loc>https:\/\/crumb\.example\/loaves\/spelt<\/loc>/, msg: 'Every loaf should be in the sitemap: map over `LOAVES`.' }],
            must: [[/SITE\s*\+\s*["']\/sitemap\.xml["']/, 'Build the sitemap’s address from `SITE`, so that the site’s address is written in one place.']],
            nudge: 'Both files import `SITE`. Change the address in `lib/site.js`, and the head, the cards, robots.txt and the sitemap all follow.',
            hint: '`app/robots.js` returns `{ rules: { userAgent: "*", allow: "/", disallow: "/orders/" }, sitemap: SITE + "/sitemap.xml" }`. `app/sitemap.js` returns `[{ url: SITE, priority: 1 }, ...LOAVES.map((l) => ({ url: SITE + "/loaves/" + l.slug, lastModified: l.baked }))]`.',
            sol: N5_CRUMB3,
            why: 'Every page has its own head, every loaf shares well, and crawlers are told where to go and what there is. The site’s address is written once, in `lib/site.js`, and everything else is worked out from it.' }
        ]
      }
    ]
  }
);

/* n20: ready for real visitors */
var N5_ICSS = '.frame,.thumb{position:relative;display:block;height:140px;margin:6px 0}.grid{list-style:none;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px}.divider{display:block;margin:8px 0}';
var N5_GARDEN = (img) => `// app/page.js
import Image from 'next/image';

export default function Page() {
  return (
    <main>
      <h1>The garden</h1>
` + img + `      <p>Open every weekend.</p>
    </main>
  );
}`;
var N5_IMG_SIZED = `      <Image src="/garden.jpg"
        alt="Roses along the path in June"
        width={1200} height={800} />
`;
var N5_IMG_FILL = `      <div className="frame">
        <Image src="/garden.jpg"
          alt="Roses along the path in June"
          fill sizes="(max-width: 600px) 100vw, 600px"
          style={{ objectFit: "cover" }} />
      </div>
`;
var N5_IMG_REMOTE = `      <Image
        src="https://photos.example/garden/rose.jpg"
        alt="A red rose, close up"
        width={800} height={600} />
`;
var N5_NEXTCFG = `// next.config.js
module.exports = {
  images: {
    remotePatterns: [
      new URL("https://photos.example/garden/**"),
    ],
  },
};

`;
var N5_IMG_FIRST = `      <Image src="/garden.jpg" preload
        alt="Roses along the path in June"
        width={1200} height={800} />
      <Image src="/leaves.png" alt=""
        className="divider"
        width={600} height={20} />
`;
var N5_GAL0 = N5_GARDEN(`      <Image src="/hero.jpg"
        alt="Our garden in June" />
      <Image src="/divider.png"
        width={600} height={20} />
      <Image
        src="https://photos.example/garden/rose.jpg"
        alt="A red rose"
        width={400} height={300} />
`);
var N5_GAL1 = N5_NEXTCFG + N5_GARDEN(`      <Image src="/hero.jpg" preload
        alt="Our garden in June"
        width={1200} height={600} />
      <Image src="/divider.png" alt=""
        width={600} height={20} />
      <Image
        src="https://photos.example/garden/rose.jpg"
        alt="A red rose"
        width={400} height={300} />
`);
/* n20l2: missing on purpose */
var N5_NF_ROOT = `
// app/not-found.js
export default function NotFound() {
  return <p>Nothing here. Try the shop.</p>;
}
`;
var N5_NF_TEAS = `
// app/teas/not-found.js
import Link from 'next/link';

export default function NoTea() {
  return (
    <div>
      <h1>No such tea</h1>
      <Link href="/teas">See every tea</Link>
    </div>
  );
}
`;
var N5_TEA_LIST = `
// app/teas/page.js
import Link from 'next/link';
import { TEAS } from '@/lib/teas';

export default function Teas() {
  return (
    <ul>
      {TEAS.map((t) => (
        <li key={t.slug}>
          <Link href={"/teas/" + t.slug}>
            {t.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
`;
var N5_NF_HOME = `
// app/page.js
import Link from 'next/link';

export default function Page() {
  return (
    <main>
      <h1>Teashop</h1>
      <p>
        <Link href="/teas/mint">Mint</Link>
      </p>
      <p>
        <Link href="/teas/oolong">Oolong</Link>
      </p>
      <p>
        <Link href="/nowhere">Nowhere</Link>
      </p>
    </main>
  );
}
`;
var N5_TEA_ONE = (head, check) => `
// app/teas/[slug]/page.js
` + (/notFound/.test(check) ? `import { notFound } from 'next/navigation';
` : ``) + `import { TEAS } from '@/lib/teas';
` + head + `
export default async function Tea({ params }) {
  const { slug } = await params;
  const tea = TEAS.find((t) => t.slug === slug);
` + check + `  return (
    <main>
      <h1>{tea.name}</h1>
      <p>{tea.blurb}</p>
    </main>
  );
}`;
var N5_STATIC = `
export const dynamicParams = false;

export async function generateStaticParams() {
  return TEAS.map((t) => ({ slug: t.slug }));
}
`;
var N5_NOTFOUND = `  if (!tea) notFound();
`;
var N5_NF_EX = N5_TEAS + N5_NF_ROOT + N5_NF_TEAS + N5_TEA_LIST + N5_NF_HOME + N5_TEA_ONE('', N5_NOTFOUND);
var N5_ST_EX = N5_TEAS + N5_NF_ROOT + N5_NF_TEAS + N5_TEA_LIST + N5_NF_HOME + N5_TEA_ONE(N5_STATIC, '');
var N5_NF0 = N5_TEAS + N5_NF_ROOT + N5_TEA_LIST + N5_NF_HOME + N5_TEA_ONE('', '');
var N5_NF1 = N5_TEAS + N5_NF_ROOT + N5_NF_TEAS + N5_TEA_LIST + N5_NF_HOME + N5_TEA_ONE(N5_STATIC, '');
/* n20l3: a gallery */
var N5_PHOTOS = `// lib/photos.js
export const PHOTOS = [
  { id: "rose", title: "A red rose",
    width: 800, height: 600 },
  { id: "pond", title: "The pond at dawn",
    width: 800, height: 533 },
  { id: "bees", title: "Bees on lavender",
    width: 600, height: 800 },
];
export const src = (p) =>
  "https://photos.example/garden/" + p.id + ".jpg";
export const findPhoto = (id) =>
  PHOTOS.find((p) => p.id === id);
`;
var N5_GHOME = (thumb) => `
// app/page.js
import Link from 'next/link';
` + (/Image/.test(thumb) ? `import Image from 'next/image';
` : ``) + `import { PHOTOS, src } from '@/lib/photos';
` + (/SIZES/.test(thumb) ? `
const SIZES = "(max-width: 600px) 50vw, 200px";
const COVER = { objectFit: "cover" };
` : ``) + `
export default function Page() {
  return (
    <main>
      <h1>The garden</h1>
      <ul className="grid">
        {PHOTOS.map((p) => (
          <li key={p.id}>
            <Link href={"/photos/" + p.id}>
              <span className="thumb">
` + thumb + `              </span>
              {p.title}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
`;
var N5_THUMB0 = `                <Image src={src(p)} alt={p.title}
                  width={200} height={150} />
`;
var N5_THUMB1 = `                <Image src={src(p)} alt=""
                  fill sizes={SIZES}
                  style={COVER} />
`;
var N5_GROOT = (meta) => `
// app/layout.js
` + (meta ? `import { SITE } from '@/lib/site';

export const metadata = {
  metadataBase: new URL(SITE),
};

` : ``) + `export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`;
var N5_GPHOTO = (canon) => `
// app/photos/not-found.js
export default function NoPhoto() {
  return <h1>No such photo</h1>;
}

// app/photos/[id]/page.js
import Image from 'next/image';
import { PHOTOS, src, findPhoto }
  from '@/lib/photos';

export const dynamicParams = false;

export async function generateStaticParams() {
  return PHOTOS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }) {
  const p = findPhoto((await params).id);
  return {
    title: p.title,
` + canon + `    openGraph: {
      images: [{ url: src(p), width: p.width,
        height: p.height, alt: p.title }],
    },
  };
}

export default async function Photo({ params }) {
  const p = findPhoto((await params).id);
  return (
    <main>
      <h1>{p.title}</h1>
      <Image src={src(p)} alt={p.title} preload
        width={p.width} height={p.height} />
    </main>
  );
}
`;
var N5_GSITE = `// lib/site.js
import "server-only";

export const SITE = process.env.SITE_URL;
if (!SITE) {
  throw new Error("SITE_URL is not set");
}

`;
var N5_GFILES = `
// app/robots.js
import { SITE } from '@/lib/site';

export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: SITE + "/sitemap.xml",
  };
}

// app/sitemap.js
import { SITE } from '@/lib/site';
import { PHOTOS } from '@/lib/photos';

export default function sitemap() {
  return [
    { url: SITE },
    ...PHOTOS.map((p) => ({
      url: SITE + "/photos/" + p.id,
    })),
  ];
}
`;
var N5_G0 = N5_PHOTOS + N5_GROOT(false) + N5_GHOME(N5_THUMB0);
var N5_G1 = N5_NEXTCFG + N5_PHOTOS + N5_GROOT(false) + N5_GHOME(N5_THUMB1);
var N5_G2 = N5_G1 + N5_GPHOTO('');
var N5_G3 = N5_NEXTCFG + N5_GSITE + N5_PHOTOS + N5_GROOT(true) + N5_GHOME(N5_THUMB1) + N5_GPHOTO(`    alternates: {
      canonical: "/photos/" + p.id,
    },
`) + N5_GFILES;
var N5_GENV = { SITE_URL: 'https://gallery.example' };

COURSE_NEXT.units.push(
  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'n20', title: 'Ready for real visitors',
    lessons: [
      {
        id: 'n20l1', title: 'Pictures that don’t jump', blurb: 'next/image: sizes, alt text, other sites’ pictures, and the one to load first',
        steps: [
          { t: 'learn', h: 'Why `next/image`', css: N5_ICSS,
            md: '`Image` from `next/image` draws an `<img>`, and does the work a good one needs. It makes smaller copies for smaller screens, in modern formats, and waits to load a picture until it’s nearly in view.\n\n`width` and `height` are the picture’s own size in pixels. The browser uses them to keep the right space before the picture arrives, so the text below doesn’t jump when it does. In the preview, pictures are grey stand-ins of the right shape.',
            code: N5_GARDEN(N5_IMG_SIZED) },
          { t: 'learn', h: 'No size, no picture', oops: true, css: N5_ICSS,
            md: 'Leave the size out, and Next.js stops with an error that names the picture.',
            code: N5_GARDEN(`      <Image src="/garden.jpg"
        alt="Roses along the path in June" />
`) },
          { t: 'choice', q: 'Why does `next/image` want `width` and `height`?',
            opts: ['To keep the right space while the picture loads', 'To set the size it’s shown at on every screen', 'To decide which file format to send', 'Because it can’t read a file’s size by itself'], a: 0,
            why: 'They give the shape, not the size on screen, which CSS decides. Knowing the shape early is what stops the page jumping.' },
          { t: 'learn', h: 'Size unknown: `fill`', css: N5_ICSS,
            md: 'When a picture should fill a box whatever its own size, use `fill` instead of `width` and `height`. The box needs `position: relative`, and the picture covers it; `objectFit: "cover"` crops rather than stretches.\n\n`sizes` tells the browser how wide the picture will be shown, here the whole screen on a phone and 600 pixels otherwise, so it can choose the smallest copy that will do.',
            code: N5_GARDEN(N5_IMG_FILL) },
          { t: 'learn', h: 'Pictures from other sites', oops: true, css: N5_ICSS,
            md: 'A picture from another site is refused, because Next.js would be resizing it for you, and so for anyone. Allow the sites you use in `next.config.js`.',
            code: N5_GARDEN(N5_IMG_REMOTE) },
          { t: 'learn', h: '`remotePatterns`', css: N5_ICSS,
            md: '`images.remotePatterns` in `next.config.js` lists what may be fetched. A `URL` with `**` at the end allows every picture under one folder of one site. Make it as narrow as you can: allowing a whole site, or every site, lets strangers use your server to resize their pictures.',
            code: N5_NEXTCFG + N5_GARDEN(N5_IMG_REMOTE) },
          { t: 'choice', q: 'Your pictures are all under https://cdn.example/shop/. Which pattern is best?',
            opts: ['`new URL("https://cdn.example/shop/**")`', '`new URL("https://cdn.example/**")`', '`{ hostname: "**" }`, which allows any site', '`{ protocol: "https" }`, with nothing else'], a: 0,
            why: 'Allow exactly what you use. Each wider pattern lets someone else’s pictures through your server.' },
          { t: 'learn', h: 'Alt text, and the picture to load first', css: N5_ICSS,
            md: '`alt` describes the picture for anyone who can’t see it; leaving it out logs an error, as the console shows when you try. A picture that only decorates gets `alt=""`, so that screen readers skip it.\n\nThe big picture at the top of a page is often the largest thing on it, and loading it late makes the page feel slow. `preload` starts it at once. Next.js 16 added `preload`; the older `priority` still works, but is deprecated.',
            code: N5_GARDEN(N5_IMG_FIRST) },
          { t: 'blank', q: 'Start loading the main picture straight away', code: `<Image src="/hero.jpg" ___\n  alt="The shop on a summer morning"\n  width={1200} height={600} />`, gaps: ['preload'],
            opts: ['preload', 'priority', 'eager', 'fill'],
            why: '`preload` is the Next.js 16 name. `priority` did the same job before, and is deprecated; `eager` is a value of `loading`, not a prop of its own.' },
          { t: 'code', q: 'This gallery page won’t draw. Give the main picture, `/hero.jpg`, its size, 1200 by 600, and `preload` it. Give the divider an empty `alt`, since it’s only decoration. Allow the rose from https://photos.example/garden/ with a `next.config.js` whose `remotePatterns` covers that folder and no more.',
            css: N5_ICSS,
            starter: N5_GAL0,
            flow: [{ dom: [{ sel: 'img', count: 3, msg: 'All three pictures should be drawn.' }, { sel: 'img[data-src="/hero.jpg"]', attr: { width: '1200', height: '600' }, msg: 'The main picture should be 1200 by 600: `width={1200} height={600}`.' }, { sel: 'img[data-src="/hero.jpg"]:not([loading])', msg: 'The main picture should load at once: add `preload`.' }, { sel: 'img[data-src="/divider.png"]', attr: { alt: '' }, msg: 'The divider is only decoration, so give it `alt=""`.' }, { sel: 'img[data-src="https://photos.example/garden/rose.jpg"]', attr: { alt: 'A red rose' }, msg: 'The rose should be drawn, with its alt text.' }] }],
            must: [[/\/\/ next\.config\.js[\s\S]*remotePatterns[\s\S]*photos\.example\/garden\//, 'Allow the rose’s folder in `next.config.js`: `images: { remotePatterns: [new URL("https://photos.example/garden/**")] }`.']],
            mustNot: [[/hostname\s*:\s*["']\*\*?["']|new URL\(\s*["']https:\/\/photos\.example\/\*\*["']\s*\)/, 'That pattern is wider than it needs to be. Allow only the garden folder: `new URL("https://photos.example/garden/**")`.']],
            nudge: 'Three pictures, three different fixes, and one new file for the third.',
            hint: 'Give the hero `width={1200} height={600} preload`, the divider `alt=""`, and add a file: `// next.config.js` with `module.exports = { images: { remotePatterns: [new URL("https://photos.example/garden/**")] } };`.',
            sol: N5_GAL1 }
        ]
      },
      {
        id: 'n20l2', title: 'Missing on purpose', blurb: 'A not-found page for each section, and only the pages you made',
        steps: [
          { t: 'learn', h: 'The nearest `not-found.js`',
            md: '`notFound()` from `next/navigation` stops the page and shows the nearest `not-found.js` above it, here the one in `app/teas/`, which can say something useful about teas. An address that matches no page at all gets the root’s `app/not-found.js`.\n\nTry all three links. Both missing pages answer with status 404, as a missing page should. (A page that has already started streaming keeps its 200, and Next.js adds a `noindex` tag instead.)',
            code: N5_NF_EX },
          { t: 'choice', q: 'There are `app/not-found.js` and `app/teas/not-found.js`. `/teas/[slug]/page.js` calls `notFound()`. Which shows?',
            opts: ['`app/teas/not-found.js`, the nearest one above the page', '`app/not-found.js`, since it’s the root one', 'Both, one inside the other', 'Neither: `notFound()` shows a plain 404'], a: 0,
            why: 'Like `error.js` and `loading.js`, it’s the nearest one up the folders that counts. The root one is for addresses that match nothing.' },
          { t: 'learn', h: 'Only the pages you know',
            md: '`generateStaticParams` lists the slugs a dynamic route has, so that Next.js can build those pages ahead of time. With `export const dynamicParams = false;` beside it, any other slug is a 404 straight away, without the page running at all, so it can’t trip over a tea that doesn’t exist.\n\nOne caution: with Cache Components switched on, as in Level 3, `dynamicParams` isn’t available, and you call `notFound()` instead, as in the last example.',
            code: N5_ST_EX },
          { t: 'choice', q: 'A page has `generateStaticParams` returning mint and sencha, and `dynamicParams = false`. Someone opens `/teas/oolong`. What happens?',
            opts: ['A 404, and the page itself never runs', 'The page runs with `slug` set to oolong', 'Next.js builds an oolong page there and then', 'The visitor is sent on to `/teas/mint`'], a: 0,
            why: 'With `dynamicParams` false, the list is the whole truth. Anything else is missing, and the nearest `not-found.js` shows.' },
          { t: 'blank', q: 'Make every slug that isn’t listed a 404', code: `export const dynamicParams = ___;\n\nexport async function generateStaticParams() {\n  return TEAS.map((t) => ({ slug: t.slug }));\n}`, gaps: ['false'],
            opts: ['false', 'true', '404', '"strict"'],
            why: 'The default, `true`, would make a page for any slug when it’s first asked for. `false` turns the unknown ones away.' },
          { t: 'code', q: 'Open a tea that doesn’t exist, and this page crashes. Give the tea section its own `app/teas/not-found.js`: a heading, `No such tea`, and a link back to `/teas`. In the tea page, list the slugs with `generateStaticParams` and set `dynamicParams` to false. Addresses outside the section keep the root’s page.',
            starter: N5_NF0,
            flow: [{ go: '/teas/sencha' },
              { dom: [{ sel: 'h1', text: 'Sencha', msg: 'A real tea, /teas/sencha, should still show its page.' }] },
              { go: '/teas/oolong' },
              { dom: [{ sel: 'h1', text: 'No such tea', msg: 'A tea that doesn’t exist should show `app/teas/not-found.js`, with the heading No such tea.' }, { sel: 'a[href="/teas"]', msg: 'The tea section’s not-found page should link back to /teas.' }] },
              { title: '404', msg: 'A missing tea should be a 404.' },
              { go: '/nowhere' },
              { dom: [{ sel: 'p', text: 'Nothing here. Try the shop.', msg: 'An address outside the tea section should still get the root’s not-found page.' }, { sel: 'h1', text: 'No such tea', count: 0, msg: 'The tea section’s page is for teas only.' }] }],
            must: [[/generateStaticParams/, 'List the slugs with `export async function generateStaticParams() { … }`.'], [/dynamicParams\s*=\s*false/, 'Turn every other slug away with `export const dynamicParams = false;`.']],
            nudge: 'One new file in `app/teas/`, and two new exports in the tea page.',
            hint: 'Add `// app/teas/not-found.js` with a component that returns `<div><h1>No such tea</h1><Link href="/teas">See every tea</Link></div>`, importing `Link`. In the tea page: `export const dynamicParams = false;` and `export async function generateStaticParams() { return TEAS.map((t) => ({ slug: t.slug })); }`.',
            sol: N5_NF1 }
        ]
      },
      {
        id: 'n20l3', title: 'Build: a garden gallery ready to ship', blurb: 'Three stages: thumbnails that fit, a page for every photo, and the site’s address from its settings', build: true,
        steps: [
          { t: 'learn', h: 'The last few things',
            md: 'A garden’s photo gallery, from another site’s pictures, is nearly ready to go live. This build makes its pictures behave, gives every photo a page, a card and a proper 404, and takes the site’s address from the environment, so the same code works on your machine and on the real site.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. The thumbnails won’t draw, because the photos’ site isn’t allowed, and each is fixed at 200 by 150 whatever the screen. Allow https://photos.example/garden/ in `next.config.js`. Make each `Image` fill its `.thumb` box instead, with `sizes` of `(max-width: 600px) 50vw, 200px` and `objectFit: "cover"`. Give them `alt=""`: each link already says the photo’s title, and a screen reader would read it twice.',
            css: N5_ICSS,
            starter: N5_G0,
            flow: [{ dom: [{ sel: 'img[data-nimg="fill"]', count: 3, msg: 'Each thumbnail should be an `Image` with `fill`, inside its `.thumb` box.' }, { sel: 'img[alt=""]', count: 3, msg: 'Each thumbnail should have `alt=""`, since the link’s text already names the photo.' }, { sel: 'img', attr: { sizes: /200px/ }, msg: 'Tell the browser how wide each thumbnail is shown: `sizes="(max-width: 600px) 50vw, 200px"`.' }, { sel: 'a', text: 'The pond at dawn', msg: 'Each link should still be named by the photo’s title alone.' }] }],
            must: [[/\/\/ next\.config\.js[\s\S]*remotePatterns[\s\S]*photos\.example\/garden\//, 'Allow the garden folder in `next.config.js`: `remotePatterns: [new URL("https://photos.example/garden/**")]`.'], [/from\s+['"]next\/image['"]/, 'Import `Image` from `next/image`.']],
            nudge: 'The `.thumb` box already has `position: relative` and a height, which is all `fill` needs.',
            hint: 'Add `// next.config.js` with `module.exports = { images: { remotePatterns: [new URL("https://photos.example/garden/**")] } };`. In the page, add `const SIZES = "(max-width: 600px) 50vw, 200px";` and `const COVER = { objectFit: "cover" };`, and make each thumbnail `<Image src={src(p)} alt="" fill sizes={SIZES} style={COVER} />`.',
            sol: N5_G1 },
          { t: 'code', carry: true, q: 'Stage 2. Add `app/photos/[id]/page.js`: the photo’s title in an `<h1>`, then its `Image` at its own `width` and `height`, with its title as `alt`, and `preload`. List the ids with `generateStaticParams`, with `dynamicParams` false, and add `app/photos/not-found.js` with the heading `No such photo`. `generateMetadata` gives the title, and an Open Graph image with the photo’s address, size and title.',
            css: N5_ICSS, path: '/photos/pond', show: 'head',
            starter: N5_G1,
            flow: [{ go: '/photos/pond' },
              { dom: [{ sel: 'h1', text: 'The pond at dawn', msg: '/photos/pond should show its title, The pond at dawn, in an `<h1>`.' }, { sel: 'img[data-src="https://photos.example/garden/pond.jpg"]', attr: { width: '800', height: '533', alt: 'The pond at dawn' }, msg: 'The photo should be drawn at its own size, 800 by 533, with its title as `alt`.' }, { sel: 'img:not([loading])', msg: 'The photo is the main thing on its page: `preload` it.' }] },
              { head: [{ sel: 'x-title', text: 'The pond at dawn', msg: 'The page’s title should be the photo’s title.' }, N5_OG('og:image', 'https://photos.example/garden/pond.jpg', 'The card’s picture should be the photo itself: `openGraph: { images: [{ url: src(p), … }] }`.'), N5_OG('og:image:width', '800', 'Give the card’s picture its width.'), N5_OG('og:image:height', '533', 'Give the card’s picture its height.'), N5_OG('og:image:alt', 'The pond at dawn', 'Give the card’s picture its title as `alt`.')] },
              { go: '/photos/cat' },
              { dom: [{ sel: 'h1', text: 'No such photo', msg: 'A photo that doesn’t exist should show `app/photos/not-found.js`: No such photo.' }] },
              { title: '404', msg: 'A missing photo should be a 404.' }],
            must: [[/dynamicParams\s*=\s*false/, 'Turn unknown ids away with `export const dynamicParams = false;`.'], [/generateStaticParams/, 'List the ids with `generateStaticParams`.']],
            nudge: 'Everything the page needs comes from `findPhoto` and `src`, which `lib/photos.js` already has.',
            hint: 'In `app/photos/[id]/page.js`: `export const dynamicParams = false;`, `export async function generateStaticParams() { return PHOTOS.map((p) => ({ id: p.id })); }`, `generateMetadata` returning `{ title: p.title, openGraph: { images: [{ url: src(p), width: p.width, height: p.height, alt: p.title }] } }`, and the page: `<h1>{p.title}</h1>` and `<Image src={src(p)} alt={p.title} preload width={p.width} height={p.height} />`.',
            sol: N5_G2 },
          { t: 'code', carry: true, q: 'Stage 3. Take the site’s address from the `SITE_URL` environment variable, in a server-only `lib/site.js` that throws `SITE_URL is not set` when it’s missing. Use it for `metadataBase` in the root layout, give each photo’s page a canonical address of `/photos/` and its id, and write `app/robots.js` and `app/sitemap.js` from it: every crawler everywhere, and the home page and each photo’s page.',
            css: N5_ICSS, env: N5_GENV, path: '/photos/rose', show: 'head',
            starter: N5_G2,
            flow: [{ go: '/photos/rose' },
              { head: [{ sel: 'link[rel=canonical]', attr: { href: 'https://gallery.example/photos/rose' }, msg: 'The rose’s page should name its canonical address, made whole from `SITE_URL`: `alternates: { canonical: "/photos/" + p.id }`, with `metadataBase: new URL(SITE)` in the root layout.' }] },
              { api: '/robots.txt', text: /^Sitemap: https:\/\/gallery\.example\/sitemap\.xml$/m, msg: 'robots.txt should name the sitemap at the address from `SITE_URL`: `SITE + "/sitemap.xml"`.' },
              { api: '/sitemap.xml', text: /<loc>https:\/\/gallery\.example<\/loc>/, msg: 'The sitemap should list the home page, `SITE`.' },
              { api: '/sitemap.xml', text: /<loc>https:\/\/gallery\.example\/photos\/bees<\/loc>/, msg: 'The sitemap should list a page for every photo.' }],
            must: [[/process\.env\.SITE_URL/, 'Read the address from the environment: `process.env.SITE_URL`.'], [/import\s+["']server-only["']/, 'Make `lib/site.js` server-only.'], [/throw\s+new\s+Error\s*\(\s*["']SITE_URL is not set["']\s*\)/, 'Stop at once when the setting is missing: `if (!SITE) throw new Error("SITE_URL is not set");`.']],
            nudge: 'One setting, read in one file, and imported everywhere that needs the address. A missing setting should fail loudly at the start, not quietly in a sitemap.',
            hint: '`// lib/site.js`: `import "server-only"; export const SITE = process.env.SITE_URL; if (!SITE) { throw new Error("SITE_URL is not set"); }`. In the root layout, `export const metadata = { metadataBase: new URL(SITE) };`. In the photo’s `generateMetadata`, add `alternates: { canonical: "/photos/" + p.id }`. Then `app/robots.js` and `app/sitemap.js`, each importing `SITE`.',
            sol: N5_G3,
            why: 'That completes Level 5, and the Next.js course. From a first page to a site that guards its data, answers other programs properly, shares well, and ships with its pictures, its 404s and its settings in order: that’s a Next.js app ready for real visitors.' }
        ]
      }
    ]
  }
);
