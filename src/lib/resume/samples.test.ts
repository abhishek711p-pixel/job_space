import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { docxToText } from "@/lib/resume/docx";
import { parseResume } from "@/lib/resume/parse";
import { readPdfText } from "@/lib/resume/pdf";
import { canonicalSkill } from "@/lib/resume/skills";

// Invented resumes in common layouts (one and two column, Canva style, LaTeX, Word
// tables, LinkedIn export) with the answers the parser must give for each.
const DIR = fileURLToPath(new URL("../../../test/resumes/", import.meta.url));
const TODAY = new Date("2026-11-24T00:00:00Z");

type Answer = {
  name: string;
  email: string;
  phone: string;
  city: string;
  linkedin: boolean;
  github: boolean;
  portfolio: boolean;
  skills: string[];
  yearOnly: boolean;
  experiences: { title: string; company: string; start: string; end: string; current: boolean }[];
  education: { degree: string; institution: string; endYear: number; grade: string }[];
};

const files = readdirSync(DIR).filter((f) => /\.(pdf|docx)$/.test(f));
const numbers = (s: string) => (s.match(/[\d.]+|%/g) ?? []).join(" ");

describe.each(files)("%s", (file) => {
  const answer: Answer = JSON.parse(
    readFileSync(`${DIR}${file.replace(/\.\w+$/, ".json")}`, "utf8"),
  );
  const read = async () => {
    const bytes = new Uint8Array(readFileSync(`${DIR}${file}`));
    const text = file.endsWith(".pdf") ? await readPdfText(bytes) : (docxToText(bytes) ?? "");
    return parseResume(text, TODAY);
  };

  it("reads contact details", async () => {
    const r = await read();
    expect([r.name, r.email, r.phone, r.city]).toEqual([
      answer.name,
      answer.email,
      answer.phone,
      answer.city,
    ]);
    expect([!!r.linkedin, !!r.github, !!r.portfolio]).toEqual([
      answer.linkedin,
      answer.github,
      answer.portfolio,
    ]);
  });

  it("reads every listed skill", async () => {
    const r = await read();
    const found = r.skills.map((s) => s.toLowerCase());
    for (const skill of answer.skills) expect(found).toContain(canonicalSkill(skill).toLowerCase());
  });

  it("reads each role", async () => {
    const r = await read();
    const month = (m: string) => (answer.yearOnly ? m.slice(0, 4) : m);
    expect(
      r.experiences.map((e) => ({
        title: e.title,
        company: e.company,
        start: month(e.start),
        end: e.current ? "" : month(e.end),
        current: e.current,
      })),
    ).toEqual(answer.experiences);
  });

  it("reads each degree", async () => {
    const r = await read();
    expect(r.education.map((e) => [e.degree, e.institution, e.endYear, numbers(e.grade)])).toEqual(
      answer.education.map((e) => [e.degree, e.institution, e.endYear, numbers(e.grade)]),
    );
  });
});
