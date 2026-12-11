/* Lua, Level 2 (units lu5 to lu8): text and patterns, more with tables, functions that remember, and errors.
   The same rules as Level 1 (course-lua.js). Where print shows two values, the output has a tab between them. */
var LUA_TITLE1 = `local function clean(s)
  s = s:gsub("%s+", " ")
  return (s:match("^%s*(.-)%s*$"))
end

print("[" .. clean("  the   lord of  the rings ") .. "]")
`;
var LUA_TITLE2 = LUA_TITLE1 + `
local function titleCase(s)
  return (s:gsub("(%a)(%a*)", function (first, rest)
    return first:upper() .. rest:lower()
  end))
end

print(titleCase(clean("  the   lord of  the rings ")))
print(titleCase("tHE hOBBIT"))
`;
var LUA_TITLE3 = LUA_TITLE2 + `
local small = {
  a = true, of = true, the = true, ["and"] = true,
}

local function title(s)
  local words = {}
  for word in clean(s):gmatch("%S+") do
    local lower = word:lower()
    if #words > 0 and small[lower] then
      table.insert(words, lower)
    else
      table.insert(words, titleCase(word))
    end
  end
  return table.concat(words, " ")
end

print(title("  the   lord of  the rings "))
print(title("a tale OF two cities"))
`;
var LUA_HIGH1 = `local scores = {}

local function add(name, points)
  table.insert(scores, { name = name, points = points })
end

local function ranked(list)
  local copy = {}
  for i, s in ipairs(list) do copy[i] = s end
  table.sort(copy, function (a, b)
    if a.points ~= b.points then
      return a.points > b.points
    end
    return a.name < b.name
  end)
  return copy
end

add("Ann", 70)
add("Bo", 90)
add("Cy", 70)
add("Ann", 95)
add("Di", 40)
for i, s in ipairs(ranked(scores)) do
  print(i .. ". " .. s.name .. " " .. s.points)
end
print(scores[3].name .. " is still third")
`;
var LUA_HIGH2 = LUA_HIGH1 + `
local function top(list, n)
  local all, best = ranked(list), {}
  for i = 1, math.min(n, #all) do best[i] = all[i] end
  return best
end

for i, s in ipairs(top(scores, 3)) do
  print("Top " .. i .. ": " .. s.name)
end
print(#scores)
`;
var LUA_HIGH3 = LUA_HIGH2 + `
local function bestOf(list)
  local best, out = {}, {}
  for _, s in ipairs(list) do
    if not best[s.name] or s.points > best[s.name] then
      best[s.name] = s.points
    end
  end
  for name, points in pairs(best) do
    table.insert(out, { name = name, points = points })
  end
  return ranked(out)
end

for _, s in ipairs(bestOf(scores)) do
  print(s.name .. " " .. s.points)
end
`;
var LUA_CMD1 = `local list = {}

local commands = {
  add = function (rest)
    table.insert(list, rest)
  end,
  list = function ()
    for i, item in ipairs(list) do
      print(i .. ". " .. item)
    end
  end,
}

while true do
  local line = io.read()
  if not line then break end
  local cmd, rest = line:match("^(%a+)%s*(.*)$")
  local f = commands[cmd]
  if f then f(rest) end
end
`;
var LUA_CMD2 = `local list = {}

local commands = {
  add = function (rest)
    table.insert(list, rest)
  end,
  list = function ()
    for i, item in ipairs(list) do
      print(i .. ". " .. item)
    end
  end,
  done = function (rest)
    local gone = table.remove(list, tonumber(rest))
    print("Done: " .. gone)
  end,
}

while true do
  local line = io.read()
  if not line then break end
  local cmd, rest = line:match("^(%a+)%s*(.*)$")
  local f = commands[cmd]
  if f then f(rest) end
end
`;
var LUA_CMD3 = `local list = {}
local commands

commands = {
  add = function (rest)
    table.insert(list, rest)
  end,
  list = function ()
    for i, item in ipairs(list) do
      print(i .. ". " .. item)
    end
  end,
  done = function (rest)
    local gone = table.remove(list, tonumber(rest))
    print("Done: " .. gone)
  end,
  help = function ()
    local names = {}
    for name in pairs(commands) do
      table.insert(names, name)
    end
    table.sort(names)
    print(table.concat(names, ", "))
  end,
}

while true do
  local line = io.read()
  if not line then break end
  local cmd, rest = line:match("^(%a+)%s*(.*)$")
  local f = commands[cmd]
  if f then
    f(rest)
  else
    print("Unknown command: " .. line)
  end
end
`;
var LUA_ACCT1 = `local function newAccount(owner)
  return { owner = owner, balance = 0 }
end

local function deposit(acct, amount)
  if type(amount) ~= "number" or amount <= 0 then
    error("a deposit must be a positive number", 0)
  end
  acct.balance = acct.balance + amount
end

local ann = newAccount("Ann")
deposit(ann, 50)
local ok, err = pcall(deposit, ann, -5)
print(ann.balance, ok, err)
`;
var LUA_ACCT2 = `local function newAccount(owner)
  return { owner = owner, balance = 0 }
end

local function deposit(acct, amount)
  if type(amount) ~= "number" or amount <= 0 then
    error("a deposit must be a positive number", 0)
  end
  acct.balance = acct.balance + amount
end

local function withdraw(acct, amount)
  if type(amount) ~= "number" or amount <= 0 then
    error("a withdrawal must be a positive number", 0)
  end
  if amount > acct.balance then
    error("not enough money", 0)
  end
  acct.balance = acct.balance - amount
end

local function try(f, ...)
  local ok, err = pcall(f, ...)
  if not ok then print("Refused: " .. err) end
  return ok
end

local ann = newAccount("Ann")
deposit(ann, 50)
local ok, err = pcall(deposit, ann, -5)
print(ann.balance, ok, err)
try(withdraw, ann, 80)
try(withdraw, ann, 20)
print(ann.balance)
`;
var LUA_ACCT3 = LUA_ACCT2 + `
local function transfer(from, to, amount)
  return try(function ()
    withdraw(from, amount)
    deposit(to, amount)
  end)
end

local bo = newAccount("Bo")
print(transfer(ann, bo, 10), transfer(ann, bo, 99))
print(ann.balance, bo.balance)
`;

COURSE_LUA.units.push(
  {
    id: 'lu5', title: 'Working with text',
    lessons: [
      {
        id: 'lu5l1', title: 'Finding and changing text', blurb: 'find, gsub, and the surprise of two answers',
        steps: [
          { t: 'learn', h: 'find',
            md: '`s:find("quick")` looks for some text inside `s`. It gives back two numbers, where the match starts and where it ends, or `nil` if it isn’t there.',
            code: `local s = "the quick fox"
print(s:find("quick"))
print(s:find("slow"))` },
          { t: 'learn', h: 'gsub',
            md: '`gsub` swaps every match for something else. It gives back two answers: the new text, and how many swaps it made. Text in Lua never changes in place, so keep the new text in a variable.',
            code: `local s = "red, red, wine"
local new, n = s:gsub("red", "blue")
print(new)
print(n)` },
          { t: 'learn', h: 'Two answers, printed',
            md: 'Hand `gsub` straight to `print`, and both answers are printed. Put the call in brackets of its own to keep only the first: that’s a Lua habit worth learning.',
            code: `local s = "a-b-c"
print(s:gsub("-", "+"))
print((s:gsub("-", "+")))` },
          { t: 'learn', h: 'A few more',
            md: '`reverse` turns text back to front, and `rep` repeats it, with something between the copies if you give it a second value. Remember that the colon passes the text itself: `s:rep(3)` is `string.rep(s, 3)`.',
            code: `print(("Lua"):reverse())
print(("ab"):rep(3, "-"))` },
          { t: 'choice', q: 'What does `s:find("an")` give for `s = "banana"`?',
            opts: ['2 and 3', 'Only 2', '2 and 4', '4 and 5'], a: 0,
            why: 'The first match starts at the 2nd letter and ends at the 3rd. `find` stops at the first one.' },
          { t: 'code', q: 'Change every `color` in `text` to `colour`. Print the new text, then how many were changed.',
            starter: `local text = "The color of the color wheel"
`,
            expect: 'The colour of the colour wheel\n2',
            vary: { name: 'text', cases: [['"color"', 'colour\n1']] },
            must: [[/gsub\s*\(/, 'Use `gsub`.']],
            nudge: 'Catch both of `gsub`’s answers in two variables, then print them on separate lines.',
            hint: '`local new, n = text:gsub("color", "colour")`, then `print(new)` and `print(n)`.',
            sol: `local text = "The color of the color wheel"
local new, n = text:gsub("color", "colour")
print(new)
print(n)` },
          { t: 'fix', q: 'This should print only the new text, with underscores for spaces. It prints a number as well. Fix it.',
            starter: `local s = "a b c"
print(s:gsub(" ", "_"))`,
            expect: 'a_b_c',
            vary: { name: 's', cases: [['"x y"', 'x_y']] },
            must: [[/gsub/, 'Keep using `gsub`.']],
            nudge: 'An extra pair of brackets keeps only the first answer.',
            hint: '`print((s:gsub(" ", "_")))`',
            sol: `local s = "a b c"
print((s:gsub(" ", "_")))` }
        ]
      },
      {
        id: 'lu5l2', title: 'Patterns', blurb: 'Matching kinds of character, not just exact text',
        steps: [
          { t: 'learn', h: 'Kinds of character',
            md: 'A pattern can ask for a kind of character. `%d` is a digit, `%a` a letter, `%s` a space, and `.` anything at all. `+` after one means one or more of them. `match` gives back the first piece of text that fits.',
            code: `print(("Order 66 shipped"):match("%d+"))
print(("hello world"):match("%a+"))` },
          { t: 'learn', h: 'Captures',
            md: 'Brackets inside a pattern capture what they match, and `match` gives back each capture. Here, a date is taken apart.',
            code: `local day, month = ("8/12"):match("(%d+)/(%d+)")
print(day, month)` },
          { t: 'learn', h: 'Every match',
            md: '`gmatch` finds every match, one at a time, for a `for` loop. It’s the usual way to go through the words in some text.',
            code: `for word in ("one two  three"):gmatch("%a+") do
  print(word)
end` },
          { t: 'learn', h: 'Special characters',
            md: 'In a pattern, `.` means any character, so a real dot is written `%.`. `%` is the escape character in Lua patterns, where other languages use a backslash.\n\nLua’s patterns are simpler than the regular expressions of other languages: there’s no `|` for “or”, for example. They’re small, and quick.',
            code: `print(("pi is 3.14"):match("%d+%.%d+"))
print(("50%"):match("%d+%%"))` },
          { t: 'choice', q: 'Which pattern matches one or more digits?',
            opts: ['`%d+`', '`\\d+`', '`%d`', '`[0-9]-`'], a: 0,
            why: '`%d` is one digit, and `+` makes it one or more. A backslash is how other languages write it, not Lua.' },
          { t: 'code', q: 'Add up all the numbers in `s`, and print the total.',
            starter: `local s = "3 apples, 12 pears and 5 plums"
`,
            expect: '20',
            vary: { name: 's', cases: [['"1 and 2"', '3']] },
            must: [[/gmatch\s*\(/, 'Find each number with `gmatch`.']],
            nudge: 'Each match is text, so turn it into a number before adding.',
            hint: '`local total = 0`, `for n in s:gmatch("%d+") do total = total + tonumber(n) end`, then `print(total)`.',
            sol: `local s = "3 apples, 12 pears and 5 plums"
local total = 0
for n in s:gmatch("%d+") do
  total = total + tonumber(n)
end
print(total)` },
          { t: 'code', q: 'Take `email` apart with one pattern and two captures. Print the name before the `@`, then the part after it.',
            starter: `local email = "ann@example.com"
`,
            expect: 'ann\nexample.com',
            vary: { name: 'email', cases: [['"bo@loop.test"', 'bo\nloop.test']] },
            must: [[/match\s*\(/, 'Use `match` with two captures.']],
            nudge: '`(.+)` captures one or more of anything. Put one on each side of the `@`.',
            hint: '`local name, domain = email:match("(.+)@(.+)")`, then print each.',
            sol: `local email = "ann@example.com"
local name, domain = email:match("(.+)@(.+)")
print(name)
print(domain)` }
        ]
      },
      {
        id: 'lu5l3', title: 'Build: tidy a title', blurb: 'Three stages: clean up the spaces, capitals for each word, and small words left small', build: true,
        steps: [
          { t: 'learn', h: 'Titles, typed in a hurry',
            md: 'People type titles any old way. This build tidies them: extra spaces out, a capital for each word, and the little words, such as “of” and “the”, left small unless they come first.\n\nOne new trick: `gsub` can be given a function in place of the new text. It’s called for each match, and whatever it returns goes in. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write `clean`, which turns every run of spaces into one space, then removes any space at the start and the end. Print the cleaned title between square brackets.',
            starter: '',
            expect: '[the lord of the rings]',
            must: [[/local\s+function\s+clean\s*\(/, 'Write `local function clean(s)`.'], [/gsub\s*\(\s*"%s\+"/, 'Squash the spaces with `gsub("%s+", " ")`.']],
            nudge: '`^%s*(.-)%s*$` captures everything between the spaces at the two ends. `.-` takes as little as it can.',
            hint: '`s = s:gsub("%s+", " ")`, then `return (s:match("^%s*(.-)%s*$"))`. Print `"[" .. clean("  the   lord of  the rings ") .. "]"`.',
            sol: LUA_TITLE1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `titleCase`, which gives every word a capital first letter and small letters after it. Use `gsub` with a function. Print the cleaned title in title case, and `tHE hOBBIT` too.',
            starter: LUA_TITLE1 + `\n`,
            expect: '[the lord of the rings]\nThe Lord Of The Rings\nThe Hobbit',
            must: [[/local\s+function\s+titleCase\s*\(/, 'Write `local function titleCase(s)`.'], [/gsub\s*\([^\n]*,\s*function/, 'Give `gsub` a function as its second value.']],
            nudge: 'The pattern `(%a)(%a*)` captures a word’s first letter, then the rest of it. The function gets both.',
            hint: '`return (s:gsub("(%a)(%a*)", function (first, rest) return first:upper() .. rest:lower() end))`',
            sol: LUA_TITLE2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `title`: clean the text, then go through its words, keeping `a`, `of`, `the` and `and` small, unless the word comes first. Join the words with spaces. Print both titles.',
            starter: LUA_TITLE2 + `\n`,
            expect: '[the lord of the rings]\nThe Lord Of The Rings\nThe Hobbit\nThe Lord of the Rings\nA Tale of Two Cities',
            must: [[/local\s+function\s+title\s*\(/, 'Write `local function title(s)`.'], [/gmatch\s*\(/, 'Go through the words with `gmatch`.'], [/table\.concat/, 'Join the words with `table.concat`.']],
            nudge: 'Keep the small words in a table, as keys, so `small[word]` is `true` for them. `and` is one of Lua’s own words, so write that key as `["and"]`.',
            hint: '`local small = { a = true, of = true, the = true, ["and"] = true }`. For each word, if `#words > 0 and small[word:lower()]`, insert it in small letters, otherwise insert `titleCase(word)`.',
            sol: LUA_TITLE3,
            why: 'Patterns find the pieces, a function decides what each piece becomes, and a table answers “is this one of the small words?” in one step.' }
        ]
      }
    ]
  },
  {
    id: 'lu6', title: 'More with tables',
    lessons: [
      {
        id: 'lu6l1', title: 'Tables inside tables', blurb: 'Grids, records inside records, and reaching deep',
        steps: [
          { t: 'learn', h: 'A grid',
            md: 'A table can hold tables. A list of lists makes a grid: `grid[2][3]` is row 2, then column 3.',
            code: `local grid = {
  {1, 2, 3},
  {4, 5, 6},
}
print(grid[2][3], #grid, #grid[1])` },
          { t: 'learn', h: 'Through every cell',
            md: 'One loop inside another visits every cell: the outer one goes through the rows, and the inner one through each row’s values.',
            code: `local grid = {
  {1, 2, 3},
  {4, 5, 6},
}
for _, row in ipairs(grid) do
  print(table.concat(row, " "))
end` },
          { t: 'learn', h: 'Records inside records',
            md: 'Records can hold records and lists, as deep as you like. Each dot reaches one level further in.',
            code: `local player = {
  name = "Ann",
  pos = { x = 3, y = 4 },
  items = { "key", "map" },
}
print(player.pos.x, #player.items, player.items[2])` },
          { t: 'learn', h: 'Reaching for something missing', oops: true,
            md: '`player.pet` is `nil`, so asking for `player.pet.name` stops the program: there’s nothing to look inside. Check first, with `if player.pet then`.',
            code: `local player = { name = "Ann" }
print(player.pet.name)` },
          { t: 'choice', q: 'What does this print?', code: `local g = {{1, 2}, {3, 4}}\nprint(g[2][1])`,
            opts: ['3', '2', '4', '1'], a: 0,
            why: 'Row 2 is `{3, 4}`, and its first value is 3.' },
          { t: 'code', q: 'Add up every number in the grid, and print the total.',
            starter: `local grid = {
  {1, 2, 3},
  {4, 5, 6},
  {7, 8, 9},
}
`,
            expect: '45',
            must: [[/for[\s\S]*for/, 'Use one loop inside another.']],
            nudge: 'A running total, and two loops: rows, then the values in each row.',
            hint: '`local total = 0`, `for _, row in ipairs(grid) do for _, v in ipairs(row) do total = total + v end end`, then `print(total)`.',
            sol: `local grid = {
  {1, 2, 3},
  {4, 5, 6},
  {7, 8, 9},
}
local total = 0
for _, row in ipairs(grid) do
  for _, v in ipairs(row) do
    total = total + v
  end
end
print(total)` },
          { t: 'code', q: 'Print each player’s name and how many items they carry, as `Ann: 2 items`.',
            starter: `local players = {
  { name = "Ann", items = { "key", "map" } },
  { name = "Bo", items = {} },
}
`,
            expect: 'Ann: 2 items\nBo: 0 items',
            must: [[/#\s*\w+\.items/, 'Count the items with `#`.']],
            nudge: 'Go through the players, and use `#p.items` for each.',
            hint: '`for _, p in ipairs(players) do print(p.name .. ": " .. #p.items .. " items") end`',
            sol: `local players = {
  { name = "Ann", items = { "key", "map" } },
  { name = "Bo", items = {} },
}
for _, p in ipairs(players) do
  print(p.name .. ": " .. #p.items .. " items")
end` }
        ]
      },
      {
        id: 'lu6l2', title: 'Shared, not copied', blurb: 'Two names for one table, and making a real copy',
        steps: [
          { t: 'learn', h: 'Two names, one table',
            md: '`local b = a` doesn’t copy a table. It gives the same table a second name. Change it through either name, and both see the change.',
            code: `local a = {1, 2}
local b = a
b[1] = 99
print(a[1])` },
          { t: 'learn', h: 'A function can change your table',
            md: 'The same is true when a table is handed to a function. The function gets the table itself, so anything it changes is changed for you too.',
            code: `local function addCake(list)
  table.insert(list, "cake")
end

local shopping = {"milk"}
addCake(shopping)
print(#shopping, shopping[2])` },
          { t: 'learn', h: 'A real copy',
            md: 'For a copy, make a new table and copy each value across. This copies one level deep: tables inside it are still shared.',
            code: `local function copy(t)
  local c = {}
  for k, v in pairs(t) do c[k] = v end
  return c
end

local a = {1, 2}
local b = copy(a)
b[1] = 99
print(a[1], b[1])` },
          { t: 'learn', h: 'Comparing tables',
            md: '`==` on two tables asks “are these the same table?”, not “do they hold the same things?”. Two tables made separately are never equal, even if they look the same, unless they’re given a rule of their own for `==`, as Unit 9 shows.',
            code: `local a = {1}
local b = {1}
local c = a
print(a == b, a == c)` },
          { t: 'choice', q: 'What does this print?', code: `local a = {5}\nlocal b = a\na = {6}\nprint(b[1])`,
            opts: ['5', '6', 'nil', '{6}'], a: 0,
            why: '`a = {6}` makes a new table and points `a` at it. `b` still names the first table, which holds 5.' },
          { t: 'code', q: 'Write `copy`, which returns a copy of a list. Changing the copy must leave the original as it was.',
            starter: `local function copy()
end

local orig = {1, 2, 3}
local c = copy(orig)
c[1] = 100
print(orig[1], c[1])`,
            expect: '1\t100',
            must: [[/\{\s*\}/, 'Start the copy with a new, empty table.']],
            nudge: 'A new table, a loop that copies each value, and `return`.',
            hint: '`local c = {}`, `for i, v in ipairs(t) do c[i] = v end`, `return c`.',
            sol: `local function copy(t)
  local c = {}
  for i, v in ipairs(t) do c[i] = v end
  return c
end

local orig = {1, 2, 3}
local c = copy(orig)
c[1] = 100
print(orig[1], c[1])` },
          { t: 'fix', q: '`sorted` should return a sorted copy, and leave `scores` alone. It sorts `scores` itself. Fix it.',
            starter: `local function sorted(t)
  table.sort(t)
  return t
end

local scores = {30, 10, 20}
local s = sorted(scores)
print(table.concat(s, " "))
print(table.concat(scores, " "))`,
            expect: '10 20 30\n30 10 20',
            must: [[/\{\s*\}/, 'Make a new table to sort.']],
            nudge: 'Copy the list into a new table first, then sort the copy.',
            hint: '`local c = {}`, `for i, v in ipairs(t) do c[i] = v end`, `table.sort(c)`, `return c`.',
            sol: `local function sorted(t)
  local c = {}
  for i, v in ipairs(t) do c[i] = v end
  table.sort(c)
  return c
end

local scores = {30, 10, 20}
local s = sorted(scores)
print(table.concat(s, " "))
print(table.concat(scores, " "))` }
        ]
      },
      {
        id: 'lu6l3', title: 'Build: a high-score table', blurb: 'Three stages: rank every score, the top three, and each player’s best', build: true,
        steps: [
          { t: 'learn', h: 'Scores that stay put',
            md: 'A game keeps every score, in the order they were made. This build ranks them, highest first, without ever changing the original list: each ranking is made on a copy.\n\n`table.sort` can be given a function that says whether `a` comes before `b`. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write `add`, which puts a `{ name, points }` record in `scores`, and `ranked`, which returns a sorted copy: most points first, and names in order where the points are equal. Add the five scores in the hint, and print the ranking as `1. Ann 95`. Then print `Cy is still third`, using `scores[3].name`, to show the list itself hasn’t changed.',
            starter: '',
            expect: '1. Ann 95\n2. Bo 90\n3. Ann 70\n4. Cy 70\n5. Di 40\nCy is still third',
            must: [[/local\s+function\s+ranked\s*\(/, 'Write `local function ranked(list)`.'], [/table\.sort\s*\([^,]+,\s*function/, 'Sort with a function that compares two records.']],
            nudge: 'In the sorting function: if the points differ, compare the points. Otherwise compare the names.',
            hint: 'In `ranked`, copy the list, then `table.sort(copy, function (a, b) if a.points ~= b.points then return a.points > b.points end return a.name < b.name end)`. Add Ann 70, Bo 90, Cy 70, Ann 95 and Di 40.',
            sol: LUA_HIGH1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `top`, which returns the first `n` of the ranking. Print the top three as `Top 1: Ann`, then the number of scores, to show the original list still has all five.',
            starter: LUA_HIGH1 + `\n`,
            expect: '1. Ann 95\n2. Bo 90\n3. Ann 70\n4. Cy 70\n5. Di 40\nCy is still third\nTop 1: Ann\nTop 2: Bo\nTop 3: Ann\n5',
            must: [[/local\s+function\s+top\s*\(/, 'Write `local function top(list, n)`.'], [/ranked\s*\(/, 'Use `ranked` inside `top`.']],
            nudge: '`math.min(n, #all)` stops it going past the end of a short list.',
            hint: '`local all, best = ranked(list), {}`, `for i = 1, math.min(n, #all) do best[i] = all[i] end`, `return best`.',
            sol: LUA_HIGH2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `bestOf`, which keeps only each player’s best score, and returns them ranked. Print each as `Ann 95`.',
            starter: LUA_HIGH2 + `\n`,
            expect: '1. Ann 95\n2. Bo 90\n3. Ann 70\n4. Cy 70\n5. Di 40\nCy is still third\nTop 1: Ann\nTop 2: Bo\nTop 3: Ann\n5\nAnn 95\nBo 90\nCy 70\nDi 40',
            must: [[/local\s+function\s+bestOf\s*\(/, 'Write `local function bestOf(list)`.'], [/\bpairs\s*\(/, 'Go through the best scores with `pairs`.']],
            nudge: 'A table keyed by name holds each player’s best so far. Turn it back into a list of records, then rank it.',
            hint: 'For each score, `if not best[s.name] or s.points > best[s.name] then best[s.name] = s.points end`. Then `for name, points in pairs(best) do table.insert(out, { name = name, points = points }) end` and `return ranked(out)`.',
            sol: LUA_HIGH3,
            why: 'The order that `pairs` gives didn’t matter, because the result was sorted afterwards. That’s the safe way to use it.' }
        ]
      }
    ]
  },
  {
    id: 'lu7', title: 'Functions that remember',
    lessons: [
      {
        id: 'lu7l1', title: 'Closures', blurb: 'Functions that carry their own variables with them',
        steps: [
          { t: 'learn', h: 'A function made by a function',
            md: 'A function made inside another one can use the outer one’s locals, and it keeps them after the outer one has finished. That’s called a closure. Here, each counter has a `count` of its own.',
            code: `local function makeCounter()
  local count = 0
  return function ()
    count = count + 1
    return count
  end
end

local a = makeCounter()
local b = makeCounter()
print(a(), a(), b())` },
          { t: 'learn', h: 'Settings baked in',
            md: 'A closure can keep a setting. `makeGreeter("Hi")` makes a function that always says “Hi”.',
            code: `local function makeGreeter(word)
  return function (name)
    return word .. ", " .. name .. "!"
  end
end

local hi = makeGreeter("Hi")
local bye = makeGreeter("Bye")
print(hi("Ann"))
print(bye("Bo"))` },
          { t: 'learn', h: 'Functions in a table',
            md: 'A table of functions picks a job by name. `ops.add` and `ops["add"]` are the same function.',
            code: `local ops = {
  add = function (a, b) return a + b end,
  mul = function (a, b) return a * b end,
}
print(ops.add(2, 3), ops["mul"](2, 3))` },
          { t: 'choice', q: 'What does this print?', code: `local function makeAdder(n)\n  return function (x) return x + n end\nend\nprint(makeAdder(10)(5))`,
            opts: ['15', '10', '5', 'function'], a: 0,
            why: '`makeAdder(10)` makes a function that adds 10. Calling it with 5 gives 15.' },
          { t: 'code', q: 'Write `makeAdder`, which takes a number `n`, and returns a function that adds `n` to whatever it’s given.',
            starter: `local function makeAdder()
end

local add5 = makeAdder(5)
local add10 = makeAdder(10)
print(add5(1))
print(add10(1))`,
            expect: '6\n11',
            must: [[/return\s+function|local\s+function[\s\S]*local\s+function/, 'Return a new function: `return function (x)`.']],
            nudge: 'The inner function uses `n` from the outer one.',
            hint: '`local function makeAdder(n) return function (x) return x + n end end`',
            sol: `local function makeAdder(n)
  return function (x)
    return x + n
  end
end

local add5 = makeAdder(5)
local add10 = makeAdder(10)
print(add5(1))
print(add10(1))` },
          { t: 'code', q: 'Write `makeAccount`, which keeps a balance in a local, and returns a table with two functions: `deposit`, which adds to it, and `balance`, which returns it.',
            starter: `local function makeAccount()
end

local acct = makeAccount(10)
acct.deposit(5)
acct.deposit(20)
print(acct.balance())
print(acct.money)`,
            expect: '35\nnil',
            must: [[/local\s+\w+\s*=\s*\w+/, 'Keep the balance in a local inside `makeAccount`.'], [/deposit\s*=\s*function|function\s*\w*\.deposit/, 'Put a `deposit` function in the table.']],
            nudge: 'The balance isn’t in the table at all, so nobody can change it except through `deposit`.',
            hint: '`local money = start`, then `return { deposit = function (n) money = money + n end, balance = function () return money end }`.',
            sol: `local function makeAccount(start)
  local money = start
  return {
    deposit = function (n) money = money + n end,
    balance = function () return money end,
  }
end

local acct = makeAccount(10)
acct.deposit(5)
acct.deposit(20)
print(acct.balance())
print(acct.money)` }
        ]
      },
      {
        id: 'lu7l2', title: 'Any number of values', blurb: '... for many arguments, select, and table.unpack',
        steps: [
          { t: 'learn', h: 'Three dots',
            md: '`...` in a function’s brackets accepts any number of values. `{...}` gathers them into a list.',
            code: `local function sum(...)
  local total = 0
  for _, v in ipairs({...}) do
    total = total + v
  end
  return total
end

print(sum(1, 2, 3), sum(10), sum())` },
          { t: 'learn', h: 'select',
            md: '`select("#", ...)` counts the values, `nil`s included. `select(2, ...)` gives every value from the 2nd on.',
            code: `local function info(...)
  print(select("#", ...))
  print(select(2, ...))
end

info("a", "b", "c")` },
          { t: 'learn', h: 'table.unpack',
            md: '`table.unpack` does the opposite of `{...}`: it hands a list over as separate values. It’s just called `unpack` in LuaJIT and other versions that follow Lua 5.1.',
            code: `local t = {3, 9, 2}
print(math.max(table.unpack(t)))
print(table.unpack(t))` },
          { t: 'choice', q: 'What does this print?', code: `print(select("#", 1, nil, 3))`,
            opts: ['3', '2', '1', 'nil'], a: 0,
            why: '`select("#", ...)` counts every value, `nil` included.' },
          { t: 'code', q: 'Write `average`, which takes any number of numbers, and returns their average.',
            starter: `local function average()
end

print(average(2, 4, 6))
print(average(5))`,
            expect: '4.0\n5.0',
            must: [[/average\s*\(\s*\.\.\.\s*\)/, 'Accept any number of values: `average(...)`.']],
            nudge: 'Gather them with `{...}`, add them up, and divide by how many there are.',
            hint: '`local t = {...}`, add them in a loop, then `return total / #t`.',
            sol: `local function average(...)
  local t = {...}
  local total = 0
  for _, v in ipairs(t) do total = total + v end
  return total / #t
end

print(average(2, 4, 6))
print(average(5))` },
          { t: 'code', q: 'Write `longest`, which takes any number of strings, and returns the longest. If two are as long as each other, keep the first.',
            starter: `local function longest()
end

print(longest("fig", "banana", "kiwi"))
print(longest("ab", "cd"))`,
            expect: 'banana\nab',
            must: [[/longest\s*\(\s*\.\.\.\s*\)/, 'Accept any number of values: `longest(...)`.']],
            nudge: 'Start with the first, and swap only when one is strictly longer.',
            hint: '`local best = \"\"`, `for _, s in ipairs({...}) do if #s > #best then best = s end end`, `return best`.',
            sol: `local function longest(...)
  local best = ""
  for _, s in ipairs({...}) do
    if #s > #best then best = s end
  end
  return best
end

print(longest("fig", "banana", "kiwi"))
print(longest("ab", "cd"))` }
        ]
      },
      {
        id: 'lu7l3', title: 'Build: commands by name', blurb: 'Three stages: a table of commands, one more command, and help for the rest', build: true,
        steps: [
          { t: 'learn', h: 'A table that runs things',
            md: 'Many programs read commands: “add milk”, “list”. A table from each command’s name to its function does the choosing, with no long `if` chain.\n\n`io.read()` gives `nil` when there’s nothing more to read, which ends the loop. When a task is checked, Loop types the lines for you. It’s built in three stages, and your code carries over from each stage to the next.',
            ins: ['add milk'],
            code: `local line = io.read()
local cmd, rest = line:match("^(%a+)%s*(.*)$")
print(cmd)
print(rest)` },
          { t: 'code', q: 'Stage 1. Keep a `list`, and a table `commands` with two functions: `add`, which puts the rest of the line in the list, and `list`, which prints the items as `1. milk`. Read lines until there are none, and run each command.',
            starter: '',
            ins: ['add milk', 'add eggs', 'list'],
            tests: [{ ins: ['list', 'add tea', 'list'], expect: '1. tea' }],
            expect: '1. milk\n2. eggs',
            must: [[/commands\s*=\s*\{/, 'Make the table `commands`.'], [/commands\s*\[\s*\w+\s*\]/, 'Look the command up with `commands[cmd]`.'], [/io\.read\s*\(/, 'Read each line with `io.read()`.']],
            nudge: '`while true do`, read a line, `break` if it’s `nil`, then split it with `match` and call the function.',
            hint: '`local cmd, rest = line:match("^(%a+)%s*(.*)$")`, then `local f = commands[cmd]` and `if f then f(rest) end`.',
            sol: LUA_CMD1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a `done` command: `done 1` takes item 1 off the list, and prints `Done: milk`.',
            starter: LUA_CMD1 + `\n`,
            ins: ['add milk', 'add eggs', 'done 1', 'list'],
            tests: [{ ins: ['add a', 'add b', 'add c', 'done 2', 'list'], expect: 'Done: b\n1. a\n2. c' }],
            expect: 'Done: milk\n1. eggs',
            must: [[/done\s*=\s*function/, 'Add `done = function (rest)` to the table.'], [/table\.remove/, 'Take the item off with `table.remove`.']],
            nudge: 'The rest of the line is text. `tonumber` turns it into the position.',
            hint: '`done = function (rest) local gone = table.remove(list, tonumber(rest)) print("Done: " .. gone) end,`',
            sol: LUA_CMD2 },
          { t: 'code', carry: true, q: 'Stage 3. Add `help`, which prints every command’s name, sorted, with commas between. For anything else, print `Unknown command: ` and the line.',
            starter: LUA_CMD2 + `\n`,
            ins: ['help', 'fly away', 'add tea', 'list'],
            tests: [{ ins: ['add x', 'jump', 'list'], expect: 'Unknown command: jump\n1. x' }],
            expect: 'add, done, help, list\nUnknown command: fly away\n1. tea',
            must: [[/help\s*=\s*function/, 'Add `help = function ()` to the table.'], [/table\.sort/, 'Sort the names with `table.sort`.'], [/Unknown command/, 'Print `Unknown command: ` for anything else.']],
            nudge: '`help` needs to see `commands` itself, so make the local first, with `local commands`, then fill it in.',
            hint: 'Write `local commands` on a line of its own, then `commands = { … }`. In `help`, collect the names with `for name in pairs(commands)`, sort them, and print `table.concat(names, ", ")`.',
            sol: LUA_CMD3,
            why: 'A new command is one more entry in the table, and `help` finds it without being told. The `local commands` line first is how a function in the table can see the table itself.' }
        ]
      }
    ]
  },
  {
    id: 'lu8', title: 'When things go wrong',
    lessons: [
      {
        id: 'lu8l1', title: 'error and pcall', blurb: 'Stopping on purpose, and catching it',
        steps: [
          { t: 'learn', h: 'error', oops: true,
            md: '`error` stops the program with a message of your own. Lua adds the file and line to the front, so you can find where it happened.',
            code: `local function setAge(n)
  if n < 0 then
    error("an age can't be negative")
  end
  return n
end

print(setAge(30))
print(setAge(-1))` },
          { t: 'learn', h: 'pcall',
            md: '`pcall` calls a function in “protected” mode: an error doesn’t stop the program. It gives back `true` and the function’s answers, or `false` and the message.\n\nHand `pcall` the function itself, then its values: `pcall(setAge, -1)`, not `pcall(setAge(-1))`.',
            code: `local function setAge(n)
  if n < 0 then
    error("an age can't be negative")
  end
  return n
end

print(pcall(setAge, 30))
local ok, msg = pcall(setAge, -1)
print(ok)
print(msg)` },
          { t: 'learn', h: 'Messages for people',
            md: 'A second value of `0` leaves the file and line off, which suits a message meant for the person using the program. `error` can even raise a table, when there’s more to say than a message.',
            code: `local ok, msg = pcall(function ()
  error("please type a number", 0)
end)
print(msg)

local ok2, e = pcall(function ()
  error({ code = 404 })
end)
print(e.code)` },
          { t: 'learn', h: 'assert',
            md: '`assert(value, message)` gives back the value if it’s neither `nil` nor `false`, and raises the message if it is. It’s a one-line check.',
            code: `local n = assert(tonumber("12"), "not a number")
print(n + 1)
print(pcall(assert, tonumber("twelve"), "not a number"))` },
          { t: 'choice', q: 'What does `pcall` give back when the function works?',
            opts: ['`true`, then the function’s answers', '`false`, then a message', 'Only the function’s answers', '`nil`'], a: 0,
            why: 'The first answer always says whether it worked. The rest are the function’s own answers, or the message.' },
          { t: 'code', q: 'Write `divide`, which raises the error `cannot divide by zero`, with no line number, when `b` is 0. Then use `pcall` for both calls, printing the answer, or `Error: ` and the message.',
            starter: `local function divide(a, b)
end
`,
            expect: '5.0\nError: cannot divide by zero',
            must: [[/error\s*\(\s*"cannot divide by zero"\s*,\s*0\s*\)/, 'Raise it with `error("cannot divide by zero", 0)`.'], [/pcall\s*\(\s*divide\s*,/, 'Call it with `pcall(divide, …)`.']],
            nudge: 'Check `b` first, then return `a / b`. For each call, `local ok, r = pcall(divide, …)`.',
            hint: '`if b == 0 then error("cannot divide by zero", 0) end return a / b`. Then for `(10, 2)` and `(1, 0)`: `if ok then print(r) else print("Error: " .. r) end`.',
            sol: `local function divide(a, b)
  if b == 0 then
    error("cannot divide by zero", 0)
  end
  return a / b
end

for _, pair in ipairs({ {10, 2}, {1, 0} }) do
  local ok, r = pcall(divide, pair[1], pair[2])
  if ok then
    print(r)
  else
    print("Error: " .. r)
  end
end` },
          { t: 'fix', q: 'The error gets past `pcall` and stops the program. Fix the `pcall` line.',
            starter: `local function risky()
  error("it broke", 0)
end

local ok, err = pcall(risky())
print(ok, err)`,
            expect: 'false\tit broke',
            must: [[/pcall\s*\(\s*risky\s*\)/, 'Hand `pcall` the function itself: `pcall(risky)`.']],
            nudge: '`risky()` runs straight away, before `pcall` has a chance to protect it.',
            hint: '`local ok, err = pcall(risky)`',
            sol: `local function risky()
  error("it broke", 0)
end

local ok, err = pcall(risky)
print(ok, err)` }
        ]
      },
      {
        id: 'lu8l2', title: 'Checking what comes in', blurb: 'type, nil and a message, and blaming the right line',
        steps: [
          { t: 'learn', h: 'type',
            md: '`type` names what kind of value something is. It’s how a function checks what it was given.',
            code: `print(type(1), type("1"), type(nil))
print(type({}), type(print), type(true))` },
          { t: 'learn', h: 'Whole or not',
            md: '`math.type` says whether a number is whole, an `integer`, or a `float`, and gives `nil` for anything that isn’t a number. It arrived in Lua 5.3.',
            code: `print(math.type(3), math.type(3.0), math.type("3"))` },
          { t: 'learn', h: 'nil, and a message',
            md: 'When something goes wrong in an ordinary way, such as a word where a number should be, Lua’s own functions usually return `nil` and a message, rather than raise an error. Yours can do the same. The caller decides what to do.',
            code: `local function readAge(text)
  local n = tonumber(text)
  if not n then return nil, "not a number" end
  return n
end

print(readAge("31"))
print(readAge("old"))` },
          { t: 'learn', h: 'Blaming the right line',
            md: 'A `2` after the message blames the line that called the function, not the line with `error` on it. When the mistake is in what was passed in, that’s the line to look at.\n\nHere the call is kept in `a` before it’s returned, because a call written straight after `return` leaves no line behind to blame.',
            code: `local function area(w, h)
  if type(w) ~= "number" then
    error("the width must be a number", 2)
  end
  return w * h
end

print(pcall(function ()
  local a = area("wide", 3)
  return a
end))` },
          { t: 'choice', q: 'In `error("bad width", 2)`, what does the `2` do?',
            opts: ['It blames the line that called the function', 'It raises the error twice', 'It waits two seconds first', 'It makes the error a warning'], a: 0,
            why: 'Level 1, the usual, points at the `error` line. Level 2 points one step back, at whoever called the function.' },
          { t: 'code', q: 'Write `readAge`, which returns the age as a number, or `nil` and a message: `not a number`, or `too old` for anything over 150. Print each answer, or the message.',
            starter: `local function readAge(text)
end

for _, t in ipairs({"31", "old", "200"}) do
  local age, err = readAge(t)
  print(age or err)
end`,
            expect: '31\nnot a number\ntoo old',
            must: [[/return\s+nil\s*,/, 'Return `nil` and a message when it goes wrong.']],
            mustNot: [[/\berror\s*\(/, 'Return `nil` and a message this time, rather than raising an error.']],
            nudge: 'Two checks, each with its own `return nil, "…"`, then `return n`.',
            hint: '`local n = tonumber(text)`, `if not n then return nil, "not a number" end`, `if n > 150 then return nil, "too old" end`, `return n`.',
            sol: `local function readAge(text)
  local n = tonumber(text)
  if not n then return nil, "not a number" end
  if n > 150 then return nil, "too old" end
  return n
end

for _, t in ipairs({"31", "old", "200"}) do
  local age, err = readAge(t)
  print(age or err)
end` },
          { t: 'code', q: 'Write `describe`, which says what kind of value it was given: `a whole number`, `a decimal`, `some text`, or `something else`.',
            starter: `local function describe(v)
end

print(describe(3))
print(describe(2.5))
print(describe("hi"))
print(describe({}))`,
            expect: 'a whole number\na decimal\nsome text\nsomething else',
            must: [[/math\.type\s*\(/, 'Tell whole numbers from decimals with `math.type`.'], [/type\s*\(\s*v\s*\)/, 'Check for text with `type(v)`.']],
            nudge: '`math.type(v)` is `"integer"`, `"float"` or `nil`.',
            hint: '`local m = math.type(v)`, `if m == "integer" then return "a whole number" elseif m == "float" then return "a decimal" elseif type(v) == "string" then return "some text" end`, `return "something else"`.',
            sol: `local function describe(v)
  local m = math.type(v)
  if m == "integer" then return "a whole number" end
  if m == "float" then return "a decimal" end
  if type(v) == "string" then return "some text" end
  return "something else"
end

print(describe(3))
print(describe(2.5))
print(describe("hi"))
print(describe({}))` }
        ]
      },
      {
        id: 'lu8l3', title: 'Build: a careful bank', blurb: 'Three stages: deposits that check, withdrawals that refuse, and transfers', build: true,
        steps: [
          { t: 'learn', h: 'Money that can’t go wrong',
            md: 'A bank can’t let a deposit of minus five through, or pay out money that isn’t there. This build raises an error for each mistake, and catches it with `pcall` where the program can carry on.\n\nThe errors use level `0`, because their messages are for people. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write `newAccount`, which returns a table with an `owner` and a `balance` of 0, and `deposit`, which raises `a deposit must be a positive number` for anything that isn’t a number above 0. Print the balance and what `pcall` says about a deposit of minus 5.',
            starter: '',
            expect: '50\tfalse\ta deposit must be a positive number',
            must: [[/local\s+function\s+deposit\s*\(/, 'Write `local function deposit(acct, amount)`.'], [/type\s*\(\s*amount\s*\)/, 'Check the amount is a number with `type(amount)`.'], [/pcall\s*\(\s*deposit/, 'Try the bad deposit with `pcall(deposit, …)`.']],
            nudge: 'Check both: `type(amount) ~= "number" or amount <= 0`. Only then add it.',
            hint: '`if type(amount) ~= "number" or amount <= 0 then error("a deposit must be a positive number", 0) end`. Then deposit 50 for Ann, and `local ok, err = pcall(deposit, ann, -5)`, and `print(ann.balance, ok, err)`.',
            sol: LUA_ACCT1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `withdraw`, which raises `not enough money` when the amount is more than the balance. Write `try`, which runs a function with `pcall`, prints `Refused: ` and the message if it failed, and returns whether it worked. Try withdrawing 80, then 20, and print the balance.',
            starter: LUA_ACCT1 + `\n`,
            expect: '50\tfalse\ta deposit must be a positive number\nRefused: not enough money\n30',
            must: [[/local\s+function\s+withdraw\s*\(/, 'Write `local function withdraw(acct, amount)`.'], [/local\s+function\s+try\s*\(\s*\w+\s*,\s*\.\.\.\s*\)/, 'Write `local function try(f, ...)`, passing the values on.']],
            nudge: '`pcall(f, ...)` hands `try`’s extra values straight on to `f`.',
            hint: 'In `try`: `local ok, err = pcall(f, ...)`, `if not ok then print("Refused: " .. err) end`, `return ok`. Then `try(withdraw, ann, 80)`, `try(withdraw, ann, 20)` and `print(ann.balance)`.',
            sol: LUA_ACCT2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `transfer`, which uses `try` to withdraw from one account and deposit in another, and returns whether it worked. Make Bo an account, try transferring 10, then 99, from Ann to Bo, and print both balances.',
            starter: LUA_ACCT2 + `\n`,
            expect: '50\tfalse\ta deposit must be a positive number\nRefused: not enough money\n30\nRefused: not enough money\ntrue\tfalse\n20\t10',
            must: [[/local\s+function\s+transfer\s*\(/, 'Write `local function transfer(from, to, amount)`.'], [/try\s*\(\s*function/, 'Hand `try` a function that does both steps.']],
            nudge: 'If the withdrawal fails, the deposit never happens, because the error stops the function there.',
            hint: '`return try(function () withdraw(from, amount) deposit(to, amount) end)`. Then `local bo = newAccount("Bo")`, `print(transfer(ann, bo, 10), transfer(ann, bo, 99))` and `print(ann.balance, bo.balance)`.',
            sol: LUA_ACCT3,
            why: 'That completes Level 2. Patterns for text, tables that share and copy, functions that remember, and errors you raise and catch on purpose. Level 3 brings metatables, objects, coroutines and a game to finish.' }
        ]
      }
    ]
  }
);
