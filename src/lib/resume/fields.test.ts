import { describe, expect, it } from "vitest";
import { parseResume } from "@/lib/resume/parse";
import { fieldsToCheck, fromScan, readCheckParam } from "@/lib/resume/check";
import { addRole } from "@/lib/profile/strength";
import { profileFormSchema } from "@/lib/validators/profile";

const TODAY = new Date("2026-11-24T00:00:00Z");
const parse = (text: string) => parseResume(text, TODAY);

describe("name", () => {
  it("skips a RESUME title and takes the name under it", () => {
    const r = parse("RESUME\nPriya Nair\npriya.nair@gmail.com | 9876543210\n\nSkills\nPython");
    expect(r.name).toBe("Priya Nair");
    expect(r.confidence.name).toBe("high");
  });

  it("does not take a job title, a college or a section heading", () => {
    const r = parse(
      "Software Engineer\nVellore Institute of Technology\nWork Experience\nab12@gmail.com\n\nSkills\nJava",
    );
    expect(r.name).toBe("");
    expect(r.confidence.name).toBe("none");
  });

  it("splits 'Name - Title' and drops honorifics and degrees", () => {
    expect(parse("Kabir Malhotra – Backend Developer\nkabir.m@gmail.com").name).toBe(
      "Kabir Malhotra",
    );
    expect(parse("Dr. Anjali Mehta\nanjali.mehta@gmail.com").name).toBe("Anjali Mehta");
    expect(parse("Rahul Kumar Sharma, B.Tech\nrks@gmail.com").name).toBe("Rahul Kumar Sharma");
  });

  it("reads a labelled name further down", () => {
    const r = parse("CURRICULUM VITAE\nSoftware Engineer\nPERSONAL DETAILS\nName: Pranav Joshi");
    expect(r.name).toBe("Pranav Joshi");
    expect(r.confidence.name).toBe("high");
  });

  it("joins a letter-spaced name and title-cases capitals", () => {
    expect(parse("I S H I T A   V E R M A\nishita.v@gmail.com").name).toBe("Ishita Verma");
    expect(parse("ARNAV SINGH\narnav.singh.dev@gmail.com").name).toBe("Arnav Singh");
  });
});

describe("links", () => {
  it("finds LinkedIn and GitHub with or without https", () => {
    const r = parse(
      "Meera Iyer\nmeera@gmail.com\nlinkedin.com/in/meera-iyer | https://www.github.com/meeraiyer/\n\nSkills\nGo",
    );
    expect(r.linkedin).toBe("https://linkedin.com/in/meera-iyer");
    expect(r.github).toBe("https://github.com/meeraiyer");
    expect(r.confidence.linkedin).toBe("high");
    expect(r.confidence.github).toBe("high");
  });

  it("takes the person's profile, not a repository of someone else", () => {
    const r = parse(
      "Arnav Singh\narnav@gmail.com\n\nProjects\nForked: https://github.com/facebook/react\nTaskFlow: https://github.com/arnavsingh/taskflow",
    );
    expect(r.github).toBe("https://github.com/arnavsingh");
  });

  it("does not use a project link or a GitHub link as the portfolio", () => {
    const r = parse(
      "Neha Rao\nneha@gmail.com | github.com/neharao\n\nProjects\nShopKart – Live site: https://shopkart.vercel.app",
    );
    expect(r.portfolio).toBe("");
    expect(r.github).toBe("https://github.com/neharao");
  });

  it("reads a labelled portfolio", () => {
    const r = parse("Neha Rao\nneha@gmail.com\nPortfolio: neharao.dev\n\nSkills\nFigma");
    expect(r.portfolio).toBe("https://neharao.dev");
  });

  it("builds a LinkedIn link from a labelled handle with medium confidence", () => {
    const r = parse("Neha Rao\nneha@gmail.com\nLinkedIn: neha-rao-21\n\nSkills\nFigma");
    expect(r.linkedin).toBe("https://www.linkedin.com/in/neha-rao-21");
    expect(r.confidence.linkedin).toBe("medium");
  });

  it("leaves links empty when there are none", () => {
    const r = parse("Sneha Patil\nsneha@gmail.com\n\nExperience\nHR Executive | Kalyani Forge");
    expect([r.linkedin, r.github, r.portfolio]).toEqual(["", "", ""]);
  });
});

describe("fields to check", () => {
  const draft = { name: "", linkedinUrl: "", githubUrl: "", portfolioUrl: "" };

  it("lists unsure values that were saved, and nothing else", () => {
    const r = parse("Neha Rao\nneha@gmail.com\nLinkedIn: neha-rao-21\n\nSkills\nFigma");
    expect(fieldsToCheck(r, { ...draft, linkedinUrl: r.linkedin })).toEqual(["linkedin"]);
    // The person's own value was kept, so there is nothing to point at.
    expect(fieldsToCheck(r, { ...draft, linkedinUrl: "https://linkedin.com/in/x" })).toEqual([]);
  });

  it("lists unsure roles only when the profile took the parsed roles", () => {
    const r = parse(
      "Riya Sen\nriya@x.com\nEXPERIENCE\nAnalyst | Zoho | Jan 2020 – Present\nNorth Star\nBlue Ocean",
    );
    expect(fieldsToCheck(r, { ...draft, experiences: r.experiences })).toEqual(["role-1"]);
    expect(fieldsToCheck(r, { ...draft, experiences: [] })).toEqual([]);
  });

  it("asks to check the name, links and every role of a scanned resume", () => {
    const r = fromScan(
      parse(
        "Neha Rao\nneha@gmail.com\ngithub.com/neharao\nEXPERIENCE\nAnalyst | Zoho | Jan 2020 – Present",
      ),
    );
    expect(r.confidence.name).toBe("medium");
    expect(r.confidence.github).toBe("medium");
    expect(r.confidence.linkedin).toBe("none");
    expect(r.rolesToCheck).toEqual([0]);
  });

  it("reads the query parameter safely", () => {
    expect(readCheckParam("github,name,<script>")).toEqual(["name", "github"]);
    expect(readCheckParam("role-0,role-3,role-x,role-12")).toEqual(["role-0", "role-3"]);
    expect(readCheckParam(undefined)).toEqual([]);
    expect(readCheckParam(["linkedin", "portfolio"])).toEqual(["linkedin", "portfolio"]);
  });
});

describe("target roles", () => {
  it("adds roles once, in order, up to five", () => {
    let roles: string[] = [];
    for (const r of ["Data Analyst", "  data   analyst ", "BI Analyst", "", "A", "B", "C", "D"]) {
      roles = addRole(roles, r);
    }
    expect(roles).toEqual(["Data Analyst", "BI Analyst", "A", "B", "C"]);
  });

  it("checks the saved list", () => {
    const ok = profileFormSchema.shape.targetRoles.safeParse(["A", "B", "C", "D", "E"]);
    const tooMany = profileFormSchema.shape.targetRoles.safeParse(["A", "B", "C", "D", "E", "F"]);
    expect(ok.success).toBe(true);
    expect(tooMany.success).toBe(false);
  });
});
