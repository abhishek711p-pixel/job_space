import { ArrowUpRight } from "lucide-react";
import type { CourseMatch } from "@/lib/growth/plan";

export default function RecommendedRoundCourses({ courses }: { courses: CourseMatch[] }) {
  if (!courses.length) return null;
  return (
    <section className="mt-6" aria-labelledby="recommended-courses-title">
      <h2 id="recommended-courses-title" className="text-fg text-[19px] font-bold">Recommended courses</h2>
      <p className="text-subtle mt-1 text-sm">Build skills for your next qualification round with PW Skills.</p>
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {courses.map(({ course, covers }) => (
          <li key={course.id} className="min-w-0">
            <a href={course.url} target="_blank" rel="noopener noreferrer" className="border-line bg-surface hover:border-accent flex h-full flex-col overflow-hidden rounded-xl border transition-colors">
              {/* Use PW Skills' original course thumbnail to avoid duplicate image storage. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={course.image!} alt="" className="bg-canvas aspect-video w-full object-contain" loading="lazy" referrerPolicy="no-referrer" />
              <div className="flex flex-1 flex-col p-3">
                <h3 className="text-fg text-sm leading-snug font-semibold">{course.name}</h3>
                {course.duration && <p className="text-subtle mt-1 text-xs">{course.duration}</p>}
                {covers.length > 0 && <p className="text-subtle mt-2 text-xs">{covers.slice(0, 3).join(", ")}</p>}
                <span className="text-accent mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold">View course <ArrowUpRight size={14} aria-hidden /></span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
