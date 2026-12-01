import { findSkills } from "@/lib/resume/skills";

export type ParsedJdFields = {
  title?: string;
  summary?: string;
  description?: string;
  companyName?: string;
  industry?: string;
  categorySlug?: string;
  type?: "FULL_TIME" | "PART_TIME" | "INTERNSHIP" | "CONTRACT";
  workMode?: "ON_SITE" | "HYBRID" | "REMOTE";
  city?: string;
  expMin?: string;
  expMax?: string;
  fresher?: "on" | "";
  skills?: string;
  salaryMinLpa?: string;
  salaryMaxLpa?: string;
  stipendMin?: string;
  stipendMax?: string;
  responsibilities?: string;
  mustHaves?: string;
  goodToHaves?: string;
  tools?: string;
  education?: string;
  benefits?: string;
  openings?: string;
};

const MAJOR_CITIES = [
  "Bengaluru",
  "Bangalore",
  "Mumbai",
  "Delhi NCR",
  "New Delhi",
  "Delhi",
  "Gurugram",
  "Gurgaon",
  "Noida",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Kolkata",
  "Ahmedabad",
  "Jaipur",
  "Chandigarh",
  "Indore",
  "Kochi",
  "Coimbatore",
  "Remote",
];

const KNOWN_ROLES = [
  "Frontend Engineer",
  "Backend Engineer",
  "Full Stack Engineer",
  "Software Engineer",
  "Software Development Engineer",
  "SDE",
  "DevOps Engineer",
  "Data Engineer",
  "Data Scientist",
  "Machine Learning Engineer",
  "AI Engineer",
  "Product Manager",
  "UI/UX Designer",
  "Product Designer",
  "QA Engineer",
  "Test Automation Engineer",
  "Business Development Associate",
  "Inside Sales Associate",
  "Sales Executive",
  "Account Manager",
  "Operations Analyst",
  "Operations Manager",
  "Marketing Manager",
  "Content Writer",
  "SEO Specialist",
  "Human Resources Specialist",
  "Technical Recruiter",
];

export function parseJobDescription(
  rawText: string,
  categories: { slug: string; name: string }[] = [],
): { text: string; fields: ParsedJdFields; extractedCount: number } {
  const text = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const fields: ParsedJdFields = {
    description: text,
  };

  // 1. Job Title
  let detectedTitle = "";
  const titleHeaderMatch = text.match(
    /(?:Job\s*Title|Role|Position|Designation|Opening\s*for)\s*[:\-–]\s*([^\n\r]+)/i,
  );
  if (titleHeaderMatch?.[1]) {
    detectedTitle = titleHeaderMatch[1].trim().replace(/^[:\-–\s]+/, "");
  } else {
    // Check first 10 lines for known role or typical title keywords
    for (const line of lines.slice(0, 10)) {
      if (line.length > 60) continue;
      const matchedRole = KNOWN_ROLES.find((r) => line.toLowerCase().includes(r.toLowerCase()));
      if (matchedRole) {
        detectedTitle = line;
        break;
      }
      if (
        /\b(?:Engineer|Developer|Designer|Manager|Associate|Analyst|Executive|Specialist|Lead|Architect|Consultant|Intern)\b/i.test(
          line,
        ) &&
        !/^(about|who|we|what|responsibilities|requirements|qualifications)/i.test(line)
      ) {
        detectedTitle = line;
        break;
      }
    }
  }
  if (detectedTitle) {
    fields.title = detectedTitle.slice(0, 80);
  }

  // 2. Company Name
  const companyMatch = text.match(
    /(?:Company(?:\s*Name)?|Organization|About\s*Company|Hiring\s*Company)\s*[:\-–]\s*([^\n\r]+)/i,
  );
  if (companyMatch?.[1]) {
    const comp = companyMatch[1].trim().replace(/^[:\-–\s]+/, "");
    if (comp.length < 50) fields.companyName = comp;
  } else {
    const atCompanyMatch = text.match(
      /(?:at|join|with)\s+([A-Z][A-Za-z0-9&.\s]{1,30})\s+(?:is hiring|team|family|as a)/,
    );
    if (atCompanyMatch?.[1]) {
      fields.companyName = atCompanyMatch[1].trim();
    }
  }

  // 3. Work Mode
  const explicitModeMatch = text.match(
    /(?:Work\s*Mode|Workplace|Work\s*Type|Job\s*Type|Mode)\s*[:\-–]\s*([^\n\r]+)/i,
  );
  const modeText = explicitModeMatch?.[1]?.toLowerCase() ?? "";

  if (
    modeText.includes("remote") ||
    /\b(?:fully\s*remote|remote\s*first|work\s*from\s*home|wfh|100%\s*remote)\b/i.test(text)
  ) {
    fields.workMode = "REMOTE";
  } else if (
    modeText.includes("hybrid") ||
    /\b(?:hybrid|hybrid\s*mode|\d+\s*days?\s*from\s*office)\b/i.test(text)
  ) {
    fields.workMode = "HYBRID";
  } else if (
    modeText.includes("on-site") ||
    modeText.includes("onsite") ||
    /\b(?:on-?site|in-?office|work\s*from\s*office|wfo)\b/i.test(text)
  ) {
    fields.workMode = "ON_SITE";
  } else if (
    /\bLocation\s*[:\-–]\s*Remote\b/i.test(text) ||
    /\b(?:Remote\s*Job|Work\s*Remotely)\b/i.test(text)
  ) {
    fields.workMode = "REMOTE";
  }

  // 4. Job Type
  if (
    /\b(?:intern|internship|trainee|stipend)\b/i.test(text) &&
    !/\b(?:former\s*intern|mentored\s*interns)\b/i.test(text)
  ) {
    fields.type = "INTERNSHIP";
  } else if (/\b(?:part-?time)\b/i.test(text)) {
    fields.type = "PART_TIME";
  } else if (/\b(?:contract|contractual|freelance|consultant)\b/i.test(text)) {
    fields.type = "CONTRACT";
  } else if (/\b(?:full-?time|permanent)\b/i.test(text)) {
    fields.type = "FULL_TIME";
  }

  // 5. City / Location
  const locMatch = text.match(
    /(?:Location|City|Place\s*of\s*Posting|Job\s*Location)\s*[:\-–]\s*([^\n\r]+)/i,
  );
  if (locMatch?.[1]) {
    const locText = locMatch[1].trim();
    const cityFound = MAJOR_CITIES.find((c) => new RegExp(`\\b${c}\\b`, "i").test(locText));
    if (cityFound) {
      fields.city =
        cityFound === "Bangalore" ? "Bengaluru" : cityFound === "Gurgaon" ? "Gurugram" : cityFound;
    } else if (locText.length < 30) {
      fields.city = locText;
    }
  } else {
    for (const city of MAJOR_CITIES) {
      if (new RegExp(`\\b${city}\\b`, "i").test(text)) {
        fields.city = city === "Bangalore" ? "Bengaluru" : city === "Gurgaon" ? "Gurugram" : city;
        break;
      }
    }
  }
  if (!fields.city && fields.workMode === "REMOTE") {
    fields.city = "Remote";
  }

  // 6. Experience (Min and Max)
  const expRangeMatch =
    text.match(
      /(?:Experience|Exp(?:\.|\s*Range)?|Years\s*of\s*Experience)\s*[:\-–]?\s*(\d+(?:\.\d+)?)\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*(?:years?|yrs?)/i,
    ) || text.match(/(\d+)\s*(?:-|to)\s*(\d+)\s*(?:years?|yrs?)(?:\s*(?:of)?\s*experience)?/i);

  if (expRangeMatch) {
    fields.expMin = String(Math.floor(Number(expRangeMatch[1])));
    fields.expMax = String(Math.floor(Number(expRangeMatch[2])));
  } else {
    const singleExpMatch = text.match(
      /(?:at\s*least|minimum|min|over|\+)?\s*(\d+)\+?\s*(?:years?|yrs?)(?:\s*(?:of)?\s*experience)?/i,
    );
    if (singleExpMatch) {
      fields.expMin = singleExpMatch[1];
    }
  }

  if (
    /\b(?:fresher|freshers|entry\s*level|0\s*(?:-|to)\s*1\s*(?:year|yr)|campus\s*hiring)\b/i.test(
      text,
    )
  ) {
    if (!fields.expMin) fields.expMin = "0";
    if (!fields.expMax) fields.expMax = "1";
    fields.fresher = "on";
  }

  // 7. Salary (LPA) or Stipend
  const lpaMatch =
    text.match(
      /(?:CTC|Salary|Compensation|Package)\s*[:\-–]?\s*(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d+)?)\s*(?:-|to)\s*(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d+)?)\s*(?:LPA|Lacs?|Lakhs?|Per\s*Annum)/i,
    ) ||
    text.match(
      /(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d+)?)\s*(?:-|to)\s*(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d+)?)\s*(?:LPA|Lacs?|Lakhs?)/i,
    );

  if (lpaMatch) {
    fields.salaryMinLpa = lpaMatch[1];
    fields.salaryMaxLpa = lpaMatch[2];
  } else {
    const singleLpaMatch = text.match(
      /(?:CTC|Salary|Compensation)\s*[:\-–]?\s*(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d+)?)\s*(?:LPA|Lacs?|Lakhs?)/i,
    );
    if (singleLpaMatch) {
      fields.salaryMinLpa = singleLpaMatch[1];
    }
  }

  // Stipend (if internship)
  const stipendMatch = text.match(
    /(?:Stipend|Monthly\s*Stipend)\s*[:\-–]?\s*(?:₹|Rs\.?|INR)?\s*(\d+[\d,]*)\s*(?:-|to)\s*(?:₹|Rs\.?|INR)?\s*(\d+[\d,]*)\s*(?:\/month|per\s*month|pm)?/i,
  );
  if (stipendMatch) {
    fields.stipendMin = stipendMatch[1].replace(/,/g, "");
    fields.stipendMax = stipendMatch[2].replace(/,/g, "");
  }

  // 8. Skills
  const detectedSkills = findSkills(text);
  if (detectedSkills.length > 0) {
    fields.skills = detectedSkills.slice(0, 10).join(", ");
  }

  // 9. Industry / Category
  if (categories.length > 0) {
    const lowerText = text.toLowerCase();
    let bestCat = categories.find((c) => c.slug === "tech" || c.name.toLowerCase() === "tech");
    if (
      /\b(?:sales|business\s*development|bda|inside\s*sales|telecalling|field\s*sales|operations|customer\s*support)\b/i.test(
        lowerText,
      )
    ) {
      const salesCat = categories.find(
        (c) =>
          c.slug === "sales-ops" ||
          c.slug.includes("sales") ||
          c.name.toLowerCase().includes("sales"),
      );
      if (salesCat) bestCat = salesCat;
    }
    if (bestCat) {
      fields.industry = bestCat.name;
      fields.categorySlug = bestCat.slug;
    }
  }

  // 10. Extract sections: Summary, Responsibilities, Requirements (Must-haves), Good-to-haves, Benefits
  const sections = extractSections(text);
  if (sections.summary) fields.summary = sections.summary.slice(0, 200);
  if (sections.responsibilities) fields.responsibilities = sections.responsibilities;
  if (sections.requirements) fields.mustHaves = sections.requirements;
  if (sections.goodToHave) fields.goodToHaves = sections.goodToHave;
  if (sections.benefits) fields.benefits = sections.benefits;
  if (sections.education) fields.education = sections.education;

  // Openings
  const openingsMatch = text.match(
    /(?:Openings?|No\.?\s*of\s*Positions?|Vacancies)\s*[:\-–]\s*(\d+)/i,
  );
  if (openingsMatch?.[1]) {
    fields.openings = openingsMatch[1];
  }

  const extractedCount = Object.keys(fields).filter(
    (k) => k !== "description" && Boolean(fields[k as keyof ParsedJdFields]),
  ).length;

  return { text, fields, extractedCount };
}

function extractSections(text: string): {
  summary?: string;
  responsibilities?: string;
  requirements?: string;
  goodToHave?: string;
  benefits?: string;
  education?: string;
} {
  const result: Record<string, string> = {};
  const sectionHeaders: { key: string; regex: RegExp }[] = [
    {
      key: "summary",
      regex: /^(?:About\s*(?:the\s*)?(?:Role|Job|Us)|Overview|Summary|Job\s*Summary)[:\s]*$/i,
    },
    {
      key: "responsibilities",
      regex:
        /^(?:Key\s*)?Responsibilities|What\s*you(?:'ll|\s*will)\s*do|Day\s*in\s*the\s*life|Roles?\s*and\s*Responsibilities[:\s]*$/i,
    },
    {
      key: "requirements",
      regex:
        /^(?:Key\s*)?Requirements|Must\s*Haves?|Qualifications|What\s*we(?:'re|\s*are)\s*looking\s*for|Eligibility[:\s]*$/i,
    },
    {
      key: "goodToHave",
      regex:
        /^Good\s*to\s*Haves?|Nice\s*to\s*Haves?|Preferred\s*(?:Qualifications|Skills)|Bonus\s*(?:Points)?[:\s]*$/i,
    },
    {
      key: "benefits",
      regex: /^(?:Perks|Benefits|What\s*we\s*offer)[:\s]*$/i,
    },
    {
      key: "education",
      regex: /^(?:Education(?:al)?\s*Qualifications?|Degree)[:\s]*$/i,
    },
  ];

  const rawLines = text.split("\n");
  let currentKey: string | null = null;
  const collected: Record<string, string[]> = {};

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // Check if line matches a section header
    const matched = sectionHeaders.find((h) => h.regex.test(trimmed));
    if (matched) {
      currentKey = matched.key;
      if (!collected[currentKey]) collected[currentKey] = [];
      continue;
    }

    if (currentKey) {
      collected[currentKey]?.push(trimmed);
    }
  }

  for (const [k, lines] of Object.entries(collected)) {
    if (lines.length > 0) {
      result[k] = lines.slice(0, 15).join("\n");
    }
  }

  return result;
}
