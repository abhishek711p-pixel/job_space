import { canonicalSkill, findSkills, isKnownSkill } from "@/lib/resume/skills";

type ParsedExperience = {
  title: string;
  company: string;
  start: string;
  end: string;
  current: boolean;
  summary: string;
};

type ParsedEducation = {
  degree: string;
  institution: string;
  startYear: number | null;
  endYear: number | null;
  grade: string;
};

export type ParsedResume = {
  name: string;
  email: string;
  phone: string;
  city: string;
  targetRole: string;
  linkedin: string;
  github: string;
  portfolio: string;
  skills: string[];
  experiences: ParsedExperience[];
  education: ParsedEducation[];
  totalExpYears: number | null;
};

const MIN_READABLE_CHARS = 120;

export function isReadableText(text: string): boolean {
  const letters = text.match(/[A-Za-z]/g)?.length ?? 0;
  return letters >= MIN_READABLE_CHARS;
}

// ---------- Lines and sections ----------

type SectionKey =
  "experience" | "education" | "skills" | "projects" | "summary" | "certifications" | "other";

// Headings compared with everything but letters removed, so "E X P E R I E N C E",
// "Work Experience:" and "02. Experience" all match.
const HEADINGS: Record<SectionKey, string[]> = {
  experience: [
    "experience",
    "experiences",
    "workexperience",
    "professionalexperience",
    "relevantexperience",
    "relevantworkexperience",
    "industryexperience",
    "employment",
    "employmenthistory",
    "workhistory",
    "careerhistory",
    "careerexperience",
    "professionalbackground",
    "rolesresponsibilities",
    "experiencesummary",
    "internship",
    "internships",
    "internshipexperience",
    "experience and internships",
    "work and internship experience",
  ],
  education: [
    "education",
    "academics",
    "academic",
    "academicdetails",
    "academicbackground",
    "academicqualification",
    "academicqualifications",
    "academicprofile",
    "qualification",
    "qualifications",
    "educationalqualification",
    "educationalqualifications",
    "educationaldetails",
    "educationalbackground",
  ],
  skills: [
    "skills",
    "skill",
    "technicalskills",
    "keyskills",
    "coreskills",
    "softskills",
    "topskills",
    "skillset",
    "skillsets",
    "corecompetencies",
    "competencies",
    "technologies",
    "techstack",
    "tools",
    "tools and technologies",
    "areasofexpertise",
    "expertise",
    "itskills",
    "computerskills",
    "professionalskills",
    "technicalproficiency",
    "skills and tools",
    "skills and interests",
    "technicalstack",
    "skillscompetencies",
    "toolsplatforms",
    "coreskillstools",
    "softwaretools",
    "technicalexpertise",
  ],
  projects: [
    "projects",
    "project",
    "academicprojects",
    "personalprojects",
    "technicalprojects",
    "selectedprojects",
    "keyprojects",
    "notableprojects",
    "liveprojects",
    "freelanceprojects",
    "projectwork",
    "projectexperience",
    "majorprojects",
    "projectscasestudies",
    "personalacademicprojects",
  ],
  summary: [
    "summary",
    "profile",
    "aboutme",
    "about",
    "objective",
    "careerobjective",
    "professionalsummary",
    "profilesummary",
    "careersummary",
    "professionalprofile",
  ],
  certifications: [
    "certifications",
    "certification",
    "courses",
    "licenses and certifications",
    "licensescertifications",
    "certifications and courses",
    "trainings",
    "training",
    "honorsawards",
  ],
  other: [
    "achievements",
    "awards",
    "awards and achievements",
    "honors",
    "honors and awards",
    "languages",
    "hobbies",
    "interests",
    "extracurricular",
    "extracurricularactivities",
    "activities",
    "positionsofresponsibility",
    "leadership",
    "contact",
    "contactinfo",
    "contactdetails",
    "declaration",
    "references",
    "publications",
    "volunteering",
    "personaldetails",
    "personalinformation",
    "strengths",
    "links",
    "sociallinks",
    "profiles",
    "cocurricular",
  ],
};

const headingKey = (text: string) =>
  text
    .replace(/\s*\([^)]*\)\s*$/, "")
    .toLowerCase()
    .replace(/\band\b/g, "")
    .replace(/[^a-z]/g, "");

const HEADING_OF = new Map(
  Object.entries(HEADINGS).flatMap(([key, names]) =>
    names.map((n) => [headingKey(n), key as SectionKey]),
  ),
);

function headingOf(line: string): SectionKey | null {
  if (line.length > 50 || /:\s*\S/.test(line)) return null;
  return HEADING_OF.get(headingKey(line)) ?? null;
}

const BULLET_CHARS = /^[•●▪◦‣⁃∙·■□◆◇►▸➢➤✓✔❖*]\s*|^[-–]\s+/;
const DASH_END = /(?:-|–|—|to)$/i;

function normaliseText(text: string): string[] {
  const lines = text
    .replace(/\r/g, "\n")
    .replace(/ /g, " ")
    .split("\n")
    .map((raw) => {
      let line = raw.replace(/[ \t]+/g, " ").trim();
      // "E X P E R I E N C E" → "EXPERIENCE"
      const tokens = line.split(" ");
      if (tokens.length >= 4 && tokens.every((t) => t.length === 1)) line = tokens.join("");
      line = line
        .replace(BULLET_CHARS, "• ")
        .replace(/^(\|\s*)+|(\s*\|)+$/g, "")
        .trim();
      return line;
    })
    .filter((l) => l && l !== "•");

  // A date range split over two lines ("2022 –" / "Present") is put back together.
  const out: string[] = [];
  for (const line of lines) {
    const prev = out.at(-1);
    if (prev && DASH_END.test(prev) && new RegExp(`^${END}`, "i").test(line)) {
      out[out.length - 1] = `${prev} ${line}`;
    } else {
      out.push(line);
    }
  }
  return out;
}

type Sections = Partial<Record<SectionKey, string[]>> & { top: string[] };

function splitSections(lines: string[]): Sections {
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

// ---------- Contact details ----------

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /(?:\+?91[\s-]*|0)?([6-9]\d{2}[\s-]?\d{2}[\s-]?\d{5}|[6-9]\d{4}[\s-]?\d{5})(?!\d)/;

function findEmail(text: string): string {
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
  "Navi Mumbai",
  "Thane",
  "New Delhi",
  "Delhi",
  "Noida",
  "Greater Noida",
  "Gurugram",
  "Gurgaon",
  "Ghaziabad",
  "Faridabad",
  "Hyderabad",
  "Secunderabad",
  "Pune",
  "Chennai",
  "Kolkata",
  "Ahmedabad",
  "Gandhinagar",
  "Surat",
  "Vadodara",
  "Rajkot",
  "Jaipur",
  "Jodhpur",
  "Udaipur",
  "Kota",
  "Lucknow",
  "Kanpur",
  "Varanasi",
  "Prayagraj",
  "Allahabad",
  "Agra",
  "Meerut",
  "Gorakhpur",
  "Indore",
  "Bhopal",
  "Gwalior",
  "Jabalpur",
  "Chandigarh",
  "Mohali",
  "Ludhiana",
  "Amritsar",
  "Jalandhar",
  "Dehradun",
  "Shimla",
  "Jammu",
  "Srinagar",
  "Kochi",
  "Cochin",
  "Thiruvananthapuram",
  "Trivandrum",
  "Kozhikode",
  "Calicut",
  "Thrissur",
  "Coimbatore",
  "Madurai",
  "Tiruchirappalli",
  "Salem",
  "Vellore",
  "Mysuru",
  "Mysore",
  "Mangaluru",
  "Mangalore",
  "Hubballi",
  "Hubli",
  "Belagavi",
  "Visakhapatnam",
  "Vijayawada",
  "Guntur",
  "Tirupati",
  "Warangal",
  "Nagpur",
  "Nashik",
  "Aurangabad",
  "Kolhapur",
  "Solapur",
  "Patna",
  "Gaya",
  "Bhagalpur",
  "Muzaffarpur",
  "Ranchi",
  "Jamshedpur",
  "Dhanbad",
  "Bhubaneswar",
  "Cuttack",
  "Raipur",
  "Bilaspur",
  "Guwahati",
  "Siliguri",
  "Durgapur",
  "Goa",
  "Panaji",
];

const CITY_ALIASES: Record<string, string> = {
  Bangalore: "Bengaluru",
  Gurgaon: "Gurugram",
  Mysore: "Mysuru",
  Mangalore: "Mangaluru",
  Hubli: "Hubballi",
  Allahabad: "Prayagraj",
  Cochin: "Kochi",
  Trivandrum: "Thiruvananthapuram",
  Calicut: "Kozhikode",
  "New Delhi": "Delhi",
};

const STATES =
  "andhra pradesh|arunachal pradesh|assam|bihar|chhattisgarh|goa|gujarat|haryana|himachal pradesh|jharkhand|karnataka|kerala|madhya pradesh|maharashtra|manipur|meghalaya|mizoram|nagaland|odisha|punjab|rajasthan|sikkim|tamil nadu|telangana|tripura|uttar pradesh|uttarakhand|west bengal|delhi|jammu and kashmir|ladakh|puducherry|chandigarh";
const CITY_STATE_RE = new RegExp(`([A-Z][A-Za-z]+(?: [A-Z][A-Za-z]+)?),\\s*(?:${STATES})\\b`, "i");
const CITY_RE = new RegExp(
  `\\b(${[...CITIES].sort((a, b) => b.length - a.length).join("|")})\\b`,
  "i",
);

function cityName(raw: string): string {
  const known = CITIES.find((c) => c.toLowerCase() === raw.toLowerCase());
  return known ? (CITY_ALIASES[known] ?? known) : raw;
}

// Looks at the header and contact lines only, in reading order.
function findCity(lines: string[]): string {
  const contact = lines
    .slice(0, 12)
    .concat(
      lines.filter((l) => EMAIL_RE.test(l) || PHONE_RE.test(l) || /address|location/i.test(l)),
    );
  for (const line of contact) {
    if (headingOf(line)) continue;
    const pair = line.match(CITY_STATE_RE);
    if (pair?.[1]) return cityName(pair[1]);
    const city = line.match(CITY_RE);
    if (city?.[1]) return cityName(city[1]);
  }
  return "";
}

const NOT_A_NAME =
  /resume|curriculum|vitae|\bcv\b|profile|contact|summary|@|\d|linkedin|github|http|www\.|engineer|developer|designer|analyst|manager|student|intern\b|page \d/i;

function nameLike(line: string): boolean {
  if (!line || NOT_A_NAME.test(line) || headingOf(line)) return false;
  if (findSkills(line, line).length > 0 || CITY_RE.test(line)) return false;
  const words = line.split(" ");
  return words.length <= 5 && words.every((w) => /^[A-Za-z][A-Za-z.'-]*$/.test(w));
}

function titleCase(words: string[]): string {
  return words
    .map((w) => (w === w.toUpperCase() && w.length > 1 ? w[0] + w.slice(1).toLowerCase() : w))
    .join(" ");
}

function findName(lines: string[]): string {
  const top = lines
    .slice(0, 14)
    .map((l) => (l.split(" | ")[0] ?? "").replace(/^name\s*:\s*/i, "").trim());
  for (let i = 0; i < top.length; i++) {
    const line = top[i] ?? "";
    if (!nameLike(line)) continue;
    const words = line.split(" ");
    if (words.length >= 2) return titleCase(words);
    // Some designs put the first and last name on separate lines.
    const next = top[i + 1] ?? "";
    if (nameLike(next) && next.split(" ").length <= 2)
      return titleCase([...words, ...next.split(" ")]);
  }
  return "";
}

// ---------- Dates ----------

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
const POINT = `(?:${MONTH_WORD}\\.?(?:[\\s,'’-]*(?:19|20)\\d{2}|\\s?['’]\\s?\\d{2})|\\d{1,2}[/.-](?:(?:19|20)?\\d{2})|(?:19|20)\\d{2})`;
const END = `(?:${POINT}|present|current|currently|now|till date|till now|to date|today|ongoing|continuing)`;
const DATE_RANGE_RE = new RegExp(
  `(?:(${POINT})\\s*(?:-|–|—|~|to|till|until)\\s*(${END})|\\b(?:since|from)\\s+(${POINT}))(?:\\s*\\(\\s*[^)]*\\))?`,
  "i",
);

export function toMonth(raw: string): string {
  const value = raw.trim().toLowerCase();
  const word = value.match(new RegExp(`^(${MONTH_WORD})\\.?[\\s,'’-]*((?:19|20)?\\d{2})$`, "i"));
  if (word?.[1] && word[2]) {
    const month = MONTHS[word[1].startsWith("sept") ? "sept" : word[1].slice(0, 3)] ?? 1;
    const year =
      word[2].length === 2 ? `${Number(word[2]) <= 40 ? "20" : "19"}${word[2]}` : word[2];
    return `${year}-${String(month).padStart(2, "0")}`;
  }
  const numeric = value.match(/^(\d{1,2})[/.-]((?:19|20)?\d{2})$/);
  if (numeric?.[1] && numeric[2]) {
    const month = Math.min(12, Math.max(1, Number(numeric[1])));
    const year =
      numeric[2].length === 2
        ? `${Number(numeric[2]) <= 40 ? "20" : "19"}${numeric[2]}`
        : numeric[2];
    return `${year}-${String(month).padStart(2, "0")}`;
  }
  const year = value.match(/^((?:19|20)\d{2})$/);
  return year?.[1] ? `${year[1]}-01` : "";
}

function isCurrentWord(raw: string): boolean {
  return /present|current|now|till date|to date|today|ongoing|continuing/i.test(raw);
}

function monthsBetween(start: string, end: string): number {
  const [sy, sm] = start.split("-").map(Number);
  const [ey, em] = end.split("-").map(Number);
  if (!sy || !sm || !ey || !em) return 0;
  return Math.max(0, (ey - sy) * 12 + (em - sm) + 1);
}

// ---------- Experience ----------

const ROLE_WORDS =
  "engineer|developer|intern|internship|analyst|manager|designer|executive|associate|lead|consultant|specialist|officer|trainee|scientist|architect|administrator|coordinator|head|director|sde|programmer|tester|representative|agent|assistant|founder|co-founder|freelancer?|teacher|tutor|mentor|supervisor|researcher|fellow|apprentice|accountant|technician|marketer|writer|editor|partner|owner|ambassador|volunteer|strategist|operator|advisor|merchandiser|planner|buyer|creator|growth|vp|president|ceo|cto|coo";
const ROLE_RE = new RegExp(`\\b(${ROLE_WORDS})\\b`, "i");
// A part ending in a role word is a title ("Senior Software Engineer"); one ending in a
// company word, or carrying Pvt/Ltd/Inc, is a company ("Zoho Corporation").
const TITLE_END_RE = new RegExp(`\\b(${ROLE_WORDS})s?\\.?\\)?$|\\b(intern|trainee)\\b`, "i");
const COMPANY_RE =
  /\b(pvt|private|ltd|limited|llp|inc|corp)\b|\b(corporation|company|technologies|technology|solutions|systems|services|labs|software|consulting|consultancy|group|industries|enterprises|ventures|bank|university|institute|college)\.?$/i;
const PLACE_RE = new RegExp(`^(?:remote|hybrid|on-?site|india|work from home|wfh|${STATES})$`, "i");
const SMALL_WORDS = new Set([
  "of",
  "and",
  "in",
  "at",
  "for",
  "the",
  "to",
  "on",
  "&",
  "a",
  "an",
  "with",
  "|",
  "-",
  "–",
  "—",
  "@",
]);

function isPlace(part: string): boolean {
  const pieces = part.split(/,\s*/);
  return pieces.every(
    (p) =>
      PLACE_RE.test(p.trim()) || CITIES.some((c) => c.toLowerCase() === p.trim().toLowerCase()),
  );
}

// A short line that is mostly capitalised words: a title, company or place, not a sentence.
function headerLike(line: string): boolean {
  if (line.startsWith("•") || line.length > 90 || /[.!]$/.test(line)) return false;
  if (
    /^(designation|role|position|company|organi[sz]ation|employer|duration|period|location)\s*:/i.test(
      line,
    )
  )
    return true;
  const words = line
    .split(/\s+/)
    .filter((w) => !SMALL_WORDS.has(w.toLowerCase()) && /[A-Za-z]/.test(w));
  if (words.length === 0 || words.length > 12) return false;
  const capital = words.filter((w) => /^[A-Z0-9(“"']/.test(w)).length;
  return capital / words.length >= 0.6;
}

function stripDates(line: string): string {
  return line
    .replace(DATE_RANGE_RE, " ")
    .replace(/\(\s*\d+\s*(years?|yrs?|months?|mos?)[^)]*\)/gi, " ")
    .replace(/(?:^|[|,•·–—-])\s*\d+\s*(?:years?|yrs?|months?|mos?)\b\s*(?=$|[|,•·–—-])/gi, " ")
    .replace(/^(duration|period)\s*:.*$/i, "")
    .replace(/\(\s*\)/g, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s|,·•–—:-]+|[\s|,·•–—:(-]+$/g, "")
    .trim();
}

function headerParts(line: string): { title?: string; company?: string; parts: string[] } {
  const labelled = line.match(
    /^(designation|role|position|company|organi[sz]ation|employer|location)\s*:\s*(.+)$/i,
  );
  if (labelled?.[1] && labelled[2]) {
    const label = labelled[1].toLowerCase();
    if (label === "location") return { parts: [] };
    return /designation|role|position/.test(label)
      ? { title: labelled[2], parts: [] }
      : { company: labelled[2], parts: [] };
  }
  const parts = stripDates(line)
    .split(/\s+(?:at|@)\s+|\s*[|·•–—]\s*|\s+-\s+|,\s+|\s*\(\s*|\s*\)\s*/)
    .map((p) => p.trim())
    .filter((p) => p && !isPlace(p));
  return { parts };
}

function titleAndCompany(lines: string[]): { title: string; company: string } {
  let title = "";
  let company = "";
  const loose: string[] = [];
  for (const line of lines) {
    const h = headerParts(line);
    if (h.title && !title) title = h.title;
    if (h.company && !company) company = h.company;
    loose.push(...h.parts);
  }
  if (!title) title = loose.find((p) => TITLE_END_RE.test(p) && !COMPANY_RE.test(p)) ?? "";
  if (!company) company = loose.find((p) => p !== title && COMPANY_RE.test(p)) ?? "";
  if (!company) company = loose.find((p) => p !== title && !ROLE_RE.test(p)) ?? "";
  if (!title) title = loose.find((p) => p !== company) ?? "";
  return { title, company };
}

function collectHeaders(
  lines: string[],
  at: number,
  step: -1 | 1,
  limit: number,
  used: Set<number>,
): number[] {
  const head: number[] = [];
  for (let j = at + step; head.length < 3 && j !== limit && j >= 0 && j < lines.length; j += step) {
    const line = lines[j] ?? "";
    if (used.has(j) || !headerLike(line)) break;
    head.push(j);
    used.add(j);
  }
  return head;
}

function parseUndatedExperience(lines: string[]): ParsedExperience[] {
  const entries: { head: string[]; body: string[] }[] = [];
  let inBody = false;

  for (const line of lines) {
    if (line.startsWith("•")) {
      const last = entries.at(-1);
      if (last) last.body.push(line.replace(/^•\s*/, ""));
      inBody = true;
      continue;
    }
    const isWrappedBody = inBody && (/^[a-z]/.test(line) || /[.!]$/.test(line));
    const looksLikeHeader =
      !isWrappedBody &&
      line.length <= 120 &&
      !/[.!]$/.test(line) &&
      (line.includes("|") || /\s+(?:at|@)\s+/i.test(line) || headerLike(line));

    if (looksLikeHeader) {
      if (!inBody && entries.length > 0 && entries.at(-1)!.head.length < 2) {
        entries.at(-1)!.head.push(line);
      } else {
        entries.push({ head: [line], body: [] });
      }
      inBody = false;
    } else if (inBody && entries.length > 0) {
      entries.at(-1)!.body.push(line);
    }
  }

  return entries.slice(0, 10).flatMap((entry) => {
    const { title, company } = titleAndCompany(entry.head);
    if (!title && !company) return [];
    return [
      {
        title: title.slice(0, 80),
        company: company.slice(0, 80),
        start: "",
        end: "",
        current: false,
        summary: entry.body.join(" ").slice(0, 400),
      },
    ];
  });
}

function parseExperience(lines: string[], today = new Date()): ParsedExperience[] {
  const nowMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const anchors = lines.flatMap((l, i) => (DATE_RANGE_RE.test(l) ? [i] : []));
  if (anchors.length === 0) return parseUndatedExperience(lines);

  // Layouts put the title and company either above the dates or on and below them.
  // Ignore place-only text on the date line when checking whether the title sits above.
  const first = anchors[0] ?? 0;
  const firstParts = headerParts(lines[first] ?? "");
  const firstHasHeader = Boolean(
    firstParts.title || firstParts.company || firstParts.parts.length > 0,
  );
  const above = first > 0 && headerLike(lines[first - 1] ?? "") && !firstHasHeader;

  const used = new Set(anchors);
  const entries = anchors.map((at, n) => {
    const step: -1 | 1 = above ? -1 : 1;
    const limit = above ? (anchors[n - 1] ?? -1) : (anchors[n + 1] ?? lines.length);
    const head = collectHeaders(lines, at, step, limit, used);
    return {
      at,
      head,
      prevAnchor: anchors[n - 1] ?? -1,
      nextAnchor: anchors[n + 1] ?? lines.length,
    };
  });

  return entries.slice(0, 10).flatMap((entry, n) => {
    const line = lines[entry.at] ?? "";
    const range = line.match(DATE_RANGE_RE);
    const startRaw = range?.[1] ?? range?.[3];
    const start = startRaw ? toMonth(startRaw) : "";
    if (!start) return [];
    const endRaw = range?.[3] ? "present" : (range?.[2] ?? "");
    if (!endRaw) return [];
    const current = isCurrentWord(endRaw);

    let head = entry.head;
    let headLines = [...head].sort((a, b) => a - b).map((j) => lines[j] ?? "");
    let { title, company } = titleAndCompany([line, ...headLines].filter((l) => l.length <= 120));
    if (!title && !company) {
      const altStep: -1 | 1 = above ? 1 : -1;
      const altLimit = above ? entry.nextAnchor : entry.prevAnchor;
      const altHead = collectHeaders(lines, entry.at, altStep, altLimit, used);
      if (altHead.length > 0) {
        head = altHead;
        headLines = [...head].sort((a, b) => a - b).map((j) => lines[j] ?? "");
        ({ title, company } = titleAndCompany([line, ...headLines].filter((l) => l.length <= 120)));
      }
    }
    if (!title && !company) return [];

    const bodyStart = Math.max(entry.at, ...head) + 1;
    const next = entries[n + 1];
    const bodyEnd = next ? Math.min(next.at, ...next.head) : lines.length;
    const summary = lines
      .slice(bodyStart, Math.max(bodyStart, bodyEnd))
      .map((l) => l.replace(/^•\s*/, ""))
      .join(" ")
      .slice(0, 400);

    return [
      {
        title: title.slice(0, 80),
        company: company.slice(0, 80),
        start,
        end: current ? "" : toMonth(endRaw) || nowMonth,
        current,
        summary,
      },
    ];
  });
}

export function totalYears(experiences: ParsedExperience[], today = new Date()): number | null {
  if (experiences.length === 0) return null;
  const nowMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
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

// ---------- Education ----------

const DEGREE_RE =
  /\b(b\.?\s?tech|m\.?\s?tech|b\.?\s?e\.?(?=\s|$|,)|m\.?\s?e\.?(?=\s|$|,)|b\.?\s?sc|m\.?\s?sc|bca|mca|mba|bba|bms|bbm|b\.?\s?com|m\.?\s?com|b\.?\s?a\.?(?=\s|$|,|\()|m\.?\s?a\.?(?=\s|$|,|\()|b\.?\s?des|m\.?\s?des|b\.?\s?ed(?![a-z])|m\.?\s?ed(?![a-z])|b\.?\s?arch|b\.?\s?pharm|m\.?\s?pharm|mbbs|llb|llm|ph\.?\s?d|pgdm|pgdbm|bachelor(?:'s)?(?: of [a-z ]+)?|master(?:'s)?(?: of [a-z ]+)?|diploma(?: in [a-z ]+)?|post graduate|class (?:x|xii|10|12)(?:th)?|(?:10|12)th|hsc|ssc|senior secondary|higher secondary|intermediate|matriculation)(?![a-z])/i;
const INSTITUTION_RE =
  /\b(university|college|institute|iit|iim|nit|iiit|bits|nift|nid|school|academy|vidyalaya|vishwavidyalaya|mahavidyalaya|vidyapeeth|vidyapith|polytechnic|campus)\b/i;
const TABLE_HEADER_RE =
  /^(qualification|degree|course|examination|exam|class|institute|institution|college|school|university|board|year|year of passing|passing year|score|percentage|cgpa|marks|grade|result)$/i;
const YEAR_RE = /\b((?:19|20)\d{2})\b/g;

function findGrade(text: string): string {
  const outOf = text.match(/(\d{1,2}(?:\.\d{1,2})?)\s*\/\s*(10|4|5)(?:\.0)?\s*(cgpa|gpa|cpi)?/i);
  if (outOf?.[1]) {
    const label = outOf[3] ?? (/\bgpa\b/i.test(text) && !/cgpa/i.test(text) ? "GPA" : "CGPA");
    return `${outOf[1]}/${outOf[2]} ${label.toUpperCase()}`;
  }
  const labelFirst = text.match(/\b(cgpa|gpa|cpi|sgpa)\s*(?:of|:|-)?\s*(\d{1,2}(?:\.\d{1,2})?)/i);
  if (labelFirst?.[1] && labelFirst[2]) return `${labelFirst[2]} ${labelFirst[1].toUpperCase()}`;
  const valueFirst = text.match(/(\d{1,2}(?:\.\d{1,2})?)\s*(cgpa|gpa|cpi|sgpa)\b/i);
  if (valueFirst?.[1] && valueFirst[2]) return `${valueFirst[1]} ${valueFirst[2].toUpperCase()}`;
  const percent =
    text.match(/(\d{2}(?:\.\d{1,2})?)\s*%/) ??
    text.match(/\b(?:percentage|marks|score)\s*[:-]?\s*(\d{2}(?:\.\d{1,2})?)\b/i);
  return percent?.[1] ? `${percent[1]}%` : "";
}

function cleanPiece(value: string): string {
  return value
    .replace(
      /\b(?:cgpa|gpa|cpi|sgpa|percentage|marks|score)\b\s*[:-]?\s*\d{1,2}(?:\.\d{1,2})?(?:\s*\/\s*\d+)?/gi,
      " ",
    )
    .replace(
      /\d{1,2}(?:\.\d{1,2})?\s*(?:\/\s*(?:10|4|5)(?:\.0)?)?\s*(?:cgpa|gpa|cpi|sgpa)\b/gi,
      " ",
    )
    .replace(/\d{1,2}(?:\.\d{1,2})?\s*\/\s*(?:10|4|5)\b/g, " ")
    .replace(/\d{2}(?:\.\d{1,2})?\s*%/g, " ")
    .replace(DATE_RANGE_RE, " ")
    .replace(YEAR_RE, " ")
    .replace(/\(\s*[-–]?\s*\)/g, " ")
    .replace(/\s+(?:with|from|at|in)\s*$/i, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s|,·•–—:-]+|[\s|,·•–—:(-]+$/g, "")
    .trim();
}

const notPlace = (piece: string) =>
  piece
    .split(/,\s*/)
    .filter((p) => p && !isPlace(p))
    .join(", ");

function educationEntryFromLines(block: string[]): ParsedEducation | null {
  const text = block.join(" | ");
  let degree = "";
  let institution = "";
  block.forEach((line, i) => {
    // "B.Com from Gujarat University, 2019": the part after "from" is the institution.
    const from = line.match(/^(.+?)\s+(?:from|at)\s+(.+)$/i);
    if (from?.[1] && from[2] && DEGREE_RE.test(from[1])) {
      degree ||= cleanPiece(from[1]);
      institution ||= notPlace(cleanPiece(from[2]));
      return;
    }
    const parts = line
      .split(/\s+\|\s+|\s+[–—·]\s+/)
      .map(cleanPiece)
      .filter(Boolean);
    for (const part of parts) {
      const isDegree = DEGREE_RE.test(part);
      const isInstitution = INSTITUTION_RE.test(part);
      if (isDegree && isInstitution) {
        // "Class XII, Delhi Public School" or "B.Tech - IIT Delhi"
        const pieces = part.split(/,\s*|\s+-\s+/);
        degree ||= pieces.filter((p) => DEGREE_RE.test(p)).join(", ");
        institution ||= pieces.filter((p) => !DEGREE_RE.test(p) && !isPlace(p)).join(", ");
      } else if (isDegree) {
        degree ||= part;
      } else if (isInstitution && !institution) {
        institution = notPlace(part);
        // A long name wrapped in a narrow column: "Indian Institute of Management" / "Kozhikode".
        const next = block[i + 1] ?? "";
        const wrapped = /^[A-Z][A-Za-z.]+(?: [A-Z][A-Za-z.]+)?$/.test(next);
        if (
          parts.length === 1 &&
          line.length >= 25 &&
          wrapped &&
          !DEGREE_RE.test(next) &&
          !INSTITUTION_RE.test(next)
        ) {
          institution += ` ${next}`;
        }
      }
    }
  });
  if (!degree && !institution) return null;
  // No college word ("Devi Ahilya Vishwavidyalaya", "ICAI"): take the other named line.
  if (degree && !institution) {
    institution =
      block
        .map((l) => notPlace(cleanPiece(l)))
        .find((l) => /[A-Za-z]{3}/.test(l) && !DEGREE_RE.test(l) && l.length <= 80) ?? "";
  }
  const years = [...text.matchAll(YEAR_RE)].map((m) => Number(m[1])).sort((a, b) => a - b);
  return {
    degree: degree.slice(0, 120),
    institution: institution.slice(0, 120),
    startYear: years.length > 1 ? (years[0] ?? null) : null,
    endYear: years.at(-1) ?? null,
    grade: findGrade(text).slice(0, 20),
  };
}

function parseEducation(lines: string[]): ParsedEducation[] {
  const blocks: string[][] = [];
  let block: string[] = [];
  let hasDegree = false;
  let hasInstitution = false;

  for (const line of lines) {
    if (line.split(/\s*\|\s*/).every((p) => TABLE_HEADER_RE.test(p.trim()))) continue;
    const degree = DEGREE_RE.test(line);
    const institution = INSTITUTION_RE.test(line);
    if (
      (degree && hasDegree) ||
      (institution && hasInstitution) ||
      (degree && institution && block.length)
    ) {
      blocks.push(block);
      block = [];
      hasDegree = hasInstitution = false;
    }
    if (!degree && !institution && block.length === 0) continue;
    block.push(line);
    hasDegree ||= degree;
    hasInstitution ||= institution;
  }
  if (block.length) blocks.push(block);

  return blocks
    .map(educationEntryFromLines)
    .filter((e): e is ParsedEducation => e !== null)
    .slice(0, 6);
}

// ---------- Skills ----------

const SKILL_CATEGORY_WORDS = new Set([
  "technical",
  "core",
  "key",
  "soft",
  "top",
  "it",
  "computer",
  "web",
  "mobile",
  "front",
  "frontend",
  "back",
  "backend",
  "full",
  "fullstack",
  "stack",
  "skill",
  "skills",
  "skillset",
  "skillsets",
  "tool",
  "tools",
  "technology",
  "technologies",
  "tech",
  "language",
  "languages",
  "programming",
  "coding",
  "framework",
  "frameworks",
  "library",
  "libraries",
  "database",
  "databases",
  "db",
  "orm",
  "orms",
  "storage",
  "platform",
  "platforms",
  "cloud",
  "devops",
  "deployment",
  "hosting",
  "infra",
  "infrastructure",
  "version",
  "control",
  "vcs",
  "api",
  "apis",
  "auth",
  "authentication",
  "security",
  "design",
  "ui",
  "ux",
  "testing",
  "qa",
  "automation",
  "analytics",
  "data",
  "ml",
  "ai",
  "cs",
  "fundamental",
  "fundamentals",
  "concept",
  "concepts",
  "competency",
  "competencies",
  "expertise",
  "proficiency",
  "proficiencies",
  "other",
  "others",
  "interpersonal",
  "developer",
  "software",
  "system",
  "systems",
  "marketing",
  "ecommerce",
  "product",
  "utility",
  "utilities",
  "integration",
  "integrations",
  "methodology",
  "methodologies",
]);

function isSkillCategoryLabel(raw: string): boolean {
  const words = raw
    .toLowerCase()
    .replace(/\be-?commerce\b/g, "ecommerce")
    .replace(/\bfront-?end\b/g, "frontend")
    .replace(/\bback-?end\b/g, "backend")
    .replace(/\bfull-?stack\b/g, "fullstack")
    .replace(/\band\b/g, " ")
    .split(/[^a-z]+/)
    .filter(Boolean);
  return words.length > 0 && words.every((w) => SKILL_CATEGORY_WORDS.has(w));
}

const SKILL_PROSE_RE =
  /\b(?:built|designed|developed|created|implemented|managed|led|worked on|responsible for|handled|optimised|optimized)\b/i;

const EDGE_STOPWORD_RE =
  /^(?:and|or|for|with|of|in|on|to|by|from|at|as|the|a|an|using|via|into|that|which)\s+|\s+(?:and|or|for|with|of|in|on|to|by|from|at|as|the|a|an|using|via|into|that|which)$/i;

const SKILL_NOISE_WORD_RE =
  /\b(?:implementation|optimisation|optimization|modelling|modeling|configuration|operations|branches|requests|reviews|ownership|gathering|stories|sprints|pages|dashboards|modules|filters|users|catalogues|listings|components|hooks|queries|endpoints|workflows|deployments|features)\b/i;

// "Proficient in Python, SQL and Tableau, with working knowledge of Power BI."
const LEAD_IN =
  /^(?:with\s+)?(?:(?:working|basic|good|strong|hands-on)\s+)?(?:knowledge of|proficient in|proficiency in|experience (?:in|with)|experienced in|familiar with|familiarity with|skilled in|expert in|good at)\s+/i;

function expandSkillParens(line: string): string {
  // Category prefixes expand all items ("Backend (PostgreSQL, Supabase)");
  // skill qualifiers keep only recognized skills inside parens ("Next.js (App Router)" -> "Next.js").
  return line.replace(
    /([A-Za-z0-9.+#/-]*(?:\s+[A-Za-z0-9.+#/-]+){0,3})\s*\(([^()]{1,120})\)/g,
    (_, prefix: string, inner: string) => {
      const trimmedPrefix = prefix.trim();
      if (!trimmedPrefix || isSkillCategoryLabel(trimmedPrefix)) {
        return `, ${inner}, `;
      }
      const insideKnown = findSkills(inner, inner);
      return insideKnown.length > 0
        ? `${trimmedPrefix}, ${insideKnown.join(", ")}, `
        : `${trimmedPrefix} `;
    },
  );
}

function splitSkillParts(line: string): string[] {
  return expandSkillParens(line)
    .split(/\s*[,;|•·]\s*|\s{2,}|\s+(?:\/|&|and)\s+/i)
    .flatMap((part) => {
      const trimmed = part.trim();
      if (!trimmed || isKnownSkill(trimmed) || !trimmed.includes("/")) return [trimmed];
      const slashPieces = trimmed
        .split("/")
        .map((p) => p.trim())
        .filter(Boolean);
      return slashPieces.length > 1 && slashPieces.every((p) => isKnownSkill(p))
        ? slashPieces
        : [trimmed];
    });
}

function joinWrappedSkillLines(lines: string[]): string[] {
  const merged: string[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    const prev = merged.at(-1);
    const isNewEntry =
      raw.startsWith("•") || /^[A-Za-z0-9 &/.-]{2,40}:\s*/.test(line) || isSkillCategoryLabel(line);
    if (prev && !isNewEntry && (/(?:,|\band|\bor|&|\/)$/i.test(prev) || /^[a-z]/.test(line))) {
      merged[merged.length - 1] = `${prev} ${line}`;
    } else {
      merged.push(line);
    }
  }
  return merged;
}

// Items of a skills list, with category labels ("Languages:") and levels removed.
function skillItems(lines: string[]): { items: string[]; proseLines: string[] } {
  const items: string[] = [];
  const proseLines: string[] = [];
  for (const raw of joinWrappedSkillLines(lines)) {
    let line = raw.replace(/^•\s*/, "").trim();
    const labelled = line.match(/^([A-Za-z0-9 &/.-]{2,40}):\s*(.+)$/);
    if (labelled?.[1] && labelled[2]) {
      if (!isSkillCategoryLabel(labelled[1].trim())) {
        // Narrative or project line inside the skills section (e.g. "E-commerce Modules: ...").
        proseLines.push(line);
        continue;
      }
      line = labelled[2];
    } else if (isSkillCategoryLabel(line)) {
      continue;
    } else if ((raw.startsWith("•") && line.length > 65) || SKILL_PROSE_RE.test(line)) {
      proseLines.push(line);
      continue;
    }

    for (const part of splitSkillParts(line)) {
      const skill = part
        .replace(LEAD_IN, "")
        .replace(/\s*\((?:basic|intermediate|advanced|expert|beginner)\)$/i, "")
        .replace(/^[()]+|[().:]+$/g, "")
        .trim();
      if (!skill || !/[A-Za-z]/.test(skill) || skill.length > 35) continue;
      if (/[():]/.test(skill) || EDGE_STOPWORD_RE.test(skill)) continue;

      if (isKnownSkill(skill)) {
        items.push(canonicalSkill(skill));
        continue;
      }
      const matched = findSkills(skill);
      if (matched.length > 0) {
        items.push(...matched);
        continue;
      }
      if (isSkillCategoryLabel(skill)) continue;

      const words = skill.split(/\s+/);
      if (
        words.length > 3 ||
        skill === skill.toLowerCase() ||
        SKILL_NOISE_WORD_RE.test(skill) ||
        SKILL_PROSE_RE.test(skill)
      ) {
        proseLines.push(skill);
        continue;
      }
      items.push(skill);
    }
  }
  return { items, proseLines };
}

const URL_LINE = /https?:\/\/|www\.|\.(?:com|in|io|app|dev)\b|@/i;

// The skills list first, then well known skills named in role and project descriptions.
function findAllSkills(all: string, section: string[], workText: string): string[] {
  const { items, proseLines } = skillItems(section.filter((l) => !URL_LINE.test(l)));
  const proseText = proseLines.join("\n");
  let skills = [...items, ...(proseText ? findSkills(proseText) : []), ...findSkills(workText)];
  // With no usable skills list, fall back to skills named anywhere in the resume.
  if (skills.length < 3) skills = [...skills, ...findSkills(all, items.join("\n"))];
  const seen = new Set<string>();
  return skills.filter((s) => !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase())).slice(0, 30);
}

const PORTFOLIO_LABEL_RE = /^(?:portfolio|website|web|site|blog)\s*:\s*(.+)$/i;
const PORTFOLIO_URL_RE =
  /(?<![@\w.])(?:(?:https?:\/\/|www\.)(?!(?:www\.)?(?:[a-z]{2,3}\.)?(?:linkedin|github|leetcode|codeforces|codechef|hackerrank|hackerearth|geeksforgeeks|kaggle|instagram|facebook|twitter|x|youtube)\.(?:com|org)\b)[^\s)|,]+|[a-z0-9-]+\.(?:vercel\.app|netlify\.app|github\.io)(?:\/[^\s)|,]*)?)/i;

function findPortfolio(lines: string[], sections: Sections): string {
  // Only scan header/contact lines or explicitly labelled Portfolio/Website lines so
  // live project URLs in Projects or Experience never become the candidate's portfolio.
  for (const line of lines) {
    const labelled = line.match(PORTFOLIO_LABEL_RE);
    if (labelled?.[1]) {
      const found = findLink(labelled[1], PORTFOLIO_URL_RE);
      if (found) return found;
    }
  }
  const candidates: string[] = [];
  for (const line of lines.slice(0, 18)) {
    const h = headingOf(line);
    if (h && h !== "other") break;
    candidates.push(line);
  }
  for (const line of sections.other ?? []) {
    candidates.push(line);
  }
  return findLink(candidates.join("\n"), PORTFOLIO_URL_RE);
}

function findTargetRole(lines: string[], name: string, experiences: ParsedExperience[]): string {
  for (const raw of lines.slice(0, 8)) {
    if (headingOf(raw)) break;
    if (name && raw.toLowerCase() === name.toLowerCase()) continue;
    if (
      EMAIL_RE.test(raw) ||
      PHONE_RE.test(raw) ||
      /https?:\/\/|linkedin\.com|github\.com/i.test(raw)
    ) {
      continue;
    }
    for (const part of raw.split(/\s*[|·•]\s*/)) {
      const cleaned = part
        .replace(/\s+(?:at|@)\s+.+$/i, "")
        .replace(/\s*\([^)]*\)\s*$/, "")
        .trim();
      if (!cleaned || cleaned.length > 60 || /[.!]/.test(cleaned)) continue;
      if (ROLE_RE.test(cleaned) && !CITY_RE.test(cleaned)) {
        return cleaned;
      }
    }
  }
  return experiences[0]?.title ?? "";
}

// ---------- Resume ----------

export function parseResume(text: string, today = new Date()): ParsedResume {
  const lines = normaliseText(text);
  const sections = splitSections(lines);
  const all = lines.join("\n");

  const name = findName(lines);
  const experiences = parseExperience(sections.experience ?? [], today);
  const education = parseEducation(sections.education ?? lines);
  // LinkedIn PDFs run straight from "Top Skills" into the name and headline.
  const skillLines = sections.skills ?? [];
  const nameAt = skillLines.findIndex((l) => name && l.toLowerCase() === name.toLowerCase());

  return {
    name,
    email: findEmail(all),
    phone: findPhone(all),
    city: findCity(lines),
    targetRole: findTargetRole(lines, name, experiences),
    linkedin: findLink(all, /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9_.-]+/i),
    github: findLink(
      all,
      /(?:https?:\/\/)?(?:www\.)?github\.com\/(?!(?:features|topics|trending|explore|orgs|marketplace|settings|about|pricing|enterprise|login|signup)\b)[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}/i,
    ),
    portfolio: findPortfolio(lines, sections),
    skills: findAllSkills(
      all,
      nameAt >= 0 ? skillLines.slice(0, nameAt) : skillLines,
      [...experiences.map((e) => e.summary), ...(sections.projects ?? [])].join("\n"),
    ),
    experiences,
    education,
    totalExpYears: totalYears(experiences, today),
  };
}
