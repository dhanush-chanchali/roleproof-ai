import type { CheatSheet } from "../lib/content/types";

export const CHEATSHEETS: CheatSheet[] = [
  /* ------------------------------------------------------------------ PYTHON */
  {
    id: "cs-python",
    title: "Python Essentials",
    category: "Python",
    summary: "Core Python syntax, data structures, functions, classes and the standard-library tools you reach for daily.",
    sections: [
      {
        title: "Types & slicing",
        items: [
          { label: "Core types", code: "n = 3; x = 2.5; s = 'hi'; ok = True; z = None", note: "Everything is an object; bool is a subclass of int, so True + True == 2." },
          { label: "Slicing", code: "a = [0, 1, 2, 3, 4]\na[1:4]   # [1, 2, 3]\na[::2]   # [0, 2, 4]\na[-2:]   # [3, 4]", note: "Slices are [start:stop:step], stop is exclusive, and they return a copy." },
          { label: "Reverse", code: "a[::-1]\ns[::-1]", note: "A negative step reverses lists, tuples and strings without mutating them." },
          { label: "f-strings", code: "name = 'Ada'; pi = 3.14159\nf'{name!r} {pi:.2f} {1000000:,}'", note: "Format specs after the colon control precision, padding and separators." },
          { label: "Unpacking", code: "first, *rest = [1, 2, 3, 4]\na, b = b, a", note: "Star-unpacking captures the remainder; tuple swap needs no temp variable." },
          { label: "Truthiness", code: "bool([]), bool(''), bool(0), bool(None)  # all False", note: "Empty containers, 0 and None are falsy; use 'is None' to test for None specifically." },
        ],
      },
      {
        title: "Comprehensions",
        items: [
          { label: "List comprehension", code: "squares = [x * x for x in range(5)]", note: "Faster and clearer than a loop with append for simple transforms." },
          { label: "With filter", code: "evens = [x for x in nums if x % 2 == 0]", note: "The trailing if filters items; an if/else expression must go before the for." },
          { label: "Dict comprehension", code: "lengths = {w: len(w) for w in words}", note: "Builds a dict in one pass; later duplicate keys overwrite earlier ones." },
          { label: "Set comprehension", code: "unique = {x.lower() for x in items}", note: "Deduplicates while transforming." },
          { label: "Generator expression", code: "total = sum(x * x for x in range(10**6))", note: "Parentheses make it lazy, so no full list is built in memory." },
        ],
      },
      {
        title: "Dicts & sets",
        items: [
          { label: "Safe lookup", code: "d.get('k', 0)", note: "Returns a default instead of raising KeyError." },
          { label: "setdefault / defaultdict", code: "from collections import defaultdict\ng = defaultdict(list)\ng['a'].append(1)", note: "Great for grouping without checking whether the key exists." },
          { label: "Iterate items", code: "for k, v in d.items():\n    print(k, v)", note: "Do not add or remove keys while iterating; iterate over list(d) if you must." },
          { label: "Merge dicts", code: "merged = a | b\nmerged = {**a, **b}", note: "Right-hand values win on key conflicts; | needs Python 3.9+." },
          { label: "Set algebra", code: "a & b   # intersection\na | b   # union\na - b   # difference\na ^ b   # symmetric diff", note: "Set membership is O(1) on average, ideal for dedupe and lookups." },
          { label: "Sort by key", code: "sorted(d.items(), key=lambda kv: kv[1], reverse=True)", note: "sorted returns a new list; list.sort() sorts in place and returns None." },
        ],
      },
      {
        title: "Functions",
        items: [
          { label: "Defaults & keywords", code: "def f(a, b=2, *, c=3):\n    return a + b + c\nf(1, c=5)", note: "Parameters after a bare * are keyword-only." },
          { label: "*args / **kwargs", code: "def f(*args, **kwargs):\n    print(args, kwargs)\nf(1, 2, x=3)", note: "args is a tuple of positionals, kwargs a dict of named extras." },
          { label: "Lambda", code: "key = lambda p: (p.age, p.name)", note: "Single-expression anonymous functions; use def when it needs more than one line." },
          { label: "Mutable default trap", code: "def add(x, bucket=None):\n    bucket = [] if bucket is None else bucket\n    bucket.append(x)\n    return bucket", note: "A default like bucket=[] is created once and shared across calls." },
          { label: "Decorator", code: "import functools\ndef log(fn):\n    @functools.wraps(fn)\n    def wrapper(*a, **k):\n        print(fn.__name__)\n        return fn(*a, **k)\n    return wrapper", note: "functools.wraps preserves the wrapped function's name and docstring." },
        ],
      },
      {
        title: "Classes & dataclasses",
        items: [
          { label: "Basic class", code: "class Dog:\n    def __init__(self, name):\n        self.name = name\n    def __repr__(self):\n        return f'Dog({self.name!r})'", note: "Define __repr__ so objects are readable when debugging." },
          { label: "Dataclass", code: "from dataclasses import dataclass, field\n@dataclass\nclass User:\n    name: str\n    tags: list[str] = field(default_factory=list)", note: "Generates __init__, __repr__ and __eq__; use default_factory for mutable defaults." },
          { label: "Frozen dataclass", code: "@dataclass(frozen=True)\nclass Point:\n    x: int\n    y: int", note: "Immutable and hashable, so instances can be dict keys or set members." },
          { label: "Inheritance", code: "class Puppy(Dog):\n    def __init__(self, name):\n        super().__init__(name)", note: "super() delegates to the parent class following the MRO." },
          { label: "Properties", code: "@property\ndef area(self):\n    return self.w * self.h", note: "Exposes a computed value as an attribute without a method call." },
        ],
      },
      {
        title: "Files & exceptions",
        items: [
          { label: "Read a file", code: "with open('a.txt', encoding='utf-8') as f:\n    text = f.read()", note: "The with block closes the file even if an error occurs." },
          { label: "Write / append", code: "with open('out.txt', 'w', encoding='utf-8') as f:\n    f.write('hello\\n')", note: "Mode 'w' truncates the file; use 'a' to append." },
          { label: "pathlib", code: "from pathlib import Path\np = Path('data') / 'a.json'\np.read_text(encoding='utf-8')", note: "Path objects are the modern replacement for os.path string juggling." },
          { label: "try / except", code: "try:\n    n = int(s)\nexcept ValueError as e:\n    print(e)\nelse:\n    print('ok')\nfinally:\n    print('done')", note: "Catch specific exceptions; avoid a bare except which hides bugs." },
          { label: "Raise & custom error", code: "class AppError(Exception):\n    pass\nraise AppError('bad input')", note: "Custom exception types let callers handle failures precisely." },
          { label: "JSON", code: "import json\nobj = json.loads(s)\njson.dumps(obj, indent=2)", note: "loads/dumps work on strings; load/dump work on file objects." },
        ],
      },
      {
        title: "Handy stdlib",
        items: [
          { label: "Counter", code: "from collections import Counter\nCounter('banana').most_common(2)", note: "Counts hashables; most_common(n) gives the top n pairs." },
          { label: "deque", code: "from collections import deque\nq = deque([1, 2]); q.appendleft(0); q.popleft()", note: "O(1) pushes and pops at both ends; list.pop(0) is O(n)." },
          { label: "enumerate / zip", code: "for i, (a, b) in enumerate(zip(xs, ys), start=1):\n    ...", note: "Avoid manual index counters; zip stops at the shortest input." },
          { label: "itertools", code: "from itertools import chain, groupby, combinations\nlist(combinations([1, 2, 3], 2))", note: "Lazy building blocks for combinatorics, chaining and grouping." },
          { label: "heapq", code: "import heapq\nheapq.nsmallest(3, nums)", note: "Provides a min-heap on plain lists; push negatives to emulate a max-heap." },
        ],
      },
    ],
  },

  /* -------------------------------------------------------------------- JAVA */
  {
    id: "cs-java",
    title: "Java Essentials",
    category: "Java",
    summary: "Syntax, OOP, collections, streams, exceptions and string handling for everyday Java.",
    sections: [
      {
        title: "Syntax basics",
        items: [
          { label: "Main method", code: "public class App {\n    public static void main(String[] args) {\n        System.out.println(\"Hello\");\n    }\n}", note: "The entry point; the public class name must match the file name." },
          { label: "Primitives", code: "int n = 5; long big = 5L; double d = 2.5; boolean ok = true; char c = 'a';", note: "Primitives hold values directly; wrappers like Integer can be null." },
          { label: "var (type inference)", code: "var list = new ArrayList<String>();", note: "Java 10+; works only for local variables with an initializer." },
          { label: "Enhanced for", code: "for (String s : names) {\n    System.out.println(s);\n}", note: "Iterates arrays and Iterables; you cannot modify the collection while looping." },
          { label: "Switch expression", code: "String size = switch (n) {\n    case 1, 2 -> \"small\";\n    case 3 -> \"medium\";\n    default -> \"large\";\n};", note: "Java 14+ arrow form has no fall-through and returns a value." },
          { label: "Equality", code: "a.equals(b)   // value\na == b        // reference", note: "Use equals for objects and Strings; == compares references." },
        ],
      },
      {
        title: "OOP",
        items: [
          { label: "Class & constructor", code: "class User {\n    private final String name;\n    User(String name) { this.name = name; }\n    String getName() { return name; }\n}", note: "Keep fields private and expose behaviour through methods." },
          { label: "Interface", code: "interface Shape {\n    double area();\n    default String label() { return \"shape\"; }\n}", note: "Defines a contract; default methods add shared behaviour." },
          { label: "Abstract class", code: "abstract class Animal {\n    abstract String sound();\n    void speak() { System.out.println(sound()); }\n}", note: "Use when subclasses share state or code; a class can extend only one." },
          { label: "Implement / extend", code: "class Circle implements Shape {\n    public double area() { return Math.PI * r * r; }\n}", note: "A class can implement many interfaces; interface methods must be public." },
          { label: "Records", code: "record Point(int x, int y) {}", note: "Java 16+ immutable data carriers with equals, hashCode and toString generated." },
          { label: "Override", code: "@Override\npublic String toString() { return name; }", note: "The annotation makes the compiler catch signature mistakes." },
        ],
      },
      {
        title: "Collections",
        items: [
          { label: "ArrayList", code: "List<Integer> xs = new ArrayList<>();\nxs.add(1); xs.get(0); xs.remove(Integer.valueOf(1));", note: "Fast random access; remove(int) removes by index, remove(Object) by value." },
          { label: "HashMap", code: "Map<String, Integer> m = new HashMap<>();\nm.put(\"a\", 1);\nm.getOrDefault(\"b\", 0);\nm.merge(\"a\", 1, Integer::sum);", note: "Average O(1) lookups; merge is a concise way to count." },
          { label: "Iterate a map", code: "for (Map.Entry<String, Integer> e : m.entrySet()) {\n    e.getKey(); e.getValue();\n}", note: "entrySet avoids a second lookup per key." },
          { label: "HashSet", code: "Set<String> seen = new HashSet<>();\nif (!seen.add(x)) { /* duplicate */ }", note: "add returns false when the element already exists." },
          { label: "Deque as stack/queue", code: "Deque<Integer> d = new ArrayDeque<>();\nd.push(1); d.pop();\nd.offer(2); d.poll();", note: "Prefer ArrayDeque over the legacy Stack class." },
          { label: "Immutable lists", code: "List<String> a = List.of(\"x\", \"y\");", note: "List.of is unmodifiable and rejects null elements." },
        ],
      },
      {
        title: "Streams",
        items: [
          { label: "filter / map / collect", code: "List<String> out = names.stream()\n    .filter(s -> s.length() > 3)\n    .map(String::toUpperCase)\n    .collect(Collectors.toList());", note: "Streams build a lazy pipeline; nothing runs until a terminal operation." },
          { label: "toList shortcut", code: "var out = stream.toList();", note: "Java 16+; returns an unmodifiable list." },
          { label: "Reduce / sum", code: "int total = nums.stream().mapToInt(Integer::intValue).sum();", note: "Primitive streams (IntStream) avoid boxing and offer sum, average and max." },
          { label: "groupingBy", code: "Map<Integer, List<String>> byLen =\n    words.stream().collect(Collectors.groupingBy(String::length));", note: "Groups elements into a map keyed by a classifier function." },
          { label: "Optional result", code: "Optional<String> first = names.stream().findFirst();\nfirst.orElse(\"none\");", note: "Avoid calling get() without checking; prefer orElse or ifPresent." },
          { label: "A stream is single-use", note: "Reusing a consumed stream throws IllegalStateException, so create a new one each time." },
        ],
      },
      {
        title: "Exceptions",
        items: [
          { label: "try / catch / finally", code: "try {\n    risky();\n} catch (IOException e) {\n    e.printStackTrace();\n} finally {\n    cleanup();\n}", note: "finally runs whether or not an exception is thrown." },
          { label: "try-with-resources", code: "try (var in = Files.newBufferedReader(path)) {\n    in.readLine();\n}", note: "Automatically closes any AutoCloseable resource." },
          { label: "Checked vs unchecked", note: "Checked exceptions (IOException) must be declared or caught; RuntimeException subclasses need not." },
          { label: "Custom exception", code: "class NotFound extends RuntimeException {\n    NotFound(String msg) { super(msg); }\n}", note: "Extend RuntimeException for programming or domain errors callers cannot recover from." },
          { label: "Multi-catch", code: "catch (IOException | SQLException e) { ... }", note: "Handles unrelated exception types with the same code." },
        ],
      },
      {
        title: "String & StringBuilder",
        items: [
          { label: "Common methods", code: "s.length(); s.charAt(0); s.substring(1, 3); s.indexOf(\"a\"); s.trim(); s.isBlank();", note: "Strings are immutable, so every method returns a new String." },
          { label: "Split & join", code: "String[] parts = \"a,b,c\".split(\",\");\nString.join(\"-\", parts);", note: "split takes a regex, so escape characters such as \".\" and \"|\"." },
          { label: "StringBuilder", code: "var sb = new StringBuilder();\nfor (String p : parts) sb.append(p).append(' ');\nsb.toString();", note: "Use it for concatenation in loops; += on Strings creates many temporary objects." },
          { label: "Reverse / insert", code: "new StringBuilder(s).reverse().toString();", note: "StringBuilder also offers insert, deleteCharAt and setCharAt." },
          { label: "Format", code: "String.format(\"%s scored %.1f\", name, score);", note: "Also available as \"...\".formatted(args) in Java 15+." },
          { label: "Text block", code: "String json = \"\"\"\n    {\"a\": 1}\n    \"\"\";", note: "Java 15+ multi-line strings without escape noise." },
        ],
      },
    ],
  },

  /* -------------------------------------------------------------- JAVASCRIPT */
  {
    id: "cs-javascript",
    title: "JavaScript Essentials",
    category: "JavaScript",
    summary: "Modern JavaScript: scoping, array methods, destructuring, closures, async code, modules and classic gotchas.",
    sections: [
      {
        title: "Variables & scope",
        items: [
          { label: "const vs let", code: "const a = 1;\nlet b = 2; b = 3;", note: "Default to const; use let only when you reassign. Never use var in new code." },
          { label: "const is not immutable", code: "const o = { n: 1 };\no.n = 2; // allowed", note: "const prevents rebinding, not mutation; use Object.freeze for shallow immutability." },
          { label: "Block scope", code: "if (true) { let x = 1; }\nconsole.log(typeof x); // 'undefined'", note: "let and const are scoped to the nearest block." },
          { label: "Temporal dead zone", note: "Reading a let or const before its declaration throws ReferenceError, unlike var which gives undefined." },
          { label: "Template literals", code: "`Hi ${name}, ${a + b}`", note: "Interpolate expressions and write multi-line strings." },
          { label: "Optional chaining & ??", code: "user?.address?.city ?? 'Unknown'", note: "?? falls back only on null or undefined, while || also replaces 0 and an empty string." },
        ],
      },
      {
        title: "Array methods",
        items: [
          { label: "map / filter", code: "const ids = users.filter(u => u.active).map(u => u.id);", note: "Both return new arrays and do not mutate the original." },
          { label: "reduce", code: "const sum = nums.reduce((acc, n) => acc + n, 0);", note: "Always pass an initial value, otherwise an empty array throws." },
          { label: "find / some / every", code: "arr.find(x => x > 2);\narr.some(x => x > 2);\narr.every(x => x > 0);", note: "find returns the element or undefined; some and every return booleans." },
          { label: "includes / indexOf", code: "['a', 'b'].includes('a');", note: "includes handles NaN correctly, whereas indexOf does not." },
          { label: "sort", code: "nums.sort((a, b) => a - b);", note: "Default sort is lexicographic and mutates the array, so always pass a comparator for numbers." },
          { label: "Non-mutating copies", code: "const copy = arr.toSorted((a, b) => a - b);\nconst last = arr.at(-1);", note: "toSorted, toReversed and with are ES2023; at() accepts negative indices." },
          { label: "flat / flatMap", code: "[[1], [2, [3]]].flat(2);", note: "flatMap maps and flattens one level in a single pass." },
        ],
      },
      {
        title: "Destructuring & spread",
        items: [
          { label: "Object destructuring", code: "const { name, age = 18, ...rest } = user;", note: "Defaults apply only when the value is undefined." },
          { label: "Rename", code: "const { id: userId } = user;", note: "Left of the colon is the property, right is the new variable name." },
          { label: "Array destructuring", code: "const [first, , third] = arr;\n[a, b] = [b, a];", note: "Position-based; leave gaps with commas and swap without a temp." },
          { label: "Spread copy / merge", code: "const next = { ...state, count: state.count + 1 };\nconst all = [...a, ...b];", note: "Copies are shallow, so nested objects are still shared." },
          { label: "Rest parameters", code: "function sum(...nums) { return nums.reduce((a, b) => a + b, 0); }", note: "Collects remaining arguments into a real array." },
        ],
      },
      {
        title: "Closures & this",
        items: [
          { label: "Closure", code: "function counter() {\n  let n = 0;\n  return () => ++n;\n}\nconst c = counter(); c(); c(); // 2", note: "An inner function keeps access to its outer variables after the outer returns." },
          { label: "Loop closure gotcha", code: "for (let i = 0; i < 3; i++) setTimeout(() => console.log(i));", note: "let creates a fresh binding per iteration, so it logs 0 1 2; var would log 3 3 3." },
          { label: "Arrow vs function this", code: "const o = {\n  n: 1,\n  a: () => this.n,\n  f() { return this.n; },\n};", note: "Arrows inherit this lexically, so they make poor object methods but good callbacks." },
          { label: "bind / call / apply", code: "fn.call(obj, 1, 2);\nconst bound = fn.bind(obj);", note: "Set this explicitly; bind returns a new function." },
          { label: "Detached method", code: "const f = obj.method;\nf(); // this is lost", note: "Passing a method as a callback loses this unless you bind it or use an arrow." },
        ],
      },
      {
        title: "Promises & async/await",
        items: [
          { label: "async / await", code: "async function load(id) {\n  const res = await fetch(`/api/${id}`);\n  if (!res.ok) throw new Error(res.status);\n  return res.json();\n}", note: "fetch only rejects on network errors, so check res.ok yourself." },
          { label: "try / catch", code: "try {\n  await load(1);\n} catch (e) {\n  console.error(e);\n}", note: "await turns rejected promises into catchable exceptions." },
          { label: "Promise.all", code: "const [a, b] = await Promise.all([f1(), f2()]);", note: "Runs in parallel and rejects as soon as any promise rejects." },
          { label: "Promise.allSettled", code: "const results = await Promise.allSettled(tasks);", note: "Waits for all and reports each as fulfilled or rejected." },
          { label: "Sequential await trap", code: "for (const id of ids) await load(id); // serial", note: "Use Promise.all with map when the calls are independent." },
          { label: "Event loop order", note: "Microtasks (promise callbacks) run before macrotasks such as setTimeout callbacks." },
        ],
      },
      {
        title: "Modules & gotchas",
        items: [
          { label: "Named & default exports", code: "export const a = 1;\nexport default function main() {}\nimport main, { a } from './m.js';", note: "A module can have one default export and many named ones." },
          { label: "Dynamic import", code: "const mod = await import('./heavy.js');", note: "Loads code on demand, which is useful for code-splitting." },
          { label: "== vs ===", code: "0 == '0'    // true\n0 === '0'   // false\nnull == undefined // true", note: "Always use === to avoid type coercion surprises." },
          { label: "typeof null", code: "typeof null // 'object'", note: "A historic bug; test null explicitly with === null." },
          { label: "Floating point", code: "0.1 + 0.2 === 0.3 // false", note: "Compare with a tolerance, or work in integer cents for money." },
          { label: "Copying objects", code: "const deep = structuredClone(obj);", note: "Spread is shallow; structuredClone makes a deep copy but cannot clone functions." },
        ],
      },
    ],
  },

  /* ------------------------------------------------------------------- REACT */
  {
    id: "cs-react",
    title: "React Essentials",
    category: "React",
    summary: "Components, hooks, lists, forms, data fetching and performance habits for modern React.",
    sections: [
      {
        title: "Components & props",
        items: [
          { label: "Function component", code: "function Greeting({ name }) {\n  return <h1>Hello, {name}</h1>;\n}", note: "Component names must start with a capital letter." },
          { label: "Props are read-only", note: "Never mutate props; lift state up or call a callback prop to request a change." },
          { label: "Children", code: "function Card({ children }) {\n  return <div className=\"card\">{children}</div>;\n}", note: "Anything nested between the tags arrives as the children prop." },
          { label: "Conditional rendering", code: "{loading ? <Spinner /> : <List items={items} />}\n{error && <Alert text={error} />}", note: "With &&, a left side of 0 renders a literal 0, so convert to a boolean first." },
          { label: "Fragment", code: "<>\n  <Header />\n  <Main />\n</>", note: "Returns multiple siblings without an extra DOM node." },
        ],
      },
      {
        title: "Core hooks",
        items: [
          { label: "useState", code: "const [count, setCount] = useState(0);\nsetCount(c => c + 1);", note: "Use the functional form when the next value depends on the previous one." },
          { label: "Immutable updates", code: "setItems(prev => [...prev, item]);\nsetUser(u => ({ ...u, name }));", note: "Never mutate state in place; create a new array or object." },
          { label: "useEffect", code: "useEffect(() => {\n  const id = setInterval(tick, 1000);\n  return () => clearInterval(id);\n}, []);", note: "Return a cleanup function; the dependency array controls when the effect re-runs." },
          { label: "Dependency rules", note: "List every reactive value the effect reads; an empty array means run once after mount." },
          { label: "useRef", code: "const inputRef = useRef(null);\n<input ref={inputRef} />\ninputRef.current?.focus();", note: "Holds a mutable value or DOM node without triggering re-renders." },
          { label: "useMemo / useCallback", code: "const sorted = useMemo(() => sortBy(items), [items]);\nconst onSave = useCallback(() => save(id), [id]);", note: "Cache a computed value or a function identity between renders." },
          { label: "Custom hook", code: "function useToggle(init = false) {\n  const [on, setOn] = useState(init);\n  return [on, () => setOn(v => !v)];\n}", note: "Extract reusable stateful logic; the name must start with use." },
        ],
      },
      {
        title: "Lists & keys",
        items: [
          { label: "Render a list", code: "{todos.map(t => <li key={t.id}>{t.text}</li>)}", note: "Each sibling needs a stable, unique key." },
          { label: "Avoid index keys", note: "Array indexes as keys break state when items are reordered, inserted or deleted." },
          { label: "Key resets state", code: "<Profile key={userId} id={userId} />", note: "Changing the key remounts the component, which is a clean way to reset its state." },
          { label: "Filter before render", code: "const visible = todos.filter(t => !t.done);", note: "Derive data during render rather than storing derived copies in state." },
          { label: "Empty state", code: "{items.length === 0 ? <Empty /> : items.map(...)}", note: "Always handle the empty list explicitly." },
        ],
      },
      {
        title: "Forms",
        items: [
          { label: "Controlled input", code: "const [name, setName] = useState('');\n<input value={name} onChange={e => setName(e.target.value)} />", note: "React state is the single source of truth for the field value." },
          { label: "Submit handler", code: "function onSubmit(e) {\n  e.preventDefault();\n  save({ name });\n}\n<form onSubmit={onSubmit}>...</form>", note: "Call preventDefault to stop the browser from reloading the page." },
          { label: "Checkbox", code: "<input type=\"checkbox\" checked={agree} onChange={e => setAgree(e.target.checked)} />", note: "Use checked and e.target.checked, not value." },
          { label: "One handler for many fields", code: "setForm(f => ({ ...f, [e.target.name]: e.target.value }));", note: "Computed property names let a single onChange serve every input." },
          { label: "Validation", note: "Validate on submit and show errors next to fields; always re-validate on the server." },
        ],
      },
      {
        title: "Data fetching",
        items: [
          { label: "Fetch in an effect", code: "useEffect(() => {\n  const ctrl = new AbortController();\n  fetch(url, { signal: ctrl.signal })\n    .then(r => r.json()).then(setData)\n    .catch(e => { if (e.name !== 'AbortError') setError(e); });\n  return () => ctrl.abort();\n}, [url]);", note: "Abort on cleanup to avoid race conditions and updates after unmount." },
          { label: "Track three states", code: "const [status, setStatus] = useState('idle'); // loading | success | error", note: "Model loading, error and success explicitly so the UI never shows stale content." },
          { label: "Use a data library", note: "TanStack Query or SWR give caching, retries and deduping that hand-written effects lack." },
          { label: "Server components", note: "In frameworks like Next.js, fetch in async server components to avoid client-side waterfalls." },
          { label: "Never fetch in render", note: "Side effects belong in effects or event handlers, not directly in the component body." },
        ],
      },
      {
        title: "Performance",
        items: [
          { label: "React.memo", code: "const Row = React.memo(function Row({ item }) { ... });", note: "Skips re-rendering when props are shallowly equal; pair with stable callbacks." },
          { label: "Measure first", note: "Use React DevTools Profiler to find slow renders before adding memoization." },
          { label: "Colocate state", note: "Keep state as close as possible to where it is used so fewer components re-render." },
          { label: "Lazy loading", code: "const Chart = lazy(() => import('./Chart'));\n<Suspense fallback={<Spinner />}><Chart /></Suspense>", note: "Splits heavy components out of the initial bundle." },
          { label: "Virtualize long lists", note: "Libraries such as react-window render only visible rows for thousands of items." },
          { label: "Stable references", note: "New object or function props every render defeat memo; hoist constants or use useMemo and useCallback." },
        ],
      },
    ],
  },

  /* --------------------------------------------------------------------- SQL */
  {
    id: "cs-sql",
    title: "SQL Essentials",
    category: "SQL",
    summary: "Querying, joins, aggregation, subqueries, window functions and schema basics with portable SQL.",
    sections: [
      {
        title: "SELECT & filtering",
        items: [
          { label: "Basic query", code: "SELECT name, salary FROM employees WHERE dept = 'IT' ORDER BY salary DESC LIMIT 5;", note: "Logical order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT." },
          { label: "Operators", code: "WHERE age BETWEEN 18 AND 30 AND city IN ('Pune', 'Delhi')", note: "BETWEEN is inclusive on both ends." },
          { label: "Pattern match", code: "WHERE name LIKE 'A%'   -- starts with A", note: "% matches any run of characters, _ matches exactly one." },
          { label: "NULL handling", code: "WHERE manager_id IS NULL\nSELECT COALESCE(phone, 'n/a')", note: "= NULL never matches; use IS NULL, and COALESCE for defaults." },
          { label: "DISTINCT", code: "SELECT DISTINCT city FROM customers;", note: "Removes duplicate rows from the result." },
          { label: "CASE", code: "SELECT CASE WHEN score >= 50 THEN 'pass' ELSE 'fail' END AS result FROM exams;", note: "Conditional logic inside a query." },
        ],
      },
      {
        title: "Joins",
        items: [
          { label: "INNER JOIN", code: "SELECT o.id, c.name FROM orders o\nJOIN customers c ON c.id = o.customer_id;", note: "Only rows that match on both sides." },
          { label: "LEFT JOIN", code: "SELECT c.name, o.id FROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id;", note: "Keep every left row; unmatched right columns become NULL." },
          { label: "RIGHT JOIN", note: "Mirror of LEFT JOIN: keep every right row; most people simply swap the tables and use LEFT." },
          { label: "FULL OUTER JOIN", code: "FROM a FULL OUTER JOIN b ON a.id = b.id", note: "Keep every row from both sides; not supported in MySQL." },
          { label: "CROSS JOIN", code: "FROM sizes CROSS JOIN colors", note: "Every combination of rows (a Cartesian product)." },
          { label: "Find unmatched rows", code: "SELECT c.* FROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.id IS NULL;", note: "The anti-join pattern lists records with no related rows." },
          { label: "Self join", code: "SELECT e.name, m.name AS manager\nFROM employees e LEFT JOIN employees m ON m.id = e.manager_id;", note: "Join a table to itself using aliases." },
        ],
      },
      {
        title: "GROUP BY & HAVING",
        items: [
          { label: "Aggregates", code: "SELECT dept, COUNT(*), AVG(salary), MAX(salary) FROM employees GROUP BY dept;", note: "Every non-aggregated selected column must appear in GROUP BY." },
          { label: "HAVING", code: "SELECT dept, COUNT(*) AS n FROM employees GROUP BY dept HAVING COUNT(*) > 5;", note: "WHERE filters rows before grouping, HAVING filters groups after." },
          { label: "COUNT variants", code: "COUNT(*)            -- all rows\nCOUNT(col)          -- non-NULL values\nCOUNT(DISTINCT col)", note: "COUNT(col) ignores NULLs, which often surprises people." },
          { label: "Group by multiple", code: "GROUP BY dept, YEAR(hired_on)", note: "One output row per unique combination." },
          { label: "Conditional aggregate", code: "SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END)", note: "Pivot-style totals in a single scan." },
        ],
      },
      {
        title: "Subqueries & CTEs",
        items: [
          { label: "Scalar subquery", code: "SELECT * FROM employees\nWHERE salary > (SELECT AVG(salary) FROM employees);", note: "A subquery returning one value can be used like a constant." },
          { label: "IN subquery", code: "WHERE customer_id IN (SELECT id FROM customers WHERE country = 'IN')", note: "Beware NOT IN with NULLs; NOT EXISTS is safer." },
          { label: "EXISTS", code: "WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)", note: "Stops at the first match, so it is efficient for existence checks." },
          { label: "CTE", code: "WITH big AS (\n  SELECT customer_id, SUM(amount) AS total FROM orders GROUP BY customer_id\n)\nSELECT * FROM big WHERE total > 1000;", note: "Names an intermediate result for readability and reuse." },
          { label: "Recursive CTE", code: "WITH RECURSIVE n(i) AS (\n  SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 5\n)\nSELECT * FROM n;", note: "Handy for hierarchies and sequences; always include a stopping condition." },
        ],
      },
      {
        title: "Window functions",
        items: [
          { label: "ROW_NUMBER", code: "ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC)", note: "Unique sequence within each partition." },
          { label: "RANK vs DENSE_RANK", code: "RANK() OVER (ORDER BY score DESC)\nDENSE_RANK() OVER (ORDER BY score DESC)", note: "RANK leaves gaps after ties, DENSE_RANK does not." },
          { label: "Top N per group", code: "SELECT * FROM (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) AS rn\n  FROM employees\n) t WHERE rn <= 3;", note: "You must filter on the window result in an outer query." },
          { label: "LAG / LEAD", code: "amount - LAG(amount) OVER (ORDER BY day) AS change", note: "Read the previous or next row without a self-join." },
          { label: "Running total", code: "SUM(amount) OVER (ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)", note: "An aggregate with OVER keeps every row instead of collapsing them." },
        ],
      },
      {
        title: "DDL & indexes",
        items: [
          { label: "CREATE TABLE", code: "CREATE TABLE users (\n  id INT PRIMARY KEY,\n  email VARCHAR(255) NOT NULL UNIQUE,\n  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP\n);", note: "Declare constraints in the schema so bad data cannot get in." },
          { label: "Foreign key", code: "customer_id INT REFERENCES customers(id)", note: "Enforces referential integrity between tables." },
          { label: "ALTER", code: "ALTER TABLE users ADD COLUMN phone VARCHAR(20);", note: "Changes structure; test on large tables as it may lock them." },
          { label: "CREATE INDEX", code: "CREATE INDEX idx_orders_customer ON orders (customer_id);", note: "Speeds up lookups and joins but slows writes and uses storage." },
          { label: "EXPLAIN", code: "EXPLAIN SELECT * FROM orders WHERE customer_id = 7;", note: "Shows the query plan so you can confirm an index is used." },
          { label: "Transaction", code: "BEGIN;\nUPDATE accounts SET bal = bal - 100 WHERE id = 1;\nUPDATE accounts SET bal = bal + 100 WHERE id = 2;\nCOMMIT;", note: "All statements succeed together or ROLLBACK undoes them." },
        ],
      },
    ],
  },

  /* --------------------------------------------------------------------- GIT */
  {
    id: "cs-git",
    title: "Git Essentials",
    category: "Git",
    summary: "Daily Git workflow, branching, rebasing, undoing mistakes, remotes and stashing.",
    sections: [
      {
        title: "Setup",
        items: [
          { label: "Identity", code: "git config --global user.name \"Your Name\"\ngit config --global user.email \"you@example.com\"", note: "Set once per machine; the email links commits to your hosting account." },
          { label: "Default branch", code: "git config --global init.defaultBranch main", note: "New repositories start on main instead of master." },
          { label: "Clone", code: "git clone https://github.com/user/repo.git", note: "Copies the full history and sets origin as the remote." },
          { label: "Init", code: "git init", note: "Turns the current folder into a new repository." },
          { label: "Ignore files", code: "echo \"node_modules/\" >> .gitignore", note: ".gitignore only affects untracked files; use git rm --cached for ones already tracked." },
        ],
      },
      {
        title: "Daily flow",
        items: [
          { label: "Status", code: "git status -sb", note: "Short view of changed files and branch tracking state." },
          { label: "Stage", code: "git add file.txt\ngit add -p", note: "-p lets you stage individual hunks for focused commits." },
          { label: "Commit", code: "git commit -m \"Add login validation\"", note: "Write imperative, specific messages describing why the change exists." },
          { label: "Amend last commit", code: "git commit --amend --no-edit", note: "Folds staged changes into the previous commit; avoid after pushing shared work." },
          { label: "Diff", code: "git diff\ngit diff --staged", note: "The first shows unstaged changes, the second shows what will be committed." },
          { label: "Log", code: "git log --oneline --graph --decorate -n 15", note: "A compact view of recent history and branches." },
        ],
      },
      {
        title: "Branching & merging",
        items: [
          { label: "Create and switch", code: "git switch -c feature/login\ngit switch main", note: "switch replaces the overloaded checkout for changing branches." },
          { label: "List branches", code: "git branch -vv", note: "Shows each local branch with its upstream and last commit." },
          { label: "Merge", code: "git switch main\ngit merge feature/login", note: "Brings the feature's commits into main; a fast-forward happens when no divergence exists." },
          { label: "Resolve conflicts", code: "git status\n# edit files, remove <<<<<<< markers\ngit add .\ngit merge --continue", note: "Conflict markers must be removed completely before you stage the file." },
          { label: "Delete branch", code: "git branch -d feature/login", note: "-d refuses to delete unmerged work; -D forces it." },
        ],
      },
      {
        title: "Rebase",
        items: [
          { label: "Rebase onto main", code: "git switch feature\ngit rebase main", note: "Replays your commits on top of main for a linear history." },
          { label: "Interactive rebase", code: "git rebase -i HEAD~3", note: "Squash, reorder, reword or drop the last three commits." },
          { label: "Continue / abort", code: "git rebase --continue\ngit rebase --abort", note: "Abort returns the branch to its state before the rebase." },
          { label: "Golden rule", note: "Never rebase commits that others have already pulled; it rewrites history." },
          { label: "Pull with rebase", code: "git pull --rebase", note: "Avoids noisy merge commits when updating a local branch." },
        ],
      },
      {
        title: "Undoing things",
        items: [
          { label: "Discard file changes", code: "git restore file.txt", note: "Reverts the working-tree file to the last committed or staged version." },
          { label: "Unstage", code: "git restore --staged file.txt", note: "Moves a file out of the index but keeps your edits." },
          { label: "Reset soft / mixed / hard", code: "git reset --soft HEAD~1\ngit reset HEAD~1\ngit reset --hard HEAD~1", note: "Soft keeps changes staged, mixed keeps them unstaged, hard deletes them." },
          { label: "Revert", code: "git revert <commit>", note: "Creates a new commit that undoes an old one; safe for shared branches." },
          { label: "Recover with reflog", code: "git reflog\ngit reset --hard HEAD@{2}", note: "The reflog records where HEAD has been, so most lost commits are recoverable." },
          { label: "Remove untracked files", code: "git clean -nd\ngit clean -fd", note: "Always preview with -n before deleting for real." },
        ],
      },
      {
        title: "Remotes, PRs & stash",
        items: [
          { label: "Remotes", code: "git remote -v\ngit remote add upstream <url>", note: "origin is your fork or main repo; upstream is conventionally the original project." },
          { label: "Push new branch", code: "git push -u origin feature/login", note: "-u sets the upstream so later git push and git pull need no arguments." },
          { label: "Fetch vs pull", code: "git fetch origin\ngit pull", note: "fetch only downloads; pull is fetch plus merge or rebase." },
          { label: "PR flow", note: "Branch, commit, push, open a pull request, address review comments with new commits, then merge." },
          { label: "Safe force push", code: "git push --force-with-lease", note: "Refuses to overwrite remote commits you have not seen; prefer it over --force." },
          { label: "Stash", code: "git stash push -m \"wip\"\ngit stash list\ngit stash pop", note: "Shelves uncommitted work; add -u to include untracked files." },
        ],
      },
    ],
  },

  /* ------------------------------------------------------------------- LINUX */
  {
    id: "cs-linux",
    title: "Linux Command Line",
    category: "Linux",
    summary: "Navigation, permissions, processes, text tools, networking and package management on the Linux shell.",
    sections: [
      {
        title: "Navigation & files",
        items: [
          { label: "Where am I", code: "pwd\nls -lah", note: "-l long format, -a include hidden files, -h human-readable sizes." },
          { label: "Move around", code: "cd /var/log\ncd ~\ncd -", note: "~ is your home directory and cd - returns to the previous one." },
          { label: "Copy / move / delete", code: "cp -r src/ dst/\nmv old.txt new.txt\nrm -r folder/", note: "rm has no recycle bin; double-check before using -r or -f." },
          { label: "Create", code: "mkdir -p a/b/c\ntouch notes.txt", note: "-p creates missing parent directories and does not fail if they exist." },
          { label: "View files", code: "cat f.txt\nless f.txt\nhead -n 20 f.txt\ntail -f app.log", note: "tail -f follows a log as it grows." },
          { label: "Find files", code: "find . -name \"*.log\" -mtime -1", note: "Searches by name, size, type or modified time recursively." },
        ],
      },
      {
        title: "Permissions",
        items: [
          { label: "Reading permissions", code: "-rwxr-xr--  user group", note: "Three triplets: owner, group, others; r=4, w=2, x=1." },
          { label: "chmod numeric", code: "chmod 644 file.txt\nchmod 755 script.sh", note: "644 is owner read-write, others read-only; 755 adds execute." },
          { label: "chmod symbolic", code: "chmod +x deploy.sh\nchmod u+w,g-w file", note: "Add or remove bits for u (user), g (group), o (others)." },
          { label: "chown", code: "sudo chown alice:devs file.txt\nsudo chown -R www-data /var/www", note: "Change owner and group; -R applies recursively." },
          { label: "sudo", code: "sudo systemctl restart nginx", note: "Runs a single command as root; avoid working in a root shell." },
          { label: "Avoid 777", note: "chmod 777 lets anyone modify the file; fix ownership or group instead." },
        ],
      },
      {
        title: "Processes",
        items: [
          { label: "List processes", code: "ps aux | grep nginx", note: "Shows all processes; grep filters for a name." },
          { label: "Live view", code: "top\nhtop", note: "Press q to quit; htop is a friendlier option if installed." },
          { label: "Kill", code: "kill 1234\nkill -9 1234\npkill -f myapp", note: "Plain kill sends SIGTERM for a graceful stop; -9 (SIGKILL) cannot be caught, so use it last." },
          { label: "Background jobs", code: "long_task &\njobs\nfg %1", note: "Append & to run in the background; use nohup to survive logout." },
          { label: "Services", code: "systemctl status nginx\nsudo systemctl enable --now nginx", note: "systemd manages start, stop and boot behaviour." },
          { label: "Resources", code: "free -h\ndf -h\ndu -sh *", note: "Memory, disk free space and per-folder usage." },
        ],
      },
      {
        title: "Text processing",
        items: [
          { label: "grep", code: "grep -rin \"error\" /var/log/app", note: "-r recursive, -i ignore case, -n show line numbers." },
          { label: "Pipes & redirects", code: "cmd > out.txt\ncmd >> out.txt\ncmd 2>&1 | tee all.log", note: "> overwrites, >> appends, 2>&1 merges stderr into stdout." },
          { label: "sed replace", code: "sed -i 's/foo/bar/g' file.txt", note: "-i edits in place (macOS sed needs -i '')." },
          { label: "awk columns", code: "awk '{print $1, $3}' access.log\nawk -F, '{sum += $2} END {print sum}' data.csv", note: "Splits lines into fields; -F sets the delimiter." },
          { label: "sort | uniq", code: "sort file | uniq -c | sort -nr | head", note: "uniq only collapses adjacent duplicates, so sort first." },
          { label: "cut / wc / xargs", code: "cut -d: -f1 /etc/passwd | wc -l\nfind . -name '*.tmp' | xargs rm", note: "Small tools composed with pipes solve most one-off tasks." },
        ],
      },
      {
        title: "Networking",
        items: [
          { label: "ping", code: "ping -c 4 example.com", note: "Tests reachability and latency; -c limits the packet count." },
          { label: "curl GET / POST", code: "curl -s https://api.example.com/items\ncurl -X POST -H 'Content-Type: application/json' -d '{\"a\":1}' URL", note: "-s hides the progress meter; add -i to see response headers." },
          { label: "Download", code: "curl -L -o file.zip https://example.com/file.zip", note: "-L follows redirects and -o names the output file." },
          { label: "Listening ports", code: "ss -tulpn", note: "Lists TCP and UDP listeners with owning processes; replaces netstat." },
          { label: "DNS & IP", code: "dig example.com +short\nip addr", note: "Resolve names and inspect interface addresses." },
          { label: "SSH & copy", code: "ssh user@host\nscp file.txt user@host:/tmp/", note: "Key-based authentication is safer than passwords." },
        ],
      },
      {
        title: "Package management",
        items: [
          { label: "Debian / Ubuntu", code: "sudo apt update\nsudo apt install nginx", note: "Refresh the package index before installing." },
          { label: "Upgrade", code: "sudo apt upgrade -y", note: "Installs newer versions of installed packages." },
          { label: "RHEL / Fedora", code: "sudo dnf install httpd", note: "dnf replaces yum on modern Red Hat family systems." },
          { label: "Remove", code: "sudo apt remove nginx\nsudo apt autoremove", note: "autoremove cleans up dependencies nothing else needs." },
          { label: "Search", code: "apt search keyword\ndpkg -l | grep nginx", note: "Find available packages or check what is installed." },
        ],
      },
    ],
  },

  /* --------------------------------------------------------------------- DSA */
  {
    id: "cs-dsa",
    title: "Data Structures & Algorithms",
    category: "DSA",
    summary: "Complexity reference plus compact templates for the patterns that appear in most coding interviews.",
    sections: [
      {
        title: "Big-O reference",
        items: [
          { label: "Array / list", note: "Index O(1), search O(n), append O(1) amortized, insert or delete in the middle O(n)." },
          { label: "Hash map / set", note: "Insert, lookup and delete are O(1) on average and O(n) in the worst case." },
          { label: "Linked list", note: "Insert or delete at a known node O(1), search and index access O(n)." },
          { label: "Stack / queue", note: "Push, pop, enqueue and dequeue are O(1) with a proper implementation." },
          { label: "Binary heap", note: "Insert and extract-min are O(log n), peek is O(1), and building from n items is O(n)." },
          { label: "Balanced BST", note: "Search, insert and delete are O(log n); an unbalanced BST degrades to O(n)." },
          { label: "Sorting", note: "Merge sort and heap sort are O(n log n) worst case; quicksort is O(n log n) average, O(n^2) worst; comparison sorts cannot beat n log n." },
        ],
      },
      {
        title: "Two pointers & sliding window",
        items: [
          { label: "Two pointers (sorted)", code: "l, r = 0, len(a) - 1\nwhile l < r:\n    s = a[l] + a[r]\n    if s == t: return (l, r)\n    if s < t: l += 1\n    else: r -= 1", note: "Finds a pair with a target sum in O(n) on a sorted array." },
          { label: "Fast / slow pointers", code: "slow = fast = head\nwhile fast and fast.next:\n    slow, fast = slow.next, fast.next.next\n    if slow is fast: return True", note: "Detects cycles in a linked list and finds the middle node." },
          { label: "Sliding window (fixed)", code: "win = sum(a[:k]); best = win\nfor i in range(k, len(a)):\n    win += a[i] - a[i - k]\n    best = max(best, win)", note: "Update the window sum incrementally instead of recomputing." },
          { label: "Sliding window (variable)", code: "l = 0; seen = set(); best = 0\nfor r, ch in enumerate(s):\n    while ch in seen:\n        seen.remove(s[l]); l += 1\n    seen.add(ch)\n    best = max(best, r - l + 1)", note: "Longest substring without repeats: expand right, shrink left when invalid." },
          { label: "When to use", note: "Look for contiguous subarrays or substrings, sorted input, or pair problems." },
        ],
      },
      {
        title: "Searching & traversal",
        items: [
          { label: "Binary search", code: "lo, hi = 0, len(a) - 1\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    if a[mid] == t: return mid\n    if a[mid] < t: lo = mid + 1\n    else: hi = mid - 1\nreturn -1", note: "Needs sorted data; runs in O(log n)." },
          { label: "Binary search on answer", code: "lo, hi = min_val, max_val\nwhile lo < hi:\n    mid = (lo + hi) // 2\n    if feasible(mid): hi = mid\n    else: lo = mid + 1", note: "Finds the smallest value that satisfies a monotonic condition." },
          { label: "BFS (shortest path, unweighted)", code: "from collections import deque\nq = deque([start]); seen = {start}\nwhile q:\n    node = q.popleft()\n    for nb in graph[node]:\n        if nb not in seen:\n            seen.add(nb); q.append(nb)", note: "Explores level by level; O(V + E) time." },
          { label: "DFS (recursive)", code: "def dfs(node, seen):\n    seen.add(node)\n    for nb in graph[node]:\n        if nb not in seen:\n            dfs(nb, seen)", note: "Good for connected components, cycles and paths; watch recursion depth." },
          { label: "Tree traversals", note: "Inorder (left, node, right) gives sorted order for a BST; preorder copies a tree; postorder deletes it." },
          { label: "Grid neighbors", code: "for dr, dc in ((1,0),(-1,0),(0,1),(0,-1)):\n    nr, nc = r + dr, c + dc", note: "Always bounds-check before reading the cell." },
        ],
      },
      {
        title: "Dynamic programming & recursion",
        items: [
          { label: "DP recipe", note: "Define the state, write the recurrence, set base cases, choose the iteration order, then optimize space." },
          { label: "Memoization", code: "from functools import lru_cache\n@lru_cache(None)\ndef fib(n):\n    return n if n < 2 else fib(n - 1) + fib(n - 2)", note: "Caches results of overlapping subproblems; turns O(2^n) into O(n)." },
          { label: "1D tabulation", code: "dp = [0] * (n + 1)\ndp[1] = 1\nfor i in range(2, n + 1):\n    dp[i] = dp[i - 1] + dp[i - 2]", note: "Bottom-up avoids recursion limits." },
          { label: "Coin change (min coins)", code: "dp = [0] + [float('inf')] * amt\nfor a in range(1, amt + 1):\n    for c in coins:\n        if c <= a:\n            dp[a] = min(dp[a], dp[a - c] + 1)", note: "If dp[amt] is still inf, the amount is unreachable." },
          { label: "Backtracking", code: "def solve(path, choices):\n    if done(path): out.append(path[:]); return\n    for c in choices:\n        path.append(c)\n        solve(path, next_choices(c))\n        path.pop()", note: "Choose, explore, un-choose; used for permutations, subsets and N-Queens." },
        ],
      },
      {
        title: "Common structures & tricks",
        items: [
          { label: "Monotonic stack", code: "st = []\nfor i, x in enumerate(a):\n    while st and a[st[-1]] < x:\n        j = st.pop()   # next greater of j is i\n    st.append(i)", note: "Solves next-greater-element and histogram style problems in O(n)." },
          { label: "Heap for top-k", code: "import heapq\nheapq.nlargest(k, nums)", note: "O(n log k); good when k is much smaller than n." },
          { label: "Prefix sums", code: "pre = [0]\nfor x in a: pre.append(pre[-1] + x)\nrange_sum = pre[r + 1] - pre[l]", note: "Answers range-sum queries in O(1) after O(n) setup." },
          { label: "Hash map complement", code: "seen = {}\nfor i, x in enumerate(a):\n    if t - x in seen: return [seen[t - x], i]\n    seen[x] = i", note: "Two-sum in one pass on unsorted data." },
          { label: "Union-Find", code: "def find(x):\n    while p[x] != x:\n        p[x] = p[p[x]]\n        x = p[x]\n    return x", note: "With path compression and union by rank, operations are near O(1)." },
          { label: "Interview approach", note: "Clarify, work an example, state brute force, optimize, code, then test edge cases such as empty input and duplicates." },
        ],
      },
    ],
  },

  /* -------------------------------------------------------- MACHINE LEARNING */
  {
    id: "cs-ml",
    title: "Machine Learning Essentials",
    category: "Machine Learning",
    summary: "The ML workflow, scikit-learn patterns, evaluation metrics, overfitting fixes and when to pick which algorithm.",
    sections: [
      {
        title: "Workflow",
        items: [
          { label: "Steps", note: "Define the problem and metric, collect and clean data, split, build features, train, evaluate, iterate, deploy and monitor." },
          { label: "Train / validation / test", note: "Tune on validation (or cross-validation) and touch the test set only once for the final estimate." },
          { label: "Data leakage", note: "Fit scalers and encoders on training data only; leaking test information inflates scores." },
          { label: "Baseline first", note: "Compare against a trivial model (majority class or mean) so you know whether the model adds value." },
          { label: "Class imbalance", note: "Use stratified splits, class weights or resampling, and judge with precision, recall or PR-AUC rather than accuracy." },
        ],
      },
      {
        title: "scikit-learn API",
        items: [
          { label: "Split", code: "from sklearn.model_selection import train_test_split\nX_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)", note: "stratify keeps class proportions the same in both splits." },
          { label: "Fit / predict", code: "from sklearn.linear_model import LogisticRegression\nmodel = LogisticRegression(max_iter=1000)\nmodel.fit(X_tr, y_tr)\npred = model.predict(X_te)", note: "Every estimator follows fit, then predict or transform." },
          { label: "Pipeline", code: "from sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\npipe = make_pipeline(StandardScaler(), LogisticRegression())", note: "Bundles preprocessing and model so cross-validation avoids leakage." },
          { label: "Cross-validation", code: "from sklearn.model_selection import cross_val_score\ncross_val_score(pipe, X, y, cv=5, scoring='f1').mean()", note: "A more stable estimate than a single split." },
          { label: "Grid search", code: "from sklearn.model_selection import GridSearchCV\ngs = GridSearchCV(pipe, {'logisticregression__C': [0.1, 1, 10]}, cv=5)\ngs.fit(X_tr, y_tr)\ngs.best_params_", note: "Pipeline step parameters use the stepname__param syntax." },
          { label: "Mixed columns", code: "from sklearn.compose import ColumnTransformer\nfrom sklearn.preprocessing import OneHotEncoder\nct = ColumnTransformer([('num', StandardScaler(), num_cols), ('cat', OneHotEncoder(handle_unknown='ignore'), cat_cols)])", note: "Applies different preprocessing to numeric and categorical features." },
        ],
      },
      {
        title: "Metrics",
        items: [
          { label: "Accuracy", code: "accuracy = (TP + TN) / (TP + TN + FP + FN)", note: "Misleading on imbalanced data." },
          { label: "Precision", code: "precision = TP / (TP + FP)", note: "Of predicted positives, how many were right; matters when false alarms are costly." },
          { label: "Recall", code: "recall = TP / (TP + FN)", note: "Of actual positives, how many were found; matters when misses are costly (disease screening)." },
          { label: "F1", code: "F1 = 2 * precision * recall / (precision + recall)", note: "The harmonic mean balances precision and recall." },
          { label: "ROC-AUC", note: "Probability that a random positive is ranked above a random negative; 0.5 is chance and 1.0 is perfect." },
          { label: "Regression metrics", code: "MAE = mean(|y - yhat|)\nRMSE = sqrt(mean((y - yhat)^2))\nR2 = 1 - SS_res / SS_tot", note: "RMSE penalizes large errors more than MAE; R2 can be negative for bad models." },
          { label: "Confusion matrix", code: "from sklearn.metrics import confusion_matrix, classification_report\nprint(classification_report(y_te, pred))", note: "Shows exactly which classes get confused." },
        ],
      },
      {
        title: "Overfitting & underfitting",
        items: [
          { label: "Diagnose", note: "High train score with low validation score means overfitting; both low means underfitting." },
          { label: "More data", note: "Often the most effective cure for overfitting when it is available." },
          { label: "Regularization", code: "Ridge(alpha=1.0)   # L2\nLasso(alpha=0.1)   # L1", note: "L2 shrinks weights, L1 can zero them out for feature selection." },
          { label: "Simplify the model", note: "Limit tree depth, prune, reduce layers or features, or use early stopping." },
          { label: "Dropout & augmentation", note: "For neural networks, randomly drop units and augment training data to improve generalization." },
          { label: "Fix underfitting", note: "Add features, use a more expressive model, train longer or reduce regularization." },
        ],
      },
      {
        title: "Algorithms & when to use",
        items: [
          { label: "Linear / logistic regression", note: "Fast, interpretable baselines for numeric and binary problems when relationships are roughly linear." },
          { label: "Decision tree / random forest", note: "Handle mixed data and non-linearity with little preprocessing; forests reduce variance." },
          { label: "Gradient boosting", note: "XGBoost, LightGBM and similar are usually the strongest choice for tabular data." },
          { label: "k-NN", note: "Simple and non-parametric but slow at prediction time and sensitive to feature scaling." },
          { label: "SVM", note: "Effective on smaller, high-dimensional datasets; scale features first." },
          { label: "k-means", note: "Unsupervised clustering into k groups; choose k with the elbow method or silhouette score." },
          { label: "Neural networks", note: "Best for images, text, audio and very large datasets; need more data and tuning." },
        ],
      },
    ],
  },

  /* ----------------------------------------------------------- SYSTEM DESIGN */
  {
    id: "cs-system-design",
    title: "System Design Essentials",
    category: "System Design",
    summary: "Core building blocks, scaling patterns, consistency trade-offs, rough capacity numbers and a framework for interviews.",
    sections: [
      {
        title: "Building blocks",
        items: [
          { label: "Load balancer", note: "Spreads traffic across servers (round robin, least connections) and removes unhealthy nodes using health checks." },
          { label: "Cache", note: "Redis or Memcached in front of the database cuts latency; choose an eviction policy such as LRU and plan invalidation." },
          { label: "CDN", note: "Serves static assets from edge locations near users, reducing latency and origin load." },
          { label: "Message queue", note: "Kafka, RabbitMQ or SQS decouple producers from consumers, smooth bursts and enable retries." },
          { label: "SQL vs NoSQL", note: "SQL gives transactions and joins; NoSQL (key-value, document, wide-column) favours flexible schemas and horizontal scale." },
          { label: "Object storage", note: "S3-style stores hold large blobs such as images and backups cheaply; keep only the URL in the database." },
          { label: "API gateway", note: "A single entry point handling routing, authentication, rate limiting and request logging." },
        ],
      },
      {
        title: "Scaling patterns",
        items: [
          { label: "Vertical vs horizontal", note: "Vertical means a bigger machine (simple, capped); horizontal means more machines (needs stateless services)." },
          { label: "Stateless services", note: "Keep session data in a shared store so any server can handle any request." },
          { label: "Replication", note: "Primary-replica setups scale reads and improve availability, but replicas can lag." },
          { label: "Sharding", note: "Split data by key (hash or range) to scale writes; beware hot shards and cross-shard queries." },
          { label: "Consistent hashing", note: "Maps keys and nodes onto a ring so adding or removing a node moves only a small share of keys." },
          { label: "Rate limiting", note: "Token bucket or sliding window algorithms protect services from abuse and overload." },
          { label: "Async processing", note: "Move slow work (emails, video encoding) to background workers via a queue." },
        ],
      },
      {
        title: "Consistency & reliability",
        items: [
          { label: "CAP theorem", note: "During a network partition you must choose between consistency and availability." },
          { label: "Strong vs eventual", note: "Strong consistency shows the latest write to everyone; eventual allows temporary staleness for higher availability." },
          { label: "ACID vs BASE", note: "ACID prioritizes correctness in transactions; BASE (basically available, soft state, eventually consistent) prioritizes availability." },
          { label: "Idempotency", note: "Make retries safe by using idempotency keys so repeating a request does not duplicate its effect." },
          { label: "Failure handling", note: "Use timeouts, retries with exponential backoff and jitter, circuit breakers and graceful degradation." },
          { label: "Availability", note: "99.9% allows about 8.8 hours of downtime per year and 99.99% about 53 minutes; redundancy removes single points of failure." },
        ],
      },
      {
        title: "Back-of-envelope numbers",
        items: [
          { label: "Time units", note: "A day has about 86,400 seconds (roughly 10^5), so 1 million requests per day is about 12 per second." },
          { label: "Latency ladder", note: "Memory read ~100 ns, SSD read ~100 microseconds, same-datacenter round trip ~0.5 ms, cross-continent round trip ~150 ms." },
          { label: "Storage sizes", note: "1 KB = 10^3 bytes, 1 MB = 10^6, 1 GB = 10^9, 1 TB = 10^12; estimate bytes per record times records." },
          { label: "Read/write ratio", note: "Most consumer systems are read-heavy (often 10:1 or more), which favours caching and replicas." },
          { label: "Peak traffic", note: "Design for peak at roughly 2 to 5 times the average, not the average itself." },
          { label: "Bandwidth", note: "Bandwidth = requests per second times average response size." },
        ],
      },
      {
        title: "Interview framework",
        items: [
          { label: "1. Clarify requirements", note: "Ask for functional needs, scale (users, QPS, data size) and constraints, and agree on what is out of scope." },
          { label: "2. Estimate", note: "Quickly compute traffic, storage and bandwidth to justify design choices." },
          { label: "3. API & data model", note: "Define key endpoints and the main entities with their access patterns." },
          { label: "4. High-level design", note: "Sketch clients, load balancer, services, database, cache and queue, and trace one request end to end." },
          { label: "5. Deep dive", note: "Pick the riskiest part (hot partition, feed fan-out, consistency) and discuss options and trade-offs." },
          { label: "6. Bottlenecks & wrap-up", note: "Cover failure modes, monitoring, security and how the design would evolve." },
        ],
      },
    ],
  },

  /* ------------------------------------------------------------------- CLOUD */
  {
    id: "cs-cloud",
    title: "Cloud Computing Essentials",
    category: "Cloud",
    summary: "Service models, equivalent AWS, Azure and GCP services, core compute, storage and database options, IAM and cost tips.",
    sections: [
      {
        title: "Service & deployment models",
        items: [
          { label: "IaaS", note: "You rent virtual machines, networks and disks and manage the OS and above (for example EC2)." },
          { label: "PaaS", note: "The provider manages the runtime and you deploy code (for example Elastic Beanstalk or App Service)." },
          { label: "SaaS", note: "Finished software delivered over the web, such as Gmail or Salesforce." },
          { label: "FaaS / serverless", note: "Run functions on demand with no server management and pay per execution." },
          { label: "Shared responsibility", note: "The provider secures the cloud itself; you secure your data, configuration and access." },
          { label: "Public, private, hybrid", note: "Public uses shared provider infrastructure, private is dedicated, hybrid connects on-premises with cloud." },
        ],
      },
      {
        title: "AWS / Azure / GCP equivalents",
        items: [
          { label: "Virtual machines", note: "AWS EC2, Azure Virtual Machines, Google Compute Engine." },
          { label: "Serverless functions", note: "AWS Lambda, Azure Functions, Google Cloud Functions or Cloud Run functions." },
          { label: "Containers / Kubernetes", note: "AWS EKS, Azure AKS, Google GKE; simpler container hosting is ECS or Fargate, Container Apps and Cloud Run." },
          { label: "Object storage", note: "AWS S3, Azure Blob Storage, Google Cloud Storage." },
          { label: "Managed relational DB", note: "AWS RDS or Aurora, Azure SQL Database, Google Cloud SQL or AlloyDB." },
          { label: "NoSQL", note: "AWS DynamoDB, Azure Cosmos DB, Google Firestore or Bigtable." },
          { label: "Identity & access", note: "AWS IAM, Microsoft Entra ID with Azure RBAC, Google Cloud IAM." },
        ],
      },
      {
        title: "Compute, storage & databases",
        items: [
          { label: "Pick compute", note: "VMs for full control, containers for portable services, serverless for spiky or event-driven work." },
          { label: "Autoscaling", note: "Scale instance count on metrics such as CPU or queue length, and spread across multiple availability zones." },
          { label: "Storage types", note: "Object storage for files and backups, block storage for VM disks and databases, file storage for shared mounts." },
          { label: "Storage tiers", note: "Hot, cool and archive tiers trade cheaper storage for slower or costlier access." },
          { label: "Managed vs self-hosted DB", note: "Managed databases handle backups, patching and failover, usually worth the premium for most teams." },
          { label: "Regions & zones", note: "A region contains multiple isolated availability zones; deploy across zones for resilience and across regions for disaster recovery." },
        ],
      },
      {
        title: "IAM & security",
        items: [
          { label: "Least privilege", note: "Grant only the permissions a user or service needs, and review them regularly." },
          { label: "Roles over keys", note: "Attach roles or managed identities to workloads instead of embedding long-lived access keys." },
          { label: "MFA", note: "Enable multi-factor authentication for all human users, especially the root or owner account." },
          { label: "Groups & policies", note: "Assign permissions to groups or roles through policies instead of individual users." },
          { label: "Secrets", note: "Store credentials in a secrets manager such as AWS Secrets Manager, Azure Key Vault or Secret Manager, never in source code." },
          { label: "Private networking", note: "Place databases in private subnets and control traffic with security groups or firewall rules." },
        ],
      },
      {
        title: "Cost tips",
        items: [
          { label: "Right-size", note: "Match instance sizes to actual usage using monitoring data." },
          { label: "Pricing models", note: "On-demand is flexible, reserved or committed use saves money on steady load, spot or preemptible is cheapest for interruptible jobs." },
          { label: "Shut down idle", note: "Stop dev and test environments outside working hours and delete unused disks and snapshots." },
          { label: "Budgets & alerts", note: "Set billing budgets and anomaly alerts so surprises are caught early." },
          { label: "Tag resources", note: "Tags by team, project and environment make cost attribution possible." },
          { label: "Watch data transfer", note: "Egress and cross-region traffic are common hidden costs; keep traffic in the same region when possible." },
        ],
      },
    ],
  },
];
