"""A second, held-out set made with different tools (python-docx and reportlab) after the
parser changes, to check the parser was not just tuned to the first set. Invented people."""
import json
import os
import sys

from docx import Document
from docx.shared import Pt
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)


def answer(fname, **kw):
    base = {"name": "", "email": "", "phone": "", "city": "", "linkedin": "", "github": "",
            "portfolio": "", "targetRole": "", "skills": [], "experiences": [], "education": []}
    base.update(kw)
    with open(os.path.join(OUT, fname.rsplit(".", 1)[0] + ".json"), "w") as f:
        json.dump(base, f, indent=1)


def doc(lines, fname):
    d = Document()
    for item in lines:
        if isinstance(item, tuple):
            text, size, bold = item
        else:
            text, size, bold = item, 11, False
        para = d.add_paragraph()
        r = para.add_run(text)
        r.font.size = Pt(size)
        r.bold = bold
    d.save(os.path.join(OUT, fname))


# y01: honorific before the name, emoji icons in the contact line.
doc([("Dr. Anjali Mehta", 20, True), "Data Scientist",
     "📧 anjali.mehta.ds@gmail.com | 📱 +91-98111-22233 | 📍 Gurugram | 🔗 linkedin.com/in/anjalimehta-ds",
     ("EXPERIENCE", 13, True), ("Data Scientist | Quantix Analytics | Jan 2021 – Present", 11, True),
     "• Built churn models in Python and scikit-learn.",
     ("EDUCATION", 13, True), "PhD in Statistics, IIT Delhi, 2020",
     ("SKILLS", 13, True), "Python, SQL, Machine Learning, TensorFlow, Tableau"], "y01.docx")
answer("y01.docx", name="Anjali Mehta", email="anjali.mehta.ds@gmail.com", phone="9811122233", city="Gurugram",
       linkedin="https://linkedin.com/in/anjalimehta-ds", targetRole="Data Scientist",
       skills=["Python", "SQL", "Machine Learning", "TensorFlow", "Tableau"],
       experiences=[{"title": "Data Scientist", "company": "Quantix Analytics", "start": "2021-01", "end": "", "current": True}],
       education=[{"degree": "PhD in Statistics", "institution": "IIT Delhi", "endYear": 2020}])

# y02: a degree written after the name, an email that doesn't match the name.
doc([("Rahul Kumar Sharma, B.Tech", 18, True), "Lucknow, Uttar Pradesh · rks.work2020@gmail.com · 9935012345",
     "GitHub: github.com/rks-builds",
     ("PROJECTS", 13, True), "TaskFlow – a Kanban board in React. github.com/rks-builds/taskflow",
     ("EDUCATION", 13, True), "B.Tech in Computer Science, AKTU, 2024, 7.9 CGPA",
     ("SKILLS", 13, True), "React, JavaScript, Node.js, MongoDB"], "y02.docx")
answer("y02.docx", name="Rahul Kumar Sharma", email="rks.work2020@gmail.com", phone="9935012345", city="Lucknow",
       github="https://github.com/rks-builds", skills=["React", "JavaScript", "Node.js", "MongoDB"],
       education=[{"degree": "B.Tech in Computer Science", "institution": "AKTU", "endYear": 2024}])

# y03: "CURRICULUM VITAE" title, then a job title line, then the name only in a labelled line.
doc([("CURRICULUM VITAE", 16, True), "Software Engineer",
     ("PERSONAL DETAILS", 13, True), "Name: Pranav Joshi", "Email: pranav.j.dev@gmail.com", "Mobile: 9890012345",
     "Address: Nashik, Maharashtra",
     ("EXPERIENCE", 13, True), ("Software Engineer | Sahyadri Softech | Jul 2022 – Present", 11, True),
     "• Built billing modules in Java.",
     ("EDUCATION", 13, True), "B.E. Computer, Pune University, 2022",
     ("SKILLS", 13, True), "Java, Spring Boot, MySQL, Git"], "y03.docx")
answer("y03.docx", name="Pranav Joshi", email="pranav.j.dev@gmail.com", phone="9890012345", city="Nashik",
       targetRole="Software Engineer", skills=["Java", "Spring Boot", "MySQL", "Git"],
       experiences=[{"title": "Software Engineer", "company": "Sahyadri Softech", "start": "2022-07", "end": "", "current": True}],
       education=[{"degree": "B.E. Computer", "institution": "Pune University", "endYear": 2022}])

# y04: a real two-column PDF (sidebar drawn first), name large at the top right.
c = canvas.Canvas(os.path.join(OUT, "y04.pdf"), pagesize=A4)
W, H = A4
y = H - 60
c.setFont("Helvetica-Bold", 10)
for t in ["CONTACT", "neha.kapoor.pm@gmail.com", "+91 99100 54321", "New Delhi", "", "LINKS",
          "linkedin.com/in/neha-kapoor-pm", "github.com/nehak-pm", "", "SKILLS", "Product Strategy", "SQL", "Jira",
          "Figma", "A/B Testing"]:
    c.setFont("Helvetica-Bold" if t.isupper() else "Helvetica", 10)
    c.drawString(40, y, t)
    y -= 16
y = H - 70
c.setFont("Helvetica-Bold", 24)
c.drawString(230, y, "Neha Kapoor")
y -= 24
c.setFont("Helvetica", 12)
c.drawString(230, y, "Product Manager")
y -= 30
for t in ["EXPERIENCE", "Product Manager | Swiftcart | Apr 2022 – Present",
          "• Led checkout redesign, lifting conversion 9%.", "Associate Product Manager | Paylite | Jul 2020 – Mar 2022",
          "• Shipped UPI autopay for 2 lakh users.", "", "EDUCATION", "MBA, IIM Indore, 2020", "B.Tech, DTU, 2018"]:
    c.setFont("Helvetica-Bold" if t.isupper() else "Helvetica", 10)
    c.drawString(230, y, t)
    y -= 16
c.save()
answer("y04.pdf", name="Neha Kapoor", email="neha.kapoor.pm@gmail.com", phone="9910054321", city="Delhi",
       linkedin="https://linkedin.com/in/neha-kapoor-pm", github="https://github.com/nehak-pm",
       targetRole="Product Manager", skills=["SQL", "Jira", "Figma"],
       experiences=[{"title": "Product Manager", "company": "Swiftcart", "start": "2022-04", "end": "", "current": True},
                    {"title": "Associate Product Manager", "company": "Paylite", "start": "2020-07", "end": "2022-03", "current": False}],
       education=[{"degree": "MBA", "institution": "IIM Indore", "endYear": 2020},
                  {"degree": "B.Tech", "institution": "DTU", "endYear": 2018}])

# y05: GitHub only as the person's own repositories inside Projects; no profile link.
doc([("ARNAV SINGH", 18, True), "arnav.singh.dev@gmail.com | 9026012345 | Prayagraj",
     ("PROJECTS", 13, True), "TaskFlow — Kanban app (React, Firebase): https://github.com/arnavsingh/taskflow",
     "WeatherNow — PWA (Next.js): https://github.com/arnavsingh/weathernow",
     "Forked: https://github.com/facebook/react (docs fixes)",
     ("EDUCATION", 13, True), "BCA, Allahabad University, 2025",
     ("SKILLS", 13, True), "React, Next.js, Firebase, JavaScript"], "y05.docx")
answer("y05.docx", name="Arnav Singh", email="arnav.singh.dev@gmail.com", phone="9026012345", city="Prayagraj",
       github="https://github.com/arnavsingh", skills=["React", "Next.js", "Firebase", "JavaScript"],
       education=[{"degree": "BCA", "institution": "Allahabad University", "endYear": 2025}])

# y06: no LinkedIn or GitHub anywhere; a company website in experience must not become the portfolio.
doc([("Sneha Patil", 18, True), "HR Executive · Pune · sneha.patil.hr@gmail.com · 9763012345",
     ("WORK HISTORY", 13, True), ("HR Executive | Kalyani Forge (www.kalyaniforge.co.in) | Aug 2021 – Present", 11, True),
     "• Ran campus hiring for 120 trainees.",
     ("EDUCATION", 13, True), "MBA in HR, Symbiosis, 2021",
     ("SKILLS", 13, True), "Recruitment, Payroll, Excel, Communication"], "y06.docx")
answer("y06.docx", name="Sneha Patil", email="sneha.patil.hr@gmail.com", phone="9763012345", city="Pune",
       targetRole="HR Executive", skills=["Payroll", "Excel"],
       experiences=[{"title": "HR Executive", "company": "Kalyani Forge", "start": "2021-08", "end": "", "current": True}],
       education=[{"degree": "MBA in HR", "institution": "Symbiosis", "endYear": 2021}])
print("ok")
