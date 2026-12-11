/* Lua, Level 1: first steps, decisions and loops, functions, and tables.
   It runs in the Lua engine (lang 'lua', src/core/11-lua.js), which is Fengari: Lua 5.3, written in JavaScript, in the page.
   The lessons keep to what Lua 5.3, 5.4 and 5.5 all do the same way: no assigning to a for loop's own variable (5.5 refuses it),
   and no whole numbers near two thousand million (Fengari's are 32-bit). pairs visits a list in order, as real Lua does, and
   the lessons never rely on the order of the other keys. An example meant to stop with an error has oops: true. */
var LUA_GUESS1 = `local secret = 42
local guess = tonumber(io.read())

if guess < secret then
  print("Too low")
elseif guess > secret then
  print("Too high")
else
  print("Correct!")
end
`;
var LUA_GUESS2 = `local secret = 42
local tries = 0

while true do
  local guess = tonumber(io.read())
  tries = tries + 1
  if guess < secret then
    print("Too low")
  elseif guess > secret then
    print("Too high")
  else
    print("Correct!")
    break
  end
end

print("Got it in " .. tries .. " tries")
`;
var LUA_GUESS3 = `local secret = 42
local tries = 0
local won = false

while tries < 5 do
  local guess = tonumber(io.read())
  tries = tries + 1
  if guess < secret then
    print("Too low")
  elseif guess > secret then
    print("Too high")
  else
    print("Correct!")
    won = true
    break
  end
end

if won then
  print("Got it in " .. tries .. " tries")
else
  print("Out of tries! It was " .. secret)
end
`;
var LUA_TIP1 = `local function tip(bill, percent)
  return bill * percent / 100
end

print(string.format("Tip: %.2f", tip(40, 15)))
`;
var LUA_TIP2 = `local function tip(bill, percent)
  return bill * percent / 100
end

local function each(bill, percent, people)
  return (bill + tip(bill, percent)) / people
end

print(string.format("Tip: %.2f", tip(40, 15)))
print(string.format("Each: %.2f", each(40, 15, 4)))
`;
var LUA_TIP3 = `local function tip(bill, percent)
  return bill * percent / 100
end

local function each(bill, percent, people)
  percent = percent or 12.5
  people = people or 1
  return (bill + tip(bill, percent)) / people
end

print(string.format("Tip: %.2f", tip(40, 15)))
print(string.format("Each: %.2f", each(40, 15, 4)))
print(string.format("Each: %.2f", each(40)))
for pct = 10, 20, 5 do
  local share = each(40, pct, 4)
  print(string.format("%d%%: %.2f each", pct, share))
end
`;
var LUA_INV1 = `local inv = {}

local function find(name)
  for i, item in ipairs(inv) do
    if item.name == name then return i end
  end
  return nil
end

local function add(name, qty)
  local i = find(name)
  if i then
    inv[i].qty = inv[i].qty + qty
  else
    table.insert(inv, { name = name, qty = qty })
  end
end

local function count(name)
  local i = find(name)
  if i then return inv[i].qty end
  return 0
end

add("rope", 2)
add("torch", 1)
add("rope", 3)
print(count("rope"), count("torch"), count("map"))
`;
var LUA_INV2 = LUA_INV1 + `
local function take(name, qty)
  local i = find(name)
  if not i or inv[i].qty < qty then return false end
  inv[i].qty = inv[i].qty - qty
  if inv[i].qty == 0 then table.remove(inv, i) end
  return true
end

print(take("torch", 1), take("rope", 9), #inv)
`;
var LUA_INV3 = LUA_INV2 + `
local function report()
  table.sort(inv, function(a, b)
    return a.name < b.name
  end)
  for _, item in ipairs(inv) do
    print(item.name .. " x" .. item.qty)
  end
end

add("apple", 4)
add("map", 1)
report()
`;

var COURSE_LUA = {
  id: 'lua', lang: 'lua', name: 'Lua', file: 'main.lua', main: 'main.lua',
  says: 'A small, quick language made to sit inside games and apps',
  units: [
    /* ───────────────────────── Unit 1 ───────────────────────── */
    {
      id: 'lu1', title: 'First steps',
      lessons: [
        {
          id: 'lu1l1', title: 'Hello, Lua', blurb: 'print, text and numbers, and notes for people',
          steps: [
            { t: 'learn', h: 'Your first line',
              md: '`print` shows whatever is inside its brackets. Text goes inside quotes, so Lua knows where it starts and stops: double quotes or single ones, as long as both ends match.\n\nLua was made in Brazil in 1993, and its name is Portuguese for “moon”. It’s small and quick, which is why games, apps and tools build it in for scripting: Roblox runs its own version of it, called Luau, and the editor Neovim and the game framework LÖVE build it in too.',
              code: `print("Hello, Lua!")` },
            { t: 'learn', h: 'Several at once',
              md: 'Give `print` several things, with commas between them, and it shows them all on one line, with a gap (a tab) between each. Numbers need no quotes.',
              code: `print("Score", 10)
print(3, 2, 1)` },
            { t: 'learn', h: 'Notes for people',
              md: 'Two dashes start a comment: Lua ignores the rest of the line. For a note over several lines, wrap it in `--[[` and `]]`.',
              code: `-- This line is only for people
print("This line runs")
--[[
  None of this runs either.
]]` },
            { t: 'choice', q: 'Which line shows the word Hi?',
              opts: ['`print("Hi")`', '`print(Hi)`', '`Print("Hi")`', '`echo("Hi")`'], a: 0,
              why: 'Without quotes, `Hi` is the name of a variable, and there isn’t one, so it prints `nil`. Capitals matter too: `Print` is a different name from `print`.' },
            { t: 'code', q: 'Print `Ready`, then `Steady`, then `Go!`, each on its own line.',
              starter: '',
              expect: 'Ready\nSteady\nGo!',
              must: [[/print[\s\S]*print[\s\S]*print/, 'Use `print` for each line.']],
              nudge: 'Three `print` lines, each with its word in quotes.',
              hint: '`print("Ready")`, then the same for the other two.',
              sol: `print("Ready")
print("Steady")
print("Go!")` },
            { t: 'fix', q: 'This should print `Hello`, then `Lua`, but Lua can’t read it. Fix both lines.',
              starter: `print("Hello)
print('Lua")`,
              expect: 'Hello\nLua',
              must: [[/print[\s\S]*print/, 'Keep the two `print` lines.']],
              nudge: 'Look at the quotes. Each one needs a partner of the same kind.',
              hint: '`print("Hello")` and `print("Lua")`',
              sol: `print("Hello")
print("Lua")` }
          ]
        },
        {
          id: 'lu1l2', title: 'Variables', blurb: 'Names for values, made with local',
          steps: [
            { t: 'learn', h: 'A name for a value',
              md: 'A variable is a name for a value. `local` makes a new one, which belongs to the part of the program it’s made in.\n\nWithout `local`, a variable is global: any part of the program can see and change it, which leads to mistakes in bigger programs. Lua programmers write `local` by habit, and so will you.',
              code: `local name = "Ann"
local age = 31
print(name, age)` },
            { t: 'learn', h: 'Changing it',
              md: '`local` is only for making it. After that, use the name on its own to give it a new value. The right-hand side is worked out first, using the old value.',
              code: `local score = 10
score = score + 5
print(score)` },
            { t: 'learn', h: 'nil: nothing at all',
              md: 'A variable that has no value holds `nil`, Lua’s word for nothing. A misspelt name is `nil` too, and Lua doesn’t complain until you try to use it for something. Check your spelling when you see an unexpected `nil`.',
              code: `local prize
print(prize)

local colour = "red"
print(color)` },
            { t: 'choice', q: 'What does this print?', code: `local x = 4\nx = x * 2\nprint(x)`,
              opts: ['8', '4', 'x * 2', 'nil'], a: 0,
              why: '`x * 2` is worked out with the old value, 4, and the answer is stored back in `x`.' },
            { t: 'blank', q: 'Make a new variable for the lives', code: `___ lives = 3`, gaps: ['local'],
              opts: ['local', 'let', 'var', 'int'],
              why: 'In Lua, `local` makes a new variable. `let` and `var` are JavaScript’s words.' },
            { t: 'code', q: 'Make a variable `coins` holding 20. Add 5 to it, then print it.',
              starter: '',
              expect: '25',
              must: [[/local\s+coins\s*=\s*20/, 'Start with `local coins = 20`.'], [/coins\s*=\s*coins\s*\+\s*5/, 'Add 5 with `coins = coins + 5`.']],
              nudge: 'Three lines: make it, change it, print it.',
              hint: '`local coins = 20`, `coins = coins + 5`, then `print(coins)`.',
              sol: `local coins = 20
coins = coins + 5
print(coins)` },
            { t: 'fix', q: 'This prints `nil` instead of the city. Fix it.',
              starter: `local city = "York"
print(cty)`,
              expect: 'York',
              vary: { name: 'city', cases: [['"Leeds"', 'Leeds']] },
              nudge: 'Compare the two names letter by letter.',
              hint: '`print(city)`',
              sol: `local city = "York"
print(city)` }
          ]
        },
        {
          id: 'lu1l3', title: 'Numbers and text', blurb: 'Sums, joining text with .., and turning one into the other',
          steps: [
            { t: 'learn', h: 'Sums',
              md: '`+`, `-` and `*` work as you’d expect. `/` divides, and always gives a number with a decimal point. `//` divides and rounds down to a whole number, `%` gives what’s left over, and `^` is “to the power of”.\n\n`//` arrived in Lua 5.3. LuaJIT, the version inside LÖVE and Neovim, doesn’t have it: write `math.floor(7 / 2)` there.',
              code: `print(7 + 3, 7 - 3, 7 * 3)
print(7 / 2, 7 // 2, 7 % 2, 2 ^ 3)` },
            { t: 'learn', h: 'Whole numbers and decimals',
              md: 'Lua keeps whole numbers and decimals apart, though they compare as equal. `10 / 2` is `5.0`, a decimal. `math.floor` rounds a decimal down to a whole number.',
              code: `print(10 / 2)
print(math.floor(10 / 2))
print(5 == 5.0)` },
            { t: 'learn', h: 'Joining text',
              md: 'Two dots, `..`, join pieces of text together. A number is turned into text when it’s joined, so `"Lives: " .. 3` works. Leave a space inside the quotes where you want one in the result.',
              code: `local name = "Ann"
print("Hello, " .. name .. "!")
print("Lives: " .. 3)` },
            { t: 'learn', h: 'Length, and turning one into the other',
              md: '`#` in front of a string gives its length. `tonumber` turns text into a number, and gives `nil` if it can’t. `tostring` turns a value into text.',
              code: `print(#"hello")
print(tonumber("42") + 1)
print(tonumber("forty"))
print(tostring(99) .. "%")` },
            { t: 'choice', q: 'What does this print?', code: `print(9 // 2)`,
              opts: ['4', '4.5', '5', '1'], a: 0,
              why: '`//` divides, then rounds down to a whole number: 9 divided by 2 is 4.5, which rounds down to 4.' },
            { t: 'choice', q: 'What does this print?', code: `print("5" .. 5)`,
              opts: ['55', '10', '5 5', '5.5'], a: 0,
              why: '`..` joins text, so the number 5 is joined on as text. To add, you’d use `+`.' },
            { t: 'code', q: 'A rectangle is `w` wide and `h` tall. Print its area as `Area: 21`, working the number out from `w` and `h`.',
              starter: `local w = 7
local h = 3
`,
              expect: 'Area: 21',
              vary: { name: 'w', cases: [['10', 'Area: 30']] },
              must: [[/\.\./, 'Join the words and the number with `..`.'], [/\bw\s*\*\s*h\b|\bh\s*\*\s*w\b/, 'Work the area out with `w * h`.']],
              nudge: 'Text, then `..`, then the sum.',
              hint: '`print("Area: " .. w * h)`',
              sol: `local w = 7
local h = 3
print("Area: " .. w * h)` },
            { t: 'code', q: '`input` holds a number, as text. Turn it into a number, double it, and print the answer.',
              starter: `local input = "21"
`,
              expect: '42',
              vary: { name: 'input', cases: [['"8"', '16']] },
              must: [[/tonumber\s*\(/, 'Turn the text into a number with `tonumber`.']],
              nudge: '`tonumber(input)` is a number, which can be doubled.',
              hint: '`print(tonumber(input) * 2)`',
              sol: `local input = "21"
print(tonumber(input) * 2)` }
          ]
        }
      ]
    },
    /* ───────────────────────── Unit 2 ───────────────────────── */
    {
      id: 'lu2', title: 'Decisions and loops',
      lessons: [
        {
          id: 'lu2l1', title: 'if, then and end', blurb: 'Choosing what to do, with comparisons and logic',
          steps: [
            { t: 'learn', h: 'if',
              md: 'An `if` runs its lines only when its test is true. The test is followed by `then`, and the lines finish with `end`. The spaces in front of the inside lines are for people: they show what belongs to the `if`.',
              code: `local temp = 25
if temp > 20 then
  print("Warm")
end
print("Done")` },
            { t: 'learn', h: 'else and elseif',
              md: '`else` gives the lines to run when the test is false. `elseif` adds another test. Lua tries them from the top, and runs only the first that’s true. One `end` closes the whole thing.',
              code: `local score = 64
if score >= 70 then
  print("A")
elseif score >= 50 then
  print("B")
else
  print("C")
end` },
            { t: 'learn', h: 'Comparing',
              md: '`==` asks “is equal to?”, and `~=` asks “is not equal to?”. Lua writes it with a wavy line, not `!=` as many languages do. `<`, `>`, `<=` and `>=` compare sizes.\n\n`and`, `or` and `not` are spelt out as words.',
              code: `local age = 15
local ticket = true
print(age >= 12 and ticket)
print(age ~= 15)
print(not ticket)` },
            { t: 'learn', h: 'Only nil and false are false',
              md: 'In a test, Lua treats everything as true except `nil` and `false`. Even `0` and empty text count as true, which surprises people who know other languages.',
              code: `if 0 then
  print("0 counts as true")
end
if nil then
  print("This never prints")
else
  print("nil counts as false")
end` },
            { t: 'choice', q: 'Which means “not equal to” in Lua?',
              opts: ['`~=`', '`!=`', '`<>`', '`=/=`'], a: 0,
              why: 'Lua uses `~=`. Write `!=` and Lua can’t read the line at all.' },
            { t: 'code', q: 'Print `A` for a score of 70 or more, `B` for 50 or more, and `C` for anything less.',
              starter: `local score = 64
`,
              expect: 'B',
              vary: { name: 'score', cases: [['75', 'A'], ['30', 'C'], ['50', 'B']] },
              must: [[/\belseif\b/, 'Use `elseif` for the middle test.']],
              nudge: 'Test the biggest first, then `elseif`, then `else`.',
              hint: '`if score >= 70 then print("A") elseif score >= 50 then print("B") else print("C") end`',
              sol: `local score = 64
if score >= 70 then
  print("A")
elseif score >= 50 then
  print("B")
else
  print("C")
end` },
            { t: 'fix', q: 'Lua can’t read this. Fix it, so that it prints `Game over` when there are no lives left.',
              starter: `local lives = 0
if lives = 0 then
  print("Game over")
else
  print("Keep going")
end`,
              expect: 'Game over',
              vary: { name: 'lives', cases: [['2', 'Keep going']] },
              nudge: 'One `=` gives a value. Comparing needs two.',
              hint: '`if lives == 0 then`',
              sol: `local lives = 0
if lives == 0 then
  print("Game over")
else
  print("Keep going")
end` }
          ]
        },
        {
          id: 'lu2l2', title: 'Loops', blurb: 'for to count, while to repeat, and repeat until',
          steps: [
            { t: 'learn', h: 'Counting with for',
              md: '`for i = 1, 5 do` counts from 1 to 5, both included, running the lines inside once for each number. `i` holds the number each time round.\n\nLet the loop change `i` itself. Lua 5.5 refuses a program that changes it inside the loop.',
              code: `for i = 1, 5 do
  print(i)
end` },
            { t: 'learn', h: 'A step',
              md: 'A third number is the step: how much to add each time. A negative step counts down.',
              code: `for i = 10, 0, -5 do
  print(i)
end
for i = 1, 9, 4 do
  print(i)
end` },
            { t: 'learn', h: 'while',
              md: '`while` repeats for as long as its test is true. Something inside has to change, or it never stops: Loop stops a program that runs too long.',
              code: `local n = 1
while n < 100 do
  n = n * 2
end
print(n)` },
            { t: 'learn', h: 'repeat … until',
              md: '`repeat` runs its lines first, then tests: it stops when the test after `until` becomes true. So the inside always runs at least once.',
              code: `local tries = 0
repeat
  tries = tries + 1
until tries == 3
print(tries)` },
            { t: 'learn', h: 'break',
              md: '`break` leaves a loop straight away. Here the loop looks for the first number over 50 that 7 goes into, and stops when it finds it.',
              code: `for n = 51, 100 do
  if n % 7 == 0 then
    print(n)
    break
  end
end` },
            { t: 'choice', q: 'How many numbers appear when this runs?', code: `for i = 2, 10, 2 do\n  print(i)\nend`,
              opts: ['5', '4', '10', '9'], a: 0,
              why: '2, 4, 6, 8 and 10: the last number is included when the steps land on it.' },
            { t: 'code', q: 'Print the first five lines of the `n` times table, from `1 x 4 = 4` to `5 x 4 = 20`.',
              starter: `local n = 4
`,
              expect: '1 x 4 = 4\n2 x 4 = 8\n3 x 4 = 12\n4 x 4 = 16\n5 x 4 = 20',
              vary: { name: 'n', cases: [['3', '1 x 3 = 3\n2 x 3 = 6\n3 x 3 = 9\n4 x 3 = 12\n5 x 3 = 15']] },
              must: [[/\bfor\b/, 'Use a `for` loop.']],
              nudge: 'Join the pieces with `..`: the counter, the text ` x `, `n`, the text ` = `, and the answer.',
              hint: '`for i = 1, 5 do print(i .. " x " .. n .. " = " .. i * n) end`',
              sol: `local n = 4
for i = 1, 5 do
  print(i .. " x " .. n .. " = " .. i * n)
end` },
            { t: 'code', q: 'Use a `while` loop to count how many times `n` can be halved with `//` before it gets down to 1 or less. Print the count.',
              starter: `local n = 100
local count = 0
`,
              expect: '6',
              vary: { name: 'n', cases: [['8', '3'], ['1', '0']] },
              must: [[/\bwhile\b/, 'Use a `while` loop.'], [/\/\/\s*2/, 'Halve it with `// 2`.']],
              nudge: 'Keep going while `n` is more than 1: halve it, and add one to the count.',
              hint: '`while n > 1 do n = n // 2 count = count + 1 end`, then `print(count)`.',
              sol: `local n = 100
local count = 0
while n > 1 do
  n = n // 2
  count = count + 1
end
print(count)` }
          ]
        },
        {
          id: 'lu2l3', title: 'Build: guess the number', blurb: 'Three stages: one guess, guessing until right, and a limit on tries', build: true,
          steps: [
            { t: 'learn', h: 'Reading what’s typed',
              md: '`io.read()` waits for the person using the program to type a line, and gives it back as text. `tonumber` turns it into a number.\n\nIn Loop’s console you type the answer and press Enter. When a task is checked, Loop types the answers for you, the same ones each time.',
              ins: ['7'],
              code: `local n = tonumber(io.read())
print(n * 10)` },
            { t: 'code', q: 'Stage 1. The secret number is 42. Read one guess, and print `Too low`, `Too high` or `Correct!`.',
              starter: '',
              ins: ['30'],
              tests: [{ ins: ['50'], expect: 'Too high' }, { ins: ['42'], expect: 'Correct!' }],
              expect: 'Too low',
              must: [[/io\.read\s*\(/, 'Read the guess with `io.read()`.'], [/tonumber\s*\(/, 'Turn it into a number with `tonumber`.']],
              nudge: 'An `if`, an `elseif` and an `else`.',
              hint: '`local secret = 42`, `local guess = tonumber(io.read())`, then `if guess < secret then print("Too low") elseif guess > secret then print("Too high") else print("Correct!") end`.',
              sol: LUA_GUESS1 },
            { t: 'code', carry: true, q: 'Stage 2. Keep asking until the guess is right, counting the tries. After `Correct!`, print `Got it in 3 tries`, with the real count.',
              starter: LUA_GUESS1 + `\n`,
              ins: ['30', '50', '42'],
              tests: [{ ins: ['42'], expect: 'Correct!\nGot it in 1 tries' }],
              expect: 'Too low\nToo high\nCorrect!\nGot it in 3 tries',
              must: [[/\bwhile\b|\brepeat\b/, 'Put the guessing inside a loop.'], [/tries\s*=\s*tries\s*\+\s*1/, 'Count the tries: `tries = tries + 1`.']],
              nudge: '`while true do`, with `break` when the guess is right. Read the guess inside the loop.',
              hint: 'Make `local tries = 0` first. Inside `while true do`, read the guess, add one to `tries`, and `break` after printing `Correct!`. After the loop, `print("Got it in " .. tries .. " tries")`.',
              sol: LUA_GUESS2 },
            { t: 'code', carry: true, q: 'Stage 3. Allow 5 tries at most. If they’re used up, print `Out of tries! It was 42` instead of the count.',
              starter: LUA_GUESS2 + `\n`,
              ins: ['1', '2', '3', '4', '5'],
              tests: [{ ins: ['50', '42'], expect: 'Too high\nCorrect!\nGot it in 2 tries' }, { ins: ['41', '43', '40', '44', '42'], expect: 'Too low\nToo high\nToo low\nToo high\nCorrect!\nGot it in 5 tries' }],
              expect: 'Too low\nToo low\nToo low\nToo low\nToo low\nOut of tries! It was 42',
              must: [[/\b5\b/, 'Allow 5 tries.'], [/Out of tries/, 'Print `Out of tries! It was 42` when they run out.']],
              nudge: 'Loop `while tries < 5`, and keep a note, such as `won`, of whether the guess was right.',
              hint: 'Make `local won = false`. Loop `while tries < 5 do`, setting `won = true` before `break`. After the loop, `if won then` print the count, `else` print `"Out of tries! It was " .. secret`.',
              sol: LUA_GUESS3,
              why: 'One read, one test, then a loop around them, and a limit on the loop. Most games are built up from small pieces like these.' }
          ]
        }
      ]
    },
    /* ───────────────────────── Unit 3 ───────────────────────── */
    {
      id: 'lu3', title: 'Functions',
      lessons: [
        {
          id: 'lu3l1', title: 'Functions', blurb: 'Naming a job once, and using it again',
          steps: [
            { t: 'learn', h: 'A function',
              md: 'A function is a named job. `local function` makes one, the names in brackets are its parameters, and `end` closes it. Calling it by name, with values in brackets, runs its lines.',
              code: `local function greet(name)
  print("Hello, " .. name .. "!")
end

greet("Ann")
greet("Bo")` },
            { t: 'learn', h: 'return',
              md: '`return` hands a value back to whoever called the function. The call can then be used wherever a value can.',
              code: `local function area(w, h)
  return w * h
end

print(area(3, 4))
print(area(2, 5) + 1)` },
            { t: 'learn', h: 'Missing and extra values',
              md: 'Lua doesn’t mind a call with the wrong number of values. A missing one is `nil`, and extra ones are dropped. That makes mistakes easy to miss, so count your values.',
              code: `local function show(a, b)
  print(a, b)
end

show(1)
show(1, 2, 3)` },
            { t: 'learn', h: 'A default with or',
              md: '`a or b` gives `a`, unless `a` is `nil` or `false`, when it gives `b`. So `name = name or "friend"` fills in a value when none was given.',
              code: `local function greet(name)
  name = name or "friend"
  return "Hi, " .. name
end

print(greet())
print(greet("Cy"))` },
            { t: 'choice', q: 'What does this print?', code: `local function f(x)\n  return x * 2\nend\nprint(f(f(3)))`,
              opts: ['12', '6', '9', 'nil'], a: 0,
              why: 'The inner call runs first: `f(3)` is 6. Then `f(6)` is 12.' },
            { t: 'code', q: 'Write `bigger`, which returns the bigger of two numbers. Use an `if`, not `math.max`.',
              starter: `local function bigger()
end

print(bigger(3, 8))
print(bigger(10, 2))`,
              expect: '8\n10',
              must: [[/bigger\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Give `bigger` two parameters: `bigger(a, b)`.'], [/\breturn\b/, 'Hand the answer back with `return`.']],
              mustNot: [[/math\.max/, 'Do it with an `if` this time.']],
              nudge: 'If `a` is bigger, return it. Otherwise return `b`.',
              hint: '`if a > b then return a end` then `return b`.',
              sol: `local function bigger(a, b)
  if a > b then return a end
  return b
end

print(bigger(3, 8))
print(bigger(10, 2))` },
            { t: 'code', q: 'Write `toF`, which turns degrees Celsius into Fahrenheit: times 9, divided by 5, plus 32. Because `/` always gives a decimal, the answers end in `.0`.',
              starter: `local function toF()
end

print(toF(100))
print(toF(0))`,
              expect: '212.0\n32.0',
              must: [[/toF\s*\(\s*\w+\s*\)/, 'Give `toF` one parameter: `toF(c)`.'], [/\breturn\b/, 'Hand the answer back with `return`.']],
              nudge: 'One line: `return` and the sum.',
              hint: '`return c * 9 / 5 + 32`',
              sol: `local function toF(c)
  return c * 9 / 5 + 32
end

print(toF(100))
print(toF(0))` }
          ]
        },
        {
          id: 'lu3l2', title: 'More from functions', blurb: 'Several answers at once, text methods, and where a local lives',
          steps: [
            { t: 'learn', h: 'Two answers',
              md: 'A function can return several values, separated by commas. Give the same number of names on the left of the `=` to catch them all.',
              code: `local function order(a, b)
  if a < b then return a, b end
  return b, a
end

local lo, hi = order(9, 4)
print(lo, hi)` },
            { t: 'learn', h: 'Functions are values',
              md: 'A function is a value like any other: it can be stored in a variable, or handed to another function. `function (n) … end`, with no name, makes one on the spot.',
              code: `local function twice(f, x)
  return f(f(x))
end

print(twice(function (n) return n + 3 end, 10))` },
            { t: 'learn', h: 'Methods on text',
              md: 'Text comes with functions of its own. `s:upper()` is short for `string.upper(s)`: the colon hands `s` over. Positions count from 1, and `sub(1, 3)` includes both ends.',
              code: `local s = "Hello"
print(s:upper(), s:lower(), s:len())
print(s:sub(1, 3), s:sub(-2), s:rep(2))` },
            { t: 'learn', h: 'Where a local lives',
              md: 'A `local` made inside a function, or inside any block, disappears at that block’s `end`. Outside, the name means nothing, so it’s `nil`. That keeps each function’s variables to itself.',
              code: `local function f()
  local secret = 7
  print("inside:", secret)
end

f()
print("outside:", secret)` },
            { t: 'choice', q: 'What does this print?', code: `local s = "banana"\nprint(s:sub(2, 4))`,
              opts: ['ana', 'ban', 'anan', 'nan'], a: 0,
              why: 'Characters 2 to 4, both included: a, n, a.' },
            { t: 'code', q: 'Write `divide`, which returns two answers: how many whole times `b` goes into `a`, and what’s left over.',
              starter: `local function divide()
end

local q, r = divide(17, 5)
print(q .. " r " .. r)`,
              expect: '3 r 2',
              must: [[/return\s+[^\n]+,/, 'Return both answers, with a comma between them.']],
              nudge: '`//` gives the whole times, and `%` what’s left.',
              hint: '`return a // b, a % b`',
              sol: `local function divide(a, b)
  return a // b, a % b
end

local q, r = divide(17, 5)
print(q .. " r " .. r)` },
            { t: 'code', q: 'Write `initials`, which takes a first name and a last name, and returns their first letters in capitals, each followed by a dot.',
              starter: `local function initials()
end

print(initials("ada", "lovelace"))
print(initials("alan", "turing"))`,
              expect: 'A.L.\nA.T.',
              must: [[/:sub\s*\(|string\.sub\s*\(/, 'Take the first letter with `sub(1, 1)`.'], [/:upper\s*\(|string\.upper\s*\(/, 'Make it a capital with `upper`.']],
              nudge: '`first:sub(1, 1):upper()` is the first letter, as a capital.',
              hint: '`return first:sub(1, 1):upper() .. "." .. last:sub(1, 1):upper() .. "."`',
              sol: `local function initials(first, last)
  return first:sub(1, 1):upper() .. "." ..
    last:sub(1, 1):upper() .. "."
end

print(initials("ada", "lovelace"))
print(initials("alan", "turing"))` }
          ]
        },
        {
          id: 'lu3l3', title: 'Build: a tip calculator', blurb: 'Three stages: the tip, each person’s share, and a table of choices', build: true,
          steps: [
            { t: 'learn', h: 'Money to two places',
              md: '`string.format` builds text from a pattern. `%.2f` stands for a number with exactly two decimal places, which is how money is shown, and `%d` for a whole number. To show a real `%`, write `%%`.',
              code: `print(string.format("Total: %.2f", 7.5))
print(string.format("%d people, %d%% tip", 4, 15))` },
            { t: 'code', q: 'Stage 1. Write `tip`, which takes a bill and a percentage, and returns the tip. Print the tip on a 40 bill at 15%, to two decimal places.',
              starter: '',
              expect: 'Tip: 6.00',
              must: [[/function\s+tip\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Write `local function tip(bill, percent)`.'], [/%\.2f/, 'Show it to two places with `%.2f`.']],
              nudge: 'A tip of 15% is the bill times 15, divided by 100.',
              hint: '`return bill * percent / 100`, then `print(string.format("Tip: %.2f", tip(40, 15)))`.',
              sol: LUA_TIP1 },
            { t: 'code', carry: true, q: 'Stage 2. Write `each`, which takes the bill, the percentage and the number of people, and returns what each person pays, tip included. Print it for 40, 15% and 4 people.',
              starter: LUA_TIP1 + `\n`,
              expect: 'Tip: 6.00\nEach: 11.50',
              must: [[/function\s+each\s*\(\s*\w+\s*,\s*\w+\s*,\s*\w+\s*\)/, 'Write `local function each(bill, percent, people)`.'], [/tip\s*\(\s*\w+\s*,\s*\w+\s*\)/, 'Use `tip` inside `each`.']],
              nudge: 'Add the tip to the bill, then divide by the people. Brackets make the adding happen first.',
              hint: '`return (bill + tip(bill, percent)) / people`, then print it with `"Each: %.2f"`.',
              sol: LUA_TIP2 },
            { t: 'code', carry: true, q: 'Stage 3. Make the percentage 12.5 and the people 1 when they’re left out, and print `each(40)`. Then print a line for each tip from 10% to 20%, in steps of 5, like `10%: 11.00 each`.',
              starter: LUA_TIP2 + `\n`,
              expect: 'Tip: 6.00\nEach: 11.50\nEach: 45.00\n10%: 11.00 each\n15%: 11.50 each\n20%: 12.00 each',
              must: [[/or\s+12\.5|nil\s+then\s+\w+\s*=\s*12\.5/, 'Fill in the percentage with `percent = percent or 12.5`.'], [/for\s+\w+\s*=\s*10\s*,\s*20\s*,\s*5/, 'Loop with `for pct = 10, 20, 5 do`.'], [/%%/, 'Show a real `%` with `%%`.']],
              nudge: 'The defaults go at the top of `each`. The loop goes at the bottom.',
              hint: 'In `each`: `percent = percent or 12.5` and `people = people or 1`. At the end: `for pct = 10, 20, 5 do print(string.format("%d%%: %.2f each", pct, each(40, pct, 4))) end`.',
              sol: LUA_TIP3,
              why: 'Small functions that each do one job, a default for what’s left out, and `string.format` to show money properly.' }
          ]
        }
      ]
    },
    /* ───────────────────────── Unit 4 ───────────────────────── */
    {
      id: 'lu4', title: 'Tables',
      lessons: [
        {
          id: 'lu4l1', title: 'Tables as lists', blurb: 'Many values in order, counted from 1',
          steps: [
            { t: 'learn', h: 'A list',
              md: 'The table is Lua’s one way of holding many values. Written with curly brackets and commas, it’s a list. Lua counts from 1, not 0 as many languages do, and `#` gives the length.',
              code: `local fruit = {"apple", "pear", "plum"}
print(fruit[1], fruit[3], #fruit)` },
            { t: 'learn', h: 'Adding and taking away',
              md: '`table.insert` adds to the end, or at a position if you give one. `table.remove` takes from the end, or from a position, and returns what it took.',
              code: `local q = {"Ann", "Bo"}
table.insert(q, "Cy")
table.insert(q, 1, "Di")
local gone = table.remove(q)
print(gone, #q, q[1])` },
            { t: 'learn', h: 'Going through a list',
              md: '`ipairs` gives each position and value in turn, from 1 to the end. A counting loop up to `#` does the same.',
              code: `local fruit = {"apple", "pear", "plum"}
for i, f in ipairs(fruit) do
  print(i, f)
end
for i = 1, #fruit do
  print(fruit[i]:upper())
end` },
            { t: 'learn', h: 'Joining and sorting',
              md: '`table.concat` joins a list into one piece of text, with whatever you give it between the items. `table.sort` puts a list in order, changing the list itself.',
              code: `local names = {"Cy", "Ann", "Bo"}
table.sort(names)
print(table.concat(names, ", "))` },
            { t: 'choice', q: 'What does this print?', code: `local t = {10, 20, 30}\nprint(t[0])`,
              opts: ['nil', '10', '0', '30'], a: 0,
              why: 'Lua lists start at 1, so there’s nothing at 0, and nothing is `nil`.' },
            { t: 'code', q: 'Add up the scores, and print the total and the average, as `Total: 40` and `Average: 10.0`.',
              starter: `local scores = {12, 7, 15, 6}
`,
              expect: 'Total: 40\nAverage: 10.0',
              vary: { name: 'scores', cases: [['{4, 6}', 'Total: 10\nAverage: 5.0']] },
              must: [[/ipairs|#scores/, 'Go through the list with `ipairs`, or count to `#scores`.']],
              nudge: 'Keep a running total, then divide it by `#scores`.',
              hint: '`local total = 0`, `for _, s in ipairs(scores) do total = total + s end`, then print `"Total: " .. total` and `"Average: " .. total / #scores`.',
              sol: `local scores = {12, 7, 15, 6}
local total = 0
for _, s in ipairs(scores) do
  total = total + s
end
print("Total: " .. total)
print("Average: " .. total / #scores)` },
            { t: 'code', q: 'Build a list of the square numbers from 1 to 5 with `table.insert`, then print them on one line, with spaces between.',
              starter: `local squares = {}
`,
              expect: '1 4 9 16 25',
              must: [[/table\.insert/, 'Add each one with `table.insert`.'], [/table\.concat/, 'Join them with `table.concat`.']],
              nudge: 'A `for` loop from 1 to 5, inserting `i * i`.',
              hint: '`for i = 1, 5 do table.insert(squares, i * i) end`, then `print(table.concat(squares, " "))`.',
              sol: `local squares = {}
for i = 1, 5 do
  table.insert(squares, i * i)
end
print(table.concat(squares, " "))` }
          ]
        },
        {
          id: 'lu4l2', title: 'Tables as records', blurb: 'Values found by name, and going through them all',
          steps: [
            { t: 'learn', h: 'Named fields',
              md: 'A table can also hold values by name. `pet.name` and `pet["name"]` mean the same. Fields can be changed, or added, at any time.',
              code: `local pet = {name = "Rex", age = 4}
print(pet.name, pet["age"])
pet.age = pet.age + 1
pet.kind = "dog"
print(pet.age, pet.kind)` },
            { t: 'learn', h: 'Taking a field away',
              md: 'Setting a field to `nil` removes it. Asking for a field that isn’t there gives `nil`, not an error.',
              code: `local pet = {name = "Rex", kind = "dog"}
pet.kind = nil
print(pet.kind, pet.colour)` },
            { t: 'learn', h: 'pairs, in no fixed order',
              md: '`pairs` visits every key and value in a table. For a list it goes 1, 2, 3, but for named keys the order isn’t fixed: real Lua can give a different order from Loop’s, and even a different one each time the program runs.\n\nWhen the order matters, put the keys in a list, and sort it.',
              code: `local stock = {pears = 0, apples = 12, plums = 7}
local names = {}
for name in pairs(stock) do
  table.insert(names, name)
end
table.sort(names)
for _, name in ipairs(names) do
  print(name, stock[name])
end` },
            { t: 'learn', h: 'A list of records',
              md: 'Tables can hold tables. A list of records is how most data looks: one table for each thing, all in a list. `_` is the usual name for a value you don’t need.',
              code: `local team = {
  {name = "Ann", goals = 3},
  {name = "Bo", goals = 5},
}
for _, p in ipairs(team) do
  print(p.name .. ": " .. p.goals)
end` },
            { t: 'choice', q: 'What does this print?', code: `local p = {x = 1}\np.x = nil\nprint(p.x)`,
              opts: ['nil', '1', '0', 'x'], a: 0,
              why: 'Setting a field to `nil` removes it, and a missing field is `nil`.' },
            { t: 'code', q: 'Count how often each word appears, in a table keyed by the word. Then print the count for `the`, and for `cat`.',
              starter: `local words = {"the", "cat", "the", "hat", "the"}
local counts = {}
`,
              expect: '3\n1',
              must: [[/counts\s*\[\s*\w+\s*\]\s*=/, 'Store each count in `counts[word]`.']],
              nudge: 'A word not seen yet has no count, so start it from `or 0`.',
              hint: '`for _, w in ipairs(words) do counts[w] = (counts[w] or 0) + 1 end`, then `print(counts["the"])` and `print(counts["cat"])`.',
              sol: `local words = {"the", "cat", "the", "hat", "the"}
local counts = {}
for _, w in ipairs(words) do
  counts[w] = (counts[w] or 0) + 1
end
print(counts["the"])
print(counts["cat"])` },
            { t: 'code', q: 'Print each player with 3 goals or more, as `Bo: 5`.',
              starter: `local team = {
  {name = "Ann", goals = 3},
  {name = "Bo", goals = 5},
  {name = "Cy", goals = 1},
}
`,
              expect: 'Ann: 3\nBo: 5',
              must: [[/i?pairs\s*\(\s*team\s*\)|#team/, 'Go through the team with `ipairs`.'], [/>=\s*3|>\s*2/, 'Keep the players with `goals >= 3`.']],
              nudge: 'A loop, with an `if` inside it.',
              hint: '`for _, p in ipairs(team) do if p.goals >= 3 then print(p.name .. ": " .. p.goals) end end`',
              sol: `local team = {
  {name = "Ann", goals = 3},
  {name = "Bo", goals = 5},
  {name = "Cy", goals = 1},
}
for _, p in ipairs(team) do
  if p.goals >= 3 then
    print(p.name .. ": " .. p.goals)
  end
end` }
          ]
        },
        {
          id: 'lu4l3', title: 'Build: an inventory', blurb: 'Three stages: add and count, take away, and a sorted report', build: true,
          steps: [
            { t: 'learn', h: 'A bag for a game',
              md: 'Most games keep an inventory: what the player is carrying, and how many of each. This one is a list of records, each with a `name` and a `qty`, and functions that keep it tidy.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
            { t: 'code', q: 'Stage 1. Make an empty list `inv`. Write `find`, which returns the position of the item with a name, or `nil`. Write `add`, which adds to an item’s `qty`, or puts in a new item, and `count`, which returns how many there are, or 0.',
              starter: '',
              expect: '5\t1\t0',
              must: [[/local\s+function\s+find\s*\(/, 'Write `local function find(name)`.'], [/local\s+function\s+add\s*\(/, 'Write `local function add(name, qty)`.'], [/table\.insert/, 'Put new items in with `table.insert`.']],
              nudge: '`find` goes through `inv` with `ipairs`. `add` and `count` both start by calling `find`.',
              hint: 'In `find`: `for i, item in ipairs(inv) do if item.name == name then return i end end return nil`. In `add`: if `find` gives a position, add to `inv[i].qty`, otherwise `table.insert(inv, { name = name, qty = qty })`. Then add 2 rope, 1 torch and 3 rope, and print `count("rope")`, `count("torch")` and `count("map")`.',
              sol: LUA_INV1 },
            { t: 'code', carry: true, q: 'Stage 2. Write `take`, which removes some of an item and returns `true`, or returns `false` if there aren’t enough. When an item’s `qty` reaches 0, take it out of the list. Print what taking 1 torch and 9 rope return, and how many items are left.',
              starter: LUA_INV1 + `\n`,
              expect: '5\t1\t0\ntrue\tfalse\t1',
              must: [[/local\s+function\s+take\s*\(/, 'Write `local function take(name, qty)`.'], [/table\.remove/, 'Take an empty item out with `table.remove`.']],
              nudge: 'Check first: is the item there, and are there enough? Only then take them.',
              hint: '`local i = find(name) if not i or inv[i].qty < qty then return false end`, then take `qty` off, `if inv[i].qty == 0 then table.remove(inv, i) end`, and `return true`.',
              sol: LUA_INV2 },
            { t: 'code', carry: true, q: 'Stage 3. Write `report`, which sorts the list by name, then prints each item as `rope x5`. Add 4 apples and 1 map, and print the report.',
              starter: LUA_INV2 + `\n`,
              expect: '5\t1\t0\ntrue\tfalse\t1\napple x4\nmap x1\nrope x5',
              must: [[/local\s+function\s+report\s*\(/, 'Write `local function report()`.'], [/table\.sort\s*\(\s*inv\s*,\s*function/, 'Sort by name, with a function that compares two items: `table.sort(inv, function(a, b) return a.name < b.name end)`.']],
              nudge: '`table.sort` can be given a function that says whether `a` comes before `b`.',
              hint: '`table.sort(inv, function(a, b) return a.name < b.name end)`, then `for _, item in ipairs(inv) do print(item.name .. " x" .. item.qty) end`.',
              sol: LUA_INV3,
              why: 'That completes Level 1. Variables, decisions, loops, functions and tables: with those five, you can read most Lua you’ll meet, from game scripts to editor settings.' }
          ]
        }
      ]
    }
  ]
};
