/* Next.js, Level 2 (units 5 to 8): nested layouts, search params and redirects; loading and error files; Server Functions and route handlers that change data; titles, environment variables, caching and going live.
   The preview gained loading.js, error.js, forms that call Server Functions, generateMetadata with title templates, process.env and a slow pretend server for this level. */
var N2_NET = {
  'https://api.loop.dev/slow/reviews': [{ id: 1, text: 'Lovely tea, quick delivery' }, { id: 2, text: 'The mint is my favourite' }],
  'https://api.loop.dev/slow/orders': [{ id: 71, item: 'Green tea' }, { id: 72, item: 'Teapot' }],
  'https://api.loop.dev/teas': [{ id: 1, name: 'Green', price: 3 }, { id: 2, name: 'Mint', price: 4 }]
};
var N2_ROOT = `// app/layout.js\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>{children}</body>\n    </html>\n  );\n}\n`;
var N2_TEAS = `// lib/teas.js\nexport const teas = [\n  { id: "green", name: "Green", price: 3 },\n  { id: "mint", name: "Mint", price: 4 },\n  { id: "chai", name: "Chai", price: 5 },\n  { id: "earl", name: "Earl Grey", price: 4 },\n];\n`;
var N2_GENRES = `// lib/games.js\nexport const games = [\n  { id: 1, title: "Pixel Quest", genre: "Adventure" },\n  { id: 2, title: "Moon Miner", genre: "Puzzle" },\n  { id: 3, title: "Turbo Lane", genre: "Racing" },\n  { id: 4, title: "Castle Keys", genre: "Puzzle" },\n];\n`;
var N2_S1 = N2_TEAS + `\n// app/page.js\nimport Link from 'next/link';\nimport { teas } from '@/lib/teas';\n\nexport default async function Home({ searchParams }) {\n  const { q = "" } = await searchParams;\n  const shown = teas.filter((t) =>\n    t.name.toLowerCase().includes(q.toLowerCase())\n  );\n  return (\n    <main>\n      <ul>\n        {shown.map((t) => (\n          <li key={t.id}>\n            <Link href={"/tea/" + t.id}>{t.name}</Link>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}`;
var N2_S2 = N2_S1.replace(`    <main>\n      <ul>`, `    <main>\n      <form action="/">\n        <input name="q" defaultValue={q} />\n        <button>Search</button>\n      </form>\n      <ul>`);
var N2_S3 = N2_S2 + `\n\n// app/tea/[id]/page.js\nimport { notFound } from 'next/navigation';\nimport { teas } from '@/lib/teas';\n\nexport async function generateMetadata({ params }) {\n  const { id } = await params;\n  const tea = teas.find((t) => t.id === id);\n  return { title: tea ? tea.name : "Not found" };\n}\n\nexport default async function Tea({ params }) {\n  const { id } = await params;\n  const tea = teas.find((t) => t.id === id);\n  if (!tea) notFound();\n  return (\n    <main>\n      <h1>{tea.name}</h1>\n      <p>£{tea.price}</p>\n    </main>\n  );\n}`;
var N2_DB = `// lib/db.js\nexport const messages = [\n  { id: 1, name: "Ann", text: "Lovely shop" },\n];\n`;
var N2_FORM = `      <form action={sign}>\n        <input name="name" placeholder="Your name" />\n        <input name="text" placeholder="Message" />\n        <button>Sign</button>\n      </form>\n`;
var N2_G0 = N2_DB + `\n// app/page.js\nimport { messages } from '@/lib/db';\n\nexport default function Home() {\n\n  return (\n    <main>\n      <h1>Guestbook</h1>\n      <form>\n        <input name="name" placeholder="Your name" />\n        <input name="text" placeholder="Message" />\n        <button>Sign</button>\n      </form>\n      <ul>\n        {messages.map((m) => (\n          <li key={m.id}>{m.name}: {m.text}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}`;
var N2_G1 = N2_DB + `\n// app/page.js\nimport { revalidatePath } from 'next/cache';\nimport { messages } from '@/lib/db';\n\nexport default function Home() {\n  async function sign(formData) {\n    "use server";\n    const last = messages[messages.length - 1];\n    messages.push({\n      id: last ? last.id + 1 : 1,\n      name: formData.get("name"),\n      text: formData.get("text"),\n    });\n    revalidatePath("/");\n  }\n\n  return (\n    <main>\n      <h1>Guestbook</h1>\n` + N2_FORM + `      <ul>\n        {messages.map((m) => (\n          <li key={m.id}>{m.name}: {m.text}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}`;
var N2_SIGN = `  async function sign(formData) {\n    "use server";\n    const name = String(formData.get("name") || "").trim();\n    const text = String(formData.get("text") || "").trim();\n    if (!name || !text || text.length > 100) return;\n    const last = messages[messages.length - 1];\n    messages.push({ id: last ? last.id + 1 : 1, name, text });\n    revalidatePath("/");\n  }\n\n`;
var N2_G2 = N2_DB + `\n// app/page.js\nimport { revalidatePath } from 'next/cache';\nimport { messages } from '@/lib/db';\n\nexport default function Home() {\n` + N2_SIGN + `  return (\n    <main>\n      <h1>Guestbook</h1>\n` + N2_FORM + `      <ul>\n        {messages.map((m) => (\n          <li key={m.id}>{m.name}: {m.text}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}`;
var N2_G3 = N2_DB + `\n// app/page.js\nimport { revalidatePath } from 'next/cache';\nimport { messages } from '@/lib/db';\n\nexport async function generateMetadata() {\n  return { title: "Guestbook (" + messages.length + ")" };\n}\n\nexport default function Home() {\n` + N2_SIGN + `  async function remove(formData) {\n    "use server";\n    const id = Number(formData.get("id"));\n    const at = messages.findIndex((m) => m.id === id);\n    if (at >= 0) messages.splice(at, 1);\n    revalidatePath("/");\n  }\n\n  return (\n    <main>\n      <h1>Guestbook</h1>\n` + N2_FORM + `      <ul>\n        {messages.map((m) => (\n          <li key={m.id}>\n            {m.name}: {m.text}\n            <form action={remove}>\n              <input type="hidden" name="id" value={m.id} />\n              <button>Remove</button>\n            </form>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}`;
COURSE_NEXT.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'n5', title: 'Routes in depth',
    lessons: [
      {
        id: 'n5l1', title: 'Layouts inside layouts', blurb: 'A frame for one section of a site',
        steps: [
          { t: 'learn', h: 'A layout for a folder',
            md: 'The root layout wraps every page. A `layout.js` inside a folder wraps only the pages in that folder and below it, and sits inside the root layout. It’s how one section of a site gets a menu of its own.\n\nPress the two links. The account menu stays, and only the part beneath it changes.',
            path: '/account',
            code: N2_ROOT + `\n// app/account/layout.js\nimport Link from 'next/link';\n\nexport default function AccountLayout({ children }) {\n  return (\n    <section>\n      <nav>\n        <Link href="/account">Profile</Link>{" | "}\n        <Link href="/account/orders">Orders</Link>\n      </nav>\n      {children}\n    </section>\n  );\n}\n\n// app/account/page.js\nexport default function Profile() {\n  return <h1>Your profile</h1>;\n}\n\n// app/account/orders/page.js\nexport default function Orders() {\n  return <h1>Your orders</h1>;\n}` },
          { t: 'choice', q: 'There’s a file at app/account/layout.js. Which pages does it wrap?',
            opts: ['Every page in the account folder, and in folders below it', 'Every page in the whole app', 'Only the page at app/account/page.js', 'Only the pages that import it'], a: 0,
            why: 'A layout applies to its own folder and everything nested inside. Nothing has to import it.' },
          { t: 'learn', h: 'Layouts stay put',
            md: 'When a visitor moves between two pages that share a layout, Next keeps the layout as it is, and swaps only the page inside. A search box in the layout keeps its text, and a menu keeps its scroll position.\n\nThat’s the difference between a layout and a component you paste into every page.' },
          { t: 'learn', h: 'Folders that don’t count',
            md: 'Sometimes you want to group pages without changing their addresses. A folder whose name is in round brackets is a route group: it organises files, and is left out of the address. Each group can have a layout of its own.\n\nThe teas page here lives in `app/(shop)/teas`, and its address is just /teas.',
            path: '/teas',
            code: N2_ROOT + `\n// app/(shop)/layout.js\nexport default function ShopLayout({ children }) {\n  return (\n    <div>\n      <p>Free delivery over £20</p>\n      {children}\n    </div>\n  );\n}\n\n// app/(shop)/teas/page.js\nexport default function Teas() {\n  return <h1>Teas</h1>;\n}\n\n// app/about/page.js\nexport default function About() {\n  return <h1>About us</h1>;\n}` },
          { t: 'choice', q: 'What address does app/(shop)/teas/page.js answer at?',
            opts: ['/teas', '/shop/teas', '/(shop)/teas', '/teas/shop'], a: 0,
            why: 'Round brackets take a folder out of the address. It’s there for the files’ sake, and for the layout it can hold.' },
          { t: 'blank', q: 'Name the file that wraps every page in the help folder', code: `// app/help/___.js\nexport default function HelpFrame({ children }) {\n  return <section>{children}</section>;\n}`, gaps: ['layout'],
            opts: ['layout', 'page', 'route', 'wrapper'],
            why: 'The file name is what Next looks for. The function inside can be called anything.' },
          { t: 'code', q: 'The help pages need a shared heading. Add a layout for the help folder that shows a second-level heading saying Help centre above whichever help page is open.',
            starter: N2_ROOT + `\n// app/page.js\nexport default function Home() {\n  return <h1>Home</h1>;\n}\n\n// app/help/page.js\nexport default function Help() {\n  return <h1>Help</h1>;\n}\n\n// app/help/returns/page.js\nexport default function Returns() {\n  return <h1>Returns</h1>;\n}`,
            flow: [{ go: '/help' }, { dom: [{ sel: 'h2', text: 'Help centre', msg: 'At /help there should be an `<h2>` saying Help centre. Add a file called app/help/layout.js.' }, { sel: 'h1', text: 'Help', msg: 'The layout has to show the page inside it: put `{children}` after the heading.' }] },
              { go: '/help/returns' }, { dom: [{ sel: 'h2', text: 'Help centre', msg: 'The heading should show at /help/returns as well.' }, { sel: 'h1', text: 'Returns', msg: 'The Returns page should still show under the heading.' }] },
              { go: '/' }, { dom: [{ sel: 'h2', count: 0, msg: 'The Help centre heading should only show on help pages. Put the layout in app/help, not in app.' }] }],
            hint: 'Add a third file: `// app/help/layout.js`, exporting a function that takes `{ children }` and returns a `<section>` holding `<h2>Help centre</h2>` and then `{children}`.',
            sol: N2_ROOT + `\n// app/page.js\nexport default function Home() {\n  return <h1>Home</h1>;\n}\n\n// app/help/layout.js\nexport default function HelpLayout({ children }) {\n  return (\n    <section>\n      <h2>Help centre</h2>\n      {children}\n    </section>\n  );\n}\n\n// app/help/page.js\nexport default function Help() {\n  return <h1>Help</h1>;\n}\n\n// app/help/returns/page.js\nexport default function Returns() {\n  return <h1>Returns</h1>;\n}` }
        ]
      },
      {
        id: 'n5l2', title: 'Search params', blurb: 'Read the part after the question mark',
        steps: [
          { t: 'learn', h: 'The query',
            md: 'An address can carry extra values after a question mark, as in `/?q=mint`. A page receives them as `searchParams`. Like `params`, it’s a promise, so it’s awaited.\n\nThe filtering here happens on the server. Press the links, and watch the address above the page.',
            code: N2_TEAS + `\n// app/page.js\nimport Link from 'next/link';\nimport { teas } from '@/lib/teas';\n\nexport default async function Home({ searchParams }) {\n  const { q = "" } = await searchParams;\n  const shown = teas.filter((t) =>\n    t.name.toLowerCase().includes(q)\n  );\n  return (\n    <main>\n      <Link href="/?q=mint">Mint</Link>{" | "}\n      <Link href="/?q=a">Has an a</Link>{" | "}\n      <Link href="/">All</Link>\n      <ul>\n        {shown.map((t) => <li key={t.id}>{t.name}</li>)}\n      </ul>\n    </main>\n  );\n}` },
          { t: 'choice', q: 'A visitor opens /teas?sort=price. How does the page read the word price?',
            opts: ['`const { sort } = await searchParams;`', '`const { sort } = await params;`', '`const sort = props.query;`', '`const sort = window.sort;`'], a: 0,
            why: '`params` holds the parts of the address matched by square brackets. Everything after the question mark is in `searchParams`.' },
          { t: 'learn', h: 'Why put it in the address?',
            md: 'A filter kept in `useState` vanishes on reload, and can’t be sent to a friend. A filter in the address can be bookmarked, shared, and reached with the back button.\n\nA default covers the case where it’s missing: `const { sort = "name" } = await searchParams;`.',
            code: N2_TEAS + `\n// app/page.js\nimport Link from 'next/link';\nimport { teas } from '@/lib/teas';\n\nexport default async function Home({ searchParams }) {\n  const { sort = "name" } = await searchParams;\n  const list = [...teas].sort((a, b) =>\n    sort === "price" ? a.price - b.price\n      : a.name.localeCompare(b.name)\n  );\n  return (\n    <main>\n      <Link href="/?sort=name">By name</Link>{" | "}\n      <Link href="/?sort=price">By price</Link>\n      <ul>\n        {list.map((t) => (\n          <li key={t.id}>{t.name}: £{t.price}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}` },
          { t: 'choice', q: 'Why keep a filter in the address, and not in useState?',
            opts: ['The filtered page can be shared, bookmarked and reloaded', 'State can’t hold a piece of text', 'It stops the page being fetched twice', 'Addresses are private, and state isn’t'], a: 0,
            why: 'The address is the one piece of state every browser already knows how to save, send and go back to.' },
          { t: 'learn', h: 'A search box with no JavaScript',
            md: 'An ordinary HTML form does this by itself. When it’s submitted, the browser adds each named field to the address in `action`, and goes there. No state, no handler, and it works before any script has loaded.',
            code: N2_TEAS + `\n// app/page.js\nimport { teas } from '@/lib/teas';\n\nexport default async function Home({ searchParams }) {\n  const { q = "" } = await searchParams;\n  const shown = teas.filter((t) =>\n    t.name.toLowerCase().includes(q.toLowerCase())\n  );\n  return (\n    <main>\n      <form action="/">\n        <input name="q" defaultValue={q} />\n        <button>Search</button>\n      </form>\n      <ul>\n        {shown.map((t) => <li key={t.id}>{t.name}</li>)}\n      </ul>\n    </main>\n  );\n}` },
          { t: 'blank', q: 'Read the query, with an empty default', code: `export default async function Home({ searchParams }) {\n  const { q = "" } = await ___;\n}`, gaps: ['searchParams'],
            opts: ['searchParams', 'params', 'query', 'request'],
            why: 'The page is handed `searchParams` as a prop, and waits for it.' },
          { t: 'code', q: 'Make the page filter the games by the `genre` in the address. At /?genre=Puzzle only the puzzle games show, and with no genre every game shows. The links are already there.',
            starter: N2_GENRES + `\n// app/page.js\nimport Link from 'next/link';\nimport { games } from '@/lib/games';\n\nexport default async function Home() {\n  return (\n    <main>\n      <Link href="/?genre=Puzzle">Puzzle</Link>{" | "}\n      <Link href="/?genre=Racing">Racing</Link>{" | "}\n      <Link href="/">All</Link>\n      <ul>\n        {games.map((g) => <li key={g.id}>{g.title}</li>)}\n      </ul>\n    </main>\n  );\n}`,
            flow: [{ dom: [{ sel: 'li', count: 4, msg: 'With no genre in the address, all four games should show.' }] }, { go: '/?genre=Puzzle' },
              { dom: [{ sel: 'li', count: 2, msg: 'At /?genre=Puzzle there should be two games. Read `genre` from `searchParams`, and filter the list when it’s set.' }, { sel: 'li', text: 'Moon Miner', msg: 'Moon Miner is a puzzle game, so it should be showing.' }] }, { click: 'a[href="/?genre=Racing"]' },
              { dom: [{ sel: 'li', count: 1, msg: 'Pressing Racing should leave one game.' }, { sel: 'li', text: 'Turbo Lane', msg: 'The racing game is Turbo Lane.' }] }],
            hint: 'Take `{ searchParams }` as the prop. `const { genre } = await searchParams;`, then `const shown = genre ? games.filter((g) => g.genre === genre) : games;`, and map over `shown`.',
            sol: N2_GENRES + `\n// app/page.js\nimport Link from 'next/link';\nimport { games } from '@/lib/games';\n\nexport default async function Home({ searchParams }) {\n  const { genre } = await searchParams;\n  const shown = genre\n    ? games.filter((g) => g.genre === genre)\n    : games;\n  return (\n    <main>\n      <Link href="/?genre=Puzzle">Puzzle</Link>{" | "}\n      <Link href="/?genre=Racing">Racing</Link>{" | "}\n      <Link href="/">All</Link>\n      <ul>\n        {shown.map((g) => <li key={g.id}>{g.title}</li>)}\n      </ul>\n    </main>\n  );\n}` }
        ]
      },
      {
        id: 'n5l3', title: 'Sending people elsewhere', blurb: 'Redirects, and moving by code',
        steps: [
          { t: 'learn', h: 'redirect',
            md: 'Pages move, and some pages aren’t for everyone. `redirect` sends the visitor to another address before anything is drawn. It comes from `next/navigation`, and works in Server Components.\n\nThis preview opens at /old-teas. Look where it ends up.',
            path: '/old-teas',
            code: `// app/old-teas/page.js\nimport { redirect } from 'next/navigation';\n\nexport default function OldTeas() {\n  redirect("/teas");\n}\n\n// app/teas/page.js\nexport default function Teas() {\n  return <h1>Teas</h1>;\n}` },
          { t: 'choice', q: 'Which package does `redirect` come from?',
            opts: ['next/navigation', 'next/link', 'next/server', 'react'], a: 0,
            why: '`next/navigation` holds the tools for moving about: `redirect`, `notFound`, `useRouter` and `usePathname`.' },
          { t: 'learn', h: 'Moving from the browser',
            md: 'In a Client Component, `useRouter` gives a router you can steer from code. `router.push` goes to an address, as a link would. It’s for moves that follow something happening, such as a timer or the end of a quiz.',
            code: `// app/Finish.js\n"use client";\nimport { useRouter } from 'next/navigation';\n\nexport default function Finish() {\n  const router = useRouter();\n  return (\n    <button onClick={() => router.push("/thanks")}>\n      Finish\n    </button>\n  );\n}\n\n// app/page.js\nimport Finish from './Finish';\n\nexport default function Home() {\n  return <main><h1>Quiz</h1><Finish /></main>;\n}\n\n// app/thanks/page.js\nexport default function Thanks() {\n  return <h1>Thank you</h1>;\n}` },
          { t: 'learn', h: 'Which page is this?',
            md: '`usePathname` tells a Client Component the current address. Its classic use is a menu that marks the page you’re on.',
            css: 'a.on{font-weight:700;text-decoration:none;color:#111}',
            code: `// app/NavLink.js\n"use client";\nimport Link from 'next/link';\nimport { usePathname } from 'next/navigation';\n\nexport default function NavLink({ href, children }) {\n  const path = usePathname();\n  return (\n    <Link href={href} className={path === href ? "on" : ""}>\n      {children}\n    </Link>\n  );\n}\n\n// app/layout.js\nimport NavLink from './NavLink';\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <nav>\n          <NavLink href="/">Home</NavLink>{" | "}\n          <NavLink href="/teas">Teas</NavLink>\n        </nav>\n        {children}\n      </body>\n    </html>\n  );\n}\n\n// app/page.js\nexport default function Home() {\n  return <h1>Home</h1>;\n}\n\n// app/teas/page.js\nexport default function Teas() {\n  return <h1>Teas</h1>;\n}` },
          { t: 'choice', q: 'A component calls `usePathname()`. What must its file start with?',
            opts: ['`"use client";`', '`"use server";`', '`import React from \'react\';`', 'Nothing in particular'], a: 0,
            why: 'Hooks from `next/navigation` only work in a Client Component, and that line is what makes the file one.' },
          { t: 'blank', q: 'Get a router to steer from code', code: `"use client";\nimport { useRouter } from 'next/navigation';\n\nconst router = ___();`, gaps: ['useRouter'],
            opts: ['useRouter', 'redirect', 'usePathname', 'router'],
            why: '`useRouter()` hands back the router. `router.push("/thanks")` then moves the visitor.' },
          { t: 'code', q: 'The sale page has moved. Make /sale send every visitor to /offers.',
            starter: `// app/sale/page.js\nexport default function Sale() {\n  return <h1>Sale</h1>;\n}\n\n// app/offers/page.js\nexport default function Offers() {\n  return <h1>Offers</h1>;\n}`,
            must: [[/redirect\s*\(/, 'Call `redirect("/offers")`, imported from `next/navigation`.']],
            flow: [{ go: '/sale' }, { url: '/offers', msg: 'Opening /sale should end up at /offers. In the Sale page, call `redirect("/offers")`.' }, { dom: [{ sel: 'h1', text: 'Offers', msg: 'The Offers page should be showing.' }] }],
            hint: 'In app/sale/page.js: `import { redirect } from \'next/navigation\';`, and make the function’s body `redirect("/offers");`.',
            sol: `// app/sale/page.js\nimport { redirect } from 'next/navigation';\n\nexport default function Sale() {\n  redirect("/offers");\n}\n\n// app/offers/page.js\nexport default function Offers() {\n  return <h1>Offers</h1>;\n}` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'n6', title: 'Waiting and failing well',
    lessons: [
      {
        id: 'n6l1', title: 'loading.js', blurb: 'Something to look at while the data arrives',
        steps: [
          { t: 'learn', h: 'Fill the wait',
            md: 'A page that waits for slow data shows nothing until it’s finished, and a visitor who sees nothing presses the link again. A file called `loading.js`, beside the page, is shown at once, and replaced when the page is ready.\n\nThe reviews server in this preview takes about a second. Press the link.',
            net: N2_NET,
            code: `// app/page.js\nimport Link from 'next/link';\n\nexport default function Home() {\n  return <Link href="/reviews">Read the reviews</Link>;\n}\n\n// app/reviews/loading.js\nexport default function Loading() {\n  return <p>Fetching reviews…</p>;\n}\n\n// app/reviews/page.js\nexport default async function Reviews() {\n  const res = await fetch(\n    "https://api.loop.dev/slow/reviews");\n  const reviews = await res.json();\n  return (\n    <ul>\n      {reviews.map((r) => <li key={r.id}>{r.text}</li>)}\n    </ul>\n  );\n}` },
          { t: 'choice', q: 'Where does a loading file go?',
            opts: ['In the same folder as the page it stands in for', 'Only in the app folder itself, at the top', 'Inside the page’s own file', 'In a folder called loading'], a: 0,
            why: 'Like a layout, it covers its own folder and the folders below, until a nearer one takes over.' },
          { t: 'learn', h: 'The layout doesn’t wait',
            md: 'The loading file replaces only the page. The layouts around it are already on screen, so the menu works while the data is on its way.\n\nThe best loading screens are skeletons: grey shapes where the content will be. They make the wait feel shorter than a spinner does, because the page seems to be arriving.' },
          { t: 'choice', q: 'A slow page has a loading file. A visitor presses a link to it. What do they see first?',
            opts: ['The layout, with the loading file where the page will be', 'A blank screen, until the data has arrived', 'The page they were on, frozen', 'The error page, for a moment'], a: 0,
            why: 'Next can send the layout and the loading file straight away, because neither depends on the slow data.' },
          { t: 'learn', h: 'Finer control',
            md: 'Under the surface, `loading.js` wraps the page in React’s `<Suspense>`. You can use that directly, around one slow component, with a `fallback` to show meanwhile. The rest of the page then appears at once, and the slow part streams in when it’s ready.\n\nCurrent Next.js builds on this. It prepares everything it can ahead of time, and streams whatever has to wait. Level 4 comes back to it.',
            norun: true,
            code: `import { Suspense } from 'react';\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Mint tea</h1>\n      <Suspense fallback={<p>Fetching reviews…</p>}>\n        <Reviews />\n      </Suspense>\n    </main>\n  );\n}` },
          { t: 'code', q: 'The orders page waits on a slow server. Add a loading file for it that shows a paragraph saying Fetching your orders…',
            net: N2_NET,
            starter: `// app/page.js\nimport Link from 'next/link';\n\nexport default function Home() {\n  return <Link href="/orders">Your orders</Link>;\n}\n\n// app/orders/page.js\nexport default async function Orders() {\n  const res = await fetch(\n    "https://api.loop.dev/slow/orders");\n  const orders = await res.json();\n  return (\n    <ul>\n      {orders.map((o) => <li key={o.id}>{o.item}</li>)}\n    </ul>\n  );\n}`,
            flow: [{ go: '/orders', during: [{ sel: 'p', text: /Fetching your orders/, msg: 'While the orders are on their way, a paragraph should say Fetching your orders… Add a file called app/orders/loading.js.' }] },
              { dom: [{ sel: 'li', count: 2, msg: 'Once the data arrives, the two orders should replace the loading paragraph.' }] }],
            hint: 'Add `// app/orders/loading.js`, with `export default function Loading() { return <p>Fetching your orders…</p>; }`.',
            sol: `// app/page.js\nimport Link from 'next/link';\n\nexport default function Home() {\n  return <Link href="/orders">Your orders</Link>;\n}\n\n// app/orders/loading.js\nexport default function Loading() {\n  return <p>Fetching your orders…</p>;\n}\n\n// app/orders/page.js\nexport default async function Orders() {\n  const res = await fetch(\n    "https://api.loop.dev/slow/orders");\n  const orders = await res.json();\n  return (\n    <ul>\n      {orders.map((o) => <li key={o.id}>{o.item}</li>)}\n    </ul>\n  );\n}` }
        ]
      },
      {
        id: 'n6l2', title: 'error.js', blurb: 'When a page throws',
        steps: [
          { t: 'learn', h: 'A safety net for a folder',
            md: 'Servers go down, and data arrives in the wrong shape. When a page throws an error, Next looks for a file called `error.js` in the page’s folder, or the nearest one above, and shows that in the page’s place. The layout stays.\n\nAn error file has to be a Client Component. It’s handed the `error`, and a `retry` function that fetches the page again and draws it. Older code uses `reset`, which only redraws what the server already sent, so a server error just comes back. The stock server here doesn’t exist.',
            path: '/stock', net: N2_NET,
            code: `// app/stock/error.js\n"use client";\n\nexport default function StockError({ error, retry }) {\n  return (\n    <div>\n      <p>Stock levels aren’t available right now.</p>\n      <button onClick={retry}>Try again</button>\n    </div>\n  );\n}\n\n// app/stock/page.js\nexport default async function Stock() {\n  const res = await fetch("https://api.loop.dev/stock");\n  if (!res.ok) throw new Error("Stock server said " + res.status);\n  const stock = await res.json();\n  return <p>{stock.length} items</p>;\n}` },
          { t: 'choice', q: 'Why must error.js be a Client Component?',
            opts: ['It offers a button that tries again, which needs the browser', 'Errors can only happen in the browser', 'It has to run before the server starts', 'It needs to read the visitor’s cookies'], a: 0,
            why: 'The `retry` function is called from a press, and anything that responds to a press runs in the browser.' },
          { t: 'learn', h: 'What to show',
            md: 'Show a calm message and a way forward: try again, or go back. Don’t show the raw error. In a real deployment, Next replaces the message of a server error with a general one before it reaches the browser, so that file names and queries don’t leak. The details stay in the server’s log, which is where you look.' },
          { t: 'choice', q: 'In a live site, what does `error.message` hold for an error thrown on the server?',
            opts: ['A general message, with the details kept on the server', 'The full error, with file names and line numbers', 'The address of the visitor who caused it', 'Nothing: the error is undefined'], a: 0,
            why: 'An error message can give away how a site is built. Next keeps the real one on the server, and sends a reference number in its place.' },
          { t: 'learn', h: 'Missing isn’t broken',
            md: 'Two different things can go wrong, and each has its own tool. When the thing asked for doesn’t exist, such as a tea with an unknown id, call `notFound()`. The visitor sees the 404 page, and search engines are told the same.\n\nWhen something that should have worked has failed, throw an error, and let `error.js` handle it.' },
          { t: 'choice', q: 'A visitor asks for /tea/unicorn, and there’s no such tea. Which response fits?',
            opts: ['Call `notFound()`, so that they see the 404 page', 'Throw an error, so that error.js is shown', 'Send them to the home page without a word', 'Show the tea page with every field empty'], a: 0,
            why: 'Nothing is broken: the address is simply wrong. A 404 says so honestly, to people and to search engines.' },
          { t: 'code', q: 'When the stock server is down, this page crashes. Add an error file for the stock folder. It shows a paragraph with the class `oops` saying Stock is unavailable right now, and a button saying Try again that calls retry.',
            net: N2_NET,
            starter: `// app/stock/page.js\nexport default async function Stock() {\n  const res = await fetch("https://api.loop.dev/stock");\n  if (!res.ok) throw new Error("Stock server said " + res.status);\n  const stock = await res.json();\n  return <p>{stock.length} items</p>;\n}`,
            must: [[/["']use client["']/, 'An error file is a Client Component: make `"use client";` its first line.'], [/onClick\s*=\s*\{\s*(\(\s*\)\s*=>\s*)?retry/, 'Give the button `onClick={retry}`.']],
            flow: [{ go: '/stock' }, { dom: [{ sel: 'p.oops', text: 'Stock is unavailable right now', msg: 'At /stock there should be `<p className="oops">Stock is unavailable right now</p>`, from a file called app/stock/error.js.' }, { sel: 'button', text: 'Try again', msg: 'Add a button that says Try again.' }] }],
            hint: 'Add `// app/stock/error.js`. First line `"use client";`. Then a function that takes `{ error, retry }` and returns a `<div>` holding the paragraph and `<button onClick={retry}>Try again</button>`.',
            sol: `// app/stock/error.js\n"use client";\n\nexport default function StockError({ error, retry }) {\n  return (\n    <div>\n      <p className="oops">Stock is unavailable right now</p>\n      <button onClick={retry}>Try again</button>\n    </div>\n  );\n}\n\n// app/stock/page.js\nexport default async function Stock() {\n  const res = await fetch("https://api.loop.dev/stock");\n  if (!res.ok) throw new Error("Stock server said " + res.status);\n  const stock = await res.json();\n  return <p>{stock.length} items</p>;\n}` }
        ]
      },
      {
        id: 'n6l3', title: 'Build: a searchable shop', blurb: 'Three stages: a filtered list, a search box, a page for each tea', build: true,
        steps: [
          { t: 'learn', h: 'Search, list, detail',
            md: 'Almost every shop, library and directory on the web has this shape: a list you can search, and a page for each thing in it. The search lives in the address, so any result can be shared.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Finish the home page. It lists the teas, each as a Link labelled with the tea’s name that goes to /tea/ followed by its id. If the address has a `q`, only the teas whose name contains it show, whatever the capitals.',
            starter: N2_TEAS + `\n// app/page.js\nimport Link from 'next/link';\nimport { teas } from '@/lib/teas';\n\nexport default async function Home() {\n  return (\n    <main>\n      <ul>\n\n      </ul>\n    </main>\n  );\n}`,
            flow: [{ dom: [{ sel: 'li', count: 4, msg: 'With no search, all four teas should be listed.' }, { sel: 'a[href="/tea/mint"]', text: 'Mint', msg: 'Each tea should be a Link: Mint goes to /tea/mint.' }] }, { go: '/?q=EA' },
              { dom: [{ sel: 'li', count: 1, msg: 'At /?q=EA only Earl Grey should show. Lower-case both the name and `q` before comparing.' }, { sel: 'a[href="/tea/earl"]', text: 'Earl Grey', msg: 'The tea left showing should be Earl Grey.' }] }],
            hint: 'Take `{ searchParams }`, and `const { q = "" } = await searchParams;`. Filter with `t.name.toLowerCase().includes(q.toLowerCase())`, then map to `<li key={t.id}><Link href={"/tea/" + t.id}>{t.name}</Link></li>`.',
            sol: N2_S1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a search form above the list: a form whose action is `"/"`, holding an input named q and a button that says Search. Submitting it should lead to the filtered list.',
            starter: N2_S1 + `\n`,
            flow: [{ dom: [{ sel: 'form input[name="q"]', msg: 'Add a `<form action="/">` above the list, holding `<input name="q" />`.' }, { sel: 'form button', text: 'Search', msg: 'The form needs a button that says Search.' }] }, { type: ['input[name="q"]', 'mint'] }, { click: 'form button' },
              { dom: [{ sel: 'li', count: 1, msg: 'Searching for mint should leave one tea. The form’s `action` should be `"/"`, and the input’s `name` should be q.' }, { sel: 'li a', text: 'Mint', msg: 'The tea left showing should be Mint.' }] }],
            hint: 'Inside `<main>`, above the list: `<form action="/"><input name="q" defaultValue={q} /><button>Search</button></form>`. The browser does the rest.',
            sol: N2_S2 },
          { t: 'code', carry: true, q: 'Stage 3. Add the page for one tea, at /tea/ followed by its id. It shows the name as a main heading, and the price in a paragraph, such as £4. If there’s no tea with that id, call notFound(). Give the page a title with generateMetadata: the tea’s name.',
            starter: N2_S2 + `\n`,
            must: [[/generateMetadata\s*\(/, 'Export an async function called `generateMetadata` from the tea page, returning `{ title: tea.name }`.']],
            flow: [{ go: '/tea/mint' }, { dom: [{ sel: 'h1', text: 'Mint', msg: 'At /tea/mint the heading should say Mint. The file is app/tea/[id]/page.js.' }, { sel: 'p', text: '£4', msg: 'Under the heading, a paragraph should show the price: £4.' }] }, { title: 'Mint', msg: 'The title of /tea/mint should be Mint, from `generateMetadata`.' },
              { go: '/tea/unicorn' }, { title: '404', msg: 'An id that isn’t in the list should lead to the 404 page. Call `notFound()` when `find` comes back empty.' }],
            hint: 'A fourth file, `// app/tea/[id]/page.js`. In both functions: `const { id } = await params;` and `const tea = teas.find((t) => t.id === id);`. The page calls `notFound()` if there’s no tea. `generateMetadata` returns `{ title: tea ? tea.name : "Not found" }`.',
            sol: N2_S3,
            why: 'A list filtered by the address, a form that needs no script, and a page for each item that knows when it doesn’t exist. This is the backbone of most sites built with Next.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'n7', title: 'Changing data',
    lessons: [
      {
        id: 'n7l1', title: 'Server Functions and forms', blurb: 'Let a form change data on the server',
        steps: [
          { t: 'learn', h: 'A function that runs on the server',
            md: 'So far, pages have only read data. To change it, write a Server Function: an `async` function whose first line is `"use server"`. Hand it to a form as its `action`, and Next calls it on the server when the form is sent, with everything that was typed.\n\nAfter changing the data, `revalidatePath` tells Next to draw that page again.',
            code: `// lib/db.js\nexport const teas = ["Green"];\n\n// app/page.js\nimport { revalidatePath } from 'next/cache';\nimport { teas } from '@/lib/db';\n\nexport default function Home() {\n  async function addTea(formData) {\n    "use server";\n    teas.push(formData.get("name"));\n    revalidatePath("/");\n  }\n\n  return (\n    <main>\n      <form action={addTea}>\n        <input name="name" />\n        <button>Add</button>\n      </form>\n      <ul>\n        {teas.map((t, i) => <li key={i}>{t}</li>)}\n      </ul>\n    </main>\n  );\n}` },
          { t: 'choice', q: 'What does `formData.get("name")` give?',
            opts: ['What was typed in the input whose name is name', 'Whatever is in the first input on the page', 'The words on the button that was pressed', 'The address the form was sent from'], a: 0,
            why: 'Each field is filed under its `name` attribute. An input with no name isn’t sent at all.' },
          { t: 'learn', h: 'A file of their own',
            md: 'Server Functions usually live together. Put `"use server"` as the first line of a file, and every function it exports becomes one. Pages import them like anything else, and so can Client Components.',
            code: `// lib/db.js\nexport const teas = ["Green"];\n\n// app/actions.js\n"use server";\nimport { revalidatePath } from 'next/cache';\nimport { teas } from '@/lib/db';\n\nexport async function addTea(formData) {\n  teas.push(formData.get("name"));\n  revalidatePath("/");\n}\n\n// app/page.js\nimport { teas } from '@/lib/db';\nimport { addTea } from './actions';\n\nexport default function Home() {\n  return (\n    <main>\n      <form action={addTea}>\n        <input name="name" />\n        <button>Add</button>\n      </form>\n      <p>{teas.join(", ")}</p>\n    </main>\n  );\n}` },
          { t: 'choice', q: 'A Server Function adds a row, and the list on the page doesn’t change. What’s missing?',
            opts: ['A call such as `revalidatePath("/")`, to draw the page again', 'A second form, to fetch the new list', 'A `useState` in the page, to hold the rows', 'A longer wait before the page is checked'], a: 0,
            why: 'The data changed on the server, and the browser is still showing the page it was sent. Asking for the path to be revalidated sends a fresh one.' },
          { t: 'learn', h: 'A public door',
            md: 'A Server Function looks like a private helper, and isn’t. Next makes each one reachable with a POST request, and anybody can send a request to it with whatever data they like, without ever seeing your form.\n\nSo each one must check what it’s given, and check that the person asking is allowed to do it. The next lesson starts on the first of those.' },
          { t: 'blank', q: 'Mark this function as one that runs on the server', code: `async function addTea(formData) {\n  "___";\n  teas.push(formData.get("name"));\n}`, gaps: ['use server'],
            opts: ['use server', 'use client', 'server only', 'use action'],
            why: 'The directive goes first inside the function, or first in a file to cover all of its exports.' },
          { t: 'code', q: 'Make the form add a game. Write a Server Function called addGame inside the page. It pushes what was typed in the input onto the list, then calls `revalidatePath("/")`. Hand it to the form.',
            starter: `// lib/db.js\nexport const games = ["Pixel Quest"];\n\n// app/page.js\nimport { revalidatePath } from 'next/cache';\nimport { games } from '@/lib/db';\n\nexport default function Home() {\n\n  return (\n    <main>\n      <form>\n        <input name="title" />\n        <button>Add</button>\n      </form>\n      <ul>\n        {games.map((g, i) => <li key={i}>{g}</li>)}\n      </ul>\n    </main>\n  );\n}`,
            must: [[/["']use server["']/, 'The function’s first line has to be `"use server";`.'], [/action\s*=\s*\{\s*addGame\s*\}/, 'Hand the function to the form: `<form action={addGame}>`.']],
            flow: [{ dom: [{ sel: 'li', count: 1, msg: 'The list should start with one game.' }] }, { type: ['input', 'Moon Miner'] }, { click: 'button' },
              { dom: [{ sel: 'li', count: 2, msg: 'After typing a title and pressing Add there should be two games. Push `formData.get("title")` onto `games`, then call `revalidatePath("/")`.' }, { sel: 'li:last-child', text: 'Moon Miner', msg: 'The new game should be what was typed, at the end of the list.' }] }],
            hint: 'Above the `return`: `async function addGame(formData) { "use server"; games.push(formData.get("title")); revalidatePath("/"); }`. Then `<form action={addGame}>`.',
            sol: `// lib/db.js\nexport const games = ["Pixel Quest"];\n\n// app/page.js\nimport { revalidatePath } from 'next/cache';\nimport { games } from '@/lib/db';\n\nexport default function Home() {\n  async function addGame(formData) {\n    "use server";\n    games.push(formData.get("title"));\n    revalidatePath("/");\n  }\n\n  return (\n    <main>\n      <form action={addGame}>\n        <input name="title" />\n        <button>Add</button>\n      </form>\n      <ul>\n        {games.map((g, i) => <li key={i}>{g}</li>)}\n      </ul>\n    </main>\n  );\n}` }
        ]
      },
      {
        id: 'n7l2', title: 'Checking, and moving on', blurb: 'Validate on the server, then redirect',
        steps: [
          { t: 'learn', h: 'Never trust what arrives',
            md: 'The browser can check a form: `required` stops an empty box being sent. But the browser belongs to the visitor, and a request can be sent with no browser at all. The only check that counts is the one on the server.\n\nThis function tidies the text, and quietly refuses anything empty or too long. Try sending an empty box.',
            code: `// lib/db.js\nexport const teas = ["Green"];\n\n// app/page.js\nimport { revalidatePath } from 'next/cache';\nimport { teas } from '@/lib/db';\n\nexport default function Home() {\n  async function addTea(formData) {\n    "use server";\n    const name = String(formData.get("name") || "").trim();\n    if (!name || name.length > 20) return;\n    teas.push(name);\n    revalidatePath("/");\n  }\n\n  return (\n    <main>\n      <form action={addTea}>\n        <input name="name" />\n        <button>Add</button>\n      </form>\n      <p>{teas.join(", ")}</p>\n    </main>\n  );\n}` },
          { t: 'choice', q: 'An input has the `required` attribute. Why check for an empty value in the Server Function as well?',
            opts: ['A request can be sent without the form, skipping the browser’s check', 'The `required` attribute doesn’t work on text boxes', 'The server’s check runs first, before the browser’s', 'Two checks make the form send faster'], a: 0,
            why: 'Checks in the browser are a courtesy to honest visitors. Checks on the server are the lock.' },
          { t: 'learn', h: 'Somewhere to go afterwards',
            md: 'A form on a page of its own usually ends by sending the visitor back to the list. Call `redirect` as the function’s last step. Revalidate first, because nothing after a `redirect` runs.\n\nThis preview opens on the form at /new.',
            path: '/new',
            code: `// lib/db.js\nexport const teas = ["Green"];\n\n// app/new/page.js\nimport { revalidatePath } from 'next/cache';\nimport { redirect } from 'next/navigation';\nimport { teas } from '@/lib/db';\n\nexport default function NewTea() {\n  async function create(formData) {\n    "use server";\n    teas.push(formData.get("name"));\n    revalidatePath("/");\n    redirect("/");\n  }\n\n  return (\n    <form action={create}>\n      <input name="name" />\n      <button>Save</button>\n    </form>\n  );\n}\n\n// app/page.js\nimport Link from 'next/link';\nimport { teas } from '@/lib/db';\n\nexport default function Home() {\n  return (\n    <main>\n      <p>{teas.join(", ")}</p>\n      <Link href="/new">Add a tea</Link>\n    </main>\n  );\n}` },
          { t: 'learn', h: 'Which row?',
            md: 'A list often has a button on every row. Give each row a small form of its own, with a hidden input that carries the row’s id. The Server Function reads the id, and knows which row to act on.',
            code: `// lib/db.js\nexport const teas = [\n  { id: 1, name: "Green" },\n  { id: 2, name: "Mint" },\n];\n\n// app/page.js\nimport { revalidatePath } from 'next/cache';\nimport { teas } from '@/lib/db';\n\nexport default function Home() {\n  async function remove(formData) {\n    "use server";\n    const id = Number(formData.get("id"));\n    const at = teas.findIndex((t) => t.id === id);\n    if (at >= 0) teas.splice(at, 1);\n    revalidatePath("/");\n  }\n\n  return (\n    <ul>\n      {teas.map((t) => (\n        <li key={t.id}>\n          {t.name}\n          <form action={remove}>\n            <input type="hidden" name="id" value={t.id} />\n            <button>Remove</button>\n          </form>\n        </li>\n      ))}\n    </ul>\n  );\n}` },
          { t: 'choice', q: 'How does a Remove button’s Server Function know which row to delete?',
            opts: ['From a hidden input in the same form', 'From the words on the button', 'From the order the rows were drawn in', 'It can’t: each row needs a page of its own'], a: 0,
            why: 'A hidden input is sent with the form like any other. Everything that arrives is text, which is why the id is turned back into a number.' },
          { t: 'learn', h: 'Telling the visitor',
            md: 'A function that quietly refuses bad input leaves the visitor guessing. React’s `useActionState` hook, used in a Client Component, hands the function’s return value back to the form, along with a flag that’s true while it’s running. That’s how a form shows “Saving…” and then “Name is too long”.\n\nLevel 3 opens with it.' },
          { t: 'code', q: 'Give each game a Remove button. Write a Server Function called removeGame that reads the hidden id, takes that game out of the list, and calls `revalidatePath("/")`. Put each button in a form with a hidden input named id.',
            starter: `// lib/db.js\nexport const games = [\n  { id: 1, title: "Pixel Quest" },\n  { id: 2, title: "Moon Miner" },\n  { id: 3, title: "Turbo Lane" },\n];\n\n// app/page.js\nimport { revalidatePath } from 'next/cache';\nimport { games } from '@/lib/db';\n\nexport default function Home() {\n\n  return (\n    <ul>\n      {games.map((g) => (\n        <li key={g.id}>\n          {g.title}\n        </li>\n      ))}\n    </ul>\n  );\n}`,
            must: [[/["']use server["']/, 'The function’s first line has to be `"use server";`.']],
            flow: [{ dom: [{ sel: 'li form button', text: 'Remove', count: 3, msg: 'Each of the three games needs a form holding a button that says Remove.' }, { sel: 'li form input[type="hidden"][name="id"]', count: 3, msg: 'Each form needs `<input type="hidden" name="id" value={g.id} />`.' }] }, { click: 'li:nth-child(2) button' },
              { dom: [{ sel: 'li', count: 2, msg: 'Pressing Remove on the second game should leave two. Find the game by its id, `splice` it out, and call `revalidatePath("/")`.' }, { sel: 'li:nth-child(2)', text: /^Turbo Lane/, msg: 'Moon Miner should be the one that went, leaving Turbo Lane second.' }] }],
            hint: 'The function: `"use server";`, `const id = Number(formData.get("id"));`, `const at = games.findIndex((g) => g.id === id);`, `if (at >= 0) games.splice(at, 1);`, `revalidatePath("/");`. In each row: `<form action={removeGame}><input type="hidden" name="id" value={g.id} /><button>Remove</button></form>`.',
            sol: `// lib/db.js\nexport const games = [\n  { id: 1, title: "Pixel Quest" },\n  { id: 2, title: "Moon Miner" },\n  { id: 3, title: "Turbo Lane" },\n];\n\n// app/page.js\nimport { revalidatePath } from 'next/cache';\nimport { games } from '@/lib/db';\n\nexport default function Home() {\n  async function removeGame(formData) {\n    "use server";\n    const id = Number(formData.get("id"));\n    const at = games.findIndex((g) => g.id === id);\n    if (at >= 0) games.splice(at, 1);\n    revalidatePath("/");\n  }\n\n  return (\n    <ul>\n      {games.map((g) => (\n        <li key={g.id}>\n          {g.title}\n          <form action={removeGame}>\n            <input type="hidden" name="id" value={g.id} />\n            <button>Remove</button>\n          </form>\n        </li>\n      ))}\n    </ul>\n  );\n}` }
        ]
      },
      {
        id: 'n7l3', title: 'Route handlers that change data', blurb: 'POST, DELETE and status codes',
        steps: [
          { t: 'learn', h: 'More than GET',
            md: 'Level 1 wrote route handlers that answer GET requests. A `route.js` file can export a function for each kind of request. `POST` is the one for adding something. It reads what was sent with `await request.json()`.\n\nThe second argument to `Response.json` sets the status. 201 means “created”. The button here sends a POST, and then refreshes the page.',
            code: `// lib/db.js\nexport const teas = [{ id: 1, name: "Green" }];\n\n// app/api/teas/route.js\nimport { teas } from '@/lib/db';\n\nexport async function GET() {\n  return Response.json(teas);\n}\n\nexport async function POST(request) {\n  const body = await request.json();\n  const tea = { id: teas.length + 1, name: body.name };\n  teas.push(tea);\n  return Response.json(tea, { status: 201 });\n}\n\n// app/AddMint.js\n"use client";\nimport { useRouter } from 'next/navigation';\n\nexport default function AddMint() {\n  const router = useRouter();\n  async function add() {\n    await fetch("/api/teas", {\n      method: "POST",\n      body: JSON.stringify({ name: "Mint" }),\n    });\n    router.refresh();\n  }\n  return <button onClick={add}>Add mint</button>;\n}\n\n// app/page.js\nimport { teas } from '@/lib/db';\nimport AddMint from './AddMint';\n\nexport default function Home() {\n  return (\n    <main>\n      <p>{teas.map((t) => t.name).join(", ")}</p>\n      <AddMint />\n    </main>\n  );\n}` },
          { t: 'choice', q: 'Which status code says “created”?',
            opts: ['201', '200', '404', '500'], a: 0,
            why: '200 is a plain “OK”. 201 adds that something new now exists, which is the honest answer to a successful POST.' },
          { t: 'learn', h: 'Refusing politely',
            md: 'An API is used by programs, and programs read status codes. When what was sent is wrong, answer with 400, “bad request”, and a message saying why. When the thing asked for doesn’t exist, answer 404.\n\nA handler in a folder with square brackets gets `params`, as a page does. This one deletes a tea by its id.',
            norun: true,
            code: `// app/api/teas/[id]/route.js\nimport { teas } from '@/lib/db';\n\nexport async function DELETE(request, { params }) {\n  const { id } = await params;\n  const at = teas.findIndex((t) => t.id === Number(id));\n  if (at < 0) {\n    return Response.json(\n      { error: "No such tea" }, { status: 404 });\n  }\n  teas.splice(at, 1);\n  return Response.json({ ok: true });\n}` },
          { t: 'choice', q: 'A POST arrives with no name in its body. Which answer is right?',
            opts: ['Status 400, with a message saying a name is required', 'Status 200, with an empty object', 'Status 500, as if the server had crashed', 'Status 201, with the name left blank'], a: 0,
            why: 'Codes that start with a 4 mean the caller got something wrong. Codes that start with a 5 mean the server did.' },
          { t: 'learn', h: 'Handler or Server Function?',
            md: 'Both change data on the server. A Server Function is the short route for your own forms and buttons: no address to invent, and no `fetch` to write.\n\nA route handler is a proper web address. Use one when something else has to call it: a phone app, another company’s system, or a service that sends you notifications.' },
          { t: 'blank', q: 'Read the JSON that was sent with the request', code: `export async function POST(request) {\n  const body = await request.___();\n  return Response.json(body, { status: 201 });\n}`, gaps: ['json'],
            opts: ['json', 'body', 'data', 'read'],
            why: '`request.json()` reads the body and turns it into a JavaScript value. It takes time, so it’s awaited.' },
          { t: 'code', q: 'Add a POST handler to /api/games. It reads a JSON body. With no title, it answers `{ error: "Title is required" }` with status 400. Otherwise it adds a game with the next id and that title, and answers with the new game and status 201.',
            starter: `// lib/db.js\nexport const games = [\n  { id: 1, title: "Pixel Quest" },\n  { id: 2, title: "Moon Miner" },\n];\n\n// app/api/games/route.js\nimport { games } from '@/lib/db';\n\nexport async function GET() {\n  return Response.json(games);\n}\n\n// app/page.js\nexport default function Home() {\n  return <h1>Games API</h1>;\n}`,
            flow: [{ api: '/api/games', method: 'POST', body: {}, status: 400, json: { error: 'Title is required' }, msg: 'A POST with no title should be answered with `{ error: "Title is required" }` and status 400.' },
              { api: '/api/games', method: 'POST', body: { title: 'Turbo Lane' }, status: 201, json: { id: 3, title: 'Turbo Lane' }, msg: 'A POST with the title Turbo Lane should be answered with `{ id: 3, title: "Turbo Lane" }` and status 201.' },
              { api: '/api/games', json: [{ id: 1, title: 'Pixel Quest' }, { id: 2, title: 'Moon Miner' }, { id: 3, title: 'Turbo Lane' }], msg: 'After the POST, a GET should list all three games. Push the new game onto `games`.' }],
            hint: 'In the route file: `export async function POST(request) { const body = await request.json(); if (!body.title) return Response.json({ error: "Title is required" }, { status: 400 }); const game = { id: games.length + 1, title: body.title }; games.push(game); return Response.json(game, { status: 201 }); }`.',
            sol: `// lib/db.js\nexport const games = [\n  { id: 1, title: "Pixel Quest" },\n  { id: 2, title: "Moon Miner" },\n];\n\n// app/api/games/route.js\nimport { games } from '@/lib/db';\n\nexport async function GET() {\n  return Response.json(games);\n}\n\nexport async function POST(request) {\n  const body = await request.json();\n  if (!body.title) {\n    return Response.json(\n      { error: "Title is required" }, { status: 400 });\n  }\n  const game = { id: games.length + 1, title: body.title };\n  games.push(game);\n  return Response.json(game, { status: 201 });\n}\n\n// app/page.js\nexport default function Home() {\n  return <h1>Games API</h1>;\n}` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'n8', title: 'Ready for the world',
    lessons: [
      {
        id: 'n8l1', title: 'A title for every page', blurb: 'Templates, and titles worked out from data',
        steps: [
          { t: 'learn', h: 'One template, many titles',
            md: 'A site’s name belongs in every title, and nobody wants to type it on every page. In the root layout, give `title` a `template` with `%s` where the page’s own title goes, and a `default` for pages that have none.\n\nThis preview opens at /about. The title is shown above the address.',
            path: '/about',
            code: `// app/layout.js\nexport const metadata = {\n  title: { template: "%s | Loop Shop", default: "Loop Shop" },\n};\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>{children}</body>\n    </html>\n  );\n}\n\n// app/page.js\nexport default function Home() {\n  return <h1>Welcome</h1>;\n}\n\n// app/about/page.js\nexport const metadata = { title: "About" };\n\nexport default function About() {\n  return <h1>About us</h1>;\n}` },
          { t: 'choice', q: 'The root layout’s template is `"%s | Loop Shop"`, and a page’s title is Teas. What shows in the tab?',
            opts: ['Teas | Loop Shop', '%s | Loop Shop', 'Loop Shop', 'Teas'], a: 0,
            why: 'The page’s title is dropped in where the `%s` is.' },
          { t: 'learn', h: 'Titles that depend on the data',
            md: 'A page such as /tea/mint can’t have a fixed title, because one file serves every tea. Export an async function called `generateMetadata`. It gets the same `params` as the page, looks the tea up, and returns the title.',
            path: '/tea/mint',
            code: N2_TEAS + `\n// app/tea/[id]/page.js\nimport { teas } from '@/lib/teas';\n\nexport async function generateMetadata({ params }) {\n  const { id } = await params;\n  const tea = teas.find((t) => t.id === id);\n  return { title: tea.name + " tea" };\n}\n\nexport default async function Tea({ params }) {\n  const { id } = await params;\n  const tea = teas.find((t) => t.id === id);\n  return <h1>{tea.name}: £{tea.price}</h1>;\n}` },
          { t: 'choice', q: 'Why can’t /tea/[id] use a plain `metadata` object for its title?',
            opts: ['The title depends on which tea is asked for', 'Dynamic pages aren’t allowed titles', 'A metadata object only works in a layout', 'It would make the page slower to load'], a: 0,
            why: 'A plain object is the same for every request. A function can look at the request first.' },
          { t: 'learn', h: 'More than the title',
            md: 'The same object holds a `description`, which search engines show under the title in their results. An `openGraph` entry sets the picture and words that appear when a link is shared in a chat or on social media.\n\nThese cost a few lines, and they’re the first thing many people see of a site.',
            norun: true,
            code: `export const metadata = {\n  title: "Mint tea",\n  description: "Fresh, loose-leaf mint. £4 for 100 g.",\n  openGraph: { images: ["/mint.jpg"] },\n};` },
          { t: 'blank', q: 'Work the title out from the address', code: `export async function ___({ params }) {\n  const { id } = await params;\n  return { title: "Tea " + id };\n}`, gaps: ['generateMetadata'],
            opts: ['generateMetadata', 'metadata', 'getTitle', 'generateStaticParams'],
            why: 'Next looks for a function with exactly this name, exported beside the page.' },
          { t: 'code', q: 'Give each game’s page a title of its own with generateMetadata: the game’s title. The template in the root layout then adds the shop’s name.',
            starter: `// lib/games.js\nexport const games = [\n  { id: "pixel", title: "Pixel Quest" },\n  { id: "moon", title: "Moon Miner" },\n];\n\n// app/layout.js\nexport const metadata = {\n  title: { template: "%s | Loop Games", default: "Loop Games" },\n};\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>{children}</body>\n    </html>\n  );\n}\n\n// app/game/[id]/page.js\nimport { games } from '@/lib/games';\n\nexport default async function Game({ params }) {\n  const { id } = await params;\n  const game = games.find((g) => g.id === id);\n  return <h1>{game.title}</h1>;\n}`,
            must: [[/export\s+async\s+function\s+generateMetadata\s*\(/, 'Export an async function called `generateMetadata` from the game page.']],
            flow: [{ go: '/game/pixel' }, { title: 'Pixel Quest | Loop Games', msg: 'The title of /game/pixel should be Pixel Quest | Loop Games. Return `{ title: game.title }` from `generateMetadata`.' }, { go: '/game/moon' }, { title: 'Moon Miner | Loop Games', msg: 'The title of /game/moon should be Moon Miner | Loop Games.' }],
            hint: 'In the game page: `export async function generateMetadata({ params }) { const { id } = await params; const game = games.find((g) => g.id === id); return { title: game.title }; }`.',
            sol: `// lib/games.js\nexport const games = [\n  { id: "pixel", title: "Pixel Quest" },\n  { id: "moon", title: "Moon Miner" },\n];\n\n// app/layout.js\nexport const metadata = {\n  title: { template: "%s | Loop Games", default: "Loop Games" },\n};\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>{children}</body>\n    </html>\n  );\n}\n\n// app/game/[id]/page.js\nimport { games } from '@/lib/games';\n\nexport async function generateMetadata({ params }) {\n  const { id } = await params;\n  const game = games.find((g) => g.id === id);\n  return { title: game.title };\n}\n\nexport default async function Game({ params }) {\n  const { id } = await params;\n  const game = games.find((g) => g.id === id);\n  return <h1>{game.title}</h1>;\n}` }
        ]
      },
      {
        id: 'n8l2', title: 'Secrets, caching and going live', blurb: 'Environment variables, and what runs when',
        steps: [
          { t: 'learn', h: 'Settings that stay out of the code',
            md: 'Passwords and keys don’t belong in files that get shared. They go in a file called `.env.local`, which is never committed, and the code reads them from `process.env`.\n\nServer code sees them all. The browser sees only the ones whose names start `NEXT_PUBLIC_`. The second line in this preview is drawn in the browser, and the secret key isn’t there.',
            env: { SHOP_NAME: 'Loop Teas', PAYMENTS_KEY: 'sk-live-123', NEXT_PUBLIC_BANNER: 'Free delivery over £20' },
            code: `// app/Banner.js\n"use client";\n\nexport default function Banner() {\n  return (\n    <p>\n      {process.env.NEXT_PUBLIC_BANNER}.\n      Key: {String(process.env.PAYMENTS_KEY)}\n    </p>\n  );\n}\n\n// app/page.js\nimport Banner from './Banner';\n\nexport default function Home() {\n  return (\n    <main>\n      <h1>{process.env.SHOP_NAME}</h1>\n      <Banner />\n    </main>\n  );\n}` },
          { t: 'choice', q: 'A key is stored as PAYMENTS_KEY. A Client Component reads `process.env.PAYMENTS_KEY`. What does it get?',
            opts: ['undefined: only NEXT_PUBLIC_ names reach the browser', 'The key, exactly as the server sees it', 'An error that stops the app from building', 'A scrambled copy that only Next can read'], a: 0,
            why: 'Anything sent to the browser can be read by anyone. Next only sends what you’ve marked as public, by its name.' },
          { t: 'choice', q: 'Which name suits a value the browser needs, such as the key for a map?',
            opts: ['NEXT_PUBLIC_MAP_KEY', 'MAP_KEY', 'PUBLIC_MAP_KEY', 'CLIENT_MAP_KEY'], a: 0,
            why: 'The prefix has to be exactly `NEXT_PUBLIC_`. Only use it for values you’d be happy to print on the page.' },
          { t: 'learn', h: 'Keeping an answer',
            md: 'Fetching fresh data for every visitor is correct, and slow when the data rarely changes. In current Next.js, putting `"use cache"` at the top of an async function, or a whole component, tells Next to keep its result. `cacheLife` says for how long.\n\nAfter a change, `revalidatePath` or `revalidateTag` throws the kept copy away. New projects have this switched on, as `cacheComponents` in the config file. Level 3 comes back to it, with tags.',
            norun: true,
            code: `import { cacheLife } from 'next/cache';\n\nexport async function getTeas() {\n  "use cache";\n  cacheLife("hours");\n  const res = await fetch("https://api.loop.dev/teas");\n  return res.json();\n}` },
          { t: 'choice', q: 'A price list changes about once a day, and thousands of people read it. What suits it?',
            opts: ['Cache it, with a lifetime of some hours', 'Fetch it afresh for every single visitor', 'Copy it into the page by hand each morning', 'Keep it in each visitor’s browser only'], a: 0,
            why: 'One fetch can serve thousands of readers. The lifetime is how out of date you can bear the page to be.' },
          { t: 'learn', h: 'Going live',
            md: '`npm run build` checks the whole project and prepares it, and reports the mistakes that only show up in a full build. `npm start` runs the result.\n\nTo put it on the internet, connect the project’s GitHub repository to a host. Vercel, the company behind Next.js, is the smoothest route, and any service that runs Node will do. The environment variables aren’t in the repository, so they’re typed into the host’s settings.' },
          { t: 'choice', q: 'A site works on your machine, and fails once deployed, saying a key is missing. What’s the likeliest cause?',
            opts: ['The environment variable was never set on the host', 'The host can’t run Next.js projects', 'The key ran out during the upload', 'The .env.local file was uploaded twice'], a: 0,
            why: '`.env.local` stays on your machine by design. Each place the app runs needs the values entered for it.' },
          { t: 'code', q: 'The heading should show the shop’s name, which is kept in an environment variable called SHOP_NAME. Read it in the page.',
            env: { SHOP_NAME: 'Loop Teas' },
            starter: `// app/page.js\nexport default function Home() {\n  return (\n    <main>\n      <h1>Shop</h1>\n    </main>\n  );\n}`,
            must: [[/process\.env\.SHOP_NAME/, 'Read the name with `process.env.SHOP_NAME`.']],
            dom: [{ sel: 'h1', text: 'Loop Teas', msg: 'The heading should show the value of SHOP_NAME: `<h1>{process.env.SHOP_NAME}</h1>`.' }],
            hint: '`<h1>{process.env.SHOP_NAME}</h1>`.',
            sol: `// app/page.js\nexport default function Home() {\n  return (\n    <main>\n      <h1>{process.env.SHOP_NAME}</h1>\n    </main>\n  );\n}` }
        ]
      },
      {
        id: 'n8l3', title: 'Build: a guestbook', blurb: 'Three stages: sign it, guard it, tidy it', build: true,
        steps: [
          { t: 'learn', h: 'Reading and writing, on one page',
            md: 'A guestbook is the smallest app that does everything: it shows data from the server, takes more from a form, checks it, and lets it be removed. All of it here is Server Components and Server Functions, with no state in the browser at all.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Make the form sign the book. Write a Server Function called sign in the page. It adds a message with the next id, and the name and text that were typed, then calls `revalidatePath("/")`. Hand it to the form.',
            starter: N2_G0,
            must: [[/["']use server["']/, 'The function’s first line has to be `"use server";`.'], [/revalidatePath\s*\(|refresh\s*\(/, 'After changing the list, call `revalidatePath("/")`, imported from `next/cache`.']],
            flow: [{ dom: [{ sel: 'li', count: 1, msg: 'The book should start with Ann’s message.' }] }, { type: ['input[name="name"]', 'Bo'] }, { type: ['input[name="text"]', 'Hello there'] }, { click: 'form button' },
              { dom: [{ sel: 'li', count: 2, msg: 'After signing, there should be two messages. In `sign`, push `{ id, name, text }` onto `messages`, and hand the function to the form with `action={sign}`.' }, { sel: 'li:last-child', text: 'Bo: Hello there', msg: 'The new message should read Bo: Hello there.' }] }],
            hint: 'Import `revalidatePath` from `next/cache`. In the page: `async function sign(formData) { "use server"; const last = messages[messages.length - 1]; messages.push({ id: last ? last.id + 1 : 1, name: formData.get("name"), text: formData.get("text") }); revalidatePath("/"); }`. Then `<form action={sign}>`.',
            sol: N2_G1 },
          { t: 'code', carry: true, q: 'Stage 2. Guard the book. In sign, trim the name and the text. If either is empty, or the text is longer than 100 characters, add nothing.',
            starter: N2_G1 + `\n`,
            flow: [{ click: 'form button' }, { dom: [{ sel: 'li', count: 1, msg: 'Signing with both boxes empty shouldn’t add a message. Return early when the name or the text is empty.' }] },
              { type: ['input[name="name"]', 'Bo'] }, { type: ['input[name="text"]', '   '] }, { click: 'form button' }, { dom: [{ sel: 'li', count: 1, msg: 'A message of nothing but spaces shouldn’t count. Use `.trim()` before checking.' }] },
              { type: ['input[name="name"]', 'Bo'] }, { type: ['input[name="text"]', 'x'.repeat(101)] }, { click: 'form button' }, { dom: [{ sel: 'li', count: 1, msg: 'A message of 101 characters is too long, and should be refused.' }] },
              { type: ['input[name="name"]', '  Bo '] }, { type: ['input[name="text"]', 'Hello there'] }, { click: 'form button' },
              { dom: [{ sel: 'li', count: 2, msg: 'A proper message should still be added.' }, { sel: 'li:last-child', text: 'Bo: Hello there', msg: 'The name should be stored without the spaces round it: Bo: Hello there.' }] }],
            hint: 'At the top of `sign`: `const name = String(formData.get("name") || "").trim();`, the same for `text`, then `if (!name || !text || text.length > 100) return;`. Use those two values in the push.',
            sol: N2_G2 },
          { t: 'code', carry: true, q: 'Stage 3. Give each message a Remove button, in a form with a hidden input named id, and a Server Function called remove that takes that message out. Then give the page a title with generateMetadata, in the form Guestbook (2), counting the messages.',
            starter: N2_G2 + `\n`,
            must: [[/generateMetadata\s*\(/, 'Export an async function called `generateMetadata` that returns `{ title: "Guestbook (" + messages.length + ")" }`.']],
            flow: [{ title: 'Guestbook (1)', msg: 'With one message, the title should be Guestbook (1).' }, { type: ['input[name="name"]', 'Bo'] }, { type: ['input[name="text"]', 'Hello there'] }, { click: 'main > form button' },
              { dom: [{ sel: 'li', count: 2, msg: 'Signing should still work.' }, { sel: 'li form button', text: 'Remove', count: 2, msg: 'Each message needs a form holding a button that says Remove.' }] }, { title: 'Guestbook (2)', msg: 'After a second message, the title should be Guestbook (2).' }, { click: 'li:nth-child(1) form button' },
              { dom: [{ sel: 'li', count: 1, msg: 'Pressing Remove on the first message should leave one. Read the id from the hidden input, and `splice` that message out.' }, { sel: 'li', text: /^Bo: Hello there/, msg: 'Ann’s message should be the one that went.' }] }, { title: 'Guestbook (1)', msg: 'The title should follow the count back down to Guestbook (1).' }],
            hint: 'A `remove` function like the one in “Checking, and moving on”: `"use server";`, find the index by `Number(formData.get("id"))`, `splice`, `revalidatePath("/")`. In each `<li>`: `<form action={remove}><input type="hidden" name="id" value={m.id} /><button>Remove</button></form>`. Above the page: `export async function generateMetadata() { return { title: "Guestbook (" + messages.length + ")" }; }`.',
            sol: N2_G3,
            why: 'That completes Level 2. Data on the server, a form that changes it, checks nobody can skip, and a title that keeps up, with almost no code sent to the browser. That’s Next.js doing what it was made for.' }
        ]
      }
    ]
  }
);
