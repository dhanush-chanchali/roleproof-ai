export type TechsnapEvidence = {
  id: string;
  kind: "quiz" | "certificate" | "article";
  title: string;
  skill: string;
  score?: number;
  date: string;
};

/** Evidence a learner can import from their Techsnap account. Quizzes ≥ 70% and certificates verify a skill. */
export const TECHSNAP_EVIDENCE: TechsnapEvidence[] = [
  { id: "ts-quiz-js", kind: "quiz", title: "JavaScript Fundamentals Quiz", skill: "JavaScript", score: 86, date: "2024-10-12" },
  { id: "ts-quiz-react", kind: "quiz", title: "React Hooks Quiz", skill: "React", score: 62, date: "2024-11-03" },
  { id: "ts-quiz-sql", kind: "quiz", title: "SQL for Analysts Quiz", skill: "SQL", score: 91, date: "2024-09-28" },
  { id: "ts-quiz-python", kind: "quiz", title: "Python for Data Quiz", skill: "Python", score: 82, date: "2024-08-14" },
  { id: "ts-quiz-git", kind: "quiz", title: "Git Essentials Quiz", skill: "Git", score: 74, date: "2024-07-02" },
  { id: "ts-cert-excel", kind: "certificate", title: "Techsnap Certified: Excel for Analysts", skill: "Excel", date: "2024-06-20" },
  { id: "ts-cert-node", kind: "certificate", title: "Techsnap Certified: Node.js Basics", skill: "Node.js", date: "2024-10-30" },
  { id: "ts-art-jwt", kind: "article", title: "How JWT authentication actually works", skill: "Authentication", date: "2024-11-09" },
  { id: "ts-art-grid", kind: "article", title: "CSS Grid, explained with 5 layouts", skill: "CSS", date: "2024-10-01" },
  { id: "ts-art-eda", kind: "article", title: "A practical guide to EDA in Pandas", skill: "Pandas", date: "2024-09-02" },
  { id: "ts-art-rest", kind: "article", title: "Designing REST APIs people enjoy using", skill: "REST APIs", date: "2024-08-22" },
];

export type TechsnapArticle = {
  id: string;
  title: string;
  topic: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  readTime: number;
  url: string;
};

export const TECHSNAP_ARTICLES: TechsnapArticle[] = [
  { id: "a-jest-react", title: "Testing React components with Jest and RTL", topic: "Testing", level: "Beginner", readTime: 9, url: "https://techsnap.in/articles/jest-react-testing" },
  { id: "a-api-testing", title: "Testing Express APIs with Jest and Supertest", topic: "Testing", level: "Beginner", readTime: 8, url: "https://techsnap.in/articles/express-api-testing" },
  { id: "a-ts-node", title: "Typing a Node.js API with TypeScript", topic: "TypeScript", level: "Intermediate", readTime: 10, url: "https://techsnap.in/articles/typescript-node-api" },
  { id: "a-pytest-data", title: "Unit tests for data pipelines with PyTest", topic: "Testing", level: "Intermediate", readTime: 9, url: "https://techsnap.in/articles/pytest-data-pipelines" },
  { id: "a-ts-react", title: "TypeScript for React developers in one weekend", topic: "TypeScript", level: "Beginner", readTime: 12, url: "https://techsnap.in/articles/typescript-for-react" },
  { id: "a-nextjs", title: "Next.js App Router: the mental model", topic: "Next.js", level: "Intermediate", readTime: 10, url: "https://techsnap.in/articles/nextjs-app-router" },
  { id: "a-a11y", title: "Accessibility checklist for every frontend PR", topic: "Accessibility", level: "Beginner", readTime: 7, url: "https://techsnap.in/articles/a11y-checklist" },
  { id: "a-auth", title: "Sessions vs JWT: choosing an auth strategy", topic: "Authentication", level: "Intermediate", readTime: 8, url: "https://techsnap.in/articles/sessions-vs-jwt" },
  { id: "a-redux", title: "When you actually need Redux (and when you don't)", topic: "Redux", level: "Intermediate", readTime: 8, url: "https://techsnap.in/articles/when-redux" },
  { id: "a-react-hooks", title: "React hooks from first principles", topic: "React", level: "Beginner", readTime: 11, url: "https://techsnap.in/articles/react-hooks" },
  { id: "a-rest", title: "Calling REST APIs the right way: loading, errors, retries", topic: "REST APIs", level: "Beginner", readTime: 6, url: "https://techsnap.in/articles/rest-api-calls" },
  { id: "a-git-flow", title: "A Git workflow for small teams", topic: "Git", level: "Beginner", readTime: 6, url: "https://techsnap.in/articles/git-workflow" },
  { id: "a-sql-window", title: "Window functions you will use every week", topic: "SQL", level: "Intermediate", readTime: 9, url: "https://techsnap.in/articles/sql-window-functions" },
  { id: "a-pandas-clean", title: "Cleaning messy data with Pandas", topic: "Data Cleaning", level: "Beginner", readTime: 10, url: "https://techsnap.in/articles/pandas-cleaning" },
  { id: "a-tableau", title: "Build your first Tableau dashboard in an hour", topic: "Tableau", level: "Beginner", readTime: 8, url: "https://techsnap.in/articles/first-tableau-dashboard" },
  { id: "a-powerbi", title: "Power BI for analysts: DAX basics", topic: "Power BI", level: "Beginner", readTime: 9, url: "https://techsnap.in/articles/powerbi-dax" },
  { id: "a-ab-test", title: "A/B testing without the statistics anxiety", topic: "Statistics", level: "Intermediate", readTime: 11, url: "https://techsnap.in/articles/ab-testing" },
  { id: "a-storytelling", title: "Turning analysis into a story stakeholders act on", topic: "Data Storytelling", level: "Beginner", readTime: 7, url: "https://techsnap.in/articles/data-storytelling" },
  { id: "a-express", title: "Your first production-grade Express API", topic: "Express.js", level: "Beginner", readTime: 10, url: "https://techsnap.in/articles/express-api" },
  { id: "a-docker", title: "Docker for developers who've never used it", topic: "Docker", level: "Beginner", readTime: 9, url: "https://techsnap.in/articles/docker-intro" },
  { id: "a-mongo", title: "Modeling data in MongoDB", topic: "MongoDB", level: "Intermediate", readTime: 8, url: "https://techsnap.in/articles/mongodb-modeling" },
  { id: "a-ml-eval", title: "Precision, recall and the metrics that matter", topic: "Model Evaluation", level: "Intermediate", readTime: 8, url: "https://techsnap.in/articles/ml-metrics" },
  { id: "a-figma", title: "Figma for developers: inspect, auto-layout, handoff", topic: "Figma", level: "Beginner", readTime: 6, url: "https://techsnap.in/articles/figma-for-devs" },
  { id: "a-aws", title: "AWS in plain English for students", topic: "AWS", level: "Beginner", readTime: 9, url: "https://techsnap.in/articles/aws-plain-english" },
  { id: "a-product-analytics", title: "Retention curves and cohort analysis 101", topic: "Product Analytics", level: "Beginner", readTime: 8, url: "https://techsnap.in/articles/retention-cohorts" },
];

export type Gig = {
  id: string;
  title: string;
  company: string;
  skills: string[];
  payInr: number;
  payUnit: "project" | "month";
  duration: string;
  remote: boolean;
};

export const ST_GIGS: Gig[] = [
  { id: "g1", title: "Build a landing page in React", company: "Brewhouse Campus", skills: ["React", "CSS", "Responsive Design"], payInr: 12000, payUnit: "project", duration: "2 weeks", remote: true },
  { id: "g2", title: "Fix accessibility issues on an e-commerce site", company: "Threadline Labs", skills: ["HTML", "CSS", "Accessibility"], payInr: 8000, payUnit: "project", duration: "1 week", remote: true },
  { id: "g3", title: "Frontend intern for an edtech dashboard", company: "LearnLoop Studio", skills: ["React", "JavaScript", "REST APIs", "Git"], payInr: 20000, payUnit: "month", duration: "3 months", remote: false },
  { id: "g4", title: "Add login and user profiles to a club app", company: "Campus E-Cell", skills: ["Authentication", "React", "Firebase"], payInr: 10000, payUnit: "project", duration: "2 weeks", remote: true },
  { id: "g5", title: "Write Jest tests for a component library", company: "PayKit Open Source", skills: ["Testing", "Jest", "React"], payInr: 15000, payUnit: "project", duration: "3 weeks", remote: true },
  { id: "g6", title: "Sales dashboard in Power BI", company: "Snackwise Foods", skills: ["Power BI", "Excel", "Data Visualization"], payInr: 9000, payUnit: "project", duration: "10 days", remote: true },
  { id: "g7", title: "SQL analyst for a D2C brand", company: "Inkwell D2C", skills: ["SQL", "Excel", "Data Analysis"], payInr: 18000, payUnit: "month", duration: "2 months", remote: true },
  { id: "g8", title: "Clean and analyze student survey data", company: "ClassBridge NGO", skills: ["Python", "Pandas", "Data Cleaning", "Statistics"], payInr: 7000, payUnit: "project", duration: "1 week", remote: true },
  { id: "g9", title: "Churn model for a subscription app", company: "Audiobit", skills: ["Python", "Machine Learning", "scikit-learn"], payInr: 25000, payUnit: "project", duration: "4 weeks", remote: true },
  { id: "g10", title: "Build a REST API for event bookings", company: "EventNest", skills: ["Node.js", "Express.js", "MongoDB", "REST APIs"], payInr: 16000, payUnit: "project", duration: "3 weeks", remote: true },
  { id: "g11", title: "Dockerize a legacy Node service", company: "Corelane Systems", skills: ["Docker", "Node.js", "Linux"], payInr: 11000, payUnit: "project", duration: "2 weeks", remote: true },
  { id: "g12", title: "Wireframes for a hostel booking app", company: "Nomad Hostels", skills: ["Figma", "Wireframing", "UI Design"], payInr: 9000, payUnit: "project", duration: "2 weeks", remote: true },
];
