import { describe, expect, it } from "vitest";
import {
  experienceLabel,
  formatLpa,
  formatMonthly,
  formatStipend,
  postedLabel,
} from "@/lib/format";

describe("formatLpa", () => {
  it("formats an annual INR range as LPA", () => {
    expect(formatLpa(800000, 1000000)).toBe("₹8–10 LPA");
  });

  it("keeps one decimal when needed", () => {
    expect(formatLpa(240000, 300000)).toBe("₹2.4–3 LPA");
  });

  it("shows a single value when min equals max or one side is missing", () => {
    expect(formatLpa(500000, 500000)).toBe("₹5 LPA");
    expect(formatLpa(null, 600000)).toBe("₹6 LPA");
  });

  it("returns null when no salary is set", () => {
    expect(formatLpa(null, null)).toBeNull();
  });
});

describe("formatStipend", () => {
  it("formats a monthly range in thousands", () => {
    expect(formatStipend(20000, 25000)).toBe("₹20–25k");
  });

  it("handles half thousands", () => {
    expect(formatStipend(12500, null)).toBe("₹12.5k");
  });
});

describe("postedLabel", () => {
  it.each<[number, string]>([
    [0, "Today"],
    [1, "Yesterday"],
    [4, "4d ago"],
  ])("%i days ago reads as %s", (days: number, label: string) => {
    expect(postedLabel(days)).toBe(label);
  });
});

describe("experienceLabel", () => {
  it("prefers Fresher when the job is open to freshers", () => {
    expect(experienceLabel(true, 0, 1)).toBe("Fresher");
  });

  it("shows a year range otherwise", () => {
    expect(experienceLabel(false, 1, 3)).toBe("1–3 yrs");
    expect(experienceLabel(false, 2, 2)).toBe("2 yrs");
  });
});

describe("formatMonthly", () => {
  it("uses thousands below a lakh and lakh above it", () => {
    expect(formatMonthly(33000, 42000)).toBe("₹33–42k");
    expect(formatMonthly(83000, 117000)).toBe("₹83k–1.2L");
    expect(formatMonthly(150000, 200000)).toBe("₹1.5–2L");
    expect(formatMonthly(null, 90000)).toBe("₹90k");
  });
});
