export type WorkMode = "On-site" | "Hybrid" | "Remote";
export type JobType = "Full-time" | "Internship" | "Part-time" | "Contract";
export type Category = "tech" | "sales-ops";

export type Job = {
  id: string;
  title: string;
  company: string;
  logoColor: string;
  verified: boolean;
  rating: number;
  city: string;
  workMode: WorkMode;
  type: JobType;
  fresher: boolean;
  expMin: number;
  expMax: number;
  category: Category;
  salaryMin: number;
  salaryMax: number;
  stipend?: string;
  level: 1 | 2 | 3;
  postedDaysAgo: number;
  applicants: number;
  skills: string[];
  summary: string;
};

export const jobs: Job[] = [
  {
    id: "react-native-intern",
    title: "React Native Intern",
    company: "Brightpath Learning",
    logoColor: "#8B6A2B",
    verified: true,
    rating: 3.8,
    city: "Delhi",
    workMode: "Hybrid",
    type: "Internship",
    fresher: true,
    expMin: 0,
    expMax: 0,
    category: "tech",
    salaryMin: 2.4,
    salaryMax: 3,
    stipend: "₹20–25k",
    level: 1,
    postedDaysAgo: 0,
    applicants: 118,
    skills: ["React Native", "JavaScript", "Git"],
    summary: "Build and ship features in our learning app with a senior mentor.",
  },
  {
    id: "data-analyst",
    title: "Data Analyst",
    company: "Ledgerly",
    logoColor: "#2F6F73",
    verified: true,
    rating: 4.1,
    city: "Noida",
    workMode: "On-site",
    type: "Full-time",
    fresher: false,
    expMin: 0,
    expMax: 2,
    category: "tech",
    salaryMin: 4,
    salaryMax: 5,
    level: 2,
    postedDaysAgo: 1,
    applicants: 64,
    skills: ["SQL", "Excel", "Power BI"],
    summary: "Turn finance data into weekly dashboards for the ops team.",
  },
  {
    id: "product-designer",
    title: "Product Designer",
    company: "Quill Health",
    logoColor: "#4E8A3A",
    verified: true,
    rating: 4.3,
    city: "Remote",
    workMode: "Remote",
    type: "Full-time",
    fresher: false,
    expMin: 2,
    expMax: 5,
    category: "tech",
    salaryMin: 10,
    salaryMax: 14,
    level: 3,
    postedDaysAgo: 1,
    applicants: 37,
    skills: ["Figma", "UX research", "Design systems"],
    summary: "Design patient-facing flows for a fast growing health app.",
  },
  {
    id: "frontend-engineer",
    title: "Frontend Engineer",
    company: "Northstar Labs",
    logoColor: "#2A2E33",
    verified: true,
    rating: 4.0,
    city: "Bengaluru",
    workMode: "Hybrid",
    type: "Full-time",
    fresher: false,
    expMin: 1,
    expMax: 3,
    category: "tech",
    salaryMin: 8,
    salaryMax: 10,
    level: 3,
    postedDaysAgo: 2,
    applicants: 92,
    skills: ["React", "TypeScript", "Accessibility", "REST APIs"],
    summary: "Own reusable UI for a small product team. Ship responsive, accessible screens.",
  },
  {
    id: "store-operations-executive",
    title: "Store Operations Executive",
    company: "Meridian Retail",
    logoColor: "#6B6F75",
    verified: true,
    rating: 3.6,
    city: "Lucknow",
    workMode: "On-site",
    type: "Full-time",
    fresher: false,
    expMin: 1,
    expMax: 3,
    category: "sales-ops",
    salaryMin: 3,
    salaryMax: 4,
    level: 2,
    postedDaysAgo: 2,
    applicants: 41,
    skills: ["Inventory", "Team handling", "Excel"],
    summary: "Run daily store operations and keep stock and staff on track.",
  },
  {
    id: "backend-developer",
    title: "Backend Developer",
    company: "Corebyte Systems",
    logoColor: "#3B5BA5",
    verified: true,
    rating: 4.2,
    city: "Bengaluru",
    workMode: "On-site",
    type: "Full-time",
    fresher: false,
    expMin: 1,
    expMax: 3,
    category: "tech",
    salaryMin: 6,
    salaryMax: 8,
    level: 3,
    postedDaysAgo: 3,
    applicants: 57,
    skills: ["Node.js", "PostgreSQL", "REST APIs"],
    summary: "Build and scale the APIs behind our payments product.",
  },
  {
    id: "qa-engineer",
    title: "QA Engineer",
    company: "Testwise",
    logoColor: "#7A4FA0",
    verified: true,
    rating: 3.9,
    city: "Pune",
    workMode: "Hybrid",
    type: "Full-time",
    fresher: false,
    expMin: 0,
    expMax: 2,
    category: "tech",
    salaryMin: 3.5,
    salaryMax: 5,
    level: 2,
    postedDaysAgo: 3,
    applicants: 38,
    skills: ["Manual testing", "Selenium", "SQL"],
    summary: "Test web and mobile releases before they reach customers.",
  },
  {
    id: "full-stack-developer",
    title: "Full Stack Developer",
    company: "Kitebase",
    logoColor: "#1F7A8C",
    verified: true,
    rating: 4.4,
    city: "Hyderabad",
    workMode: "Hybrid",
    type: "Full-time",
    fresher: false,
    expMin: 2,
    expMax: 4,
    category: "tech",
    salaryMin: 9,
    salaryMax: 12,
    level: 3,
    postedDaysAgo: 4,
    applicants: 73,
    skills: ["Next.js", "Node.js", "PostgreSQL"],
    summary: "Ship features end to end across a modern TypeScript stack.",
  },
  {
    id: "business-development-associate",
    title: "Business Development Associate",
    company: "Growthline",
    logoColor: "#A0522D",
    verified: true,
    rating: 3.7,
    city: "Delhi",
    workMode: "On-site",
    type: "Full-time",
    fresher: true,
    expMin: 0,
    expMax: 1,
    category: "sales-ops",
    salaryMin: 3,
    salaryMax: 4.5,
    level: 2,
    postedDaysAgo: 1,
    applicants: 135,
    skills: ["Communication", "CRM", "Negotiation"],
    summary: "Find and close new school partners across North India.",
  },
  {
    id: "customer-success-executive",
    title: "Customer Success Executive",
    company: "Helpdeskly",
    logoColor: "#5C6BC0",
    verified: true,
    rating: 4.0,
    city: "Remote",
    workMode: "Remote",
    type: "Full-time",
    fresher: false,
    expMin: 0,
    expMax: 2,
    category: "sales-ops",
    salaryMin: 3,
    salaryMax: 4,
    level: 2,
    postedDaysAgo: 5,
    applicants: 49,
    skills: ["Communication", "Zendesk", "Email support"],
    summary: "Help customers get value from our product in their first 90 days.",
  },
  {
    id: "operations-analyst",
    title: "Operations Analyst",
    company: "Shipwise",
    logoColor: "#2E7D5B",
    verified: true,
    rating: 3.8,
    city: "Gurugram",
    workMode: "On-site",
    type: "Full-time",
    fresher: false,
    expMin: 1,
    expMax: 3,
    category: "sales-ops",
    salaryMin: 4.5,
    salaryMax: 6,
    level: 2,
    postedDaysAgo: 6,
    applicants: 28,
    skills: ["Excel", "SQL", "Process mapping"],
    summary: "Find delays in our delivery network and fix them with data.",
  },
  {
    id: "inside-sales-associate",
    title: "Inside Sales Associate",
    company: "Learnhive",
    logoColor: "#8E5A9B",
    verified: true,
    rating: 3.5,
    city: "Bengaluru",
    workMode: "On-site",
    type: "Full-time",
    fresher: true,
    expMin: 0,
    expMax: 0,
    category: "sales-ops",
    salaryMin: 2.5,
    salaryMax: 3.5,
    level: 1,
    postedDaysAgo: 7,
    applicants: 160,
    skills: ["Communication", "Hindi", "English"],
    summary: "Talk to learners, understand their goals and guide them to the right course.",
  },
];

export const cities = ["Remote", "Bengaluru", "Delhi", "Noida", "Gurugram", "Hyderabad", "Pune", "Lucknow"];

export const experienceOptions = [
  { value: "fresher", label: "Fresher" },
  { value: "0-2", label: "0–2 yrs" },
  { value: "2-5", label: "2–5 yrs" },
  { value: "5+", label: "5+ yrs" },
];

export const jobTypeOptions = (["Full-time", "Internship", "Part-time", "Contract"] as const).map(
  (t) => ({ value: t, label: t })
);

export type JobFilters = {
  q?: string;
  location?: string;
  experience?: string;
  type?: string;
};

export function filterJobs(filters: JobFilters, list: Job[] = jobs): Job[] {
  const q = filters.q?.trim().toLowerCase() ?? "";
  const loc = filters.location?.trim().toLowerCase() ?? "";

  return list.filter((job) => {
    if (q) {
      const text = [job.title, job.company, job.city, ...job.skills].join(" ").toLowerCase();
      if (!text.includes(q)) return false;
    }
    if (loc && loc !== "anywhere") {
      if (loc === "remote") {
        if (job.workMode !== "Remote") return false;
      } else if (!job.city.toLowerCase().includes(loc)) {
        return false;
      }
    }
    if (filters.experience) {
      if (filters.experience === "fresher") {
        if (!job.fresher) return false;
      } else {
        const [min, max] =
          filters.experience === "5+" ? [5, 99] : filters.experience.split("-").map(Number);
        if (job.expMin > max || job.expMax < min) return false;
      }
    }
    if (filters.type && job.type !== filters.type) return false;
    return true;
  });
}

export function formatSalary(job: Job): string {
  return `₹${job.salaryMin}–${job.salaryMax} LPA`;
}

export function postedLabel(days: number): string {
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}