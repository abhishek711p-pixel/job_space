/**
 * PW Skills courses Job Space can recommend. Every entry was read from its live course
 * page on pwskills.com (course name, about text, duration, delivery mode, language and
 * curriculum) and the URL returned 200 on the date below. Nothing here is guessed.
 *
 * Prices are left out on purpose: each course has several plans and offers that change
 * often, so the card sends the learner to the course page for the current price.
 *
 * To refresh: open a course page on pwskills.com, read `__NEXT_DATA__` (name,
 * courseMetaDetails.about, .meta, .curriculum), and update the entry and CHECKED_ON.
 * `skills` are the topics the curriculum names, spelt like the skill list in
 * lib/resume/skills.ts so they match job skills. `roles` are words in job titles or
 * categories the course prepares for.
 */
export const PW_SKILLS_CHECKED_ON = "11 Dec 2026";

export type PwSkillsCourse = {
  id: string;
  name: string;
  url: string;
  about: string;
  /** Course image from PW Skills. Null when the course has none. */
  image: string | null;
  duration: string | null;
  mode: string | null;
  language: string | null;
  skills: string[];
  roles: string[];
};

export const PW_SKILLS_COURSES: readonly PwSkillsCourse[] = [
  {
    id: "data-analytics-with-ai",
    name: "Data Analytics With AI Course",
    url: "https://pwskills.com/data-science-and-analytics/data-analytics-with-ai-course-550828/",
    about:
      "Excel, SQL, Python and Power BI to analyse and visualise data, with Generative AI in data analytics.",
    image:
      "https://static.pw.live/5eb393ee95fab7468a79d189/ADMIN/aff4f02f-3ee5-4e89-a22e-e805c7998876.png",
    duration: "5 Months",
    mode: "Live",
    language: "Hinglish",
    skills: [
      "Excel",
      "SQL",
      "Python",
      "Power BI",
      "Data analysis",
      "Generative AI",
      "Communication",
      "Problem Solving",
    ],
    roles: ["data analyst", "business analyst", "analytics", "mis", "reporting", "data"],
  },
  {
    id: "data-analytics-foundation-recorded",
    name: "Data Analytics With AI Foundation (Recorded)",
    url: "https://pwskills.com/data-science-and-analytics/data-analytics-with-ai-foundation-recorded--220518/",
    about:
      "Self-paced, recorded data analytics: Excel, statistics, SQL, databases, Python, Power BI and Tableau.",
    image: "https://cdn.pwskills.com/assets/uploads/about/96d8ef0b-b40d-45c5-9a9f-a7436eeecb98.png",
    duration: "Self Paced",
    mode: "Recorded",
    language: "Hinglish",
    skills: [
      "Excel",
      "Statistics",
      "SQL",
      "DBMS",
      "Python",
      "Power BI",
      "Tableau",
      "Data analysis",
    ],
    roles: ["data analyst", "business analyst", "analytics", "mis", "data"],
  },
  {
    id: "ai-ml",
    name: "AI & Machine Learning Course",
    url: "https://pwskills.com/ai-ml-engineering/ai-and-machine-learning-course-593693/",
    about:
      "Python, data and SQL, machine learning, deep learning, Generative AI, RAG and AI agents, through to deployment.",
    image: "https://cdn.pwskills.com/assets/uploads/about/d9c1cd94-28b7-4eda-a486-897eb85cfd03.png",
    duration: null,
    mode: null,
    language: "Hinglish",
    skills: [
      "Python",
      "SQL",
      "Machine learning",
      "Deep learning",
      "Generative AI",
      "RAG",
      "Data analysis",
    ],
    roles: ["machine learning", "ml engineer", "ai engineer", "data scientist", "ai"],
  },
  {
    id: "gen-ai-engineering",
    name: "Gen AI Engineering Course",
    url: "https://pwskills.com/ai-ml-engineering/gen-ai-engineering-course-166540/",
    about:
      "Build production AI apps, RAG systems and autonomous agents with the modern stack. Live, mentor-led, project-driven.",
    image: "https://cdn.pwskills.com/assets/uploads/about/59ed6619-7599-4f90-944f-ea61710f8386.png",
    duration: "5 Months",
    mode: "Live",
    language: "Hinglish",
    skills: ["Python", "Generative AI", "RAG", "Prompt Engineering", "LangChain", "OpenAI API"],
    roles: ["ai engineer", "gen ai", "generative ai", "llm", "ai developer", "ai"],
  },
  {
    id: "digital-marketing-with-ai",
    name: "Digital Marketing with AI Course",
    url: "https://pwskills.com/digital-marketing-with-ai/digital-marketing-with-ai-course-856980/",
    about:
      "Live classes and projects in SEO, search ads, social media, content, retention marketing, web analytics and Power BI basics.",
    // This course's page has no "about" thumbnail; this is its own preview image from the page data.
    image:
      "https://static.pw.live/5eb393ee95fab7468a79d189/ADMIN/7fd3b844-a916-4870-abca-ec79e22cfc19.jpeg",
    duration: "4 Months",
    mode: "Live",
    language: "Hinglish",
    skills: [
      "Digital marketing",
      "SEO",
      "Google Ads",
      "Social media",
      "Content writing",
      "Google Analytics",
      "Performance marketing",
      "E-commerce",
      "Power BI",
    ],
    roles: [
      "digital marketing",
      "marketing",
      "seo",
      "performance marketing",
      "social media",
      "growth",
    ],
  },
  {
    id: "digital-marketing-launchpad",
    name: "Digital Marketing Launchpad",
    url: "https://pwskills.com/digital-marketing-with-ai/digital-marketing-launchpad-515451/",
    about:
      "Self-paced digital marketing and AI tools: SEO, search ads, social media, CRM, WhatsApp and analytics.",
    image:
      "https://static.pw.live/5eb393ee95fab7468a79d189/ADMIN/649ee6c6-e209-4267-b185-81036e906c78.jpg",
    duration: null,
    mode: null,
    language: "Hinglish",
    skills: [
      "Digital marketing",
      "SEO",
      "Google Ads",
      "Meta Ads",
      "Social media",
      "CRM",
      "HubSpot",
      "Shopify",
      "E-commerce",
    ],
    roles: ["digital marketing", "marketing", "seo", "social media"],
  },
  {
    id: "social-media-marketing",
    name: "Social Media Marketing Course",
    url: "https://pwskills.com/the-marketing-garage/social-media-marketing-course-271889/",
    about:
      "Content strategy, organic growth, paid social ads, influencer marketing and analytics across Instagram, Facebook and LinkedIn.",
    image:
      "https://static.pw.live/5eb393ee95fab7468a79d189/ADMIN/e1608f93-1b09-4db7-9076-ed1fd3110131.png",
    duration: "3 Weeks",
    mode: "Live + Recorded",
    language: "Hinglish",
    skills: ["Social media", "Meta Ads", "Content writing", "Digital marketing"],
    roles: ["social media", "content", "marketing", "community"],
  },
  {
    id: "meta-ads-with-ai",
    name: "Meta Ads with AI: Research, Create and Scale Faster",
    url: "https://pwskills.com/the-marketing-garage/meta-ads-with-ai--research--create-and-scale-faster-759672/",
    about:
      "Create, manage and scale Meta Ads with AI: audience research, ad creatives, tracking and optimisation.",
    image: "https://cdn.pwskills.com/assets/uploads/about/5293a8b8-2d21-48a2-ba5f-8fc59605bc07.png",
    duration: null,
    mode: null,
    language: "Hinglish",
    skills: ["Meta Ads", "Performance marketing", "Digital marketing"],
    roles: ["performance marketing", "paid ads", "media buyer", "marketing"],
  },
  {
    id: "hubspot-crm",
    name: "Hubspot CRM Course",
    url: "https://pwskills.com/the-marketing-garage/hubspot-crm-course-152161/",
    about:
      "CRM, lead generation, email marketing and sales automation with HubSpot, with a mini capstone.",
    image:
      "https://static.pw.live/5eb393ee95fab7468a79d189/ADMIN/b368afd4-a30c-4736-9e4c-9047252dbc46.jpeg",
    duration: null,
    mode: null,
    language: "Hinglish",
    skills: ["HubSpot", "CRM", "Lead generation", "Sales"],
    roles: ["sales", "business development", "inside sales", "crm", "marketing"],
  },
  {
    id: "ai-tools-for-digital-marketing",
    name: "Mastering AI Tools for Digital Marketing",
    url: "https://pwskills.com/the-marketing-garage/mastering-ai-tools-for-digital-marketing-003801/",
    about:
      "AI tools for content, SEO, social media, ad campaigns, copywriting and workflow automation.",
    image: "https://cdn.pwskills.com/assets/uploads/about/ae4865ec-71d4-4c44-b170-1ed03c16bf3c.png",
    duration: null,
    mode: null,
    language: "Hinglish",
    skills: ["Digital marketing", "SEO", "Content writing", "Social media", "Generative AI"],
    roles: ["marketing", "content", "seo"],
  },
  {
    id: "investment-banking",
    name: "Investment Banking Course",
    url: "https://pwskills.com/banking-and-finance/investment-banking-course-130363/",
    about:
      "Financial modeling, valuation, M&A, LBO and capital markets through case studies and projects.",
    image:
      "https://cdn.pwskills.com/assets/uploads/about/6515a1e6-0d54-43fd-8f4b-729c3d94cbb0.jpeg",
    duration: null,
    mode: null,
    language: "Hinglish",
    skills: ["Financial modeling", "Valuation", "Financial statement analysis", "Excel"],
    roles: ["investment banking", "analyst", "finance", "equity research"],
  },
  {
    id: "financial-modeling-with-ai",
    name: "Financial Modeling with AI",
    url: "https://pwskills.com/banking-and-finance/financial-modeling-with-ai-166576/",
    about:
      "Valuation, forecasting and analysis in Excel and AI tools, with hands-on finance projects.",
    image:
      "https://cdn.pwskills.com/assets/uploads/about/b0fd973d-ccca-4dd0-a775-043892811184.jpeg",
    duration: null,
    mode: null,
    language: "Hinglish",
    skills: ["Financial modeling", "Valuation", "Excel"],
    roles: ["finance", "financial analyst", "fp&a", "analyst"],
  },
  {
    id: "finance-tax-accounting",
    name: "Finance, Tax and Accounting Course",
    url: "https://pwskills.com/banking-and-finance/finance--tax-and-accounting-course-368450/",
    about:
      "GST, income tax, accounting and finance basics, with AI tools, case studies and financial modelling.",
    image: "https://cdn.pwskills.com/assets/uploads/about/20ad2b31-897c-430e-8920-96d2221b9de1.png",
    duration: "4 Months",
    mode: "Live",
    language: "Hinglish",
    skills: ["Accounting", "GST", "Taxation", "Financial modeling", "Power BI"],
    roles: ["accountant", "accounts", "tax", "finance", "audit"],
  },
  {
    id: "bfsi",
    name: "Certification Program in Banking, Financial Services & Insurance",
    url: "https://pwskills.com/banking-and-finance/bfsi-course/",
    about: "Core banking concepts, soft skills and interview readiness for a career in BFSI.",
    image:
      "https://cdn.pwskills.com/assets/uploads/about/bd530cc5-1335-4000-86b9-5bfe4730f487.jpeg",
    duration: "2 Months",
    mode: "Live (Premium & Pro)",
    language: "Hinglish",
    skills: ["Banking", "Communication"],
    roles: ["bank", "banking", "bfsi", "relationship manager", "insurance"],
  },
  {
    id: "tallyprime-advance",
    name: "TallyPrime Advance with GST Accounting (Tally Certification)",
    url: "https://pwskills.com/banking-and-finance/advance-tallyprime-course/",
    about:
      "Accounting in TallyPrime: chart of accounts, banking, financial statements, MIS reports and GST.",
    image:
      "https://static.pw.live/5eb393ee95fab7468a79d189/ADMIN/deeed70c-625f-42c8-8c26-17fe2c69c1fc.jpg",
    duration: null,
    mode: "Recorded",
    language: "English",
    skills: ["Tally", "Accounting", "GST"],
    roles: ["accountant", "accounts", "tally", "billing"],
  },
  {
    id: "full-stack",
    name: "Full Stack Development with AI",
    url: "https://pwskills.com/web-development/full-stack-web-development-course/",
    about:
      "HTML, CSS, Git, TypeScript, Node.js, MongoDB, Express, React and Next.js, with project-based learning.",
    image:
      "https://static.pw.live/5eb393ee95fab7468a79d189/ADMIN/d69c27ed-9700-400c-9acf-af79b0c05e14.png",
    duration: "8 Months",
    mode: "Live (Pro & Premium)",
    language: "Hinglish",
    skills: [
      "HTML",
      "CSS",
      "JavaScript",
      "TypeScript",
      "Git",
      "GitHub",
      "Node.js",
      "MongoDB",
      "Express",
      "React",
      "Next.js",
      "REST APIs",
    ],
    roles: [
      "full stack",
      "frontend",
      "front end",
      "backend",
      "back end",
      "web developer",
      "software engineer",
      "mern",
      "react developer",
    ],
  },
  {
    id: "devops-cloud",
    name: "DevOps and Cloud Computing Course",
    url: "https://pwskills.com/web-development/devops-and-cloud-computing-course/",
    about:
      "Linux, scripting, CI/CD, containers, infrastructure as code, monitoring and AWS, with a capstone.",
    image:
      "https://cdn.pwskills.com/assets/uploads/about/3de87a49-6f3c-4666-b357-22a916ca412c.jpeg",
    duration: "6 Months",
    mode: "Recorded",
    language: "Hinglish",
    skills: [
      "Linux",
      "Bash",
      "Python",
      "Git",
      "CI/CD",
      "Docker",
      "Kubernetes",
      "Terraform",
      "AWS",
      "Prometheus",
      "Grafana",
    ],
    roles: ["devops", "cloud", "sre", "site reliability", "platform engineer"],
  },
  {
    id: "software-testing-with-ai",
    name: "Software Testing with AI Bootcamp",
    url: "https://pwskills.com/web-development/software-testing-with-ai-bootcamp-811521/",
    about:
      "Manual testing, test automation and AI-assisted quality assurance in a four-day live bootcamp.",
    image: "https://cdn.pwskills.com/assets/uploads/about/a111d2b2-b287-48aa-af38-384c0a2539e7.png",
    duration: "4 Days",
    mode: "Live Online",
    language: "Hinglish",
    skills: ["Manual testing", "Selenium"],
    roles: ["qa", "quality assurance", "tester", "testing", "test engineer", "sdet"],
  },
  {
    id: "interview-360",
    name: "Interview 360 - DSA to System Design",
    url: "https://pwskills.com/dsa-courses/interview-360---dsa-to-system-design-872041/",
    about:
      "One structured path through DSA, CS fundamentals, machine coding, low level and high level design.",
    image:
      "https://cdn.pwskills.com/assets/uploads/about/65824971-9a27-4650-8fa9-4e97c184c222.jpeg",
    duration: null,
    mode: null,
    language: "Hinglish",
    skills: [
      "Data structures",
      "Algorithms",
      "System Design",
      "OOP",
      "DBMS",
      "Operating Systems",
      "Computer Networks",
    ],
    roles: ["software engineer", "sde", "developer", "backend", "full stack"],
  },
  {
    id: "decode-java-dsa",
    name: "Decode Java with DSA Course",
    url: "https://pwskills.com/dsa-courses/java-dsa-interview-preparation/",
    about:
      "Self-paced Java with data structures and algorithms, from arrays to graphs and dynamic programming.",
    image:
      "https://cdn.pwskills.com/assets/uploads/about/c0b07d75-6619-4b83-8e4f-b7ba4974b89e.jpeg",
    duration: null,
    mode: null,
    language: "English",
    skills: ["Java", "Data structures", "Algorithms", "OOP", "Git"],
    roles: ["java developer", "backend", "software engineer", "sde"],
  },
  {
    id: "decode-python-dsa",
    name: "Decode Python with DSA Course 1",
    url: "https://pwskills.com/dsa-courses/decode-python-with-dsa-course-1-631750/",
    about: "Python programming with data structures and algorithms.",
    image:
      "https://cdn.pwskills.com/assets/uploads/about/9568eb73-b737-4e96-8170-8fe471ece6ae.jpeg",
    duration: null,
    mode: null,
    language: "Hinglish",
    skills: ["Python", "Data structures", "Algorithms"],
    roles: ["python developer", "software engineer", "backend"],
  },
  {
    id: "decode-cpp-dsa",
    name: "Decode C++ with DSA Course",
    url: "https://pwskills.com/dsa-courses/matering-c-with-dsa-ipp/",
    about: "The fundamentals of C++ with data structures and algorithms in C++.",
    image: "https://cdn.pwskills.com/assets/uploads/about/4963d408-e4f7-4558-999c-afb34692b7a7.png",
    duration: null,
    mode: null,
    language: "Hinglish",
    skills: ["C++", "Data structures", "Algorithms"],
    roles: ["software engineer", "sde", "c++ developer"],
  },
  {
    id: "cs-fundamentals",
    name: "Computer Science And Programming Fundamentals",
    url: "https://pwskills.com/dsa-courses/cs-fundamentals/",
    about:
      "A foundation in computer science, web basics (HTML, CSS) and Linux for new programmers.",
    image:
      "https://cdn.pwskills.com/assets/uploads/about/d79fbf3e-4ddd-4945-ac51-12f364db6de9.jpeg",
    duration: null,
    mode: null,
    language: "English",
    skills: ["HTML", "CSS", "Linux"],
    roles: ["developer", "programmer", "it support"],
  },
  {
    id: "power-bi-excel",
    name: "Mastering Data Visualization With Power BI And MS Excel",
    url: "https://pwskills.com/dsa-courses/mastering-data-visualization-with-power-bi-and-ms-excel/",
    about: "Turn data into reports and insights with Power BI and Excel.",
    image:
      "https://cdn.pwskills.com/assets/uploads/about/029955d3-cb57-4524-bc3f-d90cd73316a0.jpeg",
    duration: null,
    mode: null,
    language: "English",
    skills: ["Power BI", "Excel", "Data analysis"],
    roles: ["data analyst", "mis", "reporting", "business analyst", "operations"],
  },
  {
    id: "ai-video-creator",
    name: "AI Video Creator",
    url: "https://pwskills.com/design-%26-media/ai-video-creator-828248/",
    about:
      "Scripting, prompting, AI voiceovers, image-to-video, editing and portfolio building, self-paced.",
    image: "https://cdn.pwskills.com/assets/uploads/about/9ae86950-41fc-4af1-995b-626a9c8f7b23.png",
    duration: null,
    mode: "Recorded + Live",
    language: "Hinglish",
    skills: ["Generative AI", "Prompt Engineering", "Video editing", "Content writing"],
    roles: ["video", "content creator", "video editor", "creative"],
  },
];
