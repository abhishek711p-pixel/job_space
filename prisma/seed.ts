import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { buildSearchText } from "../src/lib/search-text";
import { jobLevel } from "../src/lib/jobs/level";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL! }),
});

// Demo jobs for local development. Their companies and numbers are made up.
if (process.env.NODE_ENV === "production") {
  throw new Error("The seed only adds demo data. Don't run it in production.");
}

const DAY = 24 * 60 * 60 * 1000;

const categories = [
  { slug: "tech", name: "Tech", icon: "code", sortOrder: 1 },
  { slug: "sales-ops", name: "Sales and ops", icon: "chart", sortOrder: 2 },
];

type SeedJob = {
  title: string;
  company: { name: string; logoColor: string };
  category: "tech" | "sales-ops";
  city: string;
  workMode: "ON_SITE" | "HYBRID" | "REMOTE";
  type: "FULL_TIME" | "PART_TIME" | "INTERNSHIP" | "CONTRACT";
  fresher: boolean;
  expMin: number;
  expMax: number;
  salaryMin: number;
  salaryMax: number;
  stipendMin?: number;
  stipendMax?: number;
  daysAgo: number;
  skills: string[];
  summary: string;
};

const seedJobs: SeedJob[] = [
  {
    title: "React Native Intern",
    company: { name: "Brightpath Learning", logoColor: "#8B6A2B" },
    category: "tech",
    city: "Delhi",
    workMode: "HYBRID",
    type: "INTERNSHIP",
    fresher: true,
    expMin: 0,
    expMax: 0,
    salaryMin: 240000,
    salaryMax: 300000,
    stipendMin: 20000,
    stipendMax: 25000,
    daysAgo: 0,
    skills: ["React Native", "JavaScript", "Git"],
    summary: "Build and ship features in our learning app with a senior mentor.",
  },
  {
    title: "Data Analyst",
    company: { name: "Ledgerly", logoColor: "#2F6F73" },
    category: "tech",
    city: "Noida",
    workMode: "ON_SITE",
    type: "FULL_TIME",
    fresher: false,
    expMin: 0,
    expMax: 2,
    salaryMin: 400000,
    salaryMax: 500000,
    daysAgo: 1,
    skills: ["SQL", "Excel", "Power BI"],
    summary: "Turn finance data into weekly dashboards for the ops team.",
  },
  {
    title: "Product Designer",
    company: { name: "Quill Health", logoColor: "#4E8A3A" },
    category: "tech",
    city: "Remote",
    workMode: "REMOTE",
    type: "FULL_TIME",
    fresher: false,
    expMin: 2,
    expMax: 5,
    salaryMin: 1000000,
    salaryMax: 1400000,
    daysAgo: 1,
    skills: ["Figma", "UX research", "Design systems"],
    summary: "Design patient facing flows for a fast growing health app.",
  },
  {
    title: "Frontend Engineer",
    company: { name: "Northstar Labs", logoColor: "#2A2E33" },
    category: "tech",
    city: "Bengaluru",
    workMode: "HYBRID",
    type: "FULL_TIME",
    fresher: false,
    expMin: 1,
    expMax: 3,
    salaryMin: 800000,
    salaryMax: 1000000,
    daysAgo: 2,
    skills: ["React", "TypeScript", "Accessibility", "REST APIs"],
    summary: "Own reusable UI for a small product team. Ship responsive, accessible screens.",
  },
  {
    title: "Store Operations Executive",
    company: { name: "Meridian Retail", logoColor: "#6B6F75" },
    category: "sales-ops",
    city: "Lucknow",
    workMode: "ON_SITE",
    type: "FULL_TIME",
    fresher: false,
    expMin: 1,
    expMax: 3,
    salaryMin: 300000,
    salaryMax: 400000,
    daysAgo: 2,
    skills: ["Inventory", "Team handling", "Excel"],
    summary: "Run daily store operations and keep stock and staff on track.",
  },
  {
    title: "Backend Developer",
    company: { name: "Corebyte Systems", logoColor: "#3B5BA5" },
    category: "tech",
    city: "Bengaluru",
    workMode: "ON_SITE",
    type: "FULL_TIME",
    fresher: false,
    expMin: 1,
    expMax: 3,
    salaryMin: 600000,
    salaryMax: 800000,
    daysAgo: 3,
    skills: ["Node.js", "PostgreSQL", "REST APIs"],
    summary: "Build and scale the APIs behind our payments product.",
  },
  {
    title: "QA Engineer",
    company: { name: "Testwise", logoColor: "#7A4FA0" },
    category: "tech",
    city: "Pune",
    workMode: "HYBRID",
    type: "FULL_TIME",
    fresher: false,
    expMin: 0,
    expMax: 2,
    salaryMin: 350000,
    salaryMax: 500000,
    daysAgo: 3,
    skills: ["Manual testing", "Selenium", "SQL"],
    summary: "Test web and mobile releases before they reach customers.",
  },
  {
    title: "Full Stack Developer",
    company: { name: "Kitebase", logoColor: "#1F7A8C" },
    category: "tech",
    city: "Hyderabad",
    workMode: "HYBRID",
    type: "FULL_TIME",
    fresher: false,
    expMin: 2,
    expMax: 4,
    salaryMin: 900000,
    salaryMax: 1200000,
    daysAgo: 4,
    skills: ["Next.js", "Node.js", "PostgreSQL"],
    summary: "Ship features end to end across a modern TypeScript stack.",
  },
  {
    title: "Business Development Associate",
    company: { name: "Growthline", logoColor: "#A0522D" },
    category: "sales-ops",
    city: "Delhi",
    workMode: "ON_SITE",
    type: "FULL_TIME",
    fresher: true,
    expMin: 0,
    expMax: 1,
    salaryMin: 300000,
    salaryMax: 450000,
    daysAgo: 1,
    skills: ["Communication", "CRM", "Negotiation"],
    summary: "Find and close new school partners across North India.",
  },
  {
    title: "Customer Success Executive",
    company: { name: "Helpdeskly", logoColor: "#5C6BC0" },
    category: "sales-ops",
    city: "Remote",
    workMode: "REMOTE",
    type: "FULL_TIME",
    fresher: false,
    expMin: 0,
    expMax: 2,
    salaryMin: 300000,
    salaryMax: 400000,
    daysAgo: 5,
    skills: ["Communication", "Zendesk", "Email support"],
    summary: "Help customers get value from our product in their first 90 days.",
  },
  {
    title: "Operations Analyst",
    company: { name: "Shipwise", logoColor: "#2E7D5B" },
    category: "sales-ops",
    city: "Gurugram",
    workMode: "ON_SITE",
    type: "FULL_TIME",
    fresher: false,
    expMin: 1,
    expMax: 3,
    salaryMin: 450000,
    salaryMax: 600000,
    daysAgo: 6,
    skills: ["Excel", "SQL", "Process mapping"],
    summary: "Find delays in our delivery network and fix them with data.",
  },
  {
    title: "Inside Sales Associate",
    company: { name: "Learnhive", logoColor: "#8E5A9B" },
    category: "sales-ops",
    city: "Bengaluru",
    workMode: "ON_SITE",
    type: "FULL_TIME",
    fresher: true,
    expMin: 0,
    expMax: 0,
    salaryMin: 250000,
    salaryMax: 350000,
    daysAgo: 7,
    skills: ["Communication", "Hindi", "English"],
    summary: "Talk to learners, understand their goals and guide them to the right course.",
  },
];

async function main() {
  for (const c of categories) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: c, create: c });
  }

  if ((await prisma.job.count()) > 0) {
    console.log("Jobs already exist, skipping job seed.");
    return;
  }

  // Like jobs posted in admin: the level comes from the pay, and every centre is open.
  const centres = await prisma.centre.findMany({ where: { active: true }, select: { id: true } });
  for (const j of seedJobs) {
    const { company, category, daysAgo, ...fields } = j;
    await prisma.job.create({
      data: {
        ...fields,
        level: jobLevel(fields)?.level ?? 1,
        centres: { create: centres.map((c) => ({ centreId: c.id })) },
        searchText: buildSearchText({
          title: fields.title,
          companyName: company.name,
          city: fields.city,
          skills: fields.skills,
        }),
        status: "PUBLISHED",
        publishedAt: new Date(Date.now() - daysAgo * DAY),
        category: { connect: { slug: category } },
        company: {
          connectOrCreate: {
            where: { name: company.name },
            create: company,
          },
        },
      },
    });
  }
  console.log(`Seeded ${seedJobs.length} jobs.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
