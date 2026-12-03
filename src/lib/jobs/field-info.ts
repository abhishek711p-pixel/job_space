import { GUEST_PASSPORT_HREF } from "@/lib/passport/sample";

/**
 * Plain-language explanations for job fields that people often misread.
 * Every place that shows one of these fields passes its key to <InfoTip>,
 * so the wording lives here once and applies to every job, old and new.
 */
export type FieldInfoKey = "passport";

/** Per-job details that make an explanation specific. All optional. */
export type FieldInfoContext = {
  level?: number;
  /** Where the qualification round for that level happens, e.g. "PW centre only". */
  where?: string;
  roundMinutes?: number;
};

export type FieldInfo = {
  title: string;
  paragraphs: string[];
  link?: { href: string; label: string };
};

const BUILDERS: Record<FieldInfoKey, (ctx: FieldInfoContext) => FieldInfo> = {
  passport: ({ level, where, roundMinutes }) => {
    const round =
      where && roundMinutes
        ? ` You get it by clearing one qualification round (${where}, ${roundMinutes} min).`
        : " You get it by clearing one qualification round.";
    return {
      title: "What is the PW Job Passport?",
      paragraphs: [
        "It is not a travel passport. It is PW's proof of your skills, which employers on Job Space use in place of a screening call.",
        (level
          ? `This job needs a Level ${level} passport or higher.`
          : "Each job asks for a passport level, set by its pay.") + round,
        "One passport lets you apply to every job at its level and below.",
      ],
      link: { href: GUEST_PASSPORT_HREF, label: "See a sample passport" },
    };
  },
};

export function getFieldInfo(key: FieldInfoKey, ctx: FieldInfoContext = {}): FieldInfo {
  return BUILDERS[key](ctx);
}
