/**
 * Job-specific work simulation templates. Original content; all skill names are canonical taxonomy names.
 * js-* templates are evaluated by hidden/visible tests; sql-query by comparing result rows with the reference query;
 * written templates by rubric keyword coverage. Validate with: npx tsx scripts/sim-check.mts
 */
import type { RubricCriterion, SimTemplate } from "../lib/content/types";

const raw = String.raw;

const rc = (
  id: string,
  label: string,
  competency: string,
  skill: string,
  dimension: RubricCriterion["dimension"],
  weight: number,
  keywords: string[][],
): RubricCriterion => ({ id, label, competency, skill, dimension, weight, keywords });

/* ---------- shared fixtures ---------- */
const API_DB = {
  tokens: ["tok_live_42", "tok_ops_77"],
  customers: [
    { id: 1, name: "Asha Rao", email: "asha@example.com", password: "hash$1", plan: "pro" },
    { id: 2, name: "Ben Kurian", email: "ben@example.com", password: "hash$2", plan: "free" },
    { id: 3, name: "Chitra Nair", email: "chitra@example.com", password: "hash$3", plan: "pro" },
  ],
};
const safeCustomer = (id: number) => {
  const c = API_DB.customers.find((x) => x.id === id)!;
  return { id: c.id, name: c.name, email: c.email, plan: c.plan };
};
const apiReq = (id?: unknown, auth: string | null = "Bearer tok_live_42", method = "GET") => ({
  method,
  headers: auth === null ? {} : { authorization: auth },
  query: id === undefined ? {} : { id },
});

const ITEMS = [
  { id: 1, title: "Notebook A5", category: "stationery", price: 120 },
  { id: 2, title: "Gel Pen Pack", category: "stationery", price: 80 },
  { id: 3, title: "USB Cable", category: "electronics", price: 250 },
  { id: 4, title: "Desk Lamp", category: "electronics", price: 900 },
  { id: 5, title: "Highlighter Set", category: "stationery", price: 150 },
  { id: 6, title: "Phone Stand", category: "electronics", price: 300 },
  { id: 7, title: "Notebook Spiral", category: "stationery", price: 95 },
];
const pick = (...ids: number[]) => ids.map((i) => ITEMS.find((x) => x.id === i)!);

const PRODUCTS = [
  { id: 1, name: "Trail Backpack", category: "outdoor", price: 3499, rating: 4.5, stock: 5, tags: ["hiking", "bag"] },
  { id: 2, name: "Water Bottle", category: "outdoor", price: 599, rating: 4.7, stock: 0, tags: ["hydration"] },
  { id: 3, name: "Laptop Sleeve", category: "accessories", price: 999, rating: 4.5, stock: 12, tags: ["bag", "laptop"] },
  { id: 4, name: "Wireless Mouse", category: "accessories", price: 799, rating: 4.2, stock: 8, tags: ["laptop", "usb"] },
  { id: 5, name: "Headlamp", category: "outdoor", price: 1299, rating: 4.7, stock: 3, tags: ["hiking", "light"] },
  { id: 6, name: "Bag Organizer", category: "accessories", price: 349, rating: 3.9, stock: 0, tags: ["bag"] },
];

export const SIM_TEMPLATES: SimTemplate[] = [
  /* ================= BACKEND ================= */
  {
    id: "be-api-debug-customers",
    title: "API debugging: fix a customer-records endpoint",
    kind: "js-debug",
    category: "Debugging",
    roles: ["backend", "fullstack"],
    skills: ["REST APIs", "Authentication", "Debugging", "Cybersecurity"],
    difficulty: "entry",
    minutes: 30,
    scenario:
      "You've just joined {company} as a {role}. The support team reports that the customer-records endpoint behind {project} is misbehaving: valid users get 404s, anonymous callers get strange codes, and someone spotted password hashes in a response.",
    task: "Fix the `handler(req, db)` function so it behaves as a correct, secure GET endpoint. It receives a request object ({ method, headers, query }) and an in-memory db ({ tokens, customers }) and must return { status, body }.",
    requirements: [
      "Only GET is allowed; any other method returns 405 with body { error: \"Method not allowed\" }.",
      "Require header `authorization: Bearer <token>` where the token is listed in db.tokens; otherwise return 401 with { error: \"Unauthorized\" }.",
      "With no `id` query param return 200 and { customers: [...] }; with `id`, it must be a positive integer (string or number) else 400 with { error: \"Invalid id\" }.",
      "Unknown id returns 404 with { error: \"Customer not found\" }; a found customer returns 200 with the record.",
      "Never expose the `password` field in any response.",
    ],
    constraints: ["Keep the function signature and the { status, body } return shape.", "Do not mutate db.", "No external libraries."],
    expectedOutcome:
      "Every path returns the right status code and body, authentication is enforced before any data is touched, and no sensitive fields leak.",
    language: "javascript",
    entry: "handler",
    starter: raw`function handler(req, db) {
  if (req.method !== "GET") return { status: 405, body: { error: "Method not allowed" } };

  const auth = req.headers.authorization;
  if (!auth) return { status: 403, body: { error: "Forbidden" } };

  const id = req.query.id;
  if (id === undefined) return { status: 200, body: { customers: db.customers } };

  const customer = db.customers.find((c) => c.id === id);
  if (!customer) return { status: 404, body: { error: "Customer not found" } };
  return { status: 200, body: customer };
}`,
    tests: [
      { name: "valid id returns the customer without password", args: [apiReq("2"), API_DB], expected: { status: 200, body: safeCustomer(2) } },
      { name: "numeric id works too", args: [apiReq(3), API_DB], expected: { status: 200, body: safeCustomer(3) } },
      { name: "missing authorization header -> 401", args: [apiReq("1", null), API_DB], expected: { status: 401, body: { error: "Unauthorized" } }, edge: true },
      { name: "unknown token -> 401", args: [apiReq("1", "Bearer nope"), API_DB], expected: { status: 401, body: { error: "Unauthorized" } } },
      { name: "non-numeric id -> 400", args: [apiReq("abc"), API_DB], expected: { status: 400, body: { error: "Invalid id" } } },
      { name: "unknown id -> 404", args: [apiReq("99"), API_DB], expected: { status: 404, body: { error: "Customer not found" } } },
      { name: "list endpoint hides passwords", args: [apiReq(), API_DB], expected: { status: 200, body: { customers: [safeCustomer(1), safeCustomer(2), safeCustomer(3)] } }, hidden: true },
      { name: "zero / negative / decimal ids -> 400", args: [apiReq("0"), API_DB], expected: { status: 400, body: { error: "Invalid id" } }, hidden: true, edge: true },
      { name: "wrong auth scheme -> 401", args: [apiReq("1", "Basic tok_live_42"), API_DB], expected: { status: 401, body: { error: "Unauthorized" } }, hidden: true },
    ],
    rubric: [
      rc("auth", "Authentication enforced with the right status", "Authentication & security", "Authentication", "security", 3, [["401"], ["bearer"], ["db.tokens"]]),
      rc("validate", "Validates the id parameter", "Input validation", "REST APIs", "edge-cases", 2, [["400"], ["number.isinteger", "isnan", "parseint"]]),
      rc("status", "Correct status codes and error bodies", "REST API design", "REST APIs", "quality", 2, [["404"], ["not found"], ["405"]]),
      rc("leak", "Does not leak sensitive fields", "Authentication & security", "Cybersecurity", "security", 3, [["password"], ["safe", "omit", "sanitize"]]),
    ],
    reference: raw`function handler(req, db) {
  if (req.method !== "GET") return { status: 405, body: { error: "Method not allowed" } };

  // Authentication first: Bearer token must exist in db.tokens -> otherwise 401
  const header = (req.headers && req.headers.authorization) || "";
  const match = /^Bearer\s+(\S+)$/.exec(header);
  if (!match || !db.tokens.includes(match[1])) return { status: 401, body: { error: "Unauthorized" } };

  // Never leak the password field: return a safe copy
  const safe = (c) => ({ id: c.id, name: c.name, email: c.email, plan: c.plan });

  const rawId = req.query ? req.query.id : undefined;
  if (rawId === undefined) return { status: 200, body: { customers: db.customers.map(safe) } };

  // Validate: must be a positive integer, else 400. Compare as numbers, not strings.
  const id = Number(rawId);
  if (rawId === "" || !Number.isInteger(id) || id <= 0) return { status: 400, body: { error: "Invalid id" } };

  const customer = db.customers.find((c) => c.id === id);
  if (!customer) return { status: 404, body: { error: "Customer not found" } };
  return { status: 200, body: safe(customer) };
}`,
  },
  {
    id: "be-signup-validation",
    title: "Implement signup payload validation",
    kind: "js-function",
    category: "API implementation",
    roles: ["backend", "fullstack"],
    skills: ["Forms & Validation", "REST APIs", "JavaScript", "Cybersecurity"],
    difficulty: "intern",
    minutes: 20,
    scenario:
      "At {company}, the {role} team is adding a signup endpoint to {project}. Bad data has been reaching the database, so your first ticket is the validation layer that runs before any insert.",
    task: "Implement `validateSignup(payload)` that checks a JSON body and returns { valid, errors, cleaned }. `errors` lists the names of invalid fields in the fixed order username, email, password, age. `cleaned` is null when invalid.",
    requirements: [
      "username: string, trimmed length 3-20, only letters, digits or underscore.",
      "email: string, trimmed and lower-cased, must look like name@domain.tld (no spaces).",
      "password: string (not trimmed), at least 8 characters and containing at least one letter and one digit.",
      "age: an integer from 13 to 120 (a numeric string such as \"20\" is invalid).",
      "When valid return cleaned = { username (lower-case), email (normalized), age } and never include the password.",
    ],
    constraints: ["Must not throw for null, arrays or non-object payloads.", "Do not use external libraries.", "Return exactly the shape { valid, errors, cleaned }."],
    expectedOutcome: "Valid payloads yield a normalized object without the password; every kind of bad input is reported by field name without crashing.",
    language: "javascript",
    entry: "validateSignup",
    starter: raw`function validateSignup(payload) {
  // TODO: validate username, email, password and age
  return { valid: true, errors: [], cleaned: null };
}`,
    tests: [
      { name: "valid payload is normalized", args: [{ username: " Asha_01 ", email: " Asha@Mail.COM ", password: "pass1234", age: 21 }], expected: { valid: true, errors: [], cleaned: { username: "asha_01", email: "asha@mail.com", age: 21 } } },
      { name: "all fields invalid", args: [{ username: "a!", email: "nope", password: "short", age: 5 }], expected: { valid: false, errors: ["username", "email", "password", "age"], cleaned: null } },
      { name: "password needs a digit", args: [{ username: "ben", email: "b@x.io", password: "onlyletters", age: 30 }], expected: { valid: false, errors: ["password"], cleaned: null } },
      { name: "age as string is invalid", args: [{ username: "chitra", email: "c@x.io", password: "abcdefg1", age: "20" }], expected: { valid: false, errors: ["age"], cleaned: null } },
      { name: "null payload does not crash", args: [null], expected: { valid: false, errors: ["username", "email", "password", "age"], cleaned: null }, edge: true },
      { name: "username with space rejected", args: [{ username: "dev ops", email: "d@x.io", password: "abcdefg1", age: 40 }], expected: { valid: false, errors: ["username"], cleaned: null }, hidden: true },
      { name: "decimal age rejected, boundary 13 accepted", args: [{ username: "esha", email: "e@x.io", password: "abcdefg1", age: 13.5 }], expected: { valid: false, errors: ["age"], cleaned: null }, hidden: true, edge: true },
      { name: "password is never echoed", args: [{ username: "farid", email: "f@x.io", password: "abcdefg1", age: 13 }], expected: { valid: true, errors: [], cleaned: { username: "farid", email: "f@x.io", age: 13 } }, hidden: true },
    ],
    rubric: [
      rc("fields", "Checks every field rule", "Input validation", "Forms & Validation", "quality", 3, [["username"], ["email"], ["password"], ["age"]]),
      rc("types", "Type-checks instead of trusting input", "Input validation", "JavaScript", "edge-cases", 2, [["typeof"], ["number.isinteger"]]),
      rc("safe", "Never echoes secrets / does not crash on bad payloads", "Authentication & security", "Cybersecurity", "security", 2, [["cleaned"], ["null"], ["trim"]]),
    ],
    reference: raw`function validateSignup(payload) {
  const p = payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {};
  const errors = [];

  const username = typeof p.username === "string" ? p.username.trim() : "";
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) errors.push("username");

  const email = typeof p.email === "string" ? p.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push("email");

  const pw = typeof p.password === "string" ? p.password : "";
  if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) errors.push("password");

  const age = p.age;
  if (!Number.isInteger(age) || age < 13 || age > 120) errors.push("age");

  if (errors.length) return { valid: false, errors, cleaned: null };
  return { valid: true, errors: [], cleaned: { username: username.toLowerCase(), email, age } };
}`,
  },
  {
    id: "be-pagination-filter",
    title: "Build a paginated, filterable listing endpoint",
    kind: "js-function",
    category: "API implementation",
    roles: ["backend", "fullstack"],
    skills: ["Pagination", "API Design", "REST APIs", "JavaScript"],
    difficulty: "entry",
    minutes: 30,
    scenario:
      "The catalog page in {project} at {company} loads every item at once and is slow. As the new {role} you are asked to implement the query logic behind a paginated listing endpoint.",
    task: "Implement `listItems(items, query)` returning { page, pageSize, total, totalPages, items }. Items look like { id, title, category, price }.",
    requirements: [
      "Filters (all optional, combined with AND): `category` (case-insensitive exact), `q` (case-insensitive substring of title; ignore blank), `minPrice` (number, inclusive).",
      "`sort`: \"price_asc\" or \"price_desc\" (ties broken by id ascending); otherwise keep the original order.",
      "`pageSize` defaults to 10 and is clamped to 1-50; `page` defaults to 1 and anything below 1 or non-integer becomes 1.",
      "`total` counts filtered items; `totalPages` = ceil(total / pageSize) (0 when nothing matches).",
      "A page beyond the last returns an empty `items` array but still echoes the requested page.",
    ],
    constraints: ["Do not mutate the input array.", "Handle a missing or empty query object.", "Pure function, no I/O."],
    expectedOutcome: "Correct slices and metadata for every filter/sort/page combination, including empty results and out-of-range pages.",
    language: "javascript",
    entry: "listItems",
    starter: raw`function listItems(items, query) {
  // TODO: filter, sort, then paginate
  return { page: 1, pageSize: 10, total: items.length, totalPages: 1, items };
}`,
    tests: [
      { name: "category + sort + first page", args: [ITEMS, { category: "stationery", sort: "price_asc", pageSize: 2 }], expected: { page: 1, pageSize: 2, total: 4, totalPages: 2, items: pick(2, 7) } },
      { name: "second page of the same query", args: [ITEMS, { category: "Stationery", sort: "price_asc", pageSize: 2, page: 2 }], expected: { page: 2, pageSize: 2, total: 4, totalPages: 2, items: pick(1, 5) } },
      { name: "case-insensitive title search keeps original order", args: [ITEMS, { q: "NOTEBOOK" }], expected: { page: 1, pageSize: 10, total: 2, totalPages: 1, items: pick(1, 7) } },
      { name: "minPrice with descending sort", args: [ITEMS, { minPrice: 250, sort: "price_desc" }], expected: { page: 1, pageSize: 10, total: 3, totalPages: 1, items: pick(4, 6, 3) } },
      { name: "no query returns defaults", args: [ITEMS, {}], expected: { page: 1, pageSize: 10, total: 7, totalPages: 1, items: ITEMS } },
      { name: "no matches", args: [ITEMS, { category: "toys" }], expected: { page: 1, pageSize: 10, total: 0, totalPages: 0, items: [] }, edge: true },
      { name: "invalid page and oversized pageSize are clamped", args: [ITEMS, { page: 0, pageSize: 1000 }], expected: { page: 1, pageSize: 50, total: 7, totalPages: 1, items: ITEMS }, hidden: true },
      { name: "page beyond the end", args: [ITEMS, { page: 5, pageSize: 3 }], expected: { page: 5, pageSize: 3, total: 7, totalPages: 3, items: [] }, hidden: true, edge: true },
      { name: "filters combine with AND", args: [ITEMS, { category: "electronics", minPrice: 260, q: "lamp" }], expected: { page: 1, pageSize: 10, total: 1, totalPages: 1, items: pick(4) }, hidden: true },
    ],
    rubric: [
      rc("filters", "Implements combined filters", "REST API design", "API Design", "quality", 2, [["filter"], ["tolowercase"], ["minprice"]]),
      rc("paging", "Correct pagination maths and metadata", "Pagination & performance", "Pagination", "understanding", 3, [["slice"], ["math.ceil"], ["totalpages"]]),
      rc("clamp", "Clamps and defaults bad input", "Input validation", "REST APIs", "edge-cases", 2, [["math.min", "clamp"], ["number.isinteger"]]),
      rc("pure", "Avoids mutating the input", "Clean code", "JavaScript", "quality", 1, [["slice()", "[...items]"], ["copy", "// copy", "filter("]]),
    ],
    reference: raw`function listItems(items, query) {
  const q = query || {};
  let rows = items.slice(); // copy: never mutate the input
  if (q.category) rows = rows.filter((r) => r.category.toLowerCase() === String(q.category).toLowerCase());
  if (q.q) {
    const needle = String(q.q).trim().toLowerCase();
    if (needle) rows = rows.filter((r) => r.title.toLowerCase().includes(needle));
  }
  if (typeof q.minPrice === "number") rows = rows.filter((r) => r.price >= q.minPrice);
  if (q.sort === "price_asc") rows.sort((a, b) => a.price - b.price || a.id - b.id);
  else if (q.sort === "price_desc") rows.sort((a, b) => b.price - a.price || a.id - b.id);

  const pageSize = Number.isInteger(q.pageSize) ? Math.min(50, Math.max(1, q.pageSize)) : 10; // clamp
  const page = Number.isInteger(q.page) && q.page >= 1 ? q.page : 1;
  const total = rows.length;
  const totalPages = Math.ceil(total / pageSize);
  return { page, pageSize, total, totalPages, items: rows.slice((page - 1) * pageSize, page * pageSize) };
}`,
  },
  {
    id: "be-rate-limiter",
    title: "Implement a sliding-window rate limiter",
    kind: "js-function",
    category: "Coding",
    roles: ["backend", "fullstack"],
    skills: ["Rate Limiting", "Algorithms", "API Design", "Problem Solving"],
    difficulty: "junior",
    minutes: 35,
    scenario:
      "A partner at {company} hammered the public API of {project} with a retry loop and slowed everyone down. As the {role}, you are asked to prototype the rate-limiting decision logic before it is wired into middleware.",
    task: "Implement `rateLimit(requests, limit, windowSec)`. `requests` is an array of { clientId, t } sorted by time t (seconds). Return an array of booleans: true if that request is allowed, false if it is rejected.",
    requirements: [
      "Sliding window per client: a request at time t is allowed if fewer than `limit` previously ALLOWED requests from the same client fall in the window (t - windowSec, t].",
      "Rejected requests do not count towards the limit.",
      "Clients are independent of each other.",
      "A request exactly `windowSec` seconds after an earlier one no longer counts that earlier request.",
      "limit 0 rejects everything.",
    ],
    constraints: ["Single pass over the requests; keep per-client state in a map/object.", "Do not mutate the input.", "Return one boolean per request, in input order."],
    expectedOutcome: "An array of allow/deny decisions that matches sliding-window semantics, including bursts at identical timestamps and window boundaries.",
    language: "javascript",
    entry: "rateLimit",
    starter: raw`function rateLimit(requests, limit, windowSec) {
  // TODO: decide for each request whether it is allowed
  return requests.map(() => true);
}`,
    tests: [
      { name: "single client exceeds the limit then recovers", args: [[{ clientId: "a", t: 0 }, { clientId: "a", t: 1 }, { clientId: "a", t: 2 }, { clientId: "a", t: 10 }], 2, 10], expected: [true, true, false, true] },
      { name: "clients are independent", args: [[{ clientId: "a", t: 0 }, { clientId: "b", t: 0 }, { clientId: "a", t: 1 }, { clientId: "b", t: 1 }, { clientId: "a", t: 2 }, { clientId: "b", t: 2 }], 2, 10], expected: [true, true, true, true, false, false] },
      { name: "rejected requests do not extend the block", args: [[{ clientId: "a", t: 0 }, { clientId: "a", t: 1 }, { clientId: "a", t: 2 }, { clientId: "a", t: 5 }], 1, 5], expected: [true, false, false, true] },
      { name: "window boundary is exclusive of the oldest", args: [[{ clientId: "a", t: 0 }, { clientId: "a", t: 9 }, { clientId: "a", t: 10 }], 1, 10], expected: [true, false, true] },
      { name: "empty input", args: [[], 5, 60], expected: [], edge: true },
      { name: "limit 0 rejects everything", args: [[{ clientId: "a", t: 0 }, { clientId: "b", t: 3 }], 0, 10], expected: [false, false], edge: true },
      { name: "burst at identical timestamps", args: [[{ clientId: "a", t: 0 }, { clientId: "a", t: 0 }, { clientId: "a", t: 0 }, { clientId: "a", t: 0 }, { clientId: "a", t: 0 }], 3, 10], expected: [true, true, true, false, false], hidden: true },
      { name: "repeated bursts across windows", args: [[{ clientId: "a", t: 0 }, { clientId: "a", t: 0 }, { clientId: "a", t: 0 }, { clientId: "a", t: 1 }, { clientId: "a", t: 1 }, { clientId: "a", t: 1 }], 2, 1], expected: [true, true, false, true, true, false], hidden: true },
    ],
    rubric: [
      rc("window", "Models the sliding window correctly", "Rate limiting & resilience", "Rate Limiting", "understanding", 3, [["windowsec"], ["filter", "shift"], ["t -", "t-"]]),
      rc("state", "Tracks independent per-client state", "System design", "Algorithms", "approach", 2, [["clientid"], ["map", "{}", "object"]]),
      rc("reject", "Only allowed requests are counted", "Rate limiting & resilience", "Problem Solving", "edge-cases", 2, [["push"], ["return false", "false"]]),
    ],
    reference: raw`function rateLimit(requests, limit, windowSec) {
  const log = {}; // clientId -> timestamps of ALLOWED requests
  return requests.map(({ clientId, t }) => {
    const recent = (log[clientId] || []).filter((x) => x > t - windowSec);
    log[clientId] = recent;
    if (recent.length < limit) {
      recent.push(t);
      return true;
    }
    return false;
  });
}`,
  },

  /* ================= FRONTEND ================= */
  {
    id: "fe-filter-sort-products",
    title: "Product list: search, filter and sort logic",
    kind: "js-function",
    category: "Coding",
    roles: ["frontend", "fullstack"],
    skills: ["JavaScript", "State Management", "Algorithms", "Clean Code"],
    difficulty: "intern",
    minutes: 25,
    scenario:
      "You are a {role} at {company} building the shop page of {project}. The design is ready; what's missing is the pure function that turns the filter controls into the list the UI renders.",
    task: "Implement `filterAndSortProducts(products, options)` returning an array of product ids in display order. Options: { search, categories, inStockOnly, sortBy }.",
    requirements: [
      "`search` (trimmed, case-insensitive) matches if it is a substring of the name OR of any tag; blank search matches everything.",
      "`categories` is an array; empty or missing means all categories.",
      "`inStockOnly` keeps only products with stock > 0.",
      "`sortBy`: \"price-asc\", \"price-desc\", \"rating-desc\"; default is name A-Z. Ties always fall back to name A-Z.",
    ],
    constraints: ["Pure function: do not mutate `products`.", "Return ids only, not objects.", "Handle missing options."],
    expectedOutcome: "The same ordered list of ids the UI would render for every combination of controls.",
    language: "javascript",
    entry: "filterAndSortProducts",
    starter: raw`function filterAndSortProducts(products, options) {
  // TODO: apply search, categories, inStockOnly and sortBy
  return products.map((p) => p.id);
}`,
    tests: [
      { name: "default is name A-Z", args: [PRODUCTS, {}], expected: [6, 5, 3, 1, 2, 4] },
      { name: "search matches names and tags", args: [PRODUCTS, { search: "BAG" }], expected: [6, 3, 1] },
      { name: "category filter with rating sort and name tie-break", args: [PRODUCTS, { categories: ["outdoor"], sortBy: "rating-desc" }], expected: [5, 2, 1] },
      { name: "in stock only, cheapest first", args: [PRODUCTS, { inStockOnly: true, sortBy: "price-asc" }], expected: [4, 3, 5, 1] },
      { name: "price descending inside one category", args: [PRODUCTS, { sortBy: "price-desc", categories: ["accessories"] }], expected: [3, 4, 6] },
      { name: "no match returns empty array", args: [PRODUCTS, { search: "zzz" }], expected: [], edge: true },
      { name: "blank search and missing options behave like no filter", args: [PRODUCTS, { search: "   " }], expected: [6, 5, 3, 1, 2, 4], hidden: true, edge: true },
      { name: "all filters combined", args: [PRODUCTS, { search: "laptop", inStockOnly: true, sortBy: "price-asc" }], expected: [4, 3], hidden: true },
      { name: "empty categories array with rating tie-breaks", args: [PRODUCTS, { categories: [], sortBy: "rating-desc" }], expected: [5, 2, 3, 1, 4, 6], hidden: true },
    ],
    rubric: [
      rc("filter", "Composes the filters correctly", "Frontend data handling", "JavaScript", "quality", 3, [["filter"], ["includes"], ["tolowercase"]]),
      rc("sort", "Stable, deterministic sorting with tie-breaks", "Frontend data handling", "Algorithms", "understanding", 2, [["sort"], ["localecompare"]]),
      rc("pure", "Pure and defensive", "Clean code", "Clean Code", "edge-cases", 2, [["trim"], ["|| {}", "opts ||", "options ||"]]),
    ],
    reference: raw`function filterAndSortProducts(products, options) {
  const o = options || {};
  const term = (o.search || "").trim().toLowerCase();
  const cats = Array.isArray(o.categories) ? o.categories : [];
  const rows = products.filter((p) => {
    if (term && !(p.name.toLowerCase().includes(term) || p.tags.some((t) => t.toLowerCase().includes(term)))) return false;
    if (cats.length && !cats.includes(p.category)) return false;
    if (o.inStockOnly && p.stock <= 0) return false;
    return true;
  });
  const byName = (a, b) => a.name.localeCompare(b.name);
  const cmp =
    {
      "price-asc": (a, b) => a.price - b.price || byName(a, b),
      "price-desc": (a, b) => b.price - a.price || byName(a, b),
      "rating-desc": (a, b) => b.rating - a.rating || byName(a, b),
    }[o.sortBy] || byName;
  return rows.sort(cmp).map((p) => p.id);
}`,
  },
  {
    id: "fe-cart-total-debug",
    title: "Debug the shopping-cart total",
    kind: "js-debug",
    category: "Debugging",
    roles: ["frontend", "fullstack"],
    skills: ["JavaScript", "Debugging", "Problem Solving", "Testing"],
    difficulty: "entry",
    minutes: 25,
    scenario:
      "On launch day at {company}, customers of {project} report cart totals like 40.300000000000004, negative totals with coupons, and NaN. You are the {role} on call and own the `cartTotal` helper.",
    task: "Fix `cartTotal(items, coupon)` so it returns the amount to charge in rupees (a number with at most 2 decimals).",
    requirements: [
      "Each item is { price, qty, discountPct? }; line total = price x qty reduced by discountPct percent (default 0). Items with qty <= 0 are ignored.",
      "Coupon \"SAVE10\" takes 10% off the discounted subtotal; \"FLAT50\" takes 50 off but never below 0; unknown coupons do nothing.",
      "Shipping is 40 when the discounted subtotal is below 500, free at 500 or more; an empty cart costs 0 (no shipping).",
      "Avoid floating-point drift: calculate in integer paise and divide by 100 at the end.",
    ],
    constraints: ["Keep the function name and arguments.", "Return a number, not a string.", "Do not change the business rules above."],
    expectedOutcome: "Totals are exact to the paisa, coupons behave, and no input produces NaN or a negative amount.",
    language: "javascript",
    entry: "cartTotal",
    starter: raw`function cartTotal(items, coupon) {
  let total = 0;
  for (const it of items) {
    total += it.price * it.qty - it.discountPct;
  }
  if (coupon == "SAVE10") total = total * 0.9;
  if (coupon === "FLAT50") total = total - 50;
  if (total < 500) total += 40;
  return total;
}`,
    tests: [
      { name: "small cart pays shipping", args: [[{ price: 100, qty: 2 }]], expected: 240 },
      { name: "percentage discount applies to the line", args: [[{ price: 250, qty: 2, discountPct: 10 }]], expected: 490 },
      { name: "cents are exact", args: [[{ price: 19.99, qty: 3 }]], expected: 99.97 },
      { name: "SAVE10 on a large cart", args: [[{ price: 600, qty: 1 }], "SAVE10"], expected: 540 },
      { name: "FLAT50 cannot go below zero", args: [[{ price: 30, qty: 1 }], "FLAT50"], expected: 40 },
      { name: "empty cart costs nothing", args: [[]], expected: 0, edge: true },
      { name: "zero-quantity lines are ignored", args: [[{ price: 1000, qty: 0 }, { price: 200, qty: 1 }]], expected: 240, hidden: true, edge: true },
      { name: "just under the free-shipping threshold", args: [[{ price: 499.99, qty: 1 }]], expected: 539.99, hidden: true },
      { name: "discount + coupon + rounding combined", args: [[{ price: 333.33, qty: 3, discountPct: 15 }], "SAVE10"], expected: 764.99, hidden: true },
    ],
    rubric: [
      rc("money", "Handles money in integer units", "Frontend correctness", "JavaScript", "quality", 3, [["math.round"], ["100"]]),
      rc("discount", "Applies percentage discounts correctly", "Frontend correctness", "Debugging", "understanding", 2, [["discountpct"], ["|| 0", "?? 0"]]),
      rc("edge", "Guards empty carts, zero qty and negative totals", "Frontend correctness", "Problem Solving", "edge-cases", 2, [["math.max"], ["length === 0", "length==0", "continue"]]),
    ],
    reference: raw`function cartTotal(items, coupon) {
  if (!Array.isArray(items) || items.length === 0) return 0;
  let cents = 0;
  for (const it of items) {
    if (!(it.qty > 0)) continue;
    const line = Math.round(it.price * 100) * it.qty;
    const pct = it.discountPct || 0;
    cents += Math.round((line * (100 - pct)) / 100);
  }
  if (coupon === "SAVE10") cents -= Math.round(cents * 0.1);
  else if (coupon === "FLAT50") cents = Math.max(0, cents - 5000);
  if (cents < 50000) cents += 4000;
  return cents / 100;
}`,
  },
  {
    id: "fe-react-code-review",
    title: "Code review: a buggy React todo component",
    kind: "written",
    category: "Code review",
    roles: ["frontend", "fullstack"],
    skills: ["React", "Code Review", "State Management", "Accessibility"],
    difficulty: "entry",
    minutes: 30,
    scenario:
      "A teammate at {company} opened a pull request for {project} and asked you, the {role}, for a review before it merges. The component works on their machine but QA found flaky behaviour.",
    task: "Review the component below. List the concrete problems you find, explain why each one is a bug (what the user would see), and propose the fix. Order them by severity and end with a one-line merge verdict.",
    requirements: [
      "Identify at least five distinct issues with the reason each matters.",
      "Cover data fetching, state updates, list rendering and accessibility.",
      "Show the corrected snippet for the two most serious problems.",
      "Keep the tone constructive, as you would in a real pull request.",
    ],
    constraints: ["Answer in plain text or markdown, 150-400 words plus snippets.", "Do not rewrite the whole component; review it."],
    expectedOutcome: "A prioritized, actionable review that spots stale effect dependencies, direct state mutation, missing keys, effect cleanup and accessibility gaps.",
    language: "text",
    starter: raw`// TodoList.jsx (PR under review)
function TodoList({ userId }) {
  const [todos, setTodos] = useState([]);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    fetch("/api/users/" + userId + "/todos")
      .then((r) => r.json())
      .then((data) => setTodos(data));
  }, []);

  useEffect(() => {
    setInterval(() => setSeconds(seconds + 1), 1000);
  }, []);

  function toggle(index) {
    todos[index].done = !todos[index].done;
    setTodos(todos);
  }

  return (
    <div>
      <p>Open for {seconds}s</p>
      <input placeholder="Add todo" onChange={(e) => (window.draft = e.target.value)} />
      {todos.map((t, i) => (
        <div onClick={() => toggle(i)} style={{ color: t.done ? "gray" : "black" }}>
          <img src={t.ownerAvatar} />
          {t.title}
        </div>
      ))}
    </div>
  );
}`,
    rubric: [
      rc("effect", "Spots stale dependencies, cleanup and fetch races in effects", "React fundamentals", "React", "understanding", 3, [["dependency", "dependencies", "deps"], ["cleanup", "clearinterval"], ["stale", "userid"]]),
      rc("mutation", "Recognizes direct state mutation", "State management", "State Management", "quality", 3, [["mutat"], ["new array", "spread", "map("], ["re-render", "rerender"]]),
      rc("keys", "Notes missing list keys", "React fundamentals", "React", "quality", 2, [["key"], ["unique", "stable id", "id"]]),
      rc("a11y", "Raises accessibility problems", "Accessibility", "Accessibility", "edge-cases", 2, [["alt"], ["button", "checkbox", "keyboard"], ["label", "aria"]]),
      rc("review", "Prioritizes feedback and gives fixes", "Code review", "Code Review", "approach", 1, [["severity", "priority", "high"], ["fix", "suggest"]]),
    ],
    reference: raw`Verdict: request changes. Issues by severity:

1. High - direct state mutation in toggle. todos[index].done is mutated and the same array is passed to setTodos, so React sees the same reference and may not re-render. Fix: setTodos(prev => prev.map((t, i) => i === index ? { ...t, done: !t.done } : t)) - a new array with a new object.

2. High - setInterval in useEffect has no cleanup and a stale closure: seconds is captured as 0 forever so the counter sticks at 1, and the interval leaks after unmount. Fix: useEffect(() => { const id = setInterval(() => setSeconds(s => s + 1), 1000); return () => clearInterval(id); }, []).

3. High - the fetch effect has an empty dependency array although it uses userId, so changing the user never refetches (stale data). Add userId to the deps, handle errors, and guard against race conditions with an AbortController cleanup so a slow old response cannot overwrite a newer one.

4. Medium - list items have no key prop. Use a stable unique id (t.id) rather than the array index, otherwise reordering causes wrong DOM reuse and warnings.

5. Medium - accessibility: clickable divs are not reachable by keyboard and have no role; use a button or a checkbox input with a label. The img has no alt text (use alt="" if decorative). The input has only a placeholder and needs a label or aria-label.

6. Low - the draft is stored on window.draft instead of component state; use controlled state.

Suggestion: add loading and error states. Fixes for 1 and 2 are required before merge.`,
  },

  /* ================= DATA ================= */
  {
    id: "data-sql-top-customers",
    title: "SQL: top customers by completed revenue",
    kind: "sql-query",
    category: "SQL",
    roles: ["data", "backend"],
    skills: ["SQL", "Data Analysis", "Databases"],
    difficulty: "entry",
    minutes: 20,
    scenario:
      "The sales lead at {company} asks you, the {role}, for a quick list of the best customers for {project}'s quarterly review. Cancelled and refunded orders must not count.",
    task: "Write one SQL query returning the top 3 customers by total completed-order revenue with columns: name, revenue, orders (number of completed orders). Order by revenue descending, then name ascending.",
    requirements: [
      "JOIN customers to orders.",
      "Only orders with status = 'completed' count.",
      "Aggregate per customer with GROUP BY.",
      "Sort by revenue DESC, name ASC and LIMIT 3.",
    ],
    constraints: ["Single SELECT statement (SQLite dialect).", "Customers without completed orders must not appear.", "Column order: name, revenue, orders."],
    expectedOutcome: "Exactly three rows: Ben, Dev, Asha with their completed revenue and order counts.",
    language: "sql",
    starter: `-- Tables: customers(id, name, city), orders(id, customer_id, amount, status)
-- status is one of 'completed', 'cancelled', 'refunded'
-- Write your query below
SELECT `,
    sql: {
      schema: `CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, amount INTEGER, status TEXT);
INSERT INTO customers VALUES (1,'Asha','Mumbai'),(2,'Ben','Pune'),(3,'Chitra','Delhi'),(4,'Dev','Mumbai'),(5,'Esha','Pune'),(6,'Farid','Delhi');
INSERT INTO orders VALUES (1,1,500,'completed'),(2,1,300,'completed'),(3,1,900,'cancelled'),(4,2,700,'completed'),(5,2,650,'completed'),(6,3,1500,'cancelled'),(7,3,400,'completed'),(8,4,1200,'completed'),(9,4,100,'refunded'),(10,5,200,'completed'),(11,5,250,'completed'),(12,2,50,'completed');`,
      reference: `SELECT c.name, SUM(o.amount) AS revenue, COUNT(*) AS orders
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'completed'
GROUP BY c.id, c.name
ORDER BY revenue DESC, c.name ASC
LIMIT 3;`,
      orderMatters: true,
    },
    rubric: [
      rc("join", "Joins the tables correctly", "SQL analysis", "SQL", "understanding", 2, [["join"], ["customer_id"]]),
      rc("filter", "Filters on completed orders before aggregating", "SQL analysis", "Data Analysis", "edge-cases", 3, [["where"], ["completed"]]),
      rc("agg", "Aggregates and ranks", "SQL analysis", "SQL", "quality", 2, [["group by"], ["sum("], ["order by"], ["limit"]]),
    ],
    reference: `SELECT c.name, SUM(o.amount) AS revenue, COUNT(*) AS orders
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'completed'
GROUP BY c.id, c.name
ORDER BY revenue DESC, c.name ASC
LIMIT 3;`,
  },
  {
    id: "data-sql-category-having",
    title: "SQL: category revenue with HAVING",
    kind: "sql-query",
    category: "SQL",
    roles: ["data", "product"],
    skills: ["SQL", "Data Analysis", "Product Analytics"],
    difficulty: "junior",
    minutes: 25,
    scenario:
      "The merchandising team at {company} wants to know which product categories are broad AND profitable for {project}. You are the {role} and have the sales table open.",
    task: "Return categories whose total revenue (qty * unit_price) is at least 1000 AND that had at least 2 different products sold. Columns: category, revenue, products_sold. Order by revenue descending.",
    requirements: [
      "JOIN products with sales on product id.",
      "Revenue = SUM(qty * unit_price) per category.",
      "products_sold = COUNT(DISTINCT product id).",
      "Use HAVING for both conditions (they are about aggregates).",
    ],
    constraints: ["Single SELECT statement (SQLite dialect).", "Column order: category, revenue, products_sold.", "Do not hardcode category names."],
    expectedOutcome: "Two rows: electronics first, then stationery. Single-product and low-revenue categories are excluded.",
    language: "sql",
    starter: `-- Tables: products(id, name, category), sales(id, product_id, qty, unit_price, sale_month)
-- Write your query below
SELECT `,
    sql: {
      schema: `CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, category TEXT);
CREATE TABLE sales (id INTEGER PRIMARY KEY, product_id INTEGER, qty INTEGER, unit_price INTEGER, sale_month TEXT);
INSERT INTO products VALUES (1,'Pen','stationery'),(2,'Notebook','stationery'),(3,'Stapler','stationery'),(4,'Mouse','electronics'),(5,'Keyboard','electronics'),(6,'Cable','electronics'),(7,'Sticker','toys'),(8,'Puzzle','toys'),(9,'Lamp','home');
INSERT INTO sales VALUES (1,1,100,5,'2024-01'),(2,2,40,25,'2024-01'),(3,2,10,25,'2024-02'),(4,4,3,400,'2024-01'),(5,5,2,900,'2024-02'),(6,6,10,50,'2024-02'),(7,7,200,2,'2024-01'),(8,9,5,500,'2024-02'),(9,3,5,60,'2024-02');`,
      reference: `SELECT p.category, SUM(s.qty * s.unit_price) AS revenue, COUNT(DISTINCT p.id) AS products_sold
FROM products p
JOIN sales s ON s.product_id = p.id
GROUP BY p.category
HAVING SUM(s.qty * s.unit_price) >= 1000 AND COUNT(DISTINCT p.id) >= 2
ORDER BY revenue DESC;`,
      orderMatters: true,
    },
    rubric: [
      rc("having", "Uses HAVING for aggregate conditions", "SQL analysis", "SQL", "understanding", 3, [["having"], ["sum("], ["count("]]),
      rc("distinct", "Counts distinct products, not rows", "SQL analysis", "Data Analysis", "edge-cases", 3, [["distinct"], ["count(distinct", "count (distinct"]]),
      rc("revenue", "Computes revenue per category", "SQL analysis", "Product Analytics", "quality", 2, [["qty *", "qty*"], ["group by"], ["order by"]]),
    ],
    reference: `SELECT p.category, SUM(s.qty * s.unit_price) AS revenue, COUNT(DISTINCT p.id) AS products_sold
FROM products p
JOIN sales s ON s.product_id = p.id
GROUP BY p.category
HAVING SUM(s.qty * s.unit_price) >= 1000 AND COUNT(DISTINCT p.id) >= 2
ORDER BY revenue DESC;`,
  },
  {
    id: "data-clean-contacts",
    title: "Clean and deduplicate a messy contact export",
    kind: "js-function",
    category: "Coding",
    roles: ["data", "backend"],
    skills: ["Data Cleaning", "JavaScript", "Regex", "Data Analysis"],
    difficulty: "entry",
    minutes: 30,
    scenario:
      "{company} merged three spreadsheets of event registrants for {project}. As the {role} you must produce a clean list before the marketing mail-merge runs.",
    task: "Implement `cleanContacts(records)` that normalizes and de-duplicates records of the form { name, email, phone } and returns an array of { name, email, phone }.",
    requirements: [
      "name: trim, collapse repeated whitespace and Title Case each word (missing -> \"\").",
      "email: trim and lower-case; drop records with a missing or malformed email.",
      "phone: keep digits only; strip a leading 91 country code when 12 digits remain; the result must be exactly 10 digits else null. Numbers (not strings) are allowed as input.",
      "De-duplicate by normalized email: keep the first occurrence's position, but fill a missing phone or name from a later duplicate.",
    ],
    constraints: ["Must not throw on null records or missing fields.", "Preserve first-seen order.", "Do not mutate the input."],
    expectedOutcome: "A clean, duplicate-free list with consistent formatting and no invalid emails.",
    language: "javascript",
    entry: "cleanContacts",
    starter: raw`function cleanContacts(records) {
  // TODO: normalize, validate and de-duplicate
  return records;
}`,
    tests: [
      { name: "normalizes name, email and phone", args: [[{ name: "  asha   RAO ", email: " Asha@Mail.com ", phone: "+91 98765-43210" }]], expected: [{ name: "Asha Rao", email: "asha@mail.com", phone: "9876543210" }] },
      { name: "duplicates merge and fill the missing phone", args: [[{ name: "ben", email: "ben@x.io", phone: "" }, { name: "Ben K", email: "BEN@x.io", phone: "98765 11111" }]], expected: [{ name: "Ben", email: "ben@x.io", phone: "9876511111" }] },
      { name: "invalid emails dropped, short phone becomes null", args: [[{ name: "x", email: "nope" }, { name: "y", email: "y@z.com", phone: "123" }]], expected: [{ name: "Y", email: "y@z.com", phone: null }] },
      { name: "empty list", args: [[]], expected: [], edge: true },
      { name: "missing fields get defaults", args: [[{ email: "a@b.co" }]], expected: [{ name: "", email: "a@b.co", phone: null }], edge: true },
      { name: "numeric phone accepted", args: [[{ name: "c", email: "c@c.in", phone: 9123456789 }]], expected: [{ name: "C", email: "c@c.in", phone: "9123456789" }], hidden: true },
      { name: "first-seen order preserved with later duplicate", args: [[{ name: "z", email: "z@a.com" }, { name: "a", email: "a@a.com" }, { name: "Z Z", email: "z@a.com" }]], expected: [{ name: "Z", email: "z@a.com", phone: null }, { name: "A", email: "a@a.com", phone: null }], hidden: true },
      { name: "null record skipped and bad long phone nulled", args: [[null, { name: "q", email: "q@q.com", phone: "0091 99999 88888" }]], expected: [{ name: "Q", email: "q@q.com", phone: null }], hidden: true, edge: true },
    ],
    rubric: [
      rc("normalize", "Normalizes strings consistently", "Data quality", "Data Cleaning", "quality", 3, [["trim"], ["tolowercase"], ["replace("]]),
      rc("dedupe", "De-duplicates on a normalized key", "Data quality", "Data Cleaning", "understanding", 3, [["map", "set"], ["email"]]),
      rc("regex", "Validates with a sensible pattern", "Data quality", "Regex", "edge-cases", 2, [["test("], ["\\d", "digits"]]),
      rc("safe", "Does not crash on bad records", "Data quality", "JavaScript", "edge-cases", 1, [["continue", "return"], ["typeof"]]),
    ],
    reference: raw`function cleanContacts(records) {
  const out = [];
  const byEmail = new Map(); // dedupe key: normalized email
  for (const r of records || []) {
    if (!r || typeof r.email !== "string") continue;
    const email = r.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue;
    const name =
      typeof r.name === "string"
        ? r.name
            .trim()
            .replace(/\s+/g, " ")
            .split(" ")
            .filter(Boolean)
            .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
            .join(" ")
        : "";
    let digits = String(r.phone == null ? "" : r.phone).replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
    const phone = digits.length === 10 ? digits : null;
    const existing = byEmail.get(email);
    if (existing) {
      if (!existing.phone && phone) existing.phone = phone;
      if (!existing.name && name) existing.name = name;
      continue;
    }
    const rec = { name, email, phone };
    byEmail.set(email, rec);
    out.push(rec);
  }
  return out;
}`,
  },

  /* ================= ML ================= */
  {
    id: "ml-classification-metrics",
    title: "Compute precision, recall and F1 from predictions",
    kind: "js-function",
    category: "Coding",
    roles: ["ml", "data"],
    skills: ["Model Evaluation", "Machine Learning", "Statistics", "JavaScript"],
    difficulty: "entry",
    minutes: 25,
    scenario:
      "The {role} team at {company} keeps reporting 'accuracy' for the classifier in {project}, and reviewers don't trust it. You are asked to write the small evaluation helper that reports the metrics properly.",
    task: "Implement `classificationMetrics(yTrue, yPred)` for binary labels (1 = positive, 0 = negative) returning { tp, fp, fn, tn, precision, recall, f1, accuracy }, each ratio rounded to 3 decimals.",
    requirements: [
      "Build the confusion matrix counts tp, fp, fn, tn.",
      "precision = tp/(tp+fp), recall = tp/(tp+fn), f1 = harmonic mean, accuracy = (tp+tn)/n.",
      "Any ratio with a zero denominator is 0 (never NaN).",
      "Round ratios with Math.round(x * 1000) / 1000.",
    ],
    constraints: ["No libraries.", "Assume equal-length arrays.", "Counts are plain integers."],
    expectedOutcome: "Correct metrics including degenerate cases such as no predicted positives or empty input.",
    language: "javascript",
    entry: "classificationMetrics",
    starter: raw`function classificationMetrics(yTrue, yPred) {
  // TODO: confusion matrix and derived metrics
  return { tp: 0, fp: 0, fn: 0, tn: 0, precision: 0, recall: 0, f1: 0, accuracy: 0 };
}`,
    tests: [
      { name: "mixed predictions", args: [[1, 1, 1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1, 0, 1]], expected: { tp: 3, fp: 2, fn: 1, tn: 2, precision: 0.6, recall: 0.75, f1: 0.667, accuracy: 0.625 } },
      { name: "perfect classifier", args: [[1, 0], [1, 0]], expected: { tp: 1, fp: 0, fn: 0, tn: 1, precision: 1, recall: 1, f1: 1, accuracy: 1 } },
      { name: "accuracy looks great on imbalanced data but recall is 0", args: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]], expected: { tp: 0, fp: 0, fn: 1, tn: 9, precision: 0, recall: 0, f1: 0, accuracy: 0.9 } },
      { name: "empty input", args: [[], []], expected: { tp: 0, fp: 0, fn: 0, tn: 0, precision: 0, recall: 0, f1: 0, accuracy: 0 }, edge: true },
      { name: "predict everything positive", args: [[1, 0, 0, 0], [1, 1, 1, 1]], expected: { tp: 1, fp: 3, fn: 0, tn: 0, precision: 0.25, recall: 1, f1: 0.4, accuracy: 0.25 }, hidden: true },
      { name: "all positives missed", args: [[1, 1], [0, 0]], expected: { tp: 0, fp: 0, fn: 2, tn: 0, precision: 0, recall: 0, f1: 0, accuracy: 0 }, hidden: true, edge: true },
    ],
    rubric: [
      rc("matrix", "Builds the confusion matrix correctly", "Model evaluation", "Model Evaluation", "understanding", 3, [["tp"], ["fp"], ["fn"]]),
      rc("metrics", "Derives precision, recall and F1", "Model evaluation", "Machine Learning", "quality", 2, [["precision"], ["recall"], ["f1"]]),
      rc("zero", "Guards division by zero", "Model evaluation", "Statistics", "edge-cases", 2, [["? ", "if ("], [": 0", "return 0"]]),
    ],
    reference: raw`function classificationMetrics(yTrue, yPred) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (let i = 0; i < yTrue.length; i++) {
    const t = yTrue[i] === 1;
    const p = yPred[i] === 1;
    if (t && p) tp++;
    else if (!t && p) fp++;
    else if (t && !p) fn++;
    else tn++;
  }
  const round = (x) => Math.round(x * 1000) / 1000;
  const precision = tp + fp ? tp / (tp + fp) : 0;
  const recall = tp + fn ? tp / (tp + fn) : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  const n = yTrue.length;
  return { tp, fp, fn, tn, precision: round(precision), recall: round(recall), f1: round(f1), accuracy: round(n ? (tp + tn) / n : 0) };
}`,
  },
  {
    id: "ml-fraud-metric-overfit",
    title: "Choose the right metric for a fraud model and diagnose overfitting",
    kind: "written",
    category: "Workplace scenario",
    roles: ["ml", "data"],
    skills: ["Model Evaluation", "Machine Learning", "Critical Thinking", "Feature Engineering"],
    difficulty: "junior",
    minutes: 35,
    scenario:
      "At {company}, a teammate presents a fraud-detection model for {project}: 99.4% accuracy on validation, but only 0.3% of transactions are fraud, and the training score is 100% while the validation score for fraud cases is far lower. As the {role}, you are asked to assess it before it goes to the risk team.",
    task: "Write a short analysis: (1) explain why 99.4% accuracy is misleading here, (2) name the metrics you would report and why, (3) diagnose the likely overfitting and how you would confirm it, (4) list concrete steps to improve the model and how you would choose the decision threshold.",
    requirements: [
      "Explain the class-imbalance problem with a numerical intuition.",
      "Recommend precision, recall, F1 and/or PR-AUC and relate them to business costs of false negatives vs false positives.",
      "Describe how to detect overfitting (train vs validation gap, learning curves, cross-validation) without leaking data.",
      "Propose remedies (regularization, simpler model, more data, class weights or resampling only inside training folds) and threshold tuning.",
    ],
    constraints: ["200-450 words.", "Be specific; avoid generic advice.", "Do not claim the model is production ready."],
    expectedOutcome: "A clear argument that accuracy hides missed fraud, with sound metric choice, a validation-based overfitting diagnosis and a practical improvement plan.",
    language: "text",
    starter: raw`Facts you were given:
- Dataset: 1,000,000 transactions, ~0.3% fraud.
- Model: gradient boosted trees, 800 deep trees, no early stopping.
- Training accuracy 100%, validation accuracy 99.4%.
- Validation confusion matrix (fraud = positive): TP 600, FN 2,400, FP 200, TN 96,800 (sample of 100,000).

Write your analysis below.`,
    rubric: [
      rc("imbalance", "Explains why accuracy misleads on imbalanced data", "Model evaluation", "Model Evaluation", "understanding", 3, [["imbalance", "imbalanced"], ["accuracy"], ["always predict", "majority"]]),
      rc("metrics", "Chooses metrics tied to business cost", "Model evaluation", "Machine Learning", "approach", 3, [["precision"], ["recall"], ["pr-auc", "f1", "auc"], ["false negative"]]),
      rc("overfit", "Diagnoses overfitting with evidence", "Model evaluation", "Model Evaluation", "quality", 2, [["overfit"], ["validation"], ["cross-validation", "learning curve", "gap"]]),
      rc("fix", "Proposes remedies and threshold tuning without leakage", "Model evaluation", "Feature Engineering", "edge-cases", 2, [["regulariz", "early stopping", "simpler"], ["class weight", "resampl", "smote"], ["threshold"], ["leak"]]),
    ],
    reference: raw`Accuracy is misleading because only 0.3% of transactions are fraud: a model that always predicts "not fraud" scores 99.7% accuracy and catches nothing. In the sample, 600 of 3,000 fraud cases are caught: recall = 600 / 3,000 = 0.20, while precision = 600 / 800 = 0.75. The 99.4% headline hides that 80% of fraud is missed (2,400 false negatives).

Metrics: report precision, recall and F1 for the fraud class, plus PR-AUC (more informative than ROC AUC under heavy imbalance). A false negative means lost money and a chargeback; a false positive means a blocked customer and review cost. Agree with the risk team on the relative cost and pick the operating point accordingly, e.g. recall of at least 70% at a precision the review team can handle.

Overfitting: training accuracy of 100% with 800 deep trees and no early stopping, versus a much worse fraud recall on validation, is a classic train-validation gap. Confirm with learning curves, a stratified k-fold cross-validation, and a time-based split so future data is not leaked into training; check for leakage features such as IDs or post-transaction fields.

Improvements: regularize (shallower trees, min child weight, lower learning rate), use early stopping on a PR-AUC validation metric, try class weights or resampling applied only inside the training folds, engineer features such as velocity and merchant history, and gather more fraud examples. Finally tune the decision threshold on the validation precision-recall curve instead of using 0.5, and re-test once on an untouched holdout. This model is not ready for production until recall improves.`,
  },

  /* ================= DEVOPS ================= */
  {
    id: "devops-dockerfile-review",
    title: "Review a flawed Dockerfile",
    kind: "written",
    category: "Code review",
    roles: ["devops", "backend"],
    skills: ["Docker", "Cybersecurity", "Code Review", "Deployment"],
    difficulty: "entry",
    minutes: 25,
    scenario:
      "{company} deploys {project} as a container, but builds take 6 minutes and the image is 1.4 GB. As the {role}, you are asked to review the Dockerfile in a pull request and suggest improvements.",
    task: "Review the Dockerfile below. List each problem (security, size, build speed, reproducibility), explain the impact, and provide a corrected Dockerfile.",
    requirements: [
      "Find at least five distinct issues.",
      "Explain layer caching and how to reorder instructions to benefit from it.",
      "Address secrets handling and the user the process runs as.",
      "Provide a corrected multi-stage or slimmed-down Dockerfile.",
    ],
    constraints: ["Assume a Node.js 20 web service listening on port 3000.", "Keep the answer under 400 words plus the corrected file."],
    expectedOutcome: "A prioritized review that pins the base image, drops root, removes baked-in secrets, fixes layer ordering, adds .dockerignore and uses a slim production image.",
    language: "text",
    starter: raw`FROM node:latest
WORKDIR /app
COPY . .
ENV DB_PASSWORD=supersecret123
RUN apt-get update && apt-get install -y curl git vim
RUN npm install
EXPOSE 3000
CMD ["npm", "start"]`,
    rubric: [
      rc("base", "Pins and slims the base image", "Container best practices", "Docker", "quality", 2, [["latest"], ["pin", "alpine", "slim"], ["multi-stage", "multistage"]]),
      rc("cache", "Understands layer caching and build context", "Container best practices", "Docker", "understanding", 3, [["cache", "layer"], ["package.json"], [".dockerignore"], ["npm ci"]]),
      rc("secrets", "Removes baked-in secrets", "Container best practices", "Cybersecurity", "security", 3, [["secret"], ["env"], ["runtime", "orchestrator", "vault", "secret manager"]]),
      rc("user", "Avoids running as root", "Container best practices", "Deployment", "security", 2, [["non-root", "not root", "root"], ["user node", "user "]]),
    ],
    reference: raw`Issues, most serious first:

1. Secret baked into the image: ENV DB_PASSWORD is stored in image layers and visible via docker history. Remove it and inject the secret at runtime through the orchestrator or a secret manager (environment from a secret store), never in the Dockerfile.
2. Runs as root: add USER node so a compromised process has limited rights (non-root).
3. node:latest is unpinned, so builds are not reproducible and can break silently. Pin a version such as node:20.11-alpine or a -slim variant to shrink the image.
4. COPY . . before installing dependencies invalidates the layer cache on every code change, so npm install runs again. Copy package.json and the lockfile first, install, then copy the source. Also add a .dockerignore (node_modules, .git, .env) so the build context is small and secrets are not copied.
5. npm install is non-deterministic and installs devDependencies: use npm ci --omit=dev in the final stage.
6. apt-get installs curl, git and vim which are not needed at runtime and enlarge the attack surface; if needed, combine into one layer and clean the apt cache.
7. CMD runs through npm; call node directly so signals reach the process.

Corrected:
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
This is a multi-stage build that keeps the cache warm and the image small.`,
  },
  {
    id: "devops-ci-triage",
    title: "Triage a CI pipeline that broke after a merge",
    kind: "written",
    category: "Workplace scenario",
    roles: ["devops", "backend", "fullstack"],
    skills: ["CI/CD", "Debugging", "Monitoring", "Problem Solving"],
    difficulty: "junior",
    minutes: 30,
    scenario:
      "It is 4:30 pm at {company}. The main-branch pipeline for {project} has been red since a merge 40 minutes ago, three people are blocked from releasing, and the Slack channel is filling up. You are the {role} on triage duty.",
    task: "Describe how you would triage and resolve this, in order. Include what you would check first, how you would find the offending change, how you would unblock the team, and what you would do afterwards to prevent a repeat. Use the log excerpt as evidence.",
    requirements: [
      "State your first three actions and what each tells you.",
      "Separate code failures from flaky tests and from infrastructure problems.",
      "Decide whether to revert or fix forward and justify it.",
      "Communicate status to the team and write a follow-up prevention action.",
    ],
    constraints: ["Answer as a numbered plan in 200-400 words.", "Do not assume you can skip tests or force-merge."],
    expectedOutcome: "A calm, ordered triage: reproduce, isolate the commit, restore green via revert, communicate, then fix root cause and add safeguards.",
    language: "text",
    starter: raw`Log excerpt (main, job: test):
  npm ci ... OK
  > jest --ci
  FAIL src/billing/invoice.test.ts
    * formats totals with currency  TypeError: Cannot read properties of undefined (reading 'toFixed')
  FAIL src/auth/session.test.ts  (passes on re-run)
  Tests: 1 failed, 1 flaky, 212 passed
Last merged PRs: #482 "refactor invoice totals" (31 min ago), #481 "bump jest to 29.7" (2 h ago, green)`,
    rubric: [
      rc("investigate", "Reads the logs and isolates the change", "Incident triage", "Debugging", "approach", 3, [["log"], ["bisect", "#482", "commit", "diff"], ["reproduce", "locally"]]),
      rc("classify", "Separates real failures from flaky/infra issues", "Incident triage", "CI/CD", "understanding", 2, [["flaky"], ["infrastructure", "infra", "runner"], ["re-run", "rerun"]]),
      rc("restore", "Restores green quickly and safely", "Incident triage", "Problem Solving", "quality", 3, [["revert"], ["fix forward", "fix-forward", "hotfix"], ["main"]]),
      rc("comms", "Communicates and prevents recurrence", "Incident triage", "Monitoring", "approach", 2, [["slack", "communicate", "notify", "update"], ["branch protection", "required check", "pre-merge", "post-mortem", "postmortem", "retro"]]),
    ],
    reference: raw`1. Acknowledge in Slack that I am on it and ask people not to merge to main (communicate status, next update in 15 minutes).
2. Read the failing log first. invoice.test.ts fails with a TypeError on toFixed, which points at PR #482 (refactor invoice totals), not infrastructure. The session.test.ts failure passes on re-run, so it is a flaky test; I will quarantine it separately and not let it mask the real failure.
3. Reproduce locally: check out main, run npm ci and the invoice test. If unclear, diff the last merges (or git bisect) to confirm commit #482 introduced it; #481 was green and unrelated.
4. Restore green fast: revert #482 on a branch, open a PR and merge it once the required checks pass, because the release is blocked. The author can then fix forward with a proper test. A hotfix is only preferable if the fix is a one-line obvious change and verified.
5. Verify main is green and tell the channel the pipeline is unblocked, and re-run any blocked release jobs.
6. Follow-up: file a ticket for the flaky session test, add branch protection with the test job as a required check before merge, run the pipeline on PRs against the up-to-date main (merge queue), and hold a short blameless post-mortem on why #482 merged without the test covering undefined totals.`,
  },

  /* ================= SYSTEM DESIGN ================= */
  {
    id: "sd-url-shortener-campus",
    title: "Design a URL shortener for a campus app",
    kind: "written",
    category: "System design",
    roles: ["backend", "fullstack"],
    skills: ["System Design", "Database Design", "Caching", "API Design"],
    difficulty: "junior",
    minutes: 45,
    scenario:
      "{company} wants a link shortener inside {project} so clubs can share short links for events, with a click counter. About 20,000 students use the app, with ~500 new links and ~50,000 redirects per day. You are the {role} asked to propose the design.",
    task: "Write a design document covering the API, data model, how short codes are generated, the redirect path, caching, and how you would scale or harden it. Include your back-of-envelope numbers and the trade-offs you considered.",
    requirements: [
      "Define the main endpoints (create link, redirect, stats) with methods and status codes.",
      "Propose a schema and a code-generation strategy that avoids collisions.",
      "Do a capacity estimate (writes/s, reads/s, storage).",
      "Explain caching of hot links, click-count handling and abuse prevention (rate limiting, URL validation).",
      "State what you would NOT build yet for this size and why.",
    ],
    constraints: ["Sized for interns: a single database is fine; keep it simple but justified.", "300-600 words, diagrams as text are welcome."],
    expectedOutcome: "A pragmatic design: REST API, unique-code strategy, one relational table, cache for redirects, async click counting and safeguards, with honest scope limits.",
    language: "text",
    starter: raw`# URL shortener - design doc

## 1. Requirements and assumptions

## 2. API

## 3. Data model and code generation

## 4. Redirect path, caching and click counts

## 5. Scaling, abuse prevention and trade-offs`,
    rubric: [
      rc("api", "Clear API with proper status codes", "Scalable design", "API Design", "quality", 2, [["post"], ["301", "302"], ["404"]]),
      rc("data", "Sound schema and collision-free codes", "Scalable design", "Database Design", "understanding", 3, [["unique"], ["base62", "hash", "counter", "random"], ["index", "primary key"]]),
      rc("cache", "Caching and capacity reasoning", "Scalable design", "Caching", "approach", 3, [["cache", "redis"], ["per second", "qps", "requests/s", "rps"], ["read-heavy", "reads"]]),
      rc("harden", "Abuse prevention and pragmatic scope", "Scalable design", "System Design", "security", 2, [["rate limit"], ["validate"], ["not build", "later", "out of scope", "overkill"]]),
    ],
    reference: raw`Assumptions: 20k students, 500 new links/day, 50,000 redirects/day. Writes are about 0.006 per second and reads about 0.6 per second on average (peaks maybe 10-20x), so the system is read-heavy but tiny. Storage: 500 links x ~200 bytes x 365 days is about 36 MB a year.

API: POST /links { url, customAlias? } returns 201 with the short code; GET /{code} returns 302 (or 301 if links never change; 302 keeps click counting accurate) to the long URL, 404 if unknown or 410 if expired; GET /links/{code}/stats returns counts for the owner.

Data: one table links(id primary key, code unique index, long_url, owner_id, created_at, expires_at) and clicks(code, ts) or a counter column. Codes: encode an auto-increment id in base62 (7 chars is plenty), which is collision-free by construction; random codes would need a unique check and retry. Index the code column for the redirect lookup.

Redirect path: look up the code in a small in-memory or Redis cache first (links are immutable, so cache with a long TTL), fall back to the database, populate the cache. Click counts are recorded asynchronously (queue or batched increments) so redirects stay fast and a failure never blocks a redirect.

Abuse and hardening: validate that URLs are http(s) and not our own domain (no redirect loops), block known-bad hosts, rate limit link creation per user, require login to create. Trade-offs: no sharding, no multiple regions, no custom analytics pipeline - that would be overkill at this scale; revisit when reads pass a few hundred per second. Add monitoring on error rate and latency.`,
  },

  /* ================= PRODUCT / UIUX ================= */
  {
    id: "product-prioritize-roadmap",
    title: "Prioritize a feature backlog under a deadline",
    kind: "written",
    category: "Workplace scenario",
    roles: ["product", "uiux"],
    skills: ["Prioritization", "User Stories", "Stakeholder Management", "Critical Thinking"],
    difficulty: "entry",
    minutes: 30,
    scenario:
      "You have just joined {company} as a {role}. The team of 3 engineers has 4 weeks before the launch of {project}. Support tickets say new users abandon onboarding, sales wants a team-invite feature, and the CEO wants a dark mode. You must decide what ships.",
    task: "Using the backlog below, choose what to build in the 4 weeks, what to defer and what to cut. Show the framework or criteria you used, the evidence or metric you would check, and how you would communicate the decision to the unhappy stakeholders.",
    requirements: [
      "Use an explicit prioritization method (e.g. RICE, impact vs effort, MoSCoW) with reasoning for each item.",
      "State a success metric for the top choice.",
      "Identify one assumption you would validate quickly and how.",
      "Write the short message you would send to the stakeholder whose item is deferred.",
    ],
    constraints: ["250-450 words.", "You cannot add engineers or move the date.", "Do not invent data; say what you would measure."],
    expectedOutcome: "A justified, metric-driven prioritization with a validation step and respectful stakeholder communication.",
    language: "text",
    starter: raw`Backlog (rough effort in engineer-weeks):
A. Fix onboarding drop-off: simplify signup steps (4 weeks of one engineer; 38% of new users quit at step 3 per support tickets)
B. Team invites (6 engineer-weeks; requested by 2 enterprise prospects)
C. Dark mode (3 engineer-weeks; requested by the CEO and 40 users)
D. CSV export of reports (2 engineer-weeks; 12 requests)
E. Weekly email digest (5 engineer-weeks; no direct requests)`,
    rubric: [
      rc("framework", "Applies an explicit prioritization framework", "Product judgment", "Prioritization", "approach", 3, [["rice", "impact", "effort", "moscow"], ["reach", "confidence", "score", "value"]]),
      rc("metric", "Ties the choice to a measurable outcome", "Product judgment", "Critical Thinking", "understanding", 3, [["metric", "kpi", "activation", "conversion"], ["drop-off", "retention"], ["baseline", "measure"]]),
      rc("validate", "Names an assumption and a cheap way to test it", "Product judgment", "User Stories", "quality", 2, [["assumption"], ["interview", "analytics", "funnel", "prototype", "survey"]]),
      rc("comms", "Communicates the trade-off to stakeholders", "Product judgment", "Stakeholder Management", "approach", 2, [["stakeholder"], ["defer", "next quarter", "later"], ["because", "reason", "trade-off", "tradeoff"]]),
    ],
    reference: raw`Method: I scored each item with RICE (reach x impact x confidence / effort), and sanity-checked with impact vs effort. Capacity is 12 engineer-weeks (3 engineers x 4 weeks).

Decision: build A first. 38% of new users quit at step 3, so improving onboarding raises activation for everyone, has the highest reach and a clear baseline, and compounds with every later feature. Effort 4 engineer-weeks. Success metric: onboarding completion rate (activation) up from the current baseline by an agreed target, measured from the funnel analytics, e.g. +10 points within two weeks of release.

Also build D (CSV export, 2 weeks): cheap, concrete requests, low risk. Spend the remaining capacity on B (team invites, 6 weeks) only if the two enterprise prospects confirm they would sign; that is the assumption to validate this week, with a short call or a prototype walkthrough, before committing. Defer C (dark mode, 3 weeks, low business impact) and cut E (digest, 5 weeks, no demand evidence).

Total: 4 + 2 + 6 = 12 weeks, so it fits only if B is confirmed; otherwise use the slack on C.

Message to the CEO (dark mode deferred): "Dark mode is on the roadmap for the next release. Because 38% of new users leave during onboarding, fixing that gives the most value before launch; I will share the activation numbers after launch and we can schedule dark mode right after." Keep the stakeholder informed, show the data, and offer a date rather than a no.`,
  },
];
