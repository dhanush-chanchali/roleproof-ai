import type { AnswerEvaluation, CandidateProfile, DefenseQuestion, EvidenceGraph, MatchResult } from "../schemas";
import { findSkills } from "../taxonomy";
import { coverage, slug, tokens } from "../text";
import { GENERIC_Q, QUESTIONS } from "./templates";

/** The candidate's own project (or role) that best relates to a skill. */
export function projectFor(profile: CandidateProfile, skill: string): string {
  const scored = profile.projects.map((p) => {
    const text = [p.name, p.description, ...p.bullets, p.tech.join(", ")].join(" ");
    const direct = findSkills(text).some((h) => h.skill.name === skill) ? 3 : 0;
    const hidden = profile.hiddenSkills.find((h) => h.name === skill)?.sourceLines.some((l) => p.bullets.includes(l)) ? 2 : 0;
    return { name: p.name, score: direct + hidden };
  });
  const best = scored.sort((a, b) => b.score - a.score)[0];
  if (best && best.score > 0) return best.name;
  const exp = profile.experience.find((e) => findSkills([e.title, ...e.bullets].join(" ")).some((h) => h.skill.name === skill));
  if (exp) return `your ${exp.title} role at ${exp.org.split(",")[0]}`;
  return profile.projects[0]?.name ?? (profile.experience[0] ? `your ${profile.experience[0].title} role` : "your most recent project");
}

export function generateDefenseOffline(profile: CandidateProfile, graph: EvidenceGraph, match: MatchResult): DefenseQuestion[] {
  const nodeOf = (s: string) => graph.skills.find((n) => n.skill === s);
  const has = (s: string) => !!QUESTIONS[s];
  const unprovenReq = match.requirements.filter((r) => r.status === "partial" || r.status === "hidden");
  const demonstratedReq = match.requirements.filter((r) => r.level === "DEMONSTRATED");
  const unprovenOther = graph.skills.filter((n) => n.level === "CLAIMED" && n.explicit && !n.requiredBy.length && has(n.skill));

  const pick: { skill: string; must: boolean }[] = [];
  const push = (skill: string, must: boolean) => {
    if (pick.length < 5 && !pick.some((p) => p.skill === skill)) pick.push({ skill, must });
  };
  unprovenReq.sort((a, b) => b.weight - a.weight || Number(has(b.skill)) - Number(has(a.skill))).slice(0, 2).forEach((r) => push(r.skill, r.type === "must-have"));
  demonstratedReq
    .filter((r) => has(r.skill))
    .sort((a, b) => b.weight - a.weight || a.confidence - b.confidence)
    .slice(0, 3)
    .forEach((r) => push(r.skill, r.type === "must-have"));
  unprovenOther.forEach((n) => pick.length < 3 && push(n.skill, false));
  unprovenReq.forEach((r) => pick.length < 3 && push(r.skill, r.type === "must-have"));

  return pick
    .sort((a, b) => Number(b.must) - Number(a.must))
    .map(({ skill }) => {
      const t = QUESTIONS[skill] ?? GENERIC_Q;
      const project = projectFor(profile, skill);
      const fill = (s: string) => s.replace(/\{p\}/g, project).replace(/\{s\}/g, skill);
      const lvl = nodeOf(skill)?.level ?? "CLAIMED";
      return {
        id: `q-${slug(skill)}`,
        skill,
        project,
        question: fill(t.q),
        whatAGoodAnswerCovers: t.covers.map(fill),
        difficulty: lvl === "DEMONSTRATED" && t.difficulty === "easy" ? "medium" : t.difficulty,
      };
    });
}

export function evaluateAnswerOffline(q: DefenseQuestion, answer: string): AnswerEvaluation {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const covered: string[] = [];
  const missing: string[] = [];
  for (const point of q.whatAGoodAnswerCovers) (coverage(point, answer) >= 0.3 ? covered : missing).push(point);
  const ratio = covered.length / q.whatAGoodAnswerCovers.length;
  const mentionsProject = tokens(q.project).some((t) => t.length > 3 && answer.toLowerCase().includes(t));
  let score = ratio * 4 + (mentionsProject ? 0.5 : 0) + (words >= 50 ? 0.5 : 0);
  if (words < 12) score = Math.min(score, 1);
  score = Math.max(0, Math.min(5, Math.round(score * 2) / 2));

  const feedback =
    score >= 4.5
      ? `Excellent — you explained ${q.skill} with specifics from ${q.project}. This reads like someone who actually built it.`
      : score >= 4
        ? `Solid answer. You covered the key ideas behind ${q.skill} and tied them to your project.`
        : score >= 2.5
          ? `You're on the right track, but the answer stays general. Interviewers will want concrete details from ${q.project}.`
          : words < 12
            ? `This is too short to judge. Explain what you actually did, step by step.`
            : `The answer doesn't yet show hands-on understanding of ${q.skill}. Focus on what you specifically built and why.`;
  return {
    questionId: q.id,
    score,
    feedback,
    coveredPoints: covered,
    missingPoints: missing,
    tip: score < 4 ? `Try again and cover: ${missing.slice(0, 2).join("; ").toLowerCase()}.` : "",
  };
}

const SAMPLE_ANSWERS: Record<string, string> = {
  Authentication:
    "In {p} I used Firebase Authentication with email and password. After login, Firebase stores the auth token in IndexedDB so the session persists across reloads, and I subscribed to onAuthStateChanged in a top-level AuthContext. Protected pages like the registration form are wrapped in a ProtectedRoute component that checks the logged-in user and redirects to /login if there is none. Logout calls signOut, which clears the session, and if the token expires Firebase refreshes it automatically or the listener sends the user back to login.",
  React:
    "In {p} each page component owns its own state with useState — for example the event list keeps the selected filter. Data is passed down to child cards through props. The logged-in user is shared state, so I lifted it into a context provider at the top instead of prop drilling. I used useEffect to fetch data when the page mounts and to subscribe to auth changes, with a cleanup function to unsubscribe.",
  "REST APIs":
    "In {p} the app calls the OpenWeather REST API endpoint with a GET request, passing the city name and my API key as query parameters. I parse the JSON response and map the list of forecast entries into chart data for the UI. If the status code is not 200 — like a 404 for an unknown city — or the network fails, I catch the error and show a message instead of a blank screen. The API key and base URL live in an environment variable, not in the code.",
  "Responsive Design":
    "In {p} I used CSS grid for the main layout with media queries at 768px and 480px breakpoints. On desktop the forecast cards are a 5-column grid; on mobile they become a horizontal scroll row with flexbox. I used rem and % units instead of fixed pixels, and tested in Chrome device mode and on my own phone.",
  TypeScript:
    "For {p} I would first define interfaces for component props and for the API response, like an Event type with id, title and date. I'd use a union type for request state — loading, error or success — so the UI can't forget a case. That would have caught a bug where I read event.date when it was undefined, at compile time instead of in production.",
  JavaScript:
    "In {p} the main async operation is fetching data. I wrote it with async/await inside a try/catch: before the request I set a loading state so a spinner shows, and if the request throws I catch the error and show a friendly message with a retry button. I also disable the submit button while a request is in flight so users can't fire duplicate requests and cause a race condition.",
  CSS:
    "In {p} I kept styles organized with a simple BEM-style naming convention and one stylesheet per component, so class names never collided. Colors and spacing live in CSS variables at the root, which made the theme reusable. Layout is done with flexbox for rows and CSS grid for the main page, and I avoided deep selectors and !important so specificity conflicts never piled up.",
  Redux:
    "In {p} the truly global, shared state would be the logged-in user and the registration cart, so that's what I'd put in Redux. I'd create slices with createSlice — a user slice and a cart slice — with reducers and actions like addEvent and removeEvent. Components dispatch actions on click, and read state through selectors with useSelector so they only re-render when their slice changes.",
  "Node.js":
    "In {p} the Node.js server is split into routes and controller functions: each route file maps a URL to a handler. Middleware runs first — express.json for parsing, then an auth middleware that checks the JWT, plus a logger. Handlers make async database calls with await, and any thrown error goes to a central error-handling middleware that returns the right status code and message.",
  "Express.js":
    "In {p} each resource has its own Express Router module, like a parts router mounted at /parts. Middleware order matters: express.json first, then auth, then the routes. I validate request bodies before touching the database, and a central error handler at the end catches errors and returns proper status codes like 400 or 404 with a JSON message.",
  MongoDB:
    "In {p} I used one collection for parts and one for stock movements. Each document has the part name, code and current stock; I referenced the movements rather than embedding them because that list grows forever. Mongoose schemas give validation like required fields and minimum stock, and I added an index on the part code because every lookup queries by it.",
  SQL:
    "For {p} a real question would be: which category sold the most each month? I'd select from the sales table joined with the products table on product_id, filter rows with WHERE for the date range, then GROUP BY month and category with SUM of amount. Finally I'd ORDER BY total descending, or use a window function like RANK to get the top category per month.",
  Python:
    "In {p} I split the work into functions — load_data, clean_data, train_model and evaluate — so I could re-run the whole analysis on new data. The input file path is passed as an argument instead of being hard-coded. I relied on Pandas and NumPy for the data work, and the notebook runs top to bottom in order with short markdown notes documenting each step.",
  Pandas:
    "In {p} I loaded the raw CSV with read_csv, then filtered rows and selected only the columns I needed. The core step was a groupby on the main categories with aggregation to count and average the key metric. I merged that with a second dataframe on a shared id column to bring in extra details, which gave me the final table behind every chart.",
  "Data Cleaning":
    "In {p} the data had missing values in a few columns and some wrong data types. I detected missing values with isnull().sum(), dropped rows only where the target itself was missing, and imputed the rest with the median so I didn't lose data. I fixed column types, capped extreme outliers, and checked the data again after cleaning with describe() and value counts.",
  "Data Visualization":
    "In {p} I made a grouped bar chart, because bars make comparing categories easy. The x axis shows the categories, the y axis shows the metric as a percentage, and both are labeled with a clear title. The insight is that two categories clearly outperform the rest — so the trend supports the decision to focus effort on those two first.",
  "Machine Learning":
    "In {p} I split the data into train and test sets before doing anything else, and used 5-fold cross-validation while tuning the random forest. Because churn is imbalanced, accuracy is misleading, so I chose precision, recall and F1 as metrics. I also compared against a simple baseline model, logistic regression, to make sure the extra complexity was actually worth it.",
  Tableau:
    "For {p} I'd connect Tableau to the sales data source, then separate dimensions like month and category from measures like revenue and quantity. I'd build sheets — a monthly trend line and a category bar chart — and combine them into one dashboard, with filters for month and category and a parameter for the target, so the owner can explore it interactively.",
  "Power BI":
    "For {p} I'd load and transform the data with Power Query, then create relationships between the sales table and a products table. I'd write DAX measures like Total Sales and month-over-month growth, and put the visuals on one report page with slicers for month and category so anyone can filter it.",
  Git:
    "In {p} I committed small changes with clear messages, and built each feature on its own branch before merging. When two of us edited the same file I resolved the merge conflict by keeping both changes and testing locally. Once I pushed a bad change, so I used git revert to undo that commit safely without rewriting history.",
  Firebase:
    "In {p} I used Firebase Authentication for users and stored registrations in Firestore. Security rules restrict reads and writes — a user can only write their own registration document, and only admins can read the full list. For loading and offline states I show a spinner while Firestore loads and rely on its offline cache when the network drops.",
  Deployment:
    "I deployed {p} on a hosting platform connected to the GitHub repo. The build step runs npm run build and publishes the output folder. Environment variables like API keys are set in the hosting dashboard for production, and every push to main triggers an automatic deploy, so users see changes a minute after I push.",
  "Tailwind CSS":
    "In {p} Tailwind would replace my custom CSS with utility classes directly in the markup. I'd use responsive prefixes like md: and lg: for the layout changes, extract repeated patterns such as the event card into a reusable component, and configure our brand theme colors in tailwind.config so they're consistent everywhere.",
  Figma:
    "Before building {p} I opened the Figma file in inspect mode to read exact spacing, colors and font sizes, and I checked how frames used auto-layout so I understood which parts stretch and which stay fixed. I exported icons and images as SVG assets. Each repeated card in the design became one reusable React component, so a change in Figma mapped to one change in code.",
  Testing:
    "For {p} I'd start with unit tests for the core components: one that the event list renders correctly from props, one that simulates a user click on Register with React Testing Library, and one for the form input validation. I'd mock the API call with jest.fn so tests don't hit the network, and run them automatically in GitHub Actions before merging.",
  Statistics:
    "In {p} I would state a null hypothesis — for example that the rate I'm comparing is the same in both groups — and an alternative that it differs. Since it's a comparison of two proportions I'd use a chi-square or two-sample test, then interpret the p-value against a 0.05 significance level. I'd also check the sample size and report a confidence interval, because a big effect on a tiny sample isn't convincing.",
  Excel:
    "In {p} I kept the raw sales data on its own sheet and built the summary with pivot tables by month and category. KPIs use SUMIFS and XLOOKUP so they update automatically when new rows are added. I added a chart and conditional formatting so the owner can spot low-stock items at a glance, and wrote a short note on how to paste in next month's data.",
  "Data Storytelling":
    "In {p} I led with the one key finding first, then showed a single chart whose title states the takeaway, then the evidence and a clear recommendation. I kept the audience in mind — the department wanted to know what to change, so I ended with one concrete next step rather than every statistic.",
  Docker:
    "To containerize {p} I'd start from the node:20-alpine base image, copy package.json first and run npm ci so dependencies are cached, then copy the source. I'd expose port 3000 and set the start command to node server.js. Config like the MongoDB URL comes from environment variables, and a docker-compose file runs the API and the database together.",
  AWS:
    "I'd deploy {p} on Elastic Beanstalk or a small EC2 instance for compute, keep the data in a managed database like RDS or MongoDB Atlas, and store uploads in S3. Security groups would only open the API port, an IAM role would give the instance S3 access, and secrets would live in environment variables or Secrets Manager rather than the code.",
  "API Design":
    "In {p} I designed resources around nouns — /parts and /parts/:id/stock — with GET, POST, PATCH and DELETE methods. Each endpoint returns proper status codes like 201 on create, 400 on invalid input and 404 when a part doesn't exist, and list endpoints support pagination with limit and page. I'd document it all in an OpenAPI spec.",
};

export function sampleAnswer(q: DefenseQuestion): string {
  const tpl = SAMPLE_ANSWERS[q.skill];
  if (tpl) return tpl.replace(/\{p\}/g, q.project);
  return `In ${q.project} I used ${q.skill} for a specific part of the project and made a concrete decision about how to apply it. One problem I ran into was getting it to work reliably, which I solved by testing small pieces first. Next time I would improve the structure and document the trade-off in the README.`;
}
