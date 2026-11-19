import "server-only";
import { prisma } from "@/lib/db";

/** Number beside Applications in the My space rail. Uses the userId index. */
export async function countMyApplications(userId: string): Promise<number> {
  return prisma.application.count({ where: { userId } });
}

export type MyRound = {
  passCode: string;
  mode: "ONLINE" | "CENTRE";
  /** Name of the PW centre for offline rounds. */
  centreName: string | null;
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
      centre: { select: { name: true } },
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
      centreName: r.centre?.name ?? null,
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
