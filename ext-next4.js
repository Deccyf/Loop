/* Next.js, Level 4 (units 13 to 16): streaming the slow parts of a page and avoiding waterfalls; pages in two languages, with proxy.js
   choosing for the visitor; long lists with pages, search and sorting in the address; and getting ready to ship, with route groups and after().
   The practice engine gained what this level needs: Server Components inside Server Components (awaited when async), <Suspense> that
   streams its part in later, React's cache and use, request headers for a step (`headers`), and after() from next/server.
   Facts checked against nextjs.org on 8 December 2026: Fetching Data, Internationalization and after. */
var N4_PAUSE = `const pause = (ms) =>
  new Promise((r) => setTimeout(r, ms));
`;
/* n13l1: a teapot, and a recipe */
var N4_TEA_DB = `// lib/db.js
` + N4_PAUSE + `
export async function getTeapot() {
  await pause(100);
  return { name: "Blue teapot", price: 24 };
}

export async function getReviews() {
  await pause(1200);
  return ["Pours well", "Lovely colour"];
}
`;
var N4_TEA0 = N4_TEA_DB + `
// app/page.js
import { getTeapot, getReviews } from '@/lib/db';

export default async function Page() {
  const teapot = await getTeapot();
  const reviews = await getReviews();
  return (
    <main>
      <h1>{teapot.name}</h1>
      <p>£{teapot.price}</p>
      <h2>Reviews</h2>
      <ul>
        {reviews.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </main>
  );
}`;
var N4_TEA1 = N4_TEA_DB + `
// app/page.js
import { Suspense } from 'react';
import { getTeapot, getReviews } from '@/lib/db';

async function Reviews() {
  const reviews = await getReviews();
  return (
    <ul>
      {reviews.map((r) => (
        <li key={r}>{r}</li>
      ))}
    </ul>
  );
}

export default async function Page() {
  const teapot = await getTeapot();
  return (
    <main>
      <h1>{teapot.name}</h1>
      <p>£{teapot.price}</p>
      <h2>Reviews</h2>
      <Suspense fallback={<p>Loading reviews…</p>}>
        <Reviews />
      </Suspense>
    </main>
  );
}`;
var N4_SOUP_DB = `// lib/db.js
` + N4_PAUSE + `
export async function getRecipe() {
  await pause(10);
  return {
    name: "Leek soup",
    steps: ["Soften the leeks", "Add stock",
      "Simmer for 20 minutes"],
  };
}

export async function getComments() {
  await pause(300);
  return ["Lovely and warm", "Add more pepper"];
}
`;
var N4_SOUP0 = N4_SOUP_DB + `
// app/page.js
import { getRecipe, getComments } from '@/lib/db';

export default async function Page() {
  const recipe = await getRecipe();
  const comments = await getComments();
  return (
    <main>
      <h1>{recipe.name}</h1>
      <ol>
        {recipe.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <h2>Comments</h2>
      <ul className="comments">
        {comments.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </main>
  );
}`;
var N4_SOUP1 = N4_SOUP_DB + `
// app/page.js
import { Suspense } from 'react';
import { getRecipe, getComments } from '@/lib/db';

async function Comments() {
  const comments = await getComments();
  return (
    <ul className="comments">
      {comments.map((c) => (
        <li key={c}>{c}</li>
      ))}
    </ul>
  );
}

export default async function Page() {
  const recipe = await getRecipe();
  return (
    <main>
      <h1>{recipe.name}</h1>
      <ol>
        {recipe.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <h2>Comments</h2>
      <Suspense fallback={
        <p className="wait">Loading comments…</p>
      }>
        <Comments />
      </Suspense>
    </main>
  );
}`;
/* n13l2: waterfalls */
var N4_LOG_DB = `// lib/db.js
` + N4_PAUSE + `
const log = [];
export const readLog = () => log.join(", ");

export async function getWeather() {
  log.push("weather asked");
  await pause(300);
  log.push("weather back");
  return "Rain, 9°C";
}

export async function getNews() {
  log.push("news asked");
  await pause(150);
  log.push("news back");
  return "Bridge reopens";
}
`;
var N4_LOG_PAGE = (get) => N4_LOG_DB + `
// app/page.js
import { getWeather, getNews, readLog }
  from '@/lib/db';

export default async function Page() {
` + get + `  return (
    <main>
      <p>Weather: {weather}</p>
      <p>News: {news}</p>
      <p className="log">{readLog()}</p>
    </main>
  );
}`;
var N4_SEQ = `  const weather = await getWeather();
  const news = await getNews();
`;
var N4_PAR = `  const w = getWeather();
  const n = getNews();
  const [weather, news] = await Promise.all([w, n]);
`;
var N4_TEAM = `// lib/db.js
` + N4_PAUSE + `
export async function getTeam(slug) {
  await pause(100);
  return { id: 7, name: "Riverside Rovers" };
}

export async function getPlayers(teamId) {
  await pause(900);
  return ["Ali", "Bea", "Cal"];
}

// app/page.js
import { Suspense } from 'react';
import { getTeam, getPlayers } from '@/lib/db';

async function Players({ teamId }) {
  const players = await getPlayers(teamId);
  return (
    <ul>
      {players.map((p) => <li key={p}>{p}</li>)}
    </ul>
  );
}

export default async function Page() {
  const team = await getTeam("rovers");
  return (
    <main>
      <h1>{team.name}</h1>
      <Suspense fallback={<p>Loading players…</p>}>
        <Players teamId={team.id} />
      </Suspense>
    </main>
  );
}`;
var N4_CACHE_EX = (wrap) => `// lib/db.js
` + (wrap ? `import { cache } from 'react';
` : '') + N4_PAUSE + `
let asked = 0;
export const timesAsked = () => asked;

export const getUser = ` + (wrap ? `cache(` : '') + `async (id) => {
  asked++;
  await pause(100);
  return { id: id, name: "Ann" };
}` + (wrap ? ')' : '') + `;

// app/page.js
import { getUser, timesAsked } from '@/lib/db';

async function Greeting() {
  const user = await getUser(1);
  return <h1>Hello, {user.name}</h1>;
}

async function Footer() {
  const user = await getUser(1);
  return (
    <p>Signed in as {user.name}. Database
      lookups: {timesAsked()}</p>
  );
}

export default function Page() {
  return (
    <main>
      <Greeting />
      <Footer />
    </main>
  );
}`;
/* n13l3: the dashboard */
var N4_DASH_DB = (wrap) => `// lib/db.js
` + (wrap ? `import { cache } from 'react';
` : '') + N4_PAUSE + `
let looked = 0;
export const lookups = () => looked;

export const getUser = ` + (wrap ? `cache(` : '') + `async () => {
  looked++;
  await pause(10);
  return { id: 3, name: "Ann" };
}` + (wrap ? ')' : '') + `;

export async function getOrders(userId) {
  await pause(300);
  return ["Teapot", "Two mugs"];
}

export async function getOffer(partner) {
  await pause(150);
  if (partner === "Kettles4U") {
    throw new Error("Kettles4U is down");
  }
  return partner + ": 10% off";
}
`;
var N4_DASH_PAGE = (imp, comps, body) => `
// app/page.js
` + imp + `
` + comps + `export default async function Page() {
` + body + `}`;
var N4_D0 = N4_DASH_DB(false) + N4_DASH_PAGE(`import { getUser, getOrders, getOffer, lookups }
  from '@/lib/db';
`, '', `  const user = await getUser();
  const orders = await getOrders(user.id);
  const offer = await getOffer("Cupboard Co");
  return (
    <main>
      <h1>Hello, {user.name}</h1>
      <h2>Your orders</h2>
      <ul className="orders">
        {orders.map((o) => <li key={o}>{o}</li>)}
      </ul>
      <h2>Offers</h2>
      <p className="offer">{offer}</p>
    </main>
  );
`);
var N4_ORDERS = (asked) => `async function Orders() {
  const user = await getUser();
  const orders = await getOrders(user.id);
  return (
    <div>
      <ul className="orders">
        {orders.map((o) => <li key={o}>{o}</li>)}
      </ul>
` + (asked ? `      <p className="asked">
        User lookups: {lookups()}
      </p>
` : '') + `    </div>
  );
}

`;
var N4_OFFERS1 = `async function Offers() {
  const offer = await getOffer("Cupboard Co");
  return <p className="offer">{offer}</p>;
}

`;
var N4_OFFERS3 = `const PARTNERS = ["Cupboard Co", "Kettles4U",
  "Mug Hut"];

async function Offers() {
  const results = await Promise.allSettled(
    PARTNERS.map((p) => getOffer(p)));
  const good = results.filter(
    (r) => r.status === "fulfilled");
  const down = results.length - good.length;
  return (
    <div>
      {good.map((r) => (
        <p className="offer" key={r.value}>
          {r.value}
        </p>
      ))}
      {down > 0 && (
        <p className="down">
          {down} partner unavailable
        </p>
      )}
    </div>
  );
}

`;
var N4_DASH_BODY = `  const user = await getUser();
  return (
    <main>
      <h1>Hello, {user.name}</h1>
      <h2>Your orders</h2>
      <Suspense fallback={
        <p className="wait">Loading orders…</p>
      }>
        <Orders />
      </Suspense>
      <h2>Offers</h2>
      <Suspense fallback={
        <p className="wait">Loading offers…</p>
      }>
        <Offers />
      </Suspense>
    </main>
  );
`;
var N4_DIMP = `import { Suspense } from 'react';
import { getUser, getOrders, getOffer, lookups }
  from '@/lib/db';
`;
var N4_D1 = N4_DASH_DB(false) + N4_DASH_PAGE(N4_DIMP, N4_ORDERS(false) + N4_OFFERS1, N4_DASH_BODY);
var N4_D2 = N4_DASH_DB(true) + N4_DASH_PAGE(N4_DIMP, N4_ORDERS(true) + N4_OFFERS1, N4_DASH_BODY);
var N4_D3 = N4_DASH_DB(true) + N4_DASH_PAGE(N4_DIMP, N4_ORDERS(true) + N4_OFFERS3, N4_DASH_BODY);

COURSE_NEXT.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'n13', title: 'Streaming',
    lessons: [
      {
        id: 'n13l1', title: 'The slow part streams in', blurb: 'Show the page at once, and let the slow parts arrive when they’re ready',
        steps: [
          { t: 'learn', h: 'A page that waits for everything',
            md: 'This page awaits the teapot, which is quick, and then the reviews, which are slow. Nothing can be sent until the page’s function has finished, so the visitor stares at nothing until the slowest piece of data arrives.\n\nPress Run, and count how long the page stays empty.',
            code: N4_TEA0 },
          { t: 'learn', h: 'Stream the slow part',
            md: 'Move the slow part into an async component of its own, and wrap it in `<Suspense>`. Next.js sends the rest of the page straight away, with the `fallback` where the reviews will go. When the reviews are ready, it sends them down the same connection, and they take the fallback’s place. This is called streaming.\n\nA component inside a component can be async too, as long as it’s a Server Component.',
            code: N4_TEA1 },
          { t: 'choice', q: 'With the reviews inside a `<Suspense>`, what does the visitor see first?',
            opts: ['The teapot, with the fallback where the reviews will go', 'Nothing, until the reviews arrive', 'The reviews, and then the teapot', 'An error, because the page is async'], a: 0,
            why: 'Everything outside the Suspense is sent at once. Only the part inside it waits, and the fallback stands in for it meanwhile.' },
          { t: 'blank', q: 'Show a message while the reviews load', code: `<Suspense ___={<p>Loading reviews…</p>}>\n  <Reviews />\n</Suspense>`, gaps: ['fallback'],
            opts: ['fallback', 'loading', 'waiting', 'placeholder'],
            why: 'It’s the same `Suspense` as in React. In a Server Component, it marks where the page can be split up and sent in pieces.' },
          { t: 'learn', h: '`loading.js`, or `<Suspense>`?',
            md: 'Level 2’s `loading.js` is a Suspense too: Next.js wraps the whole page in one, with the loading file as its fallback. That’s quick to add, but nothing of the page shows until all of it is ready.\n\nA `<Suspense>` placed right round the slow part lets everything else show at once, and the Next.js docs recommend putting it as close to the slow data as you can. A page can have several, each streaming in on its own.' },
          { t: 'choice', q: 'A page has a quick heading and a slow list of results. Where should the Suspense go?',
            opts: ['Round the slow list only', 'Round the whole page', 'Round the heading only', 'Nowhere: `loading.js` is always better'], a: 0,
            why: 'The tighter the Suspense, the more of the page shows straight away. Only the part that’s waiting needs a fallback.' },
          { t: 'learn', h: 'A fallback worth looking at',
            md: 'A good fallback looks like what’s coming: grey bars the size of the lines of text, or the heading of the section with a short message under it. The page then doesn’t jump about when the real thing arrives, and the visitor can see the app is working.' },
          { t: 'code', q: 'This recipe page waits for the comments, which are slow, before it shows anything. Move the comments into an async component of their own, `Comments`, and wrap it in a `<Suspense>` whose fallback is `<p className="wait">Loading comments…</p>`, so that the recipe shows at once.',
            starter: N4_SOUP0,
            must: [[/async\s+function\s+Comments\s*\(/, 'Make an async component for the comments: `async function Comments() { … }`, which awaits `getComments()` itself.'], [/<Suspense\b/, 'Wrap `<Comments />` in `<Suspense fallback={…}>`, imported from `react`.']],
            flow: [{ go: '/nowhere' }, { go: '/', during: [{ sel: 'h1', text: 'Leek soup', msg: 'The recipe should show at once, without waiting for the comments. Stop the page awaiting `getComments()`: only `Comments` should wait for them.' }] },
              { dom: [{ sel: 'h1', text: 'Leek soup', msg: 'The recipe should show.' },
                { sel: '.wait', text: /^Loading comments/, msg: 'While the comments are on their way, `<p className="wait">Loading comments…</p>` should show in their place.' },
                { sel: '.comments li', count: 0, msg: 'The comments shouldn’t be there yet: they take a moment to arrive.' }] },
              { wait: 450 },
              { dom: [{ sel: '.comments li', count: 2, msg: 'Once they arrive, the two comments should show, in `<ul className="comments">`.' }, { sel: '.wait', count: 0, msg: 'Once the comments are in, the fallback should go.' }, { sel: 'ol li', count: 3, msg: 'The recipe’s three steps should still show.' }] }],
            nudge: 'The page itself should only await what it needs for the part that shows at once. The comments get a component of their own, which does its own waiting.',
            hint: 'Write `async function Comments() { const comments = await getComments(); return <ul className="comments">…</ul>; }`. In the page, remove the `getComments` line, and in place of the list: `<Suspense fallback={<p className="wait">Loading comments…</p>}><Comments /></Suspense>`. Import `Suspense` from `react`.',
            sol: N4_SOUP1 }
        ]
      },
      {
        id: 'n13l2', title: 'No more waterfalls', blurb: 'Start slow requests together, rather than one after another',
        steps: [
          { t: 'learn', h: 'One after another',
            md: 'This page needs the weather and the news, and neither depends on the other. But each `await` waits for its request to finish before the next line runs, so the news isn’t even asked for until the weather is back. The log at the bottom shows the order.\n\nRequests that queue up like this are called a waterfall. The page takes as long as all of them added together.',
            code: N4_LOG_PAGE(N4_SEQ) },
          { t: 'learn', h: 'Start both, then wait',
            md: 'A request starts the moment its function is called. Call both first, without `await`, and they run side by side. Then `Promise.all` waits until both are done, and hands back their answers in the same order.\n\nNow the page takes as long as the slowest request, not the two added together. Look at the order in the log.',
            code: N4_LOG_PAGE(N4_PAR) },
          { t: 'choice', q: 'One request takes 300 milliseconds and another 150. Roughly how long does the page wait, one after another, and with `Promise.all`?',
            opts: ['450, and 300', '300, and 450', '450 both times', '150, and 300'], a: 0,
            why: 'One after another, the times add up. Side by side, the page waits for the slower one.' },
          { t: 'blank', q: 'Wait for both at once', code: `const a = getWeather();\nconst b = getNews();\nconst [weather, news] = await Promise.___([a, b]);`, gaps: ['all'],
            opts: ['all', 'any', 'race', 'each'],
            why: '`Promise.all` gives back every answer, in order. If any one of them fails, the whole thing fails, which the build at the end of this unit deals with.' },
          { t: 'learn', h: 'When one needs the other',
            md: 'Sometimes a waterfall can’t be helped: the players can’t be asked for until the team’s id is known. Then stream the second part. The page shows the team as soon as it has it, and the players arrive in their own time inside a Suspense.',
            code: N4_TEAM },
          { t: 'learn', h: 'Asking twice, paying once',
            md: 'Two components on this page both need the user. Fetching where it’s needed keeps each component self-contained, but it asks the database twice.\n\nWrapping the function in React’s `cache` fixes that: during one request, calls with the same arguments share one answer. The next visit is a new request, and asks again. That’s different from `"use cache"`, which keeps answers between visits.',
            code: N4_CACHE_EX(true) },
          { t: 'choice', q: 'What does wrapping a database function in React’s `cache` do?',
            opts: ['Calls with the same arguments share one answer, within one request', 'Keeps the answer for every visitor, for hours', 'Runs the function in the browser', 'Starts the function before the page is opened'], a: 0,
            why: 'React’s `cache` only lasts for one request, so it can never show one visitor another’s data. Keeping answers between requests is the job of `"use cache"`.' },
          { t: 'fix', q: 'This page asks for the weather, and only then for the news, though neither needs the other. Start both requests together, and wait for both with `Promise.all`. The log shows the order things happen in.',
            starter: N4_LOG_PAGE(N4_SEQ),
            must: [[/Promise\.all\s*\(/, 'Wait for both with `const [weather, news] = await Promise.all([w, n]);`.']],
            flow: [{ go: '/' },
              { dom: [{ sel: '.log', text: 'weather asked, news asked, news back, weather back', msg: 'Both should be asked for before either comes back, so the log should read weather asked, news asked, news back, weather back. Call both functions without `await` first, and then await `Promise.all` of the two.' },
                { sel: 'p', text: 'Weather: Rain, 9°C', msg: 'The weather should still show.' }, { sel: 'p', text: 'News: Bridge reopens', msg: 'The news should still show.' }] }],
            nudge: 'An `await` in front of a call holds everything up until that call is done. Make both calls before any waiting happens.',
            hint: '`const w = getWeather();`, `const n = getNews();`, then `const [weather, news] = await Promise.all([w, n]);`.',
            sol: N4_LOG_PAGE(N4_PAR) }
        ]
      },
      {
        id: 'n13l3', title: 'Build: a dashboard that streams', blurb: 'Three stages: stream each part, look the user up once, and survive a partner that’s down', build: true,
        steps: [
          { t: 'learn', h: 'Hello, orders and offers',
            md: 'This build makes an account dashboard: a greeting, your orders, and offers from partner shops. Each comes from somewhere slow, and one partner is having a bad day.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. The page waits for everything. Show the greeting at once, and stream the rest: an async `Orders` component that gets the user and their orders, and an async `Offers` component that gets the Cupboard Co offer, each in its own `<Suspense>` with the fallback `<p className="wait">Loading orders…</p>` or `<p className="wait">Loading offers…</p>`.',
            starter: N4_D0,
            must: [[/async\s+function\s+Orders\s*\(/, 'Make an async component, `async function Orders() { … }`, that gets the user and the orders itself.'], [/async\s+function\s+Offers\s*\(/, 'Make an async component, `async function Offers() { … }`, for the offer.'], [/<Suspense\b/, 'Wrap each of the two components in a `<Suspense>`, imported from `react`.']],
            flow: [{ go: '/nowhere' }, { go: '/', during: [{ sel: 'h1', text: 'Hello, Ann', msg: 'The greeting should show at once. The page should only await `getUser()`.' }] },
              { dom: [{ sel: 'h1', text: 'Hello, Ann', msg: 'The greeting should show.' }, { sel: '.wait', count: 2, msg: 'While they load, both fallbacks should show: Loading orders… and Loading offers…, each in a `<p className="wait">`.' }, { sel: '.orders li', count: 0, msg: 'The orders take a moment, so they shouldn’t be there yet.' }] },
              { wait: 500 },
              { dom: [{ sel: '.orders li', count: 2, msg: 'Once they arrive, the two orders should show, in `<ul className="orders">`.' }, { sel: '.offer', text: 'Cupboard Co: 10% off', msg: 'The Cupboard Co offer should show, in `<p className="offer">`.' }, { sel: '.wait', count: 0, msg: 'Once everything is in, no fallback should be left.' }] }],
            nudge: 'Each slow part becomes a component that fetches its own data. The page keeps only the greeting’s data, and wraps each component in a Suspense.',
            hint: '`async function Orders() { const user = await getUser(); const orders = await getOrders(user.id); return <ul className="orders">…</ul>; }` and `async function Offers() { const offer = await getOffer("Cupboard Co"); return <p className="offer">{offer}</p>; }`. In the page: `<Suspense fallback={<p className="wait">Loading orders…</p>}><Orders /></Suspense>`, and the same for the offers.',
            sol: N4_D1 },
          { t: 'code', carry: true, q: 'Stage 2. The page and `Orders` both call `getUser`, so the user is looked up twice. Wrap `getUser` in React’s `cache`, so that one visit looks the user up once. Under the orders, show `<p className="asked">` saying how many times it was looked up, such as User lookups: 1.',
            starter: N4_D1 + `\n`,
            flow: [{ go: '/' }, { wait: 500 },
              { dom: [{ sel: '.asked', text: /^User lookups: \d+$/, msg: 'Under the orders, inside `Orders`, add `<p className="asked">User lookups: {lookups()}</p>`.' }, { sel: '.asked', text: 'User lookups: 1', msg: 'The user was looked up more than once. In lib/db.js, wrap the function: `export const getUser = cache(async () => { … });`, with `cache` imported from `react`.' }] },
              { go: '/' }, { wait: 500 },
              { dom: [{ sel: '.asked', text: 'User lookups: 2', msg: 'A second visit is a new request, so the user is looked up once more, and the count should be 2. React’s `cache` only lasts for one request.' }] }],
            nudge: 'React’s `cache` wraps a function, and hands back one that shares its answers within a request.',
            hint: 'In lib/db.js: `import { cache } from \'react\';`, then `export const getUser = cache(async () => { looked++; await pause(50); return { id: 3, name: "Ann" }; });`. In `Orders`, wrap the list in a `<div>`, and add `<p className="asked">User lookups: {lookups()}</p>` under it.',
            sol: N4_D2 },
          { t: 'code', carry: true, q: 'Stage 3. Show offers from all three partners: Cupboard Co, Kettles4U and Mug Hut. Kettles4U is down, and `getOffer` throws for it. Ask all three at once with `Promise.allSettled`, show each offer that came back in a `<p className="offer">`, and add `<p className="down">1 partner unavailable</p>`, counting the ones that failed.',
            starter: N4_D2 + `\n`,
            must: [[/Promise\.allSettled\s*\(/, 'Ask all three with `Promise.allSettled`, which waits for every request and says how each one went, instead of failing when one does.']],
            flow: [{ go: '/' }, { wait: 500 },
              { dom: [{ sel: '.offer', count: 2, msg: 'The two partners that answered should each show an offer, in a `<p className="offer">`. Keep the results whose `status` is `"fulfilled"`, and show each one’s `value`.' }, { sel: '.offer', text: 'Mug Hut: 10% off', msg: 'Mug Hut’s offer should be among them.' },
                { sel: '.down', text: '1 partner unavailable', msg: 'Kettles4U failed, so `<p className="down">1 partner unavailable</p>` should show. Count the results that weren’t fulfilled.' }, { sel: 'h1', text: 'Hello, Ann', msg: 'The greeting should still show.' }] }],
            nudge: '`Promise.allSettled` never fails. It hands back one result for each promise: `{ status: "fulfilled", value }` or `{ status: "rejected", reason }`.',
            hint: 'Above `Offers`: `const PARTNERS = ["Cupboard Co", "Kettles4U", "Mug Hut"];`. In `Offers`: `const results = await Promise.allSettled(PARTNERS.map((p) => getOffer(p)));`, `const good = results.filter((r) => r.status === "fulfilled");` and `const down = results.length - good.length;`. Show `good.map((r) => <p className="offer" key={r.value}>{r.value}</p>)`, and `{down > 0 && <p className="down">{down} partner unavailable</p>}`.',
            sol: N4_D3,
            why: 'That’s a page built the way Next.js wants: the quick part at once, each slow part streaming on its own, no question asked twice, and one partner’s bad day costing one line, not the page.' }
        ]
      }
    ]
  }
);

/* n14: pages in two languages */
var N4_DICT = `// lib/dictionaries.js
export const LOCALES = ["en", "fr"];

const dictionaries = {
  en: {
    welcome: "Welcome to the café",
    hours: "Open every day from 8",
    menu: "Menu",
    home: "Home",
    items: ["Tea", "Toast", "Soup"],
  },
  fr: {
    welcome: "Bienvenue au café",
    hours: "Ouvert tous les jours dès 8 h",
    menu: "Carte",
    home: "Accueil",
    items: ["Thé", "Pain grillé", "Soupe"],
  },
};

export const hasLocale = (lang) =>
  LOCALES.includes(lang);

export async function getDictionary(lang) {
  return dictionaries[lang];
}
`;
var N4_LAYOUT = `
// app/[lang]/layout.js
export async function generateStaticParams() {
  return [{ lang: "en" }, { lang: "fr" }];
}

export default async function Layout({ children, params }) {
  const { lang } = await params;
  return (
    <html lang={lang}>
      <body>{children}</body>
    </html>
  );
}
`;
var N4_HOME = (extra) => `
// app/[lang]/page.js
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary, hasLocale }
  from '@/lib/dictionaries';

export default async function Home({ params }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <main>
      <h1>{dict.welcome}</h1>
      <p>{dict.hours}</p>
      <Link href={"/" + lang + "/menu"}>{dict.menu}</Link>
` + extra + `    </main>
  );
}
`;
var N4_SWITCH_LINKS = `      <p>
        <Link href="/en">English</Link>{" | "}
        <Link href="/fr">Français</Link>
      </p>
`;
var N4_MENU = `
// app/[lang]/menu/page.js
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary, hasLocale }
  from '@/lib/dictionaries';

export default async function Menu({ params }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <main>
      <h1>{dict.menu}</h1>
      <ul>
        {dict.items.map((x) => <li key={x}>{x}</li>)}
      </ul>
      <Link href={"/" + lang}>{dict.home}</Link>
    </main>
  );
}
`;
var N4_PICK_FIRST = `function pickLocale(request) {
  const header =
    request.headers.get("accept-language") || "";
  const first = header.slice(0, 2).toLowerCase();
  return LOCALES.includes(first) ? first : "en";
}
`;
var N4_PICK_LIST = `function pickLocale(request) {
  const header =
    request.headers.get("accept-language") || "";
  const wanted = header.split(",")
    .map((part) => part.trim().slice(0, 2));
  return wanted.find((l) => LOCALES.includes(l))
    || "en";
}
`;
var N4_PICK_COOKIE = `function pickLocale(request) {
  const saved = request.cookies.get("lang");
  if (saved && LOCALES.includes(saved.value)) {
    return saved.value;
  }
  const header =
    request.headers.get("accept-language") || "";
  const wanted = header.split(",")
    .map((part) => part.trim().slice(0, 2));
  return wanted.find((l) => LOCALES.includes(l))
    || "en";
}
`;
var N4_PROXY = (pick) => `// proxy.js
import { NextResponse } from 'next/server';
import { LOCALES } from '@/lib/dictionaries';

` + pick + `
export function proxy(request) {
  const { pathname } = request.nextUrl;
  const has = LOCALES.some((l) =>
    pathname === "/" + l ||
    pathname.startsWith("/" + l + "/"));
  if (has) return;
  const lang = pickLocale(request);
  request.nextUrl.pathname = "/" + lang +
    (pathname === "/" ? "" : pathname);
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  matcher: ["/((?!_next|api).*)"],
};

`;
var N4_PROXY0 = `// proxy.js
import { NextResponse } from 'next/server';
import { LOCALES } from '@/lib/dictionaries';

// write pickLocale and proxy here

`;
var N4_FR_HEAD = { 'accept-language': 'fr-FR,fr;q=0.9,en;q=0.8' };
/* n14l3: the café, in English only to begin with */
var N4_CAFE0 = N4_DICT + `
// app/page.js
import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <h1>Welcome to the café</h1>
      <p>Open every day from 8</p>
      <Link href="/menu">Menu</Link>
    </main>
  );
}

// app/menu/page.js
import Link from 'next/link';

export default function Menu() {
  const items = ["Tea", "Toast", "Soup"];
  return (
    <main>
      <h1>Menu</h1>
      <ul>
        {items.map((x) => <li key={x}>{x}</li>)}
      </ul>
      <Link href="/">Home</Link>
    </main>
  );
}`;
var N4_CAFE1 = N4_DICT + N4_HOME('') + N4_MENU.replace(/\n$/, '');
var N4_CHOOSE_LAYOUT = `
// app/[lang]/layout.js
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

async function choose(formData) {
  "use server";
  const lang = formData.get("lang");
  const jar = await cookies();
  jar.set("lang", lang, {
    maxAge: 60 * 60 * 24 * 365,
  });
  redirect("/" + lang);
}

export default async function Layout({ children, params }) {
  const { lang } = await params;
  return (
    <html lang={lang}>
      <body>
        <form action={choose}>
          <button name="lang" value="en">English</button>
          <button name="lang" value="fr">Français</button>
        </form>
        {children}
      </body>
    </html>
  );
}
`;
var N4_CAFE2 = N4_DICT + N4_CHOOSE_LAYOUT + N4_HOME('') + N4_MENU.replace(/\n$/, '');
var N4_CAFE3 = N4_PROXY(N4_PICK_COOKIE) + N4_CAFE2;

COURSE_NEXT.units.push(
  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'n14', title: 'Two languages',
    lessons: [
      {
        id: 'n14l1', title: 'A folder for each language', blurb: 'One set of pages, in every language you support',
        steps: [
          { t: 'learn', h: 'The language in the address',
            md: 'A site in two languages usually puts the language first in the address: /en for English, /fr for French, then /en/menu and /fr/menu. One dynamic folder does it, `app/[lang]`, with every page inside it. Each page reads `lang` from its params.\n\nThe words themselves live in dictionaries: an object for each language, with the same keys. The page asks for the right one, and uses `dict.welcome` where it would have written the words. Try both languages.',
            path: '/en', code: N4_DICT + N4_LAYOUT + N4_HOME(N4_SWITCH_LINKS).replace(/\n$/, '') },
          { t: 'choice', q: 'A visitor opens /fr/menu. What is `lang`, in `app/[lang]/menu/page.js`?',
            opts: ['`"fr"`', '`"menu"`', '`"/fr/menu"`', '`"en"`, the default'], a: 0,
            why: 'The first part of the address fills the `[lang]` folder. The rest, menu, matches the folder inside it.' },
          { t: 'learn', h: 'Languages you don’t have',
            md: 'Anything can be typed after the slash, so a page has to check. `hasLocale` says whether the language is one of yours, and `notFound()` shows the 404 page if it isn’t.\n\nIn a real project, each language usually lives in a JSON file of its own, and `getDictionary` imports only the one that’s needed. It runs on the server, so the translations never add to what the browser downloads.' },
          { t: 'blank', q: 'Send an unknown language to the 404 page', code: `const { lang } = await params;\nif (!hasLocale(lang)) ___();`, gaps: ['notFound'],
            opts: ['notFound', 'redirect', 'throw', 'return'],
            why: '`notFound` stops the page there, and shows the not-found page instead, with a 404 status.' },
          { t: 'learn', h: 'Every link keeps the language',
            md: 'A link to `/menu` would drop the visitor out of their language. Build each address from `lang`: `"/" + lang + "/menu"`.\n\nThe layout in the same folder also gets `params`, so the root layout can set `<html lang={lang}>`, which screen readers use to pick the right voice. `generateStaticParams` tells Next.js which languages to build in advance.' },
          { t: 'choice', q: 'Why does the root layout set `<html lang={lang}>`?',
            opts: ['So screen readers and browsers know the page’s language', 'So that Next.js can find the dictionary', 'So that the address includes the language', 'It’s needed for `notFound` to show the 404 page'], a: 0,
            why: 'A screen reader reading French with an English voice is hard to follow. The `lang` attribute tells it what it’s reading.' },
          { t: 'code', q: 'The café’s home page works in both languages, but its Menu link leads nowhere. Add the menu page, `app/[lang]/menu/page.js`. It shows `dict.menu` as its heading, each of `dict.items` in a list item, and a link home to `"/" + lang` that says `dict.home`. A language you don’t have gets the 404 page.',
            path: '/en', starter: N4_DICT + N4_LAYOUT + N4_HOME('').replace(/\n$/, ''),
            flow: [{ go: '/en/menu' },
              { dom: [{ sel: 'h1', text: 'Menu', msg: 'There should be a page at /en/menu with the heading Menu. Add a file, `// app/[lang]/menu/page.js`, whose page awaits `params`, gets the dictionary, and shows `<h1>{dict.menu}</h1>`.' }, { sel: 'li', count: 3, msg: 'The menu should list three things, one `<li>` for each of `dict.items`.' }, { sel: 'li', text: 'Toast', msg: 'In English, Toast should be on the menu.' }] },
              { go: '/fr/menu' },
              { dom: [{ sel: 'h1', text: 'Carte', msg: 'At /fr/menu the heading should be in French: Carte. Take it from the dictionary, not from fixed words.' }, { sel: 'li', text: 'Pain grillé', msg: 'In French, Pain grillé should be on the menu.' }] },
              { click: 'main a' }, { url: '/fr', msg: 'The link home should keep the language: from /fr/menu it should lead to /fr. Use `href={"/" + lang}`.' },
              { dom: [{ sel: 'h1', text: 'Bienvenue au café', msg: 'The French home page should show.' }] },
              { go: '/de/menu' }, { title: '404', msg: 'There’s no German, so /de/menu should show the 404 page. Start the page with `if (!hasLocale(lang)) notFound();`.' }],
            nudge: 'The home page already does everything the menu needs: read `lang`, check it, get the dictionary. Only what it shows is different.',
            hint: 'Copy the home page into a new file, `// app/[lang]/menu/page.js`, and name the function `Menu`. Show `<h1>{dict.menu}</h1>`, then `<ul>{dict.items.map((x) => <li key={x}>{x}</li>)}</ul>`, then `<Link href={"/" + lang}>{dict.home}</Link>`.',
            sol: N4_DICT + N4_LAYOUT + N4_HOME('') + N4_MENU.replace(/\n$/, '') }
        ]
      },
      {
        id: 'n14l2', title: 'Choosing for the visitor', blurb: 'Send each visitor to their own language from the start',
        steps: [
          { t: 'learn', h: 'What the browser asks for',
            md: 'Every request from a browser carries an `Accept-Language` header, listing the languages its owner reads, best first: something like `fr-FR,fr;q=0.9,en;q=0.8`.\n\n`proxy.js` runs before every page. If the address has no language in it, this one picks one from the header and redirects there. The preview’s browser here is set to French. It opened /, and ended up on /fr.',
            path: '/', headers: N4_FR_HEAD, code: N4_PROXY(N4_PICK_FIRST) + N4_DICT + N4_LAYOUT + N4_HOME('').replace(/\n$/, '') },
          { t: 'choice', q: 'Why does the proxy return nothing when the address already starts with /en or /fr?',
            opts: ['The language is already chosen, so the request goes on as it is', 'Returning nothing shows the 404 page instead', 'To redirect the visitor to the home page', 'Because a proxy can only run once per visit'], a: 0,
            why: 'Without that check, /fr would be redirected to /fr/fr, and then to /fr/fr/fr. A proxy that returns nothing lets the request through untouched.' },
          { t: 'learn', h: 'Reading the whole list',
            md: 'Taking the first two letters only works if the first language is one you have. Someone who reads German first and French second should get French, not English.\n\nSplit the header at its commas, take the first two letters of each part, and use the first one you support. Real projects often use small libraries, `negotiator` and `@formatjs/intl-localematcher`, which also weigh the `q` numbers and regional versions.',
            norun: true, code: N4_PICK_LIST.replace(/\n$/, '') },
          { t: 'blank', q: 'Pick the first supported language from the list', code: `const wanted = header.split(",")\n  .map((part) => part.trim().slice(0, 2));\nreturn wanted.___((l) => LOCALES.includes(l))\n  || "en";`, gaps: ['find'],
            opts: ['find', 'filter', 'some', 'map'],
            why: '`find` gives back the first item that passes the test, or `undefined` if none does, and then `|| "en"` supplies the default.' },
          { t: 'learn', h: 'Remembering a choice',
            md: 'The header is a guess. Someone on a borrowed laptop might want the other language, so offer buttons that switch, and remember the choice in a cookie. The proxy then checks the cookie first, and only falls back to the header when there isn’t one. The build at the end of this unit does exactly that.' },
          { t: 'choice', q: 'What should the proxy trust most?',
            opts: ['A language the visitor chose, saved in a cookie', 'The `Accept-Language` header', 'The country the visitor is in', 'Whatever language the site was written in first'], a: 0,
            why: 'A choice the visitor made beats a guess from their browser. The header is the best guess when they haven’t chosen.' },
          { t: 'code', q: 'Write `proxy.js` for the café. If the address already starts with a language, let it through. Otherwise redirect to the same address with a language in front: the first one in the `Accept-Language` list that’s in `LOCALES`, or `"en"` if none is. The preview’s browser reads German first, then French.',
            path: '/', headers: { 'accept-language': 'de-DE,de;q=0.9,fr;q=0.8' },
            starter: N4_PROXY0 + N4_DICT + N4_LAYOUT + N4_HOME('') + N4_MENU.replace(/\n$/, ''),
            must: [[/export\s+(async\s+)?function\s+proxy\s*\(/, 'Export the function: `export function proxy(request) { … }`.']],
            flow: [{ go: '/' }, { url: '/fr', msg: 'Opening / should lead to /fr: German isn’t on offer, and French comes next in the list. Split the header at its commas, and take the first two letters of each part.' },
              { dom: [{ sel: 'h1', text: 'Bienvenue au café', msg: 'The French home page should show.' }] },
              { go: '/menu' }, { url: '/fr/menu', msg: 'Opening /menu should lead to /fr/menu: put the language in front of the whole address, `"/" + lang + pathname`.' },
              { go: '/en/menu' }, { url: '/en/menu', msg: 'An address that already has a language, such as /en/menu, should be let through as it is. Return nothing when the path is `"/" + l` or starts with `"/" + l + "/"`.' },
              { dom: [{ sel: 'h1', text: 'Menu', msg: 'The English menu should show at /en/menu.' }] }],
            nudge: 'Two jobs: spot an address that already has a language, and for the rest, work out which language to add.',
            hint: 'Write `pickLocale(request)`: `const header = request.headers.get("accept-language") || "";`, `const wanted = header.split(",").map((part) => part.trim().slice(0, 2));`, `return wanted.find((l) => LOCALES.includes(l)) || "en";`. Then in `proxy`: return if `LOCALES.some((l) => pathname === "/" + l || pathname.startsWith("/" + l + "/"))`, and otherwise set `request.nextUrl.pathname = "/" + lang + (pathname === "/" ? "" : pathname);` and `return NextResponse.redirect(request.nextUrl);`.',
            sol: N4_PROXY(N4_PICK_LIST) + N4_DICT + N4_LAYOUT + N4_HOME('') + N4_MENU.replace(/\n$/, '') }
        ]
      },
      {
        id: 'n14l3', title: 'Build: a café in two languages', blurb: 'Three stages: pages from dictionaries, buttons that switch, and a proxy that remembers', build: true,
        steps: [
          { t: 'learn', h: 'Bienvenue',
            md: 'This build takes a café’s English-only site and makes it work in French too: pages that take their words from dictionaries, buttons to switch, and a proxy that sends each visitor to the right language, remembering a choice they’ve made.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Move both pages into `app/[lang]`, so that /en, /fr, /en/menu and /fr/menu all work, and take every word on them from the dictionary. Links keep the language. A language you don’t have gets the 404 page.',
            starter: N4_CAFE0,
            flow: [{ go: '/en' },
              { dom: [{ sel: 'h1', text: 'Welcome to the café', msg: 'There should be a home page at /en. Rename the file to `// app/[lang]/page.js`, and have it await `params` to get `lang`.' }] },
              { go: '/fr' },
              { dom: [{ sel: 'h1', text: 'Bienvenue au café', msg: 'At /fr the welcome should be in French. Get the words with `const dict = await getDictionary(lang);`, and show `{dict.welcome}`.' }, { sel: 'p', text: 'Ouvert tous les jours dès 8 h', msg: 'The opening hours should be in French too: `{dict.hours}`.' }] },
              { click: 'main a' }, { url: '/fr/menu', msg: 'The home page’s link should lead to the menu in the same language: `href={"/" + lang + "/menu"}`.' },
              { dom: [{ sel: 'h1', text: 'Carte', msg: 'The French menu’s heading should be Carte, from `dict.menu`. Rename the menu’s file to `// app/[lang]/menu/page.js`.' }, { sel: 'li', text: 'Soupe', msg: 'The French menu should list Soupe, from `dict.items`.' }, { sel: 'main a', text: 'Accueil', msg: 'The menu’s link home should say Accueil, from `dict.home`.' }] },
              { go: '/es' }, { title: '404', msg: 'There’s no Spanish, so /es should show the 404 page: `if (!hasLocale(lang)) notFound();` in each page.' }],
            nudge: 'Each page reads `lang` from its params, checks it, and gets the dictionary. After that, every piece of text is a key in `dict`.',
            hint: 'Change the file comments to `// app/[lang]/page.js` and `// app/[lang]/menu/page.js`. In each page: `export default async function Home({ params }) { const { lang } = await params; if (!hasLocale(lang)) notFound(); const dict = await getDictionary(lang); … }`, importing `notFound` from `next/navigation`, and `getDictionary` and `hasLocale` from `@/lib/dictionaries`.',
            sol: N4_CAFE1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a layout, `app/[lang]/layout.js`, that gives the page `<html lang={lang}>`, and above the page, a form with two buttons: English and Français, each with `name="lang"` and the language as its `value`. The form’s Server Function saves the language in a cookie called `lang`, kept for a year, and redirects to that language’s home page.',
            starter: N4_CAFE1 + `\n`,
            flow: [{ go: '/en/menu' },
              { dom: [{ sel: 'html[lang="en"]', msg: 'Add `// app/[lang]/layout.js`, whose layout awaits `params` and returns `<html lang={lang}><body>{children}</body></html>`.' }, { sel: 'button[name="lang"][value="fr"]', text: 'Français', msg: 'Above the page, add `<button name="lang" value="fr">Français</button>` inside a `<form>`, with one for English beside it.' }] },
              { click: 'button[value="fr"]' },
              { url: '/fr', msg: 'Pressing Français should lead to /fr. In the Server Function: `const lang = formData.get("lang");`, and finish with `redirect("/" + lang);`.' },
              { cookie: ['lang', 'fr'], msg: 'Pressing Français should save the choice: `(await cookies()).set("lang", lang, { maxAge: 60 * 60 * 24 * 365 });`.' },
              { dom: [{ sel: 'html[lang="fr"]', msg: 'On the French pages, the html tag should say `lang="fr"`.' }, { sel: 'h1', text: 'Bienvenue au café', msg: 'The French home page should show.' }] },
              { click: 'button[value="en"]' }, { url: '/en', msg: 'Pressing English should lead back to /en.' }, { cookie: ['lang', 'en'], msg: 'Pressing English should change the cookie to en.' }],
            nudge: 'The buttons share a name, so whichever one is pressed sends its value with the form. The Server Function only has to read it, remember it, and move on.',
            hint: 'In the layout file: `async function choose(formData) { "use server"; const lang = formData.get("lang"); const jar = await cookies(); jar.set("lang", lang, { maxAge: 60 * 60 * 24 * 365 }); redirect("/" + lang); }`. The layout returns `<html lang={lang}><body><form action={choose}><button name="lang" value="en">English</button><button name="lang" value="fr">Français</button></form>{children}</body></html>`.',
            sol: N4_CAFE2 },
          { t: 'code', carry: true, q: 'Stage 3. Add `proxy.js`. An address with a language goes through as it is. Any other gets a language put in front: the one saved in the `lang` cookie if there is one, then the first supported one in `Accept-Language`, then `"en"`. The preview’s browser reads only German.',
            headers: { 'accept-language': 'de-DE,de;q=0.9' },
            starter: N4_CAFE2 + `\n`,
            must: [[/export\s+(async\s+)?function\s+proxy\s*\(/, 'Add `// proxy.js`, and export `function proxy(request) { … }` from it.']],
            flow: [{ go: '/' }, { url: '/en', msg: 'With no cookie, and only German in the header, opening / should lead to /en.' },
              { go: '/menu' }, { url: '/en/menu', msg: 'Opening /menu should lead to /en/menu.' },
              { click: 'button[value="fr"]' }, { url: '/fr', msg: 'Pressing Français should still lead to /fr.' },
              { go: '/' }, { url: '/fr', msg: 'Now that French has been chosen, opening / should lead to /fr, whatever the browser says. Read the cookie first: `request.cookies.get("lang")`, and use its `value` if it’s in `LOCALES`.' },
              { go: '/menu' }, { url: '/fr/menu', msg: 'And /menu should lead to /fr/menu.' },
              { go: '/en/menu' }, { url: '/en/menu', msg: 'An address that already has a language should still be let through, even with French chosen.' }],
            nudge: 'It’s the proxy from the last lesson, with one more place to look before the header.',
            hint: 'At the top of `pickLocale`: `const saved = request.cookies.get("lang"); if (saved && LOCALES.includes(saved.value)) return saved.value;`. The rest is the proxy from the last lesson: the header list, then `"en"`.',
            sol: N4_CAFE3,
            why: 'That’s how real multilingual sites behave: the address says the language, the browser’s wishes are a first guess, and a visitor’s own choice wins from then on.' }
        ]
      }
    ]
  }
);

/* n15: long lists, with pages, search and sorting in the address */
var N4_SEEDS = `// lib/db.js
const NAMES = ["Basil", "Beetroot", "Broad bean",
  "Carrot", "Chard", "Chilli", "Chives",
  "Coriander", "Courgette", "Cucumber", "Dill",
  "Kale", "Leek", "Lettuce", "Mint", "Onion",
  "Parsley", "Pea", "Pepper", "Radish",
  "Rocket", "Spinach", "Tomato"];
const SEEDS = NAMES.map((name, i) => ({
  id: i + 1,
  name: name,
  pence: 120 + ((i * 45) % 180),
}));

export async function findSeeds({ q = "",
  sort = "name", page = 1, size = 5 }) {
  const want = q.toLowerCase();
  const found = SEEDS.filter((s) =>
    s.name.toLowerCase().includes(want));
  found.sort((a, b) => sort === "price"
    ? a.pence - b.pence ||
      a.name.localeCompare(b.name)
    : a.name.localeCompare(b.name));
  const pages = Math.max(1,
    Math.ceil(found.length / size));
  const items = found.slice((page - 1) * size,
    page * size);
  return { items, pages, total: found.length };
}
`;
var N4_SEED_LI = `      <ul>
        {items.map((s) => (
          <li key={s.id}>
            {s.name}, £{(s.pence / 100).toFixed(2)}
          </li>
        ))}
      </ul>
`;
var N4_SEED_PAGE = (imp, top, read, body) => N4_SEEDS + `
// app/page.js
` + imp + top + `
export default async function Page({ searchParams }) {
  const sp = await searchParams;
` + read + `  return (
    <main>
      <h1>Seeds</h1>
` + body + `    </main>
  );
}`;
var N4_IMP1 = `import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findSeeds } from '@/lib/db';
`;
var N4_PAGE_READ = (args) => `  const page = Number(sp.page || 1);
  const { items, pages` + (args.indexOf('q') >= 0 ? ', total' : '') + ` } =
    await findSeeds({ ` + args + ` });
  if (!Number.isInteger(page) || page < 1 ||
    page > pages) notFound();
`;
var N4_PREVNEXT = (prev, next) => `      <p className="where">
        Page {page} of {pages}
      </p>
      {page > 1 && (
        <Link className="prev"
          href={` + prev + `}>
          Previous
        </Link>
      )}
      {page < pages && (
        <Link className="next"
          href={` + next + `}>
          Next
        </Link>
      )}
`;
var N4_P1 = N4_SEED_PAGE(N4_IMP1, '', N4_PAGE_READ('page'), N4_SEED_LI + N4_PREVNEXT('"/?page=" + (page - 1)', '"/?page=" + (page + 1)'));
var N4_P0 = N4_SEED_PAGE(`import { findSeeds } from '@/lib/db';
`, '', `  const { items } = await findSeeds({});
`, N4_SEED_LI);
var N4_HREF = `
function hrefWith(sp, changes) {
  const p = new URLSearchParams(sp);
  for (const key in changes) {
    p.set(key, changes[key]);
  }
  return "/?" + p.toString();
}
`;
var N4_SEARCHFORM = (hidden) => `      <form action="/">
        <input name="q" defaultValue={q}
          placeholder="Search seeds" />
` + (hidden ? `        <input type="hidden" name="sort"
          value={sort} />
` : '') + `        <button>Search</button>
      </form>
      <p className="count">{total} found</p>
`;
var N4_P2 = N4_SEED_PAGE(N4_IMP1, N4_HREF, `  const q = sp.q || "";
` + N4_PAGE_READ('q, page'), N4_SEARCHFORM(false) + N4_SEED_LI + N4_PREVNEXT('hrefWith(sp, { page: page - 1 })', 'hrefWith(sp, { page: page + 1 })'));
/* n15l3: the catalogue */
var N4_C0 = N4_SEED_PAGE(`import { findSeeds } from '@/lib/db';
`, '', `  const { items } =
    await findSeeds({ size: 100 });
`, N4_SEED_LI);
var N4_C1 = N4_SEED_PAGE(`import { findSeeds } from '@/lib/db';
`, '', `  const q = sp.q || "";
  const { items, total } =
    await findSeeds({ q, size: 100 });
`, N4_SEARCHFORM(false) + N4_SEED_LI);
var N4_SORTLINKS = `      <p className="sort">
        Sort by{" "}
        <Link href={hrefWith(sp, { sort: "name" })}
          aria-current={sort === "name"}>
          name
        </Link>{" "}
        <Link href={hrefWith(sp, { sort: "price" })}
          aria-current={sort === "price"}>
          price
        </Link>
      </p>
`;
var N4_C2 = N4_SEED_PAGE(`import Link from 'next/link';
import { findSeeds } from '@/lib/db';
`, N4_HREF, `  const q = sp.q || "";
  const sort = sp.sort === "price" ? "price" : "name";
  const { items, total } =
    await findSeeds({ q, sort, size: 100 });
`, N4_SEARCHFORM(true) + N4_SORTLINKS + N4_SEED_LI);
var N4_C3 = N4_SEED_PAGE(N4_IMP1, N4_HREF.replace('    p.set(key, changes[key]);', '    p.set(key, changes[key]);').replace('  return "/?" + p.toString();', '  if (!("page" in changes)) p.delete("page");\n  return "/?" + p.toString();'), `  const q = sp.q || "";
  const sort = sp.sort === "price" ? "price" : "name";
` + N4_PAGE_READ('q, sort, page'), N4_SEARCHFORM(true) + N4_SORTLINKS + N4_SEED_LI + N4_PREVNEXT('hrefWith(sp, { page: page - 1 })', 'hrefWith(sp, { page: page + 1 })'));

COURSE_NEXT.units.push(
  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'n15', title: 'Long lists',
    lessons: [
      {
        id: 'n15l1', title: 'Pages in the address', blurb: 'Split a long list into pages anyone can link to',
        steps: [
          { t: 'learn', h: 'Page 2 is an address',
            md: 'A shop with thousands of things shows them a page at a time. In Next.js the page number usually goes in the address, as `?page=2`, and the page reads it from `searchParams`.\n\nThat way the server only fetches the five it will show, the back button works, and a link to page 3 can be shared. Step through the pages.',
            code: N4_P1 },
          { t: 'choice', q: 'Why keep the page number in the address, rather than in state in the browser?',
            opts: ['The page can be shared, bookmarked, and reached with the back button', 'State in the browser can’t hold numbers', 'Addresses load faster than state in the browser', 'Server Components can’t have links that change state'], a: 0,
            why: 'Anything in the address survives a reload and can be sent to someone else. And the server can read it, so it only fetches what will be shown.' },
          { t: 'learn', h: 'Don’t trust the number',
            md: 'Anyone can type `?page=abc`, `?page=0` or `?page=999`. `Number(sp.page || 1)` turns the text into a number, with 1 when there’s none, and `Number.isInteger` rejects `NaN` and halves. A page that’s out of range gets the 404 page.\n\nThe database works out how many pages there are, so the page knows when to stop offering Next.' },
          { t: 'blank', q: 'Read the page number, with 1 when there isn’t one', code: `const sp = await searchParams;\nconst page = Number(sp.page ___ 1);`, gaps: ['||'],
            opts: ['||', '&&', '??', '+'],
            why: 'With no `?page=` at all, `sp.page` is `undefined`, and `||` supplies 1 instead. An empty `?page=` gives an empty string, which `||` also replaces.' },
          { t: 'choice', q: 'There are 5 pages, and someone opens `?page=9`. What should happen?',
            opts: ['The 404 page: there is no page 9', 'Page 5, the last one', 'Page 1, the first one', 'An empty list with page 9 of 5'], a: 0,
            why: 'Some sites jump to the last page instead, which is also reasonable. What matters is never to show nonsense such as page 9 of 5.' },
          { t: 'code', q: 'Split the seed list into pages of five. Read `page` from `searchParams`, pass it to `findSeeds`, and show `<p className="where">` saying, for instance, Page 2 of 5. Add a Previous link, `className="prev"`, except on page 1, and a Next link, `className="next"`, except on the last page. A page that doesn’t exist gets the 404 page.',
            starter: N4_P0,
            flow: [{ go: '/' },
              { dom: [{ sel: 'li', count: 5, msg: 'Page 1 should show five seeds.' }, { sel: 'li:first-child', text: 'Basil, £1.20', msg: 'Page 1 should start with Basil.' }, { sel: '.where', text: 'Page 1 of 5', msg: 'Under the list, `<p className="where">` should say Page 1 of 5. `findSeeds` hands back `pages` as well as `items`.' },
                { sel: 'a.prev', count: 0, msg: 'There’s no page before page 1, so there should be no Previous link: `{page > 1 && <Link className="prev" …>}`.' }, { sel: 'a.next', text: 'Next', msg: 'Page 1 needs a Next link, `<Link className="next" href={"/?page=" + (page + 1)}>Next</Link>`.' }] },
              { click: 'a.next' },
              { dom: [{ sel: 'li:first-child', text: /^Chilli/, msg: 'Page 2 should start with Chilli. Read the page with `const page = Number(sp.page || 1);`, and pass it on: `findSeeds({ page })`.' }, { sel: '.where', text: 'Page 2 of 5', msg: 'The line should say Page 2 of 5.' }, { sel: 'a.prev', text: 'Previous', msg: 'Page 2 should have a Previous link.' }] },
              { go: '/?page=5' },
              { dom: [{ sel: 'li', count: 3, msg: 'The last page holds the last three seeds.' }, { sel: 'a.next', count: 0, msg: 'There’s nothing after page 5, so there should be no Next link: `{page < pages && …}`.' }] },
              { click: 'a.prev' }, { dom: [{ sel: '.where', text: 'Page 4 of 5', msg: 'Previous on page 5 should lead to page 4.' }] },
              { go: '/?page=9' }, { title: '404', msg: 'There’s no page 9, so it should show the 404 page: `if (!Number.isInteger(page) || page < 1 || page > pages) notFound();`.' },
              { go: '/?page=0' }, { title: '404', msg: 'There’s no page 0 either.' }],
            nudge: 'The page needs three things from the address and the database: which page this is, how many there are, and the seeds on it.',
            hint: '`const page = Number(sp.page || 1);` and `const { items, pages } = await findSeeds({ page });`, then `if (!Number.isInteger(page) || page < 1 || page > pages) notFound();`. Under the list: `<p className="where">Page {page} of {pages}</p>`, `{page > 1 && <Link className="prev" href={"/?page=" + (page - 1)}>Previous</Link>}`, and the same for Next with `page < pages`. Import `Link` and `notFound`.',
            sol: N4_P1 }
        ]
      },
      {
        id: 'n15l2', title: 'Search that keeps its place', blurb: 'A search box in the address, and links that keep it',
        steps: [
          { t: 'learn', h: 'A search form needs no code',
            md: 'A form whose `action` is an address, with no Server Function, does what forms always have: it puts its boxes into the address. Searching for chard leads to `/?q=chard`, and the page reads `sp.q`.\n\n`defaultValue={q}` keeps the word in the box afterwards. Search for something, then step through the pages.',
            code: N4_P2 },
          { t: 'choice', q: 'A form has `action="/"` and a box with `name="q"`. Someone types mint and presses Search. Where do they end up?',
            opts: ['`/?q=mint`', '`/mint`', '`/search?mint`', 'Nowhere: a form needs a Server Function'], a: 0,
            why: 'Without a function to call, a form makes a GET request, and its boxes become the search part of the address, each `name` with its value.' },
          { t: 'learn', h: 'Links that keep the rest',
            md: 'On page 1 of the search for c, the Next link must lead to `/?q=c&page=2`. A link to `/?page=2` would quietly lose the search.\n\n`URLSearchParams` does the work. Make one from what’s in the address now, `set` the one value that changes, and turn it back into text. Every other value comes along untouched.',
            norun: true, code: N4_HREF.replace(/^\n/, '').replace(/\n$/, '') },
          { t: 'blank', q: 'Change the page, and keep everything else', code: `const p = new URLSearchParams(sp);\np.___("page", page + 1);\nconst href = "/?" + p.toString();`, gaps: ['set'],
            opts: ['set', 'append', 'push', 'replace'],
            why: '`set` replaces any `page` already there. `append` would add a second one, and the address would hold two page numbers.' },
          { t: 'choice', q: 'Someone is on page 3 of their results and searches for something new. Which page should they land on?',
            opts: ['Page 1 of the new results', 'Page 3 of the new results', 'The last page', 'Whichever page they were on before'], a: 0,
            why: 'The new search may not even have a page 3. The search form only sends `q`, so the page number drops off and the page starts at 1.' },
          { t: 'code', q: 'Add a search. Put a form above the list with `action="/"`, a box called `q` that keeps the word with `defaultValue`, and a Search button. Pass `q` to `findSeeds`, and show how many matched in `<p className="count">`, such as 10 found. The Previous and Next links must keep the search: build them with `hrefWith`, which is written for you.',
            starter: N4_SEED_PAGE(N4_IMP1, N4_HREF, N4_PAGE_READ('page'), N4_SEED_LI + N4_PREVNEXT('"/?page=" + (page - 1)', '"/?page=" + (page + 1)')),
            flow: [{ go: '/?q=chi' },
              { dom: [{ sel: 'form input[name="q"]', msg: 'Above the list, add `<form action="/">` with `<input name="q" defaultValue={q} />` and a `<button>Search</button>`.' }, { sel: '.count', text: /^\d+ found$/, msg: 'Show how many matched: `<p className="count">{total} found</p>`. `findSeeds` hands back `total`.' }, { sel: '.count', text: '2 found', msg: 'Opening /?q=chi should find two seeds. Read `const q = sp.q || "";`, and pass it on: `findSeeds({ q, page })`.' },
                { sel: 'input[name="q"]', attr: { value: 'chi' }, msg: 'Opening /?q=chi should show chi in the box: `defaultValue={q}`.' }] },
              { go: '/' }, { dom: [{ sel: '.count', text: '23 found', msg: 'With no search, it should say 23 found.' }] },
              { type: ['input[name="q"]', 'c'] }, { click: 'form button' },
              { dom: [{ sel: '.count', text: '10 found', msg: 'Searching for c should find 10 seeds. Read `const q = sp.q || "";`, and pass it on: `findSeeds({ q, page })`.' }, { sel: 'li:first-child', text: /^Carrot/, msg: 'The first seed with a c in it is Carrot.' }, { sel: 'input[name="q"]', attr: { value: 'c' }, msg: 'The box should still say c after searching: `defaultValue={q}`.' }, { sel: '.where', text: 'Page 1 of 2', msg: 'Ten results make two pages.' }] },
              { click: 'a.next' },
              { dom: [{ sel: '.where', text: 'Page 2 of 2', msg: 'Next should lead to page 2 of the same search. Build its address with `hrefWith(sp, { page: page + 1 })`, so that `q` comes along.' }, { sel: 'li:first-child', text: /^Courgette/, msg: 'Page 2 of the search for c starts with Courgette.' }] },
              { type: ['input[name="q"]', 'pe'] }, { click: 'form button' },
              { dom: [{ sel: '.count', text: '2 found', msg: 'A new search for pe should find two seeds.' }, { sel: '.where', text: 'Page 1 of 1', msg: 'A new search should start on page 1.' }] }],
            nudge: 'The form needs no Server Function at all. The work is in reading `q`, passing it on, and making the page links carry it.',
            hint: 'Add `const q = sp.q || "";`, and change the call to `const { items, pages, total } = await findSeeds({ q, page });`. Above the list: `<form action="/"><input name="q" defaultValue={q} /><button>Search</button></form>` and `<p className="count">{total} found</p>`. In the links: `href={hrefWith(sp, { page: page - 1 })}` and `href={hrefWith(sp, { page: page + 1 })}`.',
            sol: N4_P2 }
        ]
      },
      {
        id: 'n15l3', title: 'Build: a seed catalogue', blurb: 'Three stages: search, sort that keeps the search, and pages that keep both', build: true,
        steps: [
          { t: 'learn', h: 'Everything in the address',
            md: 'This build makes a seed catalogue whose whole state lives in the address: what was searched for, the order, and the page. Any view of it can be bookmarked or shared, and the server fetches only what’s shown.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Add a search: a form with `action="/"`, a box called `q` with `defaultValue={q}`, and a Search button. Pass `q` to `findSeeds`, and show `<p className="count">` with how many matched, such as 13 found.',
            starter: N4_C0,
            flow: [{ go: '/?q=chi' },
              { dom: [{ sel: 'form input[name="q"]', msg: 'Add `<form action="/">` with `<input name="q" defaultValue={q} />` and a Search button.' }, { sel: '.count', text: /^\d+ found$/, msg: 'Show `<p className="count">{total} found</p>`.' }, { sel: '.count', text: '2 found', msg: 'Opening /?q=chi should find two seeds. Pass `q` to `findSeeds`, and use the `total` it hands back.' }, { sel: 'input[name="q"]', attr: { value: 'chi' }, msg: 'Opening /?q=chi should show chi in the box: `defaultValue={q}`.' }] },
              { go: '/' },
              { dom: [{ sel: 'li', count: 23, msg: 'With no search, all 23 seeds should be listed.' }, { sel: '.count', text: '23 found', msg: 'With no search, it should say 23 found.' }] },
              { type: ['input[name="q"]', 'e'] }, { click: 'form button' },
              { dom: [{ sel: '.count', text: '13 found', msg: 'Searching for e should find 13 seeds. Pass `q` to `findSeeds`, and use the `total` it hands back.' }, { sel: 'li', count: 13, msg: 'Thirteen seeds should be listed.' }, { sel: 'input[name="q"]', attr: { value: 'e' }, msg: 'The box should still say e.' }] }],
            nudge: 'The form puts the word in the address. The page only has to read it, and pass it on.',
            hint: '`const q = sp.q || "";` and `const { items, total } = await findSeeds({ q, size: 100 });`. Above the list: `<form action="/"><input name="q" defaultValue={q} /><button>Search</button></form>` and `<p className="count">{total} found</p>`.',
            sol: N4_C1 },
          { t: 'code', carry: true, q: 'Stage 2. Add sorting. Read `sort` from the address: `"price"` if it says so, and `"name"` otherwise, and pass it to `findSeeds`. In `<p className="sort">`, add two links, name and price, built with a `hrefWith` like the last lesson’s, so they keep the search. Mark the one in use with `aria-current`. The search form keeps the order with a hidden input called `sort`.',
            starter: N4_C1 + `\n`,
            flow: [{ go: '/?q=e' },
              { dom: [{ sel: '.sort a', count: 2, msg: 'Add `<p className="sort">` with two links in it, one for name and one for price.' }, { sel: '.sort a[aria-current="true"]', text: 'name', msg: 'With no order chosen, the name link should be marked as current: `aria-current={sort === "name"}`.' }] },
              { click: '.sort a:last-child' },
              { dom: [{ sel: 'li:first-child', text: /^Courgette, £1\.20/, msg: 'Sorted by price, the cheapest seed with an e in it, Courgette at £1.20, should come first. Read `const sort = sp.sort === "price" ? "price" : "name";` and pass it to `findSeeds`.' }, { sel: '.count', text: '13 found', msg: 'The price link should keep the search for e, so 13 should still be found. Build it with `hrefWith(sp, { sort: "price" })`.' }, { sel: '.sort a[aria-current="true"]', text: 'price', msg: 'Now the price link should be marked as current.' }] },
              { type: ['input[name="q"]', 'pe'] }, { click: 'form button' },
              { dom: [{ sel: '.count', text: '2 found', msg: 'Searching for pe should find two seeds.' }, { sel: '.sort a[aria-current="true"]', text: 'price', msg: 'A new search should keep the order. Inside the form, add `<input type="hidden" name="sort" value={sort} />`.' }, { sel: 'li:first-child', text: /^Pea/, msg: 'By price, Pea comes before Pepper.' }] }],
            nudge: 'Two links that each change one thing in the address, and a hidden box so that the search form carries the order along.',
            hint: 'Copy `hrefWith` from the last lesson. Read `const sort = sp.sort === "price" ? "price" : "name";` and call `findSeeds({ q, sort, size: 100 })`. Then `<p className="sort">Sort by <Link href={hrefWith(sp, { sort: "name" })} aria-current={sort === "name"}>name</Link> <Link href={hrefWith(sp, { sort: "price" })} aria-current={sort === "price"}>price</Link></p>`, and in the form `<input type="hidden" name="sort" value={sort} />`. Import `Link`.',
            sol: N4_C2 },
          { t: 'code', carry: true, q: 'Stage 3. Show five seeds a page. Read `page`, pass it to `findSeeds` in place of `size: 100`, add `<p className="where">` and Previous and Next links as in the first lesson, built with `hrefWith` so they keep the search and the order, and give a page that doesn’t exist the 404 page. Changing the order should go back to page 1: make `hrefWith` drop `page` unless the change sets it.',
            starter: N4_C2 + `\n`,
            flow: [{ go: '/?q=e&sort=price' },
              { dom: [{ sel: 'li', count: 5, msg: 'Show five seeds a page: pass `page` to `findSeeds` instead of `size: 100`.' }, { sel: '.where', text: 'Page 1 of 3', msg: 'Thirteen seeds make three pages: `<p className="where">Page {page} of {pages}</p>`.' }] },
              { click: 'a.next' },
              { dom: [{ sel: '.where', text: 'Page 2 of 3', msg: 'Next should lead to page 2, keeping the search and the order: `hrefWith(sp, { page: page + 1 })`.' }, { sel: 'li:first-child', text: /^Cucumber, £1\.65/, msg: 'Page 2 of the search for e, by price, starts with Cucumber.' }] },
              { click: '.sort a:first-child' },
              { dom: [{ sel: '.where', text: 'Page 1 of 3', msg: 'Changing the order should go back to page 1. In `hrefWith`, after setting the changes: `if (!("page" in changes)) p.delete("page");`.' }, { sel: 'li:first-child', text: /^Beetroot/, msg: 'By name, the search for e starts with Beetroot.' }, { sel: '.count', text: '13 found', msg: 'The search should still be for e.' }] },
              { go: '/?q=e&page=7' }, { title: '404', msg: 'There’s no page 7 of this search, so it should show the 404 page.' }],
            nudge: 'Everything from the first lesson comes back, with `hrefWith` building the addresses. One extra line in `hrefWith` sends a change of order back to the first page.',
            hint: 'Read `const page = Number(sp.page || 1);`, call `findSeeds({ q, sort, page })` and take `pages` too, then `if (!Number.isInteger(page) || page < 1 || page > pages) notFound();`. Under the list, the `where` line and the two links, with `href={hrefWith(sp, { page: page + 1 })}` and so on. In `hrefWith`, before the `return`: `if (!("page" in changes)) p.delete("page");`.',
            sol: N4_C3,
            why: 'That’s the pattern behind almost every catalogue, search page and admin table: the address is the state, the server fetches one page of it, and every link changes one thing and keeps the rest.' }
        ]
      }
    ]
  }
);

/* n16: getting ready to ship */
var N4_ROOT = `// app/layout.js
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`;
var N4_SHOPHEAD = `      <header className="shop">
        Leaf and Pot: <Link href="/">Teas</Link>{" "}
        <Link href="/faq">Help</Link>
      </header>
`;
var N4_HELPHEAD = `      <header className="help">
        Help centre: <Link href="/">Back to the shop</Link>
      </header>
`;
var N4_GROUP_LAYOUT = (file, name, head) => `
// ` + file + `
import Link from 'next/link';

export default function ` + name + `({ children }) {
  return (
    <div>
` + head + `      {children}
    </div>
  );
}
`;
var N4_PG = (file, name, body) => `
// ` + file + `
export default function ` + name + `() {
  return ` + body + `;
}
`;
var N4_GROUPS_EX = N4_ROOT + N4_GROUP_LAYOUT('app/(shop)/layout.js', 'ShopLayout', N4_SHOPHEAD) + N4_PG('app/(shop)/page.js', 'Teas', '<h1>Our teas</h1>') +
  N4_GROUP_LAYOUT('app/(help)/layout.js', 'HelpLayout', N4_HELPHEAD) + N4_PG('app/(help)/faq/page.js', 'Faq', '<h1>Questions</h1>').replace(/\n$/, '');
var N4_FLAT_LAYOUT = `// app/layout.js
import Link from 'next/link';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
` + N4_SHOPHEAD.replace(/^ {6}/gm, '        ') + `        {children}
      </body>
    </html>
  );
}
`;
var N4_SITE_PAGES = (shop, help) => N4_PG('app/' + shop + 'page.js', 'Teas', '<h1>Our teas</h1>') + N4_PG('app/' + shop + 'basket/page.js', 'Basket', '<h1>Your basket</h1>') +
  N4_PG('app/' + help + 'faq/page.js', 'Faq', '<h1>Questions</h1>') + N4_PG('app/' + help + 'contact/page.js', 'Contact', '<h1>Contact us</h1>');
var N4_SITE0 = N4_FLAT_LAYOUT + N4_SITE_PAGES('', '').replace(/\n$/, '');
var N4_SITE1 = N4_ROOT + N4_GROUP_LAYOUT('app/(shop)/layout.js', 'ShopLayout', N4_SHOPHEAD) + N4_GROUP_LAYOUT('app/(help)/layout.js', 'HelpLayout', N4_HELPHEAD) + N4_SITE_PAGES('(shop)/', '(help)/').replace(/\n$/, '');
/* n16l2 and n16l3: the tea shop's data */
var N4_TEA_SHOP_DB = `// lib/db.js
` + N4_PAUSE + `
const TEAS = [
  { id: 1, name: "Green tea", price: 4 },
  { id: 2, name: "Mint tea", price: 3 },
];
const views = {};

export async function getTea(id) {
  await pause(10);
  return TEAS.find((t) => t.id === id);
}

export async function getReviews(id) {
  await pause(300);
  return id === 1 ? ["Fresh", "Very green"]
    : ["Cooling"];
}

// counting a view is slow: it goes to
// another service
export async function recordView(id) {
  await pause(300);
  views[id] = (views[id] || 0) + 1;
}

export async function getViews() {
  return TEAS.map((t) => ({
    name: t.name,
    count: views[t.id] || 0,
  }));
}
`;
var N4_TEAPAGE = (file, imp, record, reviews) => `
// ` + file + `
import { notFound } from 'next/navigation';
` + imp + `
export default async function TeaPage({ params }) {
  const { id } = await params;
  const tea = await getTea(Number(id));
  if (!tea) notFound();
` + record + `  return (
    <main>
      <h1>{tea.name}</h1>
      <p>£{tea.price} a box</p>
` + reviews + `    </main>
  );
}
`;
var N4_REC_WAIT = `  await recordView(tea.id);
`;
var N4_REC_AFTER = `  after(() => recordView(tea.id));
`;
var N4_STATS = (file) => `
// ` + file + `
import { getViews } from '@/lib/db';

export default async function Stats() {
  const rows = await getViews();
  return (
    <main>
      <h1>Views</h1>
      <ul className="views">
        {rows.map((r) => (
          <li key={r.name}>{r.name}: {r.count}</li>
        ))}
      </ul>
    </main>
  );
}`;
var N4_HOME_LINKS = `
// app/page.js
import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <h1>Our teas</h1>
      <Link href="/tea/1">Green tea</Link>{" "}
      <Link href="/tea/2">Mint tea</Link>
    </main>
  );
}
`;
var N4_AFTER_IMP = (after) => (after ? `import { after } from 'next/server';
` : '') + `import { getTea, recordView } from '@/lib/db';
`;
var N4_VIEWS = (after) => N4_TEA_SHOP_DB + N4_HOME_LINKS + N4_TEAPAGE('app/tea/[id]/page.js', N4_AFTER_IMP(after), after ? N4_REC_AFTER : N4_REC_WAIT, '') + N4_STATS('app/stats/page.js');
/* n16l3: the shop, ready to ship */
var N4_REVIEWS_INLINE = `      <h2>Reviews</h2>
      <ul className="reviews">
        {reviews.map((r) => <li key={r}>{r}</li>)}
      </ul>
`;
var N4_REVIEWS_COMP = `async function Reviews({ id }) {
  const reviews = await getReviews(id);
  return (
    <ul className="reviews">
      {reviews.map((r) => <li key={r}>{r}</li>)}
    </ul>
  );
}
`;
var N4_REVIEWS_STREAM = `      <h2>Reviews</h2>
      <Suspense fallback={
        <p className="wait">Loading reviews…</p>
      }>
        <Reviews id={tea.id} />
      </Suspense>
`;
var N4_HELP_PAGE = (dir) => N4_PG('app/' + dir + 'faq/page.js', 'Faq', '<h1>Questions</h1>');
var N4_SHOP = (stage) => {
  var groups = stage >= 1, shop = groups ? '(shop)/' : '', help = groups ? '(help)/' : '';
  var imp = (stage >= 3 ? `import { after } from 'next/server';
` : '') + (stage >= 2 ? `import { Suspense } from 'react';
` : '') + `import { getTea, getReviews, recordView }
  from '@/lib/db';
` + (stage >= 2 ? '\n' + N4_REVIEWS_COMP : '');
  var record = stage >= 3 ? N4_REC_AFTER : '', reviews = stage >= 2 ? N4_REVIEWS_STREAM : N4_REVIEWS_INLINE;
  var page = N4_TEAPAGE('app/' + shop + 'tea/[id]/page.js', imp, record + (stage >= 2 ? '' : `  const reviews = await getReviews(tea.id);
`), reviews);
  return N4_TEA_SHOP_DB + (groups ? '\n' + N4_ROOT + N4_GROUP_LAYOUT('app/(shop)/layout.js', 'ShopLayout', N4_SHOPHEAD) + N4_GROUP_LAYOUT('app/(help)/layout.js', 'HelpLayout', N4_HELPHEAD) : '\n' + N4_FLAT_LAYOUT) +
    N4_HOME_LINKS.replace('// app/page.js', '// app/' + shop + 'page.js') + page + N4_HELP_PAGE(help) + N4_STATS('app/stats/page.js');
};
var N4_S0 = N4_SHOP(0), N4_S1 = N4_SHOP(1), N4_S2 = N4_SHOP(2), N4_S3 = N4_SHOP(3);

COURSE_NEXT.units.push(
  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'n16', title: 'Ready to ship',
    lessons: [
      {
        id: 'n16l1', title: 'Sections with their own look', blurb: 'Route groups: a layout for each part of a site, with no change to the addresses',
        steps: [
          { t: 'learn', h: 'Folders in brackets',
            md: 'A shop and its help pages want different headers, but the addresses should stay simple: / and /faq, not /shop and /help/faq.\n\nA folder whose name is in brackets, such as `(shop)` or `(help)`, is a route group. It’s left out of the address, but it can have a layout of its own. So `app/(help)/faq/page.js` is still /faq, and it gets the help layout. Move between the two.',
            code: N4_GROUPS_EX },
          { t: 'choice', q: 'What address does `app/(account)/settings/page.js` answer at?',
            opts: ['/settings', '/account/settings', '/(account)/settings', 'None: brackets aren’t allowed'], a: 0,
            why: 'The brackets tell Next.js to leave that folder’s name out of the address. Its layout still wraps every page inside it.' },
          { t: 'learn', h: 'What goes where',
            md: 'The root layout, `app/layout.js`, still wraps everything, so it keeps the `<html>` and `<body>` tags. Each group’s layout adds only what’s special to that part.\n\nGroups are also a way of tidying a big project: pages that belong together sit together, whatever their addresses. Two pages in different groups mustn’t end up with the same address, or Next.js reports the clash.' },
          { t: 'blank', q: 'Give the help pages a layout of their own', code: `// app/___/layout.js\nexport default function HelpLayout({ children }) {\n  return <div className="help">{children}</div>;\n}`, gaps: ['(help)'],
            opts: ['(help)', '[help]', 'help', '_help'],
            why: 'Round brackets make a route group. Square brackets would make a dynamic part of the address, and a leading underscore hides a folder from routing altogether.' },
          { t: 'choice', q: 'A site has `app/(shop)/about/page.js` and `app/(info)/about/page.js`. What happens?',
            opts: ['Next.js reports an error: both answer at /about', 'Each group gets its own /about', '/about shows the one in (shop)', 'Both pages show, one under the other'], a: 0,
            why: 'Groups don’t change addresses, so these two collide. One of them has to move, or be renamed.' },
          { t: 'code', q: 'Every page has the shop’s header. Give the help pages, /faq and /contact, a look of their own: put them in a `(help)` group whose layout shows the help header, `<header className="help">`, given here as `HelpLayout`. Put the shop’s pages in a `(shop)` group with the shop header, and leave the root layout with just the `<html>` and `<body>`.',
            css: 'header{padding:6px 0;margin-bottom:6px;border-bottom:1px solid #ccd}',
            starter: N4_SITE0 + `\n\n// app/(help)/layout.js` + N4_GROUP_LAYOUT('', 'HelpLayout', N4_HELPHEAD).replace(/^\n\/\/ \n/, '\n'),
            flow: [{ go: '/faq' },
              { dom: [{ sel: 'header.help', msg: 'The FAQ should have the help header. Move it into the group: `// app/(help)/faq/page.js`.' }, { sel: 'header.shop', count: 0, msg: 'The FAQ shouldn’t have the shop’s header as well. Take the header out of the root layout, `app/layout.js`, and put it in `// app/(shop)/layout.js`.' }, { sel: 'h1', text: 'Questions', msg: 'The FAQ should still show its heading.' }] },
              { url: '/faq', msg: 'The FAQ should still be at /faq: the group’s name in brackets is left out of the address.' },
              { go: '/contact' }, { dom: [{ sel: 'header.help', msg: 'The contact page should have the help header too: `// app/(help)/contact/page.js`.' }, { sel: 'header.shop', count: 0, msg: 'The contact page shouldn’t have the shop header.' }] },
              { go: '/' }, { dom: [{ sel: 'header.shop', msg: 'The home page should have the shop header: move it into the `(shop)` group, `// app/(shop)/page.js`, beside a layout with that header.' }, { sel: 'header.help', count: 0, msg: 'The home page shouldn’t have the help header.' }] },
              { go: '/basket' }, { dom: [{ sel: 'header.shop', msg: 'The basket should have the shop header: `// app/(shop)/basket/page.js`.' }, { sel: 'h1', text: 'Your basket', msg: 'The basket should still show at /basket.' }] }],
            nudge: 'Most of the work is changing the file comments. The shop’s header moves out of the root layout into a layout of its own.',
            hint: 'Make `// app/layout.js` return only `<html lang="en"><body>{children}</body></html>`. Add `// app/(shop)/layout.js`, with the shop header and `{children}` in a `<div>`. Then rename the pages: `app/(shop)/page.js`, `app/(shop)/basket/page.js`, `app/(help)/faq/page.js` and `app/(help)/contact/page.js`.',
            sol: N4_SITE1 }
        ]
      },
      {
        id: 'n16l2', title: 'Work after the answer', blurb: 'after(): jobs that wait until the visitor has their page',
        steps: [
          { t: 'learn', h: 'Counting a view slows the page',
            md: 'This tea page counts each view, and counting goes to another service, which is slow. The page awaits it before returning, so every visitor waits for a job that doesn’t affect what they see.\n\nOpen a tea, and notice the pause. Then look at the stats.',
            code: N4_VIEWS(false) },
          { t: 'learn', h: '`after`',
            md: '`after` from `next/server` takes a function, and runs it once the response has been sent. The visitor gets their page at once, and the counting happens afterwards.\n\nIt’s made for logging, analytics, and other side jobs. It works in pages, layouts, Server Functions, route handlers and `proxy.js`, and it runs even when the page ends in an error, `notFound` or `redirect`. It’s been stable since Next.js 15.1. Open a tea now.',
            code: N4_VIEWS(true) },
          { t: 'choice', q: 'What does `after(() => recordView(id))` change for the visitor?',
            opts: ['They get the page without waiting for the view to be recorded', 'The view is never recorded, because the page has gone', 'The view is recorded in their browser instead', 'The page waits longer, to be sure the view is saved'], a: 0,
            why: 'The job still happens, on the server, just after the page has gone. The visitor doesn’t wait for it.' },
          { t: 'learn', h: 'What it can’t do',
            md: 'In a page or a layout, the function given to `after` can’t call `cookies()` or `headers()`: by the time it runs, the page has been drawn. Read what you need first, and use the value inside.\n\nAnd `after` is best effort. If the server stops, the job is lost, and it isn’t tried again. For work that must happen, such as sending a receipt or taking a payment, use a proper background job instead.',
            norun: true, code: `const jar = await cookies();\nconst who = jar.get("user")?.value || "guest";\n\nafter(() => {\n  logVisit(who, tea.id);\n});` },
          { t: 'spot', q: 'This page will fail when its `after` job runs. Which line is the problem?',
            code: `export default async function Page() {\n  after(async () => {\n    const jar = await cookies();\n    log(jar.get("user")?.value);\n  });\n  return <h1>Welcome</h1>;\n}`, a: 3,
            why: 'In a page, `cookies()` can’t be called inside `after`. Read the cookie before calling `after`, and use the value inside it.' },
          { t: 'choice', q: 'Which job should not rely on `after`?',
            opts: ['Charging a customer’s card', 'Counting a page view', 'Writing a line to a log', 'Telling an analytics service about a visit'], a: 0,
            why: 'A payment has to happen exactly once, whatever goes wrong. `after` isn’t retried if the server stops, so it suits jobs where losing one now and then doesn’t matter.' },
          { t: 'fix', q: 'Each tea page waits for its view to be counted before it shows anything. Keep counting the views, but do it after the page has been sent.',
            starter: N4_VIEWS(false),
            must: [[/after\s*\(/, 'Schedule the count with `after(() => recordView(tea.id));`, imported from `next/server`.']],
            flow: [{ go: '/tea/2', during: [{ sel: 'h1', text: 'Mint tea', msg: 'The tea page should show straight away, without waiting for the view to be counted. Don’t await `recordView` in the page: pass it to `after`.' }] },
              { go: '/stats' }, { dom: [{ sel: '.views li', text: 'Mint tea: 1', msg: 'The view should still be counted: after one visit, the stats should say Mint tea: 1.' }] },
              { go: '/tea/2' }, { go: '/tea/1' }, { go: '/stats' },
              { dom: [{ sel: '.views li', text: 'Mint tea: 2', msg: 'After a second visit, Mint tea should have 2 views.' }, { sel: '.views li', text: 'Green tea: 1', msg: 'Green tea should have 1 view.' }] }],
            nudge: 'The count still has to happen. It just mustn’t hold the page up.',
            hint: 'Import `after` from `next/server`, and replace `await recordView(tea.id);` with `after(() => recordView(tea.id));`.',
            sol: N4_VIEWS(true) }
        ]
      },
      {
        id: 'n16l3', title: 'Build: a tea shop ready to ship', blurb: 'Three stages: sections with their own look, reviews that stream, and views counted afterwards', build: true,
        steps: [
          { t: 'learn', h: 'The finishing work',
            md: 'This build takes a small tea shop and gets it ready for real visitors: a help section with its own look, a product page that shows at once while its reviews stream in, and view counting that never slows a page down.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Give the help page, /faq, its own section. Put the home page and the tea page in a `(shop)` group whose layout has the shop header, and the FAQ in a `(help)` group whose layout has `<header className="help">`, with a link back to the shop. The root layout keeps only the `<html>` and `<body>`, so the stats page, /stats, has no header at all.',
            starter: N4_S0,
            flow: [{ go: '/' }, { dom: [{ sel: 'header.shop', msg: 'The home page should have the shop header. Put it in the `(shop)` group, with a layout that holds the header.' }] },
              { go: '/tea/1' }, { dom: [{ sel: 'header.shop', msg: 'The tea page should have the shop header: `// app/(shop)/tea/[id]/page.js`.' }, { sel: 'h1', text: 'Green tea', msg: 'The tea page should still work at /tea/1.' }] },
              { go: '/faq' }, { dom: [{ sel: 'header.help', msg: 'The FAQ should have the help header, `<header className="help">`, from a layout in `// app/(help)/layout.js`.' }, { sel: 'header.shop', count: 0, msg: 'The FAQ shouldn’t have the shop header. Take the header out of the root layout.' }, { sel: 'header.help a', msg: 'The help header should have a link back to the shop.' }] },
              { url: '/faq', msg: 'The FAQ should still be at /faq.' },
              { go: '/stats' }, { dom: [{ sel: 'header', count: 0, msg: 'The stats page isn’t in either group, so it should have no header.' }, { sel: 'h1', text: 'Views', msg: 'The stats page should still work at /stats.' }] }],
            nudge: 'It’s the last lesson again: the header moves out of the root layout, and the pages move into groups by changing their file comments.',
            hint: 'Make `// app/layout.js` return only `<html lang="en"><body>{children}</body></html>`. Add `// app/(shop)/layout.js` with the shop header and `// app/(help)/layout.js` with `<header className="help">Help centre: <Link href="/">Back to the shop</Link></header>`. Rename `app/page.js` to `app/(shop)/page.js`, the tea page to `app/(shop)/tea/[id]/page.js`, and the FAQ to `app/(help)/faq/page.js`.',
            sol: N4_S1 },
          { t: 'code', carry: true, q: 'Stage 2. The tea page waits for its reviews. Show the tea at once: move the reviews into an async `Reviews` component that takes the tea’s `id`, and stream it in a `<Suspense>` whose fallback is `<p className="wait">Loading reviews…</p>`.',
            starter: N4_S1 + `\n`,
            must: [[/async\s+function\s+Reviews\s*\(/, 'Make an async component, `async function Reviews({ id }) { … }`, that gets the reviews itself.'], [/<Suspense\b/, 'Stream the reviews inside `<Suspense fallback={…}>`, imported from `react`.']],
            flow: [{ go: '/nowhere' }, { go: '/tea/1', during: [{ sel: 'h1', text: 'Green tea', msg: 'The tea should show at once. The page shouldn’t await `getReviews`.' }] },
              { dom: [{ sel: 'h1', text: 'Green tea', msg: 'The tea should show.' }, { sel: '.wait', text: /^Loading reviews/, msg: 'While the reviews are on their way, the fallback should show.' }] },
              { wait: 450 },
              { dom: [{ sel: '.reviews li', count: 2, msg: 'Once they arrive, Green tea’s two reviews should show, in `<ul className="reviews">`.' }, { sel: '.wait', count: 0, msg: 'Once the reviews are in, the fallback should go.' }] }],
            nudge: 'The same move as at the start of the level: a component that fetches its own slow data, wrapped in a Suspense.',
            hint: '`async function Reviews({ id }) { const reviews = await getReviews(id); return <ul className="reviews">…</ul>; }`. In the page, remove the `getReviews` line, and under the Reviews heading: `<Suspense fallback={<p className="wait">Loading reviews…</p>}><Reviews id={tea.id} /></Suspense>`.',
            sol: N4_S2 },
          { t: 'code', carry: true, q: 'Stage 3. Count a view each time a tea page is opened, with `recordView(tea.id)`, without making the page wait for it. The stats page shows the counts.',
            starter: N4_S2 + `\n`,
            must: [[/after\s*\(/, 'Count the view with `after(() => recordView(tea.id));`, imported from `next/server`.']],
            flow: [{ go: '/tea/1', during: [{ sel: 'h1', text: 'Green tea', msg: 'The tea page should still show straight away: hand `recordView` to `after`, rather than awaiting it.' }] },
              { go: '/tea/1' }, { go: '/tea/2' }, { go: '/stats' },
              { dom: [{ sel: '.views li', text: 'Green tea: 2', msg: 'Green tea was opened twice, so the stats should say Green tea: 2. Call `after(() => recordView(tea.id));` in the tea page, once the tea has been found.' }, { sel: '.views li', text: 'Mint tea: 1', msg: 'Mint tea was opened once, so it should say Mint tea: 1.' }] }],
            nudge: 'One line in the tea page, and an import.',
            hint: 'Import `after` from `next/server`. In the tea page, after the `notFound` check: `after(() => recordView(tea.id));`.',
            sol: N4_S3,
            why: 'That completes Level 4. Your Next.js apps can now stream their slow parts, avoid waterfalls, speak two languages, page through big lists with the state in the address, keep sections tidy, and do their side jobs without making anyone wait. That’s a professional Next.js toolkit.' }
        ]
      }
    ]
  }
);
