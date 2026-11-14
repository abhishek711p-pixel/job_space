import "server-only";
import { prisma } from "@/lib/db";

/** Numbers beside Applications and Saved in the My space sidebar. */
export async function mySpaceCounts(
  userId: string,
): Promise<{ applications: number; saved: number }> {
  const [applications, saved] = await Promise.all([
    prisma.application.count({ where: { userId } }),
    prisma.savedJob.count({ where: { userId } }),
  ]);
  return { applications, saved };
}

export type MyRound = {
  passCode: string;
  mode: "ONLINE" | "CENTRE";
  centreId: string | null;
  slotAt: Date;
  durationMin: number;
  status: "BOOKED" | "CANCELLED" | "ABSENT" | "RESULT_DECLARED";
  scorePercent: number | null;
  level: number | null;
  resultAt: Date | null;
  hasPassport: boolean;
  /** 1 for the first round the learner sat, counting results and missed rounds. */
  attempt: number | null;
};

/** Every round the learner booked, newest first. */
export async function listMyRounds(userId: string): Promise<MyRound[]> {
  const rows = await prisma.qualificationBooking.findMany({
    where: { userId },
    orderBy: { slotAt: "asc" },
    take: 100,
    select: {
      passCode: true,
      mode: true,
      centreId: true,
      slotAt: true,
      durationMin: true,
      status: true,
      scorePercent: true,
      level: true,
      resultAt: true,
      passport: { select: { id: true } },
    },
  });
  let attempt = 0;
  const rounds = rows.map((r) => {
    const sat = r.status === "RESULT_DECLARED" || r.status === "ABSENT";
    if (sat) attempt += 1;
    return {
      passCode: r.passCode,
      mode: r.mode,
      centreId: r.centreId,
      slotAt: r.slotAt,
      durationMin: r.durationMin,
      status: r.status,
      scorePercent: r.scorePercent,
      level: r.level,
      resultAt: r.resultAt,
      hasPassport: Boolean(r.passport),
      attempt: sat ? attempt : null,
    };
  });
  return rounds.reverse();
}
