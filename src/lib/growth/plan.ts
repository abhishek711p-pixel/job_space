import { canonicalSkill } from "@/lib/resume/skills";
import { PW_SKILLS_COURSES, type PwSkillsCourse } from "@/lib/growth/pwskills-courses";

/** The job, as the admin entered it. `skills` is the admin's Skills box, word for word. */
export type JobAsk = {
  title: string;
  category: string | null;
  skills: string[];
};

/** The skills on the learner's Job Space profile. */
export type LearnerHas = {
  skills: string[];
};

export type CourseMatch = {
  course: PwSkillsCourse;
  /** Job skills this course teaches, as the admin wrote them. */
  covers: string[];
};

export type GrowthPlan = {
  /** Job skills that are on the learner's profile. */
  matched: string[];
  /** Job skills that are not on the profile. Not a reason for the decision, just a gap on paper. */
  notOnProfile: string[];
  courses: CourseMatch[];
  /** False when the admin entered no skills for the job, so there is nothing to compare. */
  comparable: boolean;
};

/**
 * Comparison key for a skill. Known spellings ("reactjs", "ms excel") become one name first;
 * then case, spaces and punctuation are ignored, so "Power-BI" and "power bi" match.
 * "+" and "#" stay, so C, C++ and C# stay apart.
 */
export function skillKey(raw: string): string {
  return canonicalSkill(raw)
    .toLowerCase()
    .replace(/[^a-z0-9+#]+/g, "");
}

/** The admin's skills for a job, trimmed, without blanks or repeats, in the admin's spelling. */
export function jobSkills(job: Pick<JobAsk, "skills">): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of job.skills) {
    const name = raw.trim().replace(/\s+/g, " ");
    const k = skillKey(name);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(name);
  }
  return out;
}

function roleFit(course: PwSkillsCourse, job: JobAsk): boolean {
  const text = ` ${job.title} ${job.category ?? ""} `.toLowerCase();
  return course.roles.some((r) => text.includes(r));
}

/**
 * Compares the skills the admin entered for a job with the skills on one learner's profile,
 * and picks PW Skills courses that teach the job's skills, the ones the learner is missing
 * first. When no course fits, the list is empty rather than padded.
 */
export function buildGrowthPlan(
  job: JobAsk,
  learner: LearnerHas,
  catalog: readonly PwSkillsCourse[] = PW_SKILLS_COURSES,
  limit = 3,
): GrowthPlan {
  const asked = jobSkills(job);
  const has = new Set(learner.skills.map(skillKey).filter(Boolean));
  const matched = asked.filter((s) => has.has(skillKey(s)));
  const notOnProfile = asked.filter((s) => !has.has(skillKey(s)));

  const gapKeys = new Set(notOnProfile.map(skillKey));
  const askedByKey = new Map(asked.map((s) => [skillKey(s), s]));

  const scored = catalog
    .map((course) => {
      const courseKeys = [...new Set(course.skills.map(skillKey))];
      const gaps = courseKeys.filter((k) => gapKeys.has(k)).length;
      const all = courseKeys.filter((k) => askedByKey.has(k)).length;
      const fit = roleFit(course, job);
      // Skills the learner is missing count most, then the job's other skills, then the role.
      const score = gaps * 3 + all + (fit ? 2 : 0);
      const covers = courseKeys.flatMap((k) => askedByKey.get(k) ?? []);
      return { course, covers, score, gaps, all, fit };
    })
    // Offer a course only when it clearly helps this learner with this job. While the
    // learner is missing some of the job's skills, every course must teach at least one of
    // them: a course made for this kind of role needs one, any other course needs two (or one
    // plus another skill the job asks for), so one shared tool like Git is not enough. When
    // the learner has every skill, courses for this role that go deeper into them are offered.
    // When the admin entered no skills, a role match is enough.
    .filter((c) => {
      if (asked.length === 0) return c.fit;
      if (gapKeys.size === 0) return c.fit && c.all > 0;
      if (c.fit) return c.gaps > 0;
      return c.gaps >= 2 || (c.gaps >= 1 && c.all >= 2);
    })
    .sort((a, b) => b.score - a.score || b.gaps - a.gaps);

  return {
    matched,
    notOnProfile,
    courses: scored.slice(0, limit).map(({ course, covers }) => ({ course, covers })),
    comparable: asked.length > 0,
  };
}

/** Rank practice courses for a failed round using actual job requirements and section gaps. */
export function recommendRoundCourses(job: JobAsk, learner: LearnerHas, weak: string[], catalog: readonly PwSkillsCourse[] = PW_SKILLS_COURSES, limit = 3): CourseMatch[] {
  const known = new Set(learner.skills.map(skillKey).filter(Boolean));
  const required = jobSkills(job);
  const focus = new Set(weak.map(skillKey));
  if (focus.has(skillKey("Problem solving"))) {
    for (const skill of ["Data structures", "Algorithms", "Problem Solving"]) focus.add(skillKey(skill));
  }
  if (focus.has(skillKey("Aptitude"))) {
    for (const skill of ["Statistics", "Problem Solving", "Mathematics"]) focus.add(skillKey(skill));
  }
  return catalog.filter((course) => course.image && course.url.startsWith("https://pwskills.com/")).map((course) => {
    const keys = new Set(course.skills.map(skillKey));
    const covers = required.filter((skill) => keys.has(skillKey(skill)));
    const missing = covers.filter((skill) => !known.has(skillKey(skill))).length;
    const familiar = [...known].filter((key) => keys.has(key)).length;
    const weakMatches = course.skills.filter((skill) => focus.has(skillKey(skill)));
    const role = roleFit(course, job);
    return { course, covers: [...new Set([...covers, ...weakMatches])], score: missing * 5 + covers.length * 3 + (role ? 8 : 0) + familiar + weakMatches.length * 2, relevant: role || covers.length > 0 || familiar > 0 || weakMatches.length > 0 };
  }).filter((match) => match.relevant).sort((a, b) => b.score - a.score || a.course.id.localeCompare(b.course.id)).slice(0, limit).map(({ course, covers }) => ({ course, covers }));
}
