import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { docxToText } from "@/lib/resume/docx";
import { ocrPdfText } from "@/lib/resume/ocr";
import { isReadableText, parseResume, type ParsedResume } from "@/lib/resume/parse";
import { readPdfText } from "@/lib/resume/pdf";
import { canonicalSkill, isKnownSkill } from "@/lib/resume/skills";

// Invented resumes built to trip parsers: name in the page header, a text box or a
// layout table, links hidden behind words or in field codes, links in headers and
// footers, a heading or college name above the name, a letter-spaced name, no name at
// all. Each DOCX also exists as a PDF exported by LibreOffice (p01 is x01, and so on).
// resumes-heldout was made later with other tools (python-docx, reportlab) to check the
// parser was not tuned to the first set. resumes-varied (Dec 2026) adds student and
// non-tech layouts, single and season dates, tables, timelines, unusual headings and
// scanned copies read by OCR. resumes-holdout was made after those fixes, scored once
// before any change, then used to find the next fixes (see its tools/ notes).
// resumes-eduskills holds education and skills layouts: education with no heading after
// a skills list, combined headings, degrees still being pursued, soft skills.
// Each folder's tools/ has the scripts that made it.
// The test prints field-level accuracy over all of them.
// RESUME_DIR points the test at another folder of resumes with answer files.
const DIRS = process.env.RESUME_DIR
  ? [process.env.RESUME_DIR]
  : [
      "../../../test/resumes-layouts/",
      "../../../test/resumes-heldout/",
      "../../../test/resumes-varied/",
      "../../../test/resumes-holdout/",
      "../../../test/resumes-eduskills/",
    ].map((d) => fileURLToPath(new URL(d, import.meta.url)));
const TODAY = new Date("2026-11-24T00:00:00Z");

type Answer = {
  name: string;
  email: string;
  phone: string;
  city: string;
  linkedin: string;
  github: string;
  portfolio: string;
  targetRole: string;
  skills: string[];
  experiences: { title: string; company: string; start: string; end: string; current: boolean }[];
  education: { degree: string; institution: string; endYear: number }[];
};

const files = DIRS.flatMap((dir) =>
  readdirSync(dir)
    .filter((f) => /\.(pdf|docx)$/.test(f))
    .map((f) => `${dir}${f}`),
);

async function parseFile(file: string): Promise<ParsedResume> {
  const bytes = new Uint8Array(readFileSync(file));
  let text = file.endsWith(".pdf") ? await readPdfText(bytes) : (docxToText(bytes) ?? "");
  // A scanned PDF has no text layer; read it the way the app does, with OCR.
  if (file.endsWith(".pdf") && !isReadableText(text)) text = await ocrPdfText(bytes);
  return parseResume(text, TODAY);
}

const url = (u: string) =>
  u
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
const text = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

type Tally = { tp: number; fp: number; fn: number; tn: number };
const tally = new Map<string, Tally>();
const misses: string[] = [];

function score(field: string, file: string, expected: string, got: string, same: boolean) {
  const t = tally.get(field) ?? { tp: 0, fp: 0, fn: 0, tn: 0 };
  if (!expected && !got) t.tn++;
  else if (expected && got && same) t.tp++;
  else {
    if (got) t.fp++;
    if (expected) t.fn++;
    misses.push(`${file} ${field}: expected "${expected}" got "${got}"`);
  }
  tally.set(field, t);
}

describe.each(files)("%s", (file) => {
  const short = file.split("/").pop() ?? file;
  const answer: Answer = JSON.parse(readFileSync(file.replace(/\.\w+$/, ".json"), "utf8"));

  it("extracts the expected fields", async () => {
    const r = await parseFile(file);
    score("name", short, answer.name, r.name, text(r.name) === text(answer.name));
    score("email", short, answer.email, r.email, r.email === answer.email);
    score("phone", short, answer.phone, r.phone, r.phone === answer.phone);
    score("city", short, answer.city, r.city, text(r.city) === text(answer.city));
    score("linkedin", short, answer.linkedin, r.linkedin, url(r.linkedin) === url(answer.linkedin));
    score("github", short, answer.github, r.github, url(r.github) === url(answer.github));
    score(
      "portfolio",
      short,
      answer.portfolio,
      r.portfolio,
      url(r.portfolio) === url(answer.portfolio),
    );
    score(
      "targetRole",
      short,
      answer.targetRole,
      r.targetRole,
      text(r.targetRole) === text(answer.targetRole),
    );

    const found = new Set(r.skills.map((s) => s.toLowerCase()));
    for (const s of answer.skills) {
      const want = canonicalSkill(s).toLowerCase();
      score("skills (recall)", short, want, found.has(want) ? want : "", found.has(want));
    }
    // Skills must be short names, not sentences.
    for (const s of r.skills) {
      if (s.split(/\s+/).length > 4) score("skills (no sentences)", short, "", s, false);
    }
    // A skill the answer doesn't list must at least be a known skill name: never a place,
    // a college, a degree or a job title. (The older sets list only some of each resume's
    // skills, so a known skill they leave out is not counted as wrong.)
    const wanted = new Set(answer.skills.map((s) => canonicalSkill(s).toLowerCase()));
    for (const s of r.skills) {
      if (!wanted.has(s.toLowerCase()) && !isKnownSkill(s)) {
        score("skills (not a skill)", short, "", s, false);
      }
    }

    const exp = (e: { title: string; company: string; start: string; end: string }) =>
      text(`${e.title}|${e.company}|${e.start}|${e.end}`);
    const gotExp = r.experiences.map((e) => exp({ ...e, end: e.current ? "" : e.end }));
    for (const e of answer.experiences) {
      const want = exp(e);
      score(
        "experience",
        short,
        want,
        gotExp.includes(want) ? want : gotExp.join(" ; "),
        gotExp.includes(want),
      );
    }
    for (const g of gotExp) {
      if (!answer.experiences.map(exp).includes(g))
        score("experience (extra)", short, "", g, false);
    }

    const edu = (degree: string, year: number | null) => text(`${degree}|${year ?? ""}`);
    const gotEdu = r.education.map((e) => edu(e.degree, e.endYear));
    for (const e of answer.education) {
      const want = edu(e.degree, e.endYear);
      const inst = r.education.find((g) => edu(g.degree, g.endYear) === want)?.institution ?? "";
      const ok = gotEdu.includes(want) && text(inst).startsWith(text(e.institution).slice(0, 12));
      score(
        "education",
        short,
        `${want}|${e.institution}`,
        ok ? `${want}|${e.institution}` : gotEdu.join(" ; "),
        ok,
      );
    }
    // OCR of a scanned page takes a few seconds.
  }, 60_000);
});

afterAll(() => {
  const rows = [...tally.entries()].map(([field, t]) => {
    const precision = t.tp + t.fp ? t.tp / (t.tp + t.fp) : 1;
    const recall = t.tp + t.fn ? t.tp / (t.tp + t.fn) : 1;
    const total = t.tp + t.fp + t.fn + t.tn;
    const correct = t.tp + t.tn;
    return `${field.padEnd(22)} precision ${(precision * 100).toFixed(0).padStart(3)}%  recall ${(recall * 100).toFixed(0).padStart(3)}%  correct ${correct}/${total}`;
  });
  const report = `Field accuracy over ${files.length} files\n${rows.join("\n")}\n\n${misses.join("\n")}\n`;
  if (process.env.RESUME_REPORT) writeFileSync(process.env.RESUME_REPORT, report);
  if (process.env.STRICT) expect(misses).toEqual([]);
});
