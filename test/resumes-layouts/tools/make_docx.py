"""Builds synthetic resumes as raw DOCX files so every Word feature that trips parsers
can be placed exactly: page headers and footers with their own links, text boxes,
layout tables, hyperlinks behind words, HYPERLINK field codes, tracked deletions.
All people, companies and links are invented."""
import json
import os
import sys
import zipfile
from xml.sax.saxutils import escape

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' \
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' \
    'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' \
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' \
    'xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" ' \
    'xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" ' \
    'xmlns:v="urn:schemas-microsoft-com:vml"'


class Part:
    """One XML part (body, header or footer) with its own relationship ids."""

    def __init__(self):
        self.rels = []  # (id, url, attribute_order)

    def link(self, url, order="target-first"):
        rid = f"rId{100 + len(self.rels)}"
        self.rels.append((rid, url, order))
        return rid

    def rels_xml(self):
        items = []
        for rid, url, order in self.rels:
            t = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink'
            if order == "mode-first":
                items.append(f'<Relationship Id="{rid}" TargetMode="External" Type="{t}" Target="{escape(url)}"/>')
            else:
                items.append(f'<Relationship Id="{rid}" Type="{t}" Target="{escape(url)}" TargetMode="External"/>')
        return items


def run(text, bold=False):
    b = "<w:rPr><w:b/></w:rPr>" if bold else ""
    return f'<w:r>{b}<w:t xml:space="preserve">{escape(text)}</w:t></w:r>'


def p(*items, style=None):
    """A paragraph. Items are strings (plain runs) or ready XML fragments starting with '<'."""
    ppr = f'<w:pPr><w:pStyle w:val="{style}"/></w:pPr>' if style else ""
    body = "".join(i if i.startswith("<") else run(i) for i in items)
    return f"<w:p>{ppr}{body}</w:p>"


def hyperlink(part, text, url, order="target-first"):
    rid = part.link(url, order)
    return f'<w:hyperlink r:id="{rid}">{run(text)}</w:hyperlink>'


def field_link(text, url):
    return (
        '<w:r><w:fldChar w:fldCharType="begin"/></w:r>'
        f'<w:r><w:instrText xml:space="preserve"> HYPERLINK "{escape(url)}" </w:instrText></w:r>'
        '<w:r><w:fldChar w:fldCharType="separate"/></w:r>'
        f"{run(text)}"
        '<w:r><w:fldChar w:fldCharType="end"/></w:r>'
    )


def deleted(text):
    return f'<w:del w:id="1" w:author="x"><w:r><w:delText xml:space="preserve">{escape(text)}</w:delText></w:r></w:del>'


def tab():
    return "<w:r><w:tab/></w:r>"


def table(rows):
    """rows: list of rows; a row is a list of cells; a cell is a list of paragraph XML strings."""
    out = ["<w:tbl>"]
    for row in rows:
        out.append("<w:tr>")
        for cell in row:
            out.append("<w:tc>" + "".join(cell or ["<w:p/>"]) + "</w:tc>")
        out.append("</w:tr>")
    out.append("</w:tbl>")
    return "".join(out)


def textbox(paragraphs):
    inner = "".join(paragraphs)
    return (
        "<w:p><w:r><mc:AlternateContent><mc:Choice Requires=\"wps\"><w:drawing>"
        "<wp:inline distT=\"0\" distB=\"0\" distL=\"0\" distR=\"0\"><wp:extent cx=\"5400000\" cy=\"900000\"/>"
        "<wp:docPr id=\"1\" name=\"Text Box 1\"/>"
        "<a:graphic><a:graphicData uri=\"http://schemas.microsoft.com/office/word/2010/wordprocessingShape\"><wps:wsp>"
        "<wps:cNvSpPr txBox=\"1\"/><wps:spPr><a:xfrm><a:off x=\"0\" y=\"0\"/><a:ext cx=\"5400000\" cy=\"900000\"/></a:xfrm>"
        "<a:prstGeom prst=\"rect\"><a:avLst/></a:prstGeom></wps:spPr><wps:txbx><w:txbxContent>"
        f"{inner}"
        "</w:txbxContent></wps:txbx><wps:bodyPr/></wps:wsp></a:graphicData></a:graphic></wp:inline></w:drawing>"
        "</mc:Choice><mc:Fallback><w:pict><v:shape><v:textbox><w:txbxContent>"
        f"{inner}"
        "</w:txbxContent></v:textbox></v:shape></w:pict></mc:Fallback></mc:AlternateContent></w:r></w:p>"
    )


def write_docx(name, body_part, body, headers=(), footers=()):
    """headers/footers: list of (Part, xml_paragraphs_string)."""
    path = os.path.join(OUT, name)
    doc_rels = list(body_part.rels_xml())
    sect = ""
    for i, _ in enumerate(headers, 1):
        doc_rels.append(f'<Relationship Id="rIdH{i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header{i}.xml"/>')
        sect += f'<w:headerReference w:type="default" r:id="rIdH{i}"/>'
    for i, _ in enumerate(footers, 1):
        doc_rels.append(f'<Relationship Id="rIdF{i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer{i}.xml"/>')
        sect += f'<w:footerReference w:type="default" r:id="rIdF{i}"/>'
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml",
                   '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                   '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                   '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
                   '<Default Extension="xml" ContentType="application/xml"/>'
                   '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
                   + "".join(f'<Override PartName="/word/header{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' for i in range(1, len(headers) + 1))
                   + "".join(f'<Override PartName="/word/footer{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' for i in range(1, len(footers) + 1))
                   + "</Types>")
        z.writestr("_rels/.rels",
                   '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                   '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                   '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
                   "</Relationships>")
        z.writestr("word/document.xml",
                   f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document {W}><w:body>{body}'
                   f'<w:sectPr>{sect}</w:sectPr></w:body></w:document>')
        z.writestr("word/_rels/document.xml.rels",
                   '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                   '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                   + "".join(doc_rels) + "</Relationships>")
        for i, (part, xml) in enumerate(headers, 1):
            z.writestr(f"word/header{i}.xml", f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr {W}>{xml}</w:hdr>')
            if part.rels:
                z.writestr(f"word/_rels/header{i}.xml.rels",
                           '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                           '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                           + "".join(part.rels_xml()) + "</Relationships>")
        for i, (part, xml) in enumerate(footers, 1):
            z.writestr(f"word/footer{i}.xml", f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr {W}>{xml}</w:ftr>')
            if part.rels:
                z.writestr(f"word/_rels/footer{i}.xml.rels",
                           '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                           '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                           + "".join(part.rels_xml()) + "</Relationships>")
    return path


def answer(fname, **kw):
    base = {"name": "", "email": "", "phone": "", "city": "", "linkedin": "", "github": "",
            "portfolio": "", "targetRole": "", "skills": [], "experiences": [], "education": []}
    base.update(kw)
    with open(os.path.join(OUT, fname.replace(".docx", ".json")), "w") as f:
        json.dump(base, f, indent=1)


EXP_BLOCK = [
    p("WORK EXPERIENCE", style="Heading1"),
    p(run("Software Developer", True), tab(), "Jun 2022 – Present"),
    p("Brightwave Technologies, Pune"),
    p("• Built REST APIs in Node.js and PostgreSQL serving 2 lakh users."),
    p("• Moved the React front end to Next.js and cut load time by 40%."),
    p(run("Frontend Intern", True), tab(), "Jan 2022 – May 2022"),
    p("Lumen Labs, Bengaluru"),
    p("• Built UI components in React and TypeScript."),
]
EDU_BLOCK = [
    p("EDUCATION", style="Heading1"),
    p(run("B.Tech in Computer Science", True), tab(), "2018 – 2022"),
    p("Vishwakarma Institute of Technology, Pune — CGPA 8.4"),
]
SKILLS_BLOCK = [
    p("SKILLS", style="Heading1"),
    p("JavaScript, TypeScript, React, Next.js, Node.js, PostgreSQL, Git, Docker"),
]
PROJECTS_BLOCK = [
    p("PROJECTS", style="Heading1"),
    p(run("ShopLite", True), " – e-commerce demo in Next.js, live at shoplite-demo.vercel.app"),
    p("Code: https://github.com/vercel/commerce (fork, used for learning)"),
]
STD_EXP = [
    {"title": "Software Developer", "company": "Brightwave Technologies", "start": "2022-06", "end": "", "current": True},
    {"title": "Frontend Intern", "company": "Lumen Labs", "start": "2022-01", "end": "2022-05", "current": False},
]
STD_EDU = [{"degree": "B.Tech in Computer Science", "institution": "Vishwakarma Institute of Technology", "endYear": 2022}]
STD_SKILLS = ["JavaScript", "TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "Git", "Docker"]

# x01: name and links live in the page header; header links have their own rels file.
hdr = Part()
body = Part()
write_docx("x01.docx", body,
           "".join([p("PROFESSIONAL SUMMARY", style="Heading1"),
                    p("Full stack developer with 3 years of experience building web products."),
                    *EXP_BLOCK, *EDU_BLOCK, *SKILLS_BLOCK]),
           headers=[(hdr, p(run("RITIKA MENON", True)) +
                     p("Software Developer | Pune, Maharashtra") +
                     p("ritika.menon.dev@gmail.com | +91 98450 12345 | ",
                       hyperlink(hdr, "LinkedIn", "https://www.linkedin.com/in/ritika-menon-dev/"), " | ",
                       hyperlink(hdr, "GitHub", "https://github.com/ritikamenon")))])
answer("x01.docx", name="Ritika Menon", email="ritika.menon.dev@gmail.com", phone="9845012345", city="Pune",
       linkedin="https://www.linkedin.com/in/ritika-menon-dev", github="https://github.com/ritikamenon",
       targetRole="Software Developer", skills=STD_SKILLS, experiences=STD_EXP, education=STD_EDU)

# x02: the user's example layout, with a "RESUME" title above the name and plain-text links.
body = Part()
write_docx("x02.docx", body, "".join([
    p(run("RESUME", True)),
    p(run("Arjun Nair", True)),
    p("Software Developer"),
    p("Bengaluru, India"),
    p("Email: arjun.nair.codes@outlook.com"),
    p("Phone: 9886012345"),
    p("LinkedIn: linkedin.com/in/arjun-nair-27"),
    p("GitHub: github.com/arjunnair27"),
    *SKILLS_BLOCK, *EXP_BLOCK, *EDU_BLOCK]))
answer("x02.docx", name="Arjun Nair", email="arjun.nair.codes@outlook.com", phone="9886012345", city="Bengaluru",
       linkedin="https://linkedin.com/in/arjun-nair-27", github="https://github.com/arjunnair27",
       targetRole="Software Developer", skills=STD_SKILLS, experiences=STD_EXP, education=STD_EDU)

# x03: two-column layout table: left sidebar (contact, skills), right column (name, summary, experience).
body = Part()
left = [p(run("CONTACT", True)), p("kavya.iyer@proton.me"), p("+91-90080-11223"), p("Chennai, Tamil Nadu"),
        p(hyperlink(body, "linkedin.com/in/kavya-iyer", "https://linkedin.com/in/kavya-iyer")),
        p(hyperlink(body, "github.com/kavyaiyer-ui", "https://github.com/kavyaiyer-ui")),
        p(run("SKILLS", True)), p("Figma"), p("React"), p("TypeScript"), p("Tailwind CSS"), p("Accessibility")]
right = [p(run("Kavya Iyer", True)), p("Frontend Developer"),
         p(run("SUMMARY", True)), p("Frontend developer who turns designs into fast, accessible interfaces."),
         p(run("EXPERIENCE", True)),
         p(run("Frontend Developer", True), " | Northwind Labs | Aug 2021 – Present"),
         p("• Built a design system in React and TypeScript used by 6 product teams."),
         p(run("EDUCATION", True)),
         p("B.E. in Information Technology | Anna University | 2017 – 2021")]
write_docx("x03.docx", body, table([[left, right]]))
answer("x03.docx", name="Kavya Iyer", email="kavya.iyer@proton.me", phone="9008011223", city="Chennai",
       linkedin="https://linkedin.com/in/kavya-iyer", github="https://github.com/kavyaiyer-ui",
       targetRole="Frontend Developer", skills=["Figma", "React", "TypeScript", "Tailwind CSS"],
       experiences=[{"title": "Frontend Developer", "company": "Northwind Labs", "start": "2021-08", "end": "", "current": True}],
       education=[{"degree": "B.E. in Information Technology", "institution": "Anna University", "endYear": 2021}])

# x04: name inside a text box; a tracked deletion of an old name; links as field codes.
body = Part()
write_docx("x04.docx", body, "".join([
    textbox([p(run("Siddharth Rao", True)), p("Data Analyst · Hyderabad")]),
    p(deleted("Old Template Name"), "siddharth.rao.data@gmail.com · 9701234567"),
    p(field_link("LinkedIn Profile", "https://www.linkedin.com/in/siddharth-rao-analytics"), " · ",
      field_link("GitHub", "https://github.com/sidrao-data")),
    p("KEY SKILLS", style="Heading1"),
    p("SQL · Python · Power BI · Excel · Tableau · Statistics"),
    p("EXPERIENCE", style="Heading1"),
    p(run("Data Analyst", True), " — Meridian Retail", tab(), "Mar 2023 – Present"),
    p("• Built weekly sales dashboards in Power BI for 40 stores."),
    p("EDUCATION", style="Heading1"),
    p("B.Sc. Statistics, Osmania University, 2022, 78%")]))
answer("x04.docx", name="Siddharth Rao", email="siddharth.rao.data@gmail.com", phone="9701234567", city="Hyderabad",
       linkedin="https://www.linkedin.com/in/siddharth-rao-analytics", github="https://github.com/sidrao-data",
       targetRole="Data Analyst", skills=["SQL", "Python", "Power BI", "Excel", "Tableau"],
       experiences=[{"title": "Data Analyst", "company": "Meridian Retail", "start": "2023-03", "end": "", "current": True}],
       education=[{"degree": "B.Sc. Statistics", "institution": "Osmania University", "endYear": 2022}])

# x05: name with designation on the same line after a dash; "Career Objective" first in the body;
#      relationships written with TargetMode before Target; a project repo link that is not the
#      candidate's profile; a portfolio site.
body = Part()
write_docx("x05.docx", body, "".join([
    p("CAREER OBJECTIVE", style="Heading1"),
    p("To build reliable backend systems at a product company."),
    p(run("Meera Pillai – Backend Engineer", True)),
    p("Kochi, Kerala | meera.pillai.be@gmail.com | 8547012345"),
    p(hyperlink(body, "LinkedIn", "https://in.linkedin.com/in/meera-pillai-be", "mode-first"), " | ",
      hyperlink(body, "GitHub", "https://github.com/meerapillai-be", "mode-first"), " | ",
      "Portfolio: meerapillai.dev"),
    *PROJECTS_BLOCK,
    p("EXPERIENCE", style="Heading1"),
    p(run("Backend Engineer", True), tab(), "Jul 2021 – Present"),
    p("Keystone Fintech, Kochi"),
    p("• Designed payment APIs in Java and Spring Boot on AWS."),
    p("EDUCATION", style="Heading1"),
    p("B.Tech, Electronics and Communication — College of Engineering Trivandrum (2017 – 2021)"),
    p("SKILLS", style="Heading1"),
    p("Java, Spring Boot, AWS, PostgreSQL, Kafka, Docker")]))
answer("x05.docx", name="Meera Pillai", email="meera.pillai.be@gmail.com", phone="8547012345", city="Kochi",
       linkedin="https://in.linkedin.com/in/meera-pillai-be", github="https://github.com/meerapillai-be",
       portfolio="https://meerapillai.dev", targetRole="Backend Engineer",
       skills=["Java", "Spring Boot", "AWS", "PostgreSQL", "Kafka", "Docker"],
       experiences=[{"title": "Backend Engineer", "company": "Keystone Fintech", "start": "2021-07", "end": "", "current": True}],
       education=[{"degree": "B.Tech, Electronics and Communication", "institution": "College of Engineering Trivandrum", "endYear": 2021}])

# x06: a fresher resume with a "Personal Details" table at the end holding the name, and a
#      first line that is the college name; no links at all.
body = Part()
write_docx("x06.docx", body, "".join([
    p(run("St. Xavier's College, Mumbai", True)),
    p(run("Farhan Qureshi", True)),
    p("farhan.q.2003@gmail.com | 9820098765 | Mumbai"),
    p("OBJECTIVE", style="Heading1"),
    p("Commerce graduate looking for an accounts or operations role."),
    p("EDUCATION", style="Heading1"),
    table([[[p("Degree")], [p("Institute")], [p("Year")], [p("Score")]],
           [[p("B.Com")], [p("St. Xavier's College, Mumbai")], [p("2024")], [p("72%")]],
           [[p("HSC")], [p("Jai Hind College")], [p("2021")], [p("81%")]]]),
    p("SKILLS", style="Heading1"),
    p("Tally ERP 9, Excel, GST, Communication"),
    p("PERSONAL DETAILS", style="Heading1"),
    table([[[p("Name")], [p("Farhan Qureshi")]], [[p("Languages")], [p("English, Hindi, Urdu")]]])]))
answer("x06.docx", name="Farhan Qureshi", email="farhan.q.2003@gmail.com", phone="9820098765", city="Mumbai",
       skills=["Tally ERP 9", "Excel", "GST"],
       education=[{"degree": "B.Com", "institution": "St. Xavier's College", "endYear": 2024},
                  {"degree": "HSC", "institution": "Jai Hind College", "endYear": 2021}])

# x07: unusual headings, a URL wrapped onto two lines, a LinkedIn handle without a domain,
#      contact details in the footer.
body = Part()
ftr = Part()
write_docx("x07.docx", body, "".join([
    p(run("Ananya Bose", True)),
    p("Product Designer, Kolkata"),
    p("LinkedIn: in/ananya-bose-design"),
    p("Behance: behance.net/ananyabose"),
    p("WHAT I'VE DONE", style="Heading1"),
    p(run("Product Designer", True), " | Pixelcraft Studio | Feb 2022 – Present"),
    p("• Redesigned the checkout flow in Figma, lifting conversion by 12%."),
    p("WHERE I STUDIED", style="Heading1"),
    p("Bachelor of Design, National Institute of Design, 2021"),
    p("TOOLBOX", style="Heading1"),
    p("Figma, Adobe XD, Prototyping, User Research, Illustrator")]),
    footers=[(ftr, p("ananya.bose.ux@gmail.com · +91 9831012345 · github.com/ananya-",) + p("bose-ux"))])
answer("x07.docx", name="Ananya Bose", email="ananya.bose.ux@gmail.com", phone="9831012345", city="Kolkata",
       linkedin="https://www.linkedin.com/in/ananya-bose-design", github="https://github.com/ananya-bose-ux",
       portfolio="https://behance.net/ananyabose", targetRole="Product Designer",
       skills=["Figma", "Adobe XD", "Illustrator"],
       experiences=[{"title": "Product Designer", "company": "Pixelcraft Studio", "start": "2022-02", "end": "", "current": True}],
       education=[{"degree": "Bachelor of Design", "institution": "National Institute of Design", "endYear": 2021}])

# x08: no clear name anywhere (only a job title header). The parser must leave the name empty.
body = Part()
write_docx("x08.docx", body, "".join([
    p(run("SENIOR ACCOUNTANT", True)),
    p("accounts.candidate.2024@gmail.com | 9123456780 | Delhi"),
    p("PROFILE", style="Heading1"),
    p("Chartered accountant with 6 years in audit and taxation."),
    p("SKILLS", style="Heading1"),
    p("Tally ERP 9, GST, TDS, Auditing, Excel")]))
answer("x08.docx", name="", email="accounts.candidate.2024@gmail.com", phone="9123456780", city="Delhi",
       targetRole="Senior Accountant", skills=["Tally ERP 9", "GST", "TDS", "Auditing", "Excel"])

# x09: long, two-page resume with many roles and projects; name in ALL CAPS with a middle name,
#      and a heading "TECHNICAL SKILLS" placed above the name by the template.
body = Part()
roles = []
for (title, company, start, end) in [("Senior Software Engineer", "Orbit Analytics", "Apr 2023", "Present"),
                                     ("Software Engineer", "Cobalt Systems", "Jul 2020", "Mar 2023"),
                                     ("Associate Software Engineer", "Tata Consultancy Services", "Aug 2018", "Jun 2020")]:
    roles += [p(run(title, True), tab(), f"{start} – {end}"), p(company)] + \
             [p(f"• Delivered feature {i} in Python and Django with full test coverage and code review.") for i in range(1, 13)]
write_docx("x09.docx", body, "".join([
    p(run("VIKRAM SINGH RATHORE", True)),
    p("Senior Software Engineer | Jaipur, Rajasthan"),
    p("vikram.rathore.swe@gmail.com | +91 9414012345"),
    p("https://www.linkedin.com/in/vikramsrathore | https://github.com/vsrathore"),
    p("EXPERIENCE", style="Heading1"), *roles,
    p("PROJECTS", style="Heading1"),
    *[p(f"Project {i}: internal tool built with Python, Django and Redis for the operations team.") for i in range(1, 16)],
    p("EDUCATION", style="Heading1"),
    p(run("B.Tech in Computer Engineering", True), tab(), "2014 – 2018"),
    p("Malaviya National Institute of Technology, Jaipur"),
    p("TECHNICAL SKILLS", style="Heading1"),
    p("Python, Django, PostgreSQL, Redis, AWS, Docker, Kubernetes")]))
answer("x09.docx", name="Vikram Singh Rathore", email="vikram.rathore.swe@gmail.com", phone="9414012345", city="Jaipur",
       linkedin="https://www.linkedin.com/in/vikramsrathore", github="https://github.com/vsrathore",
       targetRole="Senior Software Engineer",
       skills=["Python", "Django", "PostgreSQL", "Redis", "AWS", "Docker", "Kubernetes"],
       experiences=[{"title": "Senior Software Engineer", "company": "Orbit Analytics", "start": "2023-04", "end": "", "current": True},
                    {"title": "Software Engineer", "company": "Cobalt Systems", "start": "2020-07", "end": "2023-03", "current": False},
                    {"title": "Associate Software Engineer", "company": "Tata Consultancy Services", "start": "2018-08", "end": "2020-06", "current": False}],
       education=[{"degree": "B.Tech in Computer Engineering", "institution": "Malaviya National Institute of Technology", "endYear": 2018}])

# x10: letter-spaced name as some templates type it, and the email's name matching it.
body = Part()
write_docx("x10.docx", body, "".join([
    p(run("I S H I T A   V E R M A", True)),
    p("ishita.verma@yahoo.in  •  +91 7042012345  •  Noida"),
    p("github: ishitaverma-dev   |   linkedin: linkedin.com/in/ishita-verma-qa"),
    p("EXPERIENCE", style="Heading1"),
    p(run("QA Engineer", True), " | Testwise | Sep 2022 – Present"),
    p("• Automated regression suites with Selenium and Java."),
    p("EDUCATION", style="Heading1"),
    p("MCA, Amity University, 2022"),
    p("SKILLS", style="Heading1"),
    p("Selenium, Java, TestNG, JIRA, Postman, SQL")]))
answer("x10.docx", name="Ishita Verma", email="ishita.verma@yahoo.in", phone="7042012345", city="Noida",
       linkedin="https://linkedin.com/in/ishita-verma-qa", github="https://github.com/ishitaverma-dev",
       targetRole="QA Engineer", skills=["Selenium", "Java", "TestNG", "JIRA", "Postman", "SQL"],
       experiences=[{"title": "QA Engineer", "company": "Testwise", "start": "2022-09", "end": "", "current": True}],
       education=[{"degree": "MCA", "institution": "Amity University", "endYear": 2022}])

print("ok", sorted(os.listdir(OUT)))
