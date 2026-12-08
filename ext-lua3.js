/* Lua, Level 3 (units lu9 to lu12): metatables, objects, coroutines, and modules with a game to finish.
   The same rules as Levels 1 and 2. Nothing random is printed: Lua 5.3 and 5.4 make different random numbers from the same seed. */
var LUA_VEC1 = `local Vec = {}
Vec.__index = Vec

local function vec(x, y)
  return setmetatable({ x = x, y = y }, Vec)
end

Vec.__tostring = function (v)
  return "(" .. v.x .. ", " .. v.y .. ")"
end

print(vec(3, 4))
`;
var LUA_VEC2 = `local Vec = {}
Vec.__index = Vec

local function vec(x, y)
  return setmetatable({ x = x, y = y }, Vec)
end

Vec.__tostring = function (v)
  return "(" .. v.x .. ", " .. v.y .. ")"
end

Vec.__add = function (a, b)
  return vec(a.x + b.x, a.y + b.y)
end

Vec.__mul = function (v, n)
  return vec(v.x * n, v.y * n)
end

Vec.__eq = function (a, b)
  return a.x == b.x and a.y == b.y
end

print(vec(3, 4))
print(vec(1, 2) + vec(3, 4), vec(1, 2) * 3)
print(vec(1, 2) == vec(1, 2), vec(1, 2) == vec(1, 3))
`;
var LUA_VEC3 = `local Vec = {}
Vec.__index = Vec

local function vec(x, y)
  return setmetatable({ x = x, y = y }, Vec)
end

Vec.__tostring = function (v)
  return "(" .. v.x .. ", " .. v.y .. ")"
end

Vec.__add = function (a, b)
  return vec(a.x + b.x, a.y + b.y)
end

Vec.__mul = function (v, n)
  return vec(v.x * n, v.y * n)
end

Vec.__eq = function (a, b)
  return a.x == b.x and a.y == b.y
end

function Vec:length()
  return math.sqrt(self.x ^ 2 + self.y ^ 2)
end

print(vec(3, 4))
print(vec(1, 2) + vec(3, 4), vec(1, 2) * 3)
print(vec(1, 2) == vec(1, 2), vec(1, 2) == vec(1, 3))
print(vec(3, 4):length())
local pos, step = vec(0, 0), vec(1, 2)
for _ = 1, 3 do pos = pos + step end
print(pos)
`;
var LUA_ZOO1 = `local Animal = {}
Animal.__index = Animal

function Animal.new(name, sound)
  local self = setmetatable({}, Animal)
  self.name = name
  self.sound = sound
  return self
end

function Animal:speak()
  return self.name .. " says " .. self.sound
end

local cat = Animal.new("Tib", "miaow")
print(cat:speak())
`;
var LUA_ZOO2 = LUA_ZOO1 + `
local Dog = setmetatable({}, { __index = Animal })
Dog.__index = Dog

function Dog.new(name)
  local self = Animal.new(name, "woof")
  return setmetatable(self, Dog)
end

function Dog:fetch()
  return self.name .. " fetches the ball"
end

local rex = Dog.new("Rex")
print(rex:speak())
print(rex:fetch())
`;
var LUA_ZOO3 = LUA_ZOO2.replace(`function Dog:fetch()
  return self.name .. " fetches the ball"
end
`, `function Dog:fetch()
  return self.name .. " fetches the ball"
end

function Dog:speak()
  return Animal.speak(self) .. "!"
end
`) + `
local pets = { cat, rex, Dog.new("Fido") }
for _, p in ipairs(pets) do
  print(p:speak())
end
`;
var LUA_TURN1 = `local guard = coroutine.create(function ()
  coroutine.yield("walk")
  coroutine.yield("look")
  coroutine.yield("rest")
end)

while true do
  local ok, action = coroutine.resume(guard)
  if not action then break end
  print("Guard: " .. action)
end
`;
var LUA_TURN2 = `local function actor(name, actions)
  return {
    name = name,
    co = coroutine.create(function ()
      for _, a in ipairs(actions) do
        coroutine.yield(a)
      end
    end),
  }
end

local actors = {
  actor("Guard", { "walk", "look", "rest" }),
  actor("Cat", { "sleep" }),
}

local busy = true
while busy do
  busy = false
  for _, a in ipairs(actors) do
    if coroutine.status(a.co) ~= "dead" then
      local ok, action = coroutine.resume(a.co)
      if action then
        print(a.name .. ": " .. action)
        busy = true
      end
    end
  end
end
`;
var LUA_TURN3 = `local function actor(name, script)
  return { name = name, co = coroutine.create(script) }
end

local actors = {
  actor("Guard", function (turn)
    while turn <= 3 do
      turn = coroutine.yield(turn % 2 == 1 and "walk" or "look")
    end
  end),
  actor("Owl", function (turn)
    while turn <= 3 do
      turn = coroutine.yield(turn == 3 and "hoot" or "watch")
    end
  end),
}

for turn = 1, 4 do
  for _, a in ipairs(actors) do
    if coroutine.status(a.co) ~= "dead" then
      local ok, action = coroutine.resume(a.co, turn)
      if action then
        print(turn .. " " .. a.name .. ": " .. action)
      end
    end
  end
end
`;
var LUA_GAME1 = `local Character = {}
Character.__index = Character

function Character.new(name, hp, power)
  local c = { name = name, hp = hp, power = power }
  return setmetatable(c, Character)
end

Character.__tostring = function (c)
  return c.name .. " (" .. c.hp .. " hp)"
end

function Character:alive()
  return self.hp > 0
end

function Character:hit(other, roll)
  local damage = self.power + roll
  other.hp = math.max(0, other.hp - damage)
  return damage
end

local ann = Character.new("Ann", 12, 2)
local rat = Character.new("Rat", 5, 1)
print(ann:hit(rat, 1), rat, rat:alive())
`;
var LUA_GAME2 = LUA_GAME1 + `
local Monster = setmetatable({}, { __index = Character })
Monster.__index = Monster
Monster.__tostring = Character.__tostring

function Monster.new(name, hp, power, loot)
  local m = Character.new(name, hp, power)
  m.loot = loot
  return setmetatable(m, Monster)
end

function Monster:drop()
  return self.name .. " drops " .. self.loot
end

local goblin = Monster.new("Goblin", 9, 2, "a coin")
print(goblin, goblin:alive())
print(goblin:drop())
`;
var LUA_GAME3 = LUA_GAME2 + `
local function fight(a, b, rolls)
  local turn = 1
  while a:alive() and b:alive() do
    local attacker, target = a, b
    if turn % 2 == 0 then attacker, target = b, a end
    local roll = rolls[(turn - 1) % #rolls + 1]
    local dmg = attacker:hit(target, roll)
    print(attacker.name .. " hits " .. target.name ..
      " for " .. dmg)
    turn = turn + 1
  end
  return a:alive() and a or b
end

local winner = fight(ann, goblin, { 3, 1, 2 })
print(winner.name .. " wins, with " .. winner.hp .. " hp left")
if not goblin:alive() then print(goblin:drop()) end
`;

COURSE_LUA.units.push(
  {
    id: 'lu9', title: 'Metatables',
    lessons: [
      {
        id: 'lu9l1', title: 'Metatables and __index', blurb: 'Giving a table defaults, and a way to describe itself',
        steps: [
          { t: 'learn', h: 'A table behind a table',
            md: 'A metatable is a second table that changes how the first one behaves. `setmetatable(t, mt)` attaches it. Its fields have names starting with two underscores.\n\n`__index` is the one used most. When a key isn’t in the table, Lua looks in `__index` instead. That’s how defaults work.',
            code: `local defaults = { colour = "red", size = 3 }
local mine = { size = 10 }
setmetatable(mine, { __index = defaults })
print(mine.size, mine.colour)` },
          { t: 'learn', h: 'Only for what’s missing',
            md: '`__index` is only asked when the key isn’t there. Setting a key on the table itself stores it there, and leaves the defaults alone. `rawget` reads the table without asking `__index`.',
            code: `local defaults = { colour = "red" }
local mine = setmetatable({}, { __index = defaults })
mine.colour = "blue"
print(mine.colour, defaults.colour)
print(rawget(mine, "size"), rawget(mine, "colour"))` },
          { t: 'learn', h: '__tostring',
            md: '`__tostring` is a function that turns the table into text. `print` and `tostring` both use it, in place of the usual `table: 0x…`.',
            code: `local point = setmetatable({ x = 3, y = 4 }, {
  __tostring = function (p)
    return "(" .. p.x .. ", " .. p.y .. ")"
  end,
})
print(point)
print("At " .. tostring(point))` },
          { t: 'learn', h: '__index as a function',
            md: '`__index` can also be a function. It’s given the table and the key that was missing, and whatever it returns is the answer.',
            code: `local squares = setmetatable({}, {
  __index = function (t, n)
    return n * n
  end,
})
print(squares[4], squares[12])` },
          { t: 'choice', q: 'What does this print?', code: `local base = { hp = 10 }\nlocal p = setmetatable({}, { __index = base })\np.hp = 3\nprint(base.hp)`,
            opts: ['10', '3', 'nil', '13'], a: 0,
            why: 'Setting `p.hp` stores it in `p` itself. `base` is only read from, never written to.' },
          { t: 'code', q: 'Give `settings` the defaults in `defaults`, using a metatable, so that it prints `dark` and `14`.',
            starter: `local defaults = { theme = "light", size = 14 }
local settings = { theme = "dark" }
print(settings.theme)
print(settings.size)`,
            expect: 'dark\n14',
            must: [[/setmetatable\s*\(/, 'Attach a metatable with `setmetatable`.'], [/__index\s*=\s*defaults/, 'Point `__index` at `defaults`.']],
            nudge: '`setmetatable(settings, { __index = defaults })`, before the prints.',
            hint: '`setmetatable(settings, { __index = defaults })`',
            sol: `local defaults = { theme = "light", size = 14 }
local settings = { theme = "dark" }
setmetatable(settings, { __index = defaults })
print(settings.theme)
print(settings.size)` },
          { t: 'code', q: 'Give `card` a `__tostring` that shows it as `7 of hearts`.',
            starter: `local card = { rank = 7, suit = "hearts" }

print(card)`,
            expect: '7 of hearts',
            must: [[/__tostring\s*=/, 'Use `__tostring`.']],
            nudge: 'The function is given the card, and returns the text.',
            hint: '`setmetatable(card, { __tostring = function (c) return c.rank .. " of " .. c.suit end })`',
            sol: `local card = { rank = 7, suit = "hearts" }
setmetatable(card, {
  __tostring = function (c)
    return c.rank .. " of " .. c.suit
  end,
})
print(card)` }
        ]
      },
      {
        id: 'lu9l2', title: 'Operators of your own', blurb: '+, == and < for your tables, and more besides',
        steps: [
          { t: 'learn', h: '__add',
            md: 'Lua can’t add two tables, unless their metatable says how. `__add` is the function to use for `+`. There are others for the rest: `__sub`, `__mul`, `__div` and more.',
            code: `local Money = {}
Money.__add = function (a, b)
  return setmetatable({ p = a.p + b.p }, Money)
end
local a = setmetatable({ p = 150 }, Money)
local b = setmetatable({ p = 75 }, Money)
print((a + b).p)` },
          { t: 'learn', h: '__eq and __lt',
            md: '`__eq` decides `==` between two tables, and `__lt` decides `<`. With `__lt`, `table.sort` can sort them too.',
            code: `local Card = {}
Card.__eq = function (a, b) return a.rank == b.rank end
Card.__lt = function (a, b) return a.rank < b.rank end
local function card(r)
  return setmetatable({ rank = r }, Card)
end

print(card(5) == card(5), card(2) < card(9))
local hand = { card(9), card(2), card(5) }
table.sort(hand)
print(hand[1].rank, hand[2].rank, hand[3].rank)` },
          { t: 'learn', h: '__len and __call',
            md: '`__len` decides what `#` gives, and `__call` lets a table be called like a function.',
            code: `local bag = setmetatable({ items = { "key", "map" } }, {
  __len = function (b) return #b.items end,
  __call = function (b, item)
    table.insert(b.items, item)
  end,
})
bag("rope")
print(#bag)` },
          { t: 'choice', q: 'Which metatable field decides what `a < b` does?',
            opts: ['`__lt`', '`__less`', '`__cmp`', '`__index`'], a: 0,
            why: '`__lt` is “less than”. `__le` is “less than or equal”, and `__eq` is “equal”.' },
          { t: 'code', q: 'Give `Time` an `__add` that adds two times, carrying the seconds over into minutes. The answer must be a `Time` too, so it can be printed.',
            starter: `local Time = {}
Time.__tostring = function (t)
  return t.m .. "m " .. t.s .. "s"
end

local function time(m, s)
  return setmetatable({ m = m, s = s }, Time)
end

print(time(1, 40) + time(2, 30))`,
            expect: '4m 10s',
            must: [[/__add\s*=/, 'Use `__add`.'], [/\/\/\s*60|%\s*60/, 'Carry the seconds over with `// 60` and `% 60`.']],
            nudge: 'Add the seconds together, then the minutes, plus however many whole minutes the seconds made.',
            hint: '`Time.__add = function (a, b) local s = a.s + b.s return time(a.m + b.m + s // 60, s % 60) end`',
            sol: `local Time = {}
Time.__tostring = function (t)
  return t.m .. "m " .. t.s .. "s"
end

local function time(m, s)
  return setmetatable({ m = m, s = s }, Time)
end

Time.__add = function (a, b)
  local s = a.s + b.s
  return time(a.m + b.m + s // 60, s % 60)
end

print(time(1, 40) + time(2, 30))` },
          { t: 'code', q: 'Give `Fruit` an `__lt` that compares by weight, so that `table.sort` puts the basket in order, lightest first.',
            starter: `local Fruit = {}
local function fruit(name, grams)
  return setmetatable({ name = name, grams = grams }, Fruit)
end

local basket = {
  fruit("melon", 900), fruit("fig", 50), fruit("pear", 180),
}
table.sort(basket)
for _, f in ipairs(basket) do print(f.name) end`,
            expect: 'fig\npear\nmelon',
            must: [[/__lt\s*=/, 'Use `__lt`.']],
            mustNot: [[/table\.sort\s*\(\s*basket\s*,/, 'Let `__lt` do the comparing, with no function given to `table.sort`.']],
            nudge: '`__lt` is given two fruits, and returns whether the first is lighter.',
            hint: '`Fruit.__lt = function (a, b) return a.grams < b.grams end`',
            sol: `local Fruit = {}
Fruit.__lt = function (a, b) return a.grams < b.grams end
local function fruit(name, grams)
  return setmetatable({ name = name, grams = grams }, Fruit)
end

local basket = {
  fruit("melon", 900), fruit("fig", 50), fruit("pear", 180),
}
table.sort(basket)
for _, f in ipairs(basket) do print(f.name) end` }
        ]
      },
      {
        id: 'lu9l3', title: 'Build: a vector type', blurb: 'Three stages: a vector that prints, adds and compares, then moves', build: true,
        steps: [
          { t: 'learn', h: 'Arrows for a game',
            md: 'Games move things around with vectors: an x and a y, added together for each step. This build makes a vector type whose values can be printed, added, scaled and compared like numbers.\n\nOne metatable, `Vec`, is shared by every vector. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Make a table `Vec`, and a function `vec` that makes a table with `x` and `y` and gives it `Vec` as its metatable. Give `Vec` a `__tostring` that shows a vector as `(3, 4)`.',
            starter: '',
            expect: '(3, 4)',
            must: [[/local\s+function\s+vec\s*\(/, 'Write `local function vec(x, y)`.'], [/setmetatable\s*\(/, 'Attach `Vec` with `setmetatable`.'], [/__tostring/, 'Give `Vec` a `__tostring`.']],
            nudge: '`setmetatable` returns the table it was given, so `vec` can return it straight away.',
            hint: '`return setmetatable({ x = x, y = y }, Vec)`, and `Vec.__tostring = function (v) return "(" .. v.x .. ", " .. v.y .. ")" end`. Then `print(vec(3, 4))`.',
            sol: LUA_VEC1 },
          { t: 'code', carry: true, q: 'Stage 2. Give `Vec` an `__add` that adds two vectors, a `__mul` that scales one by a number, and an `__eq` that compares them. Print `vec(1, 2) + vec(3, 4)` and `vec(1, 2) * 3`, then whether `vec(1, 2) == vec(1, 2)`, and whether `vec(1, 2) == vec(1, 3)`.',
            starter: LUA_VEC1 + `\n`,
            expect: '(3, 4)\n(4, 6)\t(3, 6)\ntrue\tfalse',
            must: [[/__add\s*=/, 'Use `__add`.'], [/__mul\s*=/, 'Use `__mul`.'], [/__eq\s*=/, 'Use `__eq`.']],
            nudge: 'Each returns a new vector, made with `vec`, apart from `__eq`, which returns `true` or `false`.',
            hint: '`Vec.__add = function (a, b) return vec(a.x + b.x, a.y + b.y) end`, `Vec.__mul = function (v, n) return vec(v.x * n, v.y * n) end`, and `Vec.__eq = function (a, b) return a.x == b.x and a.y == b.y end`.',
            sol: LUA_VEC2 },
          { t: 'code', carry: true, q: 'Stage 3. Give `Vec` a method `length`, so `vec(3, 4):length()` is `5.0`. Then start at `(0, 0)` and add a step of `(1, 2)` three times, and print where it ends.',
            starter: LUA_VEC2 + `\n`,
            expect: '(3, 4)\n(4, 6)\t(3, 6)\ntrue\tfalse\n5.0\n(3, 6)',
            must: [[/function\s+Vec:length\s*\(\s*\)/, 'Write the method as `function Vec:length()`.'], [/math\.sqrt/, 'Use `math.sqrt`.'], [/__index\s*=\s*Vec|Vec\.__index\s*=/, 'Methods need `Vec.__index = Vec`, so that each vector finds them.']],
            nudge: 'A method is found through `__index`, so `Vec.__index = Vec` must be set. The length is the square root of x squared plus y squared.',
            hint: '`function Vec:length() return math.sqrt(self.x ^ 2 + self.y ^ 2) end`. Then `local pos, step = vec(0, 0), vec(1, 2)`, `for _ = 1, 3 do pos = pos + step end`, `print(pos)`.',
            sol: LUA_VEC3,
            why: 'Every vector shares one metatable, so a new operator or method added to `Vec` works for all of them at once.' }
        ]
      }
    ]
  },
  {
    id: 'lu10', title: 'Objects',
    lessons: [
      {
        id: 'lu10l1', title: 'Classes, the Lua way', blurb: 'A table of methods, new objects that share it, and self',
        steps: [
          { t: 'learn', h: 'A class is a table',
            md: 'Lua has no `class` keyword. A class is a table of methods, set as its own `__index`, and each object is a table that has the class as its metatable. Anything an object doesn’t have, it finds in the class.',
            code: `local Dog = {}
Dog.__index = Dog

function Dog.new(name)
  local self = setmetatable({}, Dog)
  self.name = name
  return self
end

function Dog:speak()
  return self.name .. " says woof"
end

local rex = Dog.new("Rex")
print(rex:speak())` },
          { t: 'learn', h: 'The colon',
            md: '`function Dog:speak()` is short for `function Dog.speak(self)`, and `rex:speak()` is short for `Dog.speak(rex)`. The colon hands the object over as `self`.\n\nMix them up, with a dot where a colon should be, and `self` is missing.',
            code: `local Dog = {}
Dog.__index = Dog
function Dog:speak() return self.name .. " says woof" end

local rex = setmetatable({ name = "Rex" }, Dog)
print(rex:speak())
print(Dog.speak(rex))` },
          { t: 'learn', h: 'A dot by mistake', oops: true,
            md: '`rex.speak()` calls the method with nothing for `self`, so `self` is `nil`, and the program stops.',
            code: `local Dog = {}
Dog.__index = Dog
function Dog:speak() return self.name .. " says woof" end

local rex = setmetatable({ name = "Rex" }, Dog)
print(rex.speak())` },
          { t: 'learn', h: 'Each object, its own data',
            md: 'The methods are shared, in the class. The data, such as each counter’s `n`, is in each object.',
            code: `local Counter = {}
Counter.__index = Counter
function Counter.new()
  return setmetatable({ n = 0 }, Counter)
end
function Counter:up() self.n = self.n + 1 end

local a, b = Counter.new(), Counter.new()
a:up() a:up() b:up()
print(a.n, b.n)` },
          { t: 'choice', q: '`rex:speak()` is short for which of these?',
            opts: ['`rex.speak(rex)`', '`rex.speak()`', '`speak(rex)`', '`Dog.new(rex)`'], a: 0,
            why: 'The colon passes the object itself as the first value, which the method calls `self`.' },
          { t: 'code', q: 'Write a class `Box`, with `Box.new(w, h)` and a method `area`. Print the area of a 3 by 4 box.',
            starter: '',
            expect: '12',
            must: [[/Box\.__index\s*=\s*Box/, 'Start with `local Box = {}` and `Box.__index = Box`.'], [/function\s+Box\.new\s*\(/, 'Write `function Box.new(w, h)`.'], [/function\s+Box:area\s*\(\s*\)/, 'Write the method as `function Box:area()`.']],
            nudge: '`new` makes the object with `setmetatable`. `area` uses `self.w` and `self.h`.',
            hint: '`function Box.new(w, h) return setmetatable({ w = w, h = h }, Box) end` and `function Box:area() return self.w * self.h end`. Then `print(Box.new(3, 4):area())`.',
            sol: `local Box = {}
Box.__index = Box

function Box.new(w, h)
  return setmetatable({ w = w, h = h }, Box)
end

function Box:area()
  return self.w * self.h
end

print(Box.new(3, 4):area())` },
          { t: 'fix', q: 'This stops with an error. Fix the calls, so that it prints `2`.',
            starter: `local Counter = {}
Counter.__index = Counter
function Counter.new()
  return setmetatable({ n = 0 }, Counter)
end
function Counter:up() self.n = self.n + 1 end

local c = Counter.new()
c.up()
c.up()
print(c.n)`,
            expect: '2',
            must: [[/c:up\s*\(\s*\)[\s\S]*c:up\s*\(\s*\)/, 'Call the method with a colon: `c:up()`.']],
            nudge: 'Look at how `up` is called.',
            hint: '`c:up()`, twice.',
            sol: `local Counter = {}
Counter.__index = Counter
function Counter.new()
  return setmetatable({ n = 0 }, Counter)
end
function Counter:up() self.n = self.n + 1 end

local c = Counter.new()
c:up()
c:up()
print(c.n)` }
        ]
      },
      {
        id: 'lu10l2', title: 'Inheritance', blurb: 'A class that starts from another, and changes what it needs',
        steps: [
          { t: 'learn', h: 'One class from another',
            md: 'A subclass is a class whose own metatable points at the parent class. An object looks in its own class first, then in the parent. So a `Dog` can do everything an `Animal` can, and more.',
            code: `local Animal = {}
Animal.__index = Animal
function Animal.new(name)
  return setmetatable({ name = name }, Animal)
end
function Animal:eat() return self.name .. " eats" end

local Dog = setmetatable({}, { __index = Animal })
Dog.__index = Dog
function Dog.new(name)
  return setmetatable(Animal.new(name), Dog)
end
function Dog:fetch() return self.name .. " fetches" end

local rex = Dog.new("Rex")
print(rex:eat())
print(rex:fetch())` },
          { t: 'learn', h: 'Changing a method',
            md: 'A subclass can have its own version of a method. To build on the parent’s version, call it by name, handing over `self`: `Animal.speak(self)`.',
            code: `local Animal = {}
Animal.__index = Animal
function Animal:speak() return "..." end

local Cat = setmetatable({}, { __index = Animal })
Cat.__index = Cat
function Cat:speak()
  return "miaow " .. Animal.speak(self)
end

local tib = setmetatable({}, Cat)
print(tib:speak())` },
          { t: 'choice', q: 'An object of class `Dog` calls `rex:eat()`, and `Dog` has no `eat`. Where does Lua look next?',
            opts: ['In `Dog`’s parent, through `Dog`’s own metatable', 'Nowhere: it’s an error straight away', 'In every table in the program', 'In the global variables'], a: 0,
            why: 'The object’s `__index` is `Dog`. `Dog` doesn’t have it, so `Dog`’s own `__index`, the parent class, is asked.' },
          { t: 'code', q: '`Shape` has an `area` of 0, and a `describe` method. Make `Square` a subclass of `Shape`, with `Square.new(side)` and its own `area`.',
            starter: `local Shape = {}
Shape.__index = Shape
function Shape:area() return 0 end
function Shape:describe()
  return "area " .. self:area()
end

print(Square.new(3):describe())`,
            expect: 'area 9',
            must: [[/setmetatable\s*\(\s*\{\s*\}\s*,\s*\{\s*__index\s*=\s*Shape\s*\}\s*\)/, 'Make the subclass with `setmetatable({}, { __index = Shape })`.'], [/function\s+Square:area\s*\(/, 'Give `Square` its own `area`.']],
            nudge: 'Put the new class above the last line. `describe` is inherited, and its `self:area()` finds the square’s own `area`. Multiply, rather than using `^`, which always gives a decimal.',
            hint: '`local Square = setmetatable({}, { __index = Shape })`, `Square.__index = Square`, `function Square.new(side) return setmetatable({ side = side }, Square) end`, `function Square:area() return self.side * self.side end`.',
            sol: `local Shape = {}
Shape.__index = Shape
function Shape:area() return 0 end
function Shape:describe()
  return "area " .. self:area()
end

local Square = setmetatable({}, { __index = Shape })
Square.__index = Square
function Square.new(side)
  return setmetatable({ side = side }, Square)
end
function Square:area() return self.side * self.side end

print(Square.new(3):describe())` },
          { t: 'code', q: 'Give `Puppy` its own `speak`, which says what a `Dog` says, followed by ` (quietly)`. Build on `Dog.speak`, rather than writing the words out again.',
            starter: `local Dog = {}
Dog.__index = Dog
function Dog:speak() return self.name .. " says woof" end

local Puppy = setmetatable({}, { __index = Dog })
Puppy.__index = Puppy

local bo = setmetatable({ name = "Bo" }, Puppy)
print(bo:speak())`,
            expect: 'Bo says woof (quietly)',
            must: [[/Dog\.speak\s*\(\s*self\s*\)/, 'Build on the parent’s version: `Dog.speak(self)`.']],
            nudge: 'Write `function Puppy:speak()`, and call the parent’s method with a dot, handing over `self`.',
            hint: '`function Puppy:speak() return Dog.speak(self) .. " (quietly)" end`',
            sol: `local Dog = {}
Dog.__index = Dog
function Dog:speak() return self.name .. " says woof" end

local Puppy = setmetatable({}, { __index = Dog })
Puppy.__index = Puppy
function Puppy:speak()
  return Dog.speak(self) .. " (quietly)"
end

local bo = setmetatable({ name = "Bo" }, Puppy)
print(bo:speak())` }
        ]
      },
      {
        id: 'lu10l3', title: 'Build: a few pets', blurb: 'Three stages: an Animal class, a Dog that extends it, and a mixed list', build: true,
        steps: [
          { t: 'learn', h: 'Classes that share',
            md: 'This build makes an `Animal` class, then a `Dog` that adds a trick of its own and changes how it speaks. At the end, cats and dogs share one list, and each speaks in its own way.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write the class `Animal`, with `Animal.new(name, sound)` and a method `speak` that returns `Tib says miaow`. Make a cat, and print what it says.',
            starter: '',
            expect: 'Tib says miaow',
            must: [[/Animal\.__index\s*=\s*Animal/, 'Set `Animal.__index = Animal`.'], [/function\s+Animal\.new\s*\(/, 'Write `function Animal.new(name, sound)`.'], [/function\s+Animal:speak\s*\(/, 'Write `function Animal:speak()`.']],
            nudge: '`new` makes a table with the class as its metatable, and fills in `name` and `sound`.',
            hint: 'In `new`: `local self = setmetatable({}, Animal)`, set `self.name` and `self.sound`, `return self`. `speak` returns `self.name .. " says " .. self.sound`. Then `local cat = Animal.new("Tib", "miaow")` and `print(cat:speak())`.',
            sol: LUA_ZOO1 },
          { t: 'code', carry: true, q: 'Stage 2. Make `Dog` a subclass of `Animal`. `Dog.new(name)` makes an animal that says `woof`, and a dog can `fetch`. Make Rex, and print what he says and what he fetches.',
            starter: LUA_ZOO1 + `\n`,
            expect: 'Tib says miaow\nRex says woof\nRex fetches the ball',
            must: [[/__index\s*=\s*Animal\s*\}/, 'Make `Dog` with `setmetatable({}, { __index = Animal })`.'], [/Animal\.new\s*\(\s*name\s*,\s*"woof"\s*\)/, 'Let `Animal.new` make the dog: `Animal.new(name, "woof")`.'], [/function\s+Dog:fetch\s*\(/, 'Write `function Dog:fetch()`.']],
            nudge: 'Make the animal with `Animal.new`, then change its metatable to `Dog` with `setmetatable`.',
            hint: '`local Dog = setmetatable({}, { __index = Animal })`, `Dog.__index = Dog`, `function Dog.new(name) local self = Animal.new(name, "woof") return setmetatable(self, Dog) end`, and `function Dog:fetch() return self.name .. " fetches the ball" end`.',
            sol: LUA_ZOO2 },
          { t: 'code', carry: true, q: 'Stage 3. Give `Dog` its own `speak`, which adds `!` to what an animal says. Put the cat, Rex and a new dog called Fido in a list, and print what each says.',
            starter: LUA_ZOO2 + `\n`,
            expect: 'Tib says miaow\nRex says woof!\nRex fetches the ball\nTib says miaow\nRex says woof!\nFido says woof!',
            must: [[/function\s+Dog:speak\s*\(/, 'Write `function Dog:speak()`.'], [/Animal\.speak\s*\(\s*self\s*\)/, 'Build on `Animal.speak(self)`.']],
            nudge: 'Put `Dog:speak` right after `Dog:fetch`, so that Rex’s first line already uses it.',
            hint: '`function Dog:speak() return Animal.speak(self) .. "!" end`. Then `local pets = { cat, rex, Dog.new("Fido") }` and print `p:speak()` for each.',
            sol: LUA_ZOO3,
            why: 'One list holds cats and dogs, and each speaks in its own way: Lua finds the right `speak` for each object through its own metatable.' }
        ]
      }
    ]
  },
  {
    id: 'lu11', title: 'Coroutines',
    lessons: [
      {
        id: 'lu11l1', title: 'Pause and carry on', blurb: 'coroutine.create, resume and yield',
        steps: [
          { t: 'learn', h: 'A function that can pause',
            md: 'A coroutine is a function that can stop part-way, with `coroutine.yield`, and carry on later from the same place, when it’s resumed. Its local variables are kept while it waits.',
            code: `local co = coroutine.create(function ()
  print("one")
  coroutine.yield()
  print("two")
end)

coroutine.resume(co)
print("in between")
coroutine.resume(co)
print(coroutine.status(co))` },
          { t: 'learn', h: 'Values out',
            md: '`coroutine.yield(x)` hands `x` out to whoever resumed it. `resume` gives back `true`, then the yielded values.',
            code: `local co = coroutine.create(function ()
  coroutine.yield("red")
  coroutine.yield("amber")
  coroutine.yield("green")
end)

for _ = 1, 3 do
  local ok, colour = coroutine.resume(co)
  print(colour)
end` },
          { t: 'learn', h: 'Values in',
            md: 'It works the other way too. Values given to `resume` are what `yield` gives back inside the coroutine. The first `resume` passes its values in as the function’s parameters.',
            code: `local co = coroutine.create(function (a)
  print("got " .. a)
  local b = coroutine.yield()
  print("then " .. b)
end)

coroutine.resume(co, "apple")
coroutine.resume(co, "pear")` },
          { t: 'learn', h: 'When it finishes',
            md: 'When the function ends, the coroutine is `dead`. Resuming it again gives `false` and a message, not an error.',
            code: `local co = coroutine.create(function () end)
coroutine.resume(co)
print(coroutine.status(co))
print(coroutine.resume(co))` },
          { t: 'choice', q: 'What does `coroutine.status(co)` say after its function has run to the end?',
            opts: ['dead', 'suspended', 'running', 'finished'], a: 0,
            why: '`suspended` means paused, or not yet started. `dead` means its function has returned.' },
          { t: 'code', q: 'Make a coroutine that yields `3`, `2` and `1`, one at a time. Resume it three times, printing each number, then print `Lift-off!`.',
            starter: '',
            expect: '3\n2\n1\nLift-off!',
            must: [[/coroutine\.create\s*\(/, 'Make it with `coroutine.create`.'], [/coroutine\.yield\s*\(/, 'Hand out each number with `coroutine.yield`.'], [/coroutine\.resume\s*\(/, 'Get each one with `coroutine.resume`.']],
            nudge: 'Inside, a `for` loop counting down, yielding each number.',
            hint: '`local co = coroutine.create(function () for i = 3, 1, -1 do coroutine.yield(i) end end)`, then three times: `local ok, n = coroutine.resume(co)` and `print(n)`.',
            sol: `local co = coroutine.create(function ()
  for i = 3, 1, -1 do
    coroutine.yield(i)
  end
end)

for _ = 1, 3 do
  local ok, n = coroutine.resume(co)
  print(n)
end
print("Lift-off!")` },
          { t: 'code', q: 'Make a coroutine that keeps a running total: each value resumed into it is added on, and the new total is yielded back. Send in 5, 10 and 20, printing each total.',
            starter: '',
            expect: '5\n15\n35',
            must: [[/coroutine\.yield\s*\(\s*total\s*\)|coroutine\.yield\s*\(\s*\w+\s*\)/, 'Yield the total back out.'], [/coroutine\.resume\s*\(\s*\w+\s*,/, 'Send each number in with `coroutine.resume(co, n)`.']],
            nudge: 'The function’s parameter is the first number. After that, each `yield` gives back the next one.',
            hint: '`local co = coroutine.create(function (n) local total = 0 while true do total = total + n n = coroutine.yield(total) end end)`. Then, for 5, 10 and 20, `local ok, t = coroutine.resume(co, n)` and `print(t)`.',
            sol: `local co = coroutine.create(function (n)
  local total = 0
  while true do
    total = total + n
    n = coroutine.yield(total)
  end
end)

for _, n in ipairs({ 5, 10, 20 }) do
  local ok, t = coroutine.resume(co, n)
  print(t)
end` }
        ]
      },
      {
        id: 'lu11l2', title: 'Generators', blurb: 'coroutine.wrap, and loops over anything',
        steps: [
          { t: 'learn', h: 'coroutine.wrap',
            md: '`coroutine.wrap` makes a coroutine you call like a function: each call resumes it, and gives back what it yields, with no `true` in front.',
            code: `local next = coroutine.wrap(function ()
  coroutine.yield("a")
  coroutine.yield("b")
end)
print(next())
print(next())` },
          { t: 'learn', h: 'A loop of your own',
            md: 'A generic `for` loop calls a function until it gives back `nil`. A wrapped coroutine is exactly that, so it can drive a loop over anything you can work out one step at a time.',
            code: `local function evens(limit)
  return coroutine.wrap(function ()
    for n = 2, limit, 2 do
      coroutine.yield(n)
    end
  end)
end

for n in evens(8) do print(n) end` },
          { t: 'learn', h: 'Without a list',
            md: 'A generator works out each value only when it’s asked for. This one makes squares as the loop goes, and stops when they pass 50. No list is ever built.',
            code: `local function squares()
  return coroutine.wrap(function ()
    local n = 1
    while true do
      coroutine.yield(n * n)
      n = n + 1
    end
  end)
end

for sq in squares() do
  if sq > 50 then break end
  print(sq)
end` },
          { t: 'choice', q: 'How does a `for … in` loop over a wrapped coroutine know when to stop?',
            opts: ['The coroutine finishes, so the call gives back nothing: nil', 'It counts how many times yield appears', 'It always stops after 10 turns of the loop', 'The coroutine prints “stop” when it’s done'], a: 0,
            why: 'When the function ends, the call returns no values, so the loop variable is `nil`, and the loop ends.' },
          { t: 'code', q: 'Write `countdown`, which returns a generator for the numbers from `n` down to 1. Use it in a loop.',
            starter: `local function countdown(n)
end

for i in countdown(3) do print(i) end`,
            expect: '3\n2\n1',
            must: [[/coroutine\.wrap\s*\(/, 'Use `coroutine.wrap`.']],
            nudge: 'Return a wrapped function that yields each number.',
            hint: '`return coroutine.wrap(function () for i = n, 1, -1 do coroutine.yield(i) end end)`',
            sol: `local function countdown(n)
  return coroutine.wrap(function ()
    for i = n, 1, -1 do
      coroutine.yield(i)
    end
  end)
end

for i in countdown(3) do print(i) end` },
          { t: 'code', q: 'Write `fib`, a generator for the Fibonacci numbers, 1, 1, 2, 3, 5 and on, without end. Print the ones below 30.',
            starter: `local function fib()
end

for n in fib() do
  if n >= 30 then break end
  print(n)
end`,
            expect: '1\n1\n2\n3\n5\n8\n13\n21',
            must: [[/coroutine\.wrap\s*\(/, 'Use `coroutine.wrap`.'], [/while\s+true/, 'Keep going for ever with `while true do`; the loop outside decides when to stop.']],
            nudge: 'Keep two numbers, `a` and `b`. Yield `a`, then move both along one step.',
            hint: '`local a, b = 1, 1`, then `while true do coroutine.yield(a) a, b = b, a + b end`.',
            sol: `local function fib()
  return coroutine.wrap(function ()
    local a, b = 1, 1
    while true do
      coroutine.yield(a)
      a, b = b, a + b
    end
  end)
end

for n in fib() do
  if n >= 30 then break end
  print(n)
end` }
        ]
      },
      {
        id: 'lu11l3', title: 'Build: taking turns', blurb: 'Three stages: one character’s script, several taking turns, and scripts that know the turn', build: true,
        steps: [
          { t: 'learn', h: 'Scripts that wait',
            md: 'Games often give each character a script: walk, look, rest. As a coroutine, each script reads straight down, and pauses after every action until its next turn.\n\nThis build runs several scripts, one action at a time each. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Make a coroutine for a guard that yields `walk`, `look` and `rest`. Resume it until it has nothing more to give, printing `Guard: walk` and so on.',
            starter: '',
            expect: 'Guard: walk\nGuard: look\nGuard: rest',
            must: [[/coroutine\.create\s*\(/, 'Make it with `coroutine.create`.'], [/while\s+true|repeat/, 'Resume it in a loop until there’s no action.']],
            nudge: 'When the script has finished, `resume` gives back `true` and nothing else, so the action is `nil`.',
            hint: '`while true do local ok, action = coroutine.resume(guard) if not action then break end print("Guard: " .. action) end`',
            sol: LUA_TURN1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `actor`, which makes a record with a `name` and a coroutine that yields each of a list of actions. Give the guard three actions and a cat one, `sleep`, and let them take turns, one action each, until both are done.',
            starter: LUA_TURN1 + `\n`,
            expect: 'Guard: walk\nGuard: look\nGuard: rest\nGuard: walk\nCat: sleep\nGuard: look\nGuard: rest',
            must: [[/local\s+function\s+actor\s*\(/, 'Write `local function actor(name, actions)`.'], [/coroutine\.status\s*\(/, 'Skip finished scripts with `coroutine.status`.']],
            nudge: 'Go round the actors again and again. Keep a flag that says whether anyone did anything this round.',
            hint: '`local busy = true`, `while busy do busy = false`, then for each actor that isn’t `dead`, resume it, and if it gave an action, print it and set `busy = true`.',
            sol: LUA_TURN1 + `\n` + LUA_TURN2 },
          { t: 'code', carry: true, q: 'Stage 3. Now each script is a function that’s given the turn number, through `resume`, and decides what to do. The guard walks on odd turns and looks on even ones. The owl watches, but hoots on turn 3. Both stop after turn 3. Run four turns, printing `1 Guard: walk` and so on. (Replace stage 2.)',
            starter: LUA_TURN1 + `\n` + LUA_TURN2 + `\n`,
            expect: 'Guard: walk\nGuard: look\nGuard: rest\n1 Guard: walk\n1 Owl: watch\n2 Guard: look\n2 Owl: watch\n3 Guard: walk\n3 Owl: hoot',
            must: [[/coroutine\.resume\s*\(\s*\w+\.co\s*,\s*turn\s*\)/, 'Pass the turn in: `coroutine.resume(a.co, turn)`.'], [/turn\s*=\s*coroutine\.yield/, 'Take the next turn number from `yield`: `turn = coroutine.yield(…)`.']],
            nudge: 'The first `resume` passes the turn in as the function’s parameter. After that, each `yield` gives back the next one.',
            hint: 'Each script: `function (turn) while turn <= 3 do turn = coroutine.yield(turn % 2 == 1 and "walk" or "look") end end`. Then `for turn = 1, 4 do`, resuming each live actor with `coroutine.resume(a.co, turn)`.',
            sol: LUA_TURN1 + `\n` + LUA_TURN3,
            why: 'Each script reads like a story, top to bottom, and the loop outside decides when each one gets its turn. That’s how many games run their characters.' }
        ]
      }
    ]
  },
  {
    id: 'lu12', title: 'Modules and a game',
    lessons: [
      {
        id: 'lu12l1', title: 'Modules', blurb: 'One file, one table of functions, and require',
        steps: [
          { t: 'learn', h: 'A file that returns a table',
            md: 'A Lua module is a file that builds a table of functions and returns it. Another file loads it with `require`, by name, without the `.lua`. Everything else in the module stays `local`, and private.\n\nLoop has one file per lesson, so here the module is written inside the program, as a function that’s called straight away. On your own computer, the part inside the function would be a file of its own, `stack.lua`.',
            code: `-- stack.lua would hold the inside of this function
local stack = (function ()
  local M = {}
  function M.new() return {} end
  function M.push(s, v) table.insert(s, v) end
  function M.pop(s) return table.remove(s) end
  return M
end)()
-- main.lua would say: local stack = require("stack")

local s = stack.new()
stack.push(s, "a")
stack.push(s, "b")
print(stack.pop(s), #s)` },
          { t: 'learn', h: 'Private parts',
            md: 'A `local` inside the module can’t be seen from outside, so a module can keep helpers and data to itself. Only what’s put in the returned table can be used.',
            code: `local greet = (function ()
  local M = {}
  local count = 0
  local function shout(s) return s:upper() end
  function M.hello(name)
    count = count + 1
    return shout("hello, " .. name) .. " #" .. count
  end
  return M
end)()

print(greet.hello("Ann"))
print(greet.hello("Bo"))
print(greet.shout, greet.count)` },
          { t: 'learn', h: 'require runs it once',
            md: 'The first `require("stack")` runs `stack.lua` and keeps what it returned. Later calls hand back the same table, so a module is only ever loaded once, however many files ask for it.\n\nLua looks for the file in the folders listed in `package.path`, which starts with the folder you run `lua` from.' },
          { t: 'choice', q: 'What does a module file usually end with?',
            opts: ['`return M`, the table of its functions', '`print(M)`, to show what it holds', '`require(M)`, to load itself', '`end module`, to close it'], a: 0,
            why: 'What the file returns is what `require` hands back to whoever asked for it.' },
          { t: 'code', q: 'Make a module `temp`, written as a function called straight away, with two functions: `toF` and `toC`. Print `temp.toF(100)` and `temp.toC(212)`.',
            starter: `local temp = (function ()
  local M = {}
  return M
end)()
`,
            expect: '212.0\n100.0',
            must: [[/function\s+M\.toF\s*\(|M\.toF\s*=\s*function/, 'Add `function M.toF(c)`.'], [/function\s+M\.toC\s*\(|M\.toC\s*=\s*function/, 'Add `function M.toC(f)`.']],
            nudge: 'Fahrenheit is times 9, divided by 5, plus 32. Celsius is the other way: minus 32, times 5, divided by 9.',
            hint: '`function M.toF(c) return c * 9 / 5 + 32 end` and `function M.toC(f) return (f - 32) * 5 / 9 end`, between `local M = {}` and `return M`.',
            sol: `local temp = (function ()
  local M = {}
  function M.toF(c) return c * 9 / 5 + 32 end
  function M.toC(f) return (f - 32) * 5 / 9 end
  return M
end)()

print(temp.toF(100))
print(temp.toC(212))` },
          { t: 'code', q: 'Make a module `ids` that hands out numbered ids: `ids.next("user")` gives `user1`, then `user2`, and so on. Keep the count private.',
            starter: `local ids = (function ()
  local M = {}
  return M
end)()

print(ids.next("user"))
print(ids.next("user"))
print(ids.next("order"))
print(ids.count)`,
            expect: 'user1\nuser2\norder3\nnil',
            must: [[/local\s+count\s*=\s*0/, 'Keep the count in a local: `local count = 0`.'], [/function\s+M\.next\s*\(|M\.next\s*=\s*function/, 'Add `function M.next(prefix)`.']],
            nudge: 'The count lives inside the function, beside `M`, not in it.',
            hint: '`local count = 0`, then `function M.next(prefix) count = count + 1 return prefix .. count end`.',
            sol: `local ids = (function ()
  local M = {}
  local count = 0
  function M.next(prefix)
    count = count + 1
    return prefix .. count
  end
  return M
end)()

print(ids.next("user"))
print(ids.next("user"))
print(ids.next("order"))
print(ids.count)` }
        ]
      },
      {
        id: 'lu12l2', title: 'Numbers for games', blurb: 'Rounding, keeping in range, distance, and wrapping round',
        steps: [
          { t: 'learn', h: 'Rounding',
            md: '`math.floor` rounds down, and `math.ceil` rounds up. Lua has no `round`, so add a half and round down. `math.abs` drops the minus sign.',
            code: `print(math.floor(2.7), math.ceil(2.1))
print(math.floor(2.5 + 0.5), math.floor(2.4 + 0.5))
print(math.abs(-7))` },
          { t: 'learn', h: 'Keeping in range',
            md: '`math.max` and `math.min` together keep a number between two limits, which is how health stays between 0 and its maximum.',
            code: `local function clamp(x, lo, hi)
  return math.max(lo, math.min(hi, x))
end
print(clamp(120, 0, 100), clamp(-5, 0, 100))
print(clamp(42, 0, 100))` },
          { t: 'learn', h: 'Distance',
            md: 'The distance between two points comes from Pythagoras: the square root of the two differences, squared and added. `math.huge` is bigger than any number, which makes it a good start when looking for the nearest.',
            code: `local function dist(x1, y1, x2, y2)
  return math.sqrt((x2 - x1) ^ 2 + (y2 - y1) ^ 2)
end
print(dist(0, 0, 3, 4))
print(math.huge > 1000000)` },
          { t: 'learn', h: 'Wrapping round',
            md: '`%` wraps a number round, which is how something leaving the right of the screen comes back on the left. In Lua, `%` never gives a negative answer for a positive width, so it works going left too.\n\n`math.random(1, 6)` rolls a dice. Its numbers are different in each version of Lua, so no task here depends on them.',
            code: `local width = 10
print((9 + 3) % width)
print((2 - 5) % width)` },
          { t: 'choice', q: 'What does `math.floor(-2.5)` give?',
            opts: ['-3', '-2', '-2.5', '2'], a: 0,
            why: '`math.floor` rounds down, towards minus infinity, so -2.5 goes down to -3.' },
          { t: 'code', q: 'Write `heal`, which adds to a player’s `hp`, but never past their `max`. Print the hp after healing 30, then after healing 30 again.',
            starter: `local player = { hp = 50, max = 100 }

local function heal(p, amount)
end

heal(player, 30)
print(player.hp)
heal(player, 30)
print(player.hp)`,
            expect: '80\n100',
            must: [[/math\.min\s*\(/, 'Keep it under the limit with `math.min`.']],
            nudge: 'The new hp is the smaller of the hp plus the amount, and the maximum.',
            hint: '`p.hp = math.min(p.max, p.hp + amount)`',
            sol: `local player = { hp = 50, max = 100 }

local function heal(p, amount)
  p.hp = math.min(p.max, p.hp + amount)
end

heal(player, 30)
print(player.hp)
heal(player, 30)
print(player.hp)` },
          { t: 'code', q: 'Find the nearest coin to the player at `(0, 0)`, and print its name.',
            starter: `local coins = {
  { name = "gold", x = 6, y = 8 },
  { name = "silver", x = -3, y = 4 },
  { name = "copper", x = 5, y = 5 },
}
`,
            expect: 'silver',
            must: [[/math\.huge/, 'Start the best distance at `math.huge`.'], [/math\.sqrt/, 'Work out each distance with `math.sqrt`.']],
            nudge: 'Keep the best distance so far, and the coin that had it.',
            hint: '`local best, bestD = nil, math.huge`. For each coin, `local d = math.sqrt(c.x ^ 2 + c.y ^ 2)`, and `if d < bestD then best, bestD = c, d end`. Then `print(best.name)`.',
            sol: `local coins = {
  { name = "gold", x = 6, y = 8 },
  { name = "silver", x = -3, y = 4 },
  { name = "copper", x = 5, y = 5 },
}
local best, bestD = nil, math.huge
for _, c in ipairs(coins) do
  local d = math.sqrt(c.x ^ 2 + c.y ^ 2)
  if d < bestD then best, bestD = c, d end
end
print(best.name)` }
        ]
      },
      {
        id: 'lu12l3', title: 'Build: a dungeon fight', blurb: 'Three stages: characters, monsters that drop loot, and a fight to the end', build: true,
        steps: [
          { t: 'learn', h: 'Everything together',
            md: 'The last build of the level is a fight in a dungeon. A `Character` class holds health and power, a `Monster` class extends it with loot, and a fight takes turns until one side falls.\n\nThe dice rolls are given as a list, so the fight comes out the same every time. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write the class `Character`, with `name`, `hp` and `power`, a `__tostring` that shows `Rat (2 hp)`, a method `alive`, and a method `hit`, which takes another character and a dice roll, does `power` plus the roll in damage, never taking hp below 0, and returns the damage. Ann hits a rat with a roll of 1.',
            starter: '',
            expect: '3\tRat (2 hp)\ttrue',
            must: [[/Character\.__index\s*=\s*Character/, 'Set `Character.__index = Character`.'], [/function\s+Character:hit\s*\(/, 'Write `function Character:hit(other, roll)`.'], [/math\.max\s*\(\s*0/, 'Keep hp from going below 0 with `math.max(0, …)`.']],
            nudge: '`alive` returns whether `hp` is above 0. `hit` changes the other character’s hp.',
            hint: 'In `hit`: `local damage = self.power + roll`, `other.hp = math.max(0, other.hp - damage)`, `return damage`. Make Ann with 12 hp and power 2, a rat with 5 and 1, and `print(ann:hit(rat, 1), rat, rat:alive())`.',
            sol: LUA_GAME1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `Monster`, a subclass of `Character` with `loot`, and a method `drop`, which says `Goblin drops a coin`. It shows itself the same way as a character. Make a goblin with 9 hp, power 2 and a coin.',
            starter: LUA_GAME1 + `\n`,
            expect: '3\tRat (2 hp)\ttrue\nGoblin (9 hp)\ttrue\nGoblin drops a coin',
            must: [[/__index\s*=\s*Character\s*\}/, 'Make `Monster` with `setmetatable({}, { __index = Character })`.'], [/Monster\.__tostring\s*=\s*Character\.__tostring/, 'Metatable fields aren’t inherited: copy it with `Monster.__tostring = Character.__tostring`.'], [/function\s+Monster:drop\s*\(/, 'Write `function Monster:drop()`.']],
            nudge: '`__tostring` is read from the monster’s own metatable, `Monster`, not through `__index`, so `Monster` needs its own copy.',
            hint: '`function Monster.new(name, hp, power, loot) local m = Character.new(name, hp, power) m.loot = loot return setmetatable(m, Monster) end`, and `function Monster:drop() return self.name .. " drops " .. self.loot end`.',
            sol: LUA_GAME2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `fight`, which takes two characters and a list of rolls. They take turns, the first going first, each using the next roll, going back to the start of the list when it runs out. Print every hit, then who won and their hp, and if the goblin fell, what it dropped.',
            starter: LUA_GAME2 + `\n`,
            expect: '3\tRat (2 hp)\ttrue\nGoblin (9 hp)\ttrue\nGoblin drops a coin\nAnn hits Goblin for 5\nGoblin hits Ann for 3\nAnn hits Goblin for 4\nAnn wins, with 9 hp left\nGoblin drops a coin',
            must: [[/local\s+function\s+fight\s*\(/, 'Write `local function fight(a, b, rolls)`.'], [/%\s*#rolls/, 'Go back to the start of the rolls with `% #rolls`.'], [/:alive\s*\(\s*\)/, 'Keep going while both are alive.']],
            nudge: 'On odd turns `a` attacks, on even turns `b`. The roll for turn `t` is `rolls[(t - 1) % #rolls + 1]`.',
            hint: '`local turn = 1`, `while a:alive() and b:alive() do`, pick the attacker and target, take the roll, `local dmg = attacker:hit(target, roll)`, print the line, `turn = turn + 1`. Return whichever is alive. Then `local winner = fight(ann, goblin, { 3, 1, 2 })`.',
            sol: LUA_GAME3,
            why: 'That completes Level 3. Metatables, classes, coroutines and modules, used together in a small game. From here, LÖVE or Roblox will feel familiar: they’re built from the same pieces.' }
        ]
      }
    ]
  }
);
