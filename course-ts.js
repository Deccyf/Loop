/* TypeScript, Level 1: types on values, functions with types, the shapes of objects, and unions.
   It runs in the TypeScript engine (lang 'ts', src/core/10-typescript.js): the real compiler checks the types, then the types are swapped
   for spaces and the JavaScript runs. Like Node.js's own type stripping, only erasable syntax is allowed: no enum, namespace or
   parameter properties, and the lessons say so. It assumes the first two levels of the JavaScript course.
   Levels 2 and 3 are in ext-ts.js and ext-ts3.js. An example that is meant to stop with a type error has oops: true.
   In these template strings a TypeScript template literal is written \` and \${. */
var TS_TILL1 = `function lineTotal(price: number, qty: number): number {
  return price * qty;
}

console.log(lineTotal(2.5, 4));
`;
var TS_TILL2 = TS_TILL1 + `
function withVat(amount: number, rate: number = 0.2): number {
  return Math.round(amount * (1 + rate) * 100) / 100;
}

console.log(withVat(10));
`;
var TS_TILL3 = TS_TILL2 + `
function receipt(item: string, price: number,
                 qty: number): string {
  const total = withVat(lineTotal(price, qty));
  return \`\${qty} x \${item}: £\${total.toFixed(2)}\`;
}

console.log(receipt("Tea", 2.5, 4));
`;
var TS_BOOK = `type Book = {
  title: string;
  author: string;
  pages: number;
};
`;
var TS_SHELF = TS_BOOK + `
const shelf: Book[] = [
  { title: "Dune", author: "Herbert", pages: 412 },
  { title: "Emma", author: "Austen", pages: 474 },
  { title: "Holes", author: "Sachar", pages: 233 },
];
`;
var TS_PIZZA1 = `type Size = "small" | "medium" | "large";

function basePrice(size: Size): number {
  if (size === "small") return 7;
  if (size === "medium") return 9;
  return 11;
}

console.log(basePrice("medium"));
`;
var TS_PIZZA2 = TS_PIZZA1 + `
type Topping = "cheese" | "olives" | "ham";

function toppingsPrice(toppings: Topping[]): number {
  let total = 0;
  for (const t of toppings) {
    total += t === "ham" ? 1.5 : 1;
  }
  return total;
}

console.log(toppingsPrice(["cheese", "ham"]));
`;
var TS_PIZZA3 = TS_PIZZA2 + `
type Order = { size: Size; toppings: Topping[] };

function summary(order: Order): string {
  const cost = basePrice(order.size) +
    toppingsPrice(order.toppings);
  const list = order.toppings.join(", ") || "plain";
  return \`\${order.size}, \${list}: £\${cost}\`;
}

console.log(summary({ size: "large",
  toppings: ["olives", "ham"] }));
console.log(summary({ size: "small",
  toppings: [] }));
`;

var COURSE_TS = {
  id: 'ts', lang: 'ts', name: 'TypeScript', file: 'main.ts', main: 'main.ts',
  says: 'JavaScript, with types that catch mistakes before the code runs',
  units: [
    /* ───────────────────────── Unit 1 ───────────────────────── */
    {
      id: 'ts1', title: 'Types on values',
      lessons: [
        {
          id: 'ts1l1', title: 'JavaScript, checked', blurb: 'What a type is, and why TypeScript checks them before anything runs',
          steps: [
            { t: 'learn', h: 'JavaScript with labels',
              md: 'TypeScript is JavaScript with one thing added: you can say what type of value each name holds. The colon and the word after it are the type.\n\nEverything else is the JavaScript you know. Before your code runs, TypeScript checks that the types fit together. Then the types are taken out, and what’s left runs as ordinary JavaScript.',
              code: `let price: number = 4;
let qty: number = 3;
console.log(price * qty);` },
            { t: 'learn', h: 'A mistake, caught early', oops: true,
              md: 'Here the price is given a word by mistake. JavaScript would run this, and print `NaN` without a word of complaint.\n\nTypeScript stops it before anything runs, and says which line is wrong and why. That’s the whole point: mistakes found while you’re writing, not when someone is using what you made.',
              code: `let price: number = 4;
price = "four";
console.log(price * 3);` },
            { t: 'choice', q: 'When does TypeScript find a type error?',
              opts: ['Before the code runs', 'Only when that line runs', 'After the program finishes', 'Never: types are only notes'], a: 0,
              why: 'The check happens first. In Loop, nothing runs until the types are right. Elsewhere, editors underline errors as you type, but Node.js runs TypeScript without checking it, and `tsc` still writes JavaScript when there are errors unless told not to.' },
            { t: 'learn', h: 'The three you’ll use most',
              md: '`string` is text, `number` is any number, whole or not, and `boolean` is `true` or `false`. They’re written in small letters.',
              code: `let player: string = "Ada";
let level: number = 3;
let online: boolean = true;
console.log(player, level, online);` },
            { t: 'blank', q: 'Give each variable its type', code: `let city: ___ = "Leeds";\nlet floors: ___ = 12;`, gaps: ['string', 'number'],
              opts: ['string', 'number', 'boolean', 'text'],
              why: 'Text in quotes is a `string`, and 12 is a `number`. There’s no type called `text`.' },
            { t: 'code', q: 'Give each of these variables a type: `title` is text, `lessons` is a number, and `free` is true or false.',
              starter: `let title = "Loop";
let lessons = 36;
let free = true;
console.log(title, lessons, free);`,
              expect: 'Loop 36 true',
              must: [[/title\s*:\s*string/, 'Write the type after the name: `let title: string = …`.'], [/lessons\s*:\s*number/, '`lessons` holds a number.'], [/free\s*:\s*boolean/, '`free` is true or false, which is a `boolean`.']],
              nudge: 'The type goes between the name and the `=`, after a colon.',
              hint: '`let title: string = "Loop";`, `let lessons: number = 36;` and `let free: boolean = true;`.',
              sol: `let title: string = "Loop";
let lessons: number = 36;
let free: boolean = true;
console.log(title, lessons, free);` },
            { t: 'fix', q: 'TypeScript won’t run this. Find the line it objects to, and fix the value so that `total` stays a number.',
              starter: `let total: number = 0;
total = total + "5";
console.log(total);`,
              expect: '5',
              must: [[/total\s*:\s*number/, 'Keep `total` a `number`. It’s the value being added that’s wrong.']],
              mustNot: [[/"5"/, 'The quotes make the 5 text. Take them off.']],
              nudge: 'A number plus text gives text in JavaScript, and `total` was promised to be a number.',
              hint: 'Take the quotes off: `total = total + 5;`.',
              sol: `let total: number = 0;
total = total + 5;
console.log(total);`,
              why: 'In plain JavaScript this prints `05`, which looks almost right and is quietly wrong. TypeScript turns that quiet mistake into a loud one.' }
          ]
        },
        {
          id: 'ts1l2', title: 'Types it works out', blurb: 'When TypeScript can tell the type on its own, and when to say it',
          steps: [
            { t: 'learn', h: 'You don’t always have to say',
              md: 'When a variable is given a value straight away, TypeScript works out its type from the value. This is called inference. `score` is a `number` here, though the code never says so, and it’s checked exactly as if it did.',
              code: `let score = 10;
score = score + 5;
console.log(score);` },
            { t: 'learn', h: 'Still checked', oops: true,
              md: 'The type was worked out, but the rule is just as firm. Once `score` is a number, a word can’t go in it.',
              code: `let score = 10;
score = "ten";
console.log(score);` },
            { t: 'choice', q: 'What type does TypeScript give `let count = 0`?',
              opts: ['`number`', '`any`', '`string`', 'None, because no type was written'], a: 0,
              why: 'It looks at the value, 0, and gives `count` the type `number`. Nothing needs writing.' },
            { t: 'learn', h: 'Where to write types',
              md: 'A good habit: let TypeScript work out the types of variables that start with a value, and write types where it can’t see a value: on a function’s parameters, and on a variable that starts empty.\n\nWith `const`, the type is even narrower. `const size = "M"` can only ever hold `"M"`, so that’s its type. You’ll see why that’s useful in unit 4.',
              code: `const size = "M";
let colour = "red";
colour = "blue";
console.log(size, colour);` },
            { t: 'spot', q: 'Which line will TypeScript object to?',
              code: `let name = "Sam";\nlet laps = 4;\nlaps = "five";\nconsole.log(name, laps);`, a: 3,
              why: '`laps` started as 4, so it’s a `number`, and line 3 tries to put text in it.' },
            { t: 'code', q: 'Make a variable `miles` that holds 26.2, without writing a type. Print it in kilometres: `miles` times 1.609, rounded to two places with `Math.round(… * 100) / 100`.',
              starter: '',
              expect: '42.16',
              must: [[/(let|const)\s+miles\s*=/, 'Make the variable with `let miles = 26.2;` or `const`, and let TypeScript work out the type.'], [/miles\s*\*\s*1\.609|1\.609\s*\*\s*miles/, 'Multiply `miles` by 1.609.']],
              nudge: 'Two lines: one makes the variable, and one prints the rounded answer.',
              hint: '`const miles = 26.2;` then `console.log(Math.round(miles * 1.609 * 100) / 100);`.',
              sol: `const miles = 26.2;
console.log(Math.round(miles * 1.609 * 100) / 100);` },
            { t: 'fix', q: 'One of these lines breaks the rule its variable started with. Fix it, so that the program prints 2.',
              starter: `let lives = 3;
lives = lives - "1";
console.log(lives);`,
              expect: '2',
              must: [[/lives\s*=\s*lives\s*-\s*1\b|lives\s*-=\s*1\b|lives\s*--/, 'Keep the subtraction, with a number this time.'], [/console\.log\s*\(\s*lives\s*\)/, 'Keep printing `lives`.']],
              mustNot: [[/"1"/, 'The 1 is in quotes, which makes it text.']],
              nudge: 'Subtracting only makes sense with two numbers.',
              hint: '`lives = lives - 1;`',
              sol: `let lives = 3;
lives = lives - 1;
console.log(lives);` }
          ]
        },
        {
          id: 'ts1l3', title: 'Lists, and turning checks off', blurb: 'Arrays of one type, and why any is best avoided',
          steps: [
            { t: 'learn', h: 'A list of one type',
              md: 'Put `[]` after a type to mean a list of them. `number[]` is a list of numbers, and only numbers can go in.\n\nLoop prints a list as `[3, 7, 9, 4]`. Node.js puts spaces inside the brackets: `[ 3, 7, 9, 4 ]`.',
              code: `let scores: number[] = [3, 7, 9];
scores.push(4);
console.log(scores);` },
            { t: 'choice', q: '`scores` is a `number[]`. What happens with `scores.push("ten")`?',
              opts: ['A type error, before anything runs', 'The text is added to the list', 'The list turns into text', 'It crashes when that line runs'], a: 0,
              why: '`push` on a list of numbers only takes a number, and TypeScript checks the call like any other.' },
            { t: 'learn', h: 'Another way to write it',
              md: '`Array<string>` means exactly the same as `string[]`. You’ll meet the angle-bracket form again in Level 2, where it does more.',
              code: `let names: Array<string> = ["Ann", "Bo"];
names.push("Cy");
console.log(names.length, names[2]);` },
            { t: 'learn', h: 'any turns checking off', oops: true,
              md: 'A value of type `any` can be anything, so TypeScript stops checking it. This passes the check, then crashes with a TypeError when it runs, which is exactly what TypeScript is there to prevent.\n\nYou’ll see `any` in older code. Avoid writing it. Level 3 has a safe way to handle values you know nothing about.',
              code: `let thing: any = 5;
console.log(thing.toUpperCase());` },
            { t: 'blank', q: 'A list that only takes text', code: `let names: ___[] = ["Ann", "Bo"];`, gaps: ['string'],
              opts: ['string', 'text', 'any', 'Array'],
              why: '`string[]` is a list of strings. `any[]` would also be accepted, and would check nothing.' },
            { t: 'code', q: 'Make a list called `temps`, typed as a list of numbers, holding 12, 15 and 9. Add 11 to the end, then print the highest with `Math.max(...temps)`.',
              starter: '',
              expect: '15',
              must: [[/temps\s*:\s*(number\[\]|Array<number>)/, 'Give `temps` its type: `let temps: number[] = …`.'], [/temps\.push\s*\(\s*11\s*\)/, 'Add 11 with `temps.push(11)`.'], [/Math\.max/, 'Find the highest with `Math.max(...temps)`.']],
              nudge: 'Three lines: make the list, push, print.',
              hint: '`let temps: number[] = [12, 15, 9];`, `temps.push(11);`, `console.log(Math.max(...temps));`.',
              sol: `let temps: number[] = [12, 15, 9];
temps.push(11);
console.log(Math.max(...temps));` },
            { t: 'code', q: 'Add up the prices in the list with a loop, and print the total.',
              starter: `const prices: number[] = [2.5, 4, 1.25];
let total = 0;
`,
              expect: '7.75',
              vary: { name: 'prices', cases: [['[1, 2, 3]', '6'], ['[0.5, 0.25]', '0.75']] },
              must: [[/for\s*\(/, 'Use a `for` loop over the list.']],
              nudge: 'A `for … of` loop hands over each price in turn.',
              hint: '`for (const p of prices) { total += p; }` then `console.log(total);`.',
              sol: `const prices: number[] = [2.5, 4, 1.25];
let total = 0;
for (const p of prices) {
  total += p;
}
console.log(total);` }
          ]
        }
      ]
    },
    /* ───────────────────────── Unit 2 ───────────────────────── */
    {
      id: 'ts2', title: 'Functions with types',
      lessons: [
        {
          id: 'ts2l1', title: 'What goes in, what comes out', blurb: 'Types on parameters and on the value a function returns',
          steps: [
            { t: 'learn', h: 'Typed parameters',
              md: 'A function’s parameters get types the same way variables do. The type after the closing bracket is what the function gives back.\n\nParameters are where types matter most, because TypeScript can’t guess what callers will pass in.',
              code: `function area(w: number, h: number): number {
  return w * h;
}

console.log(area(3, 4));` },
            { t: 'learn', h: 'Every call is checked', oops: true,
              md: 'Now TypeScript checks every place the function is used. Here a caller passes text, and the mistake is caught at the call, which is where it was made.',
              code: `function area(w: number, h: number): number {
  return w * h;
}

console.log(area(3, "4"));` },
            { t: 'choice', q: 'What does `: number` after the closing bracket of a function say?',
              opts: ['The function gives back a number', 'Every parameter is a number', 'The function takes one number', 'The function prints a number'], a: 0,
              why: 'It’s the return type. TypeScript checks every `return` in the function against it.' },
            { t: 'learn', h: 'Arrow functions too',
              md: 'Arrow functions take types in the same places: on each parameter, and after the brackets for the result.',
              code: `const double = (n: number): number => n * 2;
const shout = (s: string): string => s.toUpperCase() + "!";
console.log(double(21), shout("hi"));` },
            { t: 'blank', q: 'A function that takes text and gives back text', code: `function greet(name: ___): ___ {\n  return "Hi " + name;\n}`, gaps: ['string', 'string'],
              opts: ['string', 'string', 'number', 'void'],
              why: '`name` is text, and so is what comes back: `"Hi "` joined to it.' },
            { t: 'code', q: 'Write `fahrenheit`, which takes a temperature in Celsius as a number and returns it in Fahrenheit: times 9, divided by 5, plus 32. Give the parameter and the result their types.',
              starter: `function fahrenheit() {
}

const c = 100;
console.log(fahrenheit(c));`,
              expect: '212',
              vary: { name: 'c', cases: [['0', '32'], ['-40', '-40']] },
              must: [[/fahrenheit\s*\(\s*\w+\s*:\s*number\s*\)\s*:\s*number/, 'Type the parameter and the result: `function fahrenheit(c: number): number`.']],
              nudge: 'The types go on the parameter and after the brackets. The body is one `return`.',
              hint: '`function fahrenheit(c: number): number { return c * 9 / 5 + 32; }`',
              sol: `function fahrenheit(c: number): number {
  return c * 9 / 5 + 32;
}

const c = 100;
console.log(fahrenheit(c));` },
            { t: 'fix', q: 'This function promises a number, and gives back text. Make it keep its promise, so that it prints 3.5.',
              starter: `function half(n: number): number {
  return (n / 2).toFixed(1);
}

console.log(half(7));`,
              expect: '3.5',
              must: [[/half\s*\(\s*n\s*:\s*number\s*\)\s*:\s*number/, 'Keep the promise as it is: `(n: number): number`. Change what’s returned.']],
              mustNot: [[/toFixed/, '`toFixed` turns a number into text. Return the number itself.']],
              nudge: '`toFixed` gives back a string, and the function said it would return a number.',
              hint: '`return n / 2;`',
              sol: `function half(n: number): number {
  return n / 2;
}

console.log(half(7));` }
          ]
        },
        {
          id: 'ts2l2', title: 'Optional, default and nothing', blurb: 'Parameters that can be left out, and functions that return nothing',
          steps: [
            { t: 'learn', h: 'A parameter you can leave out',
              md: 'A `?` after a parameter’s name means callers can leave it out. Inside the function, TypeScript knows it might be missing, so it has to be checked before use.',
              code: `function greet(name: string, title?: string): string {
  if (title) return title + " " + name;
  return name;
}

console.log(greet("Ada"));
console.log(greet("Ada", "Dr"));` },
            { t: 'choice', q: 'Inside `greet`, what type does `title` have?',
              opts: ['`string | undefined`', '`string`', '`undefined`', '`any`'], a: 0,
              why: 'It’s a string, or it’s missing. The `|` means “or”, and unit 4 is all about it. The `if` is how the function deals with both.' },
            { t: 'learn', h: 'A default instead',
              md: 'A parameter can have a default, used when the caller leaves it out. TypeScript works out its type from the default, so `rate` here is a `number` without being told.',
              code: `function addVat(cost: number, rate = 0.2): number {
  return cost + cost * rate;
}

console.log(addVat(10));
console.log(addVat(10, 0));` },
            { t: 'learn', h: 'Returning nothing',
              md: 'A function that does its job and gives nothing back has the return type `void`. Trying to use its result as a value, in a sum or an `if`, is then an error, which catches a common slip.',
              code: `function log(message: string): void {
  console.log("> " + message);
}

log("started");
log("done");` },
            { t: 'blank', q: 'Let callers leave out the second parameter', code: `function label(name: string, count___: number): string {`, gaps: ['?'],
              opts: ['?', '!', '*', '='],
              why: 'A `?` after the name, before the colon, makes it optional.' },
            { t: 'code', q: 'Write `label`, which takes a `name` and an optional `count`. With a count it returns the name, “ x ” and the count. Without one it returns just the name.',
              starter: `function label() {
}

console.log(label("pens", 3));
console.log(label("ruler"));`,
              expect: 'pens x 3\nruler',
              must: [[/count\s*\?\s*:\s*number/, 'Make `count` optional: `count?: number`.']],
              nudge: 'Check whether `count` was given before you use it.',
              hint: '`function label(name: string, count?: number): string { if (count !== undefined) return name + " x " + count; return name; }`',
              sol: `function label(name: string, count?: number): string {
  if (count !== undefined) return name + " x " + count;
  return name;
}

console.log(label("pens", 3));
console.log(label("ruler"));` },
            { t: 'code', q: 'Write `tip`, which takes a `bill` and a `rate` that defaults to 0.1, and returns the bill times the rate. Then print the tip on 50 with the default rate, and with a rate of 0.2.',
              starter: '',
              expect: '5\n10',
              must: [[/rate\s*(:\s*number\s*)?=\s*0\.1/, 'Give `rate` a default: `rate = 0.1`.'], [/tip\s*\(\s*50\s*\)/, 'Print the tip with the default rate: `tip(50)`.']],
              nudge: 'A default goes after the parameter’s name, with `=`.',
              hint: '`function tip(bill: number, rate = 0.1): number { return bill * rate; }`, then `console.log(tip(50));` and `console.log(tip(50, 0.2));`.',
              sol: `function tip(bill: number, rate = 0.1): number {
  return bill * rate;
}

console.log(tip(50));
console.log(tip(50, 0.2));` }
          ]
        },
        {
          id: 'ts2l3', title: 'Build: a shop till', blurb: 'Three stages: a line total, VAT, and a receipt', build: true,
          steps: [
            { t: 'learn', h: 'Three small functions',
              md: 'This build makes the arithmetic behind a shop’s till, one typed function at a time. Each one is short, and the types make sure they fit together.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
            { t: 'code', q: 'Stage 1. Write `lineTotal`, which takes a `price` and a `qty`, both numbers, and returns the price times the quantity. Type both parameters and the result, then print `lineTotal(2.5, 4)`.',
              starter: '',
              expect: '10',
              must: [[/lineTotal\s*\(\s*price\s*:\s*number\s*,\s*qty\s*:\s*number\s*\)\s*:\s*number/, 'Type it in full: `function lineTotal(price: number, qty: number): number`.']],
              nudge: 'One function, one `return`, and one line that prints.',
              hint: '`function lineTotal(price: number, qty: number): number { return price * qty; }`, then `console.log(lineTotal(2.5, 4));`.',
              sol: TS_TILL1 },
            { t: 'code', carry: true, q: 'Stage 2. Write `withVat`, which takes an `amount` and a `rate` that defaults to 0.2, and returns the amount with VAT added: `amount * (1 + rate)`, rounded to pennies with `Math.round(… * 100) / 100`. Print `withVat(10)`.',
              starter: TS_TILL1 + `\n`,
              expect: '10\n12',
              must: [[/withVat\s*\(\s*amount\s*:\s*number\s*,\s*rate\s*(:\s*number\s*)?=\s*0\.2\s*\)\s*:\s*number/, 'Type it, with the default: `function withVat(amount: number, rate: number = 0.2): number`.']],
              nudge: 'Round the whole thing: multiply by 100, round, divide by 100.',
              hint: '`return Math.round(amount * (1 + rate) * 100) / 100;`',
              sol: TS_TILL2 },
            { t: 'code', carry: true, q: 'Stage 3. Write `receipt`, which takes an `item`, a `price` and a `qty`, and returns a line like `4 x Tea: £12.00`: the quantity, the item, and the total with VAT to two places. Use your two functions, and print `receipt("Tea", 2.5, 4)`.',
              starter: TS_TILL2 + `\n`,
              expect: '10\n12\n4 x Tea: £12.00',
              must: [[/function\s+receipt\s*\([^)]*\)\s*:\s*string/, 'Give `receipt` its types, and say it returns a `string`.'], [/withVat\s*\(\s*lineTotal\s*\(/, 'Build the total from your two functions: `withVat(lineTotal(price, qty))`.']],
              nudge: 'A template string, with backticks, builds the line. `toFixed(2)` gives two decimal places.',
              hint: 'Inside `receipt`: `const total = withVat(lineTotal(price, qty));`, then return a template string made of `qty`, “ x ”, `item`, “: £” and `total.toFixed(2)`.',
              sol: TS_TILL3,
              why: 'Each function has one job and says exactly what it takes and gives. Try passing a price as text: TypeScript stops you at the call, before a receipt ever prints.' }
          ]
        }
      ]
    },
    /* ───────────────────────── Unit 3 ───────────────────────── */
    {
      id: 'ts3', title: 'The shapes of objects',
      lessons: [
        {
          id: 'ts3l1', title: 'An object’s type', blurb: 'Saying which properties an object has, and what each holds',
          steps: [
            { t: 'learn', h: 'Properties and their types',
              md: 'An object’s type lists its properties, each with its own type, between curly brackets. TypeScript then knows exactly what the object has.',
              code: `let book: { title: string; pages: number } = {
  title: "Dune",
  pages: 412,
};

console.log(book.title, book.pages);` },
            { t: 'learn', h: 'Nothing missing, nothing extra', oops: true,
              md: 'An object has to match its type. Leave a property out, or add one the type doesn’t mention, and TypeScript says so. Both are usually typing mistakes, which is why it checks.',
              code: `let book: { title: string; pages: number } = {
  title: "Dune",
  pagse: 412,
};

console.log(book.title);` },
            { t: 'choice', q: 'A misspelt property name, such as `book.tittle`, is in your code. When do you find out?',
              opts: ['Before the code runs, with the line it’s on', 'When that line runs, as a crash', 'Never: it prints `undefined`', 'Only if you test that exact line'], a: 0,
              why: 'Plain JavaScript would quietly give `undefined`. TypeScript knows the object’s properties, so a name that isn’t one is an error, and it often suggests the right spelling.' },
            { t: 'learn', h: 'Reading properties is checked too',
              md: 'TypeScript knows that `title` is a string, so string methods work on it. It also knows that `pages` is a number, so it would stop you calling `toUpperCase` on that.',
              code: `let book: { title: string; pages: number } = {
  title: "Dune",
  pages: 412,
};

console.log(book.title.toUpperCase());
console.log(book.pages > 300);` },
            { t: 'code', q: 'Give `film` a type that lists its two properties: `name`, which is text, and `year`, which is a number. Leave the rest as it is.',
              starter: `let film = {
  name: "Up",
  year: 2009,
};

console.log(film.name + " (" + film.year + ")");`,
              expect: 'Up (2009)',
              must: [[/film\s*:\s*\{\s*name\s*:\s*string\s*[;,]\s*year\s*:\s*number\s*;?\s*\}/, 'Write the type after the name: `let film: { name: string; year: number } = {`.']],
              nudge: 'The type goes between `film` and the `=`, in curly brackets.',
              hint: '`let film: { name: string; year: number } = {`',
              sol: `let film: { name: string; year: number } = {
  name: "Up",
  year: 2009,
};

console.log(film.name + " (" + film.year + ")");` },
            { t: 'fix', q: 'TypeScript has found a misspelling. Fix it, so that the program prints the town.',
              starter: `let shop: { name: string; town: string } = {
  name: "Corner Café",
  town: "Whitby",
};

console.log(shop.twon);`,
              expect: 'Whitby',
              must: [[/console\.log\s*\(\s*shop\.town\s*\)/, 'Print the property: `shop.town`.']],
              mustNot: [[/twon/, 'The property is spelt `town`.']],
              nudge: 'Read the error: TypeScript suggests the name it thinks you meant.',
              hint: '`console.log(shop.town);`',
              sol: `let shop: { name: string; town: string } = {
  name: "Corner Café",
  town: "Whitby",
};

console.log(shop.town);` }
          ]
        },
        {
          id: 'ts3l2', title: 'Naming a shape', blurb: 'type and interface: write a shape once, and use it everywhere',
          steps: [
            { t: 'learn', h: 'A name for a type',
              md: 'Writing the same object type again and again is tiring, and easy to get wrong. `type` gives it a name. By custom, type names start with a capital letter.',
              code: TS_BOOK + `
const b: Book = { title: "Emma", author: "Austen", pages: 474 };
console.log(b.author);` },
            { t: 'learn', h: 'interface',
              md: '`interface` is another way to name an object’s shape, and you’ll see both in real code. For objects they work almost the same.\n\nA common rule: use `interface` for the shape of an object, and `type` for everything else, such as the unions in unit 4. This course mostly uses `type`, because it does both jobs.',
              code: `interface Pet {
  name: string;
  legs: number;
}

const rex: Pet = { name: "Rex", legs: 4 };
console.log(rex.name, rex.legs);` },
            { t: 'choice', q: 'Why give an object’s type a name with `type` or `interface`?',
              opts: ['So the shape is written once and used everywhere', 'Because objects can’t be checked without one', 'To make the code run faster', 'So that the object can’t be changed'], a: 0,
              why: 'One definition, used by every variable, parameter and list that holds a book. Change it in one place, and TypeScript checks every use.' },
            { t: 'learn', h: 'Lists of a named type',
              md: '`Book[]` is a list of books. TypeScript knows the shape of every item, so a loop over the list can use each book’s properties safely.',
              code: TS_SHELF + `
for (const b of shelf) {
  console.log(b.title + " by " + b.author);
}` },
            { t: 'code', q: 'Write `describe`, which takes a `Book` and returns a line like `Dune (412 pages)`. Print it for the first book on the shelf.',
              starter: TS_SHELF + `
`,
              expect: 'Dune (412 pages)',
              must: [[/describe\s*\(\s*\w+\s*:\s*Book\s*\)\s*:\s*string/, 'Type it: `function describe(b: Book): string`.'], [/shelf\s*\[\s*0\s*\]/, 'Print it for `shelf[0]`.']],
              nudge: 'The function joins the title, the pages and some words. Then print what it returns for `shelf[0]`.',
              hint: '`function describe(b: Book): string { return b.title + " (" + b.pages + " pages)"; }` then `console.log(describe(shelf[0]));`.',
              sol: TS_SHELF + `
function describe(b: Book): string {
  return b.title + " (" + b.pages + " pages)";
}

console.log(describe(shelf[0]));` },
            { t: 'code', q: 'Write `totalPages`, which takes a list of books and returns how many pages they have between them. Print it for the shelf.',
              starter: TS_SHELF + `
`,
              expect: '1119',
              must: [[/totalPages\s*\(\s*\w+\s*:\s*(Book\[\]|Array<Book>)\s*\)\s*:\s*number/, 'Type it: `function totalPages(books: Book[]): number`.']],
              nudge: 'Start a count at nought, and add each book’s pages to it.',
              hint: '`let total = 0; for (const b of books) { total += b.pages; } return total;`',
              sol: TS_SHELF + `
function totalPages(books: Book[]): number {
  let total = 0;
  for (const b of books) {
    total += b.pages;
  }
  return total;
}

console.log(totalPages(shelf));` }
          ]
        },
        {
          id: 'ts3l3', title: 'Optional and read-only', blurb: 'Properties that might be missing, and ones that must never change',
          steps: [
            { t: 'learn', h: 'A property that might not be there',
              md: 'A `?` after a property’s name makes it optional. An object can leave it out, and anything that reads it has to allow for it being missing.\n\n`??` gives a fallback for a missing value: the left side if it’s there, otherwise the right.',
              code: `type Contact = {
  name: string;
  phone?: string;
};

const a: Contact = { name: "Ann", phone: "0113 496 0000" };
const b: Contact = { name: "Bo" };
console.log(a.phone ?? "no phone");
console.log(b.phone ?? "no phone");` },
            { t: 'learn', h: 'A property that never changes', oops: true,
              md: '`readonly` before a property means it can be set when the object is made, and never again. An id is a good example: changing one is almost always a mistake.',
              code: `type Account = {
  readonly id: number;
  owner: string;
};

const acc: Account = { id: 101, owner: "Ann" };
acc.owner = "Annie";
acc.id = 102;
console.log(acc.id);` },
            { t: 'choice', q: 'A type says `phone?: string`. What type does TypeScript give `contact.phone`?',
              opts: ['`string | undefined`', '`string`', '`undefined`', '`string | null`'], a: 0,
              why: 'The property might not be there, and a missing property reads as `undefined`. So it’s a string, or undefined.' },
            { t: 'blank', q: 'An id that can’t be changed, and a nickname that can be left out', code: `type User = {\n  ___ id: number;\n  nickname___: string;\n};`, gaps: ['readonly', '?'],
              opts: ['readonly', '?', 'const', '!'],
              why: '`readonly` goes before the name. `?` goes straight after it.' },
            { t: 'code', q: 'Make `email` optional in the type. Then print each person’s email, or `none` when they haven’t given one.',
              starter: `type Member = {
  name: string;
  email: string;
};

const people: Member[] = [
  { name: "Ann", email: "ann@example.com" },
  { name: "Bo" },
];
`,
              expect: 'ann@example.com\nnone',
              must: [[/email\s*\?\s*:\s*string/, 'Make it optional with a `?`: `email?: string;`.'], [/\?\?/, 'Use `??` for the fallback.']],
              nudge: 'TypeScript objects to Bo until `email` is optional. Then loop over the people.',
              hint: '`email?: string;` in the type, then `for (const p of people) { console.log(p.email ?? "none"); }`.',
              sol: `type Member = {
  name: string;
  email?: string;
};

const people: Member[] = [
  { name: "Ann", email: "ann@example.com" },
  { name: "Bo" },
];
for (const p of people) {
  console.log(p.email ?? "none");
}` },
            { t: 'fix', q: 'The ticket’s `code` is read-only, so the last-but-one line is refused. Don’t change the old ticket: make a new one with the spread `...`, the same seat and a new code, `B7`. Then print the new ticket’s code and seat.',
              starter: `type Ticket = {
  readonly code: string;
  seat: number;
};

const old: Ticket = { code: "A1", seat: 14 };
old.code = "B7";
console.log(old.code, old.seat);`,
              expect: 'B7 14',
              must: [[/readonly\s+code/, 'Keep `code` read-only. The fix is a new object, not a weaker type.'], [/\.\.\.\s*old/, 'Copy the old ticket with `...old`.']],
              mustNot: [[/old\.code\s*=[^=]/, 'A read-only property can’t be given a new value. Make a new ticket instead.']],
              nudge: 'A new object can copy everything from the old one with `...old`, then give `code` a different value.',
              hint: '`const ticket: Ticket = { ...old, code: "B7" };` then `console.log(ticket.code, ticket.seat);`.',
              sol: `type Ticket = {
  readonly code: string;
  seat: number;
};

const old: Ticket = { code: "A1", seat: 14 };
const ticket: Ticket = { ...old, code: "B7" };
console.log(ticket.code, ticket.seat);`,
              why: 'Making a changed copy, and leaving the original alone, is how most modern code handles data. `readonly` makes TypeScript enforce it.' }
          ]
        }
      ]
    },
    /* ───────────────────────── Unit 4 ───────────────────────── */
    {
      id: 'ts4', title: 'One type or another',
      lessons: [
        {
          id: 'ts4l1', title: 'Union types', blurb: 'A value that can be one of several types, and how to tell which',
          steps: [
            { t: 'learn', h: 'This or that',
              md: 'A `|` between two types means either. `string | number` holds text or a number, and nothing else.',
              code: `let id: string | number = 42;
console.log(id);
id = "A-42";
console.log(id);` },
            { t: 'learn', h: 'Only what both allow', oops: true,
              md: 'While a value could be either type, TypeScript only allows what works for both. `toUpperCase` is fine on text and wrong on a number, so it’s refused.',
              code: `function show(id: string | number): string {
  return id.toUpperCase();
}

console.log(show("a-42"));` },
            { t: 'learn', h: 'Narrowing',
              md: 'Check the type with `typeof`, and inside the `if` TypeScript knows which it is. This is called narrowing. After the `if` returns, it even knows that what’s left must be the other type.',
              code: `function show(id: string | number): string {
  if (typeof id === "string") {
    return id.toUpperCase();
  }
  return "#" + id.toFixed(0);
}

console.log(show("a-42"));
console.log(show(7));` },
            { t: 'choice', q: 'Inside `if (typeof x === "number") { … }`, where `x` is `string | number`, what type is `x`?',
              opts: ['`number`', '`string | number`', '`string`', '`any`'], a: 0,
              why: 'The check rules out text, so TypeScript narrows `x` to `number` inside the `if`.' },
            { t: 'spot', q: 'Which line will TypeScript object to?',
              code: `function size(x: string | number[]): number {\n  if (typeof x === "string") return x.length;\n  return x.length;\n}\nconsole.log(size(42));`, a: 5,
              why: 'Both a string and a list have a `length`, so lines 2 and 3 are fine. But 42 is neither a string nor a list of numbers.' },
            { t: 'code', q: 'Write `double`, which takes a `string | number`. A number comes back doubled. Text comes back written twice. Say what it returns, too.',
              starter: `function double() {
}

console.log(double(21));
console.log(double("ha"));`,
              expect: '42\nhaha',
              must: [[/double\s*\(\s*\w+\s*:\s*(string\s*\|\s*number|number\s*\|\s*string)\s*\)\s*:\s*(string\s*\|\s*number|number\s*\|\s*string)/, 'Type the parameter and the result as `string | number`.'], [/typeof/, 'Use `typeof` to tell which it is.']],
              nudge: 'Narrow with `typeof`, then do the right thing for each type.',
              hint: '`function double(x: string | number): string | number { if (typeof x === "number") return x * 2; return x + x; }`',
              sol: `function double(x: string | number): string | number {
  if (typeof x === "number") return x * 2;
  return x + x;
}

console.log(double(21));
console.log(double("ha"));` },
            { t: 'fix', q: 'TypeScript won’t allow `.toFixed` on something that could be text. Narrow it first: numbers get two decimal places, and text comes back as it is.',
              starter: `function money(v: string | number): string {
  return "£" + v.toFixed(2);
}

console.log(money(3));
console.log(money("4.50"));`,
              expect: '£3.00\n£4.50',
              must: [[/typeof\s+v/, 'Check the type with `typeof v`.']],
              nudge: 'One `if` for numbers. Whatever reaches the end must be text.',
              hint: '`if (typeof v === "number") return "£" + v.toFixed(2); return "£" + v;`',
              sol: `function money(v: string | number): string {
  if (typeof v === "number") return "£" + v.toFixed(2);
  return "£" + v;
}

console.log(money(3));
console.log(money("4.50"));` }
          ]
        },
        {
          id: 'ts4l2', title: 'A fixed set of words', blurb: 'Literal types: only these values, and no others',
          steps: [
            { t: 'learn', h: 'Exact values as types',
              md: 'A type can be an exact value. A union of them lists everything that’s allowed, and nothing else. `Size` here can only ever be one of three words.',
              code: `type Size = "S" | "M" | "L";

let shirt: Size = "M";
console.log(shirt);
shirt = "L";
console.log(shirt);` },
            { t: 'learn', h: 'Typos can’t get in', oops: true,
              md: 'Anything outside the list is refused, before it can cause trouble. Plain JavaScript would happily store `"XL"` and leave you to find out later.',
              code: `type Size = "S" | "M" | "L";

let shirt: Size = "XL";
console.log(shirt);` },
            { t: 'learn', h: 'Why not enum?',
              md: 'Older TypeScript code uses `enum` for a set of named values. Loop doesn’t, and nor does Node.js when it runs TypeScript itself, because an `enum` turns into extra JavaScript, where everything else here is simply removed.\n\nA union of strings does the same job, and the values are plain text that you can print and compare. `as const` on a list keeps each item’s exact value, so a list of all the sizes can share the same words.',
              code: `const SIZES = ["S", "M", "L"] as const;
type Size = (typeof SIZES)[number];

const pick: Size = SIZES[1];
console.log(SIZES.length, pick);` },
            { t: 'choice', q: 'With `type Dir = "up" | "down"`, which line is refused?',
              opts: ['`let d: Dir = "left";`', '`let d: Dir = "up";`', '`let d: Dir = "down";`', '`let d: Dir = "up"; d = "down";`'], a: 0,
              why: '`"left"` isn’t in the list. The other three only ever use the two allowed words.' },
            { t: 'code', q: 'Make a type `Coin` that allows only `"heads"` or `"tails"`, and use it for `call`. Then print `You called heads`.',
              starter: `let call = "heads";
console.log("You called " + call);`,
              expect: 'You called heads',
              vary: { name: 'call', cases: [['"tails"', 'You called tails']] },
              must: [[/type\s+Coin\s*=\s*("heads"\s*\|\s*"tails"|"tails"\s*\|\s*"heads")/, 'Define it: `type Coin = "heads" | "tails";`.'], [/call\s*:\s*Coin/, 'Give `call` the type: `let call: Coin = "heads";`.']],
              nudge: 'A union of two exact strings, then use its name as the variable’s type.',
              hint: '`type Coin = "heads" | "tails";` then `let call: Coin = "heads";`.',
              sol: `type Coin = "heads" | "tails";
let call: Coin = "heads";
console.log("You called " + call);` },
            { t: 'code', q: 'Write `postage`, which takes a `Speed` and returns the price: 1.85 for `"first"` and 0.85 for `"second"`. Print it for both.',
              starter: `type Speed = "first" | "second";
`,
              expect: '1.85\n0.85',
              must: [[/postage\s*\(\s*\w+\s*:\s*Speed\s*\)\s*:\s*number/, 'Type it: `function postage(s: Speed): number`.']],
              nudge: 'One `if`. If it isn’t first class, TypeScript knows it must be second.',
              hint: '`function postage(s: Speed): number { if (s === "first") return 1.85; return 0.85; }`',
              sol: `type Speed = "first" | "second";

function postage(s: Speed): number {
  if (s === "first") return 1.85;
  return 0.85;
}

console.log(postage("first"));
console.log(postage("second"));` }
          ]
        },
        {
          id: 'ts4l3', title: 'Build: a pizza order', blurb: 'Three stages: sizes, toppings, and the whole order', build: true,
          steps: [
            { t: 'learn', h: 'Only what’s on the menu',
              md: 'This build prices a pizza order. Unions of exact words mean nobody can order a size or a topping that isn’t on the menu, and TypeScript checks every one before the till adds anything up.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
            { t: 'code', q: 'Stage 1. Make a type `Size` that allows `"small"`, `"medium"` and `"large"`. Write `basePrice`, which takes a `Size` and returns 7, 9 or 11. Print the price of a medium.',
              starter: '',
              expect: '9',
              must: [[/type\s+Size\s*=/, 'Start with the type: `type Size = "small" | "medium" | "large";`.'], [/basePrice\s*\(\s*\w+\s*:\s*Size\s*\)\s*:\s*number/, 'Type the function: `function basePrice(size: Size): number`.']],
              nudge: 'Two `if`s are enough, because whatever is left must be large.',
              hint: '`if (size === "small") return 7; if (size === "medium") return 9; return 11;`',
              sol: TS_PIZZA1 },
            { t: 'code', carry: true, q: 'Stage 2. Make a type `Topping`: `"cheese"`, `"olives"` or `"ham"`. Write `toppingsPrice`, which takes a list of toppings and returns their cost: ham is 1.5, and the others are 1 each. Print it for cheese and ham.',
              starter: TS_PIZZA1 + `\n`,
              expect: '9\n2.5',
              must: [[/type\s+Topping\s*=/, 'Define `Topping` first.'], [/toppingsPrice\s*\(\s*\w+\s*:\s*(Topping\[\]|Array<Topping>)\s*\)\s*:\s*number/, 'Type it: `function toppingsPrice(toppings: Topping[]): number`.']],
              nudge: 'A running total and a `for … of` loop. `t === "ham" ? 1.5 : 1` picks the price.',
              hint: '`let total = 0; for (const t of toppings) { total += t === "ham" ? 1.5 : 1; } return total;`',
              sol: TS_PIZZA2 },
            { t: 'code', carry: true, q: 'Stage 3. Make a type `Order` with a `size` and a list of `toppings`. Write `summary`, which returns a line like `large, olives, ham: £13.5`, or `plain` when there are no toppings. Print the two orders shown in the hint.',
              starter: TS_PIZZA2 + `\n`,
              expect: '9\n2.5\nlarge, olives, ham: £13.5\nsmall, plain: £7',
              must: [[/type\s+Order\s*=\s*\{[^}]*size\s*:\s*Size[^}]*toppings\s*:\s*(Topping\[\]|Array<Topping>)/, 'Define `type Order = { size: Size; toppings: Topping[] };`.'], [/summary\s*\(\s*\w+\s*:\s*Order\s*\)\s*:\s*string/, 'Type it: `function summary(order: Order): string`.']],
              nudge: '`join(", ")` turns the toppings into one piece of text, and an empty list gives an empty string, so `|| "plain"` catches it.',
              hint: 'The cost is `basePrice(order.size) + toppingsPrice(order.toppings)`. Print `summary({ size: "large", toppings: ["olives", "ham"] })` and `summary({ size: "small", toppings: [] })`.',
              sol: TS_PIZZA3,
              why: 'That completes Level 1. Try ordering a `"huge"` pizza, or `"pineapple"`: TypeScript refuses before a single price is added up. Types, functions, objects and unions are most of what everyday TypeScript uses.' }
          ]
        }
      ]
    }
  ]
};
