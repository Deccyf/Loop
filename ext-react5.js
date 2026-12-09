/* React, Level 5, Expert (units 17 to 20): hooks of your own with tests that prove them (Vitest's test and expect, React Testing
   Library's renderHook and act, fake timers and spies, and tests that must catch a broken copy of the code); forms done properly
   (messages tied to their boxes, focus on the first problem, the server's answer); speed by measuring (state moved down, slow parts
   handed in as children, keys, and lists that draw only the rows in view); and accessibility as a habit (names, roles and states,
   arrow keys and roving focus, live regions, and focus that's never lost).
   The practice engine gained a small test runner: a file with tests and no App shows the runner's report, with Vitest's own wording
   for each failure. A task can carry `probe` (tests of the checker's own, run against the learner's hook) and flow steps `probes`,
   `mutant` (the learner's tests must fail on a broken copy), `focus` and `scroll`; dom rules can check `name` and `described`.
   Checked against the Vitest, React Testing Library and React documentation, and against Vitest 5.1 and React 19.3 themselves,
   on 9 December 2026. */
var R5_TIMP = `import { test, expect } from 'vitest';
import { renderHook, act }
  from '@testing-library/react';
`;
var R5_TIMPV = `import { test, expect, vi } from 'vitest';
import { renderHook, act }
  from '@testing-library/react';
`;
/* r17l1: a counter, tested */
var R5_COUNTER = `import { useState } from 'react';
` + R5_TIMP + `
function useCounter(start) {
  const [count, setCount] = useState(start);
  const inc = () => setCount((c) => c + 1);
  return { count, inc };
}
`;
var R5_T_START = `
test("starts at the number given", () => {
  const { result } = renderHook(() =>
    useCounter(5));
  expect(result.current.count).toBe(5);
});
`;
var R5_T_UP = `
test("counts up by one", () => {
  const { result } = renderHook(() =>
    useCounter(5));
  act(() => result.current.inc());
  expect(result.current.count).toBe(6);
});
`;
var R5_STEPPER = `import { useState } from 'react';
` + R5_TIMP + `
function useCounter(start, step) {
  const [count, setCount] = useState(start);
  const inc = () => setCount((c) => c + step);
  const reset = () => setCount(start);
  return { count, inc, reset };
}
`;
var R5_STEPPER_T = R5_STEPPER + `
test("starts at start", () => {
  const { result } = renderHook(() =>
    useCounter(5, 2));
  expect(result.current.count).toBe(5);
});

test("inc adds the step", () => {
  const { result } = renderHook(() =>
    useCounter(5, 2));
  act(() => result.current.inc());
  expect(result.current.count).toBe(7);
});

test("reset goes back to start", () => {
  const { result } = renderHook(() =>
    useCounter(5, 2));
  act(() => result.current.inc());
  act(() => result.current.reset());
  expect(result.current.count).toBe(5);
});
`;
/* r17l2: props, time and spies */
var R5_PREV = `import { useRef, useEffect } from 'react';
import { test, expect } from 'vitest';
import { renderHook }
  from '@testing-library/react';

function usePrevious(value) {
  const ref = useRef(undefined);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref.current;
}

test("gives the value from before", () => {
  const { result, rerender } = renderHook(
    ({ v }) => usePrevious(v),
    { initialProps: { v: 1 } });
  expect(result.current).toBeUndefined();
  rerender({ v: 2 });
  expect(result.current).toBe(1);
});`;
var R5_DEBOUNCE = `import { useState, useEffect } from 'react';
` + R5_TIMPV + `
function useDebounced(value, ms) {
  const [later, setLater] = useState(value);
  useEffect(() => {
    const id = setTimeout(
      () => setLater(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return later;
}

test("catches up after a pause", () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(
    ({ v }) => useDebounced(v, 300),
    { initialProps: { v: "t" } });
  rerender({ v: "te" });
  expect(result.current).toBe("t");
  act(() => vi.advanceTimersByTime(299));
  expect(result.current).toBe("t");
  act(() => vi.advanceTimersByTime(1));
  expect(result.current).toBe("te");
  vi.useRealTimers();
});`;
var R5_INTERVAL = `import { useEffect } from 'react';
` + R5_TIMPV + `
function useInterval(callback, ms) {
  useEffect(() => {
    const id = setInterval(callback, ms);
    return () => clearInterval(id);
  }, [callback, ms]);
}

test("calls back once a second", () => {
  vi.useFakeTimers();
  const tick = vi.fn();
  renderHook(() => useInterval(tick, 1000));
  act(() => vi.advanceTimersByTime(3000));
  expect(tick).toHaveBeenCalledTimes(3);
  vi.useRealTimers();
});`;
var R5_TOGGLE = (imp, flip) => `import { ` + imp + ` } from 'react';
` + R5_TIMP + `
function useToggle(start) {
  const [on, setOn] = useState(start);
` + flip + `  return [on, flip];
}
`;
var R5_FLIP = `  const flip = () => setOn((o) => !o);
`;
var R5_FLIP_CB = `  const flip = useCallback(
    () => setOn((o) => !o), []);
`;
var R5_T_FLIPS = `
test("flips on and off", () => {
  const { result } = renderHook(() =>
    useToggle(false));
  act(() => result.current[1]());
  expect(result.current[0]).toBe(true);
  act(() => result.current[1]());
  expect(result.current[0]).toBe(false);
});
`;
var R5_T_SAME = `
test("flip stays the same function", () => {
  const { result, rerender } = renderHook(
    () => useToggle(false));
  const first = result.current[1];
  rerender();
  expect(result.current[1]).toBe(first);
});
`;
var R5_AUTOSAVE = `import { useEffect } from 'react';
` + R5_TIMPV + `
function useAutosave(text, save) {
  useEffect(() => {
    const id = setTimeout(
      () => save(text), 1000);
    return () => clearTimeout(id);
  }, [text, save]);
}
`;
var R5_AUTOSAVE_T = R5_AUTOSAVE + `
test("waits for the pause", () => {
  vi.useFakeTimers();
  const save = vi.fn();
  renderHook(() => useAutosave("a", save));
  act(() => vi.advanceTimersByTime(999));
  expect(save).not.toHaveBeenCalled();
  vi.useRealTimers();
});

test("saves the last text, once", () => {
  vi.useFakeTimers();
  const save = vi.fn();
  const { rerender } = renderHook(
    ({ t }) => useAutosave(t, save),
    { initialProps: { t: "a" } });
  rerender({ t: "ab" });
  rerender({ t: "abc" });
  act(() => vi.advanceTimersByTime(1000));
  expect(save).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledWith("abc");
  vi.useRealTimers();
});
`;
/* r17l3: a quiz hook, built with its tests */
var R5_QHEAD = (imp, vi) => `import { ` + imp + ` } from 'react';
` + (vi ? R5_TIMPV : R5_TIMP) + `
const QUESTIONS = [
  { q: "2 + 2", answer: "4" },
  { q: "Legs on a spider", answer: "8" },
];
`;
var R5_Q_ANSWER = `  function answer(choice) {
    if (questions[index].answer === choice) {
      setScore((s) => s + 1);
    }
    setIndex((i) => i + 1);
  }
  return { index, score, answer };
}
`;
var R5_Q_TESTS1 = `
test("starts at the first question", () => {
  const { result } = renderHook(() =>
    useQuiz(QUESTIONS));
  expect(result.current.index).toBe(0);
  expect(result.current.score).toBe(0);
});

test("a right answer scores, moves on", () => {
  const { result } = renderHook(() =>
    useQuiz(QUESTIONS));
  act(() => result.current.answer("4"));
  expect(result.current.score).toBe(1);
  expect(result.current.index).toBe(1);
});
`;
var R5_Q1 = R5_QHEAD('useState') + `
function useQuiz(questions) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
` + R5_Q_ANSWER + R5_Q_TESTS1;
var R5_Q_ANSWER2 = `  const finished = index >= questions.length;
  const question = finished
    ? null : questions[index];
  function answer(choice) {
    if (finished) return;
    if (question.answer === choice) {
      setScore((s) => s + 1);
    }
    setIndex((i) => i + 1);
  }
  return { index, score, question,
    finished, answer };
}
`;
var R5_Q_TEST2 = `
test("nothing counts once it's over", () => {
  const { result } = renderHook(() =>
    useQuiz(QUESTIONS));
  act(() => result.current.answer("4"));
  act(() => result.current.answer("8"));
  expect(result.current.finished).toBe(true);
  act(() => result.current.answer("8"));
  expect(result.current.score).toBe(2);
  expect(result.current.question).toBeNull();
});
`;
var R5_Q2 = R5_QHEAD('useState') + `
function useQuiz(questions) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
` + R5_Q_ANSWER2 + R5_Q_TESTS1 + R5_Q_TEST2;
var R5_Q3 = R5_QHEAD('useState, useEffect', true) + `
function useQuiz(questions, seconds = 30) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
` + R5_Q_ANSWER2.replace(`  function answer`, `  useEffect(() => {
    if (finished) return;
    const id = setTimeout(() => {
      setIndex((i) => i + 1);
    }, seconds * 1000);
    return () => clearTimeout(id);
  }, [index, finished, seconds]);
  function answer`) + R5_Q_TESTS1 + R5_Q_TEST2 + `
test("moves on when time is up", () => {
  vi.useFakeTimers();
  const { result } = renderHook(() =>
    useQuiz(QUESTIONS, 10));
  act(() => vi.advanceTimersByTime(9999));
  expect(result.current.index).toBe(0);
  act(() => vi.advanceTimersByTime(1));
  expect(result.current.index).toBe(1);
  expect(result.current.score).toBe(0);
  vi.useRealTimers();
});
`;
/* the checker's own tests for the quiz, one set for each stage */
var R5_QP = `const QS = [{ q: "a", answer: "x" },
  { q: "b", answer: "y" }, { q: "c", answer: "z" }];
const quiz = (s) => renderHook(() => useQuiz(QS, s));
test("useQuiz should start with index 0 and score 0", () => {
  const { result } = quiz(60);
  expect(result.current.index).toBe(0);
  expect(result.current.score).toBe(0);
});
test("A right answer should add a point and move to the next question", () => {
  const { result } = quiz(60);
  act(() => result.current.answer("x"));
  expect(result.current.score).toBe(1);
  expect(result.current.index).toBe(1);
});
test("A wrong answer should move on, with no point", () => {
  const { result } = quiz(60);
  act(() => result.current.answer("y"));
  expect(result.current.score).toBe(0);
  expect(result.current.index).toBe(1);
});
test("answer should check the question it is on now, not the first one", () => {
  const { result } = quiz(60);
  act(() => result.current.answer("x"));
  act(() => result.current.answer("y"));
  expect(result.current.score).toBe(2);
});
`;
var R5_QP2 = R5_QP + `test("finished should be false at the start, and question should be the first question", () => {
  const { result } = quiz(60);
  expect(result.current.finished).toBe(false);
  expect(result.current.question).toEqual(QS[0]);
});
test("After the last answer, finished should be true and question should be null", () => {
  const { result } = quiz(60);
  ["x", "y", "z"].forEach((c) => act(() => result.current.answer(c)));
  expect(result.current.finished).toBe(true);
  expect(result.current.question).toBeNull();
});
test("Once finished, answer should change nothing: not the score, and not the index", () => {
  const { result } = quiz(60);
  ["x", "y", "z"].forEach((c) => act(() => result.current.answer(c)));
  act(() => result.current.answer("z"));
  expect(result.current.score).toBe(3);
  expect(result.current.index).toBe(3);
});
`;
var R5_QP3 = R5_QP2 + `test("With a limit of 10 seconds, the quiz should still be on question 0 after 9.999 seconds, and on question 1 after 10", () => {
  vi.useFakeTimers();
  const { result } = quiz(10);
  act(() => vi.advanceTimersByTime(9999));
  expect(result.current.index).toBe(0);
  act(() => vi.advanceTimersByTime(1));
  expect(result.current.index).toBe(1);
  expect(result.current.score).toBe(0);
  vi.useRealTimers();
});
test("Answering should start the clock again for the next question", () => {
  vi.useFakeTimers();
  const { result } = quiz(10);
  act(() => vi.advanceTimersByTime(6000));
  act(() => result.current.answer("x"));
  act(() => vi.advanceTimersByTime(9999));
  expect(result.current.index).toBe(1);
  act(() => vi.advanceTimersByTime(1));
  expect(result.current.index).toBe(2);
  vi.useRealTimers();
});
test("Once finished, the clock should stop: index should stay at the number of questions", () => {
  vi.useFakeTimers();
  const { result } = quiz(10);
  for (let i = 0; i < 6; i++) act(() => vi.advanceTimersByTime(10000));
  expect(result.current.index).toBe(3);
  expect(result.current.finished).toBe(true);
  vi.useRealTimers();
});
`;
var R5_ALLPASS = (n, what) => ({ dom: [{ sel: '.vt-fail', count: 0, msg: 'Every test should pass. Read the first line of the failure in the report: the value it got comes first, then the one the test wanted.' }, { sel: n === 3 ? '.vt-pass ~ .vt-pass ~ .vt-pass' : n === 2 ? '.vt-pass ~ .vt-pass' : '.vt-pass', msg: what }] });

COURSE_REACT.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'r17', title: 'Hooks you can trust',
    lessons: [
      {
        id: 'r17l1', title: 'A test for a hook', blurb: 'Draw a hook on its own, use it, and check what it gives back',
        steps: [
          { t: 'learn', h: 'Promises, written down',
            md: 'A hook of your own ends up in many components, so a mistake in it turns up everywhere at once. A test writes down what the hook promises, and checks it every time the code changes.\n\nTests are run by a test runner. Projects built with Vite usually use Vitest, and Jest is the other common one; both use these names. `test` gives a check a name and a function to run, and `expect(value).toBe(wanted)` compares two values.\n\nIn the preview, a file with tests and no `App` shows the runner’s report: a tick or a cross for each test, the first line of each failure as Vitest prints it, and a count. The second test here is wrong on purpose.',
            code: `import { test, expect } from 'vitest';

function total(prices) {
  return prices.reduce((a, b) => a + b, 0);
}

test("adds up the prices", () => {
  expect(total([2, 3])).toBe(5);
});

test("an empty basket costs 1", () => {
  expect(total([])).toBe(1);
});` },
          { t: 'choice', q: 'Vitest says `expected +0 to be 1`. What does that mean?',
            opts: ['The code gave 0, and the test wanted 1', 'The code gave 1, and the test wanted 0', 'The test has a mistake in its syntax', 'Both were 0, but of different types'], a: 0,
            why: 'The value inside `expect(…)` comes first, then the one the test wanted. Vitest writes nought as `+0`, to tell it apart from `-0`.' },
          { t: 'learn', h: '`renderHook`',
            md: 'A hook can only be called while a component draws, so a test can’t simply call `useCounter(5)`. `renderHook`, from React Testing Library, draws a tiny component whose only job is to call your hook, and keeps what the hook returned in `result.current`.',
            code: R5_COUNTER + R5_T_START },
          { t: 'learn', h: '`act`: change, then look',
            md: 'To use the hook, call one of its functions inside `act(…)`. `act` makes React finish the update, and draw again, before the next line runs.\n\nThen read `result.current` again. It always holds what the hook returned on its newest draw.',
            code: R5_COUNTER + R5_T_START + R5_T_UP },
          { t: 'learn', h: 'An old copy',
            md: 'Both tests here fail, and the hook is fine. The first takes `count` out of `result.current` before pressing, so it holds the count from that moment, and keeps it. The second calls `inc` without `act`, so the change hasn’t been made when the next line looks.\n\nWhen a test of a hook fails and the hook looks right, check these two first.',
            code: R5_COUNTER + `
test("a copy taken too early", () => {
  const { result } = renderHook(() =>
    useCounter(5));
  const { count, inc } = result.current;
  act(() => inc());
  expect(count).toBe(6);
});

test("a change without act", () => {
  const { result } = renderHook(() =>
    useCounter(5));
  result.current.inc();
  expect(result.current.count).toBe(6);
});
` },
          { t: 'choice', q: 'After `act(() => result.current.inc())`, where is the new count?',
            opts: ['In `result.current.count`, read after the `act`', 'In a `count` taken out of `result.current` before', 'In whatever value `act` gives back', 'Nowhere, until the whole test has finished'], a: 0,
            why: '`result.current` is swapped for a new object on every draw. A copy taken earlier still holds the old one.' },
          { t: 'learn', h: 'A test that can’t fail',
            md: 'A test is only worth having if it fails when the code is wrong. Here `inc` adds 2 by mistake, and the test still passes, because “more than 5” is true of 7 too.\n\nThe checker in this level does what you should do yourself now and then: it breaks your hook in small ways, and your tests have to notice. This is called mutation testing, and tools such as Stryker do it to whole projects.',
            code: R5_COUNTER.replace('c + 1', 'c + 2') + `
test("counts up", () => {
  const { result } = renderHook(() =>
    useCounter(5));
  act(() => result.current.inc());
  expect(result.current.count)
    .toBeGreaterThan(5);
});
` },
          { t: 'choice', q: 'Starting from 5, which test would catch `inc` adding 2 instead of 1?',
            opts: ['`expect(result.current.count).toBe(6)`', '`expect(result.current.count).toBeGreaterThan(5)`', '`expect(result.current.count).toBeTruthy()`', '`expect(result.current.count).not.toBe(5)`'], a: 0,
            why: 'Only an exact value pins the answer down. Each of the others is true of 7 as well.' },
          { t: 'code', q: '`useCounter(start, step)` makes three promises: it starts at `start`, `inc` adds `step`, and `reset` goes back to `start`. Write a test for each. The checker will then break the hook in small ways, and each break should make one of your tests fail.',
            starter: R5_STEPPER + `
// Your three tests go here
`,
            flow: [R5_ALLPASS(3, 'Write three tests, one for each promise, with `test("…", () => { … })`.'),
              { mutant: ['useState(start)', 'useState(0)'], msg: 'Your tests still pass when the hook ignores `start` and begins at 0. Start somewhere else, such as `useCounter(5, 2)`, and check `count` straight away.' },
              { mutant: ['c + step', 'c + 1'], msg: 'Your tests still pass when `inc` ignores `step` and always adds 1. Use a step other than 1, such as 2, and check the count after `inc`.' },
              { mutant: ['setCount(start)', 'setCount(0)'], msg: 'Your tests still pass when `reset` goes back to 0 instead of `start`. Start somewhere other than 0, and check the count after a reset.' },
              { mutant: ['setCount(start)', 'setCount((c) => c)'], msg: 'Your tests still pass when `reset` does nothing at all. Count up first, then reset, then check the count.' }],
            must: [[/renderHook\s*\(/, 'Draw the hook in each test with `renderHook(() => useCounter(5, 2))`.'], [/act\s*\(/, 'Call `inc` and `reset` inside `act(() => …)`, so that React finishes the change before you look.']],
            nudge: 'One test for each promise. Choose a start and a step that can’t be mistaken for the easy values, such as 5 and 2.',
            hint: '`test("starts at start", () => { const { result } = renderHook(() => useCounter(5, 2)); expect(result.current.count).toBe(5); });`. The second adds `act(() => result.current.inc());` and expects 7. The third calls `inc`, then `reset`, each in its own `act`, and expects 5.',
            sol: R5_STEPPER_T }
        ]
      },
      {
        id: 'r17l2', title: 'Props, time and spies', blurb: 'New props, a clock you move by hand, and functions that remember their calls',
        steps: [
          { t: 'learn', h: 'New props: `rerender`',
            md: 'A hook often takes a value that changes from one draw to the next. Give `renderHook` the first props as `initialProps`, and they’re handed to your function. `rerender` draws again with new ones, as a parent would.\n\n`usePrevious` returns what its value was on the draw before, which is handy for spotting a change.',
            code: R5_PREV },
          { t: 'choice', q: 'In `renderHook(({ v }) => usePrevious(v), { initialProps: { v: 1 } })`, what does `rerender({ v: 2 })` do?',
            opts: ['Draws the same hook again, with `v` set to 2', 'Starts a brand new hook, with `v` set to 2', 'Sets `result.current` to 2 directly', 'Calls the hook twice, first with 1, then with 2'], a: 0,
            why: 'It’s the same hook, drawn again, so its state and refs carry over. That’s how `usePrevious` still knows about the 1.' },
          { t: 'learn', h: 'A clock you move by hand',
            md: 'A debounced value waits, here 300 milliseconds, before it changes. A test that really waited would be slow, and a project can have thousands of tests.\n\n`vi.useFakeTimers()` swaps the clock for one the test moves itself. `vi.advanceTimersByTime(300)` runs every timer that falls due in the next 300 milliseconds, at once. Do it inside `act`, because those timers change state. `vi.useRealTimers()` puts the real clock back at the end.',
            code: R5_DEBOUNCE },
          { t: 'blank', q: 'Move the pretend clock on by half a second', code: `act(() => vi.___(500));`, gaps: ['advanceTimersByTime'],
            opts: ['advanceTimersByTime', 'useFakeTimers', 'useRealTimers', 'setTimeout'],
            why: '`advanceTimersByTime` moves the pretend clock and runs whatever falls due. `useFakeTimers` only switches the pretend clock on.' },
          { t: 'learn', h: 'Spies',
            md: 'Some hooks call a function they’re given, such as a save. `vi.fn()` makes a stand-in function, a spy, that does nothing but remember every call. Then `expect(tick).toHaveBeenCalledTimes(3)` counts the calls, and `toHaveBeenCalledWith("…")` checks what was passed.',
            code: R5_INTERVAL },
          { t: 'choice', q: 'A test makes `const save = vi.fn()` and hands it to a hook. What can it check afterwards?',
            opts: ['How many times `save` was called, and with what', 'What `save` wrote to the server, if anything', 'How long each call to `save` took to finish', 'Nothing, unless `save` returns a value'], a: 0,
            why: 'A spy keeps a list of its calls, `save.mock.calls`, and the `toHaveBeenCalled…` checks read it. It never does the real work, which is the point: no server is needed.' },
          { t: 'learn', h: 'The same function, every draw',
            md: 'A hook that returns a function makes a new one on each draw, unless it says otherwise. A component that puts that function in an effect’s list, or hands it to a `memo` row, then does extra work every time.\n\nA test can hold the hook to it: keep the function, draw again with `rerender()`, and check it’s the very same one with `toBe`. Here it isn’t: two functions with the same code are still two functions.',
            code: R5_TOGGLE('useState', R5_FLIP) + R5_T_SAME },
          { t: 'fix', q: 'The second test says that `flip` should stay the same function from one draw to the next, and it fails. Fix `useToggle`, not the tests, so that both pass.',
            starter: R5_TOGGLE('useState', R5_FLIP) + R5_T_FLIPS + R5_T_SAME,
            probe: `test("flip should still switch the value on and off", () => {
  const { result } = renderHook(() => useToggle(false));
  act(() => result.current[1]());
  expect(result.current[0]).toBe(true);
  act(() => result.current[1]());
  expect(result.current[0]).toBe(false);
});
test("flip should be the same function after another draw: make it with useCallback", () => {
  const { result, rerender } = renderHook(() => useToggle(true));
  const f = result.current[1];
  act(() => f());
  rerender();
  expect(result.current[1]).toBe(f);
});`,
            flow: [{ probes: true }, R5_ALLPASS(2, 'Keep both tests: the one that flips, and the one that checks `flip` stays the same.')],
            must: [[/useCallback\s*\(/, 'Make `flip` with `useCallback`, so that React hands back the same function on every draw.'], [/rerender\s*\(\s*\)/, 'Keep the second test as it was, with its `rerender()`.'], [/toBe\s*\(\s*first\s*\)/, 'Keep the second test’s check, `expect(result.current[1]).toBe(first)`.']],
            nudge: 'The setter React gives you never changes, and the update works out the new value from the old one, so `flip` needs nothing in its list.',
            hint: '`const flip = useCallback(() => setOn((o) => !o), []);`, and add `useCallback` to the import from `react`.',
            sol: R5_TOGGLE('useState, useCallback', R5_FLIP_CB) + R5_T_FLIPS + R5_T_SAME },
          { t: 'code', q: '`useAutosave(text, save)` calls `save` with the text once it has stopped changing for a second. Write two tests, with a spy and fake timers: nothing is saved before the second is up, and after quick changes to the text and a pause, `save` is called once, with the last text.',
            starter: R5_AUTOSAVE + `
// Your two tests go here
`,
            flow: [R5_ALLPASS(2, 'Write two tests: one for the wait, and one for the quick changes.'),
              { mutant: ['() => save(text), 1000', '() => save(text), 10'], msg: 'Your tests still pass when the hook saves after 10 milliseconds instead of a second. Move the clock on by less than a second, and check that nothing has been saved yet: `expect(save).not.toHaveBeenCalled()`.' },
              { mutant: ['return () => clearTimeout(id);', ''], msg: 'Your tests still pass when old timers aren’t cleared, so every version gets saved. After the quick changes and the pause, check that `save` was called exactly once: `toHaveBeenCalledTimes(1)`.' },
              { mutant: ['() => save(text)', '() => save(text.slice(0, 1))'], msg: 'Your tests still pass when the wrong text is saved. Check what `save` was called with: `toHaveBeenCalledWith("abc")`.' }],
            must: [[/vi\.fn\s*\(/, 'Make a spy for `save` with `vi.fn()`.'], [/vi\.useFakeTimers\s*\(/, 'Switch to the pretend clock with `vi.useFakeTimers()`, so that the tests don’t really wait.'], [/rerender\s*\(/, 'Change the text with `rerender`, giving `renderHook` the first text in `initialProps`.']],
            nudge: 'In the second test, hand the text in through props, change it twice with `rerender`, and only then move the clock on.',
            hint: 'Test one: `vi.useFakeTimers(); const save = vi.fn(); renderHook(() => useAutosave("a", save)); act(() => vi.advanceTimersByTime(999)); expect(save).not.toHaveBeenCalled();`. Test two: `renderHook(({ t }) => useAutosave(t, save), { initialProps: { t: "a" } })`, then `rerender({ t: "ab" })` and `rerender({ t: "abc" })`, a whole second, then `toHaveBeenCalledTimes(1)` and `toHaveBeenCalledWith("abc")`.',
            sol: R5_AUTOSAVE_T }
        ]
      },
      {
        id: 'r17l3', title: 'Build: a quiz hook, with its tests', blurb: 'Three stages: answers and a score, an end, and a time limit', build: true,
        steps: [
          { t: 'learn', h: 'A quiz with no screen',
            md: 'This build writes `useQuiz`, the logic of a quiz without any screen at all, and proves it with tests as it grows. A screen can come later, and any screen will do: the hook doesn’t mind.\n\nIt’s built in three stages, and your code carries over from each stage to the next. The checker runs tests of its own against your hook, as well as yours.' },
          { t: 'code', q: 'Stage 1. Write `useQuiz(questions)`. It keeps `index`, the question it’s on, and `score`, both starting at 0, and returns them with `answer(choice)`, which adds a point when `choice` matches the current question’s `answer`, and moves on to the next question either way. Write two tests: it starts at question 0 with no score, and a right answer scores and moves on.',
            starter: R5_QHEAD('useState') + `
// useQuiz and its tests go here
`,
            probe: R5_QP,
            flow: [{ probes: true }, R5_ALLPASS(2, 'Write two tests: one for the start, and one for a right answer.')],
            must: [[/function\s+useQuiz\s*\(\s*questions\s*\)|useQuiz\s*=\s*\(\s*questions\s*\)/, 'Write the hook as `function useQuiz(questions) { … }`.'], [/renderHook\s*\(/, 'Test the hook with `renderHook(() => useQuiz(QUESTIONS))`.']],
            nudge: 'Two pieces of state. `answer` compares `choice` with `questions[index].answer`, then moves `index` on whatever happened.',
            hint: '`const [index, setIndex] = useState(0);` and the same for `score`. In `answer`: `if (questions[index].answer === choice) setScore((s) => s + 1); setIndex((i) => i + 1);`. Return `{ index, score, answer }`. In a test: `act(() => result.current.answer("4"));`, then expect a score of 1 and an index of 1.',
            sol: R5_Q1 },
          { t: 'code', carry: true, q: 'Stage 2. Add `finished`, true once every question has been answered, and `question`, the current question, or `null` when finished. Once finished, `answer` should change nothing. Add a test that answers every question, answers once more, and checks the score didn’t change.',
            starter: R5_Q1,
            probe: R5_QP2,
            flow: [{ probes: true }, R5_ALLPASS(3, 'Keep your two tests, and add a third for the end of the quiz.')],
            must: [[/finished/, 'Work out `finished` from the index: `const finished = index >= questions.length;`.']],
            nudge: 'Neither `finished` nor `question` needs state of its own: both can be worked out from `index` on each draw.',
            hint: '`const finished = index >= questions.length; const question = finished ? null : questions[index];`. Start `answer` with `if (finished) return;`, and return `{ index, score, question, finished, answer }`. The new test answers `"4"` and `"8"`, then `"8"` again, and expects a score of 2.',
            sol: R5_Q2 },
          { t: 'code', carry: true, q: 'Stage 3. Add a time limit: `useQuiz(questions, seconds)` moves on, with no point, if a question isn’t answered in time. Use an effect with a timer that starts again for each question, and stops once finished. Test it with fake timers: a millisecond before the limit it’s still on question 0, and at the limit it’s on question 1.',
            starter: R5_Q2,
            probe: R5_QP3,
            flow: [{ probes: true }, R5_ALLPASS(3, 'Keep your tests passing, and add one for the time limit.')],
            must: [[/useEffect\s*\(/, 'Start the timer in an effect, so that it begins again whenever `index` changes.'], [/clearTimeout\s*\(/, 'Return a clean-up that clears the timer, so that an answer stops the old one.'], [/vi\.useFakeTimers\s*\(/, 'Test the limit with `vi.useFakeTimers()`, and move the clock on with `vi.advanceTimersByTime`.']],
            nudge: 'Put `index` and `finished` in the effect’s list. A new question then means a new timer, and the clean-up throws the old one away.',
            hint: '`useEffect(() => { if (finished) return; const id = setTimeout(() => { setIndex((i) => i + 1); }, seconds * 1000); return () => clearTimeout(id); }, [index, finished, seconds]);`. Give `seconds` a default, `seconds = 30`, so the older tests still work. In the test: `act(() => vi.advanceTimersByTime(9999));`, expect index 0, then one more millisecond and expect 1.',
            sol: R5_Q3,
            why: 'Every promise the hook makes is written down and checked in milliseconds, time limit included. Any screen can now use `useQuiz`, and if someone changes it later, the tests will say at once what they broke.' }
        ]
      }
    ]
  }
);

/* r18: forms done properly */
var R5_FCSS = '.field{margin:0 0 10px}.field label{display:block;font-weight:600}.hint{margin:0;color:#555;font-size:14px}.error{color:#b3261e;margin:2px 0 0}';
var R5_EMAIL = (imp, idLine, box, msg) => `import { ` + imp + ` } from 'react';

export default function App() {
  const [email, setEmail] = useState("");
  const [left, setLeft] = useState(false);
` + idLine + `  const bad = left && !email.includes("@");
  return (
    <form noValidate>
` + box + `      {bad && (
` + msg + `          Enter an email address, like
          name@example.com
        </p>
      )}
    </form>
  );
}`;
var R5_EMAIL0 = R5_EMAIL('useState', '', `      <label htmlFor="email">Email</label>
      <input id="email" value={email}
        onChange={(e) =>
          setEmail(e.target.value)}
        onBlur={() => setLeft(true)} />
`, `        <p className="error">
`);
var R5_EMAIL1 = R5_EMAIL('useState, useId', `  const id = useId();
`, `      <label htmlFor={id}>Email</label>
      <input id={id} value={email}
        onChange={(e) =>
          setEmail(e.target.value)}
        onBlur={() => setLeft(true)}
        aria-invalid={bad ? true : undefined}
        aria-describedby={
          bad ? id + "-error" : undefined} />
`, `        <p id={id + "-error"}
          className="error">
`);
var R5_FIELD = `function Field({ label, error, ...rest }) {
  const id = useId();
  const errorId = id + "-error";
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} {...rest}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          error ? errorId : undefined} />
      {error && (
        <p id={errorId} className="error">
          {error}
        </p>
      )}
    </div>
  );
}
`;
var R5_FIELD_EX = `import { useState, useId } from 'react';

` + R5_FIELD + `
export default function App() {
  const [name, setName] = useState("");
  const [seen, setSeen] = useState(false);
  const error = seen && !name.trim()
    ? "Enter your name" : "";
  return (
    <form noValidate>
      <Field label="Your name" value={name}
        onChange={(e) =>
          setName(e.target.value)}
        onBlur={() => setSeen(true)}
        error={error} />
    </form>
  );
}`;
var R5_PW = (field) => `import { useState, useId } from 'react';

` + field + `
export default function App() {
  const [pw, setPw] = useState("");
  const [seen, setSeen] = useState(false);
  const error = seen && pw.length < 8
    ? "That password is too short" : "";
  return (
    <form noValidate>
      <Field label="Password" type="password"
        hint="Use 8 or more characters"
        value={pw} error={error}
        onChange={(e) =>
          setPw(e.target.value)}
        onBlur={() => setSeen(true)} />
    </form>
  );
}`;
var R5_PW0 = R5_PW(`function Field({ label, hint, error,
  ...rest }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <p className="hint">{hint}</p>
      <input id={id} {...rest} />
      {error && (
        <p className="error">{error}</p>
      )}
    </div>
  );
}
`);
var R5_PW1 = R5_PW(`function Field({ label, hint, error,
  ...rest }) {
  const id = useId();
  const hintId = id + "-hint";
  const errorId = id + "-error";
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <p id={hintId} className="hint">
        {hint}
      </p>
      <input id={id} {...rest}
        aria-invalid={error ? true : undefined}
        aria-describedby={error
          ? hintId + " " + errorId : hintId} />
      {error && (
        <p id={errorId} className="error">
          {error}
        </p>
      )}
    </div>
  );
}
`);
/* r18l2: focus */
var R5_FOCUS1 = `import { useState, useRef } from 'react';

export default function App() {
  const [name, setName] = useState("");
  const [sent, setSent] = useState(false);
  const nameBox = useRef(null);
  function send(e) {
    e.preventDefault();
    if (!name.trim()) {
      nameBox.current.focus();
      return;
    }
    setSent(true);
  }
  if (sent) return <p>Thanks, {name}</p>;
  return (
    <form noValidate onSubmit={send}>
      <label htmlFor="name">Name</label>
      <input id="name" ref={nameBox}
        value={name}
        onChange={(e) =>
          setName(e.target.value)} />
      <button>Send</button>
    </form>
  );
}`;
var R5_TWO = (imp, tried) => imp + `
const ORDER = ["name", "town"];

function check(v) {
  const errors = {};
  if (!v.name.trim()) {
    errors.name = "Enter your name";
  }
  if (!v.town.trim()) {
    errors.town = "Enter your town";
  }
  return errors;
}

export default function App() {
  const [v, setV] =
    useState({ name: "", town: "" });
  const [tried, setTried] = useState(false);
  const boxes = useRef({});
  const errors = tried ? check(v) : {};
  const change = (e) => setV({ ...v,
    [e.target.name]: e.target.value });
  function send(e) {
    e.preventDefault();
` + tried + `    const first = ORDER.find(
      (k) => check(v)[k]);
    if (first) boxes.current[first].focus();
  }
  const box = (k, label) => (
    <div className="field">
      <label htmlFor={k}>{label}</label>
      <input id={k} name={k} value={v[k]}
        onChange={change}
        ref={(el) =>
          (boxes.current[k] = el)} />
      {errors[k] && (
        <p className="error">{errors[k]}</p>
      )}
    </div>
  );
  return (
    <form noValidate onSubmit={send}>
      {box("name", "Name")}
      {box("town", "Town")}
      <button>Send</button>
    </form>
  );
}`;
var R5_TWO0 = R5_TWO(`import { useState, useRef } from 'react';
`, `    setTried(true);
`);
var R5_TWO1 = R5_TWO(`import { useState, useRef } from 'react';
import { flushSync } from 'react-dom';
`, `    flushSync(() => setTried(true));
`);
var R5_THANKS = `function Thanks({ name }) {
  const title = useRef(null);
  useEffect(() => {
    title.current.focus();
  }, []);
  return (
    <h2 tabIndex={-1} ref={title}>
      Thanks, {name}
    </h2>
  );
}
`;
var R5_THANKS_EX = `import { useState, useRef, useEffect }
  from 'react';

` + R5_THANKS + `
export default function App() {
  const [name, setName] = useState("");
  const [sent, setSent] = useState(false);
  if (sent) return <Thanks name={name} />;
  return (
    <form noValidate onSubmit={(e) => {
      e.preventDefault();
      setSent(true);
    }}>
      <label htmlFor="name">Name</label>
      <input id="name" value={name}
        onChange={(e) =>
          setName(e.target.value)} />
      <button>Send</button>
    </form>
  );
}`;
var R5_CONTACT = (imp, send, ref, done) => imp + `
const ORDER = ["name", "email", "message"];

function check(v) {
  const errors = {};
  if (!v.name.trim()) {
    errors.name = "Enter your name";
  }
  if (!v.email.includes("@")) {
    errors.email = "Enter an email address";
  }
  if (!v.message.trim()) {
    errors.message = "Write a message";
  }
  return errors;
}
` + done + `
export default function App() {
  const [v, setV] = useState(
    { name: "", email: "", message: "" });
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const boxes = useRef({});
  const errors = tried ? check(v) : {};
  const change = (e) => setV({ ...v,
    [e.target.name]: e.target.value });
  function send(e) {
    e.preventDefault();
` + send + `  }
  if (sent) return <Thanks name={v.name} />;
  const box = (k, label) => (
    <div className="field">
      <label htmlFor={k}>{label}</label>
      <input id={k} name={k} value={v[k]}
` + ref + `        onChange={change} />
      {errors[k] && (
        <p className="error">{errors[k]}</p>
      )}
    </div>
  );
  return (
    <form noValidate onSubmit={send}>
      {box("name", "Name")}
      {box("email", "Email")}
      {box("message", "Message")}
      <button>Send</button>
    </form>
  );
}`;
var R5_CONTACT0 = R5_CONTACT(`import { useState, useRef } from 'react';
`, `    setTried(true);
    if (Object.keys(check(v)).length) return;
    setSent(true);
`, '', `
function Thanks({ name }) {
  return <h2>Thanks, {name}</h2>;
}
`);
var R5_CONTACT1 = R5_CONTACT(`import { useState, useRef, useEffect }
  from 'react';
import { flushSync } from 'react-dom';
`, `    flushSync(() => setTried(true));
    const first = ORDER.find(
      (k) => check(v)[k]);
    if (first) {
      boxes.current[first].focus();
      return;
    }
    setSent(true);
`, `        ref={(el) =>
          (boxes.current[k] = el)}
`, `
` + R5_THANKS);
/* r18l3: a sign-up form */
var R5_SU_HEAD = (imp) => imp + `
const ORDER = ["name", "email"];

function check(v) {
  const errors = {};
  if (!v.name.trim()) {
    errors.name = "Enter your name";
  }
  if (!v.email.includes("@")) {
    errors.email = "Enter an email address";
  }
  return errors;
}
`;
var R5_SU_STATE = `  const [v, setV] =
    useState({ name: "", email: "" });
  const [seen, setSeen] = useState({});
`;
var R5_SU0 = R5_SU_HEAD(`import { useState } from 'react';
`) + `
export default function App() {
` + R5_SU_STATE + `  const errors = check(v);
  const shown = (k) =>
    (seen[k] ? errors[k] : "");
  const change = (e) => setV({ ...v,
    [e.target.name]: e.target.value });
  const leave = (e) => setSeen({ ...seen,
    [e.target.name]: true });
  return (
    <form noValidate>
      <label htmlFor="name">Name</label>
      <input id="name" name="name"
        value={v.name}
        onChange={change} onBlur={leave} />
      {shown("name") && (
        <p className="error">
          {shown("name")}
        </p>
      )}
      <label htmlFor="email">Email</label>
      <input id="email" name="email"
        value={v.email}
        onChange={change} onBlur={leave} />
      {shown("email") && (
        <p className="error">
          {shown("email")}
        </p>
      )}
      <button>Sign up</button>
    </form>
  );
}`;
var R5_SU1 = R5_SU_HEAD(`import { useState, useId } from 'react';
`) + `
` + R5_FIELD + `
export default function App() {
` + R5_SU_STATE + `  const errors = check(v);
  const shown = (k) =>
    (seen[k] ? errors[k] : "");
  const change = (e) => setV({ ...v,
    [e.target.name]: e.target.value });
  const leave = (e) => setSeen({ ...seen,
    [e.target.name]: true });
  return (
    <form noValidate>
      <Field label="Name" name="name"
        value={v.name} error={shown("name")}
        onChange={change} onBlur={leave} />
      <Field label="Email" name="email"
        value={v.email} error={shown("email")}
        onChange={change} onBlur={leave} />
      <button>Sign up</button>
    </form>
  );
}`;
var R5_FIELD2 = R5_FIELD.replace(`function Field({ label, error, ...rest }) {`, `function Field({ label, error, inputRef,
  ...rest }) {`).replace(`<input id={id} {...rest}`, `<input id={id} ref={inputRef} {...rest}`);
var R5_WELCOME = R5_THANKS.replace('function Thanks', 'function Welcome').replace('Thanks, {name}', 'Welcome, {name}');
var R5_SU_FORM = (button) => `  return (
    <form noValidate onSubmit={send}>
      <Field label="Name" name="name"
        value={v.name} error={shown("name")}
        onChange={change} onBlur={leave}
        inputRef={(el) =>
          (boxes.current.name = el)} />
      <Field label="Email" name="email"
        value={v.email} error={shown("email")}
        onChange={change} onBlur={leave}
        inputRef={(el) =>
          (boxes.current.email = el)} />
` + button + `    </form>
  );
}`;
var R5_SU2 = R5_SU_HEAD(`import {
  useState, useId, useRef, useEffect,
} from 'react';
import { flushSync } from 'react-dom';
`) + `
` + R5_FIELD2 + `
` + R5_WELCOME + `
export default function App() {
` + R5_SU_STATE + `  const [done, setDone] = useState(false);
  const boxes = useRef({});
  const errors = check(v);
  const shown = (k) =>
    (seen[k] ? errors[k] : "");
  const change = (e) => setV({ ...v,
    [e.target.name]: e.target.value });
  const leave = (e) => setSeen({ ...seen,
    [e.target.name]: true });
  function send(e) {
    e.preventDefault();
    flushSync(() =>
      setSeen({ name: true, email: true }));
    const first = ORDER.find((k) => errors[k]);
    if (first) {
      boxes.current[first].focus();
      return;
    }
    setDone(true);
  }
  if (done) return <Welcome name={v.name} />;
` + R5_SU_FORM(`      <button>Sign up</button>
`);
var R5_SU3 = R5_SU_HEAD(`import {
  useState, useId, useRef, useEffect,
} from 'react';
import { flushSync } from 'react-dom';

const API = "https://api.loop.dev/signup";
`) + `
` + R5_FIELD2 + `
` + R5_WELCOME + `
export default function App() {
` + R5_SU_STATE + `  const [done, setDone] = useState(false);
  const [sending, setSending] =
    useState(false);
  const [server, setServer] = useState({});
  const boxes = useRef({});
  const errors = { ...check(v), ...server };
  const shown = (k) =>
    (seen[k] || server[k] ? errors[k] : "");
  const change = (e) => {
    setV({ ...v,
      [e.target.name]: e.target.value });
    setServer({});
  };
  const leave = (e) => setSeen({ ...seen,
    [e.target.name]: true });
  async function send(e) {
    e.preventDefault();
    flushSync(() =>
      setSeen({ name: true, email: true }));
    const first = ORDER.find((k) => errors[k]);
    if (first) {
      boxes.current[first].focus();
      return;
    }
    setSending(true);
    const res = await fetch(API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json" },
      body: JSON.stringify(v),
    });
    if (res.ok) {
      setDone(true);
      return;
    }
    const data = await res.json();
    flushSync(() => {
      setSending(false);
      setServer({ [data.field]: data.error });
    });
    boxes.current[data.field].focus();
  }
  if (done) return <Welcome name={v.name} />;
` + R5_SU_FORM(`      <button disabled={sending}>
        {sending ? "Signing up…" : "Sign up"}
      </button>
`);
var R5_SIGNUP_NET = { 'POST https://api.loop.dev/signup': (req) => req.body && req.body.email === 'taken@example.com'
  ? { $: 409, body: { field: 'email', error: 'That email is already registered' }, wait: 300 }
  : { $: 201, body: { name: req.body ? req.body.name : '' }, wait: 300 } };

COURSE_REACT.units.push(
  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'r18', title: 'Forms done properly',
    lessons: [
      {
        id: 'r18l1', title: 'Messages a screen reader hears', blurb: 'Tie each message to its box, and say when a value is wrong',
        steps: [
          { t: 'learn', h: 'Seen, but not heard', css: R5_FCSS,
            md: 'This form shows a message when the email box is left without an `@`. Click in the box, then out of it: a sighted visitor sees the message at once.\n\nA screen reader doesn’t say it. When someone moves back into the box, it reads the box’s label, Email, and nothing more: the message is just a paragraph somewhere below.',
            code: R5_EMAIL0 },
          { t: 'learn', h: 'Tie the message to the box', css: R5_FCSS,
            md: 'Two attributes join them up. `aria-describedby` holds the id of the message, and a screen reader reads that text after the label. `aria-invalid="true"` says the value is wrong. Both belong there only while there’s a problem, so each is `undefined`, and left off, the rest of the time.\n\nThe id comes from `useId`, from Level 3, so it can’t clash with another form on the same page.',
            code: R5_EMAIL1 },
          { t: 'choice', q: 'What goes in `aria-describedby`?',
            opts: ['The id of the element whose text describes the box', 'The text of the message, written out in full', '`true` or `false`, for whether the value is wrong', 'The name of the class that colours the message'], a: 0,
            why: 'It points, by id, at text elsewhere on the page. It can hold more than one id, with spaces between, such as a hint and an error.' },
          { t: 'learn', h: 'One `Field` for every box', css: R5_FCSS,
            md: 'Wiring each box by hand is how one gets missed. A `Field` component does it once: a label, the box and the message, with their ids joined up inside. Everything else it’s given, such as `value` and `onChange`, goes straight on to the `<input>` with `{...rest}`.',
            code: R5_FIELD_EX },
          { t: 'blank', q: 'Point the box at its message, only while there is one', code: `<input id={id}\n  aria-invalid={error ? true : undefined}\n  aria-describedby={error ? ___ : undefined}\n/>`, gaps: ['errorId'],
            opts: ['errorId', 'error', 'id', 'label'],
            why: '`aria-describedby` wants an id, and `errorId` is the id the message’s paragraph carries. `error` is the text itself, which belongs inside that paragraph.' },
          { t: 'learn', h: 'Your messages, or the browser’s?',
            md: '`required` and `type="email"` let the browser check a box too, but its messages are small bubbles that look different in every browser, vanish after a moment, and can’t be worded or placed by you. They also come one at a time.\n\nMany design systems, the UK government’s among them, switch the browser’s checks off with `noValidate` on the `<form>`, and show their own messages, tied to their boxes as you’ve just done. Whichever you choose, check again on the server: anyone can send anything.' },
          { t: 'choice', q: 'Why do many teams put `noValidate` on their forms?',
            opts: ['To show messages of their own, worded and placed by each box', 'Because `required` stops a form from being sent at all', 'So that the server never has to check anything', 'Because screen readers can’t read forms without it'], a: 0,
            why: '`noValidate` only turns the browser’s bubbles off. The checking moves into your code, which can word each message and tie it to its box.' },
          { t: 'code', q: 'The password box has a hint, Use 8 or more characters, that should always be read with it, and a message when the password is too short. In `Field`, give the hint and the message ids, point `aria-describedby` at the hint always, and at the hint and then the message while there is one, and set `aria-invalid` only while there’s a message.',
            css: R5_FCSS,
            starter: R5_PW0,
            flow: [{ dom: [{ sel: 'input', name: 'Password', msg: 'Keep the label, Password, joined to the box.' }, { sel: 'input', described: 'Use 8 or more characters', msg: 'Before anything is typed, the box should be described by its hint. Give the hint `id={hintId}`, where `const hintId = id + "-hint";`, and put `hintId` in the box’s `aria-describedby`.' }, { sel: 'input[aria-invalid="true"]', count: 0, msg: 'Nothing is wrong yet, so leave `aria-invalid` off until there’s a message.' }] },
              { type: ['input', 'abc'] }, { blur: 'input' },
              { dom: [{ sel: '.error', text: 'That password is too short', msg: 'A short password should still show its message when the box is left.' }, { sel: 'input', described: 'Use 8 or more characters That password is too short', msg: 'While the message shows, `aria-describedby` should list both ids, the hint’s first: `hintId + " " + errorId`.' }, { sel: 'input', attr: { 'aria-invalid': 'true' }, msg: 'While the message shows, the box should say it’s wrong: `aria-invalid={error ? true : undefined}`.' }] },
              { type: ['input', 'abcdefgh1'] },
              { dom: [{ sel: '.error', count: 0, msg: 'A long enough password should make the message go.' }, { sel: 'input', described: 'Use 8 or more characters', msg: 'Once the password is fine, the box should be described by the hint alone.' }, { sel: 'input[aria-invalid="true"]', count: 0, msg: 'Once the password is fine, take `aria-invalid` away again.' }] }],
            must: [[/aria-describedby/, 'Point the box at its hint, and its message, with `aria-describedby`.'], [/aria-invalid/, 'Mark the box with `aria-invalid` while there’s a message.']],
            nudge: 'Two ids made from the one `useId`. The list in `aria-describedby` changes with the error: one id, or two.',
            hint: '`const hintId = id + "-hint"; const errorId = id + "-error";`. Put `id={hintId}` on the hint and `id={errorId}` on the message. On the input: `aria-invalid={error ? true : undefined}` and `aria-describedby={error ? hintId + " " + errorId : hintId}`.',
            sol: R5_PW1 }
        ]
      },
      {
        id: 'r18l2', title: 'Focus where it helps', blurb: 'After a refused send, take the keyboard to the first problem',
        steps: [
          { t: 'learn', h: 'Pressed Send, and then?', css: R5_FCSS,
            md: 'When a form refuses to send, the messages appear by their boxes, but the keyboard stays on the Send button. A screen reader user hears nothing at all, and on a long form anyone has to go looking.\n\nMove the focus to the box with the problem. The browser scrolls it into view, and a screen reader reads its label and its message, so the visitor knows at once what to fix. Press Send with the box empty, then start typing.',
            code: R5_FOCUS1 },
          { t: 'choice', q: 'Three boxes are wrong when Send is pressed. Where should the focus go?',
            opts: ['To the first box with a problem, in the form’s order', 'To the last box with a problem, nearest the button', 'Nowhere: it should stay on the Send button', 'To each of the boxes in turn, a second at a time'], a: 0,
            why: 'The first problem is where someone reading from the top would start. Fixing it, they move down to the next, as they would anyway.' },
          { t: 'learn', h: 'A ref for every box', css: R5_FCSS,
            md: 'With many boxes, keep their refs in one object. A function given to `ref`, a callback ref, is called with the element when it appears, so each box can file itself under its own name.\n\nThen `ORDER.find` gives the first name, in the form’s order, that has a problem, and that box gets the focus.',
            code: R5_TWO0 },
          { t: 'blank', q: 'Find the first box with a problem', code: `const first = ORDER.___(\n  (k) => errors[k]);\nif (first) boxes.current[first].focus();`, gaps: ['find'],
            opts: ['find', 'filter', 'some', 'map'],
            why: '`find` gives the first name whose error is set, or `undefined` when there’s none. `some` would only say whether there is one.' },
          { t: 'learn', h: 'Draw first, then focus', css: R5_FCSS,
            md: 'There’s a catch in the last example. `setTried(true)` doesn’t draw anything straight away: React draws once the handler has finished. So the focus reaches the box before its message exists, and a screen reader reads the box without it.\n\n`flushSync`, from `react-dom`, makes React draw the changes inside it at once. The message is on the page by the next line, when the focus moves. Use it sparingly: it’s for moments like this, when code must see the page as it will be.',
            code: R5_TWO1 },
          { t: 'choice', q: 'Why wrap `setTried(true)` in `flushSync` before moving the focus?',
            opts: ['So the messages are drawn before the box gets the focus', 'So the form can’t be sent twice by mistake', 'Because `focus()` only works inside `flushSync`', 'So that React draws the form less often'], a: 0,
            why: 'Without it, React draws after the handler ends. The box would be focused, and read out, while its message was still missing.' },
          { t: 'learn', h: 'When the form is gone', css: R5_FCSS,
            md: 'After a good send, the form often gives way to a thank-you. The box that had the focus has gone, so the browser drops the focus back to the start of the page, and a screen reader says nothing useful.\n\nGive the heading that replaces the form `tabIndex={-1}`, which lets code focus it without adding it to the order of the Tab key, and focus it when it appears.',
            code: R5_THANKS_EX },
          { t: 'choice', q: 'Why does the heading have `tabIndex={-1}`?',
            opts: ['So code can focus it, without adding it to the Tab order', 'So that screen readers skip it altogether', 'So that it’s the first thing to load on the page', 'Because headings can’t hold text without it'], a: 0,
            why: 'Headings can’t take the focus on their own. -1 lets `focus()` reach it, while the Tab key still passes it by.' },
          { t: 'code', q: 'Pressing Send with problems shows the messages, but leaves the focus on the button. Draw the messages with `flushSync`, then focus the first box with a problem, in the form’s order: name, email, message. Keep each box in `boxes` with a callback ref. After a good send, the `Thanks` heading should take the focus.',
            css: R5_FCSS,
            starter: R5_CONTACT0,
            flow: [{ click: 'button' }, { focus: '#name', msg: 'With every box empty, Send should put the focus in the name box, the first in the form.' },
              { dom: [{ sel: '.error', count: 3, msg: 'All three messages should show after Send.' }] },
              { type: ['#name', 'Ann'] }, { click: 'button' }, { focus: '#email', msg: 'With a name typed, the first problem is the email: Send should focus that box.' },
              { type: ['#email', 'ann@example.com'] }, { click: 'button' }, { focus: '#message', msg: 'With a name and an email, Send should focus the message box.' },
              { type: ['#message', 'Hello'] }, { click: 'button' },
              { dom: [{ sel: 'h2', text: 'Thanks, Ann', msg: 'With every box filled in, the form should send and thank Ann.' }] },
              { focus: 'h2', msg: 'The thank-you heading should take the focus: give it `tabIndex={-1}` and a ref, and focus it in an effect.' }],
            must: [[/flushSync\s*\(/, 'Draw the messages first: `flushSync(() => setTried(true));`, with `flushSync` imported from `react-dom`.'], [/ref=\{\s*\(?\s*\w+\s*\)?\s*=>/, 'Give each box a callback ref that files it in `boxes`: `ref={(el) => (boxes.current[k] = el)}`.']],
            nudge: 'Three changes: a ref on each box, `send` that finds and focuses the first problem, and a `Thanks` that focuses its own heading.',
            hint: 'On the input in `box`: `ref={(el) => (boxes.current[k] = el)}`. In `send`: `flushSync(() => setTried(true)); const first = ORDER.find((k) => check(v)[k]); if (first) { boxes.current[first].focus(); return; } setSent(true);`. In `Thanks`: `const title = useRef(null); useEffect(() => { title.current.focus(); }, []);` and `<h2 tabIndex={-1} ref={title}>`.',
            sol: R5_CONTACT1 }
        ]
      },
      {
        id: 'r18l3', title: 'Build: a sign-up form that helps', blurb: 'Three stages: fields that explain themselves, focus on the first problem, and the server’s answer', build: true,
        steps: [
          { t: 'learn', h: 'A form nobody gets stuck in',
            md: 'This build takes a plain sign-up form and makes it one that anybody can finish, with a keyboard, a screen reader, or neither: messages tied to their boxes, the focus taken to the problem, and the server’s own refusals shown in the same way.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write a `Field` component that draws a label, a box and its message, with an id from `useId`, `aria-describedby` pointing at the message and `aria-invalid` on the box, both only while there’s a message. Pass everything else on to the `<input>`. Use it for both boxes, keeping `name`, `value`, `error`, `onChange` and `onBlur`.',
            css: R5_FCSS,
            starter: R5_SU0,
            flow: [{ blur: 'input[name=name]' },
              { dom: [{ sel: 'input[name=name]', name: 'Name', msg: 'The name box should still be labelled Name. Give `Field` a `label`, and join it to the box with `htmlFor` and the same id.' }, { sel: '.error', text: 'Enter your name', msg: 'Leaving the name box empty should still show Enter your name.' }, { sel: 'input[name=name]', described: 'Enter your name', msg: 'The name box should be described by its message: `aria-describedby={error ? errorId : undefined}`, with the message’s `id={errorId}`.' }, { sel: 'input[name=name]', attr: { 'aria-invalid': 'true' }, msg: 'While its message shows, the name box needs `aria-invalid`.' }, { sel: 'input[name=email]', described: '', msg: 'The email box hasn’t been visited yet, so it shouldn’t be described by any message.' }] },
              { type: ['input[name=name]', 'Ann'] }, { blur: 'input[name=email]' },
              { dom: [{ sel: 'input[name=name][aria-invalid="true"]', count: 0, msg: 'Once a name is typed, the name box should lose `aria-invalid`.' }, { sel: 'input[name=email]', name: 'Email', described: 'Enter an email address', msg: 'The email box, labelled Email, should be described by its message once it’s been left empty.' }] }],
            must: [[/function\s+Field\s*\(/, 'Write a component called `Field`: `function Field({ label, error, ...rest }) { … }`.'], [/useId\s*\(/, 'Make the ids inside `Field` with `useId()`, so that two fields can’t clash.'], [/\{\s*\.\.\.rest\s*\}/, 'Pass the other props on to the input with `{...rest}`.']],
            nudge: 'Everything about one box lives in `Field`. The form only says what each box is called, what’s in it, and what’s wrong with it.',
            hint: 'Write `Field` as in the lesson: `const id = useId(); const errorId = id + "-error";`, the label with `htmlFor={id}`, `<input id={id} {...rest} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} />` and the message with `id={errorId}`. Then `<Field label="Name" name="name" value={v.name} error={shown("name")} onChange={change} onBlur={leave} />`, and the same for email.',
            sol: R5_SU1 },
          { t: 'code', carry: true, q: 'Stage 2. Give the form an `onSubmit` called `send`. With problems, it shows every message, drawn at once with `flushSync`, and focuses the first box with a problem. Pass each box’s element up through a prop called `inputRef`. With none, the form gives way to `Welcome`, a heading that says Welcome and the name, and takes the focus.',
            css: R5_FCSS,
            starter: R5_SU1,
            flow: [{ click: 'button' },
              { dom: [{ sel: '.error', count: 2, msg: 'Send with both boxes empty should show both messages: mark both as seen.' }] },
              { focus: 'input[name=name]', msg: 'Send with both boxes empty should put the focus in the name box.' },
              { type: ['input[name=name]', 'Ann'] }, { click: 'button' },
              { focus: 'input[name=email]', msg: 'With a name typed, Send should focus the email box.' },
              { type: ['input[name=email]', 'ann@example.com'] }, { click: 'button' },
              { dom: [{ sel: 'h2', text: 'Welcome, Ann', msg: 'With both boxes right, the form should give way to a heading: Welcome, Ann.' }] },
              { focus: 'h2', msg: 'The Welcome heading should take the focus: `tabIndex={-1}`, a ref, and `focus()` in an effect.' }],
            must: [[/flushSync\s*\(/, 'Draw the messages before moving the focus: `flushSync(() => setSeen({ name: true, email: true }));`.'], [/inputRef/, 'Pass each box up through a prop called `inputRef`, and put it on the input as `ref={inputRef}`.']],
            nudge: 'In React 18, a component can’t take `ref` as an ordinary prop, so `Field` takes `inputRef` and hands it to its `<input>`. React 19 lets function components take `ref` itself, but `inputRef` works in every version.',
            hint: 'Add `inputRef` to `Field`’s props and `ref={inputRef}` to its input. In `App`: `const boxes = useRef({});`, `inputRef={(el) => (boxes.current.name = el)}`, and in `send`: `e.preventDefault(); flushSync(() => setSeen({ name: true, email: true })); const first = ORDER.find((k) => errors[k]); if (first) { boxes.current[first].focus(); return; } setDone(true);`. `Welcome` is the `Thanks` from the last lesson, saying Welcome.',
            sol: R5_SU2 },
          { t: 'code', carry: true, q: 'Stage 3. Send it. When the form is right, POST it to `API` as JSON. While waiting, the button is disabled and says Signing up…. If the server refuses, it answers `{ field, error }`: show that message on that field, drawn with `flushSync`, and focus the box. Typing again clears it. A good answer leads to `Welcome`. The practice server says taken@example.com is already registered.',
            css: R5_FCSS, net: R5_SIGNUP_NET,
            starter: R5_SU2,
            flow: [{ type: ['input[name=name]', 'Ann'] }, { type: ['input[name=email]', 'taken@example.com'] }, { click: 'button' }, { wait: 100 },
              { dom: [{ sel: 'button[disabled]', text: /^Signing up(…|\.\.\.)$/, msg: 'While the server is asked, the button should be disabled and say Signing up….' }] },
              { wait: 350 },
              { sent: 'POST https://api.loop.dev/signup', body: /taken@example\.com/, msg: 'The form should be sent to `API` with `method: "POST"`, and the values as JSON in the body.' },
              { dom: [{ sel: '.error', text: 'That email is already registered', msg: 'The server’s message should show on the email field: keep it in state, such as `server`, and add it to the errors.' }, { sel: 'input[name=email]', described: 'That email is already registered', msg: 'The email box should be described by the server’s message, just like one of your own.' }, { sel: 'button:not([disabled])', text: 'Sign up', msg: 'Once the answer is in, the button should work again and say Sign up.' }] },
              { focus: 'input[name=email]', msg: 'After the server’s refusal, the focus should go to the email box.' },
              { type: ['input[name=email]', 'ann@example.com'] },
              { dom: [{ sel: '.error', count: 0, msg: 'Typing again should clear the server’s message: empty `server` in `change`.' }] },
              { click: 'button' }, { wait: 450 },
              { dom: [{ sel: 'h2', text: 'Welcome, Ann', msg: 'A good answer from the server should lead to Welcome, Ann.' }] },
              { focus: 'h2', msg: 'The Welcome heading should still take the focus.' }],
            must: [[/fetch\s*\(\s*API/, 'Send the form with `fetch(API, { … })`.'], [/disabled=\{\s*sending\s*\}/, 'Disable the button while sending: `<button disabled={sending}>`.']],
            nudge: 'The server’s message is one more error. Merge it into `errors`, show it even if the box hasn’t been left, and forget it as soon as the visitor types.',
            hint: 'Add `const [sending, setSending] = useState(false);` and `const [server, setServer] = useState({});`, with `const errors = { ...check(v), ...server };`. After the checks in `send`: `setSending(true); const res = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) }); if (res.ok) { setDone(true); return; } const data = await res.json(); flushSync(() => { setSending(false); setServer({ [data.field]: data.error }); }); boxes.current[data.field].focus();`. Make `send` `async`, and call `setServer({})` in `change`.',
            sol: R5_SU3,
            why: 'Your own checks and the server’s refusals now look and sound the same, and nobody is left on a button wondering what went wrong. That’s what a form done properly feels like, for everyone.' }
        ]
      }
    ]
  }
);

/* r19: measure, then speed up */
var R5_CHART = `function Chart() {
  const draws = useRef(0);
  draws.current += 1;
  return (
    <p className="chart">
      Chart, drawn {draws.current}
    </p>
  );
}
`;
var R5_HIGH = `import { useState, useRef } from 'react';

` + R5_CHART + `
export default function App() {
  const [note, setNote] = useState("");
  return (
    <div>
      <input value={note} placeholder="Note"
        onChange={(e) =>
          setNote(e.target.value)} />
      <Chart />
    </div>
  );
}`;
var R5_DOWN = `import { useState, useRef } from 'react';

` + R5_CHART + `
function NoteBox() {
  const [note, setNote] = useState("");
  return (
    <input value={note} placeholder="Note"
      onChange={(e) =>
        setNote(e.target.value)} />
  );
}

export default function App() {
  return (
    <div>
      <NoteBox />
      <Chart />
    </div>
  );
}`;
var R5_THEME = `import { useState, useRef } from 'react';

` + R5_CHART + `
function Theme({ children }) {
  const [dark, setDark] = useState(false);
  return (
    <div className={dark ? "dark" : ""}>
      <button onClick={() => setDark(!dark)}>
        Switch
      </button>
      {children}
    </div>
  );
}

export default function App() {
  return (
    <Theme>
      <Chart />
    </Theme>
  );
}`;
var R5_KEYS = `import { useState, useRef, memo } from 'react';

const Row = memo(function Row({ name }) {
  const draws = useRef(0);
  draws.current += 1;
  return (
    <li>{name}, drawn {draws.current}</li>
  );
});

export default function App() {
  const [items, setItems] = useState([
    { id: 1, name: "Tea" },
    { id: 2, name: "Jam" },
  ]);
  const next = useRef(3);
  function add() {
    const id = next.current++;
    setItems([{ id, name: "New " + id },
      ...items]);
  }
  return (
    <div>
      <button onClick={add}>
        Add at the top
      </button>
      <h3>Keyed by position</h3>
      <ul>
        {items.map((it, i) => (
          <Row key={i} name={it.name} />
        ))}
      </ul>
      <h3>Keyed by id</h3>
      <ul>
        {items.map((it) => (
          <Row key={it.id} name={it.name} />
        ))}
      </ul>
    </div>
  );
}`;
var R5_SHELF = `import { useState, useRef } from 'react';

const BOOKS = ["Emma", "Dracula",
  "Middlemarch", "Persuasion", "Kidnapped"];

function Shelf() {
  const draws = useRef(0);
  draws.current += 1;
  return (
    <div>
      <p className="draws">{draws.current}</p>
      <ul>
        {BOOKS.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
    </div>
  );
}
`;
var R5_SHELF0 = R5_SHELF + `
export default function App() {
  const [note, setNote] = useState("");
  return (
    <div>
      <h2>Reading list</h2>
      <textarea value={note}
        onChange={(e) =>
          setNote(e.target.value)} />
      <p className="count">
        {note.length} letters
      </p>
      <Shelf />
    </div>
  );
}`;
var R5_SHELF1 = R5_SHELF + `
function NoteBox() {
  const [note, setNote] = useState("");
  return (
    <div>
      <textarea value={note}
        onChange={(e) =>
          setNote(e.target.value)} />
      <p className="count">
        {note.length} letters
      </p>
    </div>
  );
}

export default function App() {
  return (
    <div>
      <h2>Reading list</h2>
      <NoteBox />
      <Shelf />
    </div>
  );
}`;
/* r19l2: lists that draw only what's in view */
var R5_LCSS = '.box{height:300px;overflow:auto;border:1px solid #bbb}.box ul{margin:0;padding:0;list-style:none}.box li{height:30px;line-height:30px;padding:0 8px}';
var R5_WCSS = '.box{height:300px;overflow:auto;border:1px solid #bbb}.box ul{position:relative;margin:0;padding:0;list-style:none}.box li{position:absolute;left:0;right:0;height:30px;line-height:30px;padding:0 8px;box-sizing:border-box}.box li.on{background:#dde7ff}.box button{margin:0;padding:0 6px;border:0;background:none;color:inherit}.draws{color:#777;font-size:13px;margin-left:6px}';
var R5_ROWS = `const ROWS = Array.from({ length: 2000 },
  (_, i) => "Row " + (i + 1));
`;
var R5_ALL = R5_ROWS + `
export default function App() {
  return (
    <div className="box">
      <ul>
        {ROWS.map((r) => <li key={r}>{r}</li>)}
      </ul>
    </div>
  );
}`;
var R5_WIN = (extra, sums) => `import { useState } from 'react';

` + R5_ROWS + `const ROW = 30, HEIGHT = 300` + extra + `;

export default function App() {
  const [top, setTop] = useState(0);
` + sums + `  const shown = ROWS.slice(first, last);
  return (
    <div className="box" onScroll={(e) =>
      setTop(e.currentTarget.scrollTop)}>
      <ul style={{
        height: ROWS.length * ROW }}>
        {shown.map((r, i) => (
          <li key={r} style={{
            top: (first + i) * ROW }}>
            {r}
          </li>
        ))}
      </ul>
    </div>
  );
}`;
var R5_WIN1 = R5_WIN('', `  const first = Math.floor(top / ROW);
  const last = Math.min(ROWS.length,
    first + HEIGHT / ROW + 1);
`);
var R5_WIN2 = R5_WIN(', EXTRA = 3', `  const first = Math.max(0,
    Math.floor(top / ROW) - EXTRA);
  const last = Math.min(ROWS.length,
    Math.ceil((top + HEIGHT) / ROW) + EXTRA);
`);
var R5_ITEMS = `const ITEMS = Array.from({ length: 5000 },
  (_, i) => ({ id: i + 1,
    name: "Item " + (i + 1) }));
const ROW = 30, HEIGHT = 300, EXTRA = 2;
`;
var R5_ITEMS0 = `import { useState } from 'react';

` + R5_ITEMS + `
export default function App() {
  return (
    <div className="box">
      <ul style={{
        height: ITEMS.length * ROW }}>
        {ITEMS.map((it, i) => (
          <li key={it.id}
            style={{ top: i * ROW }}>
            {it.name}
          </li>
        ))}
      </ul>
    </div>
  );
}`;
var R5_ITEMS1 = `import { useState } from 'react';

` + R5_ITEMS + `
export default function App() {
  const [top, setTop] = useState(0);
  const first = Math.max(0,
    Math.floor(top / ROW) - EXTRA);
  const last = Math.min(ITEMS.length,
    Math.ceil((top + HEIGHT) / ROW) + EXTRA);
  const shown = ITEMS.slice(first, last);
  return (
    <div className="box" onScroll={(e) =>
      setTop(e.currentTarget.scrollTop)}>
      <ul style={{
        height: ITEMS.length * ROW }}>
        {shown.map((it, i) => (
          <li key={it.id}
            style={{ top: (first + i) * ROW }}>
            {it.name}
          </li>
        ))}
      </ul>
    </div>
  );
}`;
/* r19l3: five thousand contacts */
var R5_PEOPLE = `const FIRST = ["Ann", "Bo", "Cy", "Dee", "Eli",
  "Fay", "Gus", "Hal", "Ivy", "Jo"];
const LAST = ["Ash", "Birch", "Cole", "Dale",
  "Eden"];
const PEOPLE = Array.from({ length: 5000 },
  (_, i) => ({ id: i + 1, name:
    FIRST[i % 10] + " " +
    LAST[Math.floor(i / 10) % 5] }));
const ROW = 30, HEIGHT = 300, EXTRA = 2;
`;
var R5_CROW = `function Row({ person, top }) {
  return (
    <li style={{ top }}>
      <button>
        {person.id}. {person.name}
      </button>
    </li>
  );
}
`;
var R5_CT0 = `import { useState } from 'react';

` + R5_PEOPLE + `
` + R5_CROW + `
export default function App() {
  return (
    <div className="box">
      <ul style={{
        height: PEOPLE.length * ROW }}>
        {PEOPLE.map((p, i) => (
          <Row key={p.id} person={p}
            top={i * ROW} />
        ))}
      </ul>
    </div>
  );
}`;
var R5_SUMS = (list) => `  const first = Math.max(0,
    Math.floor(top / ROW) - EXTRA);
  const last = Math.min(` + list + `.length,
    Math.ceil((top + HEIGHT) / ROW) + EXTRA);
  const shown = ` + list + `.slice(first, last);
`;
var R5_CT1 = `import { useState } from 'react';

` + R5_PEOPLE + `
` + R5_CROW + `
export default function App() {
  const [top, setTop] = useState(0);
` + R5_SUMS('PEOPLE') + `  return (
    <div className="box" onScroll={(e) =>
      setTop(e.currentTarget.scrollTop)}>
      <ul style={{
        height: PEOPLE.length * ROW }}>
        {shown.map((p, i) => (
          <Row key={p.id} person={p}
            top={(first + i) * ROW} />
        ))}
      </ul>
    </div>
  );
}`;
var R5_CT_FIND = `  const [query, setQuery] = useState("");
  const box = useRef(null);
  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PEOPLE.filter((p) =>
      p.name.toLowerCase().includes(q));
  }, [query]);
`;
var R5_CT_BOX = `      <label htmlFor="find">Search</label>
      <input id="find" value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          box.current.scrollTop = 0;
          setTop(0);
        }} />
      <p className="found">
        {found.length} people
      </p>
      <div className="box" ref={box}
        onScroll={(e) =>
          setTop(e.currentTarget.scrollTop)}>
        <ul style={{
          height: found.length * ROW }}>
`;
var R5_CT2 = `import { useState, useRef, useMemo }
  from 'react';

` + R5_PEOPLE + `
` + R5_CROW + `
export default function App() {
  const [top, setTop] = useState(0);
` + R5_CT_FIND + R5_SUMS('found') + `  return (
    <div>
` + R5_CT_BOX + `          {shown.map((p, i) => (
            <Row key={p.id} person={p}
              top={(first + i) * ROW} />
          ))}
        </ul>
      </div>
    </div>
  );
}`;
var R5_CT3 = `import {
  useState, useRef, useMemo, useCallback, memo,
} from 'react';

` + R5_PEOPLE + `
const Row = memo(function Row({ person, top,
  picked, onPick }) {
  const draws = useRef(0);
  draws.current += 1;
  return (
    <li style={{ top }}
      className={picked ? "on" : ""}>
      <button onClick={() => onPick(person)}>
        {person.id}. {person.name}
      </button>
      <span className="draws">
        {draws.current}
      </span>
    </li>
  );
});

export default function App() {
  const [top, setTop] = useState(0);
  const [picked, setPicked] = useState(null);
  const onPick = useCallback(
    (p) => setPicked(p), []);
` + R5_CT_FIND + R5_SUMS('found') + `  return (
    <div>
` + R5_CT_BOX + `          {shown.map((p, i) => (
            <Row key={p.id} person={p}
              top={(first + i) * ROW}
              picked={picked === p}
              onPick={onPick} />
          ))}
        </ul>
      </div>
      {picked && (
        <p className="picked">
          Picked: {picked.name}
        </p>
      )}
    </div>
  );
}`;

COURSE_REACT.units.push(
  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'r19', title: 'Measure, then speed up',
    lessons: [
      {
        id: 'r19l1', title: 'State in the right place', blurb: 'Count the draws, then move state down to where it’s used',
        steps: [
          { t: 'learn', h: 'Count before you change anything',
            md: 'Level 4 made things quicker with `memo`. Before reaching for anything, measure. React’s developer tools have a Profiler that records each draw and how long it took, and the React Compiler can skip many draws for you. Here a draw counter in a ref does the measuring, as it did in Level 4.\n\nType a note. The chart has nothing to do with the note, and it’s drawn again on every key.',
            code: R5_HIGH },
          { t: 'choice', q: 'Why is `Chart` drawn again on every key?',
            opts: ['`App` holds the note, and drawing `App` draws all of it', '`Chart` secretly reads the note without saying so', 'The input box draws the whole page on each key', 'Refs make a component draw more often than usual'], a: 0,
            why: 'When state changes, React draws the component that owns it and everything inside. The note lives in `App`, so all of `App` is drawn.' },
          { t: 'learn', h: 'Move the state down',
            md: 'Only the component that owns the state, and what’s inside it, is drawn when the state changes. So put the state where it’s used: a `NoteBox` that holds the note and draws the box. Now `App` never changes when you type, and nor does the chart.\n\nNo `memo`, nothing to compare: the quickest draw is the one that never starts.',
            code: R5_DOWN },
          { t: 'learn', h: 'Or hand the slow part in', css: '.dark{background:#222;color:#eee;padding:6px}',
            md: 'Sometimes the state has to wrap the slow part, such as a dark mode switch around the whole page. Then take the slow part as `children`.\n\nWhen `Theme`’s state changes, React draws `Theme` again, but `children` is the very element `App` made last time, and `App` hasn’t been drawn, so React leaves it alone. Press Switch: the chart stays at one draw.',
            code: R5_THEME },
          { t: 'choice', q: 'Inside `<Theme><Chart /></Theme>`, the theme changes. Why isn’t `Chart` drawn again?',
            opts: ['`App` made the `Chart` element, and `App` wasn’t drawn', '`Theme` quietly wraps its children in `memo`', 'Children are never drawn more than once', 'Changing a class name doesn’t count as a change'], a: 0,
            why: 'The element in `children` is the same object as before. React sees nothing new there, so it skips it, with no `memo` needed.' },
          { t: 'learn', h: 'Keys that let rows stay',
            md: 'Keys matter for speed as well as for keeping the right state with the right row. Both lists here have `memo` rows. Press Add at the top a few times.\n\nKeyed by position, the new row takes key 0, and every row below is handed the name of the row that used to be above it: all of them are drawn again. Keyed by id, React sees one new row and the old ones unchanged, so only the new one is drawn.',
            code: R5_KEYS },
          { t: 'choice', q: 'A row is added at the top of a list of `memo` rows that are keyed by position. What happens?',
            opts: ['Each row is handed the props of the one above, so all are drawn', 'Only the new row is drawn, just as it would be with ids', 'Nothing is drawn until the page is reloaded', 'React stops, because two of the rows share a key'], a: 0,
            why: 'Key 0 now belongs to the new row, key 1 to what used to be row 0, and so on. Every key has new props, so `memo` can’t skip any of them.' },
          { t: 'fix', q: 'Typing a note draws the shelf of books again on every key, as its count shows. Move the note, its box and its letter count into a component of their own, called `NoteBox`, so that the shelf is drawn once. Don’t use `memo`.',
            starter: R5_SHELF0,
            flow: [{ type: ['textarea', 'a'] }, { type: ['textarea', 'ab'] }, { type: ['textarea', 'abc'] },
              { dom: [{ sel: '.count', text: '3 letters', msg: 'The note should still count its letters as you type: 3 letters.' }, { sel: '.draws', text: '1', msg: 'Typing still draws the shelf again. Move the note’s state into `NoteBox`, so that `App` has no state left to change.' }, { sel: 'li', count: 5, msg: 'Keep the five books on the shelf.' }] }],
            must: [[/function\s+NoteBox\s*\(|NoteBox\s*=/, 'Write a component called `NoteBox` that holds the note and draws the box and the count.']],
            mustNot: [[/memo\s*\(/, 'Not `memo` this time: move the note into `NoteBox`, so that `App` doesn’t change at all.']],
            nudge: 'What changes on each key is the note. Whoever owns the note is drawn again, so give it to a component that only draws the box and the count.',
            hint: 'Write `function NoteBox() { const [note, setNote] = useState(""); return (<div><textarea … /><p className="count">{note.length} letters</p></div>); }`, move the textarea and the count into it, and leave `App` with the heading, `<NoteBox />` and `<Shelf />`.',
            sol: R5_SHELF1 }
        ]
      },
      {
        id: 'r19l2', title: 'Only the rows you can see', blurb: 'Draw a dozen rows of thousands, and swap them as the list scrolls',
        steps: [
          { t: 'learn', h: 'Two thousand rows', css: R5_LCSS,
            md: 'Every row in a list is an element the browser has to build, lay out and keep. Two thousand of them make the first draw slow, and every change to the list slower still, even though only ten fit in the box at once.',
            code: R5_ALL },
          { t: 'learn', h: 'Draw only what shows', css: R5_WCSS,
            md: 'This is called windowing, or virtualising. The list keeps its full height, `ROWS.length * ROW` pixels, so the scroll bar is right, but only the rows inside the box are drawn, each placed at its own height with `position: absolute`. When the box scrolls, `onScroll` keeps how far, and the next draw works out which rows that is.\n\nScroll it. The numbers go up, and there are never more than eleven rows on the page.',
            code: R5_WIN1 },
          { t: 'choice', q: 'Rows are 30 pixels high, and the box has scrolled 600 pixels. Which row is at the top?',
            opts: ['Row 21, the one at index 20', 'Row 600, the one at index 599', 'Row 1, since rows never move', 'Row 30, the one at index 29'], a: 0,
            why: '600 divided by 30 is 20, so twenty rows have gone past. Index 20 is the twenty-first row.' },
          { t: 'blank', q: 'Work out the first row in view', code: `const first = Math.floor(___ / ROW);`, gaps: ['top'],
            opts: ['top', 'ROW', 'HEIGHT', 'ROWS.length'],
            why: '`top` is how far the box has scrolled, in pixels. Divided by the height of a row, it’s how many rows have gone past.' },
          { t: 'learn', h: 'A few extra on each side', css: R5_WCSS,
            md: 'Scroll fast, and the browser can show the box before React has drawn the new rows, leaving a gap for a moment. Drawing a few rows above and below the box, called overscan, hides it.\n\nKeys matter here too. Each row keeps its own key, `r`, rather than its place in `shown`, which changes with every scroll: then a row that stays in view is left alone.',
            code: R5_WIN2 },
          { t: 'learn', h: 'In a real app',
            md: 'Libraries such as TanStack Virtual and react-window do these sums for you, including rows of different heights. CSS can help as well: `content-visibility: auto` lets the browser skip laying out and painting the parts that are off screen, though the elements are all still there.\n\nWhichever you use, measure before and after. Windowing has a cost too: the browser’s find in page can’t see rows that aren’t drawn.' },
          { t: 'choice', q: 'What does windowing a long list give up?',
            opts: ['Find in page can’t see the rows that aren’t drawn', 'The list can no longer be scrolled with a mouse', 'Every row has to be drawn twice over', 'The scroll bar shows the wrong length'], a: 0,
            why: 'Only the rows in view exist on the page. Anything that reads the page, find in page included, can’t see the rest.' },
          { t: 'code', q: 'This list draws all 5,000 items. Window it: keep how far `.box` has scrolled in state, and draw only the rows in view, with `EXTRA` more on each side, each at its own `top`.',
            css: R5_WCSS,
            starter: R5_ITEMS0,
            flow: [{ dom: [{ sel: 'li', text: 'Item 1', msg: 'Item 1 should be at the top before any scrolling.' }, { sel: 'li:nth-of-type(18)', count: 0, msg: 'Draw only the rows in the box, and `EXTRA` more on each side: no more than about fifteen at once. Work out `first` and `last` from `top`, and draw `ITEMS.slice(first, last)`.' }] },
              { scroll: ['.box', 3000] },
              { dom: [{ sel: 'li', text: 'Item 101', msg: 'After scrolling 3,000 pixels, Item 101 should be at the top of the box. Keep the box’s `scrollTop` in state with `onScroll`.' }, { sel: 'li', text: 'Item 101', css: { top: '3000px' }, msg: 'Each row should sit at its own place in the whole list, not in the slice: `top: (first + i) * ROW`.' },{ sel: 'li', text: 'Item 1', count: 0, msg: 'After scrolling 3,000 pixels, Item 1 is far out of view, and shouldn’t be drawn.' }, { sel: 'li:nth-of-type(18)', count: 0, msg: 'After scrolling, there should still be only about fifteen rows drawn.' }] },
              { scroll: ['.box', 149700] },
              { dom: [{ sel: 'li', text: 'Item 5000', msg: 'Scrolled to the very bottom, Item 5000 should be drawn. Don’t let `last` go past `ITEMS.length`.' }] }],
            must: [[/onScroll/, 'Keep how far the box has scrolled: `onScroll={(e) => setTop(e.currentTarget.scrollTop)}`.'], [/\.slice\s*\(/, 'Draw only part of the list, with `ITEMS.slice(first, last)`.']],
            nudge: 'Two numbers decide everything: the first row to draw, and the one after the last. Both come from how far the box has scrolled.',
            hint: '`const [top, setTop] = useState(0);`, `const first = Math.max(0, Math.floor(top / ROW) - EXTRA);`, `const last = Math.min(ITEMS.length, Math.ceil((top + HEIGHT) / ROW) + EXTRA);`. Map over `ITEMS.slice(first, last)`, with `top: (first + i) * ROW` on each row, and put `onScroll` on the box.',
            sol: R5_ITEMS1 }
        ]
      },
      {
        id: 'r19l3', title: 'Build: five thousand contacts', blurb: 'Three stages: only the rows in view, a search that starts at the top, and a pick that draws one row', build: true,
        steps: [
          { t: 'learn', h: 'Big, and still quick',
            md: 'This build is an address book of 5,000 people that never feels it. Windowing keeps the page small, a search works on the whole list, and picking someone draws the one row that changed, which you’ll measure rather than guess.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. The list draws all 5,000 rows. Window it, as in the last lesson: keep how far `.box` has scrolled, and draw only the rows in view, with `EXTRA` on each side, as `Row`s placed at their own `top`.',
            css: R5_WCSS,
            starter: R5_CT0,
            flow: [{ dom: [{ sel: 'li button', text: '1. Ann Ash', msg: 'The first person, 1. Ann Ash, should be at the top.' }, { sel: 'li:nth-of-type(18)', count: 0, msg: 'Draw only the rows in view, and `EXTRA` on each side: no more than about fifteen.' }] },
              { scroll: ['.box', 3000] },
              { dom: [{ sel: 'li button', text: '101. Ann Ash', msg: 'After scrolling 3,000 pixels, 101. Ann Ash should be drawn.' }, { sel: 'li:nth-of-type(18)', count: 0, msg: 'After scrolling, there should still be only about fifteen rows.' }] }],
            must: [[/onScroll/, 'Keep how far the box has scrolled with `onScroll`.'], [/\.slice\s*\(/, 'Draw only part of the list, with `PEOPLE.slice(first, last)`.']],
            nudge: 'The sums are the same as in the last lesson. `Row` already takes its `top` as a prop.',
            hint: '`const [top, setTop] = useState(0);`, then `first`, `last` and `const shown = PEOPLE.slice(first, last);`. Draw `shown.map((p, i) => <Row key={p.id} person={p} top={(first + i) * ROW} />)`, and give the box `onScroll={(e) => setTop(e.currentTarget.scrollTop)}`.',
            sol: R5_CT1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a search box above the list, labelled Search, with `id="find"`. Work out `found`, the people whose name contains what’s typed, whatever its capitals, with `useMemo`, and window `found` instead of `PEOPLE`. Show `<p className="found">` with the number of people found. When the search changes, scroll the box back to the top.',
            css: R5_WCSS,
            starter: R5_CT1,
            flow: [{ scroll: ['.box', 3000] },
              { dom: [{ sel: 'li button', text: '101. Ann Ash', msg: 'Before any search, scrolling 3,000 pixels should still reach 101. Ann Ash.' }] },
              { type: ['#find', 'ivy eden'] },
              { dom: [{ sel: '.found', text: '100 people', msg: 'Searching for ivy eden should find 100 people, and say so in `<p className="found">`.' }, { sel: 'li button', text: '49. Ivy Eden', msg: 'After a new search, the first match, 49. Ivy Eden, should be in view. The box was still scrolled down: in the box’s `onChange`, set `box.current.scrollTop = 0` and `setTop(0)`.' }, { sel: 'li button', text: /Ann|Bo |Cy/, count: 0, msg: 'Only the people whose names match should be drawn.' }] },
              { type: ['#find', 'IVY'] },
              { dom: [{ sel: '.found', text: '500 people', msg: 'The search shouldn’t care about capitals: IVY should find 500 people.' }] }],
            must: [[/useMemo\s*\(/, 'Work out `found` with `useMemo`, so that it’s only worked out again when the search changes.']],
            nudge: 'The windowing sums don’t care where the list came from. Give them `found`, and remember that a short list can’t be seen from 3,000 pixels down.',
            hint: '`const [query, setQuery] = useState(""); const box = useRef(null); const found = useMemo(() => PEOPLE.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase())), [query]);`. Use `found` in `last`, `shown` and the list’s height. On the input: `onChange={(e) => { setQuery(e.target.value); box.current.scrollTop = 0; setTop(0); }}`, and `ref={box}` on the box.',
            sol: R5_CT2 },
          { t: 'code', carry: true, q: 'Stage 3. Pressing a person picks them: show `<p className="picked">` with Picked: and their name, and give their row the class `on`. Make `Row` count its draws in `<span className="draws">`, wrap it in `memo`, and hand it `picked` as true or false and a steady `onPick`, so that a pick draws only the row that changed, and scrolling draws only the rows that come into view.',
            css: R5_WCSS,
            starter: R5_CT2,
            flow: [{ click: 'li button', nth: 2 },
              { dom: [{ sel: '.picked', text: 'Picked: Cy Ash', msg: 'Pressing 3. Cy Ash should show Picked: Cy Ash.' }, { sel: 'li.on button', text: '3. Cy Ash', msg: 'The picked row should have the class `on`.' }, { sel: '.draws', count: 12, msg: 'Each row should show how often it’s been drawn, in `<span className="draws">`, counted with a ref.' }, { sel: '.draws', text: '2', count: 1, msg: 'A pick should draw only the picked row again, and every other row should still show 1. Wrap `Row` in `memo`, pass `picked={picked === p}`, and make `onPick` with `useCallback`.' }] },
              { scroll: ['.box', 60] },
              { dom: [{ sel: '.draws', text: '2', count: 1, msg: 'Scrolling a little shouldn’t draw the rows that were already in view: `onPick` has to stay the same function, made with `useCallback`.' }, { sel: '.draws', text: /^([3-9]|\d\d+)$/, count: 0, msg: 'No row should have been drawn more than twice.' }] }],
            must: [[/memo\s*\(/, 'Wrap `Row` in `memo`, so that a row whose props haven’t changed is skipped.'], [/useCallback\s*\(/, 'Make `onPick` with `useCallback`, so that it’s the same function on every draw.'], [/draws\.current\s*(\+=\s*1|\+\+)/, 'Count each row’s draws with a ref: `draws.current += 1;`.']],
            nudge: 'Give each row only what it needs to draw itself: its person, its place, whether it’s the picked one, and a function that never changes.',
            hint: '`const [picked, setPicked] = useState(null); const onPick = useCallback((p) => setPicked(p), []);`. Make `Row` `memo(function Row({ person, top, picked, onPick }) { … })`, with `const draws = useRef(0); draws.current += 1;`, `className={picked ? "on" : ""}`, a button that calls `onPick(person)`, and `<span className="draws">{draws.current}</span>`. Pass `picked={picked === p} onPick={onPick}`, and show `{picked && <p className="picked">Picked: {picked.name}</p>}`.',
            sol: R5_CT3,
            why: 'Five thousand people, a search over all of them, and a pick that costs one row. Each of those numbers was measured, not hoped for: that’s how speed work should go.' }
        ]
      }
    ]
  }
);

/* r20: accessibility as a habit */
var R5_ICONS = `export default function App() {
  return (
    <div className="card">
      <h3>Mint tea</h3>
      <p>Fresh leaves, from Kent.</p>
      <button>✕</button>
      <button aria-label="Close">✕</button>
    </div>
  );
}`;
var R5_FAV = `import { useState } from 'react';

export default function App() {
  const [fav, setFav] = useState(false);
  return (
    <div>
      <h3>Mint tea</h3>
      <button aria-label="Favourite"
        aria-pressed={fav}
        onClick={() => setFav(!fav)}>
        {fav ? "♥" : "♡"}
      </button>
    </div>
  );
}`;
var R5_DISC = `import { useState } from 'react';

export default function App() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <h3>
        <button aria-expanded={open}
          aria-controls="delivery"
          onClick={() => setOpen(!open)}>
          How long does delivery take?
        </button>
      </h3>
      <p id="delivery" hidden={!open}>
        Two or three working days.
      </p>
    </div>
  );
}`;
var R5_FAQ_DATA = `import { useState } from 'react';

const FAQ = [
  { q: "Do you deliver?",
    a: "Yes, across the UK." },
  { q: "Can I return things?",
    a: "Within 30 days." },
  { q: "Is the tea organic?",
    a: "All of it is." },
];
`;
var R5_FAQ_APP = `
export default function App() {
  return (
    <div>
      {FAQ.map((f, i) => (
        <Question key={f.q} n={i + 1}
          q={f.q} a={f.a} />
      ))}
    </div>
  );
}`;
var R5_FAQ0 = R5_FAQ_DATA + `
function Question({ n, q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <h3 onClick={() => setOpen(!open)}>
        {q} {open ? "−" : "+"}
      </h3>
      {open && <p>{a}</p>}
    </div>
  );
}
` + R5_FAQ_APP;
var R5_FAQ1 = R5_FAQ_DATA + `
function Question({ n, q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <h3>
        <button aria-expanded={open}
          aria-controls={"answer-" + n}
          onClick={() => setOpen(!open)}>
          {q}{" "}
          <span aria-hidden="true">
            {open ? "−" : "+"}
          </span>
        </button>
      </h3>
      <p id={"answer-" + n} hidden={!open}>
        {a}
      </p>
    </div>
  );
}
` + R5_FAQ_APP;
/* r20l2: tabs */
var R5_TCSS = '[role=tablist] button{margin:0 2px 0 0;border-radius:8px 8px 0 0}[role=tab][aria-selected=true]{background:#24325a;color:#fff}[role=tabpanel]{border:1px solid #8a8a8a;padding:8px;border-radius:0 8px 8px 8px}';
var R5_TABS = (imp, extra, btn) => imp + `
const TABS = [
  { id: "teas", label: "Teas",
    text: "Green, black and mint." },
  { id: "cakes", label: "Cakes",
    text: "Scones and flapjacks." },
  { id: "drinks", label: "Drinks",
    text: "Juice and lemonade." },
];

export default function App() {
  const [at, setAt] = useState(0);
` + extra + `  const tab = TABS[at];
  return (
    <div>
      <div role="tablist" aria-label="Menu">
        {TABS.map((t, i) => (
          <button key={t.id} role="tab"
            id={"tab-" + t.id}
            aria-selected={i === at}
            aria-controls={"panel-" + t.id}
            tabIndex={i === at ? 0 : -1}
` + btn + `            onClick={() => setAt(i)}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel"
        id={"panel-" + tab.id}
        aria-labelledby={"tab-" + tab.id}>
        {tab.text}
      </div>
    </div>
  );
}`;
var R5_TABS0 = R5_TABS(`import { useState } from 'react';
`, '', '');
var R5_TAB_REFS = `            ref={(el) =>
              (tabs.current[i] = el)}
            onKeyDown={keys}
`;
var R5_TAB_MOVE = `  const tabs = useRef([]);
  function move(to) {
    const n = (to + TABS.length) % TABS.length;
    setAt(n);
    tabs.current[n].focus();
  }
`;
var R5_TABS1 = R5_TABS(`import { useState, useRef } from 'react';
`, R5_TAB_MOVE + `  function keys(e) {
    if (e.key === "ArrowRight") move(at + 1);
    if (e.key === "ArrowLeft") move(at - 1);
  }
`, R5_TAB_REFS);
var R5_TABS2 = R5_TABS(`import { useState, useRef } from 'react';
`, R5_TAB_MOVE + `  function keys(e) {
    if (e.key === "ArrowRight") move(at + 1);
    if (e.key === "ArrowLeft") move(at - 1);
    if (e.key === "Home") move(0);
    if (e.key === "End") move(TABS.length - 1);
  }
`, R5_TAB_REFS);
var R5_GONE = `import { useState, useRef, useEffect }
  from 'react';

export default function App() {
  const [items, setItems] = useState(
    ["Milk", "Bread", "Eggs"]);
  const buttons = useRef({});
  const heading = useRef(null);
  const next = useRef(null);
  useEffect(() => {
    if (next.current === null) return;
    const el = buttons.current[next.current];
    (el || heading.current).focus();
    next.current = null;
  }, [items]);
  function remove(i) {
    const after = items[i + 1] ?? items[i - 1];
    next.current = after ?? "";
    setItems(items.filter((_, j) => j !== i));
  }
  return (
    <div>
      <h2 tabIndex={-1} ref={heading}>
        Shopping
      </h2>
      <ul>
        {items.map((it, i) => (
          <li key={it}>
            {it}{" "}
            <button aria-label={"Remove " + it}
              ref={(el) =>
                (buttons.current[it] = el)}
              onClick={() => remove(i)}>
              ✕
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}`;
/* r20l3: a shopping list for everyone */
var R5_SCSS = '.got{text-decoration:line-through;color:#666}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}label{margin-right:6px}';
var R5_SHOP = (imp, top, add, remove, said, head, box, row) => imp + `
export default function App() {
  const [items, setItems] = useState([
    { name: "Milk", got: false },
    { name: "Bread", got: false },
  ]);
  const [text, setText] = useState("");
` + top + `  function add(e) {
    e.preventDefault();
    const name = text.trim();
    if (!name) return;
    setItems([...items,
      { name: name, got: false }]);
    setText("");
` + add + `  }
  function toggle(name) {
    setItems(items.map((it) => it.name === name
      ? { ...it, got: !it.got } : it));
  }
  function remove(i) {
` + remove + `    setItems(items.filter((_, j) => j !== i));
  }
  return (
    <div>
` + head + said + `      <form onSubmit={add}>
` + box + `        <button>Add</button>
      </form>
      <ul>
        {items.map((it, i) => (
          <li key={it.name}
            className={it.got ? "got" : ""}>
            {it.name}{" "}
` + row + `          </li>
        ))}
      </ul>
    </div>
  );
}`;
var R5_SH_ROW0 = `            <button
              onClick={() => toggle(it.name)}>
              ✓
            </button>
            <button className="remove"
              onClick={() => remove(i)}>
              ✕
            </button>
`;
var R5_SH_ROW1 = `            <button
              aria-label={it.name + " bought"}
              aria-pressed={it.got}
              onClick={() => toggle(it.name)}>
              ✓
            </button>
            <button className="remove"
              aria-label={"Remove " + it.name}
              onClick={() => remove(i)}>
              ✕
            </button>
`;
var R5_SH_ROW3 = R5_SH_ROW1.replace(`              aria-label={"Remove " + it.name}
`, `              aria-label={"Remove " + it.name}
              ref={(el) =>
                (buttons.current[it.name] = el)}
`);
var R5_SH_BOX0 = `        <input value={text}
          placeholder="Add an item"
          onChange={(e) =>
            setText(e.target.value)} />
`;
var R5_SH_BOX1 = `        <label htmlFor="item">Item</label>
        <input id="item" value={text}
          onChange={(e) =>
            setText(e.target.value)} />
`;
var R5_SH_BOX3 = R5_SH_BOX1.replace(`<input id="item" value={text}`, `<input id="item" value={text}
          ref={box}`);
var R5_SH_HEAD = `      <h2>Shopping</h2>
`;
var R5_SH_HEAD3 = `      <h2 tabIndex={-1} ref={heading}>
        Shopping
      </h2>
`;
var R5_SH_SAID = `      <p role="status" className="sr">
        {said}
      </p>
`;
var R5_SH0 = R5_SHOP(`import { useState } from 'react';
`, '', '', '', '', R5_SH_HEAD, R5_SH_BOX0, R5_SH_ROW0);
var R5_SH1 = R5_SHOP(`import { useState } from 'react';
`, '', '', '', '', R5_SH_HEAD, R5_SH_BOX1, R5_SH_ROW1);
var R5_SH2 = R5_SHOP(`import { useState } from 'react';
`, `  const [said, setSaid] = useState("");
`, `    setSaid("Added " + name);
`, `    setSaid("Removed " + items[i].name);
`, R5_SH_SAID, R5_SH_HEAD, R5_SH_BOX1, R5_SH_ROW1);
var R5_SH3 = R5_SHOP(`import { useState, useRef, useEffect }
  from 'react';
`, `  const [said, setSaid] = useState("");
  const box = useRef(null);
  const heading = useRef(null);
  const buttons = useRef({});
  const next = useRef(null);
  useEffect(() => {
    if (next.current === null) return;
    const el = buttons.current[next.current];
    (el || heading.current).focus();
    next.current = null;
  }, [items]);
`, `    setSaid("Added " + name);
    box.current.focus();
`, `    setSaid("Removed " + items[i].name);
    const after = items[i + 1] ?? items[i - 1];
    next.current = after ? after.name : "";
`, R5_SH_SAID, R5_SH_HEAD3, R5_SH_BOX3, R5_SH_ROW3);

COURSE_REACT.units.push(
  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'r20', title: 'Accessibility as a habit',
    lessons: [
      {
        id: 'r20l1', title: 'Names, roles and states', blurb: 'Every control says what it is, what it’s called, and how it stands',
        steps: [
          { t: 'learn', h: 'What it is, what it’s called, how it stands', css: '.card{border:1px solid #bbb;border-radius:8px;padding:8px}',
            md: 'For every control, a screen reader says three things: its role, such as button, link or checkbox; its name, such as Save; and its state, such as pressed, expanded or checked. The right element gives the role, as Level 3 showed, and the name usually comes from the text inside.\n\nAn icon has no name worth hearing. The first ✕ here is read by the name of its symbol, if at all, which tells nobody what it does. The second has `aria-label="Close"`, and is read as “Close, button”.',
            code: R5_ICONS },
          { t: 'choice', q: 'A button shows only a picture of a bin. What should give it a name?',
            opts: ['`aria-label="Delete"` on the button itself', 'A `title` that says “bin icon” on hover', 'The file name of the picture of the bin', 'Nothing: screen readers describe pictures'], a: 0,
            why: 'The name should say what the button does, not what the picture shows. `aria-label` gives it one without changing what anyone sees.' },
          { t: 'learn', h: 'Buttons that stay pressed',
            md: 'A button that switches something on and off is a toggle. `aria-pressed={fav}` gives it a state, so a screen reader says “Favourite, toggle button, pressed”. Press it and listen to the state change, not the name.\n\nKeep the name the same either way. If it also changed to Unfavourite, the state would be said twice, two different ways, and nobody could tell which was meant.',
            code: R5_FAV },
          { t: 'blank', q: 'Make Bold a toggle that says whether it’s on', code: `<button aria-pressed={___}\n  onClick={() => setBold(!bold)}>\n  Bold\n</button>`, gaps: ['bold'],
            opts: ['bold', '!bold', 'true', 'setBold'],
            why: '`aria-pressed` follows the state: true while bold is on, false while it’s off. React writes either one into the page.' },
          { t: 'learn', h: 'Open or closed: `aria-expanded`',
            md: 'A button that shows and hides a panel says whether it’s open with `aria-expanded`, and which panel it opens with `aria-controls`, the panel’s id. The panel stays in the page, with `hidden` while it’s closed, so it’s gone for everybody, screen readers included.\n\nThe button sits inside the heading, so someone moving from heading to heading still finds each question.',
            code: R5_DISC },
          { t: 'choice', q: 'A Details button opens a panel below it. Which attribute says the panel is open?',
            opts: ['`aria-expanded="true"` on the button', '`aria-pressed="true"` on the button', '`aria-hidden="false"` on the panel', '`role="open"` on the panel itself'], a: 0,
            why: '`aria-expanded` is the state of a control that opens something. `aria-pressed` is for toggles that stay on, and there is no `open` role.' },
          { t: 'code', q: 'Each question here is a heading that opens when clicked, which only a mouse or a finger can do. Make each a `<button>` inside its `<h3>`, with `aria-expanded` and `aria-controls` naming its answer, `answer-1` and so on. Keep each answer in the page with that id, `hidden` while closed. Hide the + and − from screen readers with `aria-hidden="true"`, since `aria-expanded` already says it.',
            starter: R5_FAQ0,
            flow: [{ dom: [{ sel: 'h3 button', count: 3, msg: 'Each question should be a `<button>` inside its `<h3>`.' }, { sel: 'button[aria-expanded="false"]', count: 3, msg: 'Each closed question should say so: `aria-expanded={open}`.' }, { sel: 'button', name: 'Do you deliver?', msg: 'Each button should be named by its question alone. Put the sign in `<span aria-hidden="true">`, so that it isn’t read out.' }, { sel: 'button[aria-controls="answer-1"]', msg: 'The first button should name its answer: `aria-controls={"answer-" + n}`.' }, { sel: '#answer-1', attr: { hidden: '' }, msg: 'Keep each answer in the page with its id, `answer-1` and so on, and hide it with `hidden={!open}` while it’s closed.' }] },
              { click: 'h3 button', nth: 1 },
              { dom: [{ sel: 'button[aria-controls="answer-2"][aria-expanded="true"]', msg: 'Pressing the second question should set its `aria-expanded` to true.' }, { sel: '#answer-2:not([hidden])', text: 'Within 30 days.', msg: 'Pressing the second question should show its answer, Within 30 days.' }, { sel: 'button[aria-expanded="true"]', count: 1, msg: 'Only the question that was pressed should open.' }, { sel: '#answer-1[hidden]', msg: 'The first answer should still be hidden.' }] }],
            nudge: 'The click moves from the heading to a real button inside it. The answer is always there; only `hidden` changes.',
            hint: 'In `Question`: `<h3><button aria-expanded={open} aria-controls={"answer-" + n} onClick={() => setOpen(!open)}>{q} <span aria-hidden="true">{open ? "−" : "+"}</span></button></h3>` and `<p id={"answer-" + n} hidden={!open}>{a}</p>`.',
            sol: R5_FAQ1 }
        ]
      },
      {
        id: 'r20l2', title: 'Keys that move you around', blurb: 'Arrow keys between tabs, and focus that never falls off the page',
        steps: [
          { t: 'learn', h: 'Tabs, as a screen reader knows them', css: R5_TCSS,
            md: 'The ARIA Authoring Practices Guide, from the W3C, describes how each kind of widget should behave. For tabs: the row has `role="tablist"`, each tab `role="tab"` with `aria-selected`, and the panel `role="tabpanel"`, labelled by its tab.\n\nOnly the chosen tab has `tabIndex={0}`. The others have -1, so the Tab key stops in the row once, then moves on to what follows, instead of stopping at every tab.',
            code: R5_TABS0 },
          { t: 'choice', q: 'Why do the tabs that aren’t chosen have `tabIndex={-1}`?',
            opts: ['So Tab stops in the row once, and arrows move inside it', 'So that they can’t be pressed with a mouse at all', 'So that screen readers skip them altogether', 'Because only one element on a page can be a button'], a: 0,
            why: 'A row of ten tabs shouldn’t cost ten presses of Tab. This pattern, where only one item in a group can be reached with Tab, is called a roving tab index.' },
          { t: 'learn', h: 'Arrow keys', css: R5_TCSS,
            md: 'Inside the row, the arrow keys move from tab to tab, choosing each one and moving the focus to it. Keep the tabs’ elements in a ref, filled by callback refs, so that `move` can focus the one it chose.\n\nAdding the length before `%` wraps both ways: right from the last tab reaches the first, and left from the first reaches the last. Press a tab, then try the arrow keys.',
            code: R5_TABS1 },
          { t: 'blank', q: 'Wrap round to the last tab when going left from the first', code: `const n = (to + ___) % TABS.length;`, gaps: ['TABS.length'],
            opts: ['TABS.length', '1', 'at', 'n'],
            why: 'From tab 0, left asks for -1. Adding the length makes it 2, the last of three, and `%` brings anything past the end back to the start.' },
          { t: 'learn', h: 'When the button you pressed has gone',
            md: 'Removing a row removes its Remove button, and the focus with it. The browser drops the focus back to the start of the page, and a keyboard user has to find their way back from the top.\n\nDecide where it goes instead: the next row’s Remove button, or the one before when the last row went, or a heading when the list is empty. Here an effect moves it once the list has been drawn without the row. Try it with the keyboard.',
            code: R5_GONE },
          { t: 'choice', q: 'The last row in a list is removed with its own button. Where is a sensible place for the focus?',
            opts: ['The Remove button of the row that was above it', 'The start of the page, where the browser puts it', 'The browser’s address bar, ready to type', 'Nowhere, until the visitor presses Tab again'], a: 0,
            why: 'The visitor is working through the list, so keep them in it. Next if there is one, the one before if not, and the heading if the list is empty.' },
          { t: 'code', q: 'These tabs have the right roles, but no keyboard. Add it: ArrowRight and ArrowLeft move to the next and previous tab, wrapping round, Home goes to the first and End to the last. Each move chooses the tab and moves the focus to it.',
            css: R5_TCSS,
            starter: R5_TABS0,
            flow: [{ key: ['#tab-teas', 'ArrowRight'] },
              { focus: '#tab-cakes', msg: 'ArrowRight on Teas should move the focus to Cakes. Keep the tabs in a ref, and call `focus()` on the one you move to.' },
              { dom: [{ sel: '#tab-cakes', attr: { 'aria-selected': 'true' }, msg: 'Moving to Cakes should choose it as well.' }, { sel: '[role=tabpanel]', text: 'Scones and flapjacks.', msg: 'The panel should show what the chosen tab holds.' }, { sel: '[role=tab][tabindex="0"]', count: 1, msg: 'Only the chosen tab should have `tabIndex={0}`.' }] },
              { key: [':focus', 'End'] }, { focus: '#tab-drinks', msg: 'End should move to the last tab, Drinks.' },
              { key: [':focus', 'ArrowRight'] }, { focus: '#tab-teas', msg: 'ArrowRight on the last tab should wrap round to the first, Teas.' },
              { key: [':focus', 'ArrowLeft'] }, { focus: '#tab-drinks', msg: 'ArrowLeft on the first tab should wrap round to the last, Drinks. Add the length before `%`.' },
              { key: [':focus', 'Home'] }, { focus: '#tab-teas', msg: 'Home should move to the first tab, Teas.' },
              { dom: [{ sel: '#tab-teas', attr: { 'aria-selected': 'true' }, msg: 'After Home, Teas should be chosen again.' }] }],
            must: [[/onKeyDown/, 'Listen for keys on the tabs with `onKeyDown`.'], [/\.focus\s*\(/, 'Move the focus with `focus()` on the tab you move to.']],
            nudge: 'One function, `move(to)`, can do every key’s work: wrap the number, choose that tab, and focus it.',
            hint: '`const tabs = useRef([]);`, `function move(to) { const n = (to + TABS.length) % TABS.length; setAt(n); tabs.current[n].focus(); }`, and in `keys(e)`: ArrowRight moves to `at + 1`, ArrowLeft to `at - 1`, Home to 0 and End to `TABS.length - 1`. On each tab: `ref={(el) => (tabs.current[i] = el)}` and `onKeyDown={keys}`.',
            sol: R5_TABS2 }
        ]
      },
      {
        id: 'r20l3', title: 'Build: a shopping list for everyone', blurb: 'Three stages: names and states, changes said out loud, and focus that’s never lost', build: true,
        steps: [
          { t: 'learn', h: 'Nothing new, everything together',
            md: 'This last build takes a shopping list that works with a mouse and makes it work for everyone: every control named and saying how it stands, every change announced, and the focus always somewhere sensible.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Give the box a visible label, Item, joined to it with `id="item"`. Make each ✓ a toggle named with the item and bought, such as Milk bought, with `aria-pressed`. Name each ✕ Remove and the item, such as Remove Milk.',
            css: R5_SCSS,
            starter: R5_SH0,
            flow: [{ dom: [{ sel: '#item', name: 'Item', msg: 'The box should be labelled Item: `<label htmlFor="item">Item</label>` and `id="item"` on the box.' }, { sel: 'li .remove', name: 'Remove Milk', msg: 'Milk’s ✕ should be named Remove Milk: `aria-label={"Remove " + it.name}`.' }, { sel: 'button[aria-pressed="false"]', name: 'Milk bought', msg: 'Milk’s ✓ should be a toggle named Milk bought, with `aria-pressed={it.got}`.' }, { sel: 'button[aria-pressed]', count: 2, msg: 'Each item’s ✓ should have `aria-pressed`.' }] },
              { click: 'button[aria-pressed]' },
              { dom: [{ sel: 'button[aria-pressed="true"]', name: 'Milk bought', msg: 'Pressing Milk’s ✓ should set its `aria-pressed` to true, and keep its name.' }, { sel: 'li.got', text: /^Milk/, msg: 'Pressing Milk’s ✓ should still cross Milk off.' }] },
              { type: ['#item', 'Eggs'] }, { click: 'form button' },
              { dom: [{ sel: 'li .remove', name: 'Remove Eggs', msg: 'A new item should get its names too: Remove Eggs.' }] }],
            nudge: 'Three names and one state. A visible label beats a placeholder, which vanishes as soon as anyone types.',
            hint: 'Replace the placeholder with `<label htmlFor="item">Item</label>` and give the input `id="item"`. On the ✓: `aria-label={it.name + " bought"}` and `aria-pressed={it.got}`. On the ✕: `aria-label={"Remove " + it.name}`.',
            sol: R5_SH1 },
          { t: 'code', carry: true, q: 'Stage 2. Say each change out loud. Add `<p role="status" className="sr">` above the form, there from the start and empty, and put Added and the name in it after adding, and Removed and the name after removing. The class `sr` hides it from sight but not from screen readers.',
            css: R5_SCSS,
            starter: R5_SH1,
            flow: [{ dom: [{ sel: '[role=status]', count: 1, msg: 'Put `<p role="status" className="sr">` in the page from the start. A live region that only appears with its message is often missed.' }, { sel: '[role=status]', text: '', msg: 'Before anything happens, the status should be empty.' }] },
              { type: ['#item', 'Eggs'] }, { click: 'form button' },
              { dom: [{ sel: '[role=status]', text: 'Added Eggs', msg: 'After adding Eggs, the status should say Added Eggs.' }] },
              { click: 'li .remove' },
              { dom: [{ sel: '[role=status]', text: 'Removed Milk', msg: 'After removing Milk, the status should say Removed Milk.' }, { sel: 'li', count: 2, msg: 'Removing Milk should leave two items.' }] }],
            must: [[/role="status"/, 'Use `role="status"` for the announcements: it waits politely for the screen reader to finish what it’s saying.']],
            nudge: 'A screen reader notices when the text of a live region changes, so the region must already be on the page, and only its words change.',
            hint: '`const [said, setSaid] = useState("");` and `<p role="status" className="sr">{said}</p>` above the form. In `add`: `setSaid("Added " + name);`. In `remove`, before the list changes: `setSaid("Removed " + items[i].name);`.',
            sol: R5_SH2 },
          { t: 'code', carry: true, q: 'Stage 3. Never lose the focus. After adding, put it back in the box. After removing, move it to the next item’s ✕, or the one before when the last went, or the `Shopping` heading, with `tabIndex={-1}`, when the list is empty.',
            css: R5_SCSS,
            starter: R5_SH2,
            flow: [{ type: ['#item', 'Eggs'] }, { click: 'form button' },
              { focus: '#item', msg: 'After adding, the focus should go back to the box, ready for the next item: keep it in a ref and call `focus()` in `add`.' },
              { click: 'li .remove' },
              { dom: [{ sel: 'li', count: 2, msg: 'Removing Milk should leave Bread and Eggs.' }] },
              { focus: 'li:nth-of-type(1) .remove', msg: 'After removing Milk, the focus should move to the next item’s ✕, Remove Bread.' },
              { click: 'li .remove', nth: 1 },
              { focus: 'li:nth-of-type(1) .remove', msg: 'After removing the last item, Eggs, the focus should move to the ✕ of the item before it, Remove Bread.' },
              { click: 'li .remove' },
              { focus: 'h2', msg: 'With the list empty, the focus should move to the Shopping heading: `tabIndex={-1}`, a ref, and `focus()`.' },
              { dom: [{ sel: '[role=status]', text: 'Removed Bread', msg: 'The status should still say what was removed.' }] }],
            must: [[/tabIndex=\{\s*-1\s*\}/, 'Give the heading `tabIndex={-1}`, so that code can focus it.'], [/useEffect\s*\(/, 'Move the focus in an effect, once the list has been drawn without the item.']],
            nudge: 'The ✕ you want to focus may only exist once the list has been drawn again, so remember where the focus should go, and move it in an effect.',
            hint: 'Refs: `box` on the input, `heading` on the `<h2 tabIndex={-1}>`, and `buttons`, an object filled by `ref={(el) => (buttons.current[it.name] = el)}` on each ✕. In `add`: `box.current.focus();`. In `remove`: `const after = items[i + 1] ?? items[i - 1]; next.current = after ? after.name : "";`. Then `useEffect(() => { if (next.current === null) return; const el = buttons.current[next.current]; (el || heading.current).focus(); next.current = null; }, [items]);`.',
            sol: R5_SH3,
            why: 'That completes Level 5, and the React course. From a first component to tested hooks, forms that help, lists of thousands and apps that anyone can use: you can now build React the way good teams do, and check that it stays that way.' }
        ]
      }
    ]
  }
);
