import "server-only";
import { cacheLife } from "next/cache";
import { PW_SKILLS_COURSES, type PwSkillsCourse } from "@/lib/growth/pwskills-courses";
import { findSkills } from "@/lib/resume/skills";

const origin = "https://pwskills.com";
const categories = [...new Set(PW_SKILLS_COURSES.map((course) => new URL(course.url).pathname.split("/")[1]))];

type CourseRecord = {
  name?: string;
  slug?: string;
  description?: string;
  previewImageUrl?: string;
  meta?: { key: string; value: string }[];
  tags?: unknown[];
};

async function pageProps(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), next: { revalidate: 3600 } });
  if (!response.ok || new URL(response.url).hostname !== "pwskills.com") throw new Error("PW Skills page unavailable");
  const html = await response.text();
  const match = html.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!match) throw new Error("PW Skills data unavailable");
  return JSON.parse(match[1]).props.pageProps as { courses?: CourseRecord[]; canonicalUrl?: string; response?: { data?: CourseRecord & { title?: string } } };
}

function thumbnail(raw?: string): string | null {
  if (!raw) return null;
  const candidate = raw.startsWith("https://") ? raw : `https://static.pw.live/${raw.replace(/^cdn\d+\//, "")}`;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" && ["static.pw.live", "cdn.pwskills.com"].includes(url.hostname) ? url.href : null;
  } catch { return null; }
}

async function fetchCategory(category: string): Promise<PwSkillsCourse[]> {
  "use cache";
  cacheLife("hours");
  const data = await pageProps(`${origin}/${category}/`);
  const title = data.response?.data?.title ?? category.replace(/-/g, " ");
  return (data.courses ?? []).flatMap((course) => {
    if (!course.name || !course.slug || !/^[a-zA-Z0-9-]+$/.test(course.slug)) return [];
    const image = thumbnail(course.previewImageUrl);
    if (!image) return [];
    const url = `${origin}/${category}/${course.slug}/`;
    const previous = PW_SKILLS_COURSES.find((item) => item.url === url || item.name.toLowerCase() === course.name?.toLowerCase());
    const description = (course.description ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    const tags = (course.tags ?? []).filter((tag): tag is string => typeof tag === "string");
    const skills = [...new Set([...findSkills(`${course.name} ${description} ${tags.join(" ")}`), ...(previous?.skills ?? []), ...tags])];
    const meta = (key: string) => course.meta?.find((item) => item.key === key)?.value ?? null;
    return [{ id: course.slug, name: course.name, url, image, about: description.slice(0, 300), duration: meta("Duration"), mode: meta("Delivery Mode"), language: meta("Language"), skills, roles: [...new Set([...(previous?.roles ?? []), title.toLowerCase(), ...tags.map((tag) => tag.toLowerCase())])] }];
  });
}

export async function getLivePwSkillsCourses(): Promise<PwSkillsCourse[]> {
  "use cache";
  cacheLife("hours");
  const results = await Promise.allSettled(categories.map(fetchCategory));
  const courses = results.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  if (!courses.length) throw new Error("PW Skills catalogue unavailable");
  return [...new Map(courses.map((course) => [course.url, course])).values()];
}

/** A shared cache for course verification, independent of learner identity. */
export async function verifyPwSkillsCourse(course: PwSkillsCourse): Promise<PwSkillsCourse | null> {
  "use cache";
  cacheLife("hours");
  try {
    const data = await pageProps(course.url);
    const detail = data.response?.data;
    if (!detail?.name || detail.slug !== course.id) return null;
    const image = thumbnail(detail.previewImageUrl) ?? course.image;
    if (!image) return null;
    const result = await fetch(image, { method: "HEAD", signal: AbortSignal.timeout(5000), next: { revalidate: 3600 } });
    if (!result.ok || !result.headers.get("content-type")?.startsWith("image/")) return null;
    return { ...course, name: detail.name, image };
  } catch { return null; }
}
