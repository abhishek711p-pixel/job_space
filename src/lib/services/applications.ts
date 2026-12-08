import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import { isReadyToApply } from "@/lib/services/profile";
import { formatLpa, formatStipend } from "@/lib/format";
import {
  NOTE_MAX,
  pickPassport,
  type ApplicationStatusValue,
  type PassportSlot,
} from "@/lib/applications/status";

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

type ExistingApplication = {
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

type ApplyResult =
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

export async function submitApplication(
  userId: string,
  jobId: string,
  rawNote: string | null,
  now = new Date(),
): Promise<ApplyResult> {
  const note = rawNote?.trim() || null;
  if (note && note.length > NOTE_MAX) return { ok: false, reason: "note_too_long" };
  if (!(await isReadyToApply(userId))) return { ok: false, reason: "profile" };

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
        const covers = passports.some((p) => p.level >= job.level);
        return { ok: false, reason: covers ? "used_up" : "no_passport" } as const;
      }
      const passport = passports.find((p) => p.id === slot.id)!;

      const profile = await tx.learnerProfile.findUnique({
        where: { userId },
        select: { resumeFileId: true },
      });

      // Sent, then straight into review for every application: the learner sees Applied
      // done and In review as the current step from the moment they apply.
      const sentAt = new Date();
      const reviewAt = new Date(sentAt.getTime() + 1);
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
          status: "IN_REVIEW",
          statusAt: reviewAt,
          createdAt: sentAt,
          events: {
            create: [
              { status: "APPLIED", createdAt: sentAt },
              { status: "IN_REVIEW", createdAt: reviewAt },
            ],
          },
        },
        select: { id: true },
      });
      return { ok: true, applicationId: application.id } as const;
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, reason: "already" };
    }
    throw err;
  }
}

export type MyApplication = {
  id: string;
  status: ApplicationStatusValue;
  statusNote: string | null;
  statusAt: Date | null;
  createdAt: Date;
  hunterId: string;
  level: number;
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

const ADMIN_APPLICATIONS_PAGE_SIZE = 50;

type AdminApplicationFilter = {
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
        events: {
          orderBy: { createdAt: "asc" },
          take: 20,
          select: { id: true, status: true, createdAt: true },
        },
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

export async function jobsWithApplications() {
  return prisma.job.findMany({
    where: { applications: { some: {} } },
    orderBy: { title: "asc" },
    take: 300,
    select: { id: true, title: true, company: { select: { name: true } } },
  });
}

/**
 * Moves an application to a status and records the change in its history, so the
 * learner's journey shows when each step happened. Saving the same status again only
 * updates the note to the candidate; it adds no new step.
 */
export async function setApplicationStatus(
  id: string,
  status: ApplicationStatusValue,
  statusNote: string | null,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const current = await tx.application.findUnique({ where: { id }, select: { status: true } });
    if (!current) return false;
    const changed = current.status !== status;
    const now = new Date();
    await tx.application.update({
      where: { id },
      data: { status, statusNote, ...(changed ? { statusAt: now } : {}) },
    });
    if (changed) {
      await tx.applicationStatusEvent.create({
        data: { applicationId: id, status, note: statusNote, createdAt: now },
      });
    }
    return true;
  });
}

/** The learner's own application for one job, with its status history (oldest first). */
export async function applicationJourneyFor(userId: string, jobId: string) {
  return prisma.application.findUnique({
    where: { userId_jobId: { userId, jobId } },
    select: {
      status: true,
      statusNote: true,
      createdAt: true,
      events: {
        orderBy: { createdAt: "asc" },
        take: 50,
        select: { status: true, createdAt: true },
      },
    },
  });
}

/** Job ids look like cuids. Anything else is ignored before it reaches the database. */
const JOB_ID = /^[a-z0-9]{20,32}$/;
export const STATUS_LOOKUP_MAX = 100;

/**
 * The signed-in learner's application status for the given jobs. Only jobs they applied
 * to appear in the result. One indexed lookup on (userId, jobId).
 */
export async function applicationStatusFor(
  userId: string,
  jobIds: string[],
): Promise<Record<string, ApplicationStatusValue>> {
  const ids = [...new Set(jobIds.filter((id) => JOB_ID.test(id)))].slice(0, STATUS_LOOKUP_MAX);
  if (ids.length === 0) return {};
  const rows = await prisma.application.findMany({
    where: { userId, jobId: { in: ids } },
    select: { jobId: true, status: true },
  });
  return Object.fromEntries(rows.map((r) => [r.jobId, r.status]));
}

/** Every application of the signed-in learner, newest first, as plain records. */
export async function applicationRecordsFor(
  userId: string,
): Promise<{ jobId: string; status: ApplicationStatusValue; appliedAt: string }[]> {
  const rows = await prisma.application.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 500,
    select: { jobId: true, status: true, createdAt: true },
  });
  return rows.map((r) => ({
    jobId: r.jobId,
    status: r.status,
    appliedAt: r.createdAt.toISOString(),
  }));
}

export type ApplicationUpdate = {
  id: string;
  status: ApplicationStatusValue;
  at: Date;
  job: { id: string; title: string; companyName: string };
};

/**
 * The learner's latest application status changes, newest first. The automatic
 * "In review" written the moment an application is sent is left out: "Applied" already
 * says that.
 */
export async function listMyRecentUpdates(userId: string, take = 3): Promise<ApplicationUpdate[]> {
  const rows = await prisma.applicationStatusEvent.findMany({
    where: { application: { userId } },
    orderBy: { createdAt: "desc" },
    take: take * 3,
    select: {
      id: true,
      status: true,
      createdAt: true,
      application: {
        select: {
          createdAt: true,
          job: { select: { id: true, title: true, company: { select: { name: true } } } },
        },
      },
    },
  });
  return rows
    .filter(
      (r) =>
        !(
          r.status === "IN_REVIEW" &&
          r.createdAt.getTime() - r.application.createdAt.getTime() < 60_000
        ),
    )
    .slice(0, take)
    .map((r) => ({
      id: r.id,
      status: r.status,
      at: r.createdAt,
      job: {
        id: r.application.job.id,
        title: r.application.job.title,
        companyName: r.application.job.company.name,
      },
    }));
}
