import { describe, expect, it } from "vitest";
import { cleanOcrText } from "@/lib/resume/ocr";

describe("cleanOcrText", () => {
  it("fixes the marks OCR gets wrong in scanned resumes", () => {
    expect(cleanOcrText("+ Built a model\n« Shipped it")).toBe("• Built a model\n• Shipped it");
    expect(cleanOcrText("Software Engineer Intern | Chargebee Jan 2023 —- Jun 2023")).toBe(
      "Software Engineer Intern | Chargebee Jan 2023 – Jun 2023",
    );
    expect(cleanOcrText("Machine Learning Intern at Sarvam Al")).toBe(
      "Machine Learning Intern at Sarvam AI",
    );
    expect(cleanOcrText("Karthik lyer")).toBe("Karthik Iyer");
    expect(cleanOcrText("Photoshop, lllustrator, InDesign")).toBe(
      "Photoshop, Illustrator, InDesign",
    );
  });

  it("leaves ordinary words alone", () => {
    expect(cleanOcrText("Senior lead for the team")).toBe("Senior lead for the team");
    expect(cleanOcrText("+91 98765 43210")).toBe("+91 98765 43210");
  });
});
