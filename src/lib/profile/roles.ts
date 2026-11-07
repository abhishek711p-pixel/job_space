/** Common roles for the target role and role title suggestions. Job titles are added on top. */
export const COMMON_ROLES: readonly string[] = [
  "Software Engineer",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "SDE Intern",
  "Web Developer",
  "Android Developer",
  "iOS Developer",
  "Mobile App Developer",
  "DevOps Engineer",
  "Cloud Engineer",
  "QA Engineer",
  "Test Engineer",
  "Data Analyst",
  "Business Analyst",
  "Data Scientist",
  "Data Engineer",
  "Machine Learning Engineer",
  "AI Engineer",
  "Cybersecurity Analyst",
  "Product Manager",
  "Associate Product Manager",
  "Product Designer",
  "UI/UX Designer",
  "Graphic Designer",
  "Video Editor",
  "Digital Marketing Executive",
  "SEO Executive",
  "Social Media Manager",
  "Content Writer",
  "Sales Executive",
  "Inside Sales Associate",
  "Business Development Executive",
  "Customer Success Associate",
  "Customer Support Executive",
  "Operations Executive",
  "HR Executive",
  "Recruiter",
  "Financial Analyst",
  "Accountant",
  "Project Manager",
];

/** Merges lists, keeping the first spelling of each and dropping blanks. */
export function mergeOptions(...lists: readonly (readonly string[])[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const list of lists) {
    for (const raw of list) {
      const value = raw.trim().replace(/\s+/g, " ");
      const key = value.toLowerCase();
      if (!value || seen.has(key)) continue;
      seen.add(key);
      out.push(value);
    }
  }
  return out;
}
