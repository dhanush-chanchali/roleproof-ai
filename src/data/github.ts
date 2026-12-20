export type MockRepo = {
  name: string;
  description: string;
  languages: string[];
  topics: string[];
  stars: number;
  lastCommit: string;
  readme: string;
};

export const MOCK_GITHUB: Record<string, MockRepo[]> = {
  "priya-codes": [
    {
      name: "udbhav-fest-site",
      description: "Official website for Udbhav 2024 tech fest",
      languages: ["JavaScript", "CSS", "HTML"],
      topics: ["react", "firebase", "authentication"],
      stars: 14,
      lastCommit: "2024-11-02",
      readme:
        "Udbhav 2024 fest website built with React and Firebase Authentication. Features participant login with email/password, protected registration pages, and an admin dashboard listing registrations. Hosted on Firebase Hosting.",
    },
    {
      name: "weather-dash",
      description: "Weather dashboard with 5-day forecast",
      languages: ["JavaScript", "CSS", "HTML"],
      topics: ["openweather", "chartjs"],
      stars: 6,
      lastCommit: "2024-08-19",
      readme:
        "Fetches current weather and a 5-day forecast from the OpenWeather REST API using fetch and async/await. Forecast is drawn with Chart.js. Responsive layout with CSS grid and media queries.",
    },
    {
      name: "react-todo",
      description: "Todo app with React hooks",
      languages: ["JavaScript", "CSS"],
      topics: ["react", "hooks"],
      stars: 2,
      lastCommit: "2024-03-11",
      readme: "A todo list built with React hooks (useState, useEffect). Todos persist in localStorage. Filter by done / pending.",
    },
    {
      name: "portfolio",
      description: "My personal portfolio",
      languages: ["HTML", "CSS"],
      topics: ["portfolio"],
      stars: 1,
      lastCommit: "2024-12-01",
      readme: "Personal portfolio built with HTML and CSS. Deployed on Netlify.",
    },
    {
      name: "dsa-practice",
      description: "LeetCode solutions",
      languages: ["Python", "C++"],
      topics: ["leetcode", "algorithms"],
      stars: 3,
      lastCommit: "2024-12-10",
      readme: "250+ LeetCode solutions in Python and C++, organized by data structures and algorithms topic.",
    },
  ],
  "arjun-ml": [
    {
      name: "telecom-churn",
      description: "Churn prediction with random forests",
      languages: ["Jupyter Notebook", "Python"],
      topics: ["scikit-learn", "machine-learning", "pandas"],
      stars: 9,
      lastCommit: "2024-10-14",
      readme:
        "Predicting telecom customer churn on 7,043 records. Data cleaning with Pandas (missing values, one-hot encoding), random forest and logistic regression with scikit-learn, evaluation with precision, recall and confusion matrix.",
    },
    {
      name: "ipl-analysis",
      description: "12 seasons of IPL data",
      languages: ["Jupyter Notebook", "Python"],
      topics: ["pandas", "data-visualization", "eda"],
      stars: 21,
      lastCommit: "2024-06-02",
      readme:
        "Exploratory data analysis of IPL ball-by-ball data 2008–2019 with Pandas, Matplotlib and Seaborn. Toss decision trends, venue win rates and player strike-rate charts.",
    },
    {
      name: "sql-practice",
      description: "SQL exercises",
      languages: ["SQL"],
      topics: ["sql", "postgresql"],
      stars: 2,
      lastCommit: "2024-09-21",
      readme: "Solutions to 60 SQL exercises on PostgreSQL: joins, group by, subqueries and window functions.",
    },
    {
      name: "mnist-playground",
      description: "First steps with neural nets",
      languages: ["Python"],
      topics: ["tensorflow", "deep-learning"],
      stars: 1,
      lastCommit: "2023-12-30",
      readme: "Following a TensorFlow Keras tutorial to classify MNIST digits.",
    },
  ],
  "sneha-builds": [
    {
      name: "inventory-tracker-api",
      description: "REST API for spare-part inventory",
      languages: ["JavaScript"],
      topics: ["nodejs", "express", "mongodb", "jwt"],
      stars: 4,
      lastCommit: "2024-11-20",
      readme:
        "Node.js + Express REST API with MongoDB (Mongoose). CRUD endpoints for parts and stock levels. JWT authentication; only users with the supervisor role can update stock.",
    },
    {
      name: "downtime-logger",
      description: "Log machine downtime in the browser",
      languages: ["JavaScript", "HTML", "CSS"],
      topics: ["localstorage"],
      stars: 1,
      lastCommit: "2024-05-06",
      readme: "Vanilla JavaScript app storing downtime entries in localStorage, with a summary table by machine.",
    },
    {
      name: "cs50-problem-sets",
      description: "CS50x problem sets",
      languages: ["C", "Python"],
      topics: ["cs50"],
      stars: 0,
      lastCommit: "2024-12-05",
      readme: "My solutions to CS50x problem sets in C and Python.",
    },
    {
      name: "node-course-notes",
      description: "Notes from the Node.js course",
      languages: ["JavaScript"],
      topics: ["nodejs"],
      stars: 0,
      lastCommit: "2024-02-18",
      readme: "Course exercises: a weather CLI tool, a notes app and a task manager API with Express.",
    },
  ],
};
