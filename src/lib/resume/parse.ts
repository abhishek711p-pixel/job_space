/**
 * Rule based resume reader. No AI: it finds what can be found reliably (contact
 * details, links, known skills, degrees, dated roles) and leaves the rest for the
 * learner to check on the review screen. Pure functions, unit tested.
 */
import { findSkills } from "@/lib/resume/skills";

export type ParsedExperience = {
  title: string;
  company: string;
  /** "2024-06" */
  start: string;
  /** "2025-01", or "" when current. */
  end: string;
  current: boolean;
  summary: string;
};

export type ParsedEducation = {
  degree: string;
  institution: string;
  startYear: number | null;
  endYear: number | null;
  grade: string;
};

export type ParsedResume = {
  name: string;
  email: string;
  /** Ten digit Indian mobile, no country code. */
  phone: string;
  city: string;
  linkedin: string;
  github: string;
  portfolio: string;
  skills: string[];
  experiences: ParsedExperience[];
  education: ParsedEducation[];
  totalExpYears: number | null;
};

/** Less readable text than this means a scanned or image-only file. */
export const MIN_READABLE_CHARS = 120;

export function isReadableText(text: string): boolean {
  const letters = text.match(/[A-Za-z]/g)?.length ?? 0;
  return letters >= MIN_READABLE_CHARS;
}

// ── Sections ─────────────────────────────────────────────

type SectionKey =
  "experience" | "education" | "skills" | "projects" | "summary" | "certifications" | "other";

const HEADINGS: [SectionKey, RegExp][] = [
  [
    "experience",
    /^(work |professional |industry |relevant )?(experience|employment( history)?|work history|internships?|career history)$/,
  ],
  [
    "education",
    /^(education|academics?|academic (background|details|qualifications?)|qualifications?|educational qualifications?)$/,
  ],
  [
    "skills",
    /^(top |key |technical |core |professional )?(skills|skill set|competencies|technologies|tech stack|tools( and technologies)?)$/,
  ],
  ["projects", /^(academic |personal |key )?projects$/],
  ["summary", /^(summary|profile|about( me)?|objective|career objective|professional summary)$/],
  ["certifications", /^(certifications?|courses|licenses( & certifications)?|honors-awards)$/],
  [
    "other",
    /^(achievements|awards|languages|hobbies|interests|extra[- ]curricular( activities)?|positions of responsibility|contact|declaration|references|publications|volunteering)$/,
  ],
];

function headingOf(line: string): SectionKey | null {
  const clean = line
    .toLowerCase()
    .replace(/[:•|_\-–—]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length > 40) return null;
  for (const [key, re] of HEADINGS) if (re.test(clean)) return key;
  return null;
}

type Sections = Partial<Record<SectionKey, string[]>> & { top: string[] };

export function splitSections(lines: string[]): Sections {
  const out: Sections = { top: [] };
  let current: SectionKey | "top" = "top";
  for (const line of lines) {
    const heading = headingOf(line);
    if (heading) {
      current = heading;
      out[current] ??= [];
      continue;
    }
    (out[current] ??= []).push(line);
  }
  return out;
}

// ── Contact ──────────────────────────────────────────────

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /(?:\+?91[\s-]*|0)?([6-9]\d{2}[\s-]?\d{2}[\s-]?\d{5}|[6-9]\d{4}[\s-]?\d{5})(?!\d)/;

export function findEmail(text: string): string {
  return text.match(EMAIL_RE)?.[0].toLowerCase() ?? "";
}

export function findPhone(text: string): string {
  const match = text.match(PHONE_RE);
  if (!match?.[1]) return "";
  const digits = match[1].replace(/\D/g, "");
  return digits.length === 10 ? digits : "";
}

function findLink(text: string, host: RegExp): string {
  const match = text.match(host);
  if (!match) return "";
  const url = match[0].replace(/[).,;]+$/, "");
  return url.startsWith("http") ? url : `https://${url}`;
}

const CITIES = [
  "Bengaluru",
  "Bangalore",
  "Mumbai",
  "New Delhi",
  "Delhi",
  "Noida",
  "Gurugram",
  "Gurgaon",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Kolkata",
  "Ahmedabad",
  "Jaipur",
  "Lucknow",
  "Indore",
  "Chandigarh",
  "Kochi",
  "Coimbatore",
  "Bhopal",
  "Patna",
  "Nagpur",
  "Surat",
  "Vadodara",
  "Bhubaneswar",
  "Thiruvananthapuram",
  "Mysuru",
  "Mysore",
  "Visakhapatnam",
  "Dehradun",
  "Kanpur",
  "Ghaziabad",
  "Faridabad",
  "Ranchi",
  "Guwahati",
  "Varanasi",
  "Prayagraj",
  "Raipur",
];

const CITY_ALIASES: Record<string, string> = {
  Bangalore: "Bengaluru",
  Gurgaon: "Gurugram",
  Mysore: "Mysuru",
  "New Delhi": "Delhi",
};

export function findCity(topText: string): string {
  for (const city of CITIES) {
    if (new RegExp(`\\b${city}\\b`, "i").test(topText)) return CITY_ALIASES[city] ?? city;
  }
  return "";
}

const NOT_A_NAME =
  /resume|curriculum|vitae|\bcv\b|profile|contact|summary|@|\d|linkedin|github|http|www\.|engineer|developer|student|page \d/i;

/** The first line near the top that reads like a person's name. */
export function findName(lines: string[]): string {
  for (const raw of lines.slice(0, 12)) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line || NOT_A_NAME.test(line) || headingOf(line)) continue;
    // LinkedIn PDFs list skills above the name ("Data Analysis").
    if (findSkills(line, line).length > 0) continue;
    const words = line.split(" ");
    if (words.length < 2 || words.length > 4) continue;
    if (!words.every((w) => /^[A-Za-z][A-Za-z.'-]*$/.test(w))) continue;
    // "JOHN DOE" -> "John Doe"
    return words
      .map((w) => (w === w.toUpperCase() && w.length > 1 ? w[0] + w.slice(1).toLowerCase() : w))
      .join(" ");
  }
  return "";
}

// ── Dates ────────────────────────────────────────────────

const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

const MONTH_WORD =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const POINT = `(?:${MONTH_WORD}\\.?[\\s,'’]*(?:19|20)\\d{2}|\\d{1,2}[/.-](?:19|20)\\d{2}|(?:19|20)\\d{2})`;
const END = `(?:${POINT}|present|current|now|till date|today|ongoing)`;
export const DATE_RANGE_RE = new RegExp(`(${POINT})\\s*(?:-|–|—|to|till|until)\\s*(${END})`, "i");

/** "Jun 2024" / "06/2024" / "2024" -> "2024-06" (January when only a year is given). */
export function toMonth(raw: string): string {
  const value = raw.trim().toLowerCase();
  const word = value.match(new RegExp(`^(${MONTH_WORD})\\.?[\\s,'’]*((?:19|20)\\d{2})$`, "i"));
  if (word?.[1] && word[2]) {
    const month = MONTHS[word[1].slice(0, 4) === "sept" ? "sept" : word[1].slice(0, 3)] ?? 1;
    return `${word[2]}-${String(month).padStart(2, "0")}`;
  }
  const numeric = value.match(/^(\d{1,2})[/.-]((?:19|20)\d{2})$/);
  if (numeric?.[1] && numeric[2]) {
    const month = Math.min(12, Math.max(1, Number(numeric[1])));
    return `${numeric[2]}-${String(month).padStart(2, "0")}`;
  }
  const year = value.match(/^((?:19|20)\d{2})$/);
  return year?.[1] ? `${year[1]}-01` : "";
}

function isCurrentWord(raw: string): boolean {
  return /present|current|now|till date|today|ongoing/i.test(raw);
}

export function monthsBetween(start: string, end: string): number {
  const [sy, sm] = start.split("-").map(Number);
  const [ey, em] = end.split("-").map(Number);
  if (!sy || !sm || !ey || !em) return 0;
  return Math.max(0, (ey - sy) * 12 + (em - sm) + 1);
}

// ── Experience ───────────────────────────────────────────

const ROLE_WORDS =
  /\b(engineer|developer|intern|internship|analyst|manager|designer|executive|associate|lead|consultant|specialist|officer|trainee|scientist|architect|administrator|coordinator|head|director|sde|programmer|tester|representative|agent|assistant|founder|freelancer?|teacher|tutor|mentor)\b/i;

const BULLET = /^[•●▪◦\-*–·]\s*/;

function stripDates(line: string): string {
  return line
    .replace(DATE_RANGE_RE, " ")
    .replace(/\(\s*\d+\s*(years?|yrs?|months?|mos?)(\s*\d+\s*(months?|mos?))?\s*\)/gi, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s|,·•–—-]+|[\s|,·•–—-]+$/g, "")
    .trim();
}

function splitTitleCompany(text: string): { title: string; company: string } {
  const parts = text
    .split(/\s+(?:at|@)\s+|\s*[|·•–—]\s*|\s+-\s+|,\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return { title: "", company: "" };
  if (parts.length === 1) {
    const only = parts[0] ?? "";
    return ROLE_WORDS.test(only) ? { title: only, company: "" } : { title: "", company: only };
  }
  const roleIndex = parts.findIndex((p) => ROLE_WORDS.test(p));
  const titleIndex = roleIndex === -1 ? 0 : roleIndex;
  const title = parts[titleIndex] ?? "";
  const company =
    parts.find((p, i) => i !== titleIndex && !/^(remote|hybrid|on-?site)$/i.test(p)) ?? "";
  return { title, company };
}

export function parseExperience(lines: string[], today = new Date()): ParsedExperience[] {
  const nowMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const entries: (ParsedExperience & { at: number; head: number })[] = [];

  lines.forEach((line, i) => {
    const range = line.match(DATE_RANGE_RE);
    if (!range?.[1] || !range[2]) return;
    const start = toMonth(range[1]);
    if (!start) return;
    const current = isCurrentWord(range[2]);
    const end = current ? "" : toMonth(range[2]);

    // Title and company: what's left on the date line, then up to two lines above it.
    const candidates = [stripDates(line)];
    let head = i;
    for (let back = 1; back <= 2; back++) {
      const prev = lines[i - back];
      if (prev === undefined || DATE_RANGE_RE.test(prev) || BULLET.test(prev)) break;
      if (prev.length > 90 || entries.some((e) => e.at === i - back)) break;
      candidates.unshift(stripDates(prev));
      head = i - back;
    }
    const usable = candidates.filter((c) => c && c.length <= 90);
    let title = "";
    let company = "";
    for (const c of usable) {
      const split = splitTitleCompany(c);
      if (!title && split.title) title = split.title;
      if (!company && split.company) company = split.company;
    }
    if (!title && !company) return;

    entries.push({ at: i, head, title, company, start, end, current, summary: "" });
  });

  // Lines under each entry, up to the next entry's title, become its summary.
  entries.forEach((entry, idx) => {
    const stop = entries[idx + 1]?.head ?? lines.length;
    const body = lines
      .slice(entry.at + 1, Math.max(entry.at + 1, stop))
      .filter((l) => BULLET.test(l) || l.length > 40)
      .map((l) => l.replace(BULLET, "").trim())
      .filter(Boolean);
    entry.summary = body.join(" ").slice(0, 400);
  });

  return entries.slice(0, 8).map((e) => ({
    title: e.title,
    company: e.company,
    start: e.start,
    end: e.current ? "" : e.end || nowMonth,
    current: e.current,
    summary: e.summary,
  }));
}

export function totalYears(experiences: ParsedExperience[], today = new Date()): number | null {
  if (experiences.length === 0) return null;
  const nowMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  // Merge overlapping ranges so two jobs at once aren't counted twice.
  const ranges = experiences
    .filter((e) => e.start)
    .map((e) => [e.start, e.current ? nowMonth : e.end || nowMonth] as const)
    .sort((a, b) => a[0].localeCompare(b[0]));
  let months = 0;
  let curStart = "";
  let curEnd = "";
  for (const [s, e] of ranges) {
    if (!curStart) {
      [curStart, curEnd] = [s, e];
    } else if (s <= curEnd) {
      if (e > curEnd) curEnd = e;
    } else {
      months += monthsBetween(curStart, curEnd);
      [curStart, curEnd] = [s, e];
    }
  }
  if (curStart) months += monthsBetween(curStart, curEnd);
  return Math.floor(months / 12);
}

// ── Education ────────────────────────────────────────────

const DEGREE_RE =
  /\b(b\.?\s?tech|m\.?\s?tech|b\.?\s?e\.?(?=\s|$|,)|m\.?\s?e\.?(?=\s|$|,)|b\.?\s?sc|m\.?\s?sc|bca|mca|mba|bba|b\.?\s?com|m\.?\s?com|b\.?\s?a\.?(?=\s|$|,)|m\.?\s?a\.?(?=\s|$|,)|ph\.?\s?d|bachelor(?:'s)?(?: of [a-z ]+)?|master(?:'s)?(?: of [a-z ]+)?|diploma(?: in [a-z ]+)?|pgdm|class (?:x|xii|10|12)(?:th)?|(?:10|12)th|hsc|ssc|senior secondary|higher secondary|intermediate|matriculation)\b/i;
const INSTITUTION_RE =
  /\b(university|college|institute|iit|nit|iiit|bits|school|academy|vidyalaya|vidyapeeth|polytechnic|campus)\b/i;
const GRADE_RE =
  /\b(?:cgpa|gpa|sgpa|cpi)\s*[:\-]?\s*(\d{1,2}(?:\.\d{1,2})?)(?:\s*\/\s*(10|4))?|(\d{2}(?:\.\d{1,2})?)\s*%/i;
const YEAR_RE = /\b((?:19|20)\d{2})\b/g;

function cleanPiece(value: string): string {
  return value
    .replace(GRADE_RE, " ")
    .replace(DATE_RANGE_RE, " ")
    .replace(/\(\s*\)/g, " ")
    .replace(YEAR_RE, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s|,·•–—()-]+|[\s|,·•–—()-]+$/g, "")
    .trim();
}

export function parseEducation(lines: string[]): ParsedEducation[] {
  const out: ParsedEducation[] = [];
  const used = new Set<number>();

  // Some resumes put the college above the degree (LinkedIn does), most put it below.
  const firstDegree = lines.findIndex((l) => DEGREE_RE.test(l));
  const collegeAbove =
    firstDegree > 0 &&
    INSTITUTION_RE.test(lines[firstDegree - 1] ?? "") &&
    !INSTITUTION_RE.test(lines[firstDegree] ?? "");

  lines.forEach((line, i) => {
    if (used.has(i) || !DEGREE_RE.test(line)) return;
    const isFree = (j: number) =>
      j >= 0 && j < lines.length && !used.has(j) && !DEGREE_RE.test(lines[j] ?? "");
    const near = (
      collegeAbove
        ? [i - 1, ...(INSTITUTION_RE.test(lines[i + 1] ?? "") ? [] : [i + 1])]
        : [i + 1, i + 2, i - 1]
    ).filter(isFree);
    const window = [i, ...near];
    const text = window.map((j) => lines[j]).join(" | ");

    // Degree: the matched words plus what follows on the same line ("B.Tech in CSE").
    const degreeLine = cleanPiece(line);
    const instIndex = near.find((j) => INSTITUTION_RE.test(lines[j] ?? ""));
    let degree = degreeLine;
    let institution = instIndex !== undefined ? cleanPiece(lines[instIndex] ?? "") : "";
    if (INSTITUTION_RE.test(line)) {
      // "B.Tech, CSE - Delhi Technological University"
      const parts = degreeLine.split(/\s*[|,–—]\s*|\s+-\s+/);
      const instPart = parts.find((p) => INSTITUTION_RE.test(p)) ?? "";
      if (instPart) {
        institution = instPart;
        degree = parts.filter((p) => p !== instPart).join(", ");
      }
    }

    const years = [...text.matchAll(YEAR_RE)].map((m) => Number(m[1])).sort((a, b) => a - b);
    // Grade from this line first, then the lines below it.
    const gradeSource = [i, i + 1, i + 2].filter((j) => window.includes(j));
    const grade = gradeSource.map((j) => (lines[j] ?? "").match(GRADE_RE)).find(Boolean) ?? null;
    const gradeText = grade
      ? grade[1]
        ? `${grade[1]}${grade[2] ? `/${grade[2]}` : ""} CGPA`
        : `${grade[3]}%`
      : "";

    window.forEach((j) => used.add(j));
    out.push({
      degree: degree.slice(0, 120),
      institution: institution.slice(0, 120),
      startYear: years.length > 1 ? (years[0] ?? null) : null,
      endYear: years.length > 0 ? (years.at(-1) ?? null) : null,
      grade: gradeText,
    });
  });

  return out.slice(0, 5);
}

// ── Whole resume ─────────────────────────────────────────

export function normaliseText(text: string): string[] {
  return text
    .replace(/\r/g, "\n")
    .replace(/ /g, " ")
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean);
}

export function parseResume(text: string, today = new Date()): ParsedResume {
  const lines = normaliseText(text);
  const sections = splitSections(lines);
  const all = lines.join("\n");

  const experienceLines = sections.experience ?? [];
  const educationLines = sections.education ?? lines;
  const skillLines = sections.skills ?? [];

  const experiences = parseExperience(experienceLines, today);
  const education = parseEducation(educationLines);

  return {
    name: findName(lines),
    email: findEmail(all),
    phone: findPhone(all),
    city: findCity(lines.slice(0, 15).join("\n")),
    linkedin: findLink(all, /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i),
    github: findLink(all, /(?:https?:\/\/)?github\.com\/[A-Za-z0-9_-]+/i),
    portfolio: findLink(
      all,
      /(?<![@\w.])(?:(?:https?:\/\/|www\.)(?!(?:www\.)?(?:[a-z]{2,3}\.)?(?:linkedin|github)\.com)[^\s)|,]+|[a-z0-9-]+\.(?:vercel\.app|netlify\.app|github\.io)(?:\/[^\s)|,]*)?)/i,
    ),
    skills: findSkills(all, skillLines.join("\n")).slice(0, 25),
    experiences,
    education,
    totalExpYears: totalYears(experiences, today),
  };
}
