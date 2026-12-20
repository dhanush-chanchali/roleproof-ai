export type SampleCandidate = {
  id: string;
  name: string;
  tagline: string;
  githubUser: string;
  defaultJobId: string;
  techsnapIds: string[];
  portfolioText: string;
  resumeText: string;
  avatarHue: number;
};

export const SAMPLE_CANDIDATES: SampleCandidate[] = [
  {
    id: "priya",
    name: "Priya Sharma",
    tagline: "CSE fresher → Frontend",
    githubUser: "priya-codes",
    defaultJobId: "frontend-intern",
    techsnapIds: ["ts-quiz-js", "ts-art-jwt", "ts-art-grid"],
    avatarHue: 330,
    portfolioText: "",
    resumeText: `PRIYA SHARMA
Aspiring Frontend Developer | B.Tech CSE 2025
priya.sharma@example.com | github.com/priya-codes | Bengaluru, India

SUMMARY
Final-year CSE student who enjoys building clean, fast web interfaces. Looking for a frontend internship where I can ship real features.

EDUCATION
B.Tech in Computer Science and Engineering, RV Institute of Technology, Bengaluru | 2021 – 2025 | CGPA 8.4

SKILLS
Languages: JavaScript, TypeScript, HTML, CSS, Python
Frameworks & Libraries: React, Redux, Node.js, Tailwind CSS
Tools: Git, Figma, Firebase, VS Code

PROJECTS
Udbhav Fest Website | React, Firebase
- Built the official website for our college tech fest with login for participants and event registration.
- Registration flow handled 1,200+ sign-ups across 18 events during fest week.
- Worked with a team of 4 and coordinated with the design club on the UI.

Weather Dashboard | JavaScript, CSS
- Built a weather dashboard that fetches live data from the OpenWeather API and shows a 5-day forecast chart.
- Made the layout responsive so it works on mobile.

Personal Portfolio | HTML, CSS
- Designed and coded my personal portfolio site and deployed it on Netlify.

EXPERIENCE
Web Development Intern, Pixelcraft Studios, Bengaluru | May 2024 – Jul 2024
- Worked on landing pages for clients.
- Fixed UI bugs and helped improve page load time.

ACHIEVEMENTS
- Finalist, Smart India Hackathon 2023
- Solved 250+ problems on LeetCode`,
  },
  {
    id: "arjun",
    name: "Arjun Mehta",
    tagline: "Data / ML student",
    githubUser: "arjun-ml",
    defaultJobId: "data-analyst",
    techsnapIds: ["ts-quiz-sql", "ts-art-eda"],
    avatarHue: 205,
    portfolioText: "Kaggle notebook: 'Zomato Bengaluru restaurant EDA' – bronze medal, 40 upvotes. Cleaned 50k rows, built rating-vs-cost charts with seaborn.",
    resumeText: `ARJUN MEHTA
Data Science Student | B.Sc. Statistics & Computer Science
arjun.mehta@example.com | github.com/arjun-ml | Pune, India

EDUCATION
B.Sc. in Statistics and Computer Science, Fergusson College, Pune | 2022 – 2025 | 8.9 CGPA

TECHNICAL SKILLS
Python, SQL, Pandas, NumPy, scikit-learn, TensorFlow, Tableau, Power BI, Excel, Statistics, Machine Learning

PROJECTS
Customer Churn Prediction | Python, scikit-learn
- Trained a random forest model on 7,000 telecom customer records to predict churn.
- Handled missing values and encoded categorical features before training.
- Reported precision and recall to compare models.

IPL Match Analysis | Python, Pandas
- Analyzed 12 seasons of IPL ball-by-ball data to find trends in toss decisions and win rates.
- Created charts showing team performance by venue.

Sales Dashboard for Family Business | Excel
- Built an Excel dashboard with pivot tables to track monthly sales for my family's hardware store.
- Owner now reviews it every week to decide what stock to reorder.

EXPERIENCE
Research Assistant, Department of Statistics, Fergusson College | Jan 2024 – Apr 2024
- Cleaned and analyzed survey data from 600 students for a faculty study on study habits.
- Presented findings to the department in a short report.

CERTIFICATIONS
- Google Data Analytics (Coursera)`,
  },
  {
    id: "sneha",
    name: "Sneha Iyer",
    tagline: "Mechanical → Software",
    githubUser: "sneha-builds",
    defaultJobId: "backend-node",
    techsnapIds: ["ts-art-rest"],
    avatarHue: 160,
    portfolioText: "",
    resumeText: `SNEHA IYER
Mechanical Engineer transitioning to Software Development
sneha.iyer@example.com | github.com/sneha-builds | Chennai, India

PROFILE
Mechanical engineer with 2 years in manufacturing, now building backend projects. Self-taught in JavaScript and Node.js through online courses and side projects.

EDUCATION
B.E. in Mechanical Engineering, SSN College of Engineering, Chennai | 2018 – 2022 | 7.8 CGPA

EXPERIENCE
Graduate Engineer Trainee, Lucas Auto Components, Chennai | Jul 2022 – Jun 2024
- Monitored production line quality and did root cause analysis for recurring defects.
- Automated the daily shift report using Excel macros, saving 5 hours per week.
- Coordinated with a team of 12 operators across two shifts.

SKILLS
JavaScript, Node.js, Express, MongoDB, SQL, Docker, AWS, Git, AutoCAD, SolidWorks, Excel

PROJECTS
Inventory Tracker API | Node.js, Express, MongoDB
- Built a REST API for tracking spare-part inventory with add, edit, delete endpoints.
- Added login so only supervisors can update stock levels.

Machine Downtime Logger | JavaScript
- Built a small web app for operators to log machine downtime, stored in the browser.
- Used it to spot the 3 machines causing 60% of downtime.

COURSES
- The Complete Node.js Developer Course (Udemy)
- CS50x (edX) – in progress`,
  },
];

export const getSample = (id: string) => SAMPLE_CANDIDATES.find((c) => c.id === id);
