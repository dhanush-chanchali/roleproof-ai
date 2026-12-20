import type { Course } from "../../lib/content/types";

export const COURSES_ENGINEERING: Course[] = [
  /* ======================= BACKEND ======================= */
  {
    id: "c-backend",
    title: "Backend Development with Node.js & Express",
    track: "Backend",
    level: "Intermediate",
    skills: ["Node.js", "Express.js", "REST APIs", "API Design", "Authentication", "Testing", "Databases"],
    summary:
      "Build a small but production-minded REST API from the ground up: HTTP fundamentals, Express routing and middleware, validation, authentication, database access and automated tests.",
    objectives: [
      "Explain how an HTTP request becomes a response and choose correct methods and status codes",
      "Structure an Express app with routers, middleware and a central error handler",
      "Validate input at the boundary and return consistent error responses",
      "Compare sessions and JWTs and store passwords safely with a slow hash",
      "Use parameterised queries from Node and test endpoints without a running server",
    ],
    hours: 6,
    modules: [
      {
        id: "backend-m1",
        title: "HTTP and REST Foundations",
        summary: "What a backend actually does and how to design resource-oriented APIs.",
        lessons: [
          {
            id: "backend-m1-l1",
            title: "How HTTP requests and responses work",
            minutes: 10,
            body: [
              "A backend is a program that listens for requests and returns responses. With HTTP, a request has a method (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), a path, headers and an optional body. The response has a status code, headers and an optional body. Everything else, from login to payments, is built on top of this simple exchange.",
              "Methods carry meaning. `GET` reads data and must not change state. `POST` creates a resource or triggers an action. `PUT` replaces a resource and `PATCH` modifies part of it. `DELETE` removes it. `GET`, `PUT` and `DELETE` are idempotent: repeating the same call leaves the server in the same state, which matters when clients retry after a network failure.",
              "Status codes tell the client what happened without parsing the body. Use 200 for success, 201 for a created resource, 204 for success with no body, 400 for malformed input, 401 when the caller is not authenticated, 403 when authenticated but not allowed, 404 when the resource does not exist, 409 for conflicts such as a duplicate email, and 500 for unexpected server faults.",
              "Headers carry metadata. `Content-Type` says how to read the body, `Authorization` carries credentials, and `Cache-Control` guides caching. Node's built-in `http` module exposes all of this directly, and Express is a thin layer that makes routing and middleware more convenient.",
            ],
            keyPoints: [
              "A request is method + path + headers + body; a response is status + headers + body",
              "GET reads, POST creates, PUT replaces, PATCH updates part, DELETE removes",
              "401 means not authenticated, 403 means not permitted",
              "Idempotent methods are safe to retry",
            ],
            example: {
              lang: "javascript",
              code: `import http from "node:http";

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok" }));
    return;
  }
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(3000);`,
              caption: "A raw Node server with one route, before any framework is involved.",
            },
            exercise: {
              prompt: "For each action pick a method and success status: (a) fetch the list of orders, (b) create a new order, (c) cancel order 7 and return nothing.",
              hint: "Ask whether the action changes state and whether a body is returned.",
              solution: "(a) GET /orders returns 200. (b) POST /orders returns 201 with the new order, ideally with a Location header. (c) DELETE /orders/7 returns 204 with no body.",
            },
          },
          {
            id: "backend-m1-l2",
            title: "Designing REST resources",
            minutes: 12,
            body: [
              "REST organises an API around resources, which are nouns, rather than actions, which are verbs. Prefer `GET /users/42/orders` over `GET /getOrdersForUser?id=42`. The method already says what you are doing, so the URL should only say what you are doing it to. Use plural nouns consistently and nest only one level deep so URLs stay readable.",
              "Collections need more than a plain list. Add pagination (`?limit=20&cursor=abc` or `?page=2`), filtering (`?status=open`) and sorting (`?sort=-createdAt`). Always cap the page size on the server; an endpoint that can return a million rows on request is a denial-of-service waiting to happen.",
              "Pick a consistent response shape and a consistent error shape. A common error body is `{ \"error\": { \"code\": \"EMAIL_TAKEN\", \"message\": \"...\" } }`. Clients can then handle failures generically. Never leak stack traces or internal table names in production errors.",
              "Plan for change. Version breaking changes (`/v1/...` or a header), never rename fields silently, and prefer adding optional fields over changing existing ones. Documenting the API with OpenAPI makes it testable and lets frontend developers work in parallel.",
            ],
            keyPoints: [
              "URLs name resources; HTTP methods supply the verb",
              "Paginate, filter and sort collections, and cap page size",
              "Use one consistent error format across the API",
              "Version breaking changes and avoid silent renames",
            ],
            example: {
              lang: "text",
              code: `GET    /v1/projects            list projects (paginated)
POST   /v1/projects            create a project
GET    /v1/projects/42         read one project
PATCH  /v1/projects/42         update some fields
DELETE /v1/projects/42         delete it
GET    /v1/projects/42/tasks   tasks belonging to project 42`,
              caption: "A resource-oriented route table for a small project tracker.",
            },
          },
        ],
        quiz: [
          {
            id: "backend-m1-q1",
            q: "A client retries a request after a timeout. Which method is NOT idempotent by definition?",
            options: ["PUT","DELETE","POST","GET"],
            answer: 2,
            explanation: "Repeating a POST can create duplicate resources. PUT, DELETE and GET leave the same end state when repeated.",
            topic: "HTTP methods",
          },
          {
            id: "backend-m1-q2",
            q: "A request has a valid login token but the user is not allowed to view the resource. Which status fits best?",
            options: ["401","500","404","403"],
            answer: 3,
            explanation: "403 means the caller is identified but forbidden. 401 means missing or invalid credentials.",
            topic: "Status codes",
          },
          {
            id: "backend-m1-q3",
            q: "Which URL best follows REST resource naming?",
            options: ["POST /createUser","POST /users","GET /getUsers","POST /users/create"],
            answer: 1,
            explanation: "The noun identifies the resource and the HTTP method supplies the action.",
            topic: "REST design",
          },
          {
            id: "backend-m1-q4",
            q: "Why should a list endpoint enforce a maximum page size on the server?",
            options: ["Because JSON cannot contain more than 100 items","To make the response a different content type","Because browsers reject long responses","To stop a single request from loading huge result sets and overloading the service"],
            answer: 3,
            explanation: "Unbounded queries waste memory, database time and bandwidth and can be abused.",
            topic: "Pagination",
          },
        ],
      },
      {
        id: "backend-m2",
        title: "Express: Routing, Middleware and Errors",
        summary: "Organise an Express app and handle bad input and failures gracefully.",
        lessons: [
          {
            id: "backend-m2-l1",
            title: "Routing and middleware",
            minutes: 12,
            body: [
              "Express applications are a pipeline of middleware. A middleware function receives `(req, res, next)`. It can read or change the request, end the response, or call `next()` to pass control onward. Route handlers are simply middleware attached to a method and path. Order matters: middleware runs in the order it is registered.",
              "Built-in and common middleware include `express.json()` to parse JSON bodies, `cors` to control cross-origin access, `helmet` to set security headers and a request logger. Register global middleware before your routes so that handlers see a parsed `req.body`.",
              "Use `express.Router()` to split an app by feature: one router for `/users`, another for `/orders`. Each router can have its own middleware, for example an authentication check applied to every route under `/orders`. This keeps `app.js` small and makes features easy to find and test.",
              "Route parameters (`/users/:id`) arrive in `req.params`, query strings in `req.query` and JSON bodies in `req.body`. All of these are untrusted strings until you validate them, which is the subject of the next lesson.",
            ],
            keyPoints: [
              "Middleware has the signature (req, res, next) and runs in registration order",
              "Call next() to continue or send a response to end the chain",
              "Routers group related routes and shared middleware",
              "req.params, req.query and req.body are untrusted input",
            ],
            example: {
              lang: "javascript",
              code: `import express from "express";

const app = express();
app.use(express.json());

app.use((req, _res, next) => {
  console.log(req.method, req.url);
  next();
});

const users = express.Router();
users.get("/:id", (req, res) => res.json({ id: req.params.id }));

app.use("/users", users);
app.listen(3000);`,
              caption: "Global JSON parsing, a logger, and a mounted router.",
            },
            exercise: {
              prompt: "Write a middleware `requireApiKey` that rejects requests whose `x-api-key` header does not equal `process.env.API_KEY` with a 401, and otherwise continues.",
              hint: "Read req.get('x-api-key'). Return after sending the response so next() is not also called.",
              solution: "function requireApiKey(req, res, next) {\n  if (req.get(\"x-api-key\") !== process.env.API_KEY) {\n    return res.status(401).json({ error: { code: \"UNAUTHORIZED\", message: \"Invalid API key\" } });\n  }\n  next();\n}",
            },
          },
          {
            id: "backend-m2-l2",
            title: "Validation and centralised error handling",
            minutes: 12,
            body: [
              "Never trust input. Validate its shape, types and ranges at the edge of your application, before it reaches business logic or the database. Libraries such as Zod, Joi or express-validator express rules declaratively, for example an email must be a string in email format and age must be an integer between 13 and 120. On failure return a 400 with details of which fields are wrong.",
              "Validation also protects you from surprises such as extra fields being saved (mass assignment). Parse the body into a new object containing only the fields you expect instead of passing `req.body` straight to the database.",
              "Express recognises error-handling middleware by its four arguments: `(err, req, res, next)`. Register it last. Any error passed to `next(err)`, or thrown synchronously in a handler, reaches it. Centralising error handling gives one place to map known errors to status codes, log the details and return a safe message for unknown ones.",
              "In Express 4, a rejected promise in an `async` handler is not caught automatically, so wrap handlers or call `next(err)` in a `catch`. Express 5 forwards rejected promises to the error handler for you. Either way, make sure the client never sees a stack trace.",
            ],
            keyPoints: [
              "Validate at the boundary and return 400 with field-level details",
              "Whitelist the fields you accept to avoid mass assignment",
              "Error middleware has four arguments and is registered last",
              "Log details server-side but return safe messages to clients",
            ],
            example: {
              lang: "javascript",
              code: `import { z } from "zod";

const CreateUser = z.object({
  email: z.string().email(),
  age: z.number().int().min(13).max(120),
});

app.post("/users", (req, res) => {
  const parsed = CreateUser.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION", details: parsed.error.issues } });
  }
  res.status(201).json(parsed.data);
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: { code: "INTERNAL", message: "Something went wrong" } });
});`,
              caption: "Schema validation plus a last-resort error handler.",
            },
          },
        ],
        quiz: [
          {
            id: "backend-m2-q1",
            q: "What identifies a function as error-handling middleware in Express?",
            options: ["It takes four parameters (err, req, res, next)","It is named handleError","It is registered with app.error()","It returns a promise"],
            answer: 0,
            explanation: "Express checks the function arity. Four parameters marks it as an error handler.",
            topic: "Error handling",
          },
          {
            id: "backend-m2-q2",
            q: "Your route handler never runs although a logging middleware is defined. What is the most likely cause?",
            options: ["JSON is disabled by default","The route uses GET","The middleware did not call next() or send a response","Middleware cannot be used before routes"],
            answer: 2,
            explanation: "If middleware neither calls next() nor ends the response, the request hangs and later handlers never run.",
            topic: "Middleware",
          },
          {
            id: "backend-m2-q3",
            q: "Why parse req.body into a new object of expected fields instead of saving it directly?",
            options: ["To make JSON smaller","To prevent mass assignment of unexpected fields such as isAdmin","Because req.body is read-only","To avoid using a database"],
            answer: 1,
            explanation: "Clients can send extra fields. Whitelisting what you accept prevents privilege or data tampering.",
            topic: "Validation",
          },
          {
            id: "backend-m2-q4",
            q: "Where does req.params.id come from in the route /users/:id?",
            options: ["The JSON body","The query string","A cookie","The path segment"],
            answer: 3,
            explanation: "Route parameters are parsed from the URL path. Remember they are still strings and must be validated.",
            topic: "Routing",
          },
        ],
      },
      {
        id: "backend-m3",
        title: "Auth, Databases and Testing",
        summary: "Secure the API, persist data safely and prove it works with tests.",
        lessons: [
          {
            id: "backend-m3-l1",
            title: "Authentication: sessions, JWT and password hashing",
            minutes: 14,
            body: [
              "Authentication answers who is calling. Passwords must never be stored in plain text or with a fast hash such as MD5 or plain SHA-256. Use a deliberately slow, salted algorithm such as bcrypt, scrypt or Argon2. At login, hash the supplied password with the stored salt and compare. A breach of your database then does not directly reveal user passwords.",
              "With server-side sessions, the server stores session data and sends the browser an opaque ID in a cookie. Revoking a session is easy, since you delete it, but the server needs shared storage such as Redis once you run multiple instances. Set the cookie to `HttpOnly`, `Secure` and a suitable `SameSite` value.",
              "A JSON Web Token (JWT) is a signed token that carries claims such as the user ID and an expiry. The server verifies the signature and needs no lookup, which suits stateless APIs. The trade-off is revocation: a token stays valid until it expires, so keep access tokens short-lived and pair them with refresh tokens. The payload is only encoded, not encrypted, so never put secrets in it.",
              "Authentication is not authorisation. After identifying the caller, check that they may act on this resource, for example that order 7 belongs to them. Skipping that check is the classic broken-object-level-authorisation bug. Keep signing secrets in environment variables, never in source control.",
            ],
            keyPoints: [
              "Hash passwords with bcrypt, scrypt or Argon2, never fast hashes",
              "Sessions are easy to revoke; JWTs are stateless but hard to revoke",
              "JWT payloads are readable by anyone, so keep secrets out",
              "Always check authorisation per resource, not only login",
            ],
            example: {
              lang: "javascript",
              code: `import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

async function login(email, password, user) {
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new Error("Invalid credentials");
  return jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "15m" });
}

function requireAuth(req, res, next) {
  const token = (req.get("authorization") || "").replace("Bearer ", "");
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: { code: "UNAUTHORIZED" } });
  }
}`,
              caption: "Password check, short-lived JWT, and an auth middleware.",
            },
            exercise: {
              prompt: "A teammate stores passwords with SHA-256 and a global constant salt. Name two problems and the fix.",
              hint: "Think about speed for attackers and about identical passwords.",
              solution: "SHA-256 is very fast, so attackers can test billions of guesses per second, and a single global salt lets them attack all users at once. Use bcrypt, scrypt or Argon2, which are slow and generate a unique random salt per password.",
            },
          },
          {
            id: "backend-m3-l2",
            title: "Databases from Node and testing your API",
            minutes: 13,
            body: [
              "Most APIs persist data in a database. The golden rule is to use parameterised queries, which send the SQL and the values separately so that input can never change the structure of the query. Building SQL by concatenating strings is how SQL injection happens. ORMs and query builders such as Prisma, Drizzle or Knex do this for you, but you should know what they generate.",
              "Use a connection pool rather than opening a connection per request, and keep handlers thin: route handler, then service function, then data access. Run multi-step changes in a transaction so they succeed or fail together, for example debiting one account and crediting another.",
              "Automated tests give you confidence to change code. Unit-test pure logic, and test HTTP behaviour with an in-process client such as Supertest, which calls your Express app without binding a port. Build the app in a function (`createApp()`) so tests can create it fresh with a fake or test database.",
              "A good API test checks the status code, the body shape and at least one failure path, such as missing fields or an unauthorised call. Run tests in CI on every push so regressions are caught before they reach users.",
            ],
            keyPoints: [
              "Always use parameterised queries to prevent SQL injection",
              "Use connection pools and transactions for multi-step writes",
              "Export the app without listen() so tests can import it",
              "Test success, validation failure and unauthorised cases",
            ],
            example: {
              lang: "javascript",
              code: `// db.js (node-postgres)
export async function findUser(pool, email) {
  const { rows } = await pool.query("SELECT id, email FROM users WHERE email = $1", [email]);
  return rows[0] ?? null;
}

// users.test.js (node:test + supertest)
import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "./app.js";

test("POST /users rejects a bad email", async () => {
  const res = await request(createApp()).post("/users").send({ email: "nope" });
  assert.equal(res.status, 400);
});`,
              caption: "A parameterised query and an in-process API test.",
            },
          },
        ],
        quiz: [
          {
            id: "backend-m3-q1",
            q: "Which is the safest way to store user passwords?",
            options: ["Encrypt them with AES and keep the key in the repo","Hash with SHA-256","Hash with bcrypt or Argon2 using a per-user salt","Base64 encode them"],
            answer: 2,
            explanation: "Slow, salted password hashes resist brute force. Encoding and fast hashes are not adequate.",
            topic: "Password hashing",
          },
          {
            id: "backend-m3-q2",
            q: "What is the main drawback of stateless JWT access tokens?",
            options: ["They are hard to revoke before expiry","They cannot carry a user ID","They require cookies","They only work with SQL databases"],
            answer: 0,
            explanation: "The server does not look anything up, so a stolen token stays valid until it expires unless you add a deny list.",
            topic: "JWT vs sessions",
          },
          {
            id: "backend-m3-q3",
            q: "Which line prevents SQL injection?",
            options: ["db.query(\"SELECT * FROM users WHERE id = \" + id)","db.query(\"SELECT * FROM users WHERE id = $1\", [id])","db.query(`SELECT * FROM users WHERE id = ${id}`)","db.query(\"SELECT * FROM users WHERE id = \" + id.trim())"],
            answer: 1,
            explanation: "Placeholders send values separately from the SQL text, so input cannot change the query structure.",
            topic: "SQL injection",
          },
          {
            id: "backend-m3-q4",
            q: "Why export an Express app without calling listen() in the same module?",
            options: ["So tests can import the app and call it without opening a port","listen() is deprecated","Because Express cannot serve HTTPS","To enable CORS"],
            answer: 0,
            explanation: "Separating app creation from server start lets Supertest drive the app directly and run tests in parallel.",
            topic: "API testing",
          },
        ],
      },
    ],
    resources: [
      { title: "Node.js Learn", url: "https://nodejs.org/en/learn", provider: "OpenJS Foundation", note: "Official introduction to Node.js runtime concepts, modules and the event loop." },
      { title: "Express routing guide", url: "https://expressjs.com/en/guide/routing.html", provider: "Express.js", note: "Authoritative reference for routes, routers and handlers." },
      { title: "MDN: HTTP overview", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview", provider: "MDN Web Docs", note: "Clear explanation of HTTP messages, methods and status codes." },
    ],
  },

  /* ======================= SQL ======================= */
  {
    id: "c-sql",
    title: "SQL for Developers & Analysts",
    track: "Data",
    level: "Beginner",
    skills: ["SQL", "Databases", "PostgreSQL"],
    summary:
      "Learn to ask questions of relational data: filter and sort rows, summarise with aggregates, combine tables with joins, structure complex queries with CTEs, and understand when indexes help.",
    objectives: [
      "Write SELECT queries with WHERE, ORDER BY and LIMIT",
      "Summarise data with aggregate functions, GROUP BY and HAVING",
      "Choose the correct JOIN type and avoid accidental row multiplication",
      "Use subqueries and CTEs to break a problem into readable steps",
      "Apply basic window functions and explain what an index does",
    ],
    hours: 5,
    modules: [
      {
        id: "sql-m1",
        title: "Querying a Single Table",
        summary: "Select, filter, sort and aggregate rows.",
        lessons: [
          {
            id: "sql-m1-l1",
            title: "SELECT, WHERE and ORDER BY",
            minutes: 9,
            body: [
              "A relational database stores data in tables made of rows and columns. `SELECT` chooses columns, `FROM` names the table, `WHERE` filters rows and `ORDER BY` sorts the result. Always list the columns you need rather than using `SELECT *` in application code: it is faster, clearer and does not break when columns are added.",
              "`WHERE` supports comparison operators (`=`, `<>`, `<`, `>=`), `AND`, `OR`, `NOT`, `IN (...)`, `BETWEEN` and `LIKE` for pattern matching. Use parentheses when mixing `AND` and `OR`, because `AND` binds tighter and a missing bracket silently changes the meaning.",
              "`NULL` means unknown, not zero or empty. Any comparison with `NULL` using `=` yields unknown, so use `IS NULL` and `IS NOT NULL`. This catches many beginners out when a filter like `status <> 'closed'` unexpectedly drops rows with a `NULL` status.",
              "`ORDER BY` defaults to ascending; add `DESC` for descending, and sort by several columns by separating them with commas. Add `LIMIT` (or `FETCH FIRST n ROWS ONLY`) to return just the top rows. Without `ORDER BY`, the order of results is not guaranteed.",
            ],
            keyPoints: [
              "Select only the columns you need",
              "Use IS NULL, never = NULL",
              "Parenthesise mixed AND and OR conditions",
              "Row order is only guaranteed with ORDER BY",
            ],
            example: {
              lang: "sql",
              code: `SELECT name, department, salary
FROM employees
WHERE department IN ('Engineering', 'Data')
  AND salary >= 60000
  AND manager_id IS NOT NULL
ORDER BY salary DESC, name ASC
LIMIT 5;`,
              caption: "The five highest-paid non-top-level employees in two departments.",
            },
            exercise: {
              prompt: "From a table orders(id, customer_id, total, status), list the 10 most recent-looking largest orders: id and total for orders whose status is not 'cancelled', biggest total first.",
              hint: "Remember a status of NULL would be excluded by <> unless you handle it.",
              solution: "SELECT id, total\nFROM orders\nWHERE status <> 'cancelled' OR status IS NULL\nORDER BY total DESC\nLIMIT 10;",
            },
          },
          {
            id: "sql-m1-l2",
            title: "Aggregation, GROUP BY and HAVING",
            minutes: 11,
            body: [
              "Aggregate functions collapse many rows into one value: `COUNT`, `SUM`, `AVG`, `MIN` and `MAX`. `COUNT(*)` counts rows while `COUNT(column)` counts non-null values, and `COUNT(DISTINCT column)` counts unique ones. Most aggregates ignore `NULL`.",
              "`GROUP BY` splits rows into groups and applies the aggregates to each group. Every selected column must either be in the `GROUP BY` or be wrapped in an aggregate; otherwise the database cannot know which value to show.",
              "`WHERE` filters rows before grouping, while `HAVING` filters groups after aggregation. To keep only departments with more than five people use `HAVING COUNT(*) > 5`. Put row-level conditions in `WHERE` because filtering early is cheaper than aggregating everything first.",
              "The logical order of evaluation is `FROM`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `ORDER BY`, `LIMIT`. This explains why you cannot use a `SELECT` alias inside `WHERE` in standard SQL, and why `HAVING` can use aggregates and `WHERE` cannot.",
            ],
            keyPoints: [
              "COUNT(*) counts rows; COUNT(col) skips NULLs",
              "Non-aggregated selected columns must appear in GROUP BY",
              "WHERE filters rows, HAVING filters groups",
              "Logical order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY",
            ],
            example: {
              lang: "sql",
              code: `SELECT department,
       COUNT(*)      AS headcount,
       ROUND(AVG(salary), 0) AS avg_salary
FROM employees
WHERE active = TRUE
GROUP BY department
HAVING COUNT(*) >= 5
ORDER BY avg_salary DESC;`,
              caption: "Average salary for active staff, only for departments with five or more people.",
            },
          },
        ],
        quiz: [
          {
            id: "sql-m1-q1",
            q: "A table has 10 rows and 3 of them have NULL in the column phone. What does COUNT(phone) return?",
            options: ["10","3","7","13"],
            answer: 2,
            explanation: "COUNT(column) ignores NULL values, so 10 minus 3 equals 7. COUNT(*) would return 10.",
            topic: "NULL handling",
          },
          {
            id: "sql-m1-q2",
            q: "Which clause can filter on COUNT(*) > 5?",
            options: ["WHERE","FROM","ORDER BY only","HAVING"],
            answer: 3,
            explanation: "HAVING runs after grouping, so it can use aggregate results. WHERE runs before grouping.",
            topic: "HAVING vs WHERE",
          },
          {
            id: "sql-m1-q3",
            q: "How do you correctly find rows where manager_id is missing?",
            options: ["WHERE manager_id = NULL","WHERE manager_id IS NULL","WHERE manager_id = ''","WHERE manager_id == NULL"],
            answer: 1,
            explanation: "Comparisons with NULL using = evaluate to unknown. IS NULL is the correct test.",
            topic: "NULL handling",
          },
          {
            id: "sql-m1-q4",
            q: "SELECT department, name, COUNT(*) FROM employees GROUP BY department; fails in standard SQL because...",
            options: ["COUNT cannot be used with GROUP BY","GROUP BY needs ORDER BY","department must be quoted","name is neither grouped nor aggregated"],
            answer: 3,
            explanation: "Each output column must be a grouped column or an aggregate; name has many values per department.",
            topic: "GROUP BY",
          },
        ],
      },
      {
        id: "sql-m2",
        title: "Combining Tables",
        summary: "Joins, subqueries and common table expressions.",
        lessons: [
          {
            id: "sql-m2-l1",
            title: "JOINs",
            minutes: 12,
            body: [
              "Relational design splits data across tables linked by keys: an `orders` table holds a `customer_id` that refers to `customers.id`. A `JOIN` recombines them on demand. The join condition goes in `ON`, usually matching a foreign key to a primary key.",
              "`INNER JOIN` keeps only rows with a match on both sides. `LEFT JOIN` keeps every row from the left table and fills the right side with `NULL` when there is no match, which is how you find customers with no orders. `RIGHT JOIN` is the mirror image and `FULL OUTER JOIN` keeps unmatched rows from both sides.",
              "Joining one-to-many relationships multiplies rows: a customer with three orders appears three times. If you then `SUM` a customer-level value, it is counted three times. Aggregate before joining, or aggregate at the correct level, when this matters.",
              "Use table aliases and qualify column names (`c.name`, `o.total`) to avoid ambiguity. One subtle trap is putting a filter on the right table of a `LEFT JOIN` in `WHERE`: it turns the join back into an inner join, because `NULL` rows fail the condition. Put it in the `ON` clause instead.",
            ],
            keyPoints: [
              "INNER keeps matches only; LEFT keeps all left rows",
              "Anti-join: LEFT JOIN then WHERE right.key IS NULL",
              "One-to-many joins duplicate the one side's values",
              "Filter the right table of a LEFT JOIN in ON, not WHERE",
            ],
            example: {
              lang: "sql",
              code: `-- Customers who have never ordered
SELECT c.id, c.name
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
WHERE o.id IS NULL;

-- Revenue per customer
SELECT c.name, SUM(o.total) AS revenue
FROM customers c
JOIN orders o ON o.customer_id = c.id
GROUP BY c.name;`,
              caption: "An anti-join and an aggregated inner join.",
            },
            exercise: {
              prompt: "Given students(id, name) and enrollments(student_id, course_id), list every student with the number of courses they are enrolled in, including students with zero.",
              hint: "You need all students, so start with a LEFT JOIN, and count a column from the enrollments side.",
              solution: "SELECT s.name, COUNT(e.course_id) AS courses\nFROM students s\nLEFT JOIN enrollments e ON e.student_id = s.id\nGROUP BY s.id, s.name;",
            },
          },
          {
            id: "sql-m2-l2",
            title: "Subqueries and CTEs",
            minutes: 11,
            body: [
              "A subquery is a query nested inside another. A scalar subquery returns one value (`salary > (SELECT AVG(salary) FROM employees)`), an `IN` subquery returns a list, and an `EXISTS` subquery returns true if any row matches. `EXISTS` is often the clearest way to ask whether related rows exist and stops at the first match.",
              "Subqueries can also appear in `FROM` as a derived table. When there are several layers, readability collapses quickly. A Common Table Expression (CTE), written with `WITH name AS (...)`, lets you name each step and read the query top to bottom, like a short program.",
              "CTEs can chain: later ones can refer to earlier ones. Many databases also support recursive CTEs for hierarchies such as organisation charts. In modern PostgreSQL, non-recursive CTEs are generally optimised like subqueries, so choose them for clarity rather than as a performance trick.",
              "A good habit when solving a hard reporting question is to write it in stages: first a CTE that gets the right rows, then one that aggregates, then the final select. Check the row count at each stage so a wrong join is caught early.",
            ],
            keyPoints: [
              "Scalar, IN and EXISTS subqueries answer different questions",
              "EXISTS short-circuits on the first match",
              "CTEs name intermediate steps and improve readability",
              "Build complex queries in stages and sanity-check counts",
            ],
            example: {
              lang: "sql",
              code: `WITH dept_avg AS (
  SELECT department, AVG(salary) AS avg_salary
  FROM employees
  GROUP BY department
)
SELECT e.name, e.department, e.salary
FROM employees e
JOIN dept_avg d ON d.department = e.department
WHERE e.salary > d.avg_salary
ORDER BY e.department, e.salary DESC;`,
              caption: "Employees earning more than their own department average.",
            },
          },
        ],
        quiz: [
          {
            id: "sql-m2-q1",
            q: "Which query finds customers who have no orders?",
            options: ["customers LEFT JOIN orders ... WHERE orders.id IS NULL","customers INNER JOIN orders WHERE orders.id IS NULL","customers RIGHT JOIN orders ... WHERE customers.id IS NOT NULL","SELECT customers.* WHERE orders = 0"],
            answer: 0,
            explanation: "A LEFT JOIN keeps all customers, and unmatched ones have NULL order columns.",
            topic: "Joins",
          },
          {
            id: "sql-m2-q2",
            q: "A customer has 3 orders. After joining customers to orders, a customer-level column such as credit_limit is SUMmed. What happens?",
            options: ["It is counted once","The query errors","It is counted three times","It becomes NULL"],
            answer: 2,
            explanation: "A one-to-many join repeats the customer row once per order, inflating sums of customer-level values.",
            topic: "Join row multiplication",
          },
          {
            id: "sql-m2-q3",
            q: "What is the main benefit of a CTE over deeply nested subqueries?",
            options: ["It always runs faster","It allows naming steps so the query reads top to bottom","It permanently stores data","It removes the need for joins"],
            answer: 1,
            explanation: "CTEs mainly improve readability and maintainability; performance is usually equivalent.",
            topic: "CTEs",
          },
          {
            id: "sql-m2-q4",
            q: "You LEFT JOIN orders and add WHERE o.status = 'paid'. What is the unintended effect?",
            options: ["Nothing","Duplicate customers are removed","The status column is renamed","Customers without orders disappear, acting like an inner join"],
            answer: 3,
            explanation: "Unmatched rows have NULL status, which fails the WHERE test. Move the condition into ON to keep them.",
            topic: "Joins",
          },
        ],
      },
      {
        id: "sql-m3",
        title: "Analytics and Performance Basics",
        summary: "Window functions and the idea behind indexes.",
        lessons: [
          {
            id: "sql-m3-l1",
            title: "Window functions: an introduction",
            minutes: 12,
            body: [
              "A window function computes a value across a set of related rows without collapsing them into one row, which is the difference from `GROUP BY`. You write the function followed by `OVER (...)`. Inside `OVER`, `PARTITION BY` defines the groups and `ORDER BY` defines the order within each group.",
              "Ranking functions are the most common starting point. `ROW_NUMBER()` gives unique sequential numbers, `RANK()` gives ties the same rank and leaves gaps, and `DENSE_RANK()` gives ties the same rank without gaps. They answer questions such as the top three products per category.",
              "Aggregates also work as window functions: `SUM(amount) OVER (PARTITION BY customer_id ORDER BY order_date)` produces a running total. `LAG()` and `LEAD()` look at the previous or next row, perfect for day-over-day change.",
              "Window functions are evaluated after `WHERE`, `GROUP BY` and `HAVING`, so you cannot filter on them directly. Wrap the query in a CTE or subquery and filter in the outer query, for example `WHERE rn <= 3`.",
            ],
            keyPoints: [
              "Window functions keep every row, unlike GROUP BY",
              "PARTITION BY defines groups; ORDER BY defines sequence",
              "ROW_NUMBER, RANK and DENSE_RANK handle ties differently",
              "Filter on a window result in an outer query or CTE",
            ],
            example: {
              lang: "sql",
              code: `WITH ranked AS (
  SELECT product, category, revenue,
         ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC) AS rn
  FROM product_sales
)
SELECT category, product, revenue
FROM ranked
WHERE rn <= 3;`,
              caption: "Top three products by revenue within each category.",
            },
            exercise: {
              prompt: "Given daily_sales(day, amount), write a query that returns each day, its amount, and the change from the previous day.",
              hint: "LAG(amount) OVER (ORDER BY day) gives the previous row's amount.",
              solution: "SELECT day, amount,\n       amount - LAG(amount) OVER (ORDER BY day) AS change\nFROM daily_sales\nORDER BY day;",
            },
          },
          {
            id: "sql-m3-l2",
            title: "Indexes: the basics",
            minutes: 9,
            body: [
              "Without an index, finding rows that match a condition means reading the whole table (a sequential scan). An index is a separate sorted structure, usually a B-tree, that lets the database jump to matching rows quickly, much like the index of a book. Primary keys and unique constraints are indexed automatically in most databases.",
              "Index the columns you filter, join and sort on frequently, such as foreign keys. A composite index on `(customer_id, created_at)` helps queries that filter by customer and then order by date, and column order matters: it serves queries on a leftmost prefix of its columns.",
              "Indexes are not free. Every insert, update and delete must also maintain them, and they consume disk space. Over-indexing slows writes. Low-selectivity columns such as a boolean flag rarely benefit because the planner may prefer scanning anyway.",
              "Use `EXPLAIN` (or `EXPLAIN ANALYZE` in PostgreSQL) to see the plan the database chose and whether it used your index. Wrapping an indexed column in a function, as in `WHERE LOWER(email) = 'a@b.com'`, usually prevents the plain index from being used unless you create an expression index.",
            ],
            keyPoints: [
              "Indexes speed up reads by avoiding full table scans",
              "Composite index order matters (leftmost prefix rule)",
              "Indexes cost write speed and storage",
              "Use EXPLAIN to verify what the planner actually does",
            ],
            example: {
              lang: "sql",
              code: `CREATE INDEX idx_orders_customer_date
  ON orders (customer_id, created_at);

EXPLAIN
SELECT id, total
FROM orders
WHERE customer_id = 42
ORDER BY created_at DESC
LIMIT 10;`,
              caption: "A composite index that fits a common lookup, and a plan check.",
            },
          },
        ],
        quiz: [
          {
            id: "sql-m3-q1",
            q: "What is the key difference between a window function and GROUP BY?",
            options: ["Window functions are slower","GROUP BY cannot use SUM","Window functions keep every input row while computing across a set","Window functions need no OVER clause"],
            answer: 2,
            explanation: "GROUP BY collapses rows into one per group; window functions add computed values alongside every row.",
            topic: "Window functions",
          },
          {
            id: "sql-m3-q2",
            q: "Two products tie for the highest revenue. Which function gives both rank 1 and the next product rank 2?",
            options: ["DENSE_RANK","RANK","ROW_NUMBER","LAG"],
            answer: 0,
            explanation: "DENSE_RANK assigns ties the same rank without gaps; RANK would give the next product rank 3.",
            topic: "Ranking functions",
          },
          {
            id: "sql-m3-q3",
            q: "Which is a real downside of adding many indexes to a table?",
            options: ["SELECT results become incorrect","Inserts and updates become slower","Primary keys stop working","Joins are no longer allowed"],
            answer: 1,
            explanation: "Each write must update every relevant index, so heavy indexing trades write speed and space for read speed.",
            topic: "Indexes",
          },
          {
            id: "sql-m3-q4",
            q: "With an index on (customer_id, created_at), which filter can use it most effectively?",
            options: ["WHERE customer_id = 42","WHERE created_at > '2025-01-01' only","WHERE LOWER(customer_id) = '42'","WHERE total > 100"],
            answer: 0,
            explanation: "A composite index serves leftmost-prefix queries. Filtering on customer_id uses the first column.",
            topic: "Indexes",
          },
        ],
      },
    ],
    resources: [
      { title: "SQLBolt: Learn SQL with simple interactive exercises", url: "https://sqlbolt.com/", provider: "SQLBolt", note: "Short browser-based lessons that you can practise on straight away." },
      { title: "PostgreSQL Tutorial (official docs)", url: "https://www.postgresql.org/docs/current/tutorial.html", provider: "PostgreSQL Global Development Group", note: "Accurate reference for joins, aggregates, window functions and transactions." },
      { title: "SQL Tutorial", url: "https://www.sqlitetutorial.net/", provider: "SQLite Tutorial", note: "Free, example-driven walkthrough that runs on a tiny local database." },
    ],
  },

  /* ======================= DSA ======================= */
  {
    id: "c-dsa",
    title: "Data Structures & Algorithms",
    track: "CS Fundamentals",
    level: "Intermediate",
    skills: ["Data Structures", "Algorithms"],
    summary:
      "The core toolkit for coding interviews and everyday engineering: Big-O analysis, hashing, two pointers, stacks and queues, trees and graphs, recursion, sorting, binary search and an introduction to dynamic programming.",
    objectives: [
      "Analyse time and space complexity using Big-O",
      "Use hash maps, two pointers and sliding windows to remove nested loops",
      "Apply stacks and queues, and traverse trees and graphs with DFS and BFS",
      "Write recursive solutions with a clear base case",
      "Implement binary search and recognise overlapping subproblems for dynamic programming",
    ],
    hours: 7,
    modules: [
      {
        id: "dsa-m1",
        title: "Complexity, Arrays and Hashing",
        summary: "Measure cost and use the most common speed-up techniques.",
        lessons: [
          {
            id: "dsa-m1-l1",
            title: "Big-O and thinking about cost",
            minutes: 10,
            body: [
              "Big-O notation describes how the running time or memory of an algorithm grows with input size `n`, ignoring constants and lower-order terms. It answers the question: what happens when the input becomes 1000 times bigger? An algorithm doing `3n + 10` steps is `O(n)`, and one doing `n*n/2` steps is `O(n^2)`.",
              "Common classes, from fastest to slowest growth, are `O(1)` constant, `O(log n)` logarithmic (halving the problem each step), `O(n)` linear, `O(n log n)` (efficient sorting), `O(n^2)` quadratic (nested loops over the input) and `O(2^n)` exponential (trying all subsets). For `n = 10^5`, `O(n^2)` means ten billion operations, which is too slow, while `O(n log n)` is comfortable.",
              "Count loops carefully. Two sequential loops are `O(n + n) = O(n)`, but a loop nested inside another is `O(n^2)`. Operations hidden inside a loop count too: calling `array.includes(x)` or `string.slice()` inside a loop is itself `O(n)`, making the whole thing quadratic.",
              "Space complexity measures extra memory. Often you can trade space for time, for example storing seen values in a hash set to avoid a second loop. Interviewers usually want you to state both the time and space cost, and say whether you mean the average or worst case.",
            ],
            keyPoints: [
              "Big-O describes growth rate, ignoring constants and smaller terms",
              "Nested loops over the input usually mean O(n^2)",
              "Hidden O(n) calls inside loops multiply the cost",
              "Space can often be traded for time",
            ],
            example: {
              lang: "javascript",
              code: `// O(n^2): checks every pair
function hasDuplicateSlow(a) {
  for (let i = 0; i < a.length; i++)
    for (let j = i + 1; j < a.length; j++)
      if (a[i] === a[j]) return true;
  return false;
}

// O(n) time, O(n) space
function hasDuplicate(a) {
  const seen = new Set();
  for (const x of a) {
    if (seen.has(x)) return true;
    seen.add(x);
  }
  return false;
}`,
              caption: "Trading O(n) extra space for a drop from quadratic to linear time.",
            },
            exercise: {
              prompt: "What is the time complexity of: for each of n items, call arr.indexOf(item) on the same array of n items?",
              hint: "indexOf scans the array.",
              solution: "O(n^2). Each indexOf call is O(n) in the worst case and it runs n times. Using a Map from value to index brings it to O(n).",
            },
          },
          {
            id: "dsa-m1-l2",
            title: "Hash maps, two pointers and sliding windows",
            minutes: 13,
            body: [
              "A hash map (`Map` in JavaScript, `dict` in Python) stores key-value pairs with average `O(1)` insert and lookup. It is the most useful tool for removing a nested loop. Classic example: in Two Sum, for each number you look up whether `target - x` was seen earlier instead of scanning the rest of the array.",
              "Two pointers work on sorted data or when you are scanning from both ends. To find a pair summing to a target in a sorted array, start with pointers at both ends: if the sum is too small move the left pointer right, if too large move the right pointer left. This is `O(n)` with `O(1)` extra space.",
              "A sliding window maintains a contiguous range `[left, right]` and updates a running value as the window moves, rather than recomputing from scratch. For the longest substring without repeating characters, expand `right`, and when a duplicate appears shrink from `left` until the window is valid again. Each index enters and leaves the window at most once, so it is `O(n)`.",
              "Recognise the signals. Questions that ask for a pair, count, frequency or whether something was seen suggest a hash map. Sorted input or a palindrome check suggests two pointers. Words like longest, shortest or maximum sum of a contiguous subarray suggest a sliding window.",
            ],
            keyPoints: [
              "Hash maps give average O(1) lookup and turn pair searches into one pass",
              "Two pointers need sorted data or two-ended scanning",
              "Sliding windows handle contiguous subarray and substring problems in O(n)",
              "Each element should enter and leave the window only once",
            ],
            example: {
              lang: "javascript",
              code: `function twoSum(nums, target) {
  const idx = new Map();            // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (idx.has(need)) return [idx.get(need), i];
    idx.set(nums[i], i);
  }
  return null;
}

function longestUnique(s) {
  const last = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    if (last.has(s[right]) && last.get(s[right]) >= left) left = last.get(s[right]) + 1;
    last.set(s[right], right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
              caption: "Two Sum with a hash map, and the longest substring without repeats with a window.",
            },
            exercise: {
              prompt: "Given a sorted array and a target, return true if any two different elements sum to the target, in O(n) time and O(1) space.",
              hint: "Use one pointer at each end and move based on the sum.",
              solution: "function hasPair(a, t) {\n  let l = 0, r = a.length - 1;\n  while (l < r) {\n    const s = a[l] + a[r];\n    if (s === t) return true;\n    if (s < t) l++; else r--;\n  }\n  return false;\n}",
            },
          },
        ],
        quiz: [
          {
            id: "dsa-m1-q1",
            q: "What is the time complexity of binary search on a sorted array of n items?",
            options: ["O(1)","O(n)","O(log n)","O(n log n)"],
            answer: 2,
            explanation: "Each step halves the search range, so about log2(n) steps are needed.",
            topic: "Big-O",
          },
          {
            id: "dsa-m1-q2",
            q: "Which technique best fits: find the longest contiguous subarray with sum at most K (positive numbers)?",
            options: ["Recursion with no base case","Binary tree traversal","Bubble sort","Sliding window"],
            answer: 3,
            explanation: "Contiguous range plus a monotone constraint is the classic sliding window pattern.",
            topic: "Sliding window",
          },
          {
            id: "dsa-m1-q3",
            q: "Why is calling arr.includes(x) inside a for loop over arr usually a problem?",
            options: ["includes does not exist","It makes the algorithm O(n^2)","It mutates the array","It reduces space usage"],
            answer: 1,
            explanation: "includes scans the array, so it is O(n) per call and O(n^2) in total. A Set gives O(1) lookups.",
            topic: "Hidden complexity",
          },
          {
            id: "dsa-m1-q4",
            q: "In Two Sum with a hash map, what is the time and space complexity?",
            options: ["O(n^2) time, O(1) space","O(n log n) time, O(n^2) space","O(log n) time, O(1) space","O(n) time, O(n) space"],
            answer: 3,
            explanation: "One pass with constant-time lookups, storing up to n values in the map.",
            topic: "Hashing",
          },
        ],
      },
      {
        id: "dsa-m2",
        title: "Stacks, Queues, Trees and Graphs",
        summary: "Linear and non-linear structures and how to traverse them.",
        lessons: [
          {
            id: "dsa-m2-l1",
            title: "Stacks and queues",
            minutes: 9,
            body: [
              "A stack is last-in, first-out (LIFO): you push to the top and pop from the top. A queue is first-in, first-out (FIFO): you enqueue at the back and dequeue from the front. Both are usually implemented on top of an array or linked list, and their core operations are `O(1)`.",
              "Stacks appear whenever you need to remember something to come back to later: undo history, the function call stack, and matching brackets. For balanced parentheses, push each opening bracket and, on a closing one, pop and check it matches. The string is valid if the stack is empty at the end.",
              "Queues model fairness and ordering: task schedulers, message processing and breadth-first search. In JavaScript, `array.shift()` is `O(n)` on large arrays, so for performance-sensitive code use an index pointer or a linked list as the queue.",
              "A monotonic stack, which keeps its contents in increasing or decreasing order, solves problems such as the next greater element in `O(n)`. Each element is pushed and popped at most once, which is why the total is linear despite the inner loop.",
            ],
            keyPoints: [
              "Stack is LIFO; queue is FIFO; core operations are O(1)",
              "Stacks fit nesting and backtracking problems such as bracket matching",
              "Queues drive scheduling and BFS",
              "Monotonic stacks solve next-greater problems in O(n)",
            ],
            example: {
              lang: "javascript",
              code: `function isBalanced(s) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const ch of s) {
    if ("([{".includes(ch)) stack.push(ch);
    else if (ch in pairs) {
      if (stack.pop() !== pairs[ch]) return false;
    }
  }
  return stack.length === 0;
}`,
              caption: "Bracket matching with a stack in O(n).",
            },
          },
          {
            id: "dsa-m2-l2",
            title: "Trees, graphs, DFS and BFS",
            minutes: 15,
            body: [
              "A tree is a connected structure with no cycles: each node has children, and a binary tree has at most two. In a binary search tree (BST), everything in the left subtree is smaller than the node and everything in the right is larger, so lookup is `O(h)` where `h` is the height, which is `O(log n)` if the tree is balanced.",
              "A graph is a set of nodes (vertices) connected by edges, which may be directed or weighted. Store it as an adjacency list, a map from each node to its neighbours, which uses `O(V + E)` memory. An adjacency matrix uses `O(V^2)` and is only worthwhile for dense graphs.",
              "Depth-first search (DFS) goes as deep as possible before backtracking, implemented with recursion or an explicit stack. It suits exploring all paths, detecting cycles, and tree problems such as computing height. Breadth-first search (BFS) explores level by level using a queue, so on an unweighted graph it finds the shortest path in number of edges.",
              "Both traversals run in `O(V + E)`. In a graph, always track visited nodes, otherwise cycles cause infinite loops. For trees there is no cycle, so you only need to avoid going back to the parent. Practise recognising grid problems such as counting islands, which are really graph traversals where neighbours are the four adjacent cells.",
            ],
            keyPoints: [
              "A BST gives O(log n) lookup only when balanced",
              "Adjacency lists use O(V + E) memory",
              "BFS finds shortest paths in unweighted graphs",
              "Track visited nodes in graphs to avoid infinite loops",
            ],
            example: {
              lang: "javascript",
              code: `function bfsShortest(graph, start, goal) {
  const queue = [[start, 0]];
  const visited = new Set([start]);
  for (let i = 0; i < queue.length; i++) {
    const [node, dist] = queue[i];
    if (node === goal) return dist;
    for (const next of graph[node] ?? []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push([next, dist + 1]);
      }
    }
  }
  return -1;
}

function height(node) {           // DFS on a binary tree
  return node ? 1 + Math.max(height(node.left), height(node.right)) : 0;
}`,
              caption: "Shortest path in an unweighted graph by BFS, and tree height by DFS.",
            },
            exercise: {
              prompt: "Which traversal would you use to find the fewest hops between two users in a social network, and why?",
              hint: "Think about which traversal explores nearest nodes first.",
              solution: "BFS. It visits nodes in increasing distance from the start, so the first time it reaches the target it has used the minimum number of edges. Track visited users to avoid cycles.",
            },
          },
        ],
        quiz: [
          {
            id: "dsa-m2-q1",
            q: "Which structure naturally supports checking balanced brackets?",
            options: ["Stack","Queue","Hash set","Binary heap"],
            answer: 0,
            explanation: "The most recent unmatched opening bracket must be closed first, which is LIFO behaviour.",
            topic: "Stacks",
          },
          {
            id: "dsa-m2-q2",
            q: "BFS on an unweighted graph is guaranteed to find...",
            options: ["The longest path","Any path, but not the shortest","The shortest path by number of edges","A minimum spanning tree"],
            answer: 2,
            explanation: "BFS explores in layers of increasing distance from the source.",
            topic: "BFS",
          },
          {
            id: "dsa-m2-q3",
            q: "What is the time complexity of DFS or BFS on a graph stored as an adjacency list?",
            options: ["O(V)","O(V + E)","O(E)","O(V * E)"],
            answer: 1,
            explanation: "Each vertex is processed once and each edge is examined a constant number of times.",
            topic: "Graph traversal",
          },
          {
            id: "dsa-m2-q4",
            q: "Why must a graph traversal keep a visited set?",
            options: ["To sort the nodes","Because queues require it","To reduce memory usage","To prevent infinite loops in cyclic graphs and repeated work"],
            answer: 3,
            explanation: "Without it a cycle can be traversed forever and nodes can be processed many times.",
            topic: "Graph traversal",
          },
        ],
      },
      {
        id: "dsa-m3",
        title: "Recursion, Sorting, Searching and DP",
        summary: "Problem-solving techniques that combine the earlier tools.",
        lessons: [
          {
            id: "dsa-m3-l1",
            title: "Recursion, sorting and binary search",
            minutes: 13,
            body: [
              "A recursive function solves a problem by calling itself on a smaller version of the same problem. Every recursion needs a base case that stops it and a recursive step that moves toward that base case. Missing the base case causes a stack overflow, since each call consumes stack memory. Depth also costs space: recursion that goes `n` deep uses `O(n)` stack.",
              "Efficient sorting algorithms use divide and conquer. Merge sort splits the array in half, sorts each half recursively and merges the two sorted halves, giving `O(n log n)` time in all cases and `O(n)` extra space. Quick sort partitions around a pivot and is `O(n log n)` on average but `O(n^2)` in the worst case. Simple sorts like bubble and insertion sort are `O(n^2)`, though insertion sort is fast on nearly sorted data.",
              "In practice use your language's built-in sort, but know how it behaves. JavaScript's `Array.prototype.sort` converts elements to strings by default, so `[10, 9, 1].sort()` gives `[1, 10, 9]`; always pass a comparator `(a, b) => a - b` for numbers.",
              "Binary search finds an item in a sorted array in `O(log n)` by comparing with the middle and discarding half. The tricky part is boundaries: keep a clear invariant such as the answer lies in `[lo, hi]`, compute `mid = lo + Math.floor((hi - lo) / 2)`, and make sure each iteration shrinks the range. The same idea works on any monotonic condition, such as the smallest capacity that satisfies a requirement.",
            ],
            keyPoints: [
              "Recursion needs a base case and progress toward it",
              "Merge sort is O(n log n) always; quick sort is O(n log n) on average",
              "Pass a numeric comparator to JavaScript's sort",
              "Binary search needs sorted data or a monotonic condition",
            ],
            example: {
              lang: "javascript",
              code: `function binarySearch(a, target) {
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (a[mid] === target) return mid;
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

function mergeSorted(x, y) {
  const out = [];
  let i = 0, j = 0;
  while (i < x.length && j < y.length) out.push(x[i] <= y[j] ? x[i++] : y[j++]);
  return out.concat(x.slice(i), y.slice(j));
}`,
              caption: "Iterative binary search and the merge step of merge sort.",
            },
            exercise: {
              prompt: "Write a recursive function sumDigits(n) for a non-negative integer, such as sumDigits(493) = 16.",
              hint: "Base case: n < 10. Otherwise add the last digit to the sum of the rest.",
              solution: "function sumDigits(n) {\n  if (n < 10) return n;\n  return (n % 10) + sumDigits(Math.floor(n / 10));\n}",
            },
          },
          {
            id: "dsa-m3-l2",
            title: "Introduction to dynamic programming",
            minutes: 14,
            body: [
              "Dynamic programming (DP) applies when a problem has overlapping subproblems, meaning the same smaller question is solved repeatedly, and optimal substructure, meaning the best answer is built from the best answers to smaller pieces. The naive recursive Fibonacci recomputes `fib(2)` exponentially many times; storing results turns `O(2^n)` into `O(n)`.",
              "There are two styles. Top-down (memoisation) keeps the recursive structure and adds a cache keyed by the arguments. Bottom-up (tabulation) fills a table from the smallest subproblems upward, which avoids recursion depth limits and often allows a space optimisation, such as keeping only the last two values.",
              "A repeatable method helps. First define the state: what do the parameters of the subproblem mean, for example `dp[i]` is the best answer using the first `i` items. Then write the transition from smaller states, set the base cases, and decide the order of computation. In the coin change problem, `dp[a]` is the minimum coins for amount `a` and `dp[a] = 1 + min(dp[a - c])` over coins `c`.",
              "Not everything needs DP. If a greedy choice is provably safe, as in interval scheduling by earliest finish time, greedy is simpler and faster. Reach for DP when choices interact and you are asked for a count, a minimum or a maximum over many combinations.",
            ],
            keyPoints: [
              "DP needs overlapping subproblems and optimal substructure",
              "Memoisation is top-down; tabulation is bottom-up",
              "Define the state, transition and base cases explicitly",
              "Use greedy instead when a safe local choice exists",
            ],
            example: {
              lang: "javascript",
              code: `function coinChange(coins, amount) {
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
              caption: "Minimum coins for an amount; O(amount * coins) time, O(amount) space.",
            },
          },
        ],
        quiz: [
          {
            id: "dsa-m3-q1",
            q: "What does [10, 9, 1].sort() return in JavaScript with no comparator?",
            options: ["[1, 9, 10]","[10, 9, 1]","[1, 10, 9]","It throws an error"],
            answer: 2,
            explanation: "The default sort compares elements as strings, so \"1\" < \"10\" < \"9\".",
            topic: "Sorting",
          },
          {
            id: "dsa-m3-q2",
            q: "Which sorting algorithm guarantees O(n log n) time in the worst case?",
            options: ["Merge sort","Quick sort with a bad pivot","Bubble sort","Insertion sort"],
            answer: 0,
            explanation: "Merge sort always splits evenly, giving O(n log n) at the cost of O(n) extra space.",
            topic: "Sorting",
          },
          {
            id: "dsa-m3-q3",
            q: "What makes memoisation speed up naive recursive Fibonacci?",
            options: ["It removes the base case","It avoids recomputing overlapping subproblems","It sorts the results","It uses less stack for every call"],
            answer: 1,
            explanation: "Caching fib(k) results means each value is computed once, giving linear time.",
            topic: "Dynamic programming",
          },
          {
            id: "dsa-m3-q4",
            q: "A recursive function has no base case. What happens when it is called?",
            options: ["It runs until the call stack overflows","It returns undefined","It is optimised into a loop","It runs in O(1)"],
            answer: 0,
            explanation: "Each call adds a stack frame, so unbounded recursion ends in a stack overflow error.",
            topic: "Recursion",
          },
        ],
      },
    ],
    resources: [
      { title: "CP-Algorithms", url: "https://cp-algorithms.com/", provider: "e-maxx / CP-Algorithms community", note: "Free, rigorous articles on algorithms and data structures with implementations." },
      { title: "Visualgo: visualising data structures and algorithms", url: "https://visualgo.net/", provider: "VisuAlgo (NUS)", note: "Animated step-through of sorting, trees, graphs and more; great for building intuition." },
      { title: "MDN: JavaScript data structures", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Data_structures", provider: "MDN Web Docs", note: "Reference for Map, Set and arrays, whose behaviour matters in interviews." },
    ],
  },

  /* ======================= SYSTEM DESIGN ======================= */
  {
    id: "c-system-design",
    title: "System Design Basics",
    track: "CS Fundamentals",
    level: "Intermediate",
    skills: ["System Design", "Caching", "Databases", "API Design"],
    summary:
      "A structured introduction to designing scalable systems: the client-server model, load balancing, caching, database choices, replication and sharding, message queues, and a full URL shortener walk-through.",
    objectives: [
      "Describe the request path from client to server to database",
      "Explain how load balancers and caches improve scale and latency",
      "Compare SQL and NoSQL stores and explain replication and sharding",
      "Use queues to decouple slow or bursty work",
      "Design a URL shortener step by step and justify the trade-offs",
    ],
    hours: 5,
    modules: [
      {
        id: "sd-m1",
        title: "Building Blocks: Clients, APIs and Load Balancing",
        summary: "The basic shape of a web system and how traffic is spread.",
        lessons: [
          {
            id: "sd-m1-l1",
            title: "Client-server architecture and APIs",
            minutes: 9,
            body: [
              "In the client-server model, clients (browsers, mobile apps, other services) send requests over a network and servers respond. A typical web system has a client, a DNS lookup that turns a name into an IP address, an application server running business logic, and a database holding persistent data. Static files such as images and scripts are best served from a CDN close to the user.",
              "The API is the contract between client and server. Design it around the operations clients need and keep it stable. Decide early whether the server keeps state between requests. Stateless servers, which keep no per-user data in memory and read session information from a token or a shared store, are far easier to scale because any server can handle any request.",
              "Two numbers frame most design discussions. Latency is the time one request takes, and throughput is how many requests per second the system handles. Capacity estimates help: 10 million daily users making 10 requests each is about 100 million requests a day, or roughly 1,150 per second on average, with peaks perhaps several times higher.",
              "Start every design by clarifying requirements: the core features, expected scale, read-to-write ratio, latency goals and what matters more, availability or consistency. A good design answer begins with questions, not boxes.",
            ],
            keyPoints: [
              "Typical path: client, DNS, (CDN), app server, database",
              "Stateless servers are easier to scale horizontally",
              "Latency is per-request time; throughput is requests per second",
              "Clarify requirements and estimate scale before drawing boxes",
            ],
            example: {
              lang: "text",
              code: `Back-of-envelope: 10M daily users, 10 requests each
requests/day  = 10,000,000 * 10          = 100,000,000
avg req/sec   = 100,000,000 / 86,400     ~ 1,160
peak (x3)                                ~ 3,500 req/sec
storage: 1 KB/record * 5M new records/day ~ 5 GB/day ~ 1.8 TB/year`,
              caption: "A quick capacity estimate used to size the system.",
            },
            exercise: {
              prompt: "A service gets 50 million requests per day. Estimate average and peak requests per second, assuming the peak is 4 times the average.",
              hint: "There are about 86,400 seconds in a day.",
              solution: "50,000,000 / 86,400 is about 580 requests per second on average, so the peak is about 2,300 per second.",
            },
          },
          {
            id: "sd-m1-l2",
            title: "Load balancing and horizontal scaling",
            minutes: 10,
            body: [
              "Vertical scaling means buying a bigger machine; horizontal scaling means running more machines. Vertical scaling is simple but has a hard ceiling and leaves a single point of failure. Horizontal scaling needs a way to spread traffic, which is the job of a load balancer.",
              "A load balancer sits in front of a pool of servers and forwards each request to one of them. Common strategies are round robin, least connections, and hashing on a key such as the client IP. It runs health checks and stops sending traffic to servers that fail, which gives you availability as well as capacity. Load balancers can work at layer 4 (TCP) or layer 7 (HTTP), where they can route by path or header and terminate TLS.",
              "Because any server might handle the next request, avoid sticky state. Keep sessions in a shared store such as Redis or use signed tokens. If you do need sticky sessions, you accept uneven load and lose users' state when that server dies.",
              "The load balancer itself must not become the single point of failure, so it is deployed redundantly, often with a managed cloud service. Autoscaling adds or removes servers based on metrics like CPU or request rate, so you pay for capacity only when you need it.",
            ],
            keyPoints: [
              "Horizontal scaling adds machines; vertical scaling enlarges one",
              "Load balancers distribute traffic and remove unhealthy servers",
              "Layer 7 balancing can route on path or headers",
              "Share session state or use tokens so servers stay stateless",
            ],
            example: {
              lang: "text",
              code: `            +--> app-1
client --> LB (health checks) --> app-2 --> cache / DB
            +--> app-3

round robin: 1,2,3,1,2,3 ...      least-conn: pick server with fewest open connections
if app-2 fails health check -> LB stops routing to it`,
              caption: "A load balancer in front of three stateless application servers.",
            },
          },
        ],
        quiz: [
          {
            id: "sd-m1-q1",
            q: "Why are stateless application servers easier to scale horizontally?",
            options: ["They use less CPU","They never need a database","Any server can handle any request","They avoid HTTP"],
            answer: 2,
            explanation: "With no per-user data held in memory, a load balancer can send a request to any instance.",
            topic: "Stateless services",
          },
          {
            id: "sd-m1-q2",
            q: "What is a key benefit of load balancer health checks?",
            options: ["They encrypt the database","They make requests stateless","They compress images","They stop routing traffic to failed servers"],
            answer: 3,
            explanation: "Health checks detect unavailable instances and remove them from rotation, improving availability.",
            topic: "Load balancing",
          },
          {
            id: "sd-m1-q3",
            q: "About 100 million requests arrive per day. What is the average rate?",
            options: ["About 12 per second","About 1,160 per second","About 120 per second","About 11,600 per second"],
            answer: 1,
            explanation: "100,000,000 divided by 86,400 seconds is roughly 1,157 requests per second on average.",
            topic: "Capacity estimation",
          },
          {
            id: "sd-m1-q4",
            q: "Which is a limit of vertical scaling?",
            options: ["It cannot run a database","It needs a message queue","It requires a CDN","There is a ceiling on machine size and a single point of failure"],
            answer: 3,
            explanation: "One machine can only grow so large, and if it fails the whole service is down.",
            topic: "Scaling",
          },
        ],
      },
      {
        id: "sd-m2",
        title: "Caching, Databases and Queues",
        summary: "Make reads fast, choose storage wisely, and absorb bursts.",
        lessons: [
          {
            id: "sd-m2-l1",
            title: "Caching strategies",
            minutes: 10,
            body: [
              "A cache stores copies of frequently read data in a faster layer, usually memory, so that most requests skip the slower source. Caches appear at many levels: the browser, a CDN, an in-process map, and a shared store such as Redis or Memcached in front of the database. Caching helps most when reads vastly outnumber writes and the same items are requested repeatedly.",
              "The most common pattern is cache-aside. The application checks the cache first; on a miss it reads the database, stores the result in the cache with a time-to-live (TTL) and returns it. On a write, the app updates the database and then deletes or updates the cached entry. Write-through writes to cache and database together, while write-back writes to the cache first and flushes later, which is faster but risks data loss.",
              "Caches have limited space, so they need an eviction policy; least recently used (LRU) is the usual default. The hard part is invalidation: stale data is served until the TTL expires or the entry is removed. Choose TTLs based on how stale the data may be, and add jitter so many keys do not all expire at once and cause a stampede of database queries.",
              "Measure the cache hit ratio. A 95 percent hit ratio means only one request in twenty reaches the database. Also remember that cached data is a copy, so never cache anything that must always be strongly consistent, such as an account balance used for a payment decision.",
            ],
            keyPoints: [
              "Cache-aside: check cache, on miss read DB and populate",
              "TTL and eviction (such as LRU) control staleness and size",
              "Invalidation is the hard part; add TTL jitter to avoid stampedes",
              "Do not cache data that must be strongly consistent",
            ],
            example: {
              lang: "javascript",
              code: `async function getProduct(id) {
  const key = "product:" + id;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  const row = await db.query("SELECT * FROM products WHERE id = $1", [id]);
  if (row) await redis.set(key, JSON.stringify(row), { EX: 300 });
  return row;
}

async function updateProduct(id, data) {
  await db.query("UPDATE products SET name = $1 WHERE id = $2", [data.name, id]);
  await redis.del("product:" + id);   // invalidate
}`,
              caption: "Cache-aside read with a five-minute TTL and invalidation on write.",
            },
          },
          {
            id: "sd-m2-l2",
            title: "Databases, replication, sharding and queues",
            minutes: 14,
            body: [
              "Relational (SQL) databases give structured schemas, joins and ACID transactions, which suit data with relationships and strict correctness, such as orders and payments. NoSQL covers several families: key-value stores, document stores, wide-column stores and graph databases. They often relax joins or transactions in exchange for flexible schemas or easier horizontal scaling. Choose by access pattern, not fashion; many systems use both.",
              "Replication keeps copies of the data on several nodes. A common setup has one primary that accepts writes and replicas that serve reads, which scales read traffic and provides failover. With asynchronous replication, a replica can lag, so a user may not see their own write immediately. That is a consistency trade-off to design around, for example by reading from the primary right after a write.",
              "Sharding splits the data across nodes so that no single node holds everything, which scales writes and storage. A shard key decides placement: hashing the user ID spreads data evenly but makes range queries hard, while ranges keep order but risk hot spots. Sharding adds complexity, such as cross-shard queries and rebalancing, so scale up and replicate before you shard.",
              "A message queue such as RabbitMQ, SQS or Kafka lets a producer hand work to consumers asynchronously. It smooths traffic spikes, lets slow tasks like sending email or generating thumbnails run in the background, and decouples services. Because delivery is usually at least once, consumers must be idempotent so processing a message twice is harmless.",
            ],
            keyPoints: [
              "Pick SQL or NoSQL based on access patterns and consistency needs",
              "Replicas scale reads and enable failover but may lag",
              "Sharding scales writes; the shard key decides balance and query cost",
              "Queues decouple and buffer work; make consumers idempotent",
            ],
            example: {
              lang: "text",
              code: `Writes --> PRIMARY --async--> REPLICA-1 --> reads
                      \\--async--> REPLICA-2 --> reads

Shard by hash(user_id) % 4:
  user 1001 -> shard 1   user 1002 -> shard 2   user 1003 -> shard 3

API --> [ queue: send_welcome_email ] --> worker (retry on failure)`,
              caption: "Primary/replica reads, hash sharding, and a background job queue.",
            },
            exercise: {
              prompt: "A user updates their profile photo and immediately reloads, but sees the old photo. The system uses async read replicas. Give one cause and one fix.",
              hint: "Think about replication lag.",
              solution: "The read hit a replica that had not yet received the write. Fix it by reading from the primary for a short period after a write (read-your-writes), or by returning the new value directly from the write response and updating the client.",
            },
          },
        ],
        quiz: [
          {
            id: "sd-m2-q1",
            q: "In the cache-aside pattern, what happens on a cache miss?",
            options: ["The app reads the database and then stores the result in the cache","The request fails","The cache reads the database on its own and never expires","The database is bypassed forever"],
            answer: 0,
            explanation: "The application is responsible for loading from the source and populating the cache.",
            topic: "Caching",
          },
          {
            id: "sd-m2-q2",
            q: "Which problem is introduced by asynchronous read replicas?",
            options: ["Writes become impossible","SQL stops working","Reads may return slightly stale data","Indexes are removed"],
            answer: 2,
            explanation: "Replicas apply changes after the primary, so there is a replication lag window.",
            topic: "Replication",
          },
          {
            id: "sd-m2-q3",
            q: "Why must queue consumers usually be idempotent?",
            options: ["Queues delete messages instantly","Delivery is often at-least-once, so a message may be processed twice","Consumers cannot read JSON","Idempotency improves latency"],
            answer: 1,
            explanation: "Retries and redelivery mean duplicates can occur; processing must be safe to repeat.",
            topic: "Message queues",
          },
          {
            id: "sd-m2-q4",
            q: "What is the main cost of sharding a database?",
            options: ["Reads become impossible","It removes the need for indexes","Data can no longer be backed up","Cross-shard queries and rebalancing become complex"],
            answer: 3,
            explanation: "Sharding scales writes and storage but complicates joins, transactions across shards and resharding.",
            topic: "Sharding",
          },
        ],
      },
      {
        id: "sd-m3",
        title: "Case Study: Design a URL Shortener",
        summary: "Apply the building blocks to a classic interview problem.",
        lessons: [
          {
            id: "sd-m3-l1",
            title: "Requirements, estimates and API design",
            minutes: 11,
            body: [
              "Start with requirements. Functional: given a long URL, create a short one; visiting the short URL redirects to the original; optionally support custom aliases and expiry. Non-functional: redirects must be very fast and highly available, short codes must be unique and hard to guess in bulk, and the system must handle far more reads than writes.",
              "Estimate scale. Suppose 100 million new URLs per month and a 100:1 read-to-write ratio. That is about 40 writes per second and about 4,000 redirects per second on average. Storing 500 bytes per record for five years gives roughly 100M x 12 x 5 x 500 B = 3 TB, which a sharded or well-provisioned database can hold. Short code length: 7 characters of base62 gives 62^7, about 3.5 trillion codes, which is plenty.",
              "Define a small API. `POST /v1/urls` with `{ longUrl, alias?, expiresAt? }` returns `{ shortUrl }` with status 201. `GET /{code}` returns a 301 or 302 redirect with the `Location` header. A 302 is temporary and lets you keep counting clicks since browsers do not cache it, while a 301 reduces load but the browser may skip your server on later visits.",
              "Validate the long URL (scheme, length, and optionally against malware lists) and rate-limit creation per user or IP to prevent abuse. Never redirect to arbitrary schemes such as `javascript:`.",
            ],
            keyPoints: [
              "Separate functional and non-functional requirements first",
              "Read-heavy workload: roughly 100 reads per write here",
              "7 base62 characters give about 3.5 trillion codes",
              "302 keeps analytics; 301 lets browsers cache the redirect",
            ],
            example: {
              lang: "text",
              code: `POST /v1/urls
{ "longUrl": "https://example.com/very/long/path?x=1" }
-> 201 { "shortUrl": "https://sho.rt/aZ3k9Qx" }

GET /aZ3k9Qx
-> 302 Location: https://example.com/very/long/path?x=1

table urls(code PK, long_url, user_id, created_at, expires_at)`,
              caption: "The two core endpoints and the main table.",
            },
          },
          {
            id: "sd-m3-l2",
            title: "Generating codes, scaling and trade-offs",
            minutes: 13,
            body: [
              "There are three common ways to produce unique codes. Hashing the long URL (for example MD5 or SHA-256 and taking the first 7 characters) is simple but collisions are possible and must be detected and retried. A random generator has the same collision issue. A counter-based approach assigns an incrementing integer ID and encodes it in base62, which guarantees uniqueness with no collision checks, but a single counter is a bottleneck and makes codes predictable.",
              "To scale a counter, give each application server a range of IDs to hand out, allocated by a small coordination service, so servers do not contact it on every request. Predictability can be reduced by shuffling bits or combining with a secret before encoding, if guessing links is a concern.",
              "Because reads dominate, put a cache such as Redis in front of the database keyed by code, with LRU eviction; a modest cache usually serves most traffic because a small set of links is very popular. A CDN or edge layer can serve redirects even closer to users. The database itself is a simple key-value lookup, so either SQL with a primary key on `code` or a key-value NoSQL store works, and replicas and sharding by code scale it further.",
              "Discuss trade-offs aloud: hash versus counter (simplicity versus predictability), 301 versus 302 (load versus analytics), consistency of new links (read from primary or write-through to cache), and availability versus strict uniqueness. Handle expiry with a lazy check on read plus a background cleanup job, and send click events to a queue so analytics never slows the redirect path.",
            ],
            keyPoints: [
              "Counter plus base62 avoids collisions; hashing needs collision handling",
              "Allocate ID ranges per server to avoid a counter bottleneck",
              "Cache hot codes; redirects are a key-value lookup",
              "Push analytics to a queue to keep redirects fast",
            ],
            example: {
              lang: "javascript",
              code: `const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

function toBase62(n) {
  if (n === 0) return "0";
  let out = "";
  while (n > 0) {
    out = ALPHABET[n % 62] + out;
    n = Math.floor(n / 62);
  }
  return out;
}

// toBase62(125) === "21"   (125 = 2*62 + 1)`,
              caption: "Encoding a numeric ID into a short base62 code.",
            },
            exercise: {
              prompt: "List two reasons a URL shortener uses a cache in front of the database, and one risk of that cache.",
              hint: "Think about read ratio, latency, and staleness.",
              solution: "Reads outnumber writes about 100 to 1 and a few links are very popular, so a cache cuts latency and database load. The risk is stale data, for example a deleted or expired link still redirecting until the entry's TTL expires or it is invalidated.",
            },
          },
        ],
        quiz: [
          {
            id: "sd-m3-q1",
            q: "How many unique codes can 7 base62 characters represent?",
            options: ["About 62 million","About 3.5 billion","About 3.5 trillion","About 3.5 quadrillion"],
            answer: 2,
            explanation: "62^7 is approximately 3.52 x 10^12, which is about 3.5 trillion.",
            topic: "Capacity estimation",
          },
          {
            id: "sd-m3-q2",
            q: "Why might a shortener return 302 instead of 301?",
            options: ["Browsers do not cache it, so every visit reaches the server and can be counted","302 is faster for every user","301 is invalid for GET","302 encrypts the URL"],
            answer: 0,
            explanation: "301 is permanent and can be cached by clients, so later clicks may never hit your service.",
            topic: "HTTP redirects",
          },
          {
            id: "sd-m3-q3",
            q: "Which is a drawback of using a hash of the long URL as the short code?",
            options: ["It cannot be shortened","Collisions are possible and must be detected","It needs a CDN","It always produces the same code for different URLs"],
            answer: 1,
            explanation: "Truncating a hash means two different URLs can map to the same code; the system must detect and retry.",
            topic: "ID generation",
          },
          {
            id: "sd-m3-q4",
            q: "What is the best way to record click analytics without slowing redirects?",
            options: ["Publish an event to a queue and process it asynchronously","Write to the database synchronously before redirecting","Skip analytics entirely","Compute analytics in the browser only"],
            answer: 0,
            explanation: "Decoupling analytics through a queue keeps the redirect path short and resilient.",
            topic: "Asynchronous processing",
          },
        ],
      },
    ],
    resources: [
      { title: "The System Design Primer", url: "https://github.com/donnemartin/system-design-primer", provider: "Donne Martin (open source)", note: "Large free guide to scalability concepts and worked design questions." },
      { title: "PostgreSQL docs: High availability, load balancing and replication", url: "https://www.postgresql.org/docs/current/high-availability.html", provider: "PostgreSQL Global Development Group", note: "Official overview of replication and failover options." },
      { title: "MDN: HTTP caching", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching", provider: "MDN Web Docs", note: "Practical explanation of cache headers, freshness and validation." },
    ],
  },
];
