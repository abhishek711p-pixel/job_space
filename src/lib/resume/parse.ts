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
  /**
   * How sure the parser is of each contact field: "high" when the value is unambiguous,
   * "medium" when it should be checked, "none" when nothing was found. The profile review
   * asks the person to check anything that isn't "high".
   */
  confidence: Record<"name" | "email" | "phone" | "linkedin" | "github" | "portfolio", Confidence>;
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
      // "E X P E R I E N C E" → "EXPERIENCE", and "I S H I T A   V E R M A" → "ISHITA VERMA"
      // (a wider gap between letters marks the space between words).
      const spaced = raw.trim().split(/\s{2,}|\t+/);
      const letterSpaced =
        spaced.join(" ").replace(/\s+/g, " ").split(" ").length >= 4 &&
        spaced.every((g) => g.split(/\s/).every((t) => t.length === 1));
      let line = letterSpaced
        ? spaced.map((g) => g.replace(/\s/g, "")).join(" ")
        : raw.replace(/[ \t]+/g, " ").trim();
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
    if (
      prev &&
      ((DASH_END.test(prev) && new RegExp(`^${END}`, "i").test(line)) ||
        (new RegExp(`\\b${MONTH_WORD}\\.?$`, "i").test(prev) && /^(?:19|20)\d{2}\b/.test(line)))
    ) {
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
  const found = text.match(EMAIL_RE)?.[0] ?? "";
  // PDFs sometimes glue a label to the address: "Emailarjun@..." or "Namesid@...".
  return found.replace(/^(?:E-?mail|Mail|Name|Id)(?=[a-z0-9])/, "").toLowerCase();
}

export function findPhone(text: string): string {
  const match = text.match(PHONE_RE);
  if (!match?.[1]) return "";
  const digits = match[1].replace(/\D/g, "");
  return digits.length === 10 ? digits : "";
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

// ---------- Name ----------

export type Confidence = "high" | "medium" | "none";

// Words that never appear in a person's name but often sit at the top of a resume:
// titles, headings, job titles, organisations, degrees.
const NAME_BLOCK_WORDS = new Set(
  (
    "resume|résumé|curriculum|vitae|cv|biodata|profile|summary|objective|career|contact|details|" +
    "personal|information|info|about|me|skills|skill|technical|key|core|experience|work|" +
    "employment|education|academic|academics|qualification|qualifications|projects|project|" +
    "certifications|certification|achievements|awards|languages|hobbies|interests|declaration|" +
    "references|reference|portfolio|page|address|email|mobile|phone|tel|linkedin|github|" +
    "professional|overview|highlights|strengths|competencies|tools|toolbox|what|where|done|" +
    "studied|university|college|institute|institution|school|academy|vidyalaya|campus|" +
    "technologies|technology|solutions|systems|services|labs|lab|software|consulting|pvt|" +
    "private|ltd|limited|llp|inc|corp|corporation|company|group|studio|studios|foundation|" +
    "enterprises|industries|bank|hospital|btech|mtech|bachelor|bachelors|master|masters|mba|" +
    "mca|bca|bsc|msc|bcom|mcom|ba|ma|phd|diploma|hsc|ssc|cbse|icse|degree|fresher|freshers|" +
    "senior|junior|sr|jr|trainee|india|remote|hybrid|the|of|for|with|in|to|at|from|by|on|" +
    "my|your|our|this|that|is|are|was|am"
  ).split("|"),
);
// Small joining words some names have ("Mohd bin Rashid", "Maria de Souza").
const NAME_PARTICLES = new Set(["bin", "binti", "de", "da", "del", "van", "von", "al", "el", "ul"]);
const NAME_WORD_RE = /^\p{Lu}[\p{L}'’.-]*$|^\p{Lu}\.$/u;
const NAME_LABEL_RE = /^(?:full\s+)?name\s*[:|-]?\s*/i;
// Titles in front of a name are not part of it: "Dr. Anjali Mehta", "CA Pooja Desai".
const HONORIFIC_RE = /^(?:mr|mrs|ms|miss|dr|prof|er|ca|cs|adv|shri|smt|sri)\.?\s+/i;
// Separators that put a name and a title or city on one line: "Meera Pillai – Backend Engineer".
const NAME_SPLIT_RE = /\s+[|–—-]\s+|\s*[·•,]\s*|\s+\|\s*/;

function titleCase(words: string[]): string {
  return words
    .map((w) =>
      w.length > 1 && w === w.toUpperCase()
        ? w
            .toLowerCase()
            .replace(/(^|[-'’.])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase())
        : w,
    )
    .join(" ");
}

/** True when the words could be a person's name: 1 to 5 capitalised words, nothing else. */
function nameWords(part: string): string[] | null {
  const cleaned = part
    .replace(NAME_LABEL_RE, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(HONORIFIC_RE, "");
  if (!cleaned || cleaned.length > 45 || /[\d@/:_]|https?|www\./i.test(cleaned)) return null;
  if (headingOf(cleaned) || CITY_RE.test(cleaned) || findSkills(cleaned, cleaned).length > 0) {
    return null;
  }
  const words = cleaned.split(" ");
  if (words.length > 5) return null;
  for (const w of words) {
    const bare = w.toLowerCase().replace(/[.'’]/g, "");
    if (NAME_PARTICLES.has(bare)) continue;
    if (NAME_BLOCK_WORDS.has(bare) || ROLE_RE.test(w)) return null;
    if (!NAME_WORD_RE.test(w)) return null;
  }
  if (words.every((w) => NAME_PARTICLES.has(w.toLowerCase()))) return null;
  return words;
}

/** Name words that also appear in the email address ("arjun.nair.codes@..."). */
function emailOverlap(words: string[], email: string): number {
  const local =
    email
      .split("@")[0]
      ?.toLowerCase()
      .replace(/[^a-z]/g, " ") ?? "";
  if (!local.trim()) return 0;
  const squashed = local.replace(/\s+/g, "");
  return words.filter((w) => {
    const part = w.toLowerCase().replace(/[^a-z]/g, "");
    return part.length >= 3 && squashed.includes(part);
  }).length;
}

/**
 * Finds the candidate's name from the top of the resume, a "Name:" line or a personal
 * details table. Each possible line gets points for being near the top, for words that
 * also appear in the email address, and for an explicit "Name" label. Lines that look
 * like headings, job titles, organisations, degrees, places or skills never count.
 * Returns nothing rather than a guess when no line qualifies.
 */
function findName(lines: string[], email: string): { value: string; confidence: Confidence } {
  type Candidate = { words: string[]; score: number; labelled: boolean; index: number };
  const candidates: Candidate[] = [];

  const consider = (raw: string, index: number, labelled: boolean) => {
    const parts = labelled ? [raw] : raw.split(NAME_SPLIT_RE);
    // Only the first piece of a line can be the name ("Name | Title | City").
    const words = nameWords(parts[0] ?? "");
    if (!words) return;
    let score = labelled ? 60 : Math.max(0, 30 - index * 2);
    score += emailOverlap(words, email) * 20;
    if (words.length >= 2 && words.length <= 4) score += 10;
    if (parts.length === 1) score += 4;
    candidates.push({ words, score, labelled, index });
  };

  const top = lines.slice(0, 25);
  top.forEach((line, i) => {
    if (NAME_LABEL_RE.test(line) && !/name\s*of/i.test(line)) {
      consider(line.replace(NAME_LABEL_RE, ""), i, true);
    } else {
      consider(line, i, false);
    }
  });
  // "Name | Farhan Qureshi" in a personal details table, or "Name: ..." further down.
  lines.slice(25).forEach((line, i) => {
    const m = line.match(/^(?:full\s+)?name\s*(?:[:|-]|\s{2,})\s*(.+)$/i);
    if (m?.[1]) consider(m[1], 25 + i, true);
  });

  // A letter-spaced name that lost its word gap ("ISHITAVERMA"): split it the way the
  // email address does ("ishita.verma@...").
  const localParts = (email.split("@")[0] ?? "")
    .toLowerCase()
    .split(/[._-]+/)
    .filter((x) => /^[a-z]{2,}$/.test(x));
  if (localParts.length >= 2) {
    top.slice(0, 6).forEach((line, i) => {
      const squashed = line.replace(/\s+/g, "");
      if (/^[A-Za-z]+$/.test(squashed) && squashed.toLowerCase() === localParts.join("")) {
        let at = 0;
        const words = localParts.map((part) => {
          const w = squashed.slice(at, at + part.length);
          at += part.length;
          return w;
        });
        candidates.push({ words, score: 50 - i * 2, labelled: false, index: i });
      }
    });
  }

  // First and last name on separate lines ("RITIKA" / "MENON").
  for (let i = 0; i < top.length - 1; i++) {
    const a = nameWords(top[i] ?? "");
    const b = nameWords(top[i + 1] ?? "");
    if (a?.length === 1 && b?.length === 1) {
      candidates.push({
        words: [...a, ...b],
        score: Math.max(0, 30 - i * 2) + emailOverlap([...a, ...b], email) * 20 + 6,
        labelled: false,
        index: i,
      });
    }
  }

  const best = candidates
    .filter((c) => c.words.length >= 2 || c.labelled)
    .sort((a, b) => b.score - a.score || a.index - b.index)[0];
  if (!best || best.score < 20) return { value: "", confidence: "none" };

  const fromEmail = emailOverlap(best.words, email) > 0;
  const confidence: Confidence =
    best.labelled || fromEmail || (best.index <= 3 && best.words.length >= 2) ? "high" : "medium";
  return { value: titleCase(best.words), confidence };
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
  // "B.Tech in Computer Science, AKTU" or "MBA in HR, Symbiosis": a short proper name after
  // the last comma is the institution, unless it is the branch ("B.Tech, Mechanical").
  if (degree && !institution && degree.includes(",")) {
    const pieces = degree.split(/,\s*/);
    const last = pieces.at(-1) ?? "";
    const words = last.split(" ");
    const branch =
      /\b(engineering|science|sciences|commerce|arts|computer|computers|technology|management|electronics|electrical|mechanical|civil|communication|information|statistics|mathematics|physics|chemistry|biology|economics|finance|marketing|accounting|design|honours|hons)\b/i;
    if (
      pieces.length >= 2 &&
      words.length <= 6 &&
      !DEGREE_RE.test(last) &&
      !isPlace(last) &&
      !branch.test(last) &&
      words.every((w) => /^[A-Z]/.test(w) || /^(of|and|for|the)$/.test(w))
    ) {
      institution = last;
      degree = pieces.slice(0, -1).join(", ");
    }
  }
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

// ---------- Profile links ----------

type LinkPick = { value: string; confidence: Confidence };
const NO_LINK: LinkPick = { value: "", confidence: "none" };

/** The header and contact area: everything before the first real section heading. */
function contactZone(lines: string[]): Set<number> {
  const zone = new Set<number>();
  for (let i = 0; i < Math.min(lines.length, 18); i++) {
    const h = headingOf(lines[i] ?? "");
    if (h && h !== "other") break;
    zone.add(i);
  }
  return zone;
}

/** Puts back a link that wrapped onto the next line ("github.com/ananya-" / "bose-ux"). */
function joinWrappedLinks(lines: string[]): string[] {
  const out: string[] = [];
  for (const line of lines) {
    const prev = out.at(-1);
    if (
      prev &&
      /(?:linkedin\.com\/in\/|github\.com\/)[\w%.-]*[-/]$/i.test(prev) &&
      /^[A-Za-z0-9][\w%.-]*(?:\s|$)/.test(line)
    ) {
      const [first, ...rest] = line.split(" ");
      out[out.length - 1] = `${prev}${first}`;
      if (rest.length > 0) out.push(rest.join(" "));
    } else {
      out.push(line);
    }
  }
  return out;
}

const LINKEDIN_URL_RE =
  /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/(?:in|pub)\/([A-Za-z0-9][\w%.-]{1,99})/gi;
// "LinkedIn: arjun-nair" or "LinkedIn: in/arjun-nair" with no domain.
const LINKEDIN_LABEL_RE =
  /\blinked\s?in\b\s*(?:id|profile|url)?\s*[:–-]\s*(?:in\/)?([A-Za-z0-9][\w%-]{2,99})(?![\w.]*\.[a-z])/i;
const GITHUB_URL_RE =
  /(?:https?:\/\/)?(?:www\.)?github\.com\/(?!(?:features|topics|trending|explore|orgs|marketplace|settings|about|pricing|enterprise|login|signup|sponsors|collections|events)\b)([A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38})(\/[\w.-]+)?/gi;
const GITHUB_LABEL_RE =
  /\bgit\s?hub\b\s*(?:id|profile|url|username)?\s*[:–-]\s*@?([A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38})(?![\w.]*\.[a-z])/i;

function cleanUrl(raw: string): string {
  const url = raw.replace(/[).,;:'"]+$/, "").replace(/\/+$/, "");
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

/**
 * LinkedIn: a linkedin.com/in/ link anywhere, preferring the header and contact area;
 * otherwise a labelled handle ("LinkedIn: arjun-nair").
 */
function findLinkedin(lines: string[], zone: Set<number>): LinkPick {
  let fallback = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    for (const m of line.matchAll(LINKEDIN_URL_RE)) {
      const url = cleanUrl(m[0]);
      if (zone.has(i)) return { value: url, confidence: "high" };
      fallback ||= url;
    }
  }
  if (fallback) return { value: fallback, confidence: "high" };
  for (const line of lines) {
    const m = line.match(LINKEDIN_LABEL_RE);
    if (m?.[1] && !/^(?:profile|link|url|com)$/i.test(m[1])) {
      return { value: `https://www.linkedin.com/in/${m[1]}`, confidence: "medium" };
    }
  }
  return NO_LINK;
}

/**
 * GitHub: the person's own profile, not a repository they mention in a project. A
 * profile link (github.com/user) in the header or contact area wins; then a labelled
 * handle ("GitHub: user"); then a profile link elsewhere. A repository link counts only
 * when its owner matches the person's name or email (github.com/ritikamenon/shoplite),
 * never for someone else's repository (github.com/vercel/commerce).
 */
function findGithub(
  lines: string[],
  zone: Set<number>,
  sections: Sections,
  nameWordsLower: string[],
  email: string,
): LinkPick {
  const projectLines = new Set([...(sections.projects ?? []), ...(sections.experience ?? [])]);
  const ownerMatches = (owner: string) => {
    const o = owner.toLowerCase().replace(/[^a-z]/g, "");
    const local =
      email
        .split("@")[0]
        ?.toLowerCase()
        .replace(/[^a-z]/g, "") ?? "";
    return (
      nameWordsLower.some((w) => w.length >= 3 && o.includes(w)) ||
      (local.length >= 4 && (o.includes(local) || local.includes(o)))
    );
  };

  type Hit = { url: string; score: number };
  const hits: Hit[] = [];
  lines.forEach((line, i) => {
    for (const m of line.matchAll(GITHUB_URL_RE)) {
      const owner = m[1] ?? "";
      const isRepo = Boolean(m[2]);
      const labelled = /\bgit\s?hub\s*[:–-]/i.test(line);
      let score = 0;
      if (zone.has(i)) score += 10;
      if (labelled) score += 8;
      if (!isRepo) score += 5;
      if (isRepo && ownerMatches(owner)) score += 6;
      if (projectLines.has(line) && !ownerMatches(owner)) score -= 20;
      if (isRepo && !zone.has(i) && !labelled && !ownerMatches(owner)) score -= 20;
      hits.push({ url: cleanUrl(`https://github.com/${owner}`), score });
    }
  });
  const best = hits.sort((a, b) => b.score - a.score)[0];
  if (best && best.score > 0)
    return { value: best.url, confidence: best.score >= 10 ? "high" : "medium" };

  for (const line of lines) {
    const m = line.match(GITHUB_LABEL_RE);
    if (m?.[1] && !/^(?:profile|link|url|com)$/i.test(m[1])) {
      return { value: `https://github.com/${m[1]}`, confidence: "medium" };
    }
  }
  return NO_LINK;
}

// A label at the start of a line or of a " | " piece: "Portfolio: ...", "Behance: ...".
// "Live site:" or "Demo:" inside a project line is never the person's portfolio.
const PORTFOLIO_LABEL_RE =
  /(?:^|[|·•]\s*)(?:portfolio|website|personal website|personal site|blog|behance|dribbble)\s*:\s*(\S+)/i;
const PORTFOLIO_URL_RE =
  /(?<![@\w.])(?:(?:https?:\/\/|www\.)(?!(?:www\.)?(?:[a-z]{2,3}\.)?(?:linkedin|github|leetcode|codeforces|codechef|hackerrank|hackerearth|geeksforgeeks|kaggle|instagram|facebook|twitter|x|youtube)\.(?:com|org)\b)[^\s)|,]+|[a-z0-9-]+\.(?:vercel\.app|netlify\.app|github\.io)(?:\/[^\s)|,]*)?|(?:behance\.net|dribbble\.com)\/[\w.-]+)/i;
const BARE_DOMAIN_RE =
  /^(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/\S*)?$/i;
const NOT_PORTFOLIO_RE =
  /(?:linkedin|github|leetcode|codeforces|codechef|hackerrank|hackerearth|geeksforgeeks|kaggle|instagram|facebook|twitter|youtube)\.(?:com|org)/i;

function findPortfolio(lines: string[], sections: Sections, zone: Set<number>): LinkPick {
  // A labelled "Portfolio: ..." or "Behance: ..." anywhere on a line wins.
  const projectLines = new Set([...(sections.projects ?? []), ...(sections.experience ?? [])]);
  for (const line of lines) {
    if (projectLines.has(line)) continue;
    const labelled = line.match(PORTFOLIO_LABEL_RE)?.[1]?.replace(/[).,;]+$/, "");
    if (labelled && BARE_DOMAIN_RE.test(labelled) && !NOT_PORTFOLIO_RE.test(labelled)) {
      return { value: cleanUrl(labelled), confidence: "high" };
    }
  }
  // Otherwise only the header, contact and "other" lines, so a live project URL in
  // Projects or Experience never becomes the candidate's portfolio.
  const candidates = [...zone].map((i) => lines[i] ?? "").concat(sections.other ?? []);
  const found = candidates.join("\n").match(PORTFOLIO_URL_RE)?.[0];
  return found ? { value: cleanUrl(found), confidence: "medium" } : NO_LINK;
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
        return cleaned === cleaned.toUpperCase() ? titleCase(cleaned.split(" ")) : cleaned;
      }
    }
  }
  return experiences[0]?.title ?? "";
}

// ---------- Resume ----------

export function parseResume(text: string, today = new Date()): ParsedResume {
  const lines = joinWrappedLinks(normaliseText(text));
  const sections = splitSections(lines);
  const all = lines.join("\n");
  const zone = contactZone(lines);

  const email = findEmail(all);
  const phone = findPhone(all);
  const name = findName(lines, email);
  // A resume with unusual headings ("What I've done") has no experience section; dated
  // role lines outside education and skills are still read.
  const outside = lines.filter(
    (l) =>
      !(sections.education ?? []).includes(l) &&
      !(sections.skills ?? []).includes(l) &&
      !(sections.projects ?? []).includes(l),
  );
  const experiences = sections.experience
    ? parseExperience(sections.experience, today)
    : outside.some((l) => DATE_RANGE_RE.test(l))
      ? parseExperience(outside, today).filter((e) => e.start)
      : [];
  const education = parseEducation(sections.education ?? lines);
  // LinkedIn PDFs run straight from "Top Skills" into the name and headline.
  const skillLines = sections.skills ?? [];
  const nameAt = skillLines.findIndex(
    (l) => name.value && l.toLowerCase() === name.value.toLowerCase(),
  );
  const linkedin = findLinkedin(lines, zone);
  const github = findGithub(
    lines,
    zone,
    sections,
    name.value.toLowerCase().split(" ").filter(Boolean),
    email,
  );
  const portfolio = findPortfolio(lines, sections, zone);

  return {
    name: name.value,
    email,
    phone,
    city: findCity(lines),
    targetRole: findTargetRole(lines, name.value, experiences),
    linkedin: linkedin.value,
    github: github.value,
    portfolio: portfolio.value,
    skills: findAllSkills(
      all,
      nameAt >= 0 ? skillLines.slice(0, nameAt) : skillLines,
      [...experiences.map((e) => e.summary), ...(sections.projects ?? [])].join("\n"),
    ),
    experiences,
    education,
    totalExpYears: totalYears(experiences, today),
    confidence: {
      name: name.confidence,
      email: email ? "high" : "none",
      phone: phone ? "high" : "none",
      linkedin: linkedin.confidence,
      github: github.confidence,
      portfolio: portfolio.confidence,
    },
  };
}
