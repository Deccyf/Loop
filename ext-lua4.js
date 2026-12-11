/* Lua, Level 4 (units lu13 to lu16): text in depth, algorithms, tables that guard themselves, and the machinery of a game.
   The same rules as Levels 1 to 3. Nothing random is printed. */
var LUA_TPL1 = `local function fill(template, values)
  return (template:gsub("{(%w+)}", values))
end

print(fill("Hello, {name}!", { name = "Ann" }))
print(fill("{a} + {b}", { a = 1, b = 2 }))
`;
var LUA_TPL2 = `local function fill(template, values)
  return (template:gsub("{(%w+)}", function (key)
    local v = values[key]
    if v == nil then return "?" end
    return tostring(v)
  end))
end

print(fill("Hello, {name}!", { name = "Ann" }))
print(fill("{a} + {b}", { a = 1, b = 2 }))
print(fill("Dear {title} {name}", { name = "Bo" }))
`;
var LUA_TPL3 = `local filters = {
  upper = string.upper,
  lower = string.lower,
  title = function (s)
    return s:sub(1, 1):upper() .. s:sub(2):lower()
  end,
}

local function fill(template, values)
  return (template:gsub("{(%w+)|?(%w*)}", function (key, f)
    local v = values[key]
    if v == nil then return "?" end
    v = tostring(v)
    if filters[f] then v = filters[f](v) end
    return v
  end))
end

print(fill("Hello, {name}!", { name = "Ann" }))
print(fill("{a} + {b}", { a = 1, b = 2 }))
print(fill("Dear {title} {name}", { name = "Bo" }))
print(fill("{name|upper} from {town|title}",
  { name = "ann", town = "rIPON" }))
`;
var LUA_MAZE0 = `local maze = {
  "S.#.",
  "..#.",
  "#...",
  "##.E",
}
`;
var LUA_MAZE1 = LUA_MAZE0 + `
local function find(g, ch)
  for r, row in ipairs(g) do
    local c = row:find(ch, 1, true)
    if c then return r, c end
  end
end

print(find(maze, "S"))
print(find(maze, "E"))
`;
var LUA_MAZE2 = LUA_MAZE1 + `
local function open(g, r, c)
  local row = g[r]
  if not row or c < 1 or c > #row then return false end
  return row:sub(c, c) ~= "#"
end

local function neighbours(g, r, c)
  local out = {}
  for _, d in ipairs({ {-1, 0}, {1, 0}, {0, -1}, {0, 1} }) do
    local nr, nc = r + d[1], c + d[2]
    if open(g, nr, nc) then table.insert(out, { nr, nc }) end
  end
  return out
end

print(#neighbours(maze, 1, 1), #neighbours(maze, 3, 3))
`;
var LUA_MAZE3 = LUA_MAZE2 + `
local function shortest(g)
  local sr, sc = find(g, "S")
  local er, ec = find(g, "E")
  local queue, head = { { sr, sc, 0 } }, 1
  local seen = { [sr .. "," .. sc] = true }
  while head <= #queue do
    local r, c, d = table.unpack(queue[head])
    head = head + 1
    if r == er and c == ec then return d end
    for _, n in ipairs(neighbours(g, r, c)) do
      local key = n[1] .. "," .. n[2]
      if not seen[key] then
        seen[key] = true
        table.insert(queue, { n[1], n[2], d + 1 })
      end
    end
  end
  return nil
end

print(shortest(maze))
print(shortest({ "S#", "#E" }) or "no way")
`;
var LUA_REC1 = `local function record(fields)
  local known = {}
  for _, f in ipairs(fields) do known[f] = true end
  return function (values)
    local r = {}
    for k, v in pairs(values) do
      if not known[k] then error("no field " .. k, 0) end
      r[k] = v
    end
    return r
  end
end

local Point = record({ "x", "y" })
local p = Point({ x = 1, y = 2 })
print(p.x, p.y)
print(pcall(Point, { x = 1, z = 3 }))
`;
var LUA_REC2 = `local function record(fields)
  local known = {}
  for _, f in ipairs(fields) do known[f] = true end
  local mt = {
    __index = function (t, k)
      if not known[k] then error("no field " .. k, 0) end
      return nil
    end,
    __newindex = function (t, k, v)
      if not known[k] then error("no field " .. k, 0) end
      rawset(t, k, v)
    end,
  }
  return function (values)
    local r = setmetatable({}, mt)
    for k, v in pairs(values) do r[k] = v end
    return r
  end
end

local Point = record({ "x", "y" })
local p = Point({ x = 1, y = 2 })
print(p.x, p.y)
print(pcall(Point, { x = 1, z = 3 }))
print(pcall(function () return p.z end))
p.x = 10
print(p.x)
`;
var LUA_REC3 = `local function record(name, fields)
  local known = {}
  for _, f in ipairs(fields) do known[f] = true end
  local mt = {
    __index = function (t, k)
      if not known[k] then error("no field " .. k, 0) end
      return nil
    end,
    __newindex = function (t, k, v)
      if not known[k] then error("no field " .. k, 0) end
      rawset(t, k, v)
    end,
    __tostring = function (t)
      local parts = {}
      for _, f in ipairs(fields) do
        table.insert(parts, f .. "=" .. tostring(rawget(t, f)))
      end
      return name .. "{" .. table.concat(parts, ", ") .. "}"
    end,
  }
  return function (values)
    local r = setmetatable({}, mt)
    for k, v in pairs(values) do r[k] = v end
    return r
  end
end

local Point = record("Point", { "x", "y" })
local p = Point({ x = 1, y = 2 })
print(p.x, p.y)
print(pcall(Point, { x = 1, z = 3 }))
print(pcall(function () return p.z end))
p.x = 10
print(p.x)
print(p)
print(record("Pet", { "name", "age" })({ name = "Rex" }))
`;
var LUA_ENG1 = `local entities = {
  { name = "ball", pos = { x = 2, y = 0 }, vel = { x = 3, y = 1 } },
  { name = "rock", pos = { x = 5, y = 5 } },
}

local function move(list)
  for _, e in ipairs(list) do
    if e.pos and e.vel then
      e.pos.x = e.pos.x + e.vel.x
      e.pos.y = e.pos.y + e.vel.y
    end
  end
end

move(entities)
for _, e in ipairs(entities) do
  print(e.name, e.pos.x, e.pos.y)
end
`;
var LUA_ENG2 = `local WIDTH = 10

local entities = {
  { name = "ball", pos = { x = 2, y = 0 }, vel = { x = 3, y = 1 } },
  { name = "rock", pos = { x = 5, y = 5 } },
  { name = "bird", pos = { x = 8, y = 2 }, vel = { x = 4, y = 0 } },
}

local function move(list)
  for _, e in ipairs(list) do
    if e.pos and e.vel then
      e.pos.x = (e.pos.x + e.vel.x) % WIDTH
      e.pos.y = e.pos.y + e.vel.y
    end
  end
end

for tick = 1, 2 do
  move(entities)
end
for _, e in ipairs(entities) do
  print(e.name, e.pos.x, e.pos.y)
end
`;
var LUA_ENG3 = `local WIDTH = 10

local entities = {
  { name = "ball", pos = { x = 2, y = 0 }, vel = { x = 3, y = 1 } },
  { name = "rock", pos = { x = 5, y = 5 } },
  { name = "bird", pos = { x = 8, y = 2 }, vel = { x = 4, y = 0 },
    hp = 3 },
}
local lava = { x = 6, y = 2 }

local function move(list)
  for _, e in ipairs(list) do
    if e.pos and e.vel then
      e.pos.x = (e.pos.x + e.vel.x) % WIDTH
      e.pos.y = e.pos.y + e.vel.y
    end
  end
end

local function burn(list, tick)
  for _, e in ipairs(list) do
    if e.hp and e.pos.x == lava.x and e.pos.y == lava.y then
      e.hp = e.hp - 2
      print("tick " .. tick .. ": " .. e.name .. " burns, hp " .. e.hp)
    end
  end
end

local systems = { move, burn }
for tick = 1, 2 do
  for _, system in ipairs(systems) do
    system(entities, tick)
  end
end
for _, e in ipairs(entities) do
  print(e.name, e.pos.x, e.pos.y)
end
`;

COURSE_LUA.units.push(
  {
    id: 'lu13', title: 'Text in depth',
    lessons: [
      {
        id: 'lu13l1', title: 'Bytes and letters', blurb: 'Characters as numbers, shifting letters, and text beyond English',
        steps: [
          { t: 'learn', h: 'Characters are numbers',
            md: 'Every character is stored as a number. `byte` gives a character’s number, and `string.char` turns numbers back into text. `A` is 65 and `a` is 97, so the letters of the alphabet are numbers in a row.',
            code: `print(("A"):byte(), ("a"):byte())
print(("abc"):byte(1, -1))
print(string.char(72, 105))` },
          { t: 'learn', h: 'Shifting a letter',
            md: 'Because letters are numbers in a row, moving a letter along the alphabet is a sum. Taking 97 away makes `a` nought, and `% 26` wraps `z` round to `a`. That’s one of the simplest and best-known codes there is: Julius Caesar’s.',
            code: `local function shift(c, n)
  local b = c:byte() - 97
  return string.char((b + n) % 26 + 97)
end

print(shift("a", 3), shift("z", 1))` },
          { t: 'learn', h: 'Beyond English',
            md: 'Lua’s strings are bytes, and letters outside English take two or more bytes each. So `#` counts bytes, not letters. The `utf8` library counts and walks through real letters.',
            code: `local word = "café"
print(#word, utf8.len(word))
local letters = {}
for _, code in utf8.codes(word) do
  table.insert(letters, utf8.char(code))
end
print(table.concat(letters, "-"))` },
          { t: 'choice', q: 'What does this print?', code: `print(("Hi"):byte(2))`,
            opts: ['105', '72', '2', 'i'], a: 0,
            why: 'The 2nd character is `i`, whose number is 105.' },
          { t: 'code', q: 'Shift every letter of `word` along the alphabet by `n`, wrapping round after `z`, and print the result.',
            starter: `local word = "hal"
local n = 1
`,
            expect: 'ibm',
            vary: { name: 'n', cases: [['13', 'uny']] },
            must: [[/gsub\s*\(|byte\s*\(/, 'Work on each letter, with `gsub` and a function, or with `byte`.'], [/%\s*26/, 'Wrap round with `% 26`.']],
            nudge: '`word:gsub("%a", function (c) … end)` calls the function for each letter.',
            hint: '`print((word:gsub("%a", function (c) return string.char((c:byte() - 97 + n) % 26 + 97) end)))`',
            sol: `local word = "hal"
local n = 1
print((word:gsub("%a", function (c)
  return string.char((c:byte() - 97 + n) % 26 + 97)
end)))` },
          { t: 'code', q: 'Print each word with how many letters it has, as `café 4`.',
            starter: `local words = { "tea", "café", "naïve" }
`,
            expect: 'tea 3\ncafé 4\nnaïve 5',
            must: [[/utf8\.len\s*\(/, 'Count real letters with `utf8.len`.']],
            nudge: '`#` would count bytes, and get two of these wrong.',
            hint: '`for _, w in ipairs(words) do print(w .. " " .. utf8.len(w)) end`',
            sol: `local words = { "tea", "café", "naïve" }
for _, w in ipairs(words) do
  print(w .. " " .. utf8.len(w))
end` }
        ]
      },
      {
        id: 'lu13l2', title: 'Patterns, further', blurb: 'Sets, shortest matches, balanced brackets and whole words',
        steps: [
          { t: 'learn', h: 'Sets of characters',
            md: 'Square brackets make a set: `[aeiou]` is any vowel, and `[%w_]` any letter, digit or underscore. A `^` first makes it “anything but”: `[^,]+` is a run of anything but commas, which pulls apart a line of comma-separated values.',
            code: `for field in ("Ann,31,York"):gmatch("[^,]+") do
  print(field)
end
print((("banana"):gsub("[aeiou]", "*")))` },
          { t: 'learn', h: 'Longest or shortest',
            md: '`*` takes as much as it can, and `-` takes as little as it can. Between angle brackets, `.*` runs to the last one, and `.-` stops at the first.',
            code: `local s = "<b>bold</b>"
print(s:match("<(.*)>"))
print(s:match("<(.-)>"))` },
          { t: 'learn', h: 'Balanced brackets',
            md: '`%b()` matches an opening bracket, everything up to its own closing bracket, and that bracket, with any pairs inside counted properly. Any two characters can be used: `%b{}` for curly ones.',
            code: `print(("f(a(b)c) d"):match("%b()"))
print(("x = {1, {2}} y"):match("%b{}"))` },
          { t: 'learn', h: 'Whole words',
            md: '`%f[%w]` is a frontier: the edge where something that isn’t a letter or digit turns into one. Around a word, it matches the word only on its own, not inside another.',
            code: `local s = "cat concat cats cat"
print(s:gsub("%f[%w]cat%f[%W]", "dog"))` },
          { t: 'learn', h: 'A table as the replacement',
            md: 'Give `gsub` a table, and each capture is looked up in it. A capture that isn’t in the table is left as it was.',
            code: `local s = "$a and $b and $c"
print((s:gsub("%$(%w+)", { a = "tea", b = "cake" })))` },
          { t: 'choice', q: 'Which pattern takes the shortest run of anything?',
            opts: ['`.-`', '`.*`', '`.+`', '`.?`'], a: 0,
            why: '`-` takes as little as it can. `*` and `+` take as much as they can, and `?` takes one or none.' },
          { t: 'code', q: 'Pull the fields out of `line` with `gmatch`, and print them joined with ` | `.',
            starter: `local line = "Ann,31,York"
`,
            expect: 'Ann | 31 | York',
            vary: { name: 'line', cases: [['"a,b"', 'a | b']] },
            must: [[/gmatch\s*\(\s*"\[\^,\]/, 'Use `gmatch("[^,]+")`.']],
            nudge: 'Collect the fields in a list, then join it with `table.concat`.',
            hint: '`local fields = {}`, `for f in line:gmatch("[^,]+") do table.insert(fields, f) end`, `print(table.concat(fields, " | "))`.',
            sol: `local line = "Ann,31,York"
local fields = {}
for f in line:gmatch("[^,]+") do
  table.insert(fields, f)
end
print(table.concat(fields, " | "))` },
          { t: 'code', q: 'Change `he` to `she`, but only where it’s a whole word, and print the result.',
            starter: `local s = "he said the hero helped"
`,
            expect: 'she said the hero helped',
            vary: { name: 's', cases: [['"he and he"', 'she and she']] },
            must: [[/%f\[/, 'Use a frontier, `%f[%w]`, at each end.']],
            nudge: 'Wrap `he` in `%f[%w]` and `%f[%W]`. `gsub` gives two answers, so keep only the first.',
            hint: '`print((s:gsub("%f[%w]he%f[%W]", "she")))`',
            sol: `local s = "he said the hero helped"
print((s:gsub("%f[%w]he%f[%W]", "she")))` }
        ]
      },
      {
        id: 'lu13l3', title: 'Build: a template filler', blurb: 'Three stages: fill from a table, a mark for what’s missing, and filters', build: true,
        steps: [
          { t: 'learn', h: 'Letters that write themselves',
            md: 'Emails, receipts and web pages are often made from a template with gaps, such as `Hello, {name}!`, and a table of values to fill them. This build writes the filler.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write `fill`, which swaps each `{key}` in a template for that key’s value in a table, using `gsub` with the table. Fill the two templates in the hint.',
            starter: '',
            expect: 'Hello, Ann!\n1 + 2',
            must: [[/local\s+function\s+fill\s*\(/, 'Write `local function fill(template, values)`.'], [/gsub\s*\(\s*"\{\(%w\+\)\}"\s*,\s*values\s*\)/, 'Use `gsub("{(%w+)}", values)`.']],
            nudge: 'The capture is the key, and `gsub` looks it up in the table for you.',
            hint: '`return (template:gsub("{(%w+)}", values))`. Then `print(fill("Hello, {name}!", { name = "Ann" }))` and `print(fill("{a} + {b}", { a = 1, b = 2 }))`.',
            sol: LUA_TPL1 },
          { t: 'code', carry: true, q: 'Stage 2. A key with no value is left as `{title}`, which looks broken. Change `fill` to use a function, which gives `?` for a missing key. Fill `Dear {title} {name}` with only a name.',
            starter: LUA_TPL1 + `\n`,
            expect: 'Hello, Ann!\n1 + 2\nDear ? Bo',
            must: [[/gsub\s*\(\s*"\{\(%w\+\)\}"\s*,\s*function/, 'Give `gsub` a function in place of the table.'], [/"\?"/, 'Return `"?"` for a missing key.']],
            nudge: 'The function gets the key. Look it up yourself, and decide what to give back.',
            hint: '`function (key) local v = values[key] if v == nil then return "?" end return tostring(v) end`',
            sol: LUA_TPL2 },
          { t: 'code', carry: true, q: 'Stage 3. Allow a filter after a bar, as in `{name|upper}`. Keep a table of filters, `upper`, `lower` and `title`, and run the value through one if it’s named. Fill the last template in the hint.',
            starter: LUA_TPL2 + `\n`,
            expect: 'Hello, Ann!\n1 + 2\nDear ? Bo\nANN from Ripon',
            must: [[/\|\?\(%w\*\)/, 'Make the filter optional in the pattern: `"{(%w+)|?(%w*)}"`.'], [/filters\s*=\s*\{/, 'Keep the filters in a table.']],
            nudge: 'The pattern now has two captures: the key, and the filter, which may be empty.',
            hint: 'Pattern `"{(%w+)|?(%w*)}"`, function `(key, f)`. After turning the value into text: `if filters[f] then v = filters[f](v) end`. Then fill `"{name|upper} from {town|title}"` with `{ name = "ann", town = "rIPON" }`.',
            sol: LUA_TPL3,
            why: 'One pattern finds every gap, and a function decides what goes in each. Adding a filter is one more line in the table.' }
        ]
      }
    ]
  },
  {
    id: 'lu14', title: 'Algorithms',
    lessons: [
      {
        id: 'lu14l1', title: 'Recursion', blurb: 'Functions that call themselves, for problems inside problems',
        steps: [
          { t: 'learn', h: 'A function that calls itself',
            md: 'A recursive function solves a problem by solving a smaller copy of it. It needs a case small enough to answer straight away, or it never stops.',
            code: `local function fact(n)
  if n <= 1 then return 1 end
  return n * fact(n - 1)
end

print(fact(5), fact(10))` },
          { t: 'learn', h: 'Lists inside lists',
            md: 'Recursion suits data that contains more of itself. To add up numbers in nested lists, add numbers as they are, and add up any list by calling the same function on it.',
            code: `local function total(t)
  local sum = 0
  for _, v in ipairs(t) do
    if type(v) == "table" then
      sum = sum + total(v)
    else
      sum = sum + v
    end
  end
  return sum
end

print(total({ 1, { 2, 3 }, { 4, { 5 } } }))` },
          { t: 'learn', h: 'No way out', oops: true,
            md: 'With no case that stops it, a function calls itself until Lua runs out of room to keep track, and stops with a stack overflow.',
            code: `local function down(n)
  return 1 + down(n + 1)
end

print(down(1))` },
          { t: 'choice', q: 'What must every recursive function have?',
            opts: ['A case it can answer without calling itself', 'A loop inside it', 'A table to keep its answers', 'Exactly one parameter'], a: 0,
            why: 'The simple case is where the calls stop, and the answers start coming back.' },
          { t: 'code', q: 'Write `flatten`, which takes a list that may hold lists, and returns one flat list of every number, in order.',
            starter: `local function flatten(t)
end

print(table.concat(flatten({ 1, { 2, { 3, 4 } }, 5 }), " "))`,
            expect: '1 2 3 4 5',
            must: [[/flatten\s*\(\s*v\s*\)|flatten\s*\(\s*\w+\s*\)/, 'Call `flatten` on the lists inside.'], [/type\s*\(/, 'Tell lists from numbers with `type`.']],
            nudge: 'For a list inside, flatten it, then add each of its items to your result.',
            hint: '`local out = {}`, `for _, v in ipairs(t) do if type(v) == "table" then for _, x in ipairs(flatten(v)) do table.insert(out, x) end else table.insert(out, v) end end`, `return out`.',
            sol: `local function flatten(t)
  local out = {}
  for _, v in ipairs(t) do
    if type(v) == "table" then
      for _, x in ipairs(flatten(v)) do
        table.insert(out, x)
      end
    else
      table.insert(out, v)
    end
  end
  return out
end

print(table.concat(flatten({ 1, { 2, { 3, 4 } }, 5 }), " "))` },
          { t: 'code', q: 'Write `power`, which works out `b` to the power `e` by recursion, for a whole `e` of 0 or more. Don’t use `^`.',
            starter: `local function power(b, e)
end

print(power(2, 10), power(5, 0), power(3, 3))`,
            expect: '1024\t1\t27',
            must: [[/power\s*\(\s*\w+\s*,\s*\w+\s*-\s*1\s*\)/, 'Call `power` with `e - 1`.']],
            mustNot: [[/\^/, 'Do it with multiplying, not `^`.']],
            nudge: 'Anything to the power 0 is 1. Otherwise it’s `b` times `b` to the power one less.',
            hint: '`if e == 0 then return 1 end return b * power(b, e - 1)`',
            sol: `local function power(b, e)
  if e == 0 then return 1 end
  return b * power(b, e - 1)
end

print(power(2, 10), power(5, 0), power(3, 3))` }
        ]
      },
      {
        id: 'lu14l2', title: 'Searching and sorting', blurb: 'Binary search, and a sort written by hand',
        steps: [
          { t: 'learn', h: 'Binary search',
            md: 'In a sorted list, look at the middle. If it’s too small, the answer is in the top half, and if too big, the bottom half. Each look halves what’s left, so even a thousand items take ten looks at most.',
            code: `local function find(list, x)
  local lo, hi, looks = 1, #list, 0
  while lo <= hi do
    looks = looks + 1
    local mid = (lo + hi) // 2
    if list[mid] == x then return mid, looks end
    if list[mid] < x then lo = mid + 1 else hi = mid - 1 end
  end
  return nil, looks
end

local nums = {}
for i = 1, 1000 do nums[i] = i * 3 end
print(find(nums, 600))
print(find(nums, 601))` },
          { t: 'learn', h: 'Insertion sort',
            md: 'Insertion sort takes each item in turn, and slides it left past every bigger item before it. It’s slow on long lists, but simple, and quick on lists that are nearly in order already.',
            code: `local function isort(t)
  for i = 2, #t do
    local v, j = t[i], i - 1
    while j >= 1 and t[j] > v do
      t[j + 1] = t[j]
      j = j - 1
    end
    t[j + 1] = v
  end
  return t
end

print(table.concat(isort({ 5, 2, 9, 1, 7 }), " "))` },
          { t: 'choice', q: 'At most, how many looks does binary search need to find a number in a sorted list of 1,000?',
            opts: ['10', '500', '1,000', '100'], a: 0,
            why: 'Each look halves what’s left: 1,000, 500, 250 and so on, down to 1 in about ten halvings.' },
          { t: 'code', q: 'Write `bsearch`, which returns the position of `x` in a sorted list, or `nil` if it isn’t there. Use binary search.',
            starter: `local function bsearch(list, x)
end

local names = { "Ann", "Bo", "Cy", "Di", "Ed" }
print(bsearch(names, "Di"))
print(bsearch(names, "Al"))`,
            expect: '4\nnil',
            must: [[/\/\/\s*2/, 'Find the middle with `(lo + hi) // 2`.'], [/while/, 'Keep halving in a `while` loop.']],
            nudge: 'Strings compare with `<` too, in alphabetical order.',
            hint: '`local lo, hi = 1, #list`, `while lo <= hi do local mid = (lo + hi) // 2 if list[mid] == x then return mid end if list[mid] < x then lo = mid + 1 else hi = mid - 1 end end`, `return nil`.',
            sol: `local function bsearch(list, x)
  local lo, hi = 1, #list
  while lo <= hi do
    local mid = (lo + hi) // 2
    if list[mid] == x then return mid end
    if list[mid] < x then lo = mid + 1 else hi = mid - 1 end
  end
  return nil
end

local names = { "Ann", "Bo", "Cy", "Di", "Ed" }
print(bsearch(names, "Di"))
print(bsearch(names, "Al"))` },
          { t: 'code', q: 'Change the insertion sort so that it puts the biggest first, and counts how many times it moves an item. Print the list, then the count.',
            starter: `local moves = 0
local function isort(t)
  for i = 2, #t do
    local v, j = t[i], i - 1
    while j >= 1 and t[j] > v do
      t[j + 1] = t[j]
      j = j - 1
    end
    t[j + 1] = v
  end
  return t
end

print(table.concat(isort({ 5, 2, 9, 1, 7 }), " "))`,
            expect: '9 7 5 2 1\n5',
            must: [[/t\s*\[\s*j\s*\]\s*<\s*v/, 'Compare the other way: `t[j] < v`.'], [/moves\s*=\s*moves\s*\+\s*1/, 'Count each move with `moves = moves + 1`.']],
            nudge: 'An item moves each time the `while` loop runs.',
            hint: 'Change the test to `t[j] < v`, add `moves = moves + 1` inside the `while`, and print `moves` at the end.',
            sol: `local moves = 0
local function isort(t)
  for i = 2, #t do
    local v, j = t[i], i - 1
    while j >= 1 and t[j] < v do
      t[j + 1] = t[j]
      j = j - 1
      moves = moves + 1
    end
    t[j + 1] = v
  end
  return t
end

print(table.concat(isort({ 5, 2, 9, 1, 7 }), " "))
print(moves)` }
        ]
      },
      {
        id: 'lu14l3', title: 'Build: a way through a maze', blurb: 'Three stages: find the start, find the ways out of a square, and the shortest path', build: true,
        steps: [
          { t: 'learn', h: 'Every step, in order',
            md: 'To find the shortest way through a maze, try every square one step from the start, then every square two steps away, and so on, like a ripple. The first time the ripple reaches the end, that’s the shortest path. It’s called breadth-first search, and games use it to move characters.\n\nThe maze is a list of strings: `S` is the start, `E` the end, and `#` a wall. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write `find`, which takes a maze and a character, and returns the row and column where it is. Print where `S` and `E` are.',
            starter: LUA_MAZE0,
            expect: '1\t1\n4\t4',
            must: [[/local\s+function\s+find\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Write `local function find(g, ch)`.'], [/:find\s*\([^)]*true\s*\)|string\.find\s*\([^)]*true\s*\)/, 'Look in each row with `row:find(ch, 1, true)`, which treats the character as plain text.']],
            nudge: 'Go through the rows with `ipairs`. `row:find` gives the column, or `nil`.',
            hint: '`for r, row in ipairs(g) do local c = row:find(ch, 1, true) if c then return r, c end end`',
            sol: LUA_MAZE1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `open`, which says whether a square is inside the maze and not a wall, and `neighbours`, which returns a list of `{ row, col }` for the open squares next to one: up, down, left and right. Print how many the start has, and how many `(3, 3)` has.',
            starter: LUA_MAZE1 + `\n`,
            expect: '1\t1\n4\t4\n2\t3',
            must: [[/local\s+function\s+open\s*\(/, 'Write `local function open(g, r, c)`.'], [/local\s+function\s+neighbours\s*\(/, 'Write `local function neighbours(g, r, c)`.'], [/sub\s*\(\s*c\s*,\s*c\s*\)/, 'Read one square with `row:sub(c, c)`.']],
            nudge: 'Outside the maze, `g[r]` is `nil`, or the column is past the end of the row.',
            hint: 'In `open`: `local row = g[r] if not row or c < 1 or c > #row then return false end return row:sub(c, c) ~= "#"`. In `neighbours`, try each of `{-1, 0}, {1, 0}, {0, -1}, {0, 1}`.',
            sol: LUA_MAZE2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `shortest`, which returns the fewest steps from `S` to `E`, or `nil` if there’s no way. Use a queue of `{ row, col, steps }`, and a table of squares already seen. Try it on the maze, and on one with no way through.',
            starter: LUA_MAZE2 + `\n`,
            expect: '1\t1\n4\t4\n2\t3\n6\nno way',
            must: [[/local\s+function\s+shortest\s*\(/, 'Write `local function shortest(g)`.'], [/seen/, 'Keep a table of squares already seen.'], [/head\s*=\s*head\s*\+\s*1|table\.remove\s*\(\s*queue\s*,\s*1\s*\)/, 'Take squares from the front of the queue.']],
            nudge: 'Take the next square from the front of the queue. If it’s the end, return its steps. Otherwise add each neighbour not yet seen, with one more step.',
            hint: 'Start with `local queue, head = { { sr, sc, 0 } }, 1` and `seen = { [sr .. "," .. sc] = true }`. Loop `while head <= #queue do`, taking `queue[head]` and moving `head` on.',
            sol: LUA_MAZE3,
            why: 'Because the queue goes out a step at a time, the first time it reaches `E` is always by a shortest path. Changing it to a stack would find a path, but not always the shortest.' }
        ]
      }
    ]
  },
  {
    id: 'lu15', title: 'Tables that guard themselves',
    lessons: [
      {
        id: 'lu15l1', title: 'Watching writes', blurb: '__newindex, read-only tables, and rawset',
        steps: [
          { t: 'learn', h: '__newindex',
            md: '`__newindex` is called when a value is set for a key the table doesn’t have yet. It decides what happens. `rawset` stores the value without asking the metatable again.',
            code: `local t = setmetatable({}, {
  __newindex = function (tbl, k, v)
    print("new key " .. k)
    rawset(tbl, k, v)
  end,
})
t.a = 1
t.b = 2
t.a = 3
print(t.a, t.b)` },
          { t: 'learn', h: 'A read-only table',
            md: 'Keep the real data in a second table, and give the outside world an empty one whose metatable reads from the real one, and refuses every write. Because the outside table stays empty, every write goes through `__newindex`.',
            code: `local function readonly(real)
  return setmetatable({}, {
    __index = real,
    __newindex = function ()
      error("this table is read-only", 2)
    end,
  })
end

local days = readonly({ "Mon", "Tue" })
print(days[1])
print(pcall(function () days[1] = "Sun" end))` },
          { t: 'choice', q: 'When is `__newindex` called?',
            opts: ['When a value is set for a key the table doesn’t have', 'Every time any value is set in the table', 'When a key the table doesn’t have is read', 'Once, when the table is first made'], a: 0,
            why: 'Setting a key that’s already there changes it directly, without asking. That’s why a proxy keeps its own table empty.' },
          { t: 'code', q: 'Write `readonly`, which returns a table that reads from `real` but refuses to be changed. Print the size, then what `pcall` says about trying to change it.',
            starter: `local function readonly(real)
end

local config = readonly({ size = 14 })
print(config.size)
local ok = pcall(function () config.size = 20 end)
print(ok, config.size)`,
            expect: '14\nfalse\t14',
            must: [[/__newindex\s*=/, 'Refuse writes with `__newindex`.'], [/__index\s*=\s*real/, 'Read from the real table with `__index = real`.']],
            nudge: 'Return an empty table with a metatable: `__index` for reading, `__newindex` raising an error.',
            hint: '`return setmetatable({}, { __index = real, __newindex = function () error("read-only", 2) end })`',
            sol: `local function readonly(real)
  return setmetatable({}, {
    __index = real,
    __newindex = function ()
      error("read-only", 2)
    end,
  })
end

local config = readonly({ size = 14 })
print(config.size)
local ok = pcall(function () config.size = 20 end)
print(ok, config.size)` },
          { t: 'code', q: 'Write `tracked`, which returns a table and a function. Every write to the table is counted, including changes to a key that’s already set, and the function returns the count.',
            starter: `local function tracked()
end

local t, count = tracked()
t.a = 1
t.b = 2
t.a = 3
print(t.a, count())`,
            expect: '3\t3',
            must: [[/__newindex\s*=/, 'Count writes with `__newindex`.'], [/__index\s*=/, 'Read through `__index`.']],
            nudge: 'Keep the data in a separate table, so the one you hand out stays empty and every write is noticed.',
            hint: '`local data, n = {}, 0`, return `setmetatable({}, { __index = data, __newindex = function (_, k, v) n = n + 1 data[k] = v end })` and `function () return n end`.',
            sol: `local function tracked()
  local data, n = {}, 0
  local t = setmetatable({}, {
    __index = data,
    __newindex = function (_, k, v)
      n = n + 1
      data[k] = v
    end,
  })
  return t, function () return n end
end

local t, count = tracked()
t.a = 1
t.b = 2
t.a = 3
print(t.a, count())` }
        ]
      },
      {
        id: 'lu15l2', title: 'Smarter tables', blurb: '__call to make things, __concat, and chains of defaults',
        steps: [
          { t: 'learn', h: 'Calling a class',
            md: 'With `__call` on a class’s own metatable, the class can be called like a function to make an object: `Point(1, 2)` in place of `Point.new(1, 2)`.',
            code: `local Point = {}
Point.__index = Point
setmetatable(Point, {
  __call = function (cls, x, y)
    return setmetatable({ x = x, y = y }, cls)
  end,
})

function Point:sum() return self.x + self.y end

local p = Point(3, 4)
print(p:sum())` },
          { t: 'learn', h: '__concat and __unm',
            md: '`__concat` decides what `..` does, and `__unm` what a minus sign in front does.',
            code: `local V = {}
V.__unm = function (v) return setmetatable({ n = -v.n }, V) end
V.__concat = function (a, b)
  local x = type(a) == "table" and a.n or a
  local y = type(b) == "table" and b.n or b
  return x .. "|" .. y
end

local v = setmetatable({ n = 5 }, V)
print((-v).n)
print(v .. "end", "start" .. v)` },
          { t: 'learn', h: 'Chains of defaults',
            md: 'A table’s `__index` can point at a table that has its own `__index`. Lua follows the chain until it finds the key, or runs out. Settings often work this way: yours, then the theme’s, then the app’s.',
            code: `local app = { colour = "grey", size = 12 }
local theme = setmetatable({ colour = "blue" }, { __index = app })
local mine = setmetatable({ size = 16 }, { __index = theme })
print(mine.colour, mine.size, theme.size)` },
          { t: 'choice', q: 'In the chain above, where does `mine.colour` come from?',
            opts: ['`theme`', '`app`', '`mine`', 'Nowhere: it’s `nil`'], a: 0,
            why: '`mine` doesn’t have it, so its `__index`, `theme`, is asked, and `theme` has `blue`.' },
          { t: 'code', q: 'Make `Money` callable, so `Money(150)` makes an amount in pence. Give it a `__tostring` that shows `£1.50`, and an `__add`.',
            starter: `local Money = {}
Money.__index = Money

local a = Money(150)
print(a)
print(a + Money(75))`,
            expect: '£1.50\n£2.25',
            must: [[/__call\s*=/, 'Make it callable with `__call` on `Money`’s own metatable.'], [/__tostring\s*=|Money\.__tostring/, 'Give it a `__tostring`.'], [/__add\s*=|Money\.__add/, 'Give it an `__add`.']],
            nudge: '`string.format("£%d.%02d", p // 100, p % 100)` shows pence as pounds.',
            hint: '`setmetatable(Money, { __call = function (cls, p) return setmetatable({ p = p }, cls) end })`, then `Money.__tostring = function (m) return string.format("£%d.%02d", m.p // 100, m.p % 100) end` and `Money.__add = function (a, b) return Money(a.p + b.p) end`.',
            sol: `local Money = {}
Money.__index = Money
setmetatable(Money, {
  __call = function (cls, p)
    return setmetatable({ p = p }, cls)
  end,
})
Money.__tostring = function (m)
  return string.format("£%d.%02d", m.p // 100, m.p % 100)
end
Money.__add = function (a, b)
  return Money(a.p + b.p)
end

local a = Money(150)
print(a)
print(a + Money(75))` },
          { t: 'code', q: 'Make `mine` a table with its own `size`, falling back to `theme`, which falls back to `app`. Print its colour, size and font.',
            starter: `local app = { colour = "grey", size = 12, font = "serif" }
local theme = { colour = "blue" }
local mine = { size = 16 }
`,
            expect: 'blue\t16\tserif',
            must: [[/setmetatable\s*\(\s*theme\s*,\s*\{\s*__index\s*=\s*app\s*\}\s*\)/, 'Make `theme` fall back to `app`.'], [/setmetatable\s*\(\s*mine\s*,\s*\{\s*__index\s*=\s*theme\s*\}\s*\)/, 'Make `mine` fall back to `theme`.']],
            nudge: 'Two `setmetatable` calls, then one `print`.',
            hint: '`setmetatable(theme, { __index = app })`, `setmetatable(mine, { __index = theme })`, `print(mine.colour, mine.size, mine.font)`.',
            sol: `local app = { colour = "grey", size = 12, font = "serif" }
local theme = { colour = "blue" }
local mine = { size = 16 }
setmetatable(theme, { __index = app })
setmetatable(mine, { __index = theme })
print(mine.colour, mine.size, mine.font)` }
        ]
      },
      {
        id: 'lu15l3', title: 'Build: a strict record', blurb: 'Three stages: only known fields, mistakes caught on reading and writing, and a clear way to print', build: true,
        steps: [
          { t: 'learn', h: 'Catching misspelt fields',
            md: 'Lua lets you set any key on any table, so `p.colr = "red"` is quietly stored, and `p.color` quietly gives `nil`. This build makes records that know their fields, and raise an error for any other.\n\n`record` takes a list of field names, and returns a function that makes records. Its errors use level `0`, so each message is just the problem, the same wherever the mistake was made. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write `record`, which takes a list of field names and returns a maker. The maker copies values into a new table, and raises `no field ` and the name for any it doesn’t know. Make a point, then try one with a `z`.',
            starter: '',
            expect: '1\t2\nfalse\tno field z',
            must: [[/local\s+function\s+record\s*\(/, 'Write `local function record(fields)`.'], [/return\s+function/, 'Return the maker: `return function (values)`.'], [/error\s*\(/, 'Raise an error for a field it doesn’t know.']],
            nudge: 'Turn the list of names into a lookup table first, so `known[k]` says whether a field is allowed.',
            hint: '`local known = {} for _, f in ipairs(fields) do known[f] = true end`, then `return function (values) local r = {} for k, v in pairs(values) do if not known[k] then error("no field " .. k, 0) end r[k] = v end return r end`.',
            sol: LUA_REC1 },
          { t: 'code', carry: true, q: 'Stage 2. Give each record a metatable whose `__index` and `__newindex` raise the same error for an unknown field. Reading `p.z` should fail, and setting `p.x` should still work.',
            starter: LUA_REC1 + `\n`,
            expect: '1\t2\nfalse\tno field z\nfalse\tno field z\n10',
            must: [[/__index\s*=\s*function/, 'Check reads with an `__index` function.'], [/__newindex\s*=\s*function/, 'Check writes with a `__newindex` function.'], [/rawset\s*\(/, 'Store an allowed field with `rawset`.']],
            nudge: 'Build the record empty, with the metatable, then set each value through it, so `__newindex` checks every one.',
            hint: '`__index = function (t, k) if not known[k] then error("no field " .. k, 0) end return nil end`, and `__newindex = function (t, k, v) if not known[k] then error("no field " .. k, 0) end rawset(t, k, v) end`.',
            sol: LUA_REC2 },
          { t: 'code', carry: true, q: 'Stage 3. Give `record` a name as its first value, and records a `__tostring` that shows `Point{x=10, y=2}`, with the fields in the order they were listed. A field with no value shows `nil`.',
            starter: LUA_REC2 + `\n`,
            expect: '1\t2\nfalse\tno field z\nfalse\tno field z\n10\nPoint{x=10, y=2}\nPet{name=Rex, age=nil}',
            must: [[/__tostring\s*=/, 'Add a `__tostring`.'], [/rawget\s*\(/, 'Read each field with `rawget`, so a missing one doesn’t raise an error.']],
            nudge: 'Go through `fields`, the list, not the record, so the order is the one given.',
            hint: '`__tostring = function (t) local parts = {} for _, f in ipairs(fields) do table.insert(parts, f .. "=" .. tostring(rawget(t, f))) end return name .. "{" .. table.concat(parts, ", ") .. "}" end`',
            sol: LUA_REC3,
            why: 'A misspelt field is now an error that names it, straight away, not a `nil` that turns up somewhere else much later.' }
        ]
      }
    ]
  },
  {
    id: 'lu16', title: 'Game machinery',
    lessons: [
      {
        id: 'lu16l1', title: 'State machines', blurb: 'A table of states, and what each one does with each event',
        steps: [
          { t: 'learn', h: 'States in a table',
            md: 'Many things in a game are in one state at a time: a door is open, closed or locked. A state machine keeps the current state, and a table says what each event does in each state.',
            code: `local door = {
  closed = { open = "opened", lock = "locked" },
  opened = { close = "closed" },
  locked = { unlock = "closed" },
}

local state = "closed"
for _, event in ipairs({ "lock", "open", "unlock", "open" }) do
  local nextState = door[state][event]
  if nextState then
    state = nextState
    print(event .. " -> " .. state)
  else
    print("can't " .. event .. " while " .. state)
  end
end` },
          { t: 'learn', h: 'Doing something on the way',
            md: 'Each entry can be a function instead, which does something and returns the next state. A `nil` from the table means the event is ignored in that state.',
            code: `local light = {
  red = { go = function () print("Go!") return "green" end },
  green = { slow = function () print("Careful") return "amber" end },
  amber = { stop = function () print("Stop") return "red" end },
}

local state = "red"
for _, e in ipairs({ "go", "stop", "slow", "stop" }) do
  local f = light[state][e]
  if f then state = f() end
end
print(state)` },
          { t: 'choice', q: 'In the door machine, what happens to `open` while the door is `locked`?',
            opts: ['It’s refused, and the state stays locked', 'The door opens', 'The program stops with an error', 'The door unlocks first'], a: 0,
            why: '`locked` has no entry for `open`, so the lookup gives `nil`, and nothing changes.' },
          { t: 'code', q: 'Write a turnstile. Locked: `coin` unlocks it and prints `Unlocked`, `push` prints `Pay first`. Unlocked: `push` locks it and prints `Through`, `coin` prints `Thanks!`. Run the events.',
            starter: `local events = { "push", "coin", "coin", "push", "push" }
local state = "locked"
`,
            expect: 'Pay first\nUnlocked\nThanks!\nThrough\nPay first',
            must: [[/locked\s*=\s*\{/, 'Make a table entry for the `locked` state.'], [/unlocked\s*=\s*\{/, 'Make a table entry for the `unlocked` state.']],
            nudge: 'Each state’s table has a function for each event, which prints and returns the next state.',
            hint: '`local machine = { locked = { coin = function () print("Unlocked") return "unlocked" end, push = function () print("Pay first") return "locked" end }, unlocked = { … } }`, then `for _, e in ipairs(events) do state = machine[state][e]() end`.',
            sol: `local events = { "push", "coin", "coin", "push", "push" }
local state = "locked"

local machine = {
  locked = {
    coin = function () print("Unlocked") return "unlocked" end,
    push = function () print("Pay first") return "locked" end,
  },
  unlocked = {
    coin = function () print("Thanks!") return "unlocked" end,
    push = function () print("Through") return "locked" end,
  },
}

for _, e in ipairs(events) do
  state = machine[state][e]()
end` },
          { t: 'code', q: 'Add a `broken` state to the door. A `kick` breaks a closed door, and only `fix` makes a broken door closed again. Print the final state after the events.',
            starter: `local door = {
  closed = { open = "opened", lock = "locked" },
  opened = { close = "closed" },
  locked = { unlock = "closed" },
}

local state = "closed"
for _, event in ipairs({ "kick", "open", "fix", "open" }) do
  state = door[state][event] or state
end
print(state)`,
            expect: 'opened',
            must: [[/broken\s*=\s*\{\s*fix\s*=\s*"closed"\s*\}/, 'Add `broken = { fix = "closed" }`.'], [/kick\s*=\s*"broken"/, 'Let `kick` break a closed door: `kick = "broken"`.']],
            nudge: 'Two changes to the table, and none to the loop.',
            hint: 'Give `closed` a `kick = "broken"`, and add `broken = { fix = "closed" }`.',
            sol: `local door = {
  closed = { open = "opened", lock = "locked", kick = "broken" },
  opened = { close = "closed" },
  locked = { unlock = "closed" },
  broken = { fix = "closed" },
}

local state = "closed"
for _, event in ipairs({ "kick", "open", "fix", "open" }) do
  state = door[state][event] or state
end
print(state)` }
        ]
      },
      {
        id: 'lu16l2', title: 'Timers with coroutines', blurb: 'wait inside a script, and many scripts on one clock',
        steps: [
          { t: 'learn', h: 'A wait that pauses',
            md: 'A game runs in ticks, many times a second. Inside a coroutine, `wait(n)` can simply yield `n` times, so the script carries on `n` ticks later, reading straight down like a story.',
            code: `local function wait(n)
  for _ = 1, n do coroutine.yield() end
end

local script = coroutine.create(function ()
  print("lights on")
  wait(2)
  print("doors open")
  wait(1)
  print("music starts")
end)

for tick = 1, 5 do
  print("tick " .. tick)
  coroutine.resume(script)
end` },
          { t: 'learn', h: 'Many scripts, one clock',
            md: 'A scheduler keeps a list of scripts, and resumes each live one once per tick. Finished ones are taken out, going backwards through the list so removing one doesn’t skip the next.',
            code: `local function wait(n)
  for _ = 1, n do coroutine.yield() end
end

local scripts = {}
local function start(f) table.insert(scripts, coroutine.create(f)) end

start(function () wait(1) print("A at tick 2") end)
start(function () wait(2) print("B at tick 3") end)

for tick = 1, 4 do
  for i = #scripts, 1, -1 do
    coroutine.resume(scripts[i])
    if coroutine.status(scripts[i]) == "dead" then
      table.remove(scripts, i)
    end
  end
end
print(#scripts)` },
          { t: 'choice', q: 'Why go backwards through the list when removing finished scripts?',
            opts: ['Removing one moves later ones down, so a forwards loop skips one', 'Lua lists can only shrink from the end, never the middle', 'The newest scripts must always run first', 'It’s quicker, because the end is nearer'], a: 0,
            why: 'Going backwards, the items that move down have already been dealt with.' },
          { t: 'code', q: 'Make a script that prints `on`, waits 2 ticks, prints `off` and waits 2 ticks again, for 3 rounds. Resume it 12 times.',
            starter: `local function wait(n)
  for _ = 1, n do coroutine.yield() end
end
`,
            expect: 'on\noff\non\noff\non\noff',
            must: [[/coroutine\.create\s*\(|coroutine\.wrap\s*\(/, 'Run the script as a coroutine.'], [/wait\s*\(\s*2\s*\)/, 'Wait with `wait(2)`.']],
            nudge: 'A `for` loop inside the script, 3 rounds of on, wait, off, wait. Outside, resume it 12 times.',
            hint: '`local blink = coroutine.create(function () for _ = 1, 3 do print("on") wait(2) print("off") wait(2) end end)`, then `for _ = 1, 12 do coroutine.resume(blink) end`.',
            sol: `local function wait(n)
  for _ = 1, n do coroutine.yield() end
end

local blink = coroutine.create(function ()
  for _ = 1, 3 do
    print("on")
    wait(2)
    print("off")
    wait(2)
  end
end)

for _ = 1, 12 do
  coroutine.resume(blink)
end` },
          { t: 'code', q: 'Write `after`, which takes a number of ticks and a function, and starts a script that waits, then calls it. Schedule three messages, and run 5 ticks, printing the tick number each time.',
            starter: `local function wait(n)
  for _ = 1, n do coroutine.yield() end
end

local scripts = {}

after(3, function () print("boom") end)
after(1, function () print("ready") end)
after(1, function () print("steady") end)
`,
            expect: 'tick 1\ntick 2\nready\nsteady\ntick 3\ntick 4\nboom\ntick 5',
            must: [[/function\s+after\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Write `local function after(n, f)`.'], [/coroutine\.create\s*\(/, 'Start a coroutine for each one.']],
            nudge: 'Write `after` above the three calls. Each tick, print the tick, then resume every script.',
            hint: '`local function after(n, f) table.insert(scripts, coroutine.create(function () wait(n) f() end)) end`. Then `for tick = 1, 5 do print("tick " .. tick) for _, s in ipairs(scripts) do coroutine.resume(s) end end`.',
            sol: `local function wait(n)
  for _ = 1, n do coroutine.yield() end
end

local scripts = {}

local function after(n, f)
  table.insert(scripts, coroutine.create(function ()
    wait(n)
    f()
  end))
end

after(3, function () print("boom") end)
after(1, function () print("ready") end)
after(1, function () print("steady") end)

for tick = 1, 5 do
  print("tick " .. tick)
  for _, s in ipairs(scripts) do
    coroutine.resume(s)
  end
end` }
        ]
      },
      {
        id: 'lu16l3', title: 'Build: a tiny engine', blurb: 'Three stages: things that move, a screen that wraps, and systems that run each tick', build: true,
        steps: [
          { t: 'learn', h: 'Entities and systems',
            md: 'Many game engines keep things simple: each thing in the game, an entity, is a table of parts, such as a position, a speed or health. Systems are functions that run every tick, each dealing with the entities that have the parts it cares about.\n\nThis build writes a tiny engine that way. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Make a list of two entities: a ball at `(2, 0)` moving by `(3, 1)` each tick, and a rock at `(5, 5)` with no speed. Write `move`, which moves every entity that has both a `pos` and a `vel`. Move once, and print each entity.',
            starter: '',
            expect: 'ball\t5\t1\nrock\t5\t5',
            must: [[/local\s+function\s+move\s*\(/, 'Write `local function move(list)`.'], [/e\.pos\s+and\s+e\.vel|\.vel\s+and\s+\w+\.pos/, 'Only move entities that have both parts.']],
            nudge: 'The rock has no `vel`, so `move` has to leave it alone.',
            hint: '`for _, e in ipairs(list) do if e.pos and e.vel then e.pos.x = e.pos.x + e.vel.x e.pos.y = e.pos.y + e.vel.y end end`',
            sol: LUA_ENG1 },
          { t: 'code', carry: true, q: 'Stage 2. The screen is 10 wide, so a thing that goes off the right comes back on the left. Add a bird at `(8, 2)` moving by `(4, 0)`, use `% WIDTH` for x, and run 2 ticks before printing.',
            starter: LUA_ENG1 + `\n`,
            expect: 'ball\t5\t1\nrock\t5\t5\nball\t8\t2\nrock\t5\t5\nbird\t6\t2',
            must: [[/%\s*WIDTH/, 'Wrap with `% WIDTH`.'], [/for\s+\w+\s*=\s*1\s*,\s*2\s+do/, 'Run 2 ticks with `for tick = 1, 2 do`.']],
            nudge: 'Write the new version below the first. A new `local` with the same name takes over from that line on.',
            hint: '`local WIDTH = 10`, `e.pos.x = (e.pos.x + e.vel.x) % WIDTH`, then `for tick = 1, 2 do move(entities) end`.',
            sol: LUA_ENG1 + `\n` + LUA_ENG2 },
          { t: 'code', carry: true, q: 'Stage 3. Give the bird 3 `hp`, and put lava at `(6, 2)`. Write `burn`, which takes 2 hp from anything with hp standing on the lava, and says so. Run both systems from a list, `{ move, burn }`, each tick.',
            starter: LUA_ENG1 + `\n` + LUA_ENG2 + `\n`,
            expect: 'ball\t5\t1\nrock\t5\t5\nball\t8\t2\nrock\t5\t5\nbird\t6\t2\ntick 2: bird burns, hp 1\nball\t8\t2\nrock\t5\t5\nbird\t6\t2',
            must: [[/local\s+function\s+burn\s*\(/, 'Write `local function burn(list, tick)`.'], [/systems\s*=\s*\{\s*move\s*,\s*burn\s*\}/, 'Keep the systems in a list: `{ move, burn }`.'], [/system\s*\(\s*entities\s*,\s*tick\s*\)|\w+\s*\(\s*entities\s*,\s*tick\s*\)/, 'Call each system with the entities and the tick.']],
            nudge: 'Each tick, call every function in `systems`. `burn` only looks at entities with `hp`.',
            hint: '`local function burn(list, tick) for _, e in ipairs(list) do if e.hp and e.pos.x == lava.x and e.pos.y == lava.y then e.hp = e.hp - 2 print("tick " .. tick .. ": " .. e.name .. " burns, hp " .. e.hp) end end end`',
            sol: LUA_ENG1 + `\n` + LUA_ENG2 + `\n` + LUA_ENG3,
            why: 'That completes Level 4. Text taken apart byte by byte, algorithms that search and sort, tables that guard themselves, and the parts real game engines are made of: state machines, timers and systems.' }
        ]
      }
    ]
  }
);
