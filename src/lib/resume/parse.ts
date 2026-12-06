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
  /**
   * Roles the parser could not read with confidence: no dates, or nothing in the text said
   * which part was the title and which the company. Indexes into `experiences`.
   */
  rolesToCheck: number[];
};

const MIN_READABLE_CHARS = 120;

export function isReadableText(text: string): boolean {
  const letters = text.match(/[A-Za-z]/g)?.length ?? 0;
  return letters >= MIN_READABLE_CHARS;
}

// ---------- Lines and sections ----------

type SectionKey =
  | "experience"
  | "roles"
  | "education"
  | "skills"
  | "projects"
  | "summary"
  | "certifications"
  | "other";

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
  // Roles outside paid work: read like jobs, kept when they name a role and an organisation.
  roles: [
    "positionsofresponsibility",
    "positionofresponsibility",
    "por",
    "leadership",
    "leadershipexperience",
    "leadership and volunteering",
    "leadershipactivities",
    "volunteering",
    "volunteerexperience",
    "volunteerwork",
    "communityinvolvement",
    "extracurricular",
    "extracurricularactivities",
    "cocurricular",
    "clubsandsocieties",
    "involvement",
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
    "activities",
    "hackathons",
    "competitions",
    "hackathonscompetitions",
    "achievementsawards",
    "contact",
    "contactinfo",
    "contactdetails",
    "declaration",
    "references",
    "publications",
    "personaldetails",
    "personalinformation",
    "strengths",
    "links",
    "sociallinks",
    "profiles",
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

const LAST_WORD_HEADING: [RegExp, SectionKey][] = [
  [/^(experience|experiences|employment|worked|career|journey|internships)$/, "experience"],
  [/^(education|academics|studied|qualifications|schooling)$/, "education"],
  [/^(skills|toolbox|toolkit|tools|stack|technologies|competencies|expertise)$/, "skills"],
  [/^projects$/, "projects"],
  [
    /^(responsibility|responsibilities|leadership|volunteering|involvement|extracurriculars)$/,
    "roles",
  ],
  [
    /^(achievements|awards|honou?rs|hackathons|competitions|certifications|courses|languages|interests|hobbies|publications)$/,
    "other",
  ],
];

function headingOf(line: string): SectionKey | null {
  if (line.length > 50 || /:\s*\S/.test(line)) return null;
  const exact = HEADING_OF.get(headingKey(line));
  if (exact) return exact;
  // A combined heading takes its first part: "Education & Certifications" is education.
  const first = line.split(/\s*(?:&|\/|,|\band\b|\+)\s*/i)[0] ?? "";
  if (first !== line && first.split(/\s+/).length <= 3) {
    const combined = HEADING_OF.get(headingKey(first));
    if (combined) return combined;
  }
  // A short line, every word capitalised, no digits, links or role words ("Education
  // Counsellor" is a job title, not a heading).
  const clean = line.replace(/[:|]+$/, "").trim();
  const words = clean.split(/\s+/);
  if (words.length > 5 || /[\d@]|https?:|www\./.test(clean) || ROLE_RE.test(clean)) return null;
  // A skill on its own line ("MS Project", "Tech Stack") is a list item, not a heading.
  if (isKnownSkill(clean)) return null;
  if (!words.every((w) => /^[A-Z&'’]/.test(w) || /^(?:and|of|i've|i|my|&)$/i.test(w))) return null;
  const last = (words.at(-1) ?? "").toLowerCase().replace(/[^a-z]/g, "");
  return LAST_WORD_HEADING.find(([re]) => re.test(last))?.[1] ?? null;
}

const BULLET_CHARS = /^[•●▪◦‣⁃∙·■□◆◇►▸➢➤✓✔❖*]\s*|^[-–]\s+/;
const DASH_END = /(?:-|–|—|to)$/i;

function normaliseText(text: string): string[] {
  const lines = text
    .replace(/\r/g, "\n")
    .replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g, "")
    .replace(/^[ \t]*[\u0080-\u009f\ue000-\uf8ff]+[ \t]*/gm, "• ")
    .replace(/[\u0080-\u009f\ue000-\uf8ff]/g, " ")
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
    const inline = line.match(/^([^|:]{3,40}?)\s*(?:\||:)\s*(.+)$/);
    // Only a skills heading carries its list on the same line ("SKILLS | SQL, Power BI").
    const inlineHeading =
      inline?.[1] && HEADING_OF.get(headingKey(inline[1])) === "skills" ? "skills" : undefined;
    if (inlineHeading && inline?.[2]) {
      current = inlineHeading;
      (out[current] ??= []).push(inline[2]);
      continue;
    }
    (out[current] ??= []).push(line);
  }
  return out;
}

// ---------- Contact details ----------

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
// A 10-digit Indian mobile in any grouping: "98450 11223", "8089 556 677", "+91-98400-77881",
// "(+91) 9876543210". Digits may be split by one space, hyphen or dot.
const PHONE_RE = /(?<![\d])(?:\(?\+?\s?91\)?[\s.-]*|0)?([6-9](?:[ .-]?\d){9})(?![\d])/;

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
  for (const raw of contact) {
    if (headingOf(raw)) continue;
    // A city inside a college name or an email ("IIT Patna", "@bits-pilani.ac.in") is not
    // where the person lives: look only at the other pieces of the line.
    const line = raw
      .replace(new RegExp(EMAIL_RE.source, "g"), " ")
      .replace(/\b(?:https?:\/\/|www\.)\S+|\b\S+\.(?:com|in|io|me|dev)\/\S*/gi, " ")
      .split(/\s*[|·•]\s*|\s+[-–—]\s+/)
      .filter((p) => !INSTITUTION_RE.test(p))
      .join(" | ");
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
  "engineer|developer|intern|internship|analyst|manager|designer|executive|associate|lead|consultant|specialist|officer|trainee|scientist|architect|administrator|coordinator|head|director|sde|programmer|tester|representative|agent|assistant|founder|co-founder|freelancer?|teacher|tutor|mentor|supervisor|researcher|fellow|apprentice|accountant|technician|marketer|writer|editor|partner|owner|ambassador|volunteer|strategist|operator|advisor|merchandiser|planner|buyer|creator|growth|vp|president|ceo|cto|coo|member|finalist|winner|runner-up|participant|organi[sz]er|captain|secretary|treasurer|convenor|convener|contributor|speaker|judge|cadet|core team";
const ROLE_RE = new RegExp(`\\b(${ROLE_WORDS})\\b`, "i");
// A part ending in a role word is a title ("Senior Software Engineer"); one ending in a
// company word, or carrying Pvt/Ltd/Inc, is a company ("Zoho Corporation").
const TITLE_END_RE = new RegExp(
  `\\b(${ROLE_WORDS})s?\\.?(?:\\s*\\([^)]{1,30}\\))?$|\\b(intern|trainee)\\b`,
  "i",
);
const COMPANY_RE =
  /\b(pvt|private|ltd|limited|llp|llc|inc|corp|gmbh)\b|\b(corporation|company|technologies|technology|solutions|systems|services|labs?|software|consulting|consultancy|group|industries|enterprises|ventures|bank|university|institute|college|school|academy|foundation|club|community|society|cell|chapter|council|committee|fest|hackathon|studios?|media|hospital|trust|association|network|collective|ai|analytics|capital|digital|infotech|global|india)\.?$/i;
// Words that mark an organisation wherever they sit in the name: "Google Developer Student
// Club, DTU", "Entrepreneurship Cell, CUSAT", "Smart India Hackathon 2023".
const ORG_WORD_RE =
  /\b(pvt|ltd|limited|llp|inc|corporation|technologies|solutions|labs|university|college|institute|school|academy|foundation|club|community|society|cell|chapter|council|committee|hackathon|fest|studio|studios|hospital|association|ngo)\b/i;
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
  "·",
]);

// Description lines usually open with what the person did. Such a line is never a title
// or company, even when every word is capitalised ("Worked On Namma Metro Crowd Predictor").
const ACTION_START_RE =
  /^(?:i\s+|we\s+)?(?:worked|built|build|led|lead\s+a|developed|designed|managed|created|implemented|supported|helped|organi[sz]ed|conducted|handled|owned|own|ran|run|launched|wrote|drove|analy[sz]ed|improved|increased|reduced|collaborated|coordinated|assisted|responsible|delivered|automated|deployed|maintained|researched|planned|executed|mentored|trained|grew|cut|shipped|spearheaded|established|participated|contributed|achieved|won|presented|prepared|performed|optimi[sz]ed|migrated|integrated|tested|set\s+up|engineered|initiated|facilitated|hosted|volunteered|taught|guided|curated|produced|edited|generated|negotiated|closed|created|streamlined|enabled|partnered|onboarded|scaled|converted|identified|resolved|served|represented|secured|pitched|selected|ranked|awarded|recogni[sz]ed|completed|learned|learnt|using|used|working|building|developing|managing|leading|handling|creating)\b/i;

function isPlace(part: string): boolean {
  const pieces = part.split(/,\s*/);
  return pieces.every(
    (p) =>
      PLACE_RE.test(p.trim()) || CITIES.some((c) => c.toLowerCase() === p.trim().toLowerCase()),
  );
}

// A short line that is mostly capitalised words: a title, company or place, not a sentence.
function headerLike(line: string): boolean {
  if (line.startsWith("•") || line.length > 90) return false;
  if (/[.!]$/.test(line) && !/\b(?:ltd|pvt|inc|co|corp|llp)\.$/i.test(line)) return false;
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
  const capital = words.filter((w) => /^[A-Z0-9(“"']/.test(w) || /^[a-z]{1,2}[A-Z]/.test(w)).length;
  return capital / words.length >= 0.6;
}

// ----- Dates on a role -----

// "Summer 2023", "Winter '22": the months an Indian college season usually covers.
const SEASONS: Record<string, [number, number, number]> = {
  // [start month, end month, years added to the end]
  spring: [3, 5, 0],
  summer: [5, 7, 0],
  monsoon: [7, 9, 0],
  fall: [9, 11, 0],
  autumn: [9, 11, 0],
  winter: [12, 1, 1],
};
const SEASON_RE =
  /\b(spring|summer|monsoon|fall|autumn|winter)\s*(?:of\s*)?['’]?\s*((?:19|20)?\d{2})\b/i;
// One point in time on a role line: "March 2024", "Mar '24", "03/2024", or a lone year.
const SINGLE_DATE_RE = new RegExp(
  `(?:^|[\\s|·•,(–—-])(${MONTH_WORD}\\.?(?:[\\s,'’-]*(?:19|20)\\d{2}|\\s?['’]\\s?\\d{2})|\\d{1,2}[/.-](?:19|20)\\d{2}|(?:19|20)\\d{2})(?=$|[\\s|·•,)–—-])`,
  "i",
);

const yearOf = (raw: string) =>
  raw.length === 2 ? `${Number(raw) <= 40 ? "20" : "19"}${raw}` : raw;
const isYearOnly = (raw: string) => /^(?:19|20)\d{2}$/.test(raw.trim());

type RoleDates = { start: string; end: string; current: boolean };

/** The dates of a role, read from its heading lines: a range, a season or a single date. */
function roleDates(lines: string[], nowMonth: string): RoleDates | null {
  for (const line of lines) {
    const range = line.match(DATE_RANGE_RE);
    if (!range) continue;
    const startRaw = range[1] ?? range[3] ?? "";
    const start = toMonth(startRaw);
    if (!start) continue;
    if (range[3]) return { start, end: "", current: true };
    const endRaw = range[2] ?? "";
    if (isCurrentWord(endRaw)) return { start, end: "", current: true };
    // "2022 – 2023": the role ran to the end of 2023, not its first month.
    let end = toMonth(endRaw);
    if (end && isYearOnly(endRaw)) end = `${endRaw.trim()}-12`;
    if (!end) end = nowMonth;
    if (end < start) end = start;
    return { start, end, current: false };
  }
  for (const line of lines) {
    const season = line.match(SEASON_RE);
    if (season?.[1] && season[2]) {
      const [from, to, plus] = SEASONS[season[1].toLowerCase()] ?? [1, 12, 0];
      const year = Number(yearOf(season[2]));
      const pad = (m: number) => String(m).padStart(2, "0");
      return { start: `${year}-${pad(from)}`, end: `${year + plus}-${pad(to)}`, current: false };
    }
  }
  for (const line of lines) {
    const single = line.match(SINGLE_DATE_RE)?.[1];
    if (!single) continue;
    const month = toMonth(single);
    if (!month) continue;
    // A lone year covers the whole year; a month is that month.
    return isYearOnly(single)
      ? { start: month, end: `${single.trim()}-12`, current: false }
      : { start: month, end: month, current: false };
  }
  return null;
}

const MONTH_YEAR_G = new RegExp(
  `\\b${MONTH_WORD}\\.?(?:[\\s,'’-]*(?:19|20)\\d{2}|\\s?['’]\\s?\\d{2})`,
  "gi",
);

function stripDates(line: string): string {
  return (
    line
      .replace(DATE_RANGE_RE, " ")
      .replace(SEASON_RE, " ")
      .replace(MONTH_YEAR_G, " ")
      .replace(/\b\d{1,2}[/.-](?:19|20)\d{2}\b/g, " ")
      // A lone year set apart by a separator is a date; one right after a word is part of a
      // name ("Smart India Hackathon 2023").
      .replace(/(^|[|·•,(–—-]\s*)(?:19|20)\d{2}(?=\s*(?:$|[|·•,)–—-]))/g, "$1 ")
      .replace(/\(\s*\d+\s*(years?|yrs?|months?|mos?)[^)]*\)/gi, " ")
      .replace(/(?:^|[|,•·–—-])\s*\d+\s*(?:years?|yrs?|months?|mos?)\b\s*(?=$|[|,•·–—-])/gi, " ")
      .replace(/^(duration|period|dates?)\s*:.*$/i, "")
      .replace(/\(\s*[-–—]?\s*\)/g, " ")
      .replace(/\s{2,}/g, " ")
      .replace(/^[\s|,·•–—:-]+|[\s|,·•–—:(-]+$/g, "")
      .trim()
  );
}

// ----- Title and company -----

type Part = { text: string; line: number; pos: number };

const roleScore = (p: string) =>
  TITLE_END_RE.test(p) ? 2 : ROLE_RE.test(p) && !ORG_WORD_RE.test(p) ? 1 : 0;
const orgScore = (p: string) =>
  ORG_WORD_RE.test(p) || COMPANY_RE.test(p)
    ? 2
    : /\b[A-Z]{2,6}\b/.test(p) && !ROLE_RE.test(p)
      ? 1
      : 0;

/**
 * Splits one heading line of a role into parts. Commas split only where they separate a
 * title from an organisation ("Secretary, Entrepreneurship Cell, CUSAT"), never inside a
 * name, and a short bracket after a title stays with it ("Software Engineer (Backend)").
 */
function lineParts(line: string): string[] {
  const clean = stripDates(line);
  const at = clean.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
  if (at?.[1] && at[2] && roleScore(at[1]) > 0) {
    return [at[1].trim(), at[2].trim()].filter((p) => !isPlace(p));
  }
  const pieces = clean
    .split(/\s+[|·•–—]\s+|\s*\|\s*|\s+-\s+|\s+(?:at|@)\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (let piece of pieces) {
    // A bracket holding a place or a duration is dropped; one after a title is kept.
    piece = piece.replace(/\s*\(([^)]*)\)\s*/g, (m, inner: string) =>
      isPlace(inner) || /\d|www\.|https?:|\.[a-z]{2,4}\b/i.test(inner) ? " " : m,
    );
    piece = piece.trim();
    if (!piece) continue;
    const commas = piece.split(/,\s+/).filter((c) => !isPlace(c));
    if (commas.length <= 1) {
      if (commas[0] && !isPlace(commas[0])) out.push(commas[0]);
      continue;
    }
    const first = commas[0] ?? "";
    const last = commas.at(-1) ?? "";
    if (roleScore(first) > 0 && roleScore(first) >= roleScore(commas.slice(1).join(", "))) {
      out.push(first, commas.slice(1).join(", "));
    } else if (roleScore(last) > 0) {
      out.push(commas.slice(0, -1).join(", "), last);
    } else {
      out.push(commas.join(", "));
    }
  }
  return out.filter((p) => p && /[A-Za-z]/.test(p) && !isPlace(p));
}

type Pick = { title: string; company: string; sure: boolean; titleFirst: boolean | null };

function pickTitleCompany(lines: string[], titleFirst: boolean | null): Pick {
  let title = "";
  let company = "";
  const parts: Part[] = [];
  lines.forEach((line, i) => {
    const labelled = line.match(
      /^(designation|role|position|title|company|organi[sz]ation|employer|location)\s*:\s*(.+)$/i,
    );
    if (labelled?.[1] && labelled[2]) {
      const label = labelled[1].toLowerCase();
      if (label === "location") return;
      if (/designation|role|position|title/.test(label)) title ||= stripDates(labelled[2]);
      else company ||= stripDates(labelled[2]);
      return;
    }
    lineParts(line).forEach((text, pos) => parts.push({ text, line: i, pos }));
  });
  const order = (a: Part, b: Part) => a.line - b.line || a.pos - b.pos;
  parts.sort(order);
  const rest = () => parts.filter((p) => p.text !== title && p.text !== company);

  if (!title) {
    const best = [...parts].sort((a, b) => roleScore(b.text) - roleScore(a.text) || order(a, b))[0];
    if (best && roleScore(best.text) > 0) title = best.text;
  }
  if (!company) {
    const best = rest().sort((a, b) => orgScore(b.text) - orgScore(a.text) || order(a, b))[0];
    if (best && (orgScore(best.text) > 0 || title)) company = best.text;
  }
  const sure = Boolean(title && company) || parts.length <= 1;
  if (!title || !company) {
    // Nothing marks which is which: follow the order the rest of this resume uses,
    // and flag the role for the person to check.
    const left = rest();
    const firstIsTitle = titleFirst ?? false;
    if (!title && !company && left.length >= 2) {
      [title, company] = firstIsTitle
        ? [left[0]!.text, left[1]!.text]
        : [left[1]!.text, left[0]!.text];
    } else if (!title && left[0]) {
      title = left[0].text;
    } else if (!company && left[0]) {
      company = left[0].text;
    } else if (!title && !company && left.length === 1) {
      if (roleScore(left[0]!.text) > 0) title = left[0]!.text;
      else company = left[0]!.text;
    }
  }
  const t = parts.find((p) => p.text === title);
  const c = parts.find((p) => p.text === company);
  return {
    title,
    company,
    sure,
    titleFirst: sure && t && c ? order(t, c) < 0 : null,
  };
}

// ----- Entries -----

type Block = { head: string[]; body: string[] };

const isBullet = (line: string) => line.startsWith("•");
const hasDate = (line: string) =>
  DATE_RANGE_RE.test(line) || SEASON_RE.test(line) || SINGLE_DATE_RE.test(line);
const isDateOnly = (line: string) => hasDate(line) && !/[A-Za-z]{2}/.test(stripDates(line));

const ROLE_LABEL_RE =
  /^(designation|role|position|title|company|organi[sz]ation|employer|duration|period|location|dates?)\s*:/i;
// "Mahindra & Mahindra Ltd." ends in a full stop but is a name, not a sentence.
const ABBREVIATION_END_RE = /\b(?:ltd|pvt|inc|co|corp|llp|jr|sr|dept|govt|intl|bros)\.$/i;

/** A line that describes work rather than naming a role, company or date. */
function isBodyLine(line: string): boolean {
  if (isBullet(line)) return true;
  if (isDateOnly(line) || ROLE_LABEL_RE.test(line)) return false;
  const text = stripDates(line).replace(ABBREVIATION_END_RE, (m) => m.slice(0, -1));
  if (ACTION_START_RE.test(text)) return true;
  if (/^[a-z]/.test(text) && !/^(?:designation|role|company)/i.test(text)) return true;
  if (/[.!;]$/.test(text) && text.split(/\s+/).length > 4) return true;
  if (text.split(/\s+/).length > 14 || text.length > 120) return true;
  return !(headerLike(text) || line.includes("|") || hasDate(line) || /\s(?:at|@)\s/.test(line));
}

const partCount = (head: string[]) =>
  head.flatMap((l) => (isDateOnly(l) ? [] : lineParts(l))).length;
const headHasRole = (head: string[]) =>
  head.some((l) => lineParts(l).some((p) => roleScore(p) > 0));

/** Groups a section into roles: a few heading lines, then the lines that describe it. */
function splitBlocks(lines: string[]): Block[] {
  const blocks: Block[] = [];
  for (const line of lines) {
    const current = blocks.at(-1);
    if (isBodyLine(line)) {
      current?.body.push(line.replace(/^•\s*/, ""));
      continue;
    }
    if (!current || current.body.length > 0) {
      blocks.push({ head: [line], body: [] });
      continue;
    }
    const dated = current.head.some(hasDate);
    const complete = partCount(current.head) >= 2 && headHasRole(current.head);
    const lineDated = hasDate(line);
    const lineOnlyDate = isDateOnly(line);
    const names = lineParts(line).length > 0;
    const newRole =
      current.head.length >= 4 ||
      // Two dated lines that each name something are two roles ("Winner, HackCBS | Nov 2024").
      (dated &&
        lineDated &&
        !lineOnlyDate &&
        current.head.some((l) => hasDate(l) && !isDateOnly(l))) ||
      // A role that already has a title, company and date ends at the next line naming
      // something; a place on its own ("Bengaluru") still belongs to it.
      (dated && complete && names && !lineOnlyDate) ||
      // Title and company without dates, then another name: a new undated role.
      (!dated && complete && !lineDated && names && partCount(current.head) >= 2);
    if (newRole) blocks.push({ head: [line], body: [] });
    else current.head.push(line);
  }
  return blocks;
}

type ParsedRole = ParsedExperience & { sure: boolean };

// The header row of a table of roles: "Company | Role | Duration".
const ROLE_TABLE_WORD_RE =
  /^(company|organi[sz]ation|employer|role|designation|position|title|duration|period|dates?|from|to|location|tenure|responsibilities)$/i;
const isTableHeader = (line: string) => {
  const cells = line.split(/\s*\|\s*/).filter(Boolean);
  return cells.length >= 2 && cells.every((c) => ROLE_TABLE_WORD_RE.test(c.trim()));
};

function parseRoles(lines: string[], today: Date): ParsedRole[] {
  const nowMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const blocks = splitBlocks(lines.filter((l) => !isTableHeader(l))).filter((b) =>
    b.head.some((l) => !isDateOnly(l)),
  );

  // First pass: which comes first in this resume, the title or the company.
  let titleFirstVotes = 0;
  for (const b of blocks) {
    const pick = pickTitleCompany(b.head, null);
    if (pick.titleFirst === true) titleFirstVotes++;
    if (pick.titleFirst === false) titleFirstVotes--;
  }
  const titleFirst = titleFirstVotes === 0 ? null : titleFirstVotes > 0;

  const roles: ParsedRole[] = [];
  // A company written once above several titles ("Swiggy" / "Senior PM" / "PM").
  let groupCompany = "";
  for (const b of blocks) {
    const dates = roleDates(b.head, nowMonth);
    const named = b.head.filter((l) => !isDateOnly(l));
    // A head that is only a company line (no title, no date) followed straight by a dated
    // title line in the same head means the company heads a group of roles.
    const firstOnlyCompany =
      named.length >= 2 &&
      !hasDate(named[0] ?? "") &&
      lineParts(named[0] ?? "").every((p) => roleScore(p) === 0);
    const pick = pickTitleCompany(b.head, titleFirst);
    const title = pick.title;
    let { company, sure } = pick;
    if (firstOnlyCompany) groupCompany = lineParts(named[0] ?? "").join(", ");
    else if (!company && groupCompany && title && named.length === 1) {
      company = groupCompany;
      sure = true;
    } else if (company) groupCompany = "";
    if (!title && !company) continue;
    roles.push({
      title: title.slice(0, 80),
      company: company.slice(0, 80),
      start: dates?.start ?? "",
      end: dates?.current ? "" : (dates?.end ?? ""),
      current: dates?.current ?? false,
      summary: b.body.join(" ").replace(/\s+/g, " ").trim().slice(0, 400),
      sure: sure && Boolean(title && company),
    });
  }
  return roles.slice(0, 10);
}

function parseExperience(lines: string[], today = new Date()): ParsedRole[] {
  return parseRoles(lines, today);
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
  /\b(b\.?\s?tech|m\.?\s?tech|b\.?\s?e\.?(?=\s|$|,)|m\.?\s?e\.?(?=\s|$|,)|b\.?\s?sc|m\.?\s?sc|bca|mca|mba|bba|bms|bbm|b\.?\s?com|m\.?\s?com|b\.?\s?a\.?(?=\s|$|,|\()|m\.?\s?a\.?(?=\s|$|,|\()|b\.?\s?des|m\.?\s?des|b\.?\s?ed(?![a-z])|m\.?\s?ed(?![a-z])|b\.?\s?arch|bfa|mfa|bhm|bhmct|bsw|msw|b\.?\s?voc|bjmc|mjmc|bds|mds|bams|bhms|bpt|mpt|b\.?\s?plan|m\.?\s?plan|m\.?\s?phil|b\.?\s?lib|b\.?\s?pharm|m\.?\s?pharm|mbbs|llb|llm|ph\.?\s?d|pgdm|pgdbm|bachelor(?:'s)?(?: of [a-z ]+)?|master(?:'s)?(?: of [a-z ]+)?|diploma(?: in [a-z ]+)?|post graduate|class (?:x|xii|10|12)(?:th)?|(?:10|12)th|hsc|ssc|senior secondary|higher secondary|intermediate|matriculation)(?![a-z])/i;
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

/**
 * True when the piece names a degree. "BMS College of Engineering" starts with a degree
 * abbreviation but is a college: a degree word followed by a college word is a name.
 */
function isDegreePiece(piece: string): boolean {
  const m = piece.match(DEGREE_RE);
  if (!m) return false;
  if (!INSTITUTION_RE.test(piece)) return true;
  const after = piece.slice((m.index ?? 0) + m[0].length);
  return /^\s*(?:$|in\b|of\b|\(|,|[-–—:|])/i.test(after);
}

const COUNTRY_RE =
  /^(?:india|bharat|usa|u\.s\.a\.?|united states|uk|united kingdom|canada|singapore|uae|united arab emirates|dubai|germany|australia|nepal|bangladesh|sri lanka|japan|france|netherlands|ireland)$/i;
// Words that only appear in education lines: majors, boards, grades, status.
const EDU_WORD_RE =
  /\b(?:majors?|minors?|speciali[sz]ation|branch|stream|cgpa|gpa|sgpa|cpi|percentage|pursuing|semester|board|cbse|icse|isc|hsc|ssc|puc|pre-?university|higher secondary|senior secondary|matriculation|graduation|post-?graduation|year of passing|passing year)\b/i;
const LEVEL_RE =
  /\s*\((?:basic|beginner|intermediate|advanced|expert|proficient|fluent|native)\)/gi;
const LOCATION_LABEL_RE =
  /^(?:location|address|city|based in|current location|residence)\s*[:-]?\s*/i;

/** A line that is only a place: "Patna, India", "Location: Pune, Maharashtra". */
function isPlaceText(text: string): boolean {
  const parts = text
    .replace(LOCATION_LABEL_RE, "")
    .split(/,\s*|\s*\|\s*|\s+-\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 && parts.every((p) => isPlace(p) || COUNTRY_RE.test(p));
}

/** A line about a degree, a school or college, or a grade: not a skill. */
function isEducationText(text: string): boolean {
  const bare = text.replace(LEVEL_RE, "");
  return (
    bare.split(/,\s*|\s*\|\s*/).some(isDegreePiece) ||
    INSTITUTION_RE.test(bare) ||
    EDU_WORD_RE.test(bare)
  );
}

const notPlace = (piece: string) =>
  piece
    .split(/,\s*/)
    .filter((p) => p && !isPlace(p))
    .join(", ");

// "Specialisation: Interaction Design" on its own line names the field of the degree.
const FIELD_LINE_RE =
  /^(?:speciali[sz]ation|specialized in|major|majors|branch|stream|field of study|concentration)\s*[:–-]\s*(.+)$/i;
// Labels in front of education values: "College: ...", "Year of passing: 2020".
const EDU_LABEL_RE =
  /^(?:graduation|post[- ]?graduation|under[- ]?graduation|degree|course|qualification|programme|program|college|institute|institution|university|school|board|year of passing|passing year|year|duration|cgpa|gpa|percentage|score|marks|grade)\s*[:–-]\s*/i;
// Certifications and courses are listed under education headings but are not degrees.
const CERT_LINE_RE =
  /\b(?:certified|certificate|certification|coursera|udemy|nptel|edx|bootcamp|nanodegree|workshop)\b/i;
const CURRENT_EDU_RE = /\b(?:present|pursuing|ongoing|current|currently|till date|now)\b/i;
const EXPECTED_YEAR_RE =
  /\b(?:expected|exp\.?|class of|batch of|graduating(?: in)?)\s*[:-]?\s*((?:19|20)\d{2})\b/i;

function educationEntryFromLines(rawBlock: string[]): ParsedEducation | null {
  const field = rawBlock.map((l) => l.match(FIELD_LINE_RE)?.[1]?.trim()).find(Boolean) ?? "";
  const block = rawBlock.filter((l) => !FIELD_LINE_RE.test(l));
  const text = rawBlock.join(" | ");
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
      const pieces = part.split(/,\s*|\s+-\s+/);
      const isDegree = pieces.some(isDegreePiece);
      const isInstitution = INSTITUTION_RE.test(part);
      if (isDegree && isInstitution) {
        // "Class XII, Delhi Public School", "B.Tech - IIT Delhi" or
        // "B.E. in Information Science, BMS College of Engineering"
        degree ||= pieces.filter(isDegreePiece).join(", ");
        institution ||= pieces.filter((p) => !isDegreePiece(p) && !isPlace(p)).join(", ");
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
  if (field && degree && !degree.toLowerCase().includes(field.toLowerCase())) {
    degree = `${degree} in ${field}`;
  } else if (field && !degree) {
    degree = field;
  }
  const years = [...text.matchAll(YEAR_RE)].map((m) => Number(m[1])).sort((a, b) => a - b);
  // A degree still being studied ("2022 – Present", "Pursuing") has no end year unless
  // one is given as expected ("Expected 2026", "2022 – 2026 (Pursuing)").
  const expected = text.match(EXPECTED_YEAR_RE)?.[1];
  const current = CURRENT_EDU_RE.test(text);
  const endYear = expected
    ? Number(expected)
    : current
      ? years.length > 1
        ? (years.at(-1) ?? null)
        : null
      : (years.at(-1) ?? null);
  const startYear = years.length > 1 || (current && years.length === 1) ? (years[0] ?? null) : null;
  return {
    degree: degree.slice(0, 120),
    institution: institution.slice(0, 120),
    startYear: startYear === endYear ? null : startYear,
    endYear,
    grade: findGrade(text).slice(0, 20),
  };
}

const isYearLine = (line: string) =>
  /\b(?:19|20)\d{2}\b/.test(line) &&
  !/[A-Za-z]{3}/.test(line.replace(DATE_RANGE_RE, "").replace(/present|current|now/gi, ""));

function parseEducation(rawLines: string[]): ParsedEducation[] {
  const lines = rawLines.map((l) => (FIELD_LINE_RE.test(l) ? l : l.replace(EDU_LABEL_RE, "")));
  const blocks: string[][] = [];
  let block: string[] = [];
  let hasDegree = false;
  let hasInstitution = false;
  // Some layouts put the year on its own line above each degree ("2018" / "B.Sc. ...").
  const firstReal = lines.find(
    (l) => !l.split(/\s*\|\s*/).every((p) => TABLE_HEADER_RE.test(p.trim())),
  );
  const yearFirst = Boolean(firstReal && isYearLine(firstReal));

  for (const line of lines) {
    if (line.split(/\s*\|\s*/).every((p) => TABLE_HEADER_RE.test(p.trim()))) continue;
    // A certification ends the entry above it and is not an entry itself.
    if (CERT_LINE_RE.test(line) && !DEGREE_RE.test(line)) {
      if (block.length) blocks.push(block);
      block = [];
      hasDegree = hasInstitution = false;
      continue;
    }
    if (FIELD_LINE_RE.test(line)) {
      if (block.length) block.push(line);
      continue;
    }
    if (yearFirst && isYearLine(line)) {
      if (block.length && (hasDegree || hasInstitution)) blocks.push(block);
      block = [line];
      hasDegree = hasInstitution = false;
      continue;
    }
    const degree = DEGREE_RE.test(line);
    const institution = INSTITUTION_RE.test(line);
    const onlyYears = block.every(isYearLine);
    if (
      (degree && hasDegree) ||
      (institution && hasInstitution) ||
      (degree && institution && block.length && !onlyYears)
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
      const titleCased = words.every((w) => /^[A-Z0-9]/.test(w));
      if (
        words.length > 3 ||
        skill === skill.toLowerCase() ||
        (SKILL_NOISE_WORD_RE.test(skill) && !titleCased) ||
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

type SkillSection = { skills: string[]; education: string[]; places: string[]; roles: string[] };

/**
 * Sorts the lines under a skills heading. A skills list often runs straight into what
 * comes next when that has no heading of its own (a sidebar read top to bottom): the
 * degree and college, the city, the name and headline. Those lines go where they belong;
 * only the rest is read as skills.
 */
function sortSkillSection(lines: string[], name: string): SkillSection {
  const out: SkillSection = { skills: [], education: [], places: [], roles: [] };
  const kinds = lines.map((raw) => {
    const text = raw.replace(/^•\s*/, "").trim();
    const bare = text.replace(LEVEL_RE, "").trim();
    if (!bare || (name && bare.toLowerCase() === name.toLowerCase())) return "other";
    if (EMAIL_RE.test(bare) || PHONE_RE.test(bare)) return "other";
    if (isPlaceText(bare)) return "place";
    if (isYearLine(bare) || (DATE_RANGE_RE.test(bare) && !/[A-Za-z]{3}/.test(stripDates(bare))))
      return "date";
    if (isKnownSkill(bare)) return "skill";
    const pieces = bare.split(/\s*,\s*/).filter(Boolean);
    // A list naming any known skill stays a skills list; its odd items are dropped later.
    const anySkill = pieces.some((p) => isKnownSkill(p.replace(LEVEL_RE, "")));
    if (!anySkill && isEducationText(bare)) return "education";
    if (!bare.includes(",") && !/:/.test(bare) && TITLE_END_RE.test(bare)) return "role";
    return "skill";
  });
  kinds.forEach((kind, i) => {
    const line = lines[i] ?? "";
    if (kind === "skill") out.skills.push(line);
    else if (kind === "education") out.education.push(line);
    else if (kind === "place") out.places.push(line.replace(LOCATION_LABEL_RE, ""));
    else if (kind === "role") out.roles.push(line);
    // A year between education lines belongs to that degree.
    else if (kind === "date" && (kinds[i - 1] === "education" || kinds[i + 1] === "education"))
      out.education.push(line);
  });
  return out;
}

/**
 * True for a value that is never a skill: a place, a college or degree, a job title,
 * a section heading, the person's name, or a company or college from this resume.
 */
type NotSkills = { names: string[]; orgs: string[] };

function notASkill(skill: string, not: NotSkills): boolean {
  const lower = skill.toLowerCase();
  // "Zoho" is a skill, unless the person worked at Zoho Corporation and that is the source.
  const isOrg = not.orgs.some((o) => o === lower || o.startsWith(`${lower} `));
  if (isKnownSkill(skill)) return isOrg || not.names.includes(lower);
  return (
    isOrg ||
    not.names.includes(lower) ||
    isPlaceText(skill) ||
    COUNTRY_RE.test(skill) ||
    isEducationText(skill) ||
    TITLE_END_RE.test(skill) ||
    headingOf(skill) !== null
  );
}

// The skills list first, then well known skills named in role and project descriptions.
function findAllSkills(
  extraText: string,
  section: string[],
  workText: string,
  not: NotSkills,
): string[] {
  const { items, proseLines } = skillItems(section.filter((l) => !URL_LINE.test(l)));
  const proseText = proseLines.join("\n");
  let skills = [...items, ...(proseText ? findSkills(proseText) : []), ...findSkills(workText)];
  // With no usable skills list, add well known skills named in the summary or courses.
  // Not the whole resume: a city, a college or the header is never evidence of a skill.
  if (skills.length < 3) skills = [...skills, ...findSkills(extraText, items.join("\n"))];
  const seen = new Set<string>();
  return skills
    .filter((s) => !notASkill(s, not))
    .filter((s) => !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()))
    .slice(0, 30);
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

function findTargetRole(
  lines: string[],
  name: string,
  experiences: ParsedExperience[],
  headlines: string[] = [],
): string {
  // The headline usually sits right under the name, wherever the name is in the text.
  const at = name ? lines.findIndex((l) => l.toLowerCase() === name.toLowerCase()) : -1;
  const near = at >= 0 ? lines.slice(at + 1, at + 3) : [];
  for (const raw of [...near, ...lines.slice(0, 8), ...headlines]) {
    if (headingOf(raw)) break;
    if (name && raw.toLowerCase() === name.toLowerCase()) continue;
    for (const part of raw.split(/\s*[|·•]\s*/)) {
      if (
        EMAIL_RE.test(part) ||
        PHONE_RE.test(part) ||
        /https?:\/\/|www\.|\.(?:com|in|io|me|dev)\b|linkedin|github/i.test(part)
      ) {
        continue;
      }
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
  const elsewhere = new Set(
    (["education", "skills", "projects", "certifications", "other", "roles"] as const).flatMap(
      (k) => sections[k] ?? [],
    ),
  );
  const outside = lines.filter((l) => !elsewhere.has(l));
  // Without an experience heading only clear roles count: a date range, a title and a company.
  const jobs = sections.experience
    ? parseExperience(sections.experience, today)
    : outside.some((l) => DATE_RANGE_RE.test(l))
      ? parseExperience(outside, today).filter(
          (e) => e.sure && e.start && (e.current || e.end !== e.start),
        )
      : [];
  // Positions of responsibility and volunteering count when they name a role and a place.
  const roles = parseExperience(sections.roles ?? [], today).filter((e) => e.title && e.company);
  const parsedRoles = [...jobs, ...roles].slice(0, 10);
  const experiences: ParsedExperience[] = parsedRoles.map((e) => ({
    title: e.title,
    company: e.company,
    start: e.start,
    end: e.end,
    current: e.current,
    summary: e.summary,
  }));
  // LinkedIn PDFs run straight from "Top Skills" into the name and headline.
  const rawSkillLines = sections.skills ?? [];
  const nameAt = rawSkillLines.findIndex(
    (l) => name.value && l.toLowerCase() === name.value.toLowerCase(),
  );
  const sorted = sortSkillSection(
    nameAt >= 0 ? rawSkillLines.slice(0, nameAt) : rawSkillLines,
    name.value,
  );
  // Education lines found under the skills heading join the education section. With no
  // education anywhere, only the header area is searched, never the roles or projects.
  const educationLines = [...(sections.education ?? []), ...sorted.education];
  const education = parseEducation(
    educationLines.length > 0 ? educationLines : [...sections.top, ...(sections.summary ?? [])],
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
    city: findCity(lines) || (sorted.places[0] ? findCity(sorted.places) : ""),
    targetRole: findTargetRole(lines, name.value, experiences, sorted.roles),
    linkedin: linkedin.value,
    github: github.value,
    portfolio: portfolio.value,
    skills: findAllSkills(
      [...(sections.summary ?? []), ...(sections.certifications ?? [])].join("\n"),
      sorted.skills,
      [...experiences.map((e) => e.summary), ...(sections.projects ?? [])].join("\n"),
      {
        names: [name.value, ...experiences.map((e) => e.title)]
          .filter(Boolean)
          .map((v) => v.toLowerCase()),
        orgs: [...experiences.map((e) => e.company), ...education.map((e) => e.institution)]
          .filter(Boolean)
          .map((v) => v.toLowerCase()),
      },
    ),
    experiences,
    education,
    totalExpYears: totalYears(jobs, today),
    rolesToCheck: parsedRoles.flatMap((e, i) => (e.sure && e.start ? [] : [i])),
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
