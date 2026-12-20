/**
 * Skills taxonomy (~300 skills) used by every offline agent.
 * Row format: [canonical name, category, synonyms[], implies[]]
 * A synonym prefixed with "=" is matched case-sensitively (for ambiguous words like "Go" or "Express").
 */
type Row = [string, string, string[], string[]?];

const ROWS: Row[] = [
  // Languages
  ["JavaScript", "Language", ["javascript", "es6", "ecmascript", "vanilla js"]],
  ["TypeScript", "Language", ["typescript"], ["JavaScript"]],
  ["Python", "Language", ["python", "python3"]],
  ["Java", "Language", ["=Java", "core java", "java 8", "java 17"]],
  ["C++", "Language", ["c++", "cpp"]],
  ["C", "Language", ["c programming", "c language", "=C,"]],
  ["C#", "Language", ["c#", "csharp", "c sharp"]],
  ["Go", "Language", ["golang", "go lang", "=Go,"]],
  ["Rust", "Language", ["rust", "rustlang"]],
  ["Kotlin", "Language", ["kotlin"]],
  ["Swift", "Language", ["=Swift", "swiftui"]],
  ["PHP", "Language", ["php"]],
  ["Ruby", "Language", ["=Ruby"]],
  ["R", "Language", ["r programming", "rstudio", "r language", "tidyverse", "ggplot2"]],
  ["SQL", "Database", ["sql", "structured query language", "sql queries", "joins"], ["Databases"]],
  ["Bash", "DevOps", ["bash", "shell scripting", "shell script", "zsh"], ["Linux"]],
  ["MATLAB", "Language", ["matlab", "simulink"]],
  ["Dart", "Language", ["dart"]],
  ["Scala", "Language", ["scala"]],
  ["HTML", "Frontend", ["html", "html5", "semantic html"]],
  ["CSS", "Frontend", ["css", "css3", "stylesheets"]],
  ["Solidity", "Language", ["solidity"]],

  // Frontend
  ["React", "Frontend", ["react", "react.js", "reactjs", "react js", "react hooks", "jsx"], ["JavaScript"]],
  ["Next.js", "Frontend", ["next.js", "nextjs", "next js"], ["React"]],
  ["Vue.js", "Frontend", ["vue", "vue.js", "vuejs", "nuxt"], ["JavaScript"]],
  ["Angular", "Frontend", ["angular", "angularjs"], ["TypeScript"]],
  ["Svelte", "Frontend", ["svelte", "sveltekit"], ["JavaScript"]],
  ["Redux", "Frontend", ["redux", "redux toolkit", "rtk"], ["React"]],
  ["Zustand", "Frontend", ["zustand"], ["React"]],
  ["Tailwind CSS", "Frontend", ["tailwind", "tailwindcss", "tailwind css"], ["CSS"]],
  ["Bootstrap", "Frontend", ["bootstrap"], ["CSS"]],
  ["Sass", "Frontend", ["sass", "scss"], ["CSS"]],
  ["Material UI", "Frontend", ["material ui", "mui", "material-ui"], ["React"]],
  ["jQuery", "Frontend", ["jquery"], ["JavaScript"]],
  ["Responsive Design", "Frontend", ["responsive", "responsive design", "mobile-first", "mobile friendly", "media queries", "works on mobile"]],
  ["Accessibility", "Frontend", ["accessibility", "a11y", "wcag", "aria", "screen reader"]],
  ["Web Performance", "Frontend", ["lighthouse", "web vitals", "core web vitals", "lazy loading", "page speed", "performance optimization"]],
  ["Framer Motion", "Frontend", ["framer motion", "framer-motion"], ["React"]],
  ["Three.js", "Frontend", ["three.js", "threejs", "webgl"], ["JavaScript"]],
  ["Webpack", "Frontend", ["webpack"]],
  ["Vite", "Frontend", ["vite"]],
  ["State Management", "Frontend", ["state management", "context api", "global state"]],
  ["DOM Manipulation", "Frontend", ["dom", "dom manipulation", "event listeners"], ["JavaScript"]],
  ["Chart.js", "Frontend", ["chart.js", "chartjs"], ["Data Visualization"]],
  ["D3.js", "Frontend", ["d3", "d3.js"], ["Data Visualization"]],
  ["PWA", "Frontend", ["pwa", "progressive web app", "service worker"]],

  // Mobile
  ["React Native", "Mobile", ["react native", "react-native", "expo"], ["React"]],
  ["Flutter", "Mobile", ["flutter"], ["Dart"]],
  ["Android", "Mobile", ["android", "android studio"]],
  ["iOS", "Mobile", ["=iOS", "xcode"]],

  // Backend
  ["Node.js", "Backend", ["node", "node.js", "nodejs", "node js"], ["JavaScript"]],
  ["Express.js", "Backend", ["express.js", "expressjs", "=Express"], ["Node.js", "REST APIs"]],
  ["NestJS", "Backend", ["nestjs", "nest.js"], ["Node.js", "TypeScript"]],
  ["Django", "Backend", ["django", "django rest framework", "drf"], ["Python"]],
  ["Flask", "Backend", ["flask"], ["Python"]],
  ["FastAPI", "Backend", ["fastapi", "fast api"], ["Python", "REST APIs"]],
  ["Spring Boot", "Backend", ["spring boot", "springboot", "=Spring"], ["Java"]],
  ["Laravel", "Backend", ["laravel"], ["PHP"]],
  ["Ruby on Rails", "Backend", ["rails", "ruby on rails"], ["Ruby"]],
  [".NET", "Backend", [".net", "asp.net", "dotnet"], ["C#"]],
  ["REST APIs", "Backend", ["=REST", "rest api", "rest apis", "restful", "api integration", "apis", "api", "endpoints", "fetch api", "axios", "http requests"]],
  ["GraphQL", "Backend", ["graphql", "apollo"]],
  ["WebSockets", "Backend", ["websocket", "websockets", "socket.io", "real-time", "realtime"]],
  ["Authentication", "Backend", ["authentication", "auth", "login", "log in", "sign in", "signin", "sign-up", "signup", "jwt", "oauth", "session", "sessions", "firebase auth"]],
  ["Authorization", "Backend", ["authorization", "rbac", "role-based access", "permissions", "admin panel"]],
  ["Microservices", "Backend", ["microservices", "microservice"]],
  ["API Design", "Backend", ["api design", "openapi", "swagger"]],
  ["Caching", "Backend", ["caching", "cache", "memoization"]],
  ["Message Queues", "Backend", ["kafka", "rabbitmq", "message queue", "pub/sub", "sqs"]],
  ["Payments Integration", "Backend", ["razorpay", "stripe", "payment gateway", "payments"]],
  ["Firebase", "Backend", ["firebase", "firestore"]],
  ["Supabase", "Backend", ["supabase"]],
  ["Serverless", "Backend", ["serverless", "lambda", "cloud functions", "edge functions"]],
  ["Web Scraping", "Backend", ["scraping", "web scraping", "beautifulsoup", "selenium", "scrapy", "puppeteer"]],

  // Databases
  ["MySQL", "Database", ["mysql"], ["SQL"]],
  ["PostgreSQL", "Database", ["postgres", "postgresql", "psql"], ["SQL"]],
  ["SQLite", "Database", ["sqlite"], ["SQL"]],
  ["MongoDB", "Database", ["mongodb", "mongo", "mongoose"], ["NoSQL", "Databases"]],
  ["Redis", "Database", ["redis"], ["Caching"]],
  ["NoSQL", "Database", ["nosql", "document database"], ["Databases"]],
  ["Database Design", "Database", ["database design", "schema design", "er diagram", "normalization", "data modeling", "data modelling"]],
  ["Databases", "Database", ["database", "databases", "dbms", "stored data"]],
  ["Elasticsearch", "Database", ["elasticsearch", "elastic search"]],
  ["Prisma", "Database", ["prisma"], ["Databases"]],
  ["Oracle DB", "Database", ["oracle db", "pl/sql", "plsql"], ["SQL"]],

  // DevOps / Cloud
  ["Git", "DevOps", ["git", "version control"]],
  ["GitHub", "DevOps", ["github", "pull requests", "pull request"], ["Git"]],
  ["Docker", "DevOps", ["docker", "dockerfile", "containers", "containerization", "docker compose"]],
  ["Kubernetes", "DevOps", ["kubernetes", "k8s", "helm"], ["Docker"]],
  ["CI/CD", "DevOps", ["ci/cd", "ci cd", "continuous integration", "github actions", "jenkins", "gitlab ci", "pipelines"]],
  ["AWS", "Cloud", ["aws", "amazon web services", "ec2", "s3", "aws lambda"]],
  ["Azure", "Cloud", ["azure", "microsoft azure"]],
  ["GCP", "Cloud", ["gcp", "google cloud", "bigquery"]],
  ["Linux", "DevOps", ["linux", "ubuntu", "unix", "command line", "terminal"]],
  ["Nginx", "DevOps", ["nginx", "reverse proxy"]],
  ["Terraform", "DevOps", ["terraform", "infrastructure as code", "iac"]],
  ["Ansible", "DevOps", ["ansible"]],
  ["Monitoring", "DevOps", ["monitoring", "prometheus", "grafana", "observability", "logging"]],
  ["Deployment", "DevOps", ["deployed", "deploy", "deployment", "hosted", "vercel", "netlify", "heroku", "render", "live at", "github pages"]],
  ["Networking", "DevOps", ["networking", "tcp/ip", "dns", "http", "subnet"]],
  ["Cloud Computing", "Cloud", ["cloud computing", "cloud"]],

  // Testing & quality
  ["Testing", "Quality", ["testing", "unit test", "unit tests", "unit testing", "test cases", "tdd", "test coverage"]],
  ["Jest", "Quality", ["jest"], ["Testing"]],
  ["React Testing Library", "Quality", ["react testing library", "rtl", "testing-library"], ["Testing", "React"]],
  ["Cypress", "Quality", ["cypress", "e2e tests", "end-to-end tests", "playwright"], ["Testing"]],
  ["PyTest", "Quality", ["pytest"], ["Testing", "Python"]],
  ["Debugging", "Quality", ["debugging", "debugged", "devtools", "chrome devtools", "bug fixes", "fixed bugs"]],
  ["Code Review", "Quality", ["code review", "code reviews", "reviewed code"]],
  ["Clean Code", "Quality", ["clean code", "refactoring", "refactored", "eslint", "prettier", "linting"]],

  // CS fundamentals
  ["Data Structures", "CS Fundamentals", ["data structures", "dsa", "linked list", "trees", "graphs", "hashmap"]],
  ["Algorithms", "CS Fundamentals", ["algorithms", "dynamic programming", "sorting", "leetcode", "competitive programming", "codeforces", "codechef"]],
  ["OOP", "CS Fundamentals", ["oop", "object oriented", "object-oriented", "oops"]],
  ["Operating Systems", "CS Fundamentals", ["operating systems", "os concepts", "process scheduling"]],
  ["Computer Networks", "CS Fundamentals", ["computer networks", "osi model"]],
  ["System Design", "CS Fundamentals", ["system design", "scalability", "load balancing", "architecture"]],
  ["Design Patterns", "CS Fundamentals", ["design patterns", "mvc", "singleton"]],

  // Data / analytics
  ["Excel", "Data", ["excel", "ms excel", "spreadsheets", "spreadsheet", "pivot tables", "pivot table", "vlookup", "xlookup", "google sheets"]],
  ["Power BI", "Data", ["power bi", "powerbi", "dax"], ["Data Visualization"]],
  ["Tableau", "Data", ["tableau"], ["Data Visualization"]],
  ["Looker Studio", "Data", ["looker", "google data studio", "data studio"], ["Data Visualization"]],
  ["Data Visualization", "Data", ["data visualization", "data visualisation", "dashboards", "dashboard", "charts", "visualized", "visualised", "plots", "matplotlib", "seaborn", "plotly"]],
  ["Data Analysis", "Data", ["data analysis", "analyzed", "analysed", "analytics", "insights", "exploratory data analysis", "eda", "trends"]],
  ["Data Cleaning", "Data", ["data cleaning", "cleaned", "data wrangling", "missing values", "preprocessing", "data preprocessing", "outliers"]],
  ["Pandas", "Data", ["pandas", "dataframe", "dataframes"], ["Python", "Data Analysis"]],
  ["NumPy", "Data", ["numpy"], ["Python"]],
  ["Statistics", "Data", ["statistics", "statistical", "hypothesis testing", "ab testing", "regression analysis", "probability", "t-test", "p-value"]],
  ["Jupyter", "Data", ["jupyter", "notebook", "notebooks", "colab", "google colab"]],
  ["ETL", "Data", ["etl", "data pipeline", "data pipelines", "airflow"]],
  ["Spark", "Data", ["spark", "pyspark", "databricks"]],
  ["Business Intelligence", "Data", ["business intelligence", "kpi", "kpis", "metrics reporting"]],
  ["Data Storytelling", "Data", ["data storytelling", "presented findings", "stakeholder presentation"]],
  ["Web Analytics", "Data", ["google analytics", "mixpanel", "amplitude", "funnel analysis"]],

  // ML / AI
  ["Machine Learning", "ML/AI", ["machine learning", "ml", "predictive model", "classification model", "regression model", "trained a model", "random forest", "xgboost", "decision tree", "logistic regression", "linear regression", "svm", "k-means", "clustering"]],
  ["Deep Learning", "ML/AI", ["deep learning", "neural network", "neural networks", "cnn", "rnn", "lstm", "transformers"], ["Machine Learning"]],
  ["scikit-learn", "ML/AI", ["scikit-learn", "sklearn", "scikit learn"], ["Machine Learning", "Python"]],
  ["TensorFlow", "ML/AI", ["tensorflow", "keras", "tf.keras"], ["Deep Learning"]],
  ["PyTorch", "ML/AI", ["pytorch", "torch"], ["Deep Learning"]],
  ["NLP", "ML/AI", ["nlp", "natural language processing", "sentiment analysis", "text classification", "tokenization", "spacy", "nltk"], ["Machine Learning"]],
  ["Computer Vision", "ML/AI", ["computer vision", "opencv", "image classification", "object detection", "yolo"], ["Machine Learning"]],
  ["LLMs", "ML/AI", ["llm", "llms", "large language model", "large language models", "gpt", "chatgpt api", "openai api", "claude api", "gemini api"]],
  ["Generative AI", "ML/AI", ["generative ai", "genai", "gen ai", "gen-ai"], ["LLMs"]],
  ["Prompt Engineering", "ML/AI", ["prompt engineering", "prompt design", "few-shot prompting"], ["LLMs"]],
  ["RAG", "ML/AI", ["=RAG", "retrieval augmented generation", "retrieval-augmented generation", "langchain", "llamaindex"], ["LLMs"]],
  ["Agentic AI", "ML/AI", ["agentic ai", "ai agents", "llm agents", "multi-agent", "tool calling", "function calling"], ["LLMs"]],
  ["Feature Engineering", "ML/AI", ["feature engineering", "feature selection", "one-hot", "encoding categorical"], ["Machine Learning"]],
  ["Model Evaluation", "ML/AI", ["model evaluation", "accuracy", "precision", "recall", "f1", "f1-score", "roc", "auc", "confusion matrix", "cross-validation", "cross validation"], ["Machine Learning"]],
  ["MLOps", "ML/AI", ["mlops", "model deployment", "mlflow"], ["Machine Learning"]],
  ["Hugging Face", "ML/AI", ["hugging face", "huggingface"], ["NLP"]],
  ["Recommendation Systems", "ML/AI", ["recommendation system", "recommender", "collaborative filtering"], ["Machine Learning"]],
  ["Time Series", "ML/AI", ["time series", "forecasting", "arima", "prophet"], ["Statistics"]],
  ["Streamlit", "ML/AI", ["streamlit", "gradio"], ["Python"]],

  // Design
  ["Figma", "Design", ["figma", "figjam"]],
  ["UI Design", "Design", ["ui design", "user interface", "visual design", "ui/ux", "ui ux", "interface design", "mockups", "mockup"]],
  ["UX Research", "Design", ["ux research", "user research", "user interviews", "usability testing", "personas", "surveys"]],
  ["Wireframing", "Design", ["wireframe", "wireframes", "wireframing", "low-fidelity", "lo-fi"]],
  ["Prototyping", "Design", ["prototype", "prototypes", "prototyping", "clickable prototype", "high-fidelity", "hi-fi"]],
  ["Design Systems", "Design", ["design system", "design systems", "component library", "style guide"]],
  ["Adobe XD", "Design", ["adobe xd"]],
  ["Adobe Photoshop", "Design", ["photoshop"]],
  ["Adobe Illustrator", "Design", ["illustrator"]],
  ["Canva", "Design", ["canva"]],
  ["Typography", "Design", ["typography", "type scale"]],
  ["Interaction Design", "Design", ["interaction design", "micro-interactions", "microinteractions", "user flows", "user flow"]],
  ["Information Architecture", "Design", ["information architecture", "card sorting", "sitemap"]],

  // Product
  ["Product Management", "Product", ["product management", "product manager", "product roadmap", "roadmap", "prd", "product requirements"]],
  ["User Stories", "Product", ["user stories", "user story", "acceptance criteria", "backlog"]],
  ["Market Research", "Product", ["market research", "competitive analysis", "competitor analysis", "market sizing", "tam"]],
  ["Product Analytics", "Product", ["product analytics", "retention", "cohort", "cohorts", "dau", "mau", "north star metric"], ["Data Analysis"]],
  ["Prioritization", "Product", ["prioritization", "prioritisation", "rice", "moscow", "kano"]],
  ["Go-to-Market", "Product", ["go-to-market", "gtm", "launch plan", "product launch"]],
  ["Agile", "Product", ["agile", "scrum", "sprint", "sprints", "kanban", "jira"]],
  ["Customer Discovery", "Product", ["customer discovery", "customer interviews", "problem interviews"]],
  ["Experimentation", "Product", ["experimentation", "experiments", "hypothesis-driven"]],
  ["Wireflow Docs", "Product", ["wireflows", "spec docs"]],

  // Soft / professional
  ["Communication", "Professional", ["communication", "presented", "presentation", "public speaking", "wrote documentation", "documentation"]],
  ["Leadership", "Professional", ["led", "lead", "leader", "leadership", "captain", "head of", "president", "coordinated a team", "managed a team", "mentored"]],
  ["Teamwork", "Professional", ["team of", "collaborated", "collaboration", "cross-functional", "teamwork", "worked with"]],
  ["Problem Solving", "Professional", ["problem solving", "problem-solving", "solved"]],
  ["Project Management", "Professional", ["project management", "managed timelines", "deadlines", "stakeholders", "trello", "asana", "notion"]],
  ["Event Management", "Professional", ["organized an event", "organised an event", "event management", "hackathon organizer", "fest coordinator"]],
  ["Technical Writing", "Professional", ["technical writing", "blog posts", "wrote articles", "readme", "medium articles"]],
  ["Mentoring", "Professional", ["mentoring", "mentored", "taught", "tutored", "teaching assistant"]],
  ["Time Management", "Professional", ["time management", "multitasking"]],
  ["Stakeholder Management", "Professional", ["stakeholder management", "client communication", "clients"]],

  // Engineering (career switchers)
  ["AutoCAD", "Engineering", ["autocad", "auto cad"]],
  ["SolidWorks", "Engineering", ["solidworks", "solid works"]],
  ["CAD", "Engineering", ["cad", "3d modelling", "3d modeling", "catia", "creo", "fusion 360"]],
  ["ANSYS", "Engineering", ["ansys", "fea", "finite element"]],
  ["Manufacturing", "Engineering", ["manufacturing", "production line", "shop floor", "lean", "six sigma", "kaizen"]],
  ["Quality Control", "Engineering", ["quality control", "quality assurance", "qc", "inspection", "root cause analysis"]],
  ["Thermodynamics", "Engineering", ["thermodynamics", "heat transfer"]],
  ["IoT", "Engineering", ["iot", "internet of things", "arduino", "raspberry pi", "esp32", "sensors"]],
  ["Embedded Systems", "Engineering", ["embedded", "embedded systems", "microcontroller", "firmware"]],
  ["Robotics", "Engineering", ["robotics", "ros", "robot"]],
  ["Process Optimization", "Engineering", ["process optimization", "process improvement", "optimized the process", "reduced downtime", "efficiency"]],
  ["Supply Chain", "Engineering", ["supply chain", "inventory", "logistics", "procurement"]],

  // Security
  ["Web Security", "Security", ["xss", "csrf", "owasp", "sql injection", "web security", "input validation", "sanitization"]],
  ["Cryptography", "Security", ["cryptography", "encryption", "hashing", "bcrypt"]],
  ["Cybersecurity", "Security", ["cybersecurity", "cyber security", "penetration testing", "pentesting", "ethical hacking"]],

  // Misc tools
  ["Postman", "Tools", ["postman", "insomnia"], ["REST APIs"]],
  ["VS Code", "Tools", ["vs code", "vscode"]],
  ["npm", "Tools", ["npm", "yarn", "pnpm"]],
  ["Notion", "Tools", ["notion"]],
  ["Slack", "Tools", ["slack"]],
  ["Markdown", "Tools", ["markdown"]],
  ["Blockchain", "Tools", ["blockchain", "web3", "ethereum", "smart contracts"]],
  ["Open Source", "Professional", ["open source", "open-source", "hacktoberfest", "gsoc", "contributed to"]],
  ["SEO", "Tools", ["seo", "search engine optimization", "meta tags"]],
  ["CMS", "Tools", ["wordpress", "cms", "contentful", "sanity", "strapi"]],
  ["Internationalization", "Frontend", ["i18n", "internationalization", "localization"]],
  ["Forms & Validation", "Frontend", ["form validation", "react hook form", "formik", "zod", "yup", "forms"]],
  ["Local Storage", "Frontend", ["localstorage", "local storage", "sessionstorage", "indexeddb"]],
  ["Maps & Geolocation", "Frontend", ["google maps", "leaflet", "mapbox", "geolocation"]],
  ["Animations", "Frontend", ["animation", "animations", "css animations", "gsap", "lottie"]],
  ["Cross-browser Compatibility", "Frontend", ["cross-browser", "cross browser", "browser compatibility"]],
  ["Component Design", "Frontend", ["reusable components", "component-based", "components"]],
  ["Dark Mode", "Frontend", ["dark mode", "theme toggle", "theming"]],
  ["CRUD", "Backend", ["crud", "create, read, update", "add, edit, delete"]],
  ["File Uploads", "Backend", ["file upload", "file uploads", "image upload", "cloudinary", "multer"]],
  ["Email Integration", "Backend", ["nodemailer", "sendgrid", "email notifications"]],
  ["Search", "Backend", ["search feature", "search functionality", "full-text search", "filtering"]],
  ["Pagination", "Backend", ["pagination", "infinite scroll"]],
  ["Rate Limiting", "Backend", ["rate limiting", "rate limit", "throttling"]],
  ["Cron Jobs", "Backend", ["cron", "scheduled jobs", "scheduler"]],
  ["ORM", "Database", ["orm", "sequelize", "typeorm", "sqlalchemy", "hibernate"], ["Databases"]],
  ["Data Warehousing", "Data", ["data warehouse", "snowflake", "redshift", "star schema"]],
  ["A/B Testing", "Data", ["a/b test", "a/b testing", "split test", "split testing"], ["Statistics"]],
  ["Survey Analysis", "Data", ["survey analysis", "survey data", "questionnaire"]],
  ["Financial Modeling", "Data", ["financial model", "financial modeling", "dcf", "valuation"]],
  ["Geospatial Analysis", "Data", ["geospatial", "gis", "qgis"]],
  ["Big Data", "Data", ["big data", "hadoop", "hive"]],
  ["Web Development", "Frontend", ["web development", "web developer", "website", "websites", "web app", "web application"]],
  ["Full-stack Development", "Backend", ["full stack", "full-stack", "mern", "mean stack"]],
  ["Mobile Development", "Mobile", ["mobile app", "mobile application", "app development"]],
  ["Game Development", "Tools", ["unity", "unreal", "game development", "godot"]],
  ["AR/VR", "Tools", ["augmented reality", "virtual reality", "ar/vr", "arcore", "vuforia"]],
  ["Chrome Extensions", "Frontend", ["chrome extension", "browser extension"]],
  ["CLI Tools", "Tools", ["cli tool", "command-line tool"]],
  ["Scripting", "Tools", ["automation script", "automated", "automation", "scripting"]],
  ["Regex", "Tools", ["regex", "regular expressions"]],
  ["JSON", "Tools", ["json"]],
  ["XML", "Tools", ["xml"]],
  ["YAML", "Tools", ["yaml"]],
  ["Shell", "Tools", ["powershell"]],
  ["Excel VBA", "Data", ["vba", "macros"], ["Excel"]],
  ["Power Query", "Data", ["power query"], ["Excel"]],
  ["SPSS", "Data", ["spss"], ["Statistics"]],
  ["SAS", "Data", ["=SAS"], ["Statistics"]],
  ["Minitab", "Data", ["minitab"], ["Statistics"]],
  ["Linear Algebra", "CS Fundamentals", ["linear algebra", "matrices"]],
  ["Calculus", "CS Fundamentals", ["calculus", "optimization techniques"]],
  ["Discrete Math", "CS Fundamentals", ["discrete math", "discrete mathematics"]],
  ["DBMS Concepts", "CS Fundamentals", ["acid", "transactions", "indexing"], ["Databases"]],
  ["Concurrency", "CS Fundamentals", ["concurrency", "multithreading", "async/await", "promises"]],
  ["Memory Management", "CS Fundamentals", ["memory management", "garbage collection", "pointers"]],
  ["Compilers", "CS Fundamentals", ["compiler", "compilers", "parsing"]],
  ["Web3 Wallets", "Tools", ["metamask", "wallet connect"]],
  ["Customer Support", "Professional", ["customer support", "customer service", "helpdesk"]],
  ["Business Development", "Professional", ["sales role", "inside sales", "business development", "lead generation"]],
  ["Marketing", "Professional", ["marketing", "social media", "content marketing", "campaigns", "growth"]],
  ["Content Writing", "Professional", ["content writing", "copywriting", "blogging"]],
  ["Negotiation", "Professional", ["negotiation", "negotiated"]],
  ["Critical Thinking", "Professional", ["critical thinking", "analytical thinking"]],
  ["Adaptability", "Professional", ["adaptability", "fast learner", "quick learner", "self-taught", "self taught"]],
  ["Ownership", "Professional", ["ownership", "end-to-end", "end to end", "from scratch"]],
  ["Research", "Professional", ["research paper", "published", "literature review", "research"]],
  ["Hindi", "Languages", ["hindi"]],
  ["English", "Languages", ["english"]],
  // Added: more tools students list (checked for synonym clashes)
  ["SQL Server", "Database", ["sql server", "mssql", "t-sql"], ["SQL", "Databases"]],
  ["DynamoDB", "Database", ["dynamodb"], ["NoSQL", "Databases", "AWS"]],
  ["Cassandra", "Database", ["cassandra"], ["NoSQL", "Databases"]],
  ["gRPC", "Backend", ["grpc"], ["API Design"]],
  ["Reinforcement Learning", "ML/AI", ["reinforcement learning"], ["Machine Learning"]],
  ["Lean Manufacturing", "Engineering", ["lean manufacturing"], ["Manufacturing"]],
  ["React Router", "Frontend", ["react router", "react-router"], ["React"]],
  ["React Query", "Frontend", ["react query", "tanstack query"], ["React"]],
  ["Storybook", "Frontend", ["storybook"], ["Component Design"]],
  ["Styled Components", "Frontend", ["styled-components", "styled components"], ["CSS"]],
  ["Jetpack Compose", "Mobile", ["jetpack compose"], ["Android", "Kotlin"]],
  ["Mocha", "Quality", ["mocha", "chai"], ["Testing"]],
  ["JUnit", "Quality", ["junit"], ["Testing", "Java"]],
  ["Load Testing", "Quality", ["load testing", "jmeter"], ["Testing"]],
  ["Microsoft Office", "Tools", ["ms office", "microsoft office"]],
  ["PowerPoint", "Tools", ["powerpoint", "google slides"], ["Communication"]],
  ["Webflow", "Design", ["webflow"]],
  ["Shopify", "Tools", ["shopify"]],
  ["Zapier", "Tools", ["zapier"]],
  ["Cloudflare", "Cloud", ["cloudflare"]],
  ["Pydantic", "Backend", ["pydantic"], ["Python"]],
  ["Celery", "Backend", ["celery"], ["Message Queues", "Python"]],
  ["Recharts", "Frontend", ["recharts"], ["Data Visualization", "React"]],
  ["shadcn/ui", "Frontend", ["shadcn", "radix ui"], ["Component Design"]],
  ["Chakra UI", "Frontend", ["chakra ui"], ["Component Design"]],
  ["Ant Design", "Frontend", ["ant design", "antd"], ["Component Design"]],
  ["Gatsby", "Frontend", ["gatsby"], ["React"]],
  ["WebRTC", "Backend", ["webrtc"]],
  ["SciPy", "Data", ["scipy"], ["Python", "Statistics"]],
  ["Polars", "Data", ["polars"], ["Data Analysis"]],
  ["Speech Recognition", "ML/AI", ["speech recognition", "speech-to-text"], ["Deep Learning"]],
  ["Vector Databases", "Database", ["vector database", "pinecone", "chromadb", "faiss", "pgvector"], ["Databases"]],
  ["Neo4j", "Database", ["neo4j", "graph database"], ["Databases", "NoSQL"]],
  ["Twilio", "Backend", ["twilio"]],
  ["Blender", "Design", ["blender 3d", "blender"]],
  ["After Effects", "Design", ["after effects"], ["Animations"]],
  ["Video Editing", "Design", ["premiere pro", "video editing", "davinci resolve"]],
  ["PLC Programming", "Engineering", ["plc programming", "ladder logic"], ["Embedded Systems"]],
  ["CNC Programming", "Engineering", ["cnc programming", "g-code"], ["Manufacturing"]],
  ["Power Automate", "Tools", ["power automate"], ["Process Optimization"]],
  ["SAP", "Tools", ["=SAP"], ["Supply Chain"]],
];

export type TaxonomySkill = { name: string; category: string; synonyms: string[]; implies: string[] };

export const TAXONOMY: TaxonomySkill[] = ROWS.map(([name, category, synonyms, implies]) => ({
  name,
  category,
  synonyms: Array.from(new Set([name.toLowerCase(), ...synonyms])),
  implies: implies ?? [],
}));

const BY_NAME = new Map(TAXONOMY.map((s) => [s.name.toLowerCase(), s]));

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

type Matcher = { skill: TaxonomySkill; re: RegExp };
const MATCHERS: Matcher[] = TAXONOMY.flatMap((skill) =>
  skill.synonyms.map((syn) => {
    const cs = syn.startsWith("=");
    const raw = cs ? syn.slice(1) : syn;
    const body = escapeRe(raw).replace(/\\ /g, "[\\s-]?").replace(/ /g, "[\\s-]?");
    return { skill, re: new RegExp(`(?<![A-Za-z0-9+#.])${body}(?![A-Za-z0-9+#])`, cs ? "" : "i") };
  }),
);

/** Ambiguous single-token synonyms only count in skill-dense context (lists, tech lines). */
const WEAK = new Set(["api", "apis", "auth", "session", "sessions", "cloud", "event", "lead", "led", "forms", "components", "cache", "notebook", "notebooks", "trends", "efficiency", "research", "growth", "clients", "solved", "dashboard", "dashboard", "charts", "plots", "insights", "automated", "automation", "parsing", "json", "torch", "rest", "py", "ts", "js", "ml", "deploy", "hosted", "organized", "organised", "worked with", "terminal", "http", "retention", "roadmap", "backlog", "presentation", "presented", "documentation", "sprint", "sprints", "accuracy", "precision", "recall", "f1", "transactions", "indexing", "promises", "pointers", "matrices", "inventory", "inspection", "robot", "embedded", "sensors", "cad"]);

export type SkillHit = { skill: TaxonomySkill; synonym: string };

/** Find every taxonomy skill mentioned in a line of text. Longer matches win over overlapping shorter ones. */
export function findSkills(text: string, opts: { strict?: boolean } = {}): SkillHit[] {
  type Span = SkillHit & { start: number; end: number };
  const spans: Span[] = [];
  for (const m of MATCHERS) {
    const match = m.re.exec(text);
    if (!match) continue;
    const syn = match[0].toLowerCase();
    if (opts.strict && WEAK.has(syn)) continue;
    spans.push({ skill: m.skill, synonym: syn, start: match.index, end: match.index + match[0].length });
  }
  spans.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);
  const accepted: Span[] = [];
  for (const sp of spans) {
    if (accepted.some((a) => a.skill.name === sp.skill.name)) continue;
    if (accepted.some((a) => sp.start < a.end && a.start < sp.end)) continue;
    accepted.push(sp);
  }
  return accepted.sort((a, b) => a.start - b.start).map(({ skill, synonym }) => ({ skill, synonym }));
}

export function canonical(name: string): string {
  const direct = BY_NAME.get(name.toLowerCase().trim());
  if (direct) return direct.name;
  const hit = findSkills(name)[0];
  return hit ? hit.skill.name : name.trim();
}

export function categoryOf(name: string): string {
  return BY_NAME.get(canonical(name).toLowerCase())?.category ?? "Other";
}

export function impliesOf(name: string): string[] {
  return BY_NAME.get(canonical(name).toLowerCase())?.implies ?? [];
}

/** Skills that, if proven, count as related evidence for `name` (children that imply it). */
export function childrenOf(name: string): string[] {
  const c = canonical(name);
  return TAXONOMY.filter((s) => s.implies.includes(c)).map((s) => s.name);
}

export const TAXONOMY_SIZE = TAXONOMY.length;
