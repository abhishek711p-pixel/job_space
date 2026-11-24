export const SKILL_DICTIONARY: readonly (readonly [string, ...string[]])[] = [
  ["JavaScript", "javascript", "js", "es6"],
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
  ["MySQL", "mysql"],
  ["Redis", "redis"],
  ["Firebase", "firebase"],
  ["Prisma", "prisma"],
  ["React Native", "react native"],
  ["Flutter", "flutter"],
  ["Android", "android"],
  ["iOS", "ios"],
  ["AWS", "aws", "amazon web services"],
  ["Azure", "azure"],
  ["GCP", "gcp", "google cloud"],
  ["Docker", "docker"],
  ["Kubernetes", "kubernetes", "k8s"],
  ["Git", "git"],
  ["GitHub", "github"],
  ["GitLab", "gitlab"],
  ["CI/CD", "ci/cd", "cicd"],
  ["Jenkins", "jenkins"],
  ["GitHub Actions", "github actions"],
  ["Linux", "linux"],
  ["Jest", "jest"],
  ["Selenium", "selenium"],
  ["Cypress", "cypress"],
  ["Manual testing", "manual testing"],
  ["Postman", "postman"],
  ["Webpack", "webpack"],
  ["Vite", "vite"],
  ["Excel", "excel", "ms excel", "microsoft excel", "advanced excel"],
  ["Power BI", "power bi", "powerbi"],
  ["Tableau", "tableau"],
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
  ["Generative AI", "generative ai", "genai", "llm", "llms"],
  ["Figma", "figma"],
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
  ["SEO", "seo"],
  ["Content writing", "content writing", "copywriting"],
  ["Social media", "social media", "social media marketing"],
  ["Google Analytics", "google analytics"],
  ["Project management", "project management"],
  ["Agile", "agile", "scrum"],
  ["Jira", "jira"],
  ["Operations", "operations"],
  ["Supply chain", "supply chain"],
  ["Communication", "communication", "communication skills"],
  ["English", "english"],
  ["Hindi", "hindi"],
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const AMBIGUOUS = new Set([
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
  "git",
]);

const MATCHERS = SKILL_DICTIONARY.map(([name, ...aliases]) => {
  const all = [name.toLowerCase(), ...aliases];
  const strict = all.filter((a) => !AMBIGUOUS.has(a));
  const toRegex = (list: string[]) =>
    list.length === 0
      ? null
      : new RegExp(`(?<![\\w+#.])(?:${list.map(escapeRegExp).join("|")})(?![\\w+#])`, "i");
  return { name, anywhere: toRegex(strict), inList: toRegex(all) };
});

export function findSkills(fullText: string, listText = ""): string[] {
  const found: string[] = [];
  for (const m of MATCHERS) {
    if ((m.anywhere && m.anywhere.test(fullText)) || (listText && m.inList?.test(listText))) {
      found.push(m.name);
    }
  }
  return found;
}

export function canonicalSkill(raw: string): string {
  const value = raw.trim().replace(/\s+/g, " ");
  const lower = value.toLowerCase();
  for (const [name, ...aliases] of SKILL_DICTIONARY) {
    if (name.toLowerCase() === lower || aliases.includes(lower)) return name;
  }
  return value;
}
