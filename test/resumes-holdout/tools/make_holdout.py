"""resumes-holdout: made after the Dec 2026 parser fixes and never used to tune them, to
measure the parser on layouts it has not seen. Invented people and companies.

Usage: python3 make_holdout.py OUT_DIR, then python3 scan_holdout.py OUT_DIR for the scans.
"""
import json
import os
import sys

from docx import Document
from docx.enum.text import WD_TAB_ALIGNMENT
from docx.shared import Inches, Pt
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
    p = d.add_paragraph()
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.bold = bold


def tabbed(d, left, right, bold=False):
    p = d.add_paragraph()
    p.paragraph_format.tab_stops.add_tab_stop(Inches(6.5), WD_TAB_ALIGNMENT.RIGHT)
    r = p.add_run(left)
    r.bold = bold
    p.add_run("\t" + right)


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

# h01: labelled fields per role.
d = Document()
para(d, "Sneha Joshi", 18, True)
para(d, "Email: sneha.joshi.hr@gmail.com | Mobile: 98231 45678 | Location: Nashik")
para(d, "Work Experience", 13, True)
para(d, "Organisation: Mahindra & Mahindra Ltd.")
para(d, "Designation: HR Business Partner")
para(d, "Duration: Jan 2021 to Present")
para(d, "Organisation: Bosch India")
para(d, "Designation: HR Executive")
para(d, "Duration: Jun 2018 to Dec 2020")
para(d, "Education", 13, True)
para(d, "MBA (HR), Symbiosis Institute of Business Management, 2018")
para(d, "Skills", 13, True)
para(d, "Talent Acquisition, Payroll, HRMS, Employee Engagement, Excel")
d.save(os.path.join(OUT, "h01.docx"))
answer("h01.docx", name="Sneha Joshi", email="sneha.joshi.hr@gmail.com", phone="9823145678", city="Nashik",
       targetRole="HR Business Partner",
       skills=["Talent Acquisition", "Payroll", "HRMS", "Employee Engagement", "Excel"],
       experiences=[job("HR Business Partner", "Mahindra & Mahindra Ltd.", "2021-01", "", True),
                    job("HR Executive", "Bosch India", "2018-06", "2020-12")],
       education=[edu("MBA (HR)", "Symbiosis Institute of Business Management", 2018)])

# h02: the shape of the reported problem: an organisation, then an event and role, single
# date, description lines in title case.
d = Document()
para(d, "Abhinav Kashyap", 18, True)
para(d, "abhinav.kashyap@gmail.com | 7090 112244 | Bengaluru | github.com/abhinavk")
para(d, "Experience", 13, True)
para(d, "Community 55", 11, True)
para(d, "Rift Hackathon Participant · Feb 2025")
para(d, "Built A Crop Price Alert Bot With Python And Telegram")
para(d, "CybraneX", 11, True)
para(d, "Event Volunteer · Nov 2024")
para(d, "Worked On BLR Hubba Supported By Unboxing Bengaluru")
para(d, "Education", 13, True)
para(d, "BBA in Entrepreneurship, PW Institute of Innovation, 2028")
para(d, "Skills", 13, True)
para(d, "Python, Canva, Notion, Excel")
d.save(os.path.join(OUT, "h02.docx"))
answer("h02.docx", name="Abhinav Kashyap", email="abhinav.kashyap@gmail.com", phone="7090112244",
       city="Bengaluru", github="https://github.com/abhinavk", targetRole="Rift Hackathon Participant",
       skills=["Python", "Canva", "Notion", "Excel"],
       experiences=[job("Rift Hackathon Participant", "Community 55", "2025-02", "2025-02"),
                    job("Event Volunteer", "CybraneX", "2024-11", "2024-11")],
       education=[edu("BBA in Entrepreneurship", "PW Institute of Innovation", 2028)])

# h03: compact dates without spaces, apostrophe years.
p = Pdf("h03.pdf")
p.text(50, 60, "Rahul Verma", 20, B)
p.text(50, 78, "rahul.verma.dev@gmail.com | 9910 223344 | Noida | linkedin.com/in/rahulverma-dev", 9)
p.text(50, 108, "EXPERIENCE", 12, B)
p.text(50, 126, "Full Stack Developer, Paytm", 10, B)
p.right(545, 126, "Aug'21-Present", 9)
p.text(60, 141, "• Built merchant onboarding flows in React and Node.js.", 9)
p.text(50, 166, "Web Developer, Infoedge", 10, B)
p.right(545, 166, "2019-2021", 9)
p.text(60, 181, "• Maintained Naukri recruiter dashboards.", 9)
p.text(50, 211, "EDUCATION", 12, B)
p.text(50, 229, "B.Tech (CSE), Amity University, 2019", 10)
p.text(50, 259, "SKILLS", 12, B)
p.text(50, 277, "React, Node.js, MongoDB, TypeScript, Redux", 10)
p.save()
answer("h03.pdf", name="Rahul Verma", email="rahul.verma.dev@gmail.com", phone="9910223344", city="Noida",
       linkedin="https://linkedin.com/in/rahulverma-dev", targetRole="Full Stack Developer",
       skills=["React", "Node.js", "MongoDB", "TypeScript", "Redux"],
       experiences=[job("Full Stack Developer", "Paytm", "2021-08", "", True),
                    job("Web Developer", "Infoedge", "2019-01", "2021-12")],
       education=[edu("B.Tech (CSE)", "Amity University", 2019)])

# h04: research internship with a season, a freelance role, a teaching role.
d = Document()
para(d, "Lakshmi Priya", 18, True)
para(d, "Coimbatore | lakshmi.priya.r@gmail.com | 9443 556677")
para(d, "Experience", 13, True)
tabbed(d, "Freelance Graphic Designer | Self-employed", "2021 – Present", bold=True)
para(d, "• Designed brand kits for 20 small businesses.")
tabbed(d, "Research Intern, IISc Bangalore", "Summer 2022", bold=True)
para(d, "• Studied crop yield data with R.")
tabbed(d, "Teaching Assistant, PSG College of Technology", "Jul 2020 – Apr 2021", bold=True)
para(d, "• Ran lab sessions for 60 first-year students.")
para(d, "Education", 13, True)
para(d, "M.Sc. Data Science, PSG College of Technology, 2021")
para(d, "Skills", 13, True)
para(d, "Photoshop, Illustrator, R, Python, Figma")
d.save(os.path.join(OUT, "h04.docx"))
answer("h04.docx", name="Lakshmi Priya", email="lakshmi.priya.r@gmail.com", phone="9443556677",
       city="Coimbatore", targetRole="Freelance Graphic Designer",
       skills=["Photoshop", "Illustrator", "R", "Python", "Figma"],
       experiences=[job("Freelance Graphic Designer", "Self-employed", "2021-01", "", True),
                    job("Research Intern", "IISc Bangalore", "2022-05", "2022-07"),
                    job("Teaching Assistant", "PSG College of Technology", "2020-07", "2021-04")],
       education=[edu("M.Sc. Data Science", "PSG College of Technology", 2021)])

# h05: two columns where the left column holds dates and the right holds role text, PDF.
p = Pdf("h05.pdf")
p.text(50, 60, "Manish Tiwari", 20, B)
p.text(50, 78, "Finance Analyst · manish.tiwari.fin@gmail.com · 9555 667788 · Gurugram", 9)
p.text(50, 108, "Professional Experience", 12, B)
p.text(50, 128, "Apr 2022 – Present", 9)
p.text(170, 128, "EY GDS", 10, B)
p.text(170, 142, "Senior Finance Analyst", 10)
p.text(170, 157, "• Built FP&A models in Excel and Power BI.", 9)
p.text(50, 182, "Jul 2019 – Mar 2022", 9)
p.text(170, 182, "American Express", 10, B)
p.text(170, 196, "Finance Analyst", 10)
p.text(170, 211, "• Reconciled card settlement accounts.", 9)
p.text(50, 241, "Education", 12, B)
p.text(50, 259, "2019", 9)
p.text(170, 259, "B.Com (Hons), Shri Ram College of Commerce", 10)
p.text(50, 289, "Skills", 12, B)
p.text(170, 289, "Excel, Power BI, SAP FICO, Financial Modelling, SQL", 10)
p.save()
answer("h05.pdf", name="Manish Tiwari", email="manish.tiwari.fin@gmail.com", phone="9555667788",
       city="Gurugram", targetRole="Finance Analyst",
       skills=["Excel", "Power BI", "SAP FICO", "Financial Modelling", "SQL"],
       experiences=[job("Senior Finance Analyst", "EY GDS", "2022-04", "", True),
                    job("Finance Analyst", "American Express", "2019-07", "2022-03")],
       education=[edu("B.Com (Hons)", "Shri Ram College of Commerce", 2019)])

# h06: a club role and a student fest under "Positions of Responsibility", internship with
# months spelled in full.
d = Document()
para(d, "Tanvi Deshmukh", 18, True)
para(d, "tanvi.deshmukh@coep.ac.in · 8600 778899 · Pune · linkedin.com/in/tanvi-deshmukh")
para(d, "Internships", 13, True)
tabbed(d, "Embedded Systems Intern – Tata Elxsi", "June 2023 – August 2023", bold=True)
para(d, "• Wrote CAN bus drivers in C.")
para(d, "Positions of Responsibility", 13, True)
tabbed(d, "Head, Robotics Club, COEP", "Aug 2022 – May 2023", bold=True)
tabbed(d, "Sponsorship Lead, Mind Spark Fest", "2022", bold=True)
para(d, "Education", 13, True)
para(d, "B.Tech in Electronics and Telecommunication, COEP Technological University, 2024")
para(d, "Skills", 13, True)
para(d, "C, Embedded C, MATLAB, Arduino, PCB Design")
d.save(os.path.join(OUT, "h06.docx"))
answer("h06.docx", name="Tanvi Deshmukh", email="tanvi.deshmukh@coep.ac.in", phone="8600778899", city="Pune",
       linkedin="https://linkedin.com/in/tanvi-deshmukh", targetRole="Embedded Systems Intern",
       skills=["C", "Embedded C", "MATLAB", "Arduino", "PCB Design"],
       experiences=[job("Embedded Systems Intern", "Tata Elxsi", "2023-06", "2023-08"),
                    job("Head", "Robotics Club, COEP", "2022-08", "2023-05"),
                    job("Sponsorship Lead", "Mind Spark Fest", "2022-01", "2022-12")],
       education=[edu("B.Tech in Electronics and Telecommunication", "COEP Technological University", 2024)])

# h07: uppercase company lines, title below with a location, dates on a third line.
p = Pdf("h07.pdf")
p.text(50, 60, "Zoya Khan", 20, B)
p.text(50, 78, "zoya.khan.design@gmail.com  |  9769 334455  |  Mumbai  |  dribbble.com/zoyakhan", 9)
p.text(50, 108, "WORK EXPERIENCE", 12, B)
p.text(50, 128, "OGILVY INDIA", 10, B)
p.text(50, 142, "Art Director, Mumbai", 10)
p.text(50, 156, "March 2021 – Present", 9)
p.text(60, 171, "• Led print and digital campaigns for FMCG clients.", 9)
p.text(50, 196, "LEO BURNETT", 10, B)
p.text(50, 210, "Visualiser, Mumbai", 10)
p.text(50, 224, "January 2018 – February 2021", 9)
p.text(60, 239, "• Made social creatives for telecom brands.", 9)
p.text(50, 269, "EDUCATION", 12, B)
p.text(50, 287, "BFA in Applied Art, Sir J.J. Institute of Applied Art, 2017", 10)
p.text(50, 317, "SKILLS", 12, B)
p.text(50, 335, "Photoshop, Illustrator, InDesign, Art Direction, Typography", 10)
p.save()
answer("h07.pdf", name="Zoya Khan", email="zoya.khan.design@gmail.com", phone="9769334455", city="Mumbai",
       portfolio="https://dribbble.com/zoyakhan", targetRole="Art Director",
       skills=["Photoshop", "Illustrator", "InDesign", "Art Direction", "Typography"],
       experiences=[job("Art Director", "OGILVY INDIA", "2021-03", "", True),
                    job("Visualiser", "LEO BURNETT", "2018-01", "2021-02")],
       education=[edu("BFA in Applied Art", "Sir J.J. Institute of Applied Art", 2017)])

print("made holdout set in", OUT)
