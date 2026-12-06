"""resumes-eduskills (Dec 2026): education and skills layouts behind the "Patna, India /
college name / Majors in CSE / AI Researcher shown as skills, Education empty" report.
Covers: education placed straight after a skills list with no heading of its own (a
sidebar read top to bottom), combined headings ("Education & Certifications"), Pre-
University and board exams, degrees still being pursued, majors written apart from the
degree, education tables, soft skills, React.js vs React and Java vs JavaScript, and a
resume whose skills appear only in its project and work descriptions. k07 is a scan.
Answers follow the app's conventions: a city after an institution is dropped, a
specialisation written on its own line joins the degree ("Bachelor of Design in
Interaction Design"), a degree still being pursued has no end year, and a word that is
also an everyday word ("Go") is a skill only in a skills list. Invented people and
places. Usage: python3 make_eduskills.py OUT_DIR
"""
import json
import os
import random
import shutil
import subprocess
import sys
import tempfile

from docx import Document
from docx.shared import Pt
from PIL import Image, ImageFilter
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


def job(title, company, start="", end="", current=False):
    return {"title": title, "company": company, "start": start, "end": end, "current": current}


def edu(degree, institution, end_year):
    return {"degree": degree, "institution": institution, "endYear": end_year}


def para(d, text, size=11, bold=False):
    r = d.add_paragraph().add_run(text)
    r.font.size = Pt(size)
    r.bold = bold


class Pdf:
    def __init__(self, fname):
        self.c = canvas.Canvas(os.path.join(OUT, fname), pagesize=A4)
        self.h = A4[1]

    def text(self, x, y, s, size=10, font="Helvetica"):
        self.c.setFont(font, size)
        self.c.drawString(x, self.h - y, s)

    def right(self, x, y, s, size=10, font="Helvetica"):
        self.c.setFont(font, size)
        self.c.drawRightString(x, self.h - y, s)

    def save(self):
        self.c.save()


B = "Helvetica-Bold"

# k01: sidebar read top to bottom: contact, skills, then education with no heading of its
# own, then a location line. Main column: headline under the name, experience.
p = Pdf("k01.pdf")
p.text(40, 60, "SKILLS", 10, B)
for i, s in enumerate(["Python", "PyTorch", "Machine Learning", "SQL", "Git"]):
    p.text(40, 76 + i * 13, s, 9)
p.text(40, 150, "B.Tech, Majors in CSE", 9, B)
p.text(40, 163, "IIT Patna", 9)
p.text(40, 176, "2021 – 2025", 9)
p.text(40, 196, "Class XII (Science)", 9, B)
p.text(40, 209, "Mahesh Pre-University College", 9)
p.text(40, 222, "2021", 9)
p.text(40, 250, "Patna, India", 9)
p.text(220, 60, "Aditi Kumari", 22, B)
p.text(220, 80, "AI Researcher", 12)
p.text(220, 96, "aditi.kumari.ai@gmail.com | 9631 445566", 9)
p.text(220, 130, "EXPERIENCE", 11, B)
p.text(220, 148, "Research Intern | IIT Patna AI Lab", 10, B)
p.right(560, 148, "May 2024 – Jul 2024", 9)
p.text(230, 163, "• Trained vision transformers in PyTorch for crop disease detection.", 8)
p.save()
answer("k01.pdf", name="Aditi Kumari", email="aditi.kumari.ai@gmail.com", phone="9631445566", city="Patna",
       targetRole="AI Researcher", skills=["Python", "PyTorch", "Machine Learning", "SQL", "Git"],
       experiences=[job("Research Intern", "IIT Patna AI Lab", "2024-05", "2024-07")],
       education=[edu("B.Tech, Majors in CSE", "IIT Patna", 2025),
                  edu("Class XII (Science)", "Mahesh Pre-University College", 2021)])

# k02: a combined heading, a degree being pursued, board exams with percentages.
d = Document()
para(d, "Rohan Mishra", 18, True)
para(d, "rohan.mishra.dev@gmail.com | 8210 334455 | Ranchi, Jharkhand")
para(d, "Technical Skills", 13, True)
para(d, "Languages: Java, JavaScript, C++, Python")
para(d, "Frameworks: React.js, Node.js, Express")
para(d, "Databases: MySQL, MongoDB")
para(d, "Education & Certifications", 13, True)
para(d, "B.Tech in Computer Science and Engineering, BIT Mesra, 2022 – Present (Pursuing), CGPA 8.6")
para(d, "Class XII (CBSE), DAV Public School, Ranchi, 2022, 91%")
para(d, "AWS Certified Cloud Practitioner, 2024")
para(d, "Soft Skills", 13, True)
para(d, "Communication, Leadership, Teamwork, Problem Solving, Time Management")
d.save(os.path.join(OUT, "k02.docx"))
answer("k02.docx", name="Rohan Mishra", email="rohan.mishra.dev@gmail.com", phone="8210334455", city="Ranchi",
       skills=["Java", "JavaScript", "C++", "Python", "React", "Node.js", "Express", "MySQL", "MongoDB",
               "Communication", "Leadership", "Teamwork", "Problem Solving", "Time Management"],
       education=[edu("B.Tech in Computer Science and Engineering", "BIT Mesra", None),
                  edu("Class XII (CBSE)", "DAV Public School", 2022)])

# k03: education as a table with a header row; skills one per line with a level.
d = Document()
para(d, "Shreya Banerjee", 18, True)
para(d, "Kolkata, West Bengal · shreya.banerjee.da@gmail.com · 9830 551122")
para(d, "Academic Qualifications", 13, True)
t = d.add_table(rows=1, cols=4)
for cell, h in zip(t.rows[0].cells, ["Course", "Institute", "Year", "Score"]):
    cell.text = h
for row in [("M.Sc. Statistics", "University of Calcutta", "2023", "72%"),
            ("B.Sc. (Hons) Mathematics", "St. Xavier's College, Kolkata", "2021", "8.1 CGPA"),
            ("HSC", "South Point High School", "2018", "88%")]:
    for cell, v in zip(t.add_row().cells, row):
        cell.text = v
para(d, "Key Skills", 13, True)
for s in ["R (Advanced)", "Python (Intermediate)", "Tableau", "Excel", "Statistics"]:
    para(d, s)
para(d, "Experience", 13, True)
para(d, "Data Analyst | Mu Sigma | Aug 2023 – Present", 11, True)
para(d, "• Built churn dashboards in Tableau for a telecom client.")
d.save(os.path.join(OUT, "k03.docx"))
answer("k03.docx", name="Shreya Banerjee", email="shreya.banerjee.da@gmail.com", phone="9830551122",
       city="Kolkata", targetRole="Data Analyst", skills=["R", "Python", "Tableau", "Excel", "Statistics"],
       experiences=[job("Data Analyst", "Mu Sigma", "2023-08", "", True)],
       education=[edu("M.Sc. Statistics", "University of Calcutta", 2023),
                  edu("B.Sc. (Hons) Mathematics", "St. Xavier's College", 2021),
                  edu("HSC", "South Point High School", 2018)])

# k04: no skills section; skills come only from work and project descriptions. The
# company and college names must not become skills.
d = Document()
para(d, "Nikhil Rao", 18, True)
para(d, "nikhil.rao@gmail.com | 9008 776655 | Mysuru")
para(d, "Experience", 13, True)
para(d, "Backend Developer | Zoho Corporation | Jun 2022 – Present", 11, True)
para(d, "• Built REST APIs in Go and PostgreSQL for the invoicing product.")
para(d, "• Set up Docker based CI with GitHub Actions.")
para(d, "Projects", 13, True)
para(d, "Library Tracker | 2021", 11, True)
para(d, "• A Django app with SQLite for the college library.")
para(d, "Education", 13, True)
para(d, "B.E. in Information Science, The National Institute of Engineering, Mysuru, 2022")
d.save(os.path.join(OUT, "k04.docx"))
answer("k04.docx", name="Nikhil Rao", email="nikhil.rao@gmail.com", phone="9008776655", city="Mysuru",
       targetRole="Backend Developer",
       skills=["REST APIs", "PostgreSQL", "Docker", "GitHub Actions", "Django", "SQLite"],
       experiences=[job("Backend Developer", "Zoho Corporation", "2022-06", "", True)],
       education=[edu("B.E. in Information Science", "The National Institute of Engineering", 2022)])

# k05: degree, field and dates on separate lines under "Academic Background"; a skills
# list that runs into a languages-known line and a hobbies line with no headings.
p = Pdf("k05.pdf")
p.text(50, 60, "Farah Siddiqui", 20, B)
p.text(50, 78, "farah.siddiqui.ux@gmail.com  |  9899 221100  |  New Delhi  |  behance.net/farahux", 9)
p.text(50, 108, "Academic Background", 12, B)
p.text(50, 126, "Bachelor of Design", 10, B)
p.right(545, 126, "2019 – 2023", 9)
p.text(50, 140, "Specialisation: Interaction Design", 10)
p.text(50, 154, "National Institute of Fashion Technology, Delhi", 10)
p.text(50, 184, "Skills", 12, B)
p.text(50, 202, "Figma, Prototyping, User Research, Adobe XD, Wireframing", 10)
p.text(50, 232, "Experience", 12, B)
p.text(50, 250, "UX Designer | Urban Company", 10, B)
p.right(545, 250, "Jul 2023 – Present", 9)
p.text(60, 265, "• Redesigned the booking flow for home services.", 9)
p.save()
answer("k05.pdf", name="Farah Siddiqui", email="farah.siddiqui.ux@gmail.com", phone="9899221100", city="Delhi",
       portfolio="https://behance.net/farahux", targetRole="UX Designer",
       skills=["Figma", "Prototyping", "User Research", "Adobe XD", "Wireframing"],
       experiences=[job("UX Designer", "Urban Company", "2023-07", "", True)],
       education=[edu("Bachelor of Design in Interaction Design", "National Institute of Fashion Technology", 2023)])

# k06: Education heading letter-spaced, a "Graduation" label style, and a skills line
# with a city and a role mixed in through a "Location" and "Current role" footer.
d = Document()
para(d, "Pranav Kulkarni", 18, True)
para(d, "Cloud Engineer")
para(d, "pranav.k.cloud@gmail.com · 9850 123987")
para(d, "S K I L L S", 13, True)
para(d, "AWS, Terraform, Kubernetes, Linux, Bash")
para(d, "Location: Pune, Maharashtra")
para(d, "E D U C A T I O N", 13, True)
para(d, "Graduation: B.E. (Computer Engineering)")
para(d, "College: Pune Institute of Computer Technology")
para(d, "Year of passing: 2020")
para(d, "W O R K   E X P E R I E N C E", 13, True)
para(d, "Cloud Engineer | Persistent Systems | Jul 2020 – Present", 11, True)
para(d, "• Moved 40 services to EKS with Terraform.")
d.save(os.path.join(OUT, "k06.docx"))
answer("k06.docx", name="Pranav Kulkarni", email="pranav.k.cloud@gmail.com", phone="9850123987", city="Pune",
       targetRole="Cloud Engineer", skills=["AWS", "Terraform", "Kubernetes", "Linux", "Bash"],
       experiences=[job("Cloud Engineer", "Persistent Systems", "2020-07", "", True)],
       education=[edu("B.E. (Computer Engineering)", "Pune Institute of Computer Technology", 2020)])

# k07: a scan of k01.
random.seed(5)
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["pdftoppm", "-r", "200", "-png", os.path.join(OUT, "k01.pdf"), os.path.join(tmp, "p")], check=True)
    pages = []
    for n in sorted(os.listdir(tmp)):
        im = Image.open(os.path.join(tmp, n)).convert("L").rotate(random.uniform(-0.7, 0.7), fillcolor=255)
        im = Image.blend(im, Image.effect_noise(im.size, 18).convert("L"), 0.07).filter(ImageFilter.GaussianBlur(0.4))
        pages.append(im.convert("RGB"))
    pages[0].save(os.path.join(OUT, "k07.pdf"), "PDF", resolution=200, save_all=True, append_images=pages[1:], quality=80)
shutil.copy(os.path.join(OUT, "k01.json"), os.path.join(OUT, "k07.json"))
print("made resumes-eduskills in", OUT)
