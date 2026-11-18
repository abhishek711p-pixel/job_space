import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import { isLearnerProfileComplete } from "@/lib/services/profile";
import { formatLpa, formatStipend } from "@/lib/format";
import {
  NOTE_MAX,
  pickPassport,
  type ApplicationStatusValue,
  type PassportSlot,
} from "@/lib/applications/status";

// ── Passports and how many applications they have left ──

/** Valid passports, best first: highest level, then the one that ends soonest. */
export async function passportSlots(userId: string, now = new Date()): Promise<PassportSlot[]> {
  const rows = await prisma.passport.findMany({
    where: { userId, validTo: { gt: now } },
    orderBy: [{ level: "desc" }, { validTo: "asc" }],
    select: {
      id: true,
      level: true,
      applicationsTotal: true,
      _count: { select: { applications: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    level: r.level,
    applicationsTotal: r.applicationsTotal,
    used: r._count.applications,
  }));
}

// ── Applying ─────────────────────────────────────────────

export type ExistingApplication = {
  id: string;
  status: ApplicationStatusValue;
  createdAt: Date;
};

export async function getApplicationForJob(
  userId: string,
  jobId: string,
): Promise<ExistingApplication | null> {
  return prisma.application.findUnique({
    where: { userId_jobId: { userId, jobId } },
    select: { id: true, status: true, createdAt: true },
  });
}

export type ApplyResult =
  | { ok: true; applicationId: string }
  | {
      ok: false;
      reason:
        | "job_closed"
        | "external"
        | "profile"
        | "no_passport"
        | "used_up"
        | "already"
        | "note_too_long";
    };

/**
 * Sends an application. Everything is checked again here, inside a transaction
 * locked on the learner, so two clicks or two tabs can never use more
 * applications than the passport has, or apply to one job twice.
 */
export async function submitApplication(
  userId: string,
  jobId: string,
  rawNote: string | null,
  now = new Date(),
): Promise<ApplyResult> {
  const note = rawNote?.trim() || null;
  if (note && note.length > NOTE_MAX) return { ok: false, reason: "note_too_long" };
  if (!(await isLearnerProfileComplete(userId))) return { ok: false, reason: "profile" };

  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`apply:${userId}`}))`;

      const job = await tx.job.findFirst({
        where: { id: jobId, ...PUBLIC_JOB_WHERE },
        select: { id: true, level: true, applicationMode: true, deadline: true },
      });
      if (!job || (job.deadline && job.deadline <= now)) {
        return { ok: false, reason: "job_closed" } as const;
      }
      if (job.applicationMode === "EXTERNAL") return { ok: false, reason: "external" } as const;

      const existing = await tx.application.findUnique({
        where: { userId_jobId: { userId, jobId } },
        select: { id: true },
      });
      if (existing) return { ok: false, reason: "already" } as const;

      const passports = await tx.passport.findMany({
        where: { userId, validTo: { gt: now } },
        orderBy: [{ level: "desc" }, { validTo: "asc" }],
        select: {
          id: true,
          level: true,
          score: true,
          hunterId: true,
          applicationsTotal: true,
          _count: { select: { applications: true } },
        },
      });
      if (passports.length === 0) return { ok: false, reason: "no_passport" } as const;

      const slot = pickPassport(
        passports.map((p) => ({
          id: p.id,
          level: p.level,
          applicationsTotal: p.applicationsTotal,
          used: p._count.applications,
        })),
        job.level,
      );
      if (!slot) {
        // Covers the level but used up, or doesn't cover it at all.
        const covers = passports.some((p) => p.level >= job.level);
        return { ok: false, reason: covers ? "used_up" : "no_passport" } as const;
      }
      const passport = passports.find((p) => p.id === slot.id)!;

      // The resume goes with the application as it is now. Read under the lock, so a
      // resume being replaced at this moment can't be deleted from under it.
      const profile = await tx.learnerProfile.findUnique({
        where: { userId },
        select: { resumeFileId: true },
      });

      const application = await tx.application.create({
        data: {
          userId,
          jobId,
          passportId: passport.id,
          hunterId: passport.hunterId,
          level: passport.level,
          score: passport.score,
          note,
          resumeFileId: profile?.resumeFileId ?? null,
        },
        select: { id: true },
      });
      await tx.job.update({ where: { id: jobId }, data: { applicantsCount: { increment: 1 } } });
      return { ok: true, applicationId: application.id } as const;
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, reason: "already" };
    }
    throw err;
  }
}

// ── The learner's list ───────────────────────────────────

export type MyApplication = {
  id: string;
  status: ApplicationStatusValue;
  statusNote: string | null;
  statusAt: Date | null;
  createdAt: Date;
  hunterId: string;
  level: number;
  /** File name of the resume sent with it, if one was. */
  resumeName: string | null;
  job: {
    id: string;
    title: string;
    companyName: string;
    logoColor: string;
    logoUrl: string | null;
    city: string;
    workMode: "ON_SITE" | "HYBRID" | "REMOTE";
    pay: string | null;
  };
};

export async function listMyApplications(userId: string): Promise<MyApplication[]> {
  const rows = await prisma.application.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      status: true,
      statusNote: true,
      statusAt: true,
      createdAt: true,
      hunterId: true,
      level: true,
      resumeFile: { select: { name: true } },
      job: {
        select: {
          id: true,
          title: true,
          city: true,
          workMode: true,
          type: true,
          salaryMin: true,
          salaryMax: true,
          stipendMin: true,
          stipendMax: true,
          company: { select: { name: true, logoColor: true, logoUrl: true } },
        },
      },
    },
  });
  return rows.map((r) => {
    const stipend = formatStipend(r.job.stipendMin, r.job.stipendMax);
    return {
      id: r.id,
      status: r.status,
      statusNote: r.statusNote,
      statusAt: r.statusAt,
      createdAt: r.createdAt,
      hunterId: r.hunterId,
      level: r.level,
      resumeName: r.resumeFile?.name ?? null,
      job: {
        id: r.job.id,
        title: r.job.title,
        companyName: r.job.company.name,
        logoColor: r.job.company.logoColor,
        logoUrl: r.job.company.logoUrl,
        city: r.job.city,
        workMode: r.job.workMode,
        pay:
          r.job.type === "INTERNSHIP" && stipend
            ? `${stipend} /mo`
            : formatLpa(r.job.salaryMin, r.job.salaryMax),
      },
    };
  });
}

// ── Admin ────────────────────────────────────────────────

export const ADMIN_APPLICATIONS_PAGE_SIZE = 50;

export type AdminApplicationFilter = {
  jobId?: string;
  status?: ApplicationStatusValue;
  page?: number;
};

export async function listApplicationsForAdmin(filter: AdminApplicationFilter) {
  const where: Prisma.ApplicationWhereInput = {
    ...(filter.jobId ? { jobId: filter.jobId } : {}),
    ...(filter.status ? { status: filter.status } : {}),
  };
  const page = Math.max(1, filter.page ?? 1);
  const [total, rows] = await Promise.all([
    prisma.application.count({ where }),
    prisma.application.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * ADMIN_APPLICATIONS_PAGE_SIZE,
      take: ADMIN_APPLICATIONS_PAGE_SIZE,
      select: {
        id: true,
        status: true,
        statusNote: true,
        note: true,
        createdAt: true,
        hunterId: true,
        level: true,
        score: true,
        user: {
          select: {
            name: true,
            phone: true,
            email: true,
            city: true,
            profile: {
              select: {
                targetRole: true,
                totalExpYears: true,
                skills: true,
                codingScore: true,
              },
            },
          },
        },
        resumeFile: { select: { name: true } },
        job: {
          select: { id: true, title: true, level: true, company: { select: { name: true } } },
        },
      },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / ADMIN_APPLICATIONS_PAGE_SIZE));
  return { rows, total, page: Math.min(page, pages), pages };
}

export type AdminApplicationRow = Awaited<
  ReturnType<typeof listApplicationsForAdmin>
>["rows"][number];

/** Jobs that have applications, for the admin filter. */
export async function jobsWithApplications() {
  return prisma.job.findMany({
    where: { applications: { some: {} } },
    orderBy: { title: "asc" },
    take: 300,
    select: { id: true, title: true, company: { select: { name: true } } },
  });
}

export async function setApplicationStatus(
  id: string,
  status: ApplicationStatusValue,
  statusNote: string | null,
): Promise<boolean> {
  const result = await prisma.application.updateMany({
    where: { id },
    data: { status, statusNote, statusAt: new Date() },
  });
  return result.count === 1;
}

/** The learner's resume for an application, for the admin download. */
