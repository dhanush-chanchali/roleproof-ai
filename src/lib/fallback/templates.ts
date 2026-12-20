/** Question and mission templates used by the offline Defense and Strategist agents. `{p}` = project name. */

export type QTemplate = { q: string; covers: string[]; difficulty: "easy" | "medium" | "hard" };
export type MTemplate = { title: string; summary: string; steps: string[]; criteria: string[]; hours: number };

export const QUESTIONS: Record<string, QTemplate> = {
  Authentication: {
    q: "In {p}, how did you handle user sessions after login — and what stops someone from opening a protected page without logging in?",
    covers: ["Which auth method was used (e.g. Firebase Auth, JWT or server sessions)", "Where the session or token is stored and how it persists across reloads", "How protected routes or pages check the logged-in state", "How logout and expired sessions are handled"],
    difficulty: "medium",
  },
  React: {
    q: "In {p}, walk through how state flows between your React components. Where did you keep shared state, and why there?",
    covers: ["Which components own state using useState or similar hooks", "How data is passed down through props", "How shared state is lifted up or kept in context", "How useEffect is used for side effects like fetching data"],
    difficulty: "medium",
  },
  JavaScript: {
    q: "In {p}, describe an asynchronous operation you wrote. How did you handle the loading and error cases?",
    covers: ["Using async/await or promises for the async call", "Showing a loading state while waiting", "Catching errors with try/catch and showing a message", "Avoiding duplicate requests or race conditions"],
    difficulty: "easy",
  },
  "REST APIs": {
    q: "In {p}, how did your app talk to the API? Describe one request end to end, including what happens when it fails.",
    covers: ["The endpoint, HTTP method and request payload", "Parsing the JSON response and mapping it to the UI", "Handling non-200 status codes and network errors", "Where API keys or base URLs are kept"],
    difficulty: "medium",
  },
  "Responsive Design": {
    q: "In {p}, how did you make the layout work on mobile? Give a concrete example of something that changed between screen sizes.",
    covers: ["Using media queries or breakpoints", "Flexible layouts with flexbox or CSS grid", "Relative units such as rem, % or vw", "Testing on real devices or browser device mode"],
    difficulty: "easy",
  },
  CSS: {
    q: "In {p}, how did you organize your CSS so it didn't turn into a mess as the project grew?",
    covers: ["A naming convention or component-scoped styles", "Reusable variables for colors and spacing", "Layout with flexbox or grid", "Avoiding specificity conflicts"],
    difficulty: "easy",
  },
  TypeScript: {
    q: "If you added TypeScript to {p}, which types would you define first, and what bugs would they have caught?",
    covers: ["Typing component props or function parameters with interfaces", "Typing API responses", "Using union types for states like loading or error", "Catching undefined or wrong-shape data at compile time"],
    difficulty: "medium",
  },
  Redux: {
    q: "Where in {p} would Redux actually help, and how would you structure the store, actions and reducers?",
    covers: ["Which state is truly global and shared", "Slices with reducers and actions", "Dispatching actions from components", "Reading state with selectors"],
    difficulty: "medium",
  },
  "Node.js": {
    q: "In {p}, how is your Node.js server structured, and how does a request flow from route to response?",
    covers: ["Routes mapped to handler or controller functions", "Middleware for parsing JSON, auth or logging", "Async database calls with await", "Error-handling middleware and status codes"],
    difficulty: "medium",
  },
  "Express.js": {
    q: "In {p}, how did you organize your Express routes and middleware? How do errors reach the client?",
    covers: ["Router modules for each resource", "Middleware order such as express.json and auth", "Validating request bodies", "Central error handler returning status codes"],
    difficulty: "medium",
  },
  MongoDB: {
    q: "In {p}, how did you model your data in MongoDB? Why that shape instead of something else?",
    covers: ["Collections and document shape", "Embedding versus referencing related data", "Using Mongoose schemas and validation", "Indexes on fields you query often"],
    difficulty: "medium",
  },
  SQL: {
    q: "In {p}, write out (in words) a SQL query you'd use to answer a real question from that data. Which joins or aggregations does it need?",
    covers: ["Selecting from the right tables with joins", "Filtering rows with WHERE", "Aggregating with GROUP BY and COUNT or SUM", "Ordering and limiting results or using window functions"],
    difficulty: "medium",
  },
  Python: {
    q: "In {p}, how did you structure your Python code so you could re-run the analysis on new data?",
    covers: ["Splitting the code into functions", "Reading inputs from files or arguments rather than hard-coding", "Using libraries like Pandas or NumPy", "Documenting steps or using a notebook in order"],
    difficulty: "easy",
  },
  Pandas: {
    q: "In {p}, which Pandas operations did you rely on most? Describe how you went from raw data to your final table.",
    covers: ["Loading data with read_csv", "Filtering and selecting columns", "groupby with aggregation", "Merging or joining dataframes"],
    difficulty: "medium",
  },
  "Data Cleaning": {
    q: "In {p}, what was messy about the data, and what exactly did you do about missing values and outliers?",
    covers: ["How missing values were detected", "Whether rows were dropped or values imputed and why", "Handling outliers or wrong data types", "Checking the data after cleaning"],
    difficulty: "medium",
  },
  "Data Visualization": {
    q: "In {p}, pick one chart you made. Why that chart type, and what decision should someone make after seeing it?",
    covers: ["The chart type and why it fits the data", "What is on each axis and how it is labeled", "The insight or trend the chart shows", "The action or decision it supports"],
    difficulty: "easy",
  },
  Statistics: {
    q: "In {p}, how would you check whether a difference you found is real and not just noise?",
    covers: ["Stating a null and alternative hypothesis", "Choosing a test such as a t-test or chi-square", "Interpreting the p-value against a significance level", "Considering sample size or confidence intervals"],
    difficulty: "hard",
  },
  "Machine Learning": {
    q: "In {p}, how did you know your model was actually good — and not just memorizing the training data?",
    covers: ["Splitting into train and test sets", "Using cross-validation", "Choosing metrics like precision, recall or F1 for the problem", "Comparing against a simple baseline model"],
    difficulty: "hard",
  },
  Excel: {
    q: "In {p}, how did you build the spreadsheet so someone else could update it every month without breaking it?",
    covers: ["Using pivot tables to summarize data", "Formulas such as SUMIFS or XLOOKUP", "Keeping raw data separate from the summary", "Charts or conditional formatting for readability"],
    difficulty: "easy",
  },
  Tableau: {
    q: "If you rebuilt {p} as a Tableau dashboard, what would be the main views and filters?",
    covers: ["Connecting to the data source", "Dimensions versus measures", "Building sheets and combining them into a dashboard", "Filters or parameters for interactivity"],
    difficulty: "medium",
  },
  "Power BI": {
    q: "If you rebuilt {p} in Power BI, how would you model the data and which measures would you write?",
    covers: ["Loading and transforming with Power Query", "Relationships between tables", "DAX measures such as totals or growth", "Slicers and visuals on the report page"],
    difficulty: "medium",
  },
  Git: {
    q: "In {p}, describe your Git workflow. How did you handle a merge conflict or undo a bad change?",
    covers: ["Committing small changes with clear messages", "Using branches for features", "Resolving merge conflicts", "Reverting or resetting a bad commit"],
    difficulty: "easy",
  },
  Testing: {
    q: "If you added tests to {p} today, what are the first three tests you would write and why?",
    covers: ["Unit tests for core logic or components", "Testing user interactions such as clicks and inputs", "Mocking API calls", "Running tests automatically before merging"],
    difficulty: "medium",
  },
  Docker: {
    q: "How would you containerize {p}? Walk through the Dockerfile.",
    covers: ["Choosing a base image", "Copying files and installing dependencies", "Exposing a port and the start command", "Using environment variables instead of hard-coded config"],
    difficulty: "medium",
  },
  AWS: {
    q: "If you deployed {p} on AWS, which services would you use and how would they fit together?",
    covers: ["A compute service such as EC2, Lambda or Elastic Beanstalk", "Storage or database such as S3 or RDS", "Configuring security groups or IAM roles", "Keeping secrets out of the code"],
    difficulty: "hard",
  },
  Figma: {
    q: "In {p}, how did you turn a design into code? What did you check in Figma before building?",
    covers: ["Inspecting spacing, colors and fonts in Figma", "Using auto-layout or frames to understand structure", "Exporting assets", "Matching components to reusable code"],
    difficulty: "easy",
  },
  Firebase: {
    q: "In {p}, which Firebase services did you use, and how did you protect the data from unauthorized writes?",
    covers: ["Using Firebase Authentication for users", "Storing data in Firestore or Realtime Database", "Security rules that restrict reads and writes", "Handling offline or loading states"],
    difficulty: "medium",
  },
  Deployment: {
    q: "How did you deploy {p}, and what happens between you pushing code and users seeing the change?",
    covers: ["The hosting platform used", "The build step and output", "Environment variables in production", "Automatic deploys on push or a manual process"],
    difficulty: "easy",
  },
  "Tailwind CSS": {
    q: "In {p}, how would Tailwind change the way you style components? Give an example of a component you'd rewrite.",
    covers: ["Utility classes instead of custom CSS", "Responsive prefixes such as md: and lg:", "Extracting repeated patterns into components", "Configuring theme colors in tailwind.config"],
    difficulty: "easy",
  },
};

export const GENERIC_Q: QTemplate = {
  q: "Where in {p} did you use {s}? Walk through one concrete decision you made with it and what you'd do differently now.",
  covers: ["The specific part of the project that used {s}", "A concrete decision or trade-off you made", "A problem you ran into and how you solved it", "What you would improve next time"],
  difficulty: "medium",
};

/** Stack-specific variants, chosen when the target role isn't a React/frontend one. */
export const MISSION_VARIANTS: Record<string, Record<"backend" | "data", MTemplate>> = {
  Testing: {
    backend: {
      title: "Add a Jest + Supertest API test suite",
      summary: "Prove you can test a backend by covering an existing API's main endpoints.",
      steps: ["Install Jest and Supertest in one of your Node.js projects", "Write tests for 3 endpoints: a successful request, a validation error and a not-found case", "Mock the database layer or use an in-memory database", "Add an npm test script and a passing-tests badge to the README"],
      criteria: ["At least 5 passing tests", "One test checks a validation error", "Database is mocked or in-memory", "README explains how to run the tests"],
      hours: 2,
    },
    data: {
      title: "Add PyTest checks to a data pipeline",
      summary: "Prove your analysis code is reliable by testing its cleaning and feature functions.",
      steps: ["Move cleaning logic from a notebook into functions in a .py module", "Write PyTest tests for missing values, data types and edge cases", "Add one test that checks the output table's shape and columns", "Document how to run the tests in the README"],
      criteria: ["At least 5 passing tests", "Cleaning logic lives in testable functions", "One test validates the output table", "README explains how to run the tests"],
      hours: 2,
    },
  },
};

export const MISSIONS: Record<string, MTemplate> = {
  Testing: {
    title: "Add a Jest + React Testing Library test suite",
    summary: "Prove you can test UI by covering an existing project's key components.",
    steps: ["Install Jest and React Testing Library in one of your React projects", "Write tests for 3 components: rendering, a user click and a form input", "Mock one API call with jest.fn or MSW", "Add an npm test script and a passing-tests badge to the README"],
    criteria: ["At least 5 passing tests", "One test simulates a user interaction", "One test mocks an API call", "README explains how to run the tests"],
    hours: 2,
  },
  React: {
    title: "Build a searchable React list with custom hooks",
    summary: "Show real React fluency with hooks, derived state and effects.",
    steps: ["Fetch a public API list (e.g. countries) inside a useEffect", "Extract the fetch logic into a custom useFetch hook", "Add a debounced search input and filter the list", "Handle loading, empty and error states"],
    criteria: ["Uses a custom hook", "Search input filters results", "Loading and error states are shown", "Code is in a public GitHub repo"],
    hours: 2,
  },
  TypeScript: {
    title: "Convert one of your projects to TypeScript",
    summary: "Turn a JavaScript project into a typed one and document what the compiler caught.",
    steps: ["Add a tsconfig and rename files to .ts / .tsx", "Type component props and API responses with interfaces", "Fix every compiler error without using any", "List two bugs or edge cases the types revealed in the README"],
    criteria: ["Project compiles with strict mode", "No use of the any type", "API responses are typed", "README lists what TypeScript caught"],
    hours: 3,
  },
  "Next.js": {
    title: "Ship a 2-page Next.js app with a dynamic route",
    summary: "Show you understand routing, data fetching and deployment in Next.js.",
    steps: ["Create a Next.js app with the App Router", "Add a list page and a dynamic [id] detail page", "Fetch data on the server for the detail page", "Deploy it to Vercel"],
    criteria: ["Has a dynamic route", "Fetches data on the server", "Deployed and publicly reachable", "Code is in a public GitHub repo"],
    hours: 3,
  },
  Accessibility: {
    title: "Run an accessibility audit and fix 5 issues",
    summary: "Make one of your sites usable with a keyboard and a screen reader.",
    steps: ["Run Lighthouse and axe on one of your sites", "Fix at least 5 issues: alt text, labels, contrast, focus order or ARIA", "Make every interactive element keyboard accessible", "Document before/after scores in the README"],
    criteria: ["At least 5 issues fixed", "All controls work with the keyboard", "Lighthouse accessibility score of 90 or more", "README shows before and after"],
    hours: 2,
  },
  Authentication: {
    title: "Add protected routes with JWT auth",
    summary: "Build login, a protected page and logout end to end.",
    steps: ["Create a login endpoint that returns a JWT (or use Firebase Auth)", "Store the token safely and attach it to API requests", "Redirect logged-out users away from a protected page", "Handle logout and expired tokens"],
    criteria: ["Protected page redirects when logged out", "Token is attached to requests", "Logout clears the session", "README explains the auth flow"],
    hours: 3,
  },
  Redux: {
    title: "Manage cart state with Redux Toolkit",
    summary: "Show when and how to use global state properly.",
    steps: ["Create a store with a cart slice", "Add, remove and update quantity actions", "Read state with selectors in two components", "Persist the cart to localStorage"],
    criteria: ["Uses Redux Toolkit createSlice", "At least 3 actions", "Two components read from the store", "Code is in a public GitHub repo"],
    hours: 2,
  },
  "Tailwind CSS": {
    title: "Rebuild a page with Tailwind CSS",
    summary: "Restyle an existing page with utility classes and responsive prefixes.",
    steps: ["Add Tailwind to one of your projects", "Rebuild a full page using only utility classes", "Make it responsive with sm:, md: and lg: prefixes", "Add a custom theme color in the config"],
    criteria: ["No custom CSS file for the page", "Responsive at 3 breakpoints", "Custom theme configured", "Code is in a public GitHub repo"],
    hours: 1.5,
  },
  Figma: {
    title: "Design then build a component from Figma",
    summary: "Create a small component in Figma and implement it pixel-close.",
    steps: ["Design a card component with auto-layout in Figma", "Share a view-only link", "Build it in code matching spacing and type", "Put a side-by-side screenshot in the README"],
    criteria: ["Figma file uses auto-layout", "Implementation matches spacing and colors", "Figma link and screenshot in README", "Code is in a public GitHub repo"],
    hours: 1.5,
  },
  Statistics: {
    title: "Run an A/B test analysis on a public dataset",
    summary: "Show you can tell a real effect from noise.",
    steps: ["Pick a public A/B test dataset (e.g. from Kaggle)", "State the hypothesis and success metric", "Run a two-sample test and compute a confidence interval", "Write a one-paragraph recommendation"],
    criteria: ["Hypothesis is stated", "Correct statistical test is used", "p-value and confidence interval reported", "Recommendation written in plain English"],
    hours: 2,
  },
  Excel: {
    title: "Build a reusable Excel sales report",
    summary: "Turn raw transactions into a self-updating report.",
    steps: ["Import a raw sales CSV into a separate sheet", "Build pivot tables by month and category", "Add SUMIFS or XLOOKUP formulas for KPIs", "Add a chart and a short how-to-update note"],
    criteria: ["Raw data separate from summary", "At least one pivot table", "KPI formulas update with new data", "File shared publicly with a note"],
    hours: 1.5,
  },
  "Product Analytics": {
    title: "Build a cohort retention table",
    summary: "Compute week-over-week retention from event data.",
    steps: ["Take a public event-log dataset", "Assign each user to a signup-week cohort", "Compute retention for weeks 1–6", "Visualize it as a heatmap and write two insights"],
    criteria: ["Cohorts computed correctly", "Retention table for at least 6 weeks", "Heatmap visualization", "Two written insights"],
    hours: 2.5,
  },
  "Data Storytelling": {
    title: "Turn one analysis into a 5-slide story",
    summary: "Present a finding so a non-technical stakeholder can act on it.",
    steps: ["Pick one of your analyses", "Write the single key message first", "Build 5 slides: context, insight, evidence, recommendation, next step", "Record a 2-minute walkthrough"],
    criteria: ["Clear single key message", "Each chart has a takeaway title", "Concrete recommendation", "Slides or recording shared publicly"],
    hours: 1.5,
  },
  Communication: {
    title: "Write a project write-up for a non-technical reader",
    summary: "Explain one project so anyone could understand its impact.",
    steps: ["Choose your strongest project", "Write a 300-word explanation: problem, what you built, result", "Get feedback from one non-technical person", "Publish it (blog, LinkedIn or README)"],
    criteria: ["Explains the problem clearly", "Describes what was built without jargon", "States the outcome", "Published publicly"],
    hours: 1,
  },
  Docker: {
    title: "Containerize one of your apps",
    summary: "Run an existing project with a single docker compose command.",
    steps: ["Write a Dockerfile for the app", "Add docker-compose with the app and its database", "Use environment variables for config", "Document the one-command setup in the README"],
    criteria: ["Dockerfile builds successfully", "docker compose up starts everything", "No secrets in the image", "README documents setup"],
    hours: 2,
  },
  AWS: {
    title: "Deploy an API to AWS",
    summary: "Get a real service running in the cloud.",
    steps: ["Deploy a small API to EC2, Elastic Beanstalk or Lambda", "Store files or data in S3 or RDS", "Restrict access with security groups or IAM", "Add the live URL to the README"],
    criteria: ["Publicly reachable endpoint", "Uses at least two AWS services", "No credentials in the code", "README has the live URL"],
    hours: 3,
  },
  "API Design": {
    title: "Design and document a REST API",
    summary: "Show you can design clean, predictable endpoints.",
    steps: ["Design resources and endpoints for a small domain (e.g. bookings)", "Use proper methods, status codes and pagination", "Write an OpenAPI/Swagger spec", "Implement two endpoints that match the spec"],
    criteria: ["Consistent resource naming", "Correct status codes", "OpenAPI spec included", "Two endpoints implemented"],
    hours: 2.5,
  },
  PostgreSQL: {
    title: "Model a relational schema in PostgreSQL",
    summary: "Design tables, relations and queries for a real app.",
    steps: ["Design 3–4 related tables with primary and foreign keys", "Write migrations or SQL to create them", "Write 5 queries including a join and an aggregate", "Connect it to a Node.js endpoint"],
    criteria: ["Foreign keys defined", "At least one join query", "At least one aggregate query", "Connected to an API endpoint"],
    hours: 2.5,
  },
};

export const GENERIC_M = (skill: string): MTemplate => ({
  title: `Build a focused mini-project that proves ${skill}`,
  summary: `A small, public piece of work that shows ${skill} in action.`,
  steps: [`Pick a tiny real problem you can solve with ${skill}`, `Build the smallest working version that uses ${skill} in a meaningful way`, "Push it to a public GitHub repo", `Write a README explaining where and why you used ${skill}`],
  criteria: [`${skill} is used in a meaningful way`, "Project runs from the README instructions", "Code is in a public GitHub repo", `README explains the ${skill} decisions`],
  hours: 2,
});
