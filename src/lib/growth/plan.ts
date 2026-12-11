import { canonicalSkill, findSkills } from "@/lib/resume/skills";
import { PW_SKILLS_COURSES, type PwSkillsCourse } from "@/lib/growth/pwskills-courses";

/** What the job asked for, as the employer wrote it. */
export type JobAsk = {
  title: string;
  category: string | null;
  skills: string[];
  tools: string[];
  mustHaves: string[];
  goodToHaves: string[];
};

/** What the learner has on Job Space: profile skills plus their passport's. */
export type LearnerHas = {
  skills: string[];
};

export type CourseMatch = {
  course: PwSkillsCourse;
  /** Skills the job asked for that this course covers. */
  covers: string[];
};

export type GrowthPlan = {
  /** Job skills that are on the learner's profile. */
  matched: string[];
  /** Job skills that are not on the profile. Not a reason for the decision, just a gap on paper. */
  notOnProfile: string[];
  /** "Good to have" skills from the job that are not on the profile. */
  niceToHave: string[];
  courses: CourseMatch[];
  /** False when the job lists no skills we can read, so there is nothing to compare. */
  comparable: boolean;
};

const key = (s: string) => canonicalSkill(s).toLowerCase();

function unique(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const name = canonicalSkill(raw);
    const k = name.toLowerCase();
    if (!name || seen.has(k)) continue;
    seen.add(k);
    out.push(name);
  }
  return out;
}

/** Skills a job asks for: its skill and tool lists, plus known skills named in its must-haves. */
export function jobSkills(job: JobAsk): { core: string[]; nice: string[] } {
  const core = unique([...job.skills, ...job.tools, ...findSkills(job.mustHaves.join("\n"))]);
  const coreKeys = new Set(core.map((s) => s.toLowerCase()));
  const nice = unique(findSkills(job.goodToHaves.join("\n"))).filter(
    (s) => !coreKeys.has(s.toLowerCase()),
  );
  return { core, nice };
}

function roleFit(course: PwSkillsCourse, job: JobAsk): boolean {
  const text = ` ${job.title} ${job.category ?? ""} `.toLowerCase();
  return course.roles.some((r) => text.includes(r));
}

/**
 * Compares a job with a learner's profile and picks PW Skills courses that teach what the
 * job asked for. A course is only offered when it covers at least one of the job's skills;
 * when nothing fits, the list is empty rather than padded.
 */
export function buildGrowthPlan(
  job: JobAsk,
  learner: LearnerHas,
  catalog: readonly PwSkillsCourse[] = PW_SKILLS_COURSES,
  limit = 3,
): GrowthPlan {
  const { core, nice } = jobSkills(job);
  const has = new Set(learner.skills.map(key));
  const matched = core.filter((s) => has.has(s.toLowerCase()));
  const notOnProfile = core.filter((s) => !has.has(s.toLowerCase()));
  const niceToHave = nice.filter((s) => !has.has(s.toLowerCase()));

  const gapKeys = new Set([...notOnProfile, ...niceToHave].map((s) => s.toLowerCase()));
  const jobKeys = new Set([...core, ...nice].map((s) => s.toLowerCase()));

  const scored = catalog
    .map((course) => {
      const courseKeys = course.skills.map((s) => s.toLowerCase());
      const gaps = courseKeys.filter((k) => gapKeys.has(k));
      const all = courseKeys.filter((k) => jobKeys.has(k));
      const fit = roleFit(course, job);
      // Skills the learner is missing count most, then the job's other skills, then the role.
      const score = gaps.length * 3 + all.length + (fit ? 2 : 0);
      const covers = course.skills.filter((s) => jobKeys.has(s.toLowerCase()));
      return { course, covers, score, gaps: gaps.length, all: all.length, fit };
    })
    // Offer a course only when it clearly helps with this job. A course made for this kind
    // of role needs one of its skills; any other course needs to teach two skills the
    // learner lacks, or one they lack plus another the job asks for. One shared tool, like
    // Git, is not enough. When the job lists no skills we can read, a role match is enough.
    .filter((c) => {
      if (core.length + nice.length === 0) return c.fit;
      if (c.fit) return c.all > 0;
      return c.gaps >= 2 || (c.gaps >= 1 && c.all >= 2);
    })
    .sort((a, b) => b.score - a.score || b.gaps - a.gaps);

  return {
    matched,
    notOnProfile,
    niceToHave,
    courses: scored.slice(0, limit).map(({ course, covers }) => ({ course, covers })),
    comparable: core.length + nice.length > 0,
  };
}
