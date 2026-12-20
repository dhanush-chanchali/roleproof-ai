export type SampleJob = { id: string; title: string; company: string; text: string };

export const SAMPLE_JOBS: SampleJob[] = [
  {
    id: "frontend-intern",
    title: "Frontend Developer Intern",
    company: "Techsnap",
    text: `Frontend Developer Intern – Techsnap (Bengaluru / Remote, 6 months)

About the role
You'll build learner-facing features for the Techsnap web app with our product and design team.

Responsibilities
- Build reusable React components from Figma designs
- Integrate REST APIs and handle authentication flows (login, sessions, protected pages)
- Make every page responsive and accessible
- Write unit tests for the components you ship
- Review pull requests with the team

Must have
- Strong JavaScript (ES6+) fundamentals
- React (hooks, state, props)
- HTML and CSS, including responsive design
- Experience calling REST APIs
- Authentication basics (login flows, sessions or JWT)
- Git and GitHub
- Unit testing with Jest or React Testing Library

Nice to have
- TypeScript
- Next.js
- Accessibility (WCAG)
- Figma`,
  },
  {
    id: "backend-node",
    title: "Backend Developer (Node.js)",
    company: "Student Tribe",
    text: `Backend Developer (Node.js) – Student Tribe, Chennai (Entry level)

Responsibilities
- Design and build REST APIs for the st. Gigs marketplace
- Model data in MongoDB and PostgreSQL
- Implement authentication and role-based authorization
- Containerize services with Docker and deploy to AWS
- Write tests for API endpoints

Must have
- JavaScript and Node.js
- Express.js
- REST API design
- MongoDB or another database
- Authentication (JWT / sessions)
- Git

Nice to have
- Docker
- AWS
- PostgreSQL
- Testing with Jest
- TypeScript`,
  },
  {
    id: "data-analyst",
    title: "Data Analyst",
    company: "Techsnap",
    text: `Data Analyst – Techsnap Insights team (Bengaluru, Entry level)

Responsibilities
- Analyze learner engagement data to find trends and opportunities
- Build and maintain dashboards in Tableau or Power BI for product and leadership
- Write SQL queries against our data warehouse
- Clean and prepare messy datasets
- Present findings and recommendations to stakeholders

Must have
- SQL (joins, aggregations, window functions)
- Python with Pandas for data analysis
- Data cleaning
- Data visualization and dashboards (Tableau or Power BI)
- Statistics fundamentals (hypothesis testing, A/B testing)
- Excel

Nice to have
- Data storytelling and presentation skills
- Product analytics (retention, cohorts)
- Machine learning basics`,
  },
  {
    id: "ml-intern",
    title: "Machine Learning Intern",
    company: "Techsnap AI Lab",
    text: `Machine Learning Intern – Techsnap AI Lab (Remote)

Responsibilities
- Train and evaluate models that recommend learning content
- Build feature pipelines in Python
- Run experiments and report model metrics
- Deploy models behind simple APIs

Must have
- Python
- Machine learning with scikit-learn
- Pandas and NumPy
- Model evaluation (precision, recall, cross-validation)
- Feature engineering
- Statistics

Nice to have
- Deep learning with PyTorch or TensorFlow
- NLP
- Recommendation systems
- Git`,
  },
  {
    id: "fullstack-sde1",
    title: "Full-stack SDE-1",
    company: "Student Tribe",
    text: `Full-stack Software Engineer (SDE-1) – Student Tribe, Bengaluru

Responsibilities
- Ship end-to-end features across React frontend and Node.js backend
- Design REST APIs and database schemas
- Own deployment and monitoring for your features
- Write tests and review code

Must have
- JavaScript / TypeScript
- React
- Node.js and Express.js
- SQL or MongoDB databases
- REST APIs
- Authentication
- Git
- Testing

Nice to have
- Next.js
- Docker
- CI/CD
- AWS
- System design basics`,
  },
  {
    id: "devops-intern",
    title: "DevOps Intern",
    company: "Techsnap",
    text: `DevOps Intern – Techsnap Platform team (Hyderabad)

Responsibilities
- Maintain CI/CD pipelines with GitHub Actions
- Containerize services with Docker and run them on Kubernetes
- Manage AWS infrastructure with Terraform
- Set up monitoring and alerts

Must have
- Linux and Bash scripting
- Git
- Docker
- CI/CD
- AWS basics
- Networking fundamentals

Nice to have
- Kubernetes
- Terraform
- Monitoring (Prometheus / Grafana)
- Python scripting`,
  },
  {
    id: "uiux-intern",
    title: "UI/UX Design Intern",
    company: "Student Tribe",
    text: `UI/UX Design Intern – Student Tribe (Remote)

Responsibilities
- Run user research with students and turn insights into flows
- Create wireframes and high-fidelity prototypes in Figma
- Contribute to the st. design system
- Work with engineers on handoff

Must have
- Figma
- UI design
- Wireframing
- Prototyping
- UX research (interviews, usability testing)

Nice to have
- Design systems
- Interaction design
- Accessibility
- HTML and CSS basics`,
  },
  {
    id: "product-intern",
    title: "Product Management Intern",
    company: "Techsnap",
    text: `Product Management Intern – Techsnap (Bengaluru)

Responsibilities
- Talk to learners and turn problems into product requirements (PRDs)
- Write user stories with clear acceptance criteria
- Prioritize the backlog with engineering and design
- Track product metrics like retention and activation
- Run competitive analysis

Must have
- Product management fundamentals
- User stories and PRDs
- Customer discovery / user interviews
- Prioritization frameworks
- Data analysis and product analytics
- Communication

Nice to have
- SQL
- Figma
- Agile / Scrum
- Market research`,
  },
];

export const getJob = (id: string) => SAMPLE_JOBS.find((j) => j.id === id);
