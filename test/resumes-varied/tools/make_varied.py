"""A third test set (resumes-varied), made after the student-resume complaint of Dec 2026.
It covers layouts the first two sets lack: hackathon, community and volunteer roles,
single dates ("March 2024"), year-only and season dates, undated roles, title-first and
company-first entries, timeline and table layouts, unusual headings, projects that must
not become jobs, and scanned copies for OCR (made by scan_copies.sh from four of these).
Every person, company and link here is invented. Skills and cities in the answers use the
names the app standardises to ("Delhi" for New Delhi, "Illustrator" for Adobe Illustrator).

Usage: python3 make_varied.py OUT_DIR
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


# ---------- DOCX helpers ----------

def new_doc():
    d = Document()
    for s in d.sections:
        s.left_margin = s.right_margin = Inches(0.7)
    return d


def para(d, text, size=11, bold=False, italic=False):
    p = d.add_paragraph()
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.bold = bold
    r.italic = italic
    return p


def tabbed(d, left, right, size=11, bold=False):
    """Left text with the right text pushed to the right margin by a tab stop."""
    p = d.add_paragraph()
    p.paragraph_format.tab_stops.add_tab_stop(Inches(7.0), WD_TAB_ALIGNMENT.RIGHT)
    r = p.add_run(left)
    r.font.size = Pt(size)
    r.bold = bold
    r2 = p.add_run("\t" + right)
    r2.font.size = Pt(size)
    return p


def bullet(d, text):
    return d.add_paragraph(text, style="List Bullet")


# ---------- PDF helpers ----------

class Pdf:
    def __init__(self, fname):
        self.c = canvas.Canvas(os.path.join(OUT, fname), pagesize=A4)
        self.w, self.h = A4

    def text(self, x, y, s, size=10, font="Helvetica"):
        self.c.setFont(font, size)
        self.c.drawString(x, self.h - y, s)

    def right(self, x, y, s, size=10, font="Helvetica"):
        self.c.setFont(font, size)
        self.c.drawRightString(x, self.h - y, s)

    def link(self, x, y, w, url, size=10):
        self.c.linkURL(url, (x, self.h - y - 2, x + w, self.h - y + size), relative=0)

    def save(self):
        self.c.save()


B = "Helvetica-Bold"
I = "Helvetica-Oblique"

# v01: student resume. Experience holds a community role, a hackathon with a single date,
# and an undated volunteer role whose description is a capitalised sentence.
d = new_doc()
para(d, "Ritika Sharan", 20, True)
para(d, "ritika.sharan03@gmail.com | +91 98450 11223 | Bengaluru | linkedin.com/in/ritika-sharan")
para(d, "EXPERIENCE", 13, True)
para(d, "GDG on Campus BMSCE", 11, True)
para(d, "Design Lead · Aug 2023 – Jun 2024")
bullet(d, "Led a team of 6 designers for campus events and workshops.")
para(d, "Hack4Bengaluru", 11, True)
para(d, "Finalist · March 2024")
para(d, "Worked On Namma Metro Crowd Predictor Built With Python And Flask")
para(d, "Unboxing Bengaluru", 11, True)
para(d, "Volunteer")
para(d, "Supported BLR Hubba Across Three Venues With The Events Team")
para(d, "EDUCATION", 13, True)
para(d, "B.E. in Information Science, BMS College of Engineering, 2025, CGPA 8.4")
para(d, "SKILLS", 13, True)
para(d, "Figma, Python, Flask, HTML, CSS")
d.save(os.path.join(OUT, "v01.docx"))
answer("v01.docx", name="Ritika Sharan", email="ritika.sharan03@gmail.com", phone="9845011223",
       city="Bengaluru", linkedin="https://linkedin.com/in/ritika-sharan", targetRole="Design Lead",
       skills=["Figma", "Python", "Flask", "HTML", "CSS"],
       experiences=[job("Design Lead", "GDG on Campus BMSCE", "2023-08", "2024-06"),
                    job("Finalist", "Hack4Bengaluru", "2024-03", "2024-03"),
                    job("Volunteer", "Unboxing Bengaluru")],
       education=[edu("B.E. in Information Science", "BMS College of Engineering", 2025)])

# v02: two-column PDF. Sidebar on the left (contact, skills, education); main column has
# company with dates pushed right, title in italics below.
p = Pdf("v02.pdf")
p.text(40, 60, "Karthik Iyer", 22, B)
p.text(40, 80, "Backend Engineer", 12)
p.text(40, 115, "CONTACT", 10, B)
p.text(40, 130, "karthik.iyer.dev@outlook.com", 8)
p.text(40, 143, "+91 90030 44556", 8)
p.text(40, 156, "Chennai, Tamil Nadu", 8)
p.text(40, 169, "github.com/karthik-iyer", 8)
p.link(40, 169, 110, "https://github.com/karthik-iyer", 8)
p.text(40, 200, "SKILLS", 10, B)
for i, s in enumerate(["Java", "Spring Boot", "PostgreSQL", "Kafka", "Docker", "AWS"]):
    p.text(40, 215 + i * 13, s, 8)
p.text(40, 310, "EDUCATION", 10, B)
p.text(40, 325, "B.Tech, Computer Science", 8)
p.text(40, 338, "Anna University", 8)
p.text(40, 351, "2018", 8)
p.text(200, 115, "WORK EXPERIENCE", 11, B)
p.text(200, 135, "Freshworks", 10, B)
p.right(555, 135, "Jan '22 – Present", 9)
p.text(200, 149, "Senior Backend Engineer", 10, I)
p.text(200, 165, "• Moved billing events to Kafka, cutting retries by 40%.", 9)
p.text(200, 195, "Zoho Corporation", 10, B)
p.right(555, 195, "06/2019 – 12/2021", 9)
p.text(200, 209, "Backend Engineer", 10, I)
p.text(200, 225, "• Built Spring Boot services for the CRM import pipeline.", 9)
p.text(200, 255, "Tata Consultancy Services", 10, B)
p.right(555, 255, "Jul 2018 – May 2019", 9)
p.text(200, 269, "Assistant System Engineer", 10, I)
p.text(200, 285, "• Maintained PostgreSQL reports for a banking client.", 9)
p.save()
answer("v02.pdf", name="Karthik Iyer", email="karthik.iyer.dev@outlook.com", phone="9003044556",
       city="Chennai", github="https://github.com/karthik-iyer", targetRole="Backend Engineer",
       skills=["Java", "Spring Boot", "PostgreSQL", "Kafka", "Docker", "AWS"],
       experiences=[job("Senior Backend Engineer", "Freshworks", "2022-01", "", True),
                    job("Backend Engineer", "Zoho Corporation", "2019-06", "2021-12"),
                    job("Assistant System Engineer", "Tata Consultancy Services", "2018-07", "2019-05")],
       education=[edu("B.Tech, Computer Science", "Anna University", 2018)])

# v03: Word tables for experience and education.
d = new_doc()
para(d, "Neha Kulkarni", 18, True)
para(d, "Pune · neha.kulkarni.qa@gmail.com · 9822033445")
para(d, "Work History", 13, True)
t = d.add_table(rows=1, cols=3)
for cell, h in zip(t.rows[0].cells, ["Company", "Role", "Duration"]):
    cell.text = h
for row in [("Persistent Systems", "QA Lead", "Apr 2021 – Present"),
            ("Infosys Limited", "Test Engineer", "Aug 2017 – Mar 2021")]:
    cells = t.add_row().cells
    for cell, v in zip(cells, row):
        cell.text = v
para(d, "Education", 13, True)
t = d.add_table(rows=1, cols=3)
for cell, h in zip(t.rows[0].cells, ["Degree", "Institute", "Year"]):
    cell.text = h
cells = t.add_row().cells
for cell, v in zip(cells, ["BCA", "Symbiosis Institute of Computer Studies", "2017"]):
    cell.text = v
para(d, "Skills", 13, True)
para(d, "Selenium, Java, TestNG, JIRA, Postman, SQL")
d.save(os.path.join(OUT, "v03.docx"))
answer("v03.docx", name="Neha Kulkarni", email="neha.kulkarni.qa@gmail.com", phone="9822033445",
       city="Pune", targetRole="QA Lead", skills=["Selenium", "Java", "TestNG", "JIRA", "Postman", "SQL"],
       experiences=[job("QA Lead", "Persistent Systems", "2021-04", "", True),
                    job("Test Engineer", "Infosys Limited", "2017-08", "2021-03")],
       education=[edu("BCA", "Symbiosis Institute of Computer Studies", 2017)])

# v04: single-column PDF, "Title at Company" with dates in brackets, Internships heading.
p = Pdf("v04.pdf")
p.text(50, 60, "Aditya Rao", 20, B)
p.text(50, 80, "aditya.rao@iitb.ac.in  |  +91 7022 334455  |  Mumbai", 9)
p.text(50, 93, "linkedin.com/in/aditya-rao-iitb  |  github.com/adirao", 9)
p.link(50, 93, 150, "https://linkedin.com/in/aditya-rao-iitb", 9)
p.link(225, 93, 90, "https://github.com/adirao", 9)
p.text(50, 125, "INTERNSHIPS", 12, B)
p.text(50, 143, "Machine Learning Intern at Sarvam AI (May 2024 – Jul 2024)", 10, B)
p.text(60, 158, "• Fine-tuned speech models for Indian languages using PyTorch.", 9)
p.text(50, 180, "Data Science Intern at Meesho (Dec 2023 – Jan 2024)", 10, B)
p.text(60, 195, "• Built a returns-risk model with XGBoost and SQL.", 9)
p.text(50, 225, "PROJECTS", 12, B)
p.text(50, 243, "Hindi OCR Benchmark  |  Python, PyTorch  |  2023", 10, B)
p.text(60, 258, "• Compared three OCR engines on 5,000 scanned pages.", 9)
p.text(50, 288, "EDUCATION", 12, B)
p.text(50, 306, "B.Tech in Electrical Engineering, IIT Bombay", 10)
p.right(545, 306, "2021 – 2025", 10)
p.text(50, 336, "SKILLS", 12, B)
p.text(50, 354, "Python, PyTorch, XGBoost, SQL, Pandas", 10)
p.save()
answer("v04.pdf", name="Aditya Rao", email="aditya.rao@iitb.ac.in", phone="7022334455", city="Mumbai",
       linkedin="https://linkedin.com/in/aditya-rao-iitb", github="https://github.com/adirao",
       targetRole="Machine Learning Intern", skills=["Python", "PyTorch", "XGBoost", "SQL", "Pandas"],
       experiences=[job("Machine Learning Intern", "Sarvam AI", "2024-05", "2024-07"),
                    job("Data Science Intern", "Meesho", "2023-12", "2024-01")],
       education=[edu("B.Tech in Electrical Engineering", "IIT Bombay", 2025)])

# v05: season and year-only dates, Positions of Responsibility, projects kept apart.
d = new_doc()
para(d, "Sanjana Pillai", 18, True)
para(d, "Kochi, Kerala | sanjana.pillai.mkt@gmail.com | 8089 556 677")
para(d, "Professional Experience", 13, True)
tabbed(d, "Marketing Intern, Nykaa", "Summer 2023", bold=True)
bullet(d, "Planned influencer campaigns for the beauty category.")
tabbed(d, "Content Writer, YourStory", "2022 – 2023", bold=True)
bullet(d, "Wrote 40 founder profiles for the startup section.")
para(d, "Positions of Responsibility", 13, True)
tabbed(d, "Secretary, Entrepreneurship Cell, CUSAT", "Jul 2022 – Jun 2023", bold=True)
bullet(d, "Ran a 12-team pitch day with three angel investors.")
para(d, "Projects", 13, True)
tabbed(d, "Brand Audit of Milma", "2023", bold=True)
bullet(d, "Survey of 300 buyers on packaging recall.")
para(d, "Education", 13, True)
tabbed(d, "MBA in Marketing, CUSAT", "2024")
tabbed(d, "B.Com, St. Teresa's College", "2021")
para(d, "Skills", 13, True)
para(d, "Google Analytics, Canva, SEO, Excel, Copywriting")
d.save(os.path.join(OUT, "v05.docx"))
answer("v05.docx", name="Sanjana Pillai", email="sanjana.pillai.mkt@gmail.com", phone="8089556677",
       city="Kochi", targetRole="Marketing Intern",
       skills=["Google Analytics", "Canva", "SEO", "Excel", "Copywriting"],
       experiences=[job("Marketing Intern", "Nykaa", "2023-05", "2023-07"),
                    job("Content Writer", "YourStory", "2022-01", "2023-12"),
                    job("Secretary", "Entrepreneurship Cell, CUSAT", "2022-07", "2023-06")],
       education=[edu("MBA in Marketing", "CUSAT", 2024),
                  edu("B.Com", "St. Teresa's College", 2021)])

# v06: dates on their own line before the title (LaTeX style), title and company together.
p = Pdf("v06.pdf")
p.text(50, 60, "Farhan Qureshi", 20, B)
p.text(50, 78, "Hyderabad  ·  farhan.q@protonmail.com  ·  +91 99490 12121", 9)
p.text(50, 108, "Experience", 13, B)
p.text(50, 126, "Mar 2021 – Present", 9, I)
p.text(50, 140, "Senior Analyst, Deloitte", 10, B)
p.text(60, 155, "• Built Power BI dashboards for a retail audit client.", 9)
p.text(50, 178, "Jun 2018 – Feb 2021", 9, I)
p.text(50, 192, "Business Analyst, Genpact", 10, B)
p.text(60, 207, "• Automated monthly variance reports with Python.", 9)
p.text(50, 238, "Education", 13, B)
p.text(50, 256, "2018", 9, I)
p.text(50, 270, "B.Sc. Statistics, Osmania University", 10, B)
p.text(50, 300, "Skills", 13, B)
p.text(50, 318, "Power BI, Python, SQL, Excel, Tableau", 10)
p.save()
answer("v06.pdf", name="Farhan Qureshi", email="farhan.q@protonmail.com", phone="9949012121",
       city="Hyderabad", targetRole="Senior Analyst",
       skills=["Power BI", "Python", "SQL", "Excel", "Tableau"],
       experiences=[job("Senior Analyst", "Deloitte", "2021-03", "", True),
                    job("Business Analyst", "Genpact", "2018-06", "2021-02")],
       education=[edu("B.Sc. Statistics", "Osmania University", 2018)])

# v07: unusual headings.
d = new_doc()
para(d, "Meghna Bose", 18, True)
para(d, "Product Designer")
para(d, "Kolkata | meghna.bose.design@gmail.com | 9830 778899 | behance.net/meghnabose")
para(d, "Where I've Worked", 13, True)
tabbed(d, "Product Designer — Razorpay", "Feb 2022 – Present", bold=True)
bullet(d, "Redesigned the payment links flow, lifting completion by 9%.")
tabbed(d, "UI Designer — Pixelbay Studio", "Jul 2020 – Jan 2022", bold=True)
bullet(d, "Shipped 14 marketing sites for D2C brands.")
para(d, "What I Studied", 13, True)
para(d, "B.Des in Communication Design, NID Ahmedabad, 2020")
para(d, "Toolbox", 13, True)
para(d, "Figma, Framer, Adobe Illustrator, Prototyping, User Research")
d.save(os.path.join(OUT, "v07.docx"))
answer("v07.docx", name="Meghna Bose", email="meghna.bose.design@gmail.com", phone="9830778899",
       city="Kolkata", portfolio="https://behance.net/meghnabose", targetRole="Product Designer",
       skills=["Figma", "Framer", "Illustrator", "Prototyping", "User Research"],
       experiences=[job("Product Designer", "Razorpay", "2022-02", "", True),
                    job("UI Designer", "Pixelbay Studio", "2020-07", "2022-01")],
       education=[edu("B.Des in Communication Design", "NID Ahmedabad", 2020)])

# v08: company first on one line, title and dates on the next, "till date".
p = Pdf("v08.pdf")
p.text(50, 60, "VIKRAM SINGH RATHORE", 18, B)
p.text(50, 78, "Jaipur, Rajasthan | vikram.rathore.ops@gmail.com | 94140 66778", 9)
p.text(50, 108, "PROFESSIONAL EXPERIENCE", 12, B)
p.text(50, 128, "Amazon India", 11, B)
p.text(50, 142, "Operations Manager | Apr 2020 – Till Date", 10)
p.text(60, 157, "• Ran a 400-person sort centre with 99.2% on-time dispatch.", 9)
p.text(50, 182, "Delhivery Pvt Ltd", 11, B)
p.text(50, 196, "Hub Supervisor | Jan 2017 – Mar 2020", 10)
p.text(60, 211, "• Cut line-haul delays by re-planning truck slots.", 9)
p.text(50, 240, "EDUCATION", 12, B)
p.text(50, 258, "MBA in Operations, University of Rajasthan, 2016", 10)
p.text(50, 288, "SKILLS", 12, B)
p.text(50, 306, "Supply Chain Management, Excel, SAP, Lean Six Sigma, Team Management", 10)
p.save()
answer("v08.pdf", name="Vikram Singh Rathore", email="vikram.rathore.ops@gmail.com", phone="9414066778",
       city="Jaipur", targetRole="Operations Manager",
       skills=["Supply Chain", "Excel", "SAP", "Lean Six Sigma", "Team Management"],
       experiences=[job("Operations Manager", "Amazon India", "2020-04", "", True),
                    job("Hub Supervisor", "Delhivery Pvt Ltd", "2017-01", "2020-03")],
       education=[edu("MBA in Operations", "University of Rajasthan", 2016)])

# v09: two roles at one company (a promotion), the company written once.
d = new_doc()
para(d, "Arjun Menon", 18, True)
para(d, "arjun.menon.pm@gmail.com · 98860 12345 · Bengaluru · linkedin.com/in/arjunmenonpm")
para(d, "Experience", 13, True)
para(d, "Swiggy", 12, True)
tabbed(d, "Senior Product Manager", "Apr 2023 – Present", bold=True)
bullet(d, "Own the Instamart search and discovery roadmap.")
tabbed(d, "Product Manager", "Jun 2021 – Mar 2023", bold=True)
bullet(d, "Launched scheduled deliveries in 12 cities.")
para(d, "Flipkart", 12, True)
tabbed(d, "Associate Product Manager", "Jul 2019 – May 2021", bold=True)
bullet(d, "Ran A/B tests on the cart page.")
para(d, "Education", 13, True)
para(d, "MBA, IIM Kozhikode, 2019")
para(d, "B.Tech in Mechanical Engineering, NIT Calicut, 2016")
para(d, "Skills", 13, True)
para(d, "Product Strategy, SQL, A/B Testing, Mixpanel, Roadmapping")
d.save(os.path.join(OUT, "v09.docx"))
answer("v09.docx", name="Arjun Menon", email="arjun.menon.pm@gmail.com", phone="9886012345",
       city="Bengaluru", linkedin="https://linkedin.com/in/arjunmenonpm",
       targetRole="Senior Product Manager",
       skills=["Product Strategy", "SQL", "A/B Testing", "Mixpanel", "Roadmapping"],
       experiences=[job("Senior Product Manager", "Swiggy", "2023-04", "", True),
                    job("Product Manager", "Swiggy", "2021-06", "2023-03"),
                    job("Associate Product Manager", "Flipkart", "2019-07", "2021-05")],
       education=[edu("MBA", "IIM Kozhikode", 2019),
                  edu("B.Tech in Mechanical Engineering", "NIT Calicut", 2016)])

# v10: company and city with dates right, title below, descriptions as capitalised lines
# without bullets, links only in the footer.
p = Pdf("v10.pdf")
p.text(50, 60, "Pooja Desai", 20, B)
p.text(50, 78, "Growth Marketer", 11)
p.text(50, 92, "pooja.desai.growth@gmail.com  ·  98200 34567  ·  Mumbai", 9)
p.text(50, 122, "EXPERIENCE", 12, B)
p.text(50, 140, "CRED, Bengaluru", 10, B)
p.right(545, 140, "Sep 2022 – Present", 9)
p.text(50, 154, "Growth Marketing Manager", 10, I)
p.text(50, 169, "Owned The Referral Funnel For Credit Card Bill Payments", 9)
p.text(50, 194, "Unacademy, Bengaluru", 10, B)
p.right(545, 194, "Mar 2020 – Aug 2022", 9)
p.text(50, 208, "Performance Marketing Executive", 10, I)
p.text(50, 223, "Managed Google Ads Budgets For Test Prep Categories", 9)
p.text(50, 253, "EDUCATION", 12, B)
p.text(50, 271, "BMS, Narsee Monjee College of Commerce and Economics", 10)
p.right(545, 271, "2019", 9)
p.text(50, 301, "SKILLS", 12, B)
p.text(50, 319, "Google Ads, Meta Ads, SQL, Mixpanel, Copywriting", 10)
p.text(50, 800, "linkedin.com/in/poojadesai-growth", 8)
p.link(50, 800, 140, "https://linkedin.com/in/poojadesai-growth", 8)
p.save()
answer("v10.pdf", name="Pooja Desai", email="pooja.desai.growth@gmail.com", phone="9820034567",
       city="Mumbai", linkedin="https://linkedin.com/in/poojadesai-growth", targetRole="Growth Marketer",
       skills=["Google Ads", "Meta Ads", "SQL", "Mixpanel", "Copywriting"],
       experiences=[job("Growth Marketing Manager", "CRED", "2022-09", "", True),
                    job("Performance Marketing Executive", "Unacademy", "2020-03", "2022-08")],
       education=[edu("BMS", "Narsee Monjee College of Commerce and Economics", 2019)])

# v11: fresher with projects and certifications only; nothing should become a job.
d = new_doc()
para(d, "Imran Shaikh", 18, True)
para(d, "imran.shaikh.dev@gmail.com | 7738 221100 | Nagpur | github.com/imranshaikh-dev")
para(d, "Projects", 13, True)
tabbed(d, "CampusCart – Second-hand Marketplace", "Jan 2024 – Apr 2024", bold=True)
bullet(d, "Built with React, Node.js and MongoDB; 300 student users.")
tabbed(d, "Expense Splitter App", "2023", bold=True)
bullet(d, "Flutter app with Firebase sync.")
para(d, "Certifications", 13, True)
para(d, "AWS Certified Cloud Practitioner – Amazon Web Services – Oct 2023")
para(d, "Education", 13, True)
para(d, "B.E. in Computer Engineering, RTMNU, 2024, 7.6 CGPA")
para(d, "Skills", 13, True)
para(d, "React, Node.js, MongoDB, Flutter, Firebase, AWS")
d.save(os.path.join(OUT, "v11.docx"))
answer("v11.docx", name="Imran Shaikh", email="imran.shaikh.dev@gmail.com", phone="7738221100",
       city="Nagpur", github="https://github.com/imranshaikh-dev",
       skills=["React", "Node.js", "MongoDB", "Flutter", "Firebase", "AWS"],
       education=[edu("B.E. in Computer Engineering", "RTMNU", 2024)])

# v12: title with a bracket, "Ongoing" and "Currently" end words.
p = Pdf("v12.pdf")
p.text(50, 60, "Divya Narayanan", 20, B)
p.text(50, 78, "divya.n@gmail.com | +91-98400-77881 | Chennai | github.com/divyan", 9)
p.link(330, 78, 80, "https://github.com/divyan", 9)
p.text(50, 108, "WORK EXPERIENCE", 12, B)
p.text(50, 126, "Software Engineer (Backend) | PhonePe", 10, B)
p.right(545, 126, "Aug 2023 – Ongoing", 9)
p.text(60, 141, "• Wrote Go services for UPI mandate retries.", 9)
p.text(50, 166, "Software Engineer Intern | Chargebee", 10, B)
p.right(545, 166, "Jan 2023 – Jun 2023", 9)
p.text(60, 181, "• Added webhook replay to the billing dashboard.", 9)
p.text(50, 211, "EDUCATION", 12, B)
p.text(50, 229, "B.Tech in Information Technology, SSN College of Engineering, 2023", 10)
p.text(50, 259, "SKILLS", 12, B)
p.text(50, 277, "Go, Python, PostgreSQL, Redis, Kubernetes", 10)
p.save()
answer("v12.pdf", name="Divya Narayanan", email="divya.n@gmail.com", phone="9840077881", city="Chennai",
       github="https://github.com/divyan", targetRole="Software Engineer (Backend)",
       skills=["Go", "Python", "PostgreSQL", "Redis", "Kubernetes"],
       experiences=[job("Software Engineer (Backend)", "PhonePe", "2023-08", "", True),
                    job("Software Engineer Intern", "Chargebee", "2023-01", "2023-06")],
       education=[edu("B.Tech in Information Technology", "SSN College of Engineering", 2023)])

# v13: non-tech sales resume, company first with an em dash, numeric dates.
d = new_doc()
para(d, "Rohit Agarwal", 18, True)
para(d, "Area Sales Manager")
para(d, "Indore, Madhya Pradesh · rohit.agarwal.sales@gmail.com · 9826 445566")
para(d, "Career History", 13, True)
tabbed(d, "Hindustan Unilever Ltd. — Area Sales Manager", "04/2019 – 03/2024", bold=True)
bullet(d, "Grew rural distribution to 1,200 outlets across 6 districts.")
tabbed(d, "ITC Limited — Sales Officer", "07/2015 – 03/2019", bold=True)
bullet(d, "Managed 45 distributors for the foods division.")
para(d, "Education", 13, True)
para(d, "PGDM in Sales and Marketing, IPS Academy, 2015")
para(d, "Skills", 13, True)
para(d, "Channel Sales, Distribution Management, Negotiation, Excel, CRM")
d.save(os.path.join(OUT, "v13.docx"))
answer("v13.docx", name="Rohit Agarwal", email="rohit.agarwal.sales@gmail.com", phone="9826445566",
       city="Indore", targetRole="Area Sales Manager",
       skills=["Channel Sales", "Distribution Management", "Negotiation", "Excel", "CRM"],
       experiences=[job("Area Sales Manager", "Hindustan Unilever Ltd.", "2019-04", "2024-03"),
                    job("Sales Officer", "ITC Limited", "2015-07", "2019-03")],
       education=[edu("PGDM in Sales and Marketing", "IPS Academy", 2015)])

# v14: timeline layout, dates in a narrow left column, role and company to the right.
p = Pdf("v14.pdf")
p.text(50, 60, "Ananya Ghosh", 20, B)
p.text(50, 78, "Data Analyst  |  ananya.ghosh.da@gmail.com  |  9007 123456  |  Kolkata", 9)
p.text(50, 108, "EXPERIENCE", 12, B)
p.text(50, 128, "2022 – Now", 9)
p.text(150, 128, "Data Analyst", 10, B)
p.text(150, 142, "TCS iON", 10)
p.text(150, 157, "• Built attendance analytics in SQL and Power BI.", 9)
p.text(50, 182, "2020 – 2022", 9)
p.text(150, 182, "Junior Data Analyst", 10, B)
p.text(150, 196, "Mu Sigma", 10)
p.text(150, 211, "• Cleaned retail sales data with Python and Pandas.", 9)
p.text(50, 241, "EDUCATION", 12, B)
p.text(50, 261, "2020", 9)
p.text(150, 261, "M.Sc. in Statistics", 10, B)
p.text(150, 275, "University of Calcutta", 10)
p.text(50, 305, "SKILLS", 12, B)
p.text(150, 305, "SQL, Power BI, Python, Pandas, Excel", 10)
p.save()
answer("v14.pdf", name="Ananya Ghosh", email="ananya.ghosh.da@gmail.com", phone="9007123456",
       city="Kolkata", targetRole="Data Analyst", skills=["SQL", "Power BI", "Python", "Pandas", "Excel"],
       experiences=[job("Data Analyst", "TCS iON", "2022-01", "", True),
                    job("Junior Data Analyst", "Mu Sigma", "2020-01", "2022-12")],
       education=[edu("M.Sc. in Statistics", "University of Calcutta", 2020)])

# v15: separate Hackathons section (not jobs) and Leadership & Volunteering (roles).
d = new_doc()
para(d, "Harsh Vardhan", 18, True)
para(d, "harsh.vardhan.codes@gmail.com | 8800 112233 | New Delhi | github.com/harshvcodes")
para(d, "Experience", 13, True)
tabbed(d, "Frontend Developer Intern | Zeta", "May 2024 – Aug 2024", bold=True)
bullet(d, "Built React components for the card controls screen.")
para(d, "Hackathons", 13, True)
tabbed(d, "Winner, HackCBS 7.0", "Nov 2024", bold=True)
tabbed(d, "Top 10, Smart India Hackathon", "Dec 2023", bold=True)
para(d, "Leadership & Volunteering", 13, True)
tabbed(d, "Tech Lead, Google Developer Student Club, DTU", "Aug 2023 – Jul 2024", bold=True)
bullet(d, "Ran weekly React workshops for 80 students.")
para(d, "Education", 13, True)
para(d, "B.Tech in Software Engineering, Delhi Technological University, 2025")
para(d, "Skills", 13, True)
para(d, "React, TypeScript, Next.js, Tailwind CSS, Git")
d.save(os.path.join(OUT, "v15.docx"))
answer("v15.docx", name="Harsh Vardhan", email="harsh.vardhan.codes@gmail.com", phone="8800112233",
       city="Delhi", github="https://github.com/harshvcodes", targetRole="Frontend Developer Intern",
       skills=["React", "TypeScript", "Next.js", "Tailwind CSS", "Git"],
       experiences=[job("Frontend Developer Intern", "Zeta", "2024-05", "2024-08"),
                    job("Tech Lead", "Google Developer Student Club, DTU", "2023-08", "2024-07")],
       education=[edu("B.Tech in Software Engineering", "Delhi Technological University", 2025)])

# v16: company first with a comma, dates on the next line in a plain format.
p = Pdf("v16.pdf")
p.text(50, 60, "Kavya Reddy", 20, B)
p.text(50, 78, "kavya.reddy.pa@gmail.com · 9701 556677 · Hyderabad", 9)
p.text(50, 108, "Experience", 12, B)
p.text(50, 126, "Swiggy, Product Analyst Intern", 10, B)
p.text(50, 140, "May 2023 - Jul 2023", 9)
p.text(60, 155, "• Analysed reorder cohorts with SQL and Python.", 9)
p.text(50, 180, "Dunzo, Business Analyst Intern", 10, B)
p.text(50, 194, "Dec 2022 - Feb 2023", 9)
p.text(60, 209, "• Mapped dark-store stockouts to delivery delays.", 9)
p.text(50, 239, "Education", 12, B)
p.text(50, 257, "BBA, Christ University, 2024", 10)
p.text(50, 287, "Skills", 12, B)
p.text(50, 305, "SQL, Python, Excel, Tableau, Statistics", 10)
p.save()
answer("v16.pdf", name="Kavya Reddy", email="kavya.reddy.pa@gmail.com", phone="9701556677",
       city="Hyderabad", targetRole="Product Analyst Intern",
       skills=["SQL", "Python", "Excel", "Tableau", "Statistics"],
       experiences=[job("Product Analyst Intern", "Swiggy", "2023-05", "2023-07"),
                    job("Business Analyst Intern", "Dunzo", "2022-12", "2023-02")],
       education=[edu("BBA", "Christ University", 2024)])

print("made", len([f for f in os.listdir(OUT) if not f.endswith(".json")]), "resumes in", OUT)
