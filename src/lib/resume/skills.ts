export const SKILL_DICTIONARY: readonly (readonly [string, ...string[]])[] = [
  ["JavaScript", "javascript", "js", "es6", "es6+"],
  ["TypeScript", "typescript", "ts"],
  ["Python", "python"],
  ["Java", "java"],
  ["C", "c programming", "c language"],
  ["C++", "c++", "cpp"],
  ["C#", "c#", "csharp"],
  ["Go", "golang"],
  ["Rust", "rust"],
  ["Kotlin", "kotlin"],
  ["Swift", "swift"],
  ["PHP", "php"],
  ["Ruby", "ruby"],
  ["Dart", "dart"],
  ["R", "r programming", "r language"],
  ["SQL", "sql"],
  ["HTML", "html", "html5"],
  ["CSS", "css", "css3"],
  ["Bash", "bash", "shell scripting"],
  ["React", "react", "react.js", "reactjs"],
  ["Next.js", "next.js", "nextjs"],
  ["Angular", "angular", "angularjs"],
  ["Vue", "vue", "vue.js", "vuejs"],
  ["Redux", "redux"],
  ["Tailwind CSS", "tailwind", "tailwindcss", "tailwind css"],
  ["Bootstrap", "bootstrap"],
  ["SASS", "sass", "scss"],
  ["jQuery", "jquery"],
  ["Accessibility", "accessibility", "a11y", "wcag"],
  ["Responsive design", "responsive design", "responsive web design"],
  ["Node.js", "node", "node.js", "nodejs"],
  ["Express", "express", "express.js", "expressjs"],
  ["NestJS", "nestjs", "nest.js"],
  ["Django", "django"],
  ["Flask", "flask"],
  ["FastAPI", "fastapi"],
  ["Spring Boot", "spring boot", "springboot", "spring"],
  ["REST APIs", "rest", "rest api", "rest apis", "restful"],
  ["GraphQL", "graphql"],
  ["Microservices", "microservices"],
  ["MongoDB", "mongodb", "mongo"],
  ["PostgreSQL", "postgresql", "postgres"],
  ["Neon", "neon"],
  ["MySQL", "mysql"],
  ["Redis", "redis"],
  ["Firebase", "firebase"],
  ["Supabase", "supabase"],
  ["Prisma", "prisma", "prisma orm"],
  ["Drizzle", "drizzle", "drizzle orm"],
  ["SQLite", "sqlite"],
  ["Oracle", "oracle", "oracle sql"],
  ["Vercel", "vercel"],
  ["Netlify", "netlify"],
  ["Cloudflare", "cloudflare"],
  ["Nginx", "nginx"],
  ["OAuth", "oauth", "google oauth"],
  ["JWT", "jwt", "json web token", "json web tokens"],
  ["NextAuth", "nextauth", "nextauth.js", "auth.js"],
  ["Stripe", "stripe"],
  ["Razorpay", "razorpay"],
  ["Shopify", "shopify"],
  ["WooCommerce", "woocommerce"],
  ["WordPress", "wordpress"],
  ["Zustand", "zustand"],
  ["Material UI", "material ui", "mui"],
  ["Shadcn UI", "shadcn", "shadcn ui", "shadcn/ui"],
  ["Framer Motion", "framer motion"],
  ["Zod", "zod"],
  ["Socket.IO", "socket.io", "websockets", "websocket"],
  ["React Native", "react native"],
  ["Flutter", "flutter"],
  ["Android", "android"],
  ["iOS", "ios"],
  ["AWS", "aws", "amazon web services"],
  ["Azure", "azure"],
  ["GCP", "gcp", "google cloud"],
  ["Docker", "docker"],
  ["Kubernetes", "kubernetes", "k8s"],
  ["Terraform", "terraform"],
  ["Prometheus", "prometheus"],
  ["Grafana", "grafana"],
  ["Git", "git"],
  ["GitHub", "github"],
  ["GitLab", "gitlab"],
  ["CI/CD", "ci/cd", "cicd"],
  ["Jenkins", "jenkins"],
  ["GitHub Actions", "github actions"],
  ["Linux", "linux"],
  ["Jest", "jest"],
  ["Vitest", "vitest"],
  ["Playwright", "playwright"],
  ["Selenium", "selenium"],
  ["Cypress", "cypress"],
  ["Pytest", "pytest"],
  ["JUnit", "junit"],
  ["Manual testing", "manual testing"],
  ["Postman", "postman"],
  ["Webpack", "webpack"],
  ["Vite", "vite"],
  ["Excel", "excel", "ms excel", "microsoft excel", "advanced excel"],
  ["Power BI", "power bi", "powerbi"],
  ["Tableau", "tableau"],
  ["Snowflake", "snowflake"],
  ["BigQuery", "bigquery"],
  ["Airflow", "airflow", "apache airflow"],
  ["Spark", "apache spark", "pyspark"],
  ["Pandas", "pandas"],
  ["NumPy", "numpy"],
  ["Machine learning", "machine learning", "ml"],
  ["Deep learning", "deep learning"],
  ["TensorFlow", "tensorflow"],
  ["PyTorch", "pytorch"],
  ["Scikit-learn", "scikit-learn", "sklearn"],
  ["Data analysis", "data analysis", "data analytics"],
  ["Statistics", "statistics"],
  ["Data structures", "data structures", "dsa", "data structures and algorithms"],
  ["Algorithms", "algorithms"],
  ["OOP", "oop", "oops", "object oriented programming", "object-oriented programming"],
  ["DBMS", "dbms"],
  ["Operating Systems", "operating systems"],
  ["Computer Networks", "computer networks"],
  ["System Design", "system design"],
  ["Generative AI", "generative ai", "genai", "llm", "llms"],
  ["LangChain", "langchain"],
  ["RAG", "rag", "retrieval augmented generation"],
  ["OpenAI API", "openai api", "openai"],
  ["Prompt Engineering", "prompt engineering"],
  ["Figma", "figma"],
  ["Prototyping", "prototyping"],
  ["Wireframing", "wireframing", "wireframes"],
  ["User flows", "user flows"],
  ["UI/UX Design", "ui/ux", "ui/ux design", "ui ux", "ui ux design"],
  ["UI design", "ui design", "ui designer"],
  ["UX research", "ux research", "user research"],
  ["Adobe XD", "adobe xd"],
  ["Photoshop", "photoshop"],
  ["Illustrator", "illustrator"],
  ["Canva", "canva"],
  ["Sales", "sales", "inside sales"],
  ["Business development", "business development"],
  ["Lead generation", "lead generation"],
  ["CRM", "crm"],
  ["Salesforce", "salesforce"],
  ["HubSpot", "hubspot"],
  ["Zoho", "zoho"],
  ["Negotiation", "negotiation"],
  ["Customer support", "customer support", "customer service"],
  ["Digital marketing", "digital marketing"],
  ["Performance marketing", "performance marketing"],
  ["Google Ads", "google ads"],
  ["Meta Ads", "meta ads", "facebook ads"],
  ["E-commerce", "e-commerce", "ecommerce"],
  ["Category management", "category management"],
  ["Inventory management", "inventory management"],
  ["Merchandising", "merchandising"],
  ["SEO", "seo"],
  ["Content writing", "content writing", "copywriting"],
  ["Social media", "social media", "social media marketing"],
  ["Google Analytics", "google analytics", "google analytics 4"],
  ["Google Search Console", "google search console"],
  ["Mixpanel", "mixpanel"],
  ["Market research", "market research"],
  ["Product management", "product management"],
  ["Product Strategy", "product strategy"],
  ["Recruitment", "recruitment", "recruiting", "talent acquisition"],
  ["Roadmapping", "roadmapping"],
  ["A/B testing", "a/b testing"],
  ["Project management", "project management"],
  ["Agile", "agile", "scrum"],
  ["Jira", "jira"],
  ["Operations", "operations"],
  ["Supply chain", "supply chain"],
  ["Communication", "communication", "communication skills"],
  // Soft skills. Matched only in a skills list, never in a sentence ("under the
  // leadership of" is not a skill), so their aliases are listed as ambiguous below.
  ["Leadership", "leadership", "team leadership"],
  ["Teamwork", "teamwork", "team work", "team player", "collaboration"],
  ["Problem Solving", "problem solving", "problem-solving"],
  ["Time Management", "time management"],
  ["Critical Thinking", "critical thinking"],
  ["Public Speaking", "public speaking"],
  ["Presentation", "presentation", "presentation skills", "presentations"],
  ["Stakeholder Management", "stakeholder management"],
  ["Adaptability", "adaptability"],
  ["Attention to Detail", "attention to detail"],
  ["Decision Making", "decision making", "decision-making"],
  ["Analytical Thinking", "analytical thinking", "analytical skills"],
  ["Interpersonal Skills", "interpersonal skills"],
  ["Creativity", "creativity"],
  ["English", "english"],
  ["Hindi", "hindi"],
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const AMBIGUOUS = new Set([
  // Business words that in a sentence usually name a product or area, not a skill:
  // "the CRM import pipeline", "our e-commerce site".
  "crm",
  "e-commerce",
  "ecommerce",
  "social media",
  "customer service",
  "customer support",
  "leadership",
  "team leadership",
  "teamwork",
  "team work",
  "team player",
  "collaboration",
  "problem solving",
  "problem-solving",
  "time management",
  "critical thinking",
  "public speaking",
  "presentation",
  "presentation skills",
  "presentations",
  "stakeholder management",
  "adaptability",
  "attention to detail",
  "decision making",
  "decision-making",
  "analytical thinking",
  "analytical skills",
  "interpersonal skills",
  "creativity",
  "c",
  "r",
  "go",
  "swift",
  "rust",
  "ruby",
  "spring",
  "express",
  "node",
  "rest",
  "ts",
  "js",
  "ml",
  "operations",
  "sales",
  "communication",
  "english",
  "hindi",
  "statistics",
  "algorithms",
  "android",
  "ios",
  "rag",
  "oracle",
  "spark",
]);

type AliasMatcher = {
  index: number;
  strict: boolean;
  aliasLen: number;
  regex: RegExp;
};

const ALIAS_MATCHERS: AliasMatcher[] = SKILL_DICTIONARY.flatMap(([name, ...aliases], index) => {
  const unique = [...new Set([name.toLowerCase(), ...aliases])];
  return unique.map((alias) => ({
    index,
    strict: !AMBIGUOUS.has(alias),
    aliasLen: alias.length,
    regex: new RegExp(`(?<![\\w+#.])${escapeRegExp(alias)}(?![\\w+#])`, "gi"),
  }));
}).sort((a, b) => {
  // Match longer multi-word aliases before substrings so "Tailwind CSS" doesn't also trigger "CSS".
  const lenDiff = b.aliasLen - a.aliasLen;
  return lenDiff !== 0 ? lenDiff : a.index - b.index;
});

function maskAndCollect(text: string, includeAmbiguous: boolean, found: Set<number>) {
  let remaining = text;
  for (const m of ALIAS_MATCHERS) {
    if (!includeAmbiguous && !m.strict) continue;
    remaining = remaining.replace(m.regex, (match) => {
      found.add(m.index);
      return " ".repeat(match.length);
    });
  }
}

export function findSkills(fullText: string, listText = ""): string[] {
  const found = new Set<number>();
  if (fullText) maskAndCollect(fullText, false, found);
  if (listText) maskAndCollect(listText, true, found);
  return [...found].sort((a, b) => a - b).map((index) => SKILL_DICTIONARY[index]![0]);
}

const KNOWN_SKILL_SET = new Set(
  SKILL_DICTIONARY.flatMap(([name, ...aliases]) => [name.toLowerCase(), ...aliases]),
);

export function isKnownSkill(raw: string): boolean {
  return KNOWN_SKILL_SET.has(raw.trim().replace(/\s+/g, " ").toLowerCase());
}

export function canonicalSkill(raw: string): string {
  const value = raw.trim().replace(/\s+/g, " ");
  const lower = value.toLowerCase();
  for (const [name, ...aliases] of SKILL_DICTIONARY) {
    if (name.toLowerCase() === lower || aliases.includes(lower)) return name;
  }
  return value;
}
