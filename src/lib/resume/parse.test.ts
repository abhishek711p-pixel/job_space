import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { findPhone, isReadableText, parseResume, toMonth, totalYears } from "@/lib/resume/parse";
import { docxToText } from "@/lib/resume/docx";
import { checkResumeFile, cleanFileName, sniffResume } from "@/lib/resume/file";
import { canonicalSkill, findSkills } from "@/lib/resume/skills";

const TODAY = new Date("2026-11-07T00:00:00Z");

const RESUME = `AARAV SHAH
Frontend Developer
Pune, Maharashtra | aarav.shah@gmail.com | +91 98765 43210
linkedin.com/in/aarav-shah | github.com/aaravs | https://aarav.dev

Summary
Frontend developer who likes accessible, fast interfaces.

Experience
Frontend Engineer | Northwind Labs
Jun 2024 - Present
• Built a design system in React and TypeScript used by 4 teams
• Cut page load time by 35%
Web Developer Intern - Acme Corp
Jan 2023 – Jun 2023
• Shipped landing pages with Next.js

Education
B.Tech in Computer Science
Vellore Institute of Technology, 2019 - 2023
CGPA: 8.4/10
Class XII, Delhi Public School 2019 92%

Skills
JavaScript, TypeScript, React, Redux, HTML, CSS, Git, Figma, Go
`;

describe("parseResume", () => {
  const parsed = parseResume(RESUME, TODAY);

  it("finds contact details and links", () => {
    expect(parsed.name).toBe("Aarav Shah");
    expect(parsed.email).toBe("aarav.shah@gmail.com");
    expect(parsed.phone).toBe("9876543210");
    expect(parsed.city).toBe("Pune");
    expect(parsed.targetRole).toBe("Frontend Developer");
    expect(parsed.linkedin).toBe("https://linkedin.com/in/aarav-shah");
    expect(parsed.github).toBe("https://github.com/aaravs");
    expect(parsed.portfolio).toBe("https://aarav.dev");
  });

  it("finds known skills, trusting short names only in the skills list", () => {
    expect(parsed.skills.includes("React")).toBe(true);
    expect(parsed.skills.includes("TypeScript")).toBe(true);
    expect(parsed.skills.includes("Next.js")).toBe(true);
    expect(parsed.skills.includes("Go")).toBe(true);
    expect(parsed.skills.includes("Java")).toBe(false);
  });

  it("reads dated roles", () => {
    expect(parsed.experiences.length).toBe(2);
    const [first, second] = parsed.experiences;
    expect(first?.title).toBe("Frontend Engineer");
    expect(first?.company).toBe("Northwind Labs");
    expect(first?.start).toBe("2024-06");
    expect(first?.current).toBe(true);
    expect(first?.summary.startsWith("Built a design system")).toBe(true);
    expect(second?.title).toBe("Web Developer Intern");
    expect(second?.company).toBe("Acme Corp");
    expect(second?.end).toBe("2023-06");
    expect(parsed.totalExpYears).toBe(3);
  });

  it("reads education", () => {
    expect(parsed.education.length).toBe(2);
    const [degree, school] = parsed.education;
    expect(degree?.degree).toBe("B.Tech in Computer Science");
    expect(degree?.institution).toBe("Vellore Institute of Technology");
    expect(degree?.startYear).toBe(2019);
    expect(degree?.endYear).toBe(2023);
    expect(degree?.grade).toBe("8.4/10 CGPA");
    expect(school?.grade).toBe("92%");
  });

  it("does not take an email domain as a portfolio", () => {
    expect(parseResume("Riya Verma\nriya@outlook.com\n", TODAY).portfolio).toBe("");
  });

  it("ignores project websites for github/portfolio and leaves missing links empty", () => {
    const cv = `ABHISHEK JAIN
abhishek@example.com | +91 98765 12345 | Mumbai

Experience
E-commerce Executive | Nykaa
06/24 - Present | Mumbai
• Built product catalogues and managed category listings

Projects
Rulers Studio
Live site: https://rulersstudio.com/
• Built with Next.js, PostgreSQL, Supabase, Prisma ORM

Skills
Backend (PostgreSQL, Supabase, Prisma ORM, relational schema design, data modelling for catalogues, listings and users)
E-commerce Modules: Product catalogue, listing pages, category management, search, filters, admin dashboards for orders`;
    const r = parseResume(cv, TODAY);
    expect(r.github).toBe("");
    expect(r.linkedin).toBe("");
    expect(r.portfolio).toBe("");
    expect(r.experiences).toHaveLength(1);
    expect(r.experiences[0]).toMatchObject({
      title: "E-commerce Executive",
      company: "Nykaa",
      start: "2024-06",
      current: true,
    });
    expect(r.skills).toContain("PostgreSQL");
    expect(r.skills).toContain("Supabase");
    expect(r.skills).toContain("Prisma");
    expect(r.skills).toContain("Next.js");
    expect(r.skills).toContain("Category management");
    expect(r.skills.some((s) => /[():]/.test(s))).toBe(false);
    expect(r.skills).not.toContain("listings and");
    expect(r.skills).not.toContain("admin dashboards for");
  });

  it("extracts undated roles and drops wrapped prose phrases in skills", () => {
    const cv = `ABHISHEK JAIN
Full Stack Web Developer | E-commerce Ready | Next.js, React.js, Node.js, PostgreSQL
Bengaluru, India | 7568864993 | abhishek.711p@gmail.com
LinkedIn: linkedin.com/in/abhishek-jain-a80a02357 | GitHub: github.com/abhishek711p-pixel

SKILLS
• Frontend: React.js, Next.js, JavaScript (ES6+), HTML5, CSS3, Tailwind CSS, responsive and mobile-first design,
UI/UX implementation from Figma
• Backend & APIs: Node.js, RESTful API design, CRUD operations
• Database: PostgreSQL (Neon, Supabase), Prisma ORM, data modelling for catalogues, listings and
users

EXPERIENCE
Developer Intern | Noerax
• Built responsive web pages using React.js and Next.js.
Software Developer | LeapX Open-Source Program, PW IOI | 3 months
• Shipped 6 web applications in a team.`;
    const r = parseResume(cv, TODAY);
    expect(r.name).toBe("Abhishek Jain");
    expect(r.city).toBe("Bengaluru");
    expect(r.targetRole).toBe("Full Stack Web Developer");
    expect(r.experiences.map((e) => [e.title, e.company])).toEqual([
      ["Developer Intern", "Noerax"],
      ["Software Developer", "LeapX Open-Source Program"],
    ]);
    expect(r.skills).toContain("React");
    expect(r.skills).toContain("Figma");
    expect(r.skills).not.toContain("UI/UX implementation from Figma");
    expect(r.skills).not.toContain("CRUD operations");
    expect(r.skills).not.toContain("Operations");
    expect(r.skills).not.toContain("users");
  });

  it("normalises qualified skills, category labels, and compound tokens without noise", () => {
    const cv = `PRIYA NAIR
priya.nair@gmail.com | +91 98765 11223 | Bengaluru

SKILLS
• Frontend: React.js, Next.js (App Router), JavaScript (ES6+), HTML5/CSS3, Tailwind CSS
• Backend & APIs: Node.js, Express, RESTful API design, JWT
• Database & ORM: PostgreSQL (Neon, Supabase), Prisma ORM
• Tools & Deployment: Git & GitHub, Postman, Vercel, Docker`;
    const r = parseResume(cv, TODAY);
    expect(r.skills).toEqual([
      "React",
      "Next.js",
      "JavaScript",
      "HTML",
      "CSS",
      "Tailwind CSS",
      "Node.js",
      "Express",
      "REST APIs",
      "JWT",
      "PostgreSQL",
      "Neon",
      "Supabase",
      "Prisma",
      "Git",
      "GitHub",
      "Postman",
      "Vercel",
      "Docker",
    ]);
    expect(r.skills).not.toContain("App Router");
    expect(r.skills).not.toContain("Git & GitHub");
    expect(r.skills).not.toContain("RESTful API design");
  });
});

describe("LinkedIn PDF text", () => {
  const LINKEDIN = `Contact
riya.verma@outlook.com
www.linkedin.com/in/riyaverma (LinkedIn)
Top Skills
Data Analysis
Power BI
SQL
Riya Verma
Data Analyst at Zepto
Bengaluru, Karnataka, India
Experience
Zepto
Data Analyst
March 2023 - Present (2 years 9 months)
Bengaluru, Karnataka, India
Education
Christ University
Bachelor of Commerce - BCom · (2018 - 2021)`;
  const parsed = parseResume(LINKEDIN, TODAY);

  it("reads the sidebar and main column", () => {
    expect(parsed.name).toBe("Riya Verma");
    expect(parsed.city).toBe("Bengaluru");
    expect(parsed.linkedin).toBe("https://www.linkedin.com/in/riyaverma");
    expect(parsed.skills.includes("Power BI")).toBe(true);
    expect(parsed.skills.includes("SQL")).toBe(true);
    expect(parsed.experiences[0]?.title).toBe("Data Analyst");
    expect(parsed.experiences[0]?.company).toBe("Zepto");
    expect(parsed.experiences[0]?.start).toBe("2023-03");
    expect(parsed.education[0]?.institution).toBe("Christ University");
    expect(parsed.education[0]?.endYear).toBe(2021);
  });
});

describe("helpers", () => {
  it("normalises months", () => {
    expect(toMonth("Sept 2022")).toBe("2022-09");
    expect(toMonth("07/2021")).toBe("2021-07");
    expect(toMonth("2020")).toBe("2020-01");
    expect(toMonth("soon")).toBe("");
    expect(toMonth("Jan'23")).toBe("2023-01");
  });

  it("reads spaced headings, split names and lead-in skill sentences", () => {
    const r = parseResume(
      "SNEHA\nIYER\nsneha@gmail.com\nS K I L L S\nProficient in Python, SQL and Tableau\nE D U C A T I O N\nB.Com from Gujarat University, 2019 with 68%",
      TODAY,
    );
    expect(r.name).toBe("Sneha Iyer");
    expect(r.skills).toEqual(["Python", "SQL", "Tableau"]);
    expect(r.education[0]).toMatchObject({
      degree: "B.Com",
      institution: "Gujarat University",
      grade: "68%",
    });
  });

  it("finds Indian mobiles in common formats", () => {
    expect(findPhone("Call +91-98765-43210")).toBe("9876543210");
    expect(findPhone("Phone: 09876543210")).toBe("9876543210");
    expect(findPhone("ID 1234567890")).toBe("");
  });

  it("does not double count overlapping roles", () => {
    expect(
      totalYears(
        [
          { title: "", company: "", start: "2022-01", end: "2023-12", current: false, summary: "" },
          { title: "", company: "", start: "2023-01", end: "2023-06", current: false, summary: "" },
        ],
        TODAY,
      ),
    ).toBe(2);
    expect(totalYears([], TODAY)).toBeNull();
  });

  it("treats near empty text as unreadable", () => {
    expect(isReadableText("   \n  ")).toBe(false);
    expect(isReadableText(RESUME)).toBe(true);
  });

  it("matches skills on word edges without matching substrings of compound skills", () => {
    expect(findSkills("Worked with JavaScript daily")).toEqual(["JavaScript"]);
    expect(findSkills("Built mobile screens with React Native and Tailwind CSS")).toEqual([
      "Tailwind CSS",
      "React Native",
    ]);
    expect(canonicalSkill("reactjs")).toBe("React");
    expect(canonicalSkill("  Storybook ")).toBe("Storybook");
  });
});

function makeZip(name: string, content: string): Uint8Array {
  const data = deflateRawSync(Buffer.from(content, "utf8"));
  const nameBuf = Buffer.from(name, "utf8");
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(Buffer.byteLength(content), 22);
  local.writeUInt16LE(nameBuf.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(Buffer.byteLength(content), 24);
  central.writeUInt16LE(nameBuf.length, 28);
  central.writeUInt32LE(0, 42);
  const centralOffset = local.length + nameBuf.length + data.length;
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(central.length + nameBuf.length, 12);
  eocd.writeUInt32LE(centralOffset, 16);
  return new Uint8Array(Buffer.concat([local, nameBuf, data, central, nameBuf, eocd]));
}

describe("docx", () => {
  it("reads paragraphs from word/document.xml", () => {
    const xml =
      "<w:document><w:body><w:p><w:r><w:t>Aarav Shah</w:t></w:r></w:p><w:p><w:r><w:t>R&amp;D</w:t></w:r><w:tab/><w:r><w:t>Pune</w:t></w:r></w:p></w:body></w:document>";
    const zip = makeZip("word/document.xml", xml);
    expect(sniffResume(zip)).toBe("docx");
    expect(docxToText(zip)).toBe("Aarav Shah\nR&D | Pune\n");
  });

  it("returns null for a zip without a document", () => {
    expect(docxToText(makeZip("hello.txt", "hi"))).toBeNull();
  });
});

describe("file checks", () => {
  const pdf = new Uint8Array(Buffer.from("%PDF-1.7 rest"));
  it("accepts PDFs by their bytes", () => {
    expect(checkResumeFile(pdf, pdf.length, ["pdf", "docx"])).toEqual({ ok: true, kind: "pdf" });
  });
  it("rejects other files and big files", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    expect(checkResumeFile(png, 4, ["pdf"]).ok).toBe(false);
    expect(checkResumeFile(pdf, 3 * 1024 * 1024, ["pdf"]).ok).toBe(false);
  });
  it("cleans file names", () => {
    expect(cleanFileName("../../etc/My Résumé (final).PDF", "pdf")).toBe("etcMy Rsum (final).pdf");
    expect(cleanFileName("", "docx")).toBe("resume.docx");
  });
});
