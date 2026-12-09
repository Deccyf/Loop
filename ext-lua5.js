/* Lua, Level 5, Expert (units lu17 to lu20): data with a shape (sets, queues and a heap), iterators of your own (closures and the
   stateless kind, chains such as map, filter and take), doing less work (memoisation, table.concat, counting work rather than timing
   it), and code that lasts (assert, a test runner with pcall, error values as tables, nil and a message).
   The same rules as Levels 1 to 4. Nothing random is printed, and nothing that depends on time. \\n is Lua's own \n inside these strings. */
var LUA5_HEAP = `local function push(h, v)
  table.insert(h, v)
  local i = #h
  while i > 1 and h[i // 2] > h[i] do
    h[i], h[i // 2] = h[i // 2], h[i]
    i = i // 2
  end
end

local function pop(h)
  local top = h[1]
  h[1] = h[#h]
  h[#h] = nil
  local i = 1
  while true do
    local c = i * 2
    if c + 1 <= #h and h[c + 1] < h[c] then
      c = c + 1
    end
    if c > #h or h[i] <= h[c] then break end
    h[i], h[c] = h[c], h[i]
    i = c
  end
  return top
end
`;
var LUA5_QUEUE = `local q = { first = 1, last = 0 }

local function push(q, v)
  q.last = q.last + 1
  q[q.last] = v
end

local function pop(q)
  if q.first > q.last then return nil end
  local v = q[q.first]
  q[q.first] = nil
  q.first = q.first + 1
  return v
end
`;
var LUA5_KEYS = `local function keys(set)
  local out = {}
  for k in pairs(set) do table.insert(out, k) end
  table.sort(out)
  return out
end
`;
var LUA5_WR1 = `local count = 0
local function patient(name, urgency)
  count = count + 1
  return { name = name, urgency = urgency, n = count }
end

local function before(a, b)
  if a.urgency ~= b.urgency then
    return a.urgency < b.urgency
  end
  return a.n < b.n
end

local ann = patient("Ann", 3)
local bo = patient("Bo", 1)
local cy = patient("Cy", 3)
print(before(bo, ann), before(ann, cy), before(cy, ann))
`;
var LUA5_WR2 = LUA5_WR1 + `
local function push(h, p)
  table.insert(h, p)
  local i = #h
  while i > 1 and before(h[i], h[i // 2]) do
    h[i], h[i // 2] = h[i // 2], h[i]
    i = i // 2
  end
end

local function pop(h)
  local top = h[1]
  h[1] = h[#h]
  h[#h] = nil
  local i = 1
  while true do
    local c = i * 2
    if c + 1 <= #h and before(h[c + 1], h[c]) then
      c = c + 1
    end
    if c > #h or not before(h[c], h[i]) then break end
    h[i], h[c] = h[c], h[i]
    i = c
  end
  return top
end

local room = {}
push(room, ann)
push(room, bo)
push(room, cy)
push(room, patient("Di", 2))
while #room > 0 do print(pop(room).name) end
`;
var LUA5_WR3 = LUA5_WR2 + `
local events = {
  { "arrive", "Ed", 2 }, { "arrive", "Fay", 1 },
  { "call" }, { "arrive", "Gus", 2 },
  { "call" }, { "call" }, { "call" },
}
for _, e in ipairs(events) do
  if e[1] == "arrive" then
    push(room, patient(e[2], e[3]))
  elseif #room == 0 then
    print("No one waiting")
  else
    print("Calling " .. pop(room).name)
  end
end
`;
var LUA5_CHAIN = `local function each(t)
  local i = 0
  return function ()
    i = i + 1
    return t[i]
  end
end

local function map(f, it)
  return function ()
    local v = it()
    if v ~= nil then return f(v) end
  end
end

local function filter(keep, it)
  return function ()
    local v = it()
    while v ~= nil and not keep(v) do
      v = it()
    end
    return v
  end
end
`;
var LUA5_COUNT = `local function count()
  local i = 0
  return function ()
    i = i + 1
    return i
  end
end

local function take(n, it)
  return function ()
    if n <= 0 then return nil end
    n = n - 1
    return it()
  end
end
`;
var LUA5_LOG1 = `local LOG = [[
09:00 INFO start
09:02 WARN disk 80%
09:05 ERROR disk full
09:07 INFO retry
09:09 ERROR no space]]

local function entries(s)
  local nextLine = s:gmatch("[^\\n]+")
  return function ()
    local line = nextLine()
    if line == nil then return nil end
    local time, level, text =
      line:match("^(%S+) (%u+) (.*)$")
    return { time = time, level = level, text = text }
  end
end

for e in entries(LOG) do print(e.level, e.text) end
`;
var LUA5_LOG2 = LUA5_LOG1 + `
local function only(level, it)
  return function ()
    local e = it()
    while e and e.level ~= level do e = it() end
    return e
  end
end

for e in only("ERROR", entries(LOG)) do
  print(e.time .. " " .. e.text)
end
`;
var LUA5_LOG3 = LUA5_LOG2 + `
local counts = {}
for e in entries(LOG) do
  counts[e.level] = (counts[e.level] or 0) + 1
end
local levels = {}
for level in pairs(counts) do
  table.insert(levels, level)
end
table.sort(levels)
for _, level in ipairs(levels) do
  print(level, counts[level])
end
`;
var LUA5_WC1 = `local TEXT = "The cat sat. The cat ran! " ..
  "A dog sat, and the dog ran."

local function count(text)
  local counts = {}
  for w in text:lower():gmatch("%a+") do
    counts[w] = (counts[w] or 0) + 1
  end
  return counts
end

local counts = count(TEXT)
local different = 0
for _ in pairs(counts) do different = different + 1 end
print(counts.the, counts.cat, different)
`;
var LUA5_WC2 = LUA5_WC1 + `
local function top(counts, n)
  local words = {}
  for w in pairs(counts) do words[#words + 1] = w end
  table.sort(words, function (a, b)
    if counts[a] ~= counts[b] then
      return counts[a] > counts[b]
    end
    return a < b
  end)
  local out = {}
  for i = 1, n do out[i] = words[i] end
  return out
end

for _, w in ipairs(top(counts, 3)) do
  print(w, counts[w])
end
`;
var LUA5_WC3 = LUA5_WC2 + `
local function report(counts, n)
  local lines = {}
  for _, w in ipairs(top(counts, n)) do
    lines[#lines + 1] = w .. ": " .. string.rep("*", counts[w])
  end
  return table.concat(lines, "\\n")
end

print(report(counts, 3))
`;
var LUA5_RUNNER = `local passed, failed = 0, 0
local function test(name, fn)
  local ok, err = pcall(fn)
  if ok then
    passed = passed + 1
  else
    failed = failed + 1
    print("FAIL " .. name .. ": " .. tostring(err))
  end
end
`;
var LUA5_TR1 = `local results = { passed = 0, failed = 0 }

local function test(name, fn)
  local ok, err = pcall(fn)
  if ok then
    results.passed = results.passed + 1
  else
    results.failed = results.failed + 1
    print("FAIL " .. name .. ": " .. tostring(err))
  end
end

local function summary()
  print(results.passed .. " passed, " ..
    results.failed .. " failed")
end

test("sums", function () assert(1 + 1 == 2) end)
test("upper", function ()
  assert(("tea"):upper() == "TEA")
end)
summary()
`;
var LUA5_TR2 = LUA5_TR1 + `
local function eq(got, want)
  if got ~= want then
    error("expected " .. tostring(want) ..
      ", got " .. tostring(got), 0)
  end
end

test("length", function () eq(#"tea", 3) end)
test("sub", function ()
  eq(("tea"):sub(1, 2), "tea")
end)
summary()
`;
var LUA5_SLUG = `
local function slug(title)
  local s = title:lower():gsub("[^%w%s]", "")
  s = s:gsub("^%s+", ""):gsub("%s+$", "")
  return (s:gsub("%s+", "-"))
end
`;
var LUA5_TR3 = LUA5_TR2 + LUA5_SLUG + `
test("two words", function ()
  eq(slug("Hello World"), "hello-world")
end)
test("spaces and signs", function ()
  eq(slug("  Tea & Jam "), "tea-jam")
end)
test("empty", function () eq(slug(""), "") end)
summary()
`;

COURSE_LUA.units.push(
  {
    id: 'lu17', title: 'Data with a shape',
    lessons: [
      {
        id: 'lu17l1', title: 'Sets', blurb: 'A table of trues, for “is it in there?”',
        steps: [
          { t: 'learn', h: 'A table of trues',
            md: 'A set holds each thing once, and answers one question quickly: is this in it? In Lua it’s a table whose keys are the things, each set to `true`.\n\nHere a set remembers which words have been seen, so each one goes into the list once, in the order it first appeared.',
            code: `local words = { "tea", "jam", "tea", "milk", "jam" }
local seen, unique = {}, {}
for _, w in ipairs(words) do
  if not seen[w] then
    seen[w] = true
    table.insert(unique, w)
  end
end
print(table.concat(unique, " "))` },
          { t: 'learn', h: 'Is it in there?',
            md: 'Asking a list means going through it item by item. Asking a set takes one step, however big it is: `allergies[food]` is `true`, or it’s `nil`.',
            code: `local allergies = { nuts = true, eggs = true }
for _, food in ipairs({ "tea", "eggs", "jam" }) do
  if allergies[food] then
    print(food .. ": no thanks")
  else
    print(food .. ": yes please")
  end
end` },
          { t: 'learn', h: 'What two sets share',
            md: '`both` makes a new set of what two sets have in common. To print a set, collect its keys and sort them first: `pairs` doesn’t promise any order, so without sorting, the same set could print differently somewhere else.',
            code: LUA5_KEYS + `
local function both(a, b)
  local out = {}
  for k in pairs(a) do
    if b[k] then out[k] = true end
  end
  return out
end

local ann = { tea = true, jam = true, milk = true }
local bo = { jam = true, milk = true, eggs = true }
print(table.concat(keys(both(ann, bo)), " "))` },
          { t: 'choice', q: 'Why sort a set’s keys before printing them?',
            opts: ['`pairs` has no fixed order, so it could change', 'Sets can only ever hold sorted keys', '`print` refuses keys that aren’t sorted', 'Sorting is what removes the repeats'], a: 0,
            why: 'The order `pairs` visits keys in is up to Lua. Sorting makes the output the same every time, everywhere.' },
          { t: 'learn', h: 'Taking one out, and counting',
            md: 'Setting a key to `nil` takes it out of the set. `#` only counts a list’s numbered items, so for a set it says 0. Count a set with a loop instead.',
            code: `local set = { tea = true, jam = true, milk = true }
set.jam = nil
print(#set)
local n = 0
for _ in pairs(set) do n = n + 1 end
print(n)` },
          { t: 'code', q: 'Write `without(a, b)`, which gives a new set of everything in `a` that isn’t in `b`. Print what Ann has that Bo doesn’t, sorted.',
            starter: LUA5_KEYS + `
local ann = { tea = true, jam = true, milk = true, bread = true }
local bo = { jam = true, milk = true, eggs = true }
print(table.concat(keys(without(ann, bo)), " "))`,
            expect: 'bread tea',
            must: [[/local\s+function\s+without\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Write `local function without(a, b)`.'], [/pairs\s*\(\s*\w+\s*\)/, 'Go through `a` with `pairs`.']],
            nudge: 'Keep each key of `a` whose entry in `b` is `nil`.',
            hint: '`local out = {} for k in pairs(a) do if not b[k] then out[k] = true end end return out`',
            sol: LUA5_KEYS + `
local function without(a, b)
  local out = {}
  for k in pairs(a) do
    if not b[k] then out[k] = true end
  end
  return out
end

local ann = { tea = true, jam = true, milk = true, bread = true }
local bo = { jam = true, milk = true, eggs = true }
print(table.concat(keys(without(ann, bo)), " "))` }
        ]
      },
      {
        id: 'lu17l2', title: 'Queues and heaps', blurb: 'First come, first served, and most urgent first',
        steps: [
          { t: 'learn', h: 'A queue that doesn’t shift',
            md: '`table.remove(t, 1)` takes the first item, and moves every other item down one place, which is slow when the queue is long. Keeping two numbers instead, `first` and `last`, means nothing ever moves: new arrivals go after `last`, and the next to leave is at `first`.',
            code: LUA5_QUEUE + `
push(q, "Ann")
push(q, "Bo")
push(q, "Cy")
print(pop(q), pop(q))
push(q, "Di")
print(pop(q), pop(q), pop(q))` },
          { t: 'choice', q: 'Why keep `first` and `last`, rather than using `table.remove(q, 1)`?',
            opts: ['Removing the first item moves every other one down', '`table.remove` can’t take the first item', 'The numbers take less room than the items', 'A queue in Lua has to start at nought'], a: 0,
            why: 'With the two numbers, joining and leaving each take one step, however many are waiting.' },
          { t: 'learn', h: 'Most urgent first',
            md: 'A heap is a list kept in a special order, so that the smallest item is always first. The item at place `i` has its children at `i * 2` and `i * 2 + 1`, and is never bigger than either.\n\n`push` adds at the end, and swaps the new item up while it’s smaller than its parent. `pop` takes the first item, moves the last one to the front, and swaps it down while a child is smaller.',
            code: LUA5_HEAP + `
local h = {}
for _, v in ipairs({ 5, 2, 8, 1, 9 }) do push(h, v) end
print(pop(h), pop(h), pop(h), pop(h), pop(h))` },
          { t: 'choice', q: 'In a heap’s list, where are the children of item 3?',
            opts: ['Items 6 and 7', 'Items 4 and 5', 'Items 3 and 4', 'Items 1 and 2'], a: 0,
            why: 'The children of item `i` are at `i * 2` and `i * 2 + 1`. Item 3’s are 6 and 7, and its parent is item `3 // 2`, which is 1.' },
          { t: 'learn', h: 'Why it’s quick',
            md: 'Each swap moves an item one level of the tree, and a tree of a million items is only about 20 levels deep. So a push or a pop takes about 20 swaps, where keeping a whole list sorted would move up to a million items each time.\n\nThis counts the swaps for 1,000 items pushed in the worst order, largest first: fewer than 8 each.',
            code: `local swaps = 0
local function push(h, v)
  table.insert(h, v)
  local i = #h
  while i > 1 and h[i // 2] > h[i] do
    h[i], h[i // 2] = h[i // 2], h[i]
    i = i // 2
    swaps = swaps + 1
  end
end

local h = {}
for v = 1000, 1, -1 do push(h, v) end
print(#h, swaps)` },
          { t: 'code', q: 'Turn this into a heap that gives the biggest first: change the comparisons in `push` and `pop`, so that the numbers come out largest first.',
            starter: LUA5_HEAP + `
local h = {}
for _, v in ipairs({ 5, 2, 8, 1, 9 }) do push(h, v) end
print(pop(h), pop(h), pop(h), pop(h), pop(h))`,
            expect: '9\t8\t5\t2\t1',
            must: [[/h\s*\[\s*i\s*\/\/\s*2\s*\]\s*<\s*h\s*\[\s*i\s*\]|h\s*\[\s*i\s*\]\s*>\s*h\s*\[\s*i\s*\/\/\s*2\s*\]/, 'In `push`, swap up while the parent is smaller than the new item.'], [/h\s*\[\s*c\s*\+\s*1\s*\]\s*>\s*h\s*\[\s*c\s*\]|h\s*\[\s*c\s*\]\s*<\s*h\s*\[\s*c\s*\+\s*1\s*\]/, 'In `pop`, pick the bigger of the two children.']],
            nudge: 'There are three comparisons to turn round: one in `push`, and two in `pop`.',
            hint: '`h[i // 2] < h[i]` in `push`. In `pop`: `h[c + 1] > h[c]`, and stop when `h[i] >= h[c]`.',
            sol: LUA5_HEAP.replace('h[i // 2] > h[i]', 'h[i // 2] < h[i]').replace('h[c + 1] < h[c]', 'h[c + 1] > h[c]').replace('h[i] <= h[c]', 'h[i] >= h[c]') + `
local h = {}
for _, v in ipairs({ 5, 2, 8, 1, 9 }) do push(h, v) end
print(pop(h), pop(h), pop(h), pop(h), pop(h))` }
        ]
      },
      {
        id: 'lu17l3', title: 'Build: a waiting room', blurb: 'Three stages: who goes first, a heap of patients, and a day of arrivals', build: true,
        steps: [
          { t: 'learn', h: 'Urgent first, then in order',
            md: 'In a doctor’s waiting room, the most urgent patient is seen first, and patients who are equally urgent are seen in the order they arrived. A heap does exactly this, once it knows how to compare two patients.\n\nThis build has three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write `patient(name, urgency)`, which makes a record with a number `n` that goes up by one for each patient made. Then write `before(a, b)`: `a` goes first if its urgency is lower (1 is most urgent), or, when the urgencies match, if it arrived first. Print three comparisons as shown.',
            starter: `local ann = patient("Ann", 3)
local bo = patient("Bo", 1)
local cy = patient("Cy", 3)
print(before(bo, ann), before(ann, cy), before(cy, ann))`,
            expect: 'true\ttrue\tfalse',
            must: [[/local\s+function\s+before\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Write `local function before(a, b)`.'], [/\.n\s*[<>]/, 'When the urgencies match, compare the arrival numbers, `n`.']],
            nudge: 'Keep a counter outside `patient`, and add one to it each time.',
            hint: '`local count = 0` and `count = count + 1` inside `patient`. In `before`: `if a.urgency ~= b.urgency then return a.urgency < b.urgency end return a.n < b.n`.',
            sol: LUA5_WR1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `push` and `pop` for a heap of patients, as in the last lesson, with `before` doing the comparing. Put Ann, Bo, Cy and a new patient, Di with urgency 2, in the room, then call them all.',
            starter: LUA5_WR1 + `\n`,
            expect: 'true\ttrue\tfalse\nBo\nDi\nAnn\nCy',
            must: [[/while\s+i\s*>\s*1\s+and\s+before\s*\(/, 'In `push`, swap up while the new patient goes `before` their parent.'], [/before\s*\(\s*h\s*\[\s*c\s*\+\s*1\s*\]\s*,\s*h\s*\[\s*c\s*\]\s*\)/, 'In `pop`, pick the child that goes `before` the other.']],
            nudge: 'Wherever the number heap compared with `<`, the patient heap asks `before`.',
            hint: '`while i > 1 and before(h[i], h[i // 2]) do`. In `pop`: `if c + 1 <= #h and before(h[c + 1], h[c]) then c = c + 1 end`, and stop when `not before(h[c], h[i])`.',
            sol: LUA5_WR2 },
          { t: 'code', carry: true, q: 'Stage 3. Go through the day’s `events`, as listed in the code below. An `arrive` adds a patient, and a `call` prints `Calling` and the next name, or `No one waiting` when the room is empty.',
            starter: LUA5_WR2 + `
local events = {
  { "arrive", "Ed", 2 }, { "arrive", "Fay", 1 },
  { "call" }, { "arrive", "Gus", 2 },
  { "call" }, { "call" }, { "call" },
}
`,
            expect: 'true\ttrue\tfalse\nBo\nDi\nAnn\nCy\nCalling Fay\nCalling Ed\nCalling Gus\nNo one waiting',
            must: [[/for\s+_\s*,\s*\w+\s+in\s+ipairs\s*\(\s*events\s*\)/, 'Go through the events with `ipairs(events)`.'], [/#\s*room\s*(==|>|~=)\s*0/, 'Check `#room == 0` before calling anyone.']],
            nudge: '`e[1]` says what happened. For an arrival, `e[2]` is the name and `e[3]` the urgency.',
            hint: '`if e[1] == "arrive" then push(room, patient(e[2], e[3])) elseif #room == 0 then print("No one waiting") else print("Calling " .. pop(room).name) end`',
            sol: LUA5_WR3,
            why: 'Ed and Gus were equally urgent, and Ed came first, so Ed was called first. One comparison function decides the whole order, and the heap does the rest in a few swaps per patient.' }
        ]
      }
    ]
  },
  {
    id: 'lu18', title: 'Iterators of your own',
    lessons: [
      {
        id: 'lu18l1', title: 'Your own for loops', blurb: 'Functions that a for loop calls for the next value',
        steps: [
          { t: 'learn', h: 'What a for loop calls',
            md: '`for x in something do` calls a function again and again, and stops when it gives back `nil`. You can write that function yourself. Here `upto` returns a function that remembers `i`, a closure, and gives the next number each time it’s called.',
            code: `local function upto(n)
  local i = 0
  return function ()
    i = i + 1
    if i <= n then return i end
  end
end

for x in upto(3) do print(x) end` },
          { t: 'learn', h: 'Every other one',
            md: 'An iterator can walk a list any way you like. This one gives every other item, and stops when it runs past the end, because `t[i]` is then `nil`.',
            code: `local function everyOther(t)
  local i = -1
  return function ()
    i = i + 2
    return t[i]
  end
end

for v in everyOther({ "a", "b", "c", "d", "e" }) do
  print(v)
end` },
          { t: 'learn', h: 'The kind with no memory',
            md: 'A for loop can also take three things: a function, a value to pass it, and where to start. Each time round, it calls the function with the value and the last thing it gave. The function remembers nothing, which is how `ipairs` works.\n\nThis one goes through a list backwards.',
            code: `local function back(t, i)
  i = i - 1
  if i >= 1 then return i, t[i] end
end

local function reversed(t)
  return back, t, #t + 1
end

for i, v in reversed({ "x", "y", "z" }) do
  print(i, v)
end` },
          { t: 'choice', q: 'An iterator function gives back `nil`. What does the for loop do?',
            opts: ['Stops, and carries on after its `end`', 'Runs the body once more, with `nil`', 'Starts again from the very beginning', 'Stops the whole program with an error'], a: 0,
            why: '`nil` is the signal that there’s nothing more. That’s why an iterator never needs to say how many items there are.' },
          { t: 'learn', h: 'A table isn’t a function', oops: true,
            md: 'The thing after `in` has to give a function. A table doesn’t, so Lua stops. That’s what `ipairs` and `pairs` are for: they turn a table into something a for loop can call.',
            code: `local t = { "a", "b" }
for i, v in t do print(i, v) end` },
          { t: 'code', q: 'Write `chars(s)`, an iterator that gives each position in a string and the character there. Use it to print the characters of `Lua!` with their positions.',
            starter: `for i, ch in chars("Lua!") do
  print(i, ch)
end`,
            expect: '1\tL\n2\tu\n3\ta\n4\t!',
            must: [[/function\s+chars\s*\(\s*\w+\s*\)/, 'Write `local function chars(s)`.'], [/:sub\s*\(|string\.sub\s*\(/, 'Take each character with `s:sub(i, i)`.']],
            nudge: 'Like `upto`: keep a counter in a closure, and stop once it’s past `#s`.',
            hint: '`local i = 0 return function () i = i + 1 if i <= #s then return i, s:sub(i, i) end end`',
            sol: `local function chars(s)
  local i = 0
  return function ()
    i = i + 1
    if i <= #s then return i, s:sub(i, i) end
  end
end

for i, ch in chars("Lua!") do
  print(i, ch)
end` }
        ]
      },
      {
        id: 'lu18l2', title: 'Chains of iterators', blurb: 'map, filter and take, written by hand',
        steps: [
          { t: 'learn', h: 'An iterator around another',
            md: 'An iterator can take another iterator, and change what comes out of it. `map` asks the inner one for a value, and gives back `f` of it. Nothing is worked out until the loop asks.',
            code: LUA5_CHAIN + `
local function double(x) return x * 2 end
for v in map(double, each({ 1, 2, 3 })) do
  print(v)
end` },
          { t: 'learn', h: 'Keeping some',
            md: '`filter` keeps asking the inner iterator until it gets a value worth keeping, or `nil`. Chained, the two read from the inside out: take each number, keep the even ones, then square them.',
            code: LUA5_CHAIN + `
local function even(x) return x % 2 == 0 end
local function square(x) return x * x end
local nums = { 1, 2, 3, 4, 5, 6 }
for v in map(square, filter(even, each(nums))) do
  print(v)
end` },
          { t: 'learn', h: 'Endless, and still fine',
            md: '`count` never ends: it gives 1, 2, 3 and on for ever. That’s safe, because each number is only made when it’s asked for, and `take` stops asking after `n`.',
            code: LUA5_COUNT + `
for v in take(3, count()) do print(v) end` },
          { t: 'choice', q: 'Why can `take(3, count())` finish, when `count` never ends?',
            opts: ['Each number is only made when the loop asks for it', '`take` copies the first three numbers into a list', 'Lua stops every loop after a thousand turns', '`count` can tell when `take` has had enough'], a: 0,
            why: 'Iterators are lazy: they do one step of work per call. Stop calling, and no more work is done.' },
          { t: 'learn', h: 'Back to a list',
            md: 'At the end of a chain, a small function can collect what comes out into an ordinary list, ready for `table.concat` or `#`.',
            code: LUA5_CHAIN + LUA5_COUNT + `
local function collect(it)
  local out = {}
  for v in it do out[#out + 1] = v end
  return out
end

local function triple(x) return x * 3 end
print(table.concat(collect(take(4, map(triple, count()))), " "))` },
          { t: 'code', q: 'Chain `count`, `map`, `filter` and `take` to print the first four square numbers that are odd: 1, 9, 25 and 49, one to a line.',
            starter: LUA5_CHAIN + LUA5_COUNT + `
local function square(x) return x * x end
local function odd(x) return x % 2 == 1 end
`,
            expect: '1\n9\n25\n49',
            must: [[/take\s*\(\s*4\s*,/, 'Take 4 with `take(4, …)`.'], [/count\s*\(\s*\)/, 'Start from `count()`.'], [/filter\s*\(\s*odd\s*,/, 'Keep the odd ones with `filter(odd, …)`.'], [/map\s*\(\s*square\s*,/, 'Square them with `map(square, …)`.']],
            nudge: 'Read the chain from the inside out: count, square, keep the odd ones, take four.',
            hint: '`for v in take(4, filter(odd, map(square, count()))) do print(v) end`',
            sol: LUA5_CHAIN + LUA5_COUNT + `
local function square(x) return x * x end
local function odd(x) return x % 2 == 1 end

for v in take(4, filter(odd, map(square, count()))) do
  print(v)
end` }
        ]
      },
      {
        id: 'lu18l3', title: 'Build: reading a log', blurb: 'Three stages: lines into records, only the errors, and a count of each kind', build: true,
        steps: [
          { t: 'learn', h: 'A log, one line at a time',
            md: 'A program’s log is lines of text: a time, a level such as INFO or ERROR, and a message. Iterators suit it well: one turns lines into records, another picks out the ones you want, and a loop at the end does something with them.\n\nThis build has three stages, and your code carries over.' },
          { t: 'code', q: 'Stage 1. Write `entries(s)`, an iterator that goes through the lines of `LOG` with `s:gmatch("[^\\n]+")`, and gives a record for each, with its `time`, `level` and `text`, taken out with `line:match("^(%S+) (%u+) (.*)$")`. Print each level and text.',
            starter: `local LOG = [[
09:00 INFO start
09:02 WARN disk 80%
09:05 ERROR disk full
09:07 INFO retry
09:09 ERROR no space]]
`,
            expect: 'INFO\tstart\nWARN\tdisk 80%\nERROR\tdisk full\nINFO\tretry\nERROR\tno space',
            must: [[/local\s+function\s+entries\s*\(\s*\w+\s*\)/, 'Write `local function entries(s)`.'], [/gmatch\s*\(/, 'Split the lines with `gmatch`.'], [/:match\s*\(/, 'Take each line apart with `match`.']],
            nudge: '`gmatch` already gives an iterator over the lines. Wrap it in a function that turns each line into a record.',
            hint: '`local nextLine = s:gmatch("[^\\n]+") return function () local line = nextLine() if line == nil then return nil end local time, level, text = line:match("^(%S+) (%u+) (.*)$") return { time = time, level = level, text = text } end`',
            sol: LUA5_LOG1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `only(level, it)`, which wraps another iterator and gives only the records with that level. Print the time and text of each error.',
            starter: LUA5_LOG1 + `\n`,
            expect: 'INFO\tstart\nWARN\tdisk 80%\nERROR\tdisk full\nINFO\tretry\nERROR\tno space\n09:05 disk full\n09:09 no space',
            must: [[/local\s+function\s+only\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Write `local function only(level, it)`.'], [/only\s*\(\s*"ERROR"\s*,\s*entries\s*\(/, 'Loop over `only("ERROR", entries(LOG))`.']],
            nudge: 'Like `filter`: keep asking the inner iterator until a record has the right level, or there are none left.',
            hint: '`return function () local e = it() while e and e.level ~= level do e = it() end return e end`',
            sol: LUA5_LOG2 },
          { t: 'code', carry: true, q: 'Stage 3. Count the records of each level in a table, and print each level with its count, levels in alphabetical order.',
            starter: LUA5_LOG2 + `\n`,
            expect: 'INFO\tstart\nWARN\tdisk 80%\nERROR\tdisk full\nINFO\tretry\nERROR\tno space\n09:05 disk full\n09:09 no space\nERROR\t2\nINFO\t2\nWARN\t1',
            must: [[/table\.sort\s*\(/, 'Sort the levels with `table.sort`, so the order is always the same.'], [/or\s+0\s*\)\s*\+\s*1/, 'Count with `(counts[e.level] or 0) + 1`.']],
            nudge: 'Count into a table keyed by level, then collect its keys into a list and sort that.',
            hint: '`counts[e.level] = (counts[e.level] or 0) + 1` in a loop over `entries(LOG)`. Then put each key of `counts` in a list, `table.sort` it, and print each level with its count.',
            sol: LUA5_LOG3,
            why: 'Three small pieces: one reads, one picks, one counts. Each could be swapped for another, such as reading from a real file line by line, without touching the rest.' }
        ]
      }
    ]
  },
  {
    id: 'lu19', title: 'Doing less work',
    lessons: [
      {
        id: 'lu19l1', title: 'Remembering answers', blurb: 'Memoisation: a table of answers already worked out',
        steps: [
          { t: 'learn', h: 'The same sums, again and again',
            md: 'This `fib` adds the two numbers before, by asking itself for each. It’s right, and very slow: `fib(20)` asks for `fib(18)` twice, `fib(17)` three times, and so on, thousands of calls in all.\n\nCounting the calls shows the work, and gives the same number every time, unlike a stopwatch.',
            code: `local calls = 0
local function fib(n)
  calls = calls + 1
  if n <= 2 then return 1 end
  return fib(n - 1) + fib(n - 2)
end

print(fib(20), calls)` },
          { t: 'learn', h: 'Write it down',
            md: 'Keep each answer in a table the first time it’s worked out, and look there first. This is called memoisation. Now each `fib(n)` is worked out once.',
            code: `local calls = 0
local memo = {}
local function fib(n)
  calls = calls + 1
  if n <= 2 then return 1 end
  if memo[n] then return memo[n] end
  local v = fib(n - 1) + fib(n - 2)
  memo[n] = v
  return v
end

print(fib(20), calls)` },
          { t: 'choice', q: 'Why does remembering answers help `fib` so much?',
            opts: ['The same smaller answers are needed again and again', 'Tables make each sum quicker to work out', 'Lua runs remembered functions side by side', 'It stops the numbers growing too large'], a: 0,
            why: 'Without the table, `fib(20)` works out `fib(2)` thousands of times. With it, once.' },
          { t: 'learn', h: 'A memo for any function',
            md: '`memoise` wraps any function of one value. The wrapper keeps a table of answers by value, and only calls the real function for a value it hasn’t seen.',
            code: `local function memoise(f)
  local cache = {}
  return function (x)
    if cache[x] == nil then cache[x] = f(x) end
    return cache[x]
  end
end

local work = 0
local function slowSquare(x)
  work = work + 1
  return x * x
end

local square = memoise(slowSquare)
print(square(9), square(9), square(4), work)` },
          { t: 'learn', h: 'Only for the same answer',
            md: 'Memoising is only safe for a function that always gives the same answer for the same value, and does nothing else. A function that prints, or reads something that changes, would be skipped the second time, which is a bug.',
            code: `local function memoise(f)
  local cache = {}
  return function (x)
    if cache[x] == nil then cache[x] = f(x) end
    return cache[x]
  end
end

local greet = memoise(function (name)
  print("Hello, " .. name)
  return true
end)
greet("Ann")
greet("Ann")` },
          { t: 'code', q: 'Count the ways up a staircase of `n` steps, taking one or two at a time: `ways(n) = ways(n - 1) + ways(n - 2)`, and `ways(0)` and `ways(1)` are both 1. Remember the answers in a table, so that `ways(40)` is quick, and print it.',
            starter: `local function ways(n)
end

print(ways(40))`,
            expect: '165580141',
            must: [[/\[\s*n\s*\]\s*=/, 'Keep each answer in a table: `memo[n] = …`.'], [/ways\s*\(\s*n\s*-\s*1\s*\)/, 'Work it out from `ways(n - 1)` and `ways(n - 2)`.']],
            nudge: 'Without the table, `ways(40)` needs hundreds of millions of calls, and runs out of time.',
            hint: '`local memo = {}` above the function. Inside: `if n <= 1 then return 1 end if memo[n] then return memo[n] end local v = ways(n - 1) + ways(n - 2) memo[n] = v return v`.',
            sol: `local memo = {}
local function ways(n)
  if n <= 1 then return 1 end
  if memo[n] then return memo[n] end
  local v = ways(n - 1) + ways(n - 2)
  memo[n] = v
  return v
end

print(ways(40))` }
        ]
      },
      {
        id: 'lu19l2', title: 'Building text', blurb: 'table.concat, and why .. in a loop is slow',
        steps: [
          { t: 'learn', h: 'A new string every time',
            md: 'Lua’s strings never change. `s = s .. "x"` makes a whole new string, copying everything in `s` first. In a loop, the copying adds up: building 1,000 characters one at a time copies about half a million.',
            code: `local s, copied = "", 0
for i = 1, 1000 do
  s = s .. "x"
  copied = copied + #s
end
print(#s, copied)` },
          { t: 'learn', h: 'Collect, then join once',
            md: 'Put the pieces in a table, and join them once at the end with `table.concat`. Each piece is copied once, so 1,000 pieces cost 1,000 characters of copying.',
            code: `local parts = {}
for i = 1, 1000 do
  parts[#parts + 1] = "x"
end
local s = table.concat(parts)
print(#s)` },
          { t: 'learn', h: 'With something between',
            md: 'The second argument goes between the pieces. Numbers are joined as they are written.',
            code: `local row = {}
for i = 1, 5 do row[#row + 1] = i * i end
print(table.concat(row, ", "))` },
          { t: 'choice', q: 'You join 10,000 one-letter pieces with `..` in a loop. About how many characters get copied?',
            opts: ['About 50 million', 'About 10 thousand', 'About 20 thousand', 'None, as Lua adds in place'], a: 0,
            why: 'Each step copies the whole string so far: 1, then 2, up to 10,000. That adds up to about 10,000 times 10,000, halved.' },
          { t: 'learn', h: 'Strings and numbers only', oops: true,
            md: '`table.concat` only joins strings and numbers. A table inside the list stops it, and the message says which place it was in.',
            code: `print(table.concat({ "a", { "b" }, "c" }, " "))` },
          { t: 'code', q: 'Write `csv(rows)`, which turns a list of rows into text: each row’s items joined with commas, and the rows joined with new lines. Use `table.concat` for both, and no `..`.',
            starter: `local rows = {
  { "name", "score" },
  { "Ann", 42 },
  { "Bo", 37 },
}

print(csv(rows))`,
            expect: 'name,score\nAnn,42\nBo,37',
            must: [[/local\s+function\s+csv\s*\(\s*\w+\s*\)/, 'Write `local function csv(rows)`.'], [/table\.concat\s*\([^)]*,\s*","\s*\)/, 'Join each row with `table.concat(row, ",")`.'], [/table\.concat\s*\([^)]*,\s*"\\n"\s*\)/, 'Join the lines with `table.concat(lines, "\\n")`.']],
            mustNot: [[/\.\./, 'Join with `table.concat` rather than `..`.']],
            nudge: 'Make a list of lines first, one per row, then join the lines.',
            hint: '`local lines = {} for _, row in ipairs(rows) do lines[#lines + 1] = table.concat(row, ",") end return table.concat(lines, "\\n")`',
            sol: `local function csv(rows)
  local lines = {}
  for _, row in ipairs(rows) do
    lines[#lines + 1] = table.concat(row, ",")
  end
  return table.concat(lines, "\\n")
end

local rows = {
  { "name", "score" },
  { "Ann", 42 },
  { "Bo", 37 },
}

print(csv(rows))` }
        ]
      },
      {
        id: 'lu19l3', title: 'Build: a word counter', blurb: 'Three stages: counts, the top words, and a report', build: true,
        steps: [
          { t: 'learn', h: 'Counting words',
            md: 'Counting the words in a text is a classic job for a table: one pass through the words, one table of counts. The top words come from sorting the keys, and the report is built with `table.concat`.\n\nThis build has three stages, and your code carries over.' },
          { t: 'code', q: 'Stage 1. Write `count(text)`, which gives a table of how many times each word appears, in lower case, using `text:lower():gmatch("%a+")`. Print the counts for `the` and `cat`, and how many different words there are.',
            starter: `local TEXT = "The cat sat. The cat ran! " ..
  "A dog sat, and the dog ran."
`,
            expect: '3\t2\t7',
            must: [[/local\s+function\s+count\s*\(\s*\w+\s*\)/, 'Write `local function count(text)`.'], [/gmatch\s*\(\s*"%a\+"\s*\)/, 'Find the words with `gmatch("%a+")`.'], [/or\s+0\s*\)\s*\+\s*1/, 'Count with `(counts[w] or 0) + 1`.']],
            nudge: 'One loop over the words fills the table. Another, with `pairs`, counts its keys.',
            hint: '`for w in text:lower():gmatch("%a+") do counts[w] = (counts[w] or 0) + 1 end`. Then `for _ in pairs(counts) do different = different + 1 end`.',
            sol: LUA5_WC1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `top(counts, n)`, which gives the `n` most common words, most common first, and in alphabetical order where counts are equal. Print the top three with their counts.',
            starter: LUA5_WC1 + `\n`,
            expect: '3\t2\t7\nthe\t3\ncat\t2\ndog\t2',
            must: [[/local\s+function\s+top\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Write `local function top(counts, n)`.'], [/table\.sort\s*\(\s*\w+\s*,\s*function/, 'Sort the words with a function of your own.']],
            nudge: 'The sort function compares counts first, and only when they’re equal compares the words.',
            hint: '`table.sort(words, function (a, b) if counts[a] ~= counts[b] then return counts[a] > counts[b] end return a < b end)`, then copy the first `n` into a new list.',
            sol: LUA5_WC2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `report(counts, n)`, which builds one line for each of the top `n` words, such as `the: ***`, with a star for each time it appears, and joins the lines with `table.concat`. Print the report for the top three.',
            starter: LUA5_WC2 + `\n`,
            expect: '3\t2\t7\nthe\t3\ncat\t2\ndog\t2\nthe: ***\ncat: **\ndog: **',
            must: [[/local\s+function\s+report\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Write `local function report(counts, n)`.'], [/string\.rep\s*\(|:rep\s*\(/, 'Make the stars with `string.rep("*", counts[w])`.'], [/table\.concat\s*\(\s*\w+\s*,\s*"\\n"\s*\)/, 'Join the lines with `table.concat(lines, "\\n")`.']],
            nudge: 'Use `top` from stage 2, and collect a line for each word.',
            hint: '`for _, w in ipairs(top(counts, n)) do lines[#lines + 1] = w .. ": " .. string.rep("*", counts[w]) end return table.concat(lines, "\\n")`',
            sol: LUA5_WC3,
            why: 'One pass to count, one sort, and one join at the end. Each piece of text is copied once, however long the report grows.' }
        ]
      }
    ]
  },
  {
    id: 'lu20', title: 'Code that lasts',
    lessons: [
      {
        id: 'lu20l1', title: 'Tests', blurb: 'assert, and a runner that keeps going',
        steps: [
          { t: 'learn', h: 'assert',
            md: '`assert(test, message)` does nothing when the test is true. When it’s false, it stops with the message. It’s the smallest kind of test: a line that says what must be true.',
            code: `local function area(w, h) return w * h end

assert(area(2, 3) == 6, "2 by 3 should be 6")
assert(area(0, 5) == 0, "nothing by 5 should be 0")
print("area works")` },
          { t: 'learn', h: 'When one fails', oops: true,
            md: 'A false test stops everything, with the message you gave. That’s good for finding the problem, and bad for a list of tests: the ones after it never run.',
            code: `local function area(w, h) return w * h end

assert(area(2, 3) == 5, "2 by 3 should be 5")
print("area works")` },
          { t: 'learn', h: 'A runner that keeps going',
            md: '`pcall` runs a function and catches its error, so a failing test is counted and reported, and the next one still runs. That’s all a test runner is.',
            code: LUA5_RUNNER + `
local function area(w, h) return w * h end
test("small", function () assert(area(2, 3) == 6) end)
test("wrong", function ()
  assert(area(2, 2) == 5, "2 by 2 is not 5")
end)
test("zero", function () assert(area(0, 5) == 0) end)
print(passed .. " passed, " .. failed .. " failed")` },
          { t: 'choice', q: 'Why does the runner call each test inside `pcall`?',
            opts: ['So one failing test doesn’t stop the others', 'So that all the tests run faster', 'Because `assert` only works inside one', 'So the failures are hidden from view'], a: 0,
            why: '`pcall` catches the error. The runner counts it, says which test it was, and goes on to the next.' },
          { t: 'learn', h: 'Errors as tables',
            md: 'An error doesn’t have to be text. `error` can be given a table, with a `code` that other code can check without reading words, and `pcall` hands the same table back.',
            code: `local function pop(stack)
  if #stack == 0 then
    error({ code = "EMPTY", msg = "nothing to pop" })
  end
  return table.remove(stack)
end

local ok, err = pcall(pop, {})
print(ok, err.code, err.msg)` },
          { t: 'code', q: '`clamp` keeps a number between a lowest and a highest. Write four tests for it with `test`, each using `assert`: a number below the range, one inside it, one above it, and a range where lowest and highest are the same. Print the summary.',
            starter: LUA5_RUNNER + `
local function clamp(x, lo, hi)
  return math.max(lo, math.min(x, hi))
end
`,
            expect: '4 passed, 0 failed',
            must: [[/(test\s*\(\s*"[\s\S]*){4}/, 'Write four tests, each `test("a name", function () … end)`.'], [/(assert\s*\(\s*clamp\s*\([\s\S]*){4}/, 'Check `clamp` with `assert` in each test.'], [/passed\s*\.\.\s*" passed, "/, 'Print the summary from `passed` and `failed`.']],
            nudge: 'Below 1 to 10, 0 becomes 1. Inside, 5 stays 5. Above, 12 becomes 10. With 4 to 4, anything becomes 4.',
            hint: '`test("below", function () assert(clamp(0, 1, 10) == 1) end)`, and three more like it, then `print(passed .. " passed, " .. failed .. " failed")`.',
            sol: LUA5_RUNNER + `
local function clamp(x, lo, hi)
  return math.max(lo, math.min(x, hi))
end

test("below", function () assert(clamp(0, 1, 10) == 1) end)
test("inside", function () assert(clamp(5, 1, 10) == 5) end)
test("above", function () assert(clamp(12, 1, 10) == 10) end)
test("same", function () assert(clamp(9, 4, 4) == 4) end)
print(passed .. " passed, " .. failed .. " failed")` }
        ]
      },
      {
        id: 'lu20l2', title: 'Errors that help', blurb: 'Blaming the right line, errors that print well, and nil with a reason',
        steps: [
          { t: 'learn', h: 'Who made the mistake?',
            md: '`error("…")` names the line where `error` was called. But when a function refuses what it was given, the mistake is in the line that called it. `error("…", 2)` names that line instead: one level further out.\n\nHere the message points at line 8, in `room`, where `"3"` was passed.',
            code: `local function area(w, h)
  if type(w) ~= "number" then
    error("width must be a number", 2)
  end
  return w * h
end
local function room()
  local a = area("3", 4)
  return a
end

print(pcall(room))` },
          { t: 'learn', h: 'Straight to the caller', oops: true,
            md: 'Without `pcall`, the program stops, and the message points straight at the line to fix.',
            code: `local function area(w, h)
  if type(w) ~= "number" then
    error("width must be a number", 2)
  end
  return w * h
end

local size = area("3", 4)
print(size)` },
          { t: 'choice', q: 'Why give `error` a 2 as its second argument?',
            opts: ['It points at the caller’s line, where the mistake is', 'It makes the error twice as serious', 'It sends the error to the second handler', 'It hides the line number from the message'], a: 0,
            why: 'Level 1 is the function itself, and level 2 is whoever called it. The person reading the message wants the line they wrote.' },
          { t: 'learn', h: 'Errors that print well',
            md: 'An error table can have a metatable with `__tostring`, so that printing it, or turning it into text, gives a readable message, while code can still check its `code`.',
            code: `local Err = {}
Err.__tostring = function (e)
  return e.code .. ": " .. e.msg
end

local function fail(code, msg)
  error(setmetatable({ code = code, msg = msg }, Err))
end

local ok, e = pcall(fail, "EMPTY", "nothing to pop")
print(e)
print(e.code)` },
          { t: 'learn', h: 'nil, and a reason',
            md: 'Not every failure is a bug. When something can reasonably fail, such as reading a number someone typed, Lua’s own habit is to return `nil` and a message, as `io.open` does. Errors are kept for mistakes in the code.',
            code: `local function parseAge(s)
  local n = tonumber(s)
  if not n then return nil, "not a number: " .. s end
  if n < 0 then return nil, "too small: " .. s end
  return n
end

print(parseAge("42"))
print(parseAge("old"))
print(parseAge("-3"))` },
          { t: 'code', q: 'Write `withdraw(acc, amount)`. An amount of nought or less is a bug in the caller, so it raises the error table `{ code = "BAD_AMOUNT" }`. Not enough money is an everyday failure, so it returns `nil, "not enough money"`. Otherwise it takes the money and returns the new balance.',
            starter: `local acc = { balance = 50 }

print(withdraw(acc, 20))
print(withdraw(acc, 100))
local ok, err = pcall(withdraw, acc, -5)
print(ok, err.code)
print(acc.balance)`,
            expect: '30\nnil\tnot enough money\nfalse\tBAD_AMOUNT\n30',
            must: [[/local\s+function\s+withdraw\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Write `local function withdraw(acc, amount)`.'], [/error\s*\(\s*\{\s*code\s*=\s*"BAD_AMOUNT"\s*\}/, 'Raise `error({ code = "BAD_AMOUNT" })` for a bad amount.'], [/return\s+nil\s*,\s*"not enough money"/, 'Return `nil, "not enough money"` when the balance is too low.']],
            nudge: 'Check the amount first, then the balance, then take the money.',
            hint: '`if amount <= 0 then error({ code = "BAD_AMOUNT" }) end if amount > acc.balance then return nil, "not enough money" end acc.balance = acc.balance - amount return acc.balance`',
            sol: `local function withdraw(acc, amount)
  if amount <= 0 then error({ code = "BAD_AMOUNT" }) end
  if amount > acc.balance then
    return nil, "not enough money"
  end
  acc.balance = acc.balance - amount
  return acc.balance
end

local acc = { balance = 50 }

print(withdraw(acc, 20))
print(withdraw(acc, 100))
local ok, err = pcall(withdraw, acc, -5)
print(ok, err.code)
print(acc.balance)` }
        ]
      },
      {
        id: 'lu20l3', title: 'Build: a test runner of your own', blurb: 'Three stages: run and count, say what went wrong, and test something real', build: true,
        steps: [
          { t: 'learn', h: 'Tests you can trust',
            md: 'Real projects keep their tests with their code, and run them after every change. This build makes a small runner of your own: it counts, it says exactly what went wrong, and then it tests a real function.\n\nThis build has three stages, and your code carries over.' },
          { t: 'code', q: 'Stage 1. Keep the counts in a table, `results`, with `passed` and `failed`. Write `test(name, fn)`, which runs `fn` with `pcall`, counts the result, and prints `FAIL`, the name and the error when it fails. Write `summary()`, which prints the counts. Run two tests that pass, as shown, then the summary.',
            starter: `test("sums", function () assert(1 + 1 == 2) end)
test("upper", function ()
  assert(("tea"):upper() == "TEA")
end)
summary()`,
            expect: '2 passed, 0 failed',
            must: [[/local\s+function\s+test\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Write `local function test(name, fn)`.'], [/pcall\s*\(\s*\w+\s*\)/, 'Run each test with `pcall(fn)`.'], [/local\s+function\s+summary\s*\(\s*\)/, 'Write `local function summary()`.']],
            nudge: '`pcall` gives back `true`, or `false` and the error. Count one or the other.',
            hint: '`local results = { passed = 0, failed = 0 }`. In `test`: `local ok, err = pcall(fn) if ok then results.passed = results.passed + 1 else results.failed = results.failed + 1 print("FAIL " .. name .. ": " .. tostring(err)) end`.',
            sol: LUA5_TR1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `eq(got, want)`, which raises `expected … , got …` with `error(message, 0)` when the two differ: the 0 leaves out the line number. Add a test that `#"tea"` is 3, and one that `("tea"):sub(1, 2)` is `"tea"`, which fails, to see the message. Print the summary again.',
            starter: LUA5_TR1 + `\n`,
            expect: '2 passed, 0 failed\nFAIL sub: expected tea, got te\n3 passed, 1 failed',
            must: [[/local\s+function\s+eq\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Write `local function eq(got, want)`.'], [/error\s*\([\s\S]*,\s*0\s*\)/, 'Raise it with `error(message, 0)`, so there’s no line number.']],
            nudge: '`tostring` turns both into text for the message, whatever they are.',
            hint: '`if got ~= want then error("expected " .. tostring(want) .. ", got " .. tostring(got), 0) end`. Then `test("length", function () eq(#"tea", 3) end)`, the `sub` test, and `summary()`.',
            sol: LUA5_TR2 },
          { t: 'code', carry: true, q: 'Stage 3. `slug` turns a title into part of a web address. Test it with `eq`: `"Hello World"` gives `"hello-world"`, `"  Tea & Jam "` gives `"tea-jam"`, and `""` gives `""`. Print the summary.',
            starter: LUA5_TR2 + LUA5_SLUG,
            expect: '2 passed, 0 failed\nFAIL sub: expected tea, got te\n3 passed, 1 failed\n6 passed, 1 failed',
            must: [[/eq\s*\(\s*slug\s*\(\s*"Hello World"\s*\)\s*,\s*"hello-world"\s*\)/, 'Test `eq(slug("Hello World"), "hello-world")`.'], [/eq\s*\(\s*slug\s*\(\s*"\s+Tea & Jam\s*"\s*\)\s*,\s*"tea-jam"\s*\)/, 'Test `eq(slug("  Tea & Jam "), "tea-jam")`.'], [/eq\s*\(\s*slug\s*\(\s*""\s*\)\s*,\s*""\s*\)/, 'Test `eq(slug(""), "")`.']],
            nudge: 'Each test is `test("a name", function () eq(…) end)`.',
            hint: '`test("two words", function () eq(slug("Hello World"), "hello-world") end)`, two more like it, then `summary()`.',
            sol: LUA5_TR3,
            why: 'That completes Level 5, and the Lua course. Data structures with a shape, iterators of your own, less work done twice, and tests that say exactly what broke. Change `slug` to forget the spaces at the ends, and run it again: a test will tell you at once.' }
        ]
      }
    ]
  }
);
