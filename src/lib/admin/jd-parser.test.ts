import { describe, expect, it } from "vitest";
import { parseJobDescription } from "@/lib/admin/jd-parser";

describe("parseJobDescription", () => {
  it("extracts role, company, salary, experience, work mode, and skills from a standard tech JD", () => {
    const jdText = `
Job Title: Senior Frontend Engineer
Company: Acme Corp
Location: Bengaluru
Work Mode: Hybrid
Experience: 3-6 years
Salary: 18 - 25 LPA
Job Type: Full-time

About the Role:
We are looking for an experienced Senior Frontend Engineer to lead our web application development.

Responsibilities:
- Build reusable UI components using React and Next.js
- Collaborate with product designers and backend engineers
- Optimize performance and Core Web Vitals

Requirements:
- Strong experience in JavaScript, TypeScript, and React
- Hands-on experience with Tailwind CSS, Next.js, and REST APIs
- Knowledge of state management and testing

Perks:
- Health insurance, flexible hours, annual learning budget
`;

    const categories = [
      { slug: "tech", name: "Tech" },
      { slug: "sales-ops", name: "Sales and ops" },
    ];

    const result = parseJobDescription(jdText, categories);
    expect(result.fields.title).toBe("Senior Frontend Engineer");
    expect(result.fields.companyName).toBe("Acme Corp");
    expect(result.fields.city).toBe("Bengaluru");
    expect(result.fields.workMode).toBe("HYBRID");
    expect(result.fields.type).toBe("FULL_TIME");
    expect(result.fields.expMin).toBe("3");
    expect(result.fields.expMax).toBe("6");
    expect(result.fields.salaryMinLpa).toBe("18");
    expect(result.fields.salaryMaxLpa).toBe("25");
    expect(result.fields.industry).toBe("Tech");
    expect(result.fields.skills).toContain("React");
    expect(result.fields.skills).toContain("TypeScript");
    expect(result.fields.responsibilities).toContain("Build reusable UI components");
    expect(result.fields.mustHaves).toContain("Strong experience in JavaScript");
    expect(result.extractedCount).toBeGreaterThan(8);
  });

  it("handles internships, stipends, and sales roles appropriately", () => {
    const jdText = `
Role: Business Development Associate Intern
Company: Growthline
Location: Remote
Stipend: ₹15,000 - ₹25,000/month
Fresher welcome to apply.

What you'll do:
- Connect with prospective enterprise leads
- Manage daily sales pipeline and client calls

Requirements:
- Excellent verbal communication skills
- High energy and eagerness to learn sales
`;

    const categories = [
      { slug: "tech", name: "Tech" },
      { slug: "sales-ops", name: "Sales and ops" },
    ];

    const result = parseJobDescription(jdText, categories);
    expect(result.fields.title).toBe("Business Development Associate Intern");
    expect(result.fields.companyName).toBe("Growthline");
    expect(result.fields.type).toBe("INTERNSHIP");
    expect(result.fields.workMode).toBe("REMOTE");
    expect(result.fields.city).toBe("Remote");
    expect(result.fields.stipendMin).toBe("15000");
    expect(result.fields.stipendMax).toBe("25000");
    expect(result.fields.fresher).toBe("on");
    expect(result.fields.industry).toBe("Sales and ops");
  });
});
