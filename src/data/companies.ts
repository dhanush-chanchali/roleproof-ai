import type { CompanyInfo } from "@/lib/jobs/types";

/**
 * Curated company directory. `ats` is set only where the company publishes a public job-board feed
 * (Greenhouse / Lever / Ashby embed APIs) — verified reachable on 2026-12-20. Others link to their careers page.
 * Overviews are short factual descriptions; no hiring requirements are stated here.
 */
const D = (c: Omit<CompanyInfo, "origin">): CompanyInfo => ({ ...c, origin: "directory" });

export const COMPANIES: CompanyInfo[] = [
  // Live feeds
  D({ id: "stripe", name: "Stripe", industry: "Fintech · Payments infrastructure", hq: "San Francisco & Dublin", overview: "Online payments and financial infrastructure APIs for businesses.", careersUrl: "https://stripe.com/jobs", ats: { provider: "greenhouse", token: "stripe" } }),
  D({ id: "airbnb", name: "Airbnb", industry: "Travel · Marketplace", hq: "San Francisco", overview: "Online marketplace for stays and experiences.", careersUrl: "https://careers.airbnb.com", ats: { provider: "greenhouse", token: "airbnb" } }),
  D({ id: "databricks", name: "Databricks", industry: "Data & AI platform", hq: "San Francisco", overview: "Data lakehouse and AI platform built around Apache Spark.", careersUrl: "https://www.databricks.com/company/careers", ats: { provider: "greenhouse", token: "databricks" } }),
  D({ id: "figma", name: "Figma", industry: "Design software", hq: "San Francisco", overview: "Collaborative interface design and prototyping tools.", careersUrl: "https://www.figma.com/careers/", ats: { provider: "greenhouse", token: "figma" } }),
  D({ id: "discord", name: "Discord", industry: "Consumer software · Communication", hq: "San Francisco", overview: "Voice, video and text communication platform.", careersUrl: "https://discord.com/careers", ats: { provider: "greenhouse", token: "discord" } }),
  D({ id: "coinbase", name: "Coinbase", industry: "Fintech · Crypto", hq: "Remote-first (US)", overview: "Cryptocurrency exchange and infrastructure.", careersUrl: "https://www.coinbase.com/careers", ats: { provider: "greenhouse", token: "coinbase" } }),
  D({ id: "cloudflare", name: "Cloudflare", industry: "Cloud · Networking & security", hq: "San Francisco", overview: "Global network providing CDN, security and edge compute.", careersUrl: "https://www.cloudflare.com/careers/", ats: { provider: "greenhouse", token: "cloudflare" } }),
  D({ id: "gitlab", name: "GitLab", industry: "Developer tools · DevOps", hq: "All-remote", overview: "DevSecOps platform for source control, CI/CD and security.", careersUrl: "https://about.gitlab.com/jobs/", ats: { provider: "greenhouse", token: "gitlab" } }),
  D({ id: "dropbox", name: "Dropbox", industry: "Cloud storage · Collaboration", hq: "San Francisco", overview: "File storage, sharing and collaboration products.", careersUrl: "https://jobs.dropbox.com", ats: { provider: "greenhouse", token: "dropbox" } }),
  D({ id: "reddit", name: "Reddit", industry: "Consumer internet · Community", hq: "San Francisco", overview: "Network of online communities.", careersUrl: "https://www.redditinc.com/careers", ats: { provider: "greenhouse", token: "reddit" } }),
  D({ id: "robinhood", name: "Robinhood", industry: "Fintech · Brokerage", hq: "Menlo Park", overview: "Commission-free investing and financial services app.", careersUrl: "https://careers.robinhood.com", ats: { provider: "greenhouse", token: "robinhood" } }),
  D({ id: "anthropic", name: "Anthropic", industry: "AI research & products", hq: "San Francisco", overview: "AI safety and research company; builds the Claude models.", careersUrl: "https://www.anthropic.com/careers", ats: { provider: "greenhouse", token: "anthropic" } }),
  D({ id: "twilio", name: "Twilio", industry: "Cloud communications", hq: "San Francisco", overview: "APIs for messaging, voice, video and customer engagement.", careersUrl: "https://www.twilio.com/en-us/company/jobs", ats: { provider: "greenhouse", token: "twilio" } }),
  D({ id: "mongodb", name: "MongoDB", industry: "Databases · Developer data platform", hq: "New York", overview: "Document database and Atlas cloud data platform.", careersUrl: "https://www.mongodb.com/company/careers", ats: { provider: "greenhouse", token: "mongodb" } }),
  D({ id: "datadog", name: "Datadog", industry: "Observability · Cloud monitoring", hq: "New York", overview: "Monitoring, logging and security for cloud applications.", careersUrl: "https://careers.datadoghq.com", ats: { provider: "greenhouse", token: "datadog" } }),
  D({ id: "elastic", name: "Elastic", industry: "Search · Observability", hq: "Distributed", overview: "Elasticsearch and the Elastic Stack for search, observability and security.", careersUrl: "https://www.elastic.co/careers", ats: { provider: "greenhouse", token: "elastic" } }),
  D({ id: "vercel", name: "Vercel", industry: "Developer platform · Frontend cloud", hq: "San Francisco (remote-friendly)", overview: "Frontend cloud and creator of Next.js.", careersUrl: "https://vercel.com/careers", ats: { provider: "greenhouse", token: "vercel" } }),
  D({ id: "groww", name: "Groww", industry: "Fintech · Investing (India)", hq: "Bengaluru", overview: "Investment platform for stocks and mutual funds in India.", careersUrl: "https://groww.in/careers", ats: { provider: "greenhouse", token: "groww" } }),
  D({ id: "inmobi", name: "InMobi", industry: "Adtech · Mobile marketing", hq: "Bengaluru", overview: "Mobile advertising and marketing technology platform.", careersUrl: "https://www.inmobi.com/company/careers", ats: { provider: "greenhouse", token: "inmobi" } }),
  D({ id: "hackerrank", name: "HackerRank", industry: "HR tech · Developer assessment", hq: "Mountain View & Bengaluru", overview: "Technical hiring and developer skills platform.", careersUrl: "https://www.hackerrank.com/careers", ats: { provider: "greenhouse", token: "hackerrank" } }),
  D({ id: "instacart", name: "Instacart", industry: "E-commerce · Grocery delivery", hq: "San Francisco", overview: "Online grocery delivery and pickup.", careersUrl: "https://instacart.careers", ats: { provider: "greenhouse", token: "instacart" } }),
  D({ id: "pinterest", name: "Pinterest", industry: "Consumer internet · Visual discovery", hq: "San Francisco", overview: "Visual discovery and inspiration platform.", careersUrl: "https://www.pinterestcareers.com", ats: { provider: "greenhouse", token: "pinterest" } }),
  D({ id: "duolingo", name: "Duolingo", industry: "Edtech", hq: "Pittsburgh", overview: "Language-learning app and platform.", careersUrl: "https://careers.duolingo.com", ats: { provider: "greenhouse", token: "duolingo" } }),
  D({ id: "okta", name: "Okta", industry: "Identity & security", hq: "San Francisco", overview: "Identity and access management platform.", careersUrl: "https://www.okta.com/company/careers/", ats: { provider: "greenhouse", token: "okta" } }),
  D({ id: "asana", name: "Asana", industry: "Work management software", hq: "San Francisco", overview: "Work management and collaboration platform.", careersUrl: "https://asana.com/jobs", ats: { provider: "greenhouse", token: "asana" } }),
  D({ id: "meesho", name: "Meesho", industry: "E-commerce (India)", hq: "Bengaluru", overview: "E-commerce marketplace focused on value shopping in India.", careersUrl: "https://www.meesho.io/jobs", ats: { provider: "lever", token: "meesho" } }),
  D({ id: "cred", name: "CRED", industry: "Fintech (India)", hq: "Bengaluru", overview: "Credit card bill payments and member rewards platform.", careersUrl: "https://careers.cred.club", ats: { provider: "lever", token: "cred" } }),
  D({ id: "palantir", name: "Palantir", industry: "Data analytics software", hq: "Denver", overview: "Data integration and analytics platforms for enterprises and governments.", careersUrl: "https://www.palantir.com/careers/", ats: { provider: "lever", token: "palantir" } }),
  D({ id: "openai", name: "OpenAI", industry: "AI research & products", hq: "San Francisco", overview: "AI research and deployment company.", careersUrl: "https://openai.com/careers", ats: { provider: "ashby", token: "openai" } }),
  D({ id: "notion", name: "Notion", industry: "Productivity software", hq: "San Francisco", overview: "Connected workspace for docs, wikis and projects.", careersUrl: "https://www.notion.com/careers", ats: { provider: "ashby", token: "notion" } }),
  D({ id: "linear", name: "Linear", industry: "Developer tools · Project management", hq: "Remote", overview: "Issue tracking and project planning for software teams.", careersUrl: "https://linear.app/careers", ats: { provider: "ashby", token: "linear" } }),
  D({ id: "perplexity", name: "Perplexity", industry: "AI · Search", hq: "San Francisco", overview: "AI-powered answer engine.", careersUrl: "https://www.perplexity.ai/hub/careers", ats: { provider: "ashby", token: "perplexity" } }),
  D({ id: "cohere", name: "Cohere", industry: "AI · Enterprise LLMs", hq: "Toronto", overview: "Large language models and AI platform for enterprises.", careersUrl: "https://cohere.com/careers", ats: { provider: "ashby", token: "cohere" } }),
  D({ id: "confluent", name: "Confluent", industry: "Data streaming", hq: "Mountain View", overview: "Data streaming platform built on Apache Kafka.", careersUrl: "https://careers.confluent.io", ats: { provider: "ashby", token: "confluent" } }),
  D({ id: "plaid", name: "Plaid", industry: "Fintech · Data network", hq: "San Francisco", overview: "APIs that connect apps to users' bank accounts.", careersUrl: "https://plaid.com/careers/", ats: { provider: "ashby", token: "plaid" } }),
  D({ id: "ramp", name: "Ramp", industry: "Fintech · Spend management", hq: "New York", overview: "Corporate cards and spend management software.", careersUrl: "https://ramp.com/careers", ats: { provider: "ashby", token: "ramp" } }),
  D({ id: "sarvam", name: "Sarvam AI", industry: "AI · Indian-language models", hq: "Bengaluru", overview: "Builds generative AI models and products for Indian languages.", careersUrl: "https://www.sarvam.ai/careers", ats: { provider: "ashby", token: "sarvam" } }),
  // No permitted public feed — careers page + pasted-JD analysis
  D({ id: "google", name: "Google", industry: "Technology · Search, cloud, ads", hq: "Mountain View", overview: "Search, advertising, Android, Cloud and AI products.", careersUrl: "https://www.google.com/about/careers/applications/jobs/results", ats: null, aliases: ["alphabet"] }),
  D({ id: "microsoft", name: "Microsoft", industry: "Technology · Software & cloud", hq: "Redmond", overview: "Windows, Office, Azure cloud, GitHub and developer tools.", careersUrl: "https://careers.microsoft.com", ats: null }),
  D({ id: "amazon", name: "Amazon", industry: "E-commerce · Cloud (AWS)", hq: "Seattle", overview: "Online retail, AWS cloud services, devices and logistics.", careersUrl: "https://www.amazon.jobs", ats: null, aliases: ["aws"] }),
  D({ id: "adobe", name: "Adobe", industry: "Creative & document software", hq: "San Jose", overview: "Creative Cloud, Document Cloud (PDF) and Experience Cloud.", careersUrl: "https://careers.adobe.com", ats: null }),
  D({ id: "nvidia", name: "NVIDIA", industry: "Semiconductors · AI computing", hq: "Santa Clara", overview: "GPUs and accelerated computing platforms for graphics and AI.", careersUrl: "https://www.nvidia.com/en-us/about-nvidia/careers/", ats: null }),
  D({ id: "atlassian", name: "Atlassian", industry: "Collaboration software", hq: "Sydney & San Francisco", overview: "Jira, Confluence and team collaboration tools.", careersUrl: "https://www.atlassian.com/company/careers", ats: null }),
  D({ id: "deloitte", name: "Deloitte", industry: "Professional services · Consulting", hq: "London (global network)", overview: "Audit, consulting, tax and advisory services.", careersUrl: "https://www.deloitte.com/careers", ats: null }),
  D({ id: "accenture", name: "Accenture", industry: "IT services · Consulting", hq: "Dublin", overview: "Technology services, consulting and operations.", careersUrl: "https://www.accenture.com/in-en/careers", ats: null }),
  D({ id: "infosys", name: "Infosys", industry: "IT services", hq: "Bengaluru", overview: "IT consulting, services and digital transformation.", careersUrl: "https://www.infosys.com/careers/", ats: null }),
  D({ id: "tcs", name: "Tata Consultancy Services", industry: "IT services", hq: "Mumbai", overview: "IT services, consulting and business solutions (Tata Group).", careersUrl: "https://www.tcs.com/careers", ats: null, aliases: ["tcs"] }),
  D({ id: "wipro", name: "Wipro", industry: "IT services", hq: "Bengaluru", overview: "IT, consulting and business process services.", careersUrl: "https://careers.wipro.com", ats: null }),
  D({ id: "flipkart", name: "Flipkart", industry: "E-commerce (India)", hq: "Bengaluru", overview: "E-commerce marketplace in India (Walmart group).", careersUrl: "https://www.flipkartcareers.com", ats: null }),
  D({ id: "razorpay", name: "Razorpay", industry: "Fintech · Payments (India)", hq: "Bengaluru", overview: "Payment gateway and business banking for Indian businesses.", careersUrl: "https://razorpay.com/jobs/", ats: null }),
  D({ id: "swiggy", name: "Swiggy", industry: "Consumer internet · Delivery (India)", hq: "Bengaluru", overview: "Food and grocery delivery platform.", careersUrl: "https://careers.swiggy.com", ats: null }),
  D({ id: "zomato", name: "Zomato (Eternal)", industry: "Consumer internet · Delivery (India)", hq: "Gurugram", overview: "Food delivery, dining out and quick commerce.", careersUrl: "https://www.zomato.com/careers", ats: null, aliases: ["eternal", "blinkit"] }),
  D({ id: "postman", name: "Postman", industry: "Developer tools · API platform", hq: "San Francisco & Bengaluru", overview: "API development and collaboration platform.", careersUrl: "https://www.postman.com/company/careers/", ats: null }),
  D({ id: "freshworks", name: "Freshworks", industry: "SaaS · Customer & IT service", hq: "San Mateo & Chennai", overview: "Customer service, IT service and sales software.", careersUrl: "https://www.freshworks.com/company/careers/", ats: null }),
];

export const companyById = (id: string) => COMPANIES.find((c) => c.id === id);

export function searchDirectory(q: string): CompanyInfo[] {
  const s = q.trim().toLowerCase();
  if (!s) return COMPANIES;
  return COMPANIES.filter((c) => c.name.toLowerCase().includes(s) || c.id.includes(s) || c.industry.toLowerCase().includes(s) || c.aliases?.some((a) => a.includes(s)));
}
