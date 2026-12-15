#!/usr/bin/env python3
"""
Generate 100% synthetic carbon-copy PBIS Excel workbooks for a realistic
2,500-student comprehensive high school (Oakridge High School — OHS Titans),
matching every tab name and column header of BOTH production workbooks:
  - PBIS Command Center 2026-2027 (117 tabs)
  - PBIS Attendance Data 2026-2027 (12 tabs)

Uses openpyxl write_only=True for fast streaming generation and zero real data.
"""

import datetime
import json
import random
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

import openpyxl
from openpyxl.cell import WriteOnlyCell
from openpyxl.styles import Font, PatternFill

ROOT = Path(__file__).resolve().parent.parent
PARENT = ROOT.parent

SRC_MAIN = PARENT / "PBIS Command Center 2026-2027.xlsx"
SRC_ATT = PARENT / "South High PBIS Attendance Data 2026-2027.xlsx"

OUT_DIR = ROOT / "mock-workbooks"
OUT_MAIN = OUT_DIR / "Oakridge High PBIS Command Center 2026-2027 (DEMO).xlsx"
OUT_ATT = OUT_DIR / "Oakridge High PBIS Attendance Data 2026-2027 (DEMO).xlsx"

RNG = random.Random(20262725)

TOTAL_STUDENTS = 2500
SCHOOL_NAME = "Oakridge High School"
SHORT_CODE = "OHS"
DOMAIN = "oakridgeusd.edu"
SCHOOL_YEAR = "26-27"

FIRST_NAMES = [
    "Aiden", "Maya", "Mateo", "Chloe", "Lucas", "Sofia", "Noah", "Zoe", "Ethan", "Camila",
    "Liam", "Aria", "Julian", "Layla", "Caleb", "Hannah", "Gabriel", "Nora", "Isaac", "Elena",
    "Owen", "Mia", "Sebastian", "Avery", "Jayden", "Scarlett", "Daniel", "Penelope", "Leo", "Riley",
    "Adrian", "Amara", "Nathan", "Grace", "Dylan", "Victoria", "Samuel", "Aubrey", "Eli", "Addison",
    "Isaiah", "Natalie", "Jaxon", "Leah", "Christian", "Savannah", "Aaron", "Audrey", "Landon", "Claire",
    "Jordan", "Skylar", "Roman", "Paisley", "Xavier", "Everly", "Dominic", "Genesis", "Miles", "Naomi",
    "Micah", "Eliana", "Evan", "Bella", "Carlos", "Kinsley", "Diego", "Ruby", "Malachi", "Serenity",
    "angel", "Valeria", "Gavin", "Autumn", "Ezra", "Hailey", "Josiah", "Brooklyn", "Hunter", "Sadie",
    "Brayden", "Lillian", "Nicholas", "Madison", "Colton", "Samantha", "Cooper", "Allison", "Kayden", "Gabriella",
    "Jeremiah", "Aaliyah", "Ezekiel", "Kennedy", "Chase", "Kylie", "Tyler", "Brianna", "Brandon", "Melanie",
]
FIRST_NAMES = [n.capitalize() for n in FIRST_NAMES]

LAST_NAMES = [
    "Alvarez", "Bennett", "Castillo", "Delgado", "Edwards", "Flores", "Garcia", "Hernandez",
    "Ibarra", "Jenkins", "Kim", "Lopez", "Mendoza", "Nguyen", "Ortega", "Patel", "Quinn",
    "Ramirez", "Sanchez", "Torres", "Uribe", "Vargas", "Walker", "Xu", "Young", "Zamora",
    "Brooks", "Chavez", "Diaz", "Espinoza", "Foster", "Gomez", "Hayes", "Jimenez", "Keller",
    "Morales", "Navarro", "Ochoa", "Perez", "Reyes", "Salazar", "Tran", "Valdez", "Washington",
    "Acosta", "Bautista", "Cabrera", "Dominguez", "Estrada", "Fuentes", "Guerrero", "Herrera",
    "Juarez", "Lara", "Maldonado", "Nunez", "Orozco", "Pacheco", "Quintero", "Rios", "Sandoval",
    "Trujillo", "Ulloa", "Velasquez", "Wallace", "Xiong", "Yanez", "Zavala", "Adams", "Baker",
    "Carter", "Davis", "Evans", "Franklin", "Green", "Harris", "Jackson", "King", "Lewis", "Miller",
    "Mitchell", "Moore", "Nelson", "Parker", "Phillips", "Price", "Reed", "Richardson", "Roberts", "Scott",
]

STREETS = [
    "Maple Ave", "Oakridge Blvd", "Cedar Ln", "Summit Dr", "Willow Ct",
    "Pinecrest Way", "Meadow Rd", "Sycamore St", "Valley View Dr", "Creekside Pl",
]
ETHNICITIES = [
    "Hispanic", "Hispanic", "Hispanic", "White", "Black or African American", "Asian", "Two or More", "Filipino"
]
LANGUAGES = ["English", "Spanish", "English", "English", "Spanish", "Vietnamese", "Punjabi"]

ADMINS = [
    {"name": "Patel, Maya", "display": "Dr. Maya Patel", "email": f"m.patel@{DOMAIN}", "role": "superadmin", "title": "Principal"},
    {"name": "Vance, Marcus", "display": "Marcus Vance", "email": f"m.vance@{DOMAIN}", "role": "admin", "title": "Dean of Students"},
    {"name": "Brooks, Elena", "display": "Elena Brooks", "email": f"e.brooks@{DOMAIN}", "role": "admin", "title": "Assistant Principal"},
    {"name": "Rivera, Carlos", "display": "Carlos Rivera", "email": f"c.rivera@{DOMAIN}", "role": "admin", "title": "Assistant Principal"},
    {"name": "Cho, Stephanie", "display": "Stephanie Cho", "email": f"s.cho@{DOMAIN}", "role": "admin", "title": "Dean of Student Support"},
]

COUNSELORS = [
    {"name": "Rodriguez, Elena", "display": "Elena Rodriguez", "email": f"e.rodriguez@{DOMAIN}", "alpha": "A-C", "range": ("A", "C")},
    {"name": "Kim, David", "display": "David Kim", "email": f"d.kim@{DOMAIN}", "alpha": "D-G", "range": ("D", "G")},
    {"name": "Nair, Priya", "display": "Priya Nair", "email": f"p.nair@{DOMAIN}", "alpha": "H-L", "range": ("H", "L")},
    {"name": "Washington, Andre", "display": "Andre Washington", "email": f"a.washington@{DOMAIN}", "alpha": "M-O", "range": ("M", "O")},
    {"name": "Bennett, Lauren", "display": "Lauren Bennett", "email": f"l.bennett@{DOMAIN}", "alpha": "P-R", "range": ("P", "R")},
    {"name": "Salazar, Miguel", "display": "Miguel Salazar", "email": f"m.salazar@{DOMAIN}", "alpha": "S-T", "range": ("S", "T")},
    {"name": "Foster, Maya", "display": "Maya Foster", "email": f"m.foster@{DOMAIN}", "alpha": "U-Z", "range": ("U", "Z")},
]

DEPT_COURSES = [
    ("English", ["English 9", "English 10", "English 11", "AP Literature"], "B"),
    ("Mathematics", ["Algebra I", "Geometry", "Algebra II", "Pre-Calculus"], "C"),
    ("Science", ["Biology", "Chemistry", "Physics", "Earth Science"], "S"),
    ("Social Studies", ["World History", "US History", "Government / Econ", "AP Human Geo"], "A"),
    ("Physical Education", ["PE 9/10", "Weight Training", "Team Sports"], "GYM"),
    ("World Languages", ["Spanish I", "Spanish II", "French I"], "L"),
    ("CTE", ["Computer Science", "Engineering Design", "Health Careers", "Digital Media"], "T"),
    ("Visual & Perf Arts", ["Studio Art", "Band", "Ceramics", "Drama"], "F"),
    ("SPED", ["Learning Lab", "Resource English", "Resource Math"], "D"),
]

# Build 72 realistic fictional teachers (starting with Jordan Martinez so Teacher Demo stays familiar!)
TEACHERS = [
    {"name": "Martinez, Jordan", "display": "Jordan Martinez", "email": f"j.martinez@{DOMAIN}", "dept": "English", "room": "B-204", "course": "English 10", "isSped": False},
    {"name": "Chen, Rachel", "display": "Rachel Chen", "email": f"r.chen@{DOMAIN}", "dept": "Mathematics", "room": "C-112", "course": "Algebra II", "isSped": False},
    {"name": "Brooks, Devon", "display": "Devon Brooks", "email": f"d.brooks@{DOMAIN}", "dept": "Science", "room": "S-105", "course": "Biology", "isSped": False},
    {"name": "Morales, Hannah", "display": "Hannah Morales", "email": f"h.morales@{DOMAIN}", "dept": "Social Studies", "room": "A-118", "course": "US History", "isSped": False},
    {"name": "Hayes, Trevor", "display": "Trevor Hayes", "email": f"t.hayes@{DOMAIN}", "dept": "Physical Education", "room": "GYM-1", "course": "PE 9/10", "isSped": False},
    {"name": "Taylor, Brianna", "display": "Brianna Taylor", "email": f"b.taylor@{DOMAIN}", "dept": "SPED", "room": "D-106", "course": "Learning Lab", "isSped": True},
]

_t_rng = random.Random(998877)
used_t_emails = {t["email"] for t in TEACHERS}
for t_idx in range(66):
    fn = FIRST_NAMES[(t_idx * 3 + 11) % len(FIRST_NAMES)]
    ln = LAST_NAMES[(t_idx * 5 + 17) % len(LAST_NAMES)]
    dept, courses, bldg = DEPT_COURSES[t_idx % len(DEPT_COURSES)]
    course = courses[t_idx % len(courses)]
    room = f"{bldg}-{101 + (t_idx % 28)}"
    base_email = f"{fn[0].lower()}.{ln.lower()}@{DOMAIN}"
    email = base_email if base_email not in used_t_emails else f"{fn[0].lower()}.{ln.lower()}{t_idx}@{DOMAIN}"
    used_t_emails.add(email)
    TEACHERS.append({
        "name": f"{ln}, {fn}",
        "display": f"{fn} {ln}",
        "email": email,
        "dept": dept,
        "room": room,
        "course": course,
        "isSped": dept == "SPED",
    })

ALL_STAFF = ADMINS + COUNSELORS + TEACHERS

BEHAVIORS = [
    ("Defiance / Non-Compliance", "Minor", "48900(k)"),
    ("Class Disruption", "Minor", "48900(k)"),
    ("Cell Phone / Technology Misuse", "Minor", "Site Policy"),
    ("Tardy / Truancy Pattern", "Minor", "Attendance"),
    ("Inappropriate Language", "Minor", "48900(i)"),
    ("Skipping / Out of Bounds", "Major", "Attendance"),
    ("Verbal Altercation", "Major", "48900(a)(1)"),
    ("Physical Aggression", "Major", "48900(a)(1)"),
    ("Property Damage / Vandalism", "Major", "48900(f)"),
]
LOCATIONS = ["Classroom", "Hallway", "Cafeteria", "Quad", "Gymnasium", "Restroom", "Parking Lot"]
ATT_CODES = [("T", "Tardy"), ("T30", "Tardy30"), ("C", "Cut"), ("U", "Unexcused"), ("E", "Excused")]
MONTHS_26 = [("2026-08", "Aug", 8), ("2026-09", "Sep", 9), ("2026-10", "Oct", 10), ("2026-11", "Nov", 11), ("2026-12", "Dec", 12)]


def sanitize_header(text: str) -> str:
    if not text:
        return ""
    out = text
    out = re.sub(r"\bSouth High School\b", SCHOOL_NAME, out, flags=re.I)
    out = re.sub(r"\bSouth High\b", "Oakridge High", out, flags=re.I)
    out = re.sub(r"\bSHS\b", SHORT_CODE, out)
    out = re.sub(r"\bSpartan\b", "Titan", out)
    out = re.sub(r"\bSpartans\b", "Titans", out)
    out = re.sub(r"\bKHSD\b", "OUSD", out)
    return out


def extract_workbook_schema(xlsx_path: Path):
    schema = []
    with zipfile.ZipFile(xlsx_path, "r") as z:
        strings = []
        if "xl/sharedStrings.xml" in z.namelist():
            root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            ns = {"a": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
            for si in root.findall("a:si", ns):
                strings.append("".join(t.text or "" for t in si.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t")))

        wb = ET.fromstring(z.read("xl/workbook.xml"))
        rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        rel_map = {r.attrib["Id"]: r.attrib["Target"] for r in rels}
        ns = {
            "a": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
            "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
        }

        for s in wb.findall(".//a:sheet", ns):
            name = s.attrib["name"]
            rid = s.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
            target = rel_map[rid].lstrip("/")
            if not target.startswith("xl/"):
                target = "xl/" + target

            headers = []
            if target in z.namelist():
                sroot = ET.fromstring(z.read(target))
                row1 = sroot.find(".//a:sheetData/a:row", ns)
                if row1 is not None:
                    for c in row1.findall("a:c", ns):
                        t = c.attrib.get("t")
                        v = c.find("a:v", ns)
                        val = ""
                        if v is not None and v.text is not None:
                            val = strings[int(v.text)] if t == "s" else v.text
                        elif t == "inlineStr":
                            val = "".join(x.text or "" for x in c.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t"))
                        headers.append(sanitize_header(val.strip()))

            while headers and headers[-1] == "":
                headers.pop()
            schema.append((name, headers))
    return schema


def build_synthetic_school():
    students = []
    incidents = []
    lop_cases = []
    detentions = []
    attendance_events = []

    for i in range(TOTAL_STUDENTS):
        first = FIRST_NAMES[(i * 13 + i // 100) % len(FIRST_NAMES)]
        last = LAST_NAMES[(i * 7 + i // 25) % len(LAST_NAMES)]
        grade = 9 + (i % 4)
        uid = str(800001 + i)
        state_id = str(8100000000 + i * 17 + 11)
        gender = "F" if i % 2 == 0 else ("M" if i % 47 != 0 else "X")
        eth = ETHNICITIES[i % len(ETHNICITIES)]
        lang = LANGUAGES[i % len(LANGUAGES)]
        birth_year = 2012 - (grade - 9)
        dob = f"{birth_year}-{RNG.randint(1,12):02d}-{RNG.randint(1,28):02d}"

        c_letter = last[0].upper()
        c_idx = 0
        for ci, c in enumerate(COUNSELORS):
            if c["range"][0] <= c_letter <= c["range"][1]:
                c_idx = ci
                break
        counselor = COUNSELORS[c_idx]

        # Realistic PBIS Triangle: ~81% Tier 1, ~13.5% Tier 2, ~5.5% Tier 3
        roll = RNG.random()
        tier = 1 if roll < 0.81 else (2 if roll < 0.945 else 3)
        tardies = RNG.randint(0, 3) if tier == 1 else (RNG.randint(4, 11) if tier == 2 else RNG.randint(10, 24))
        cuts = (1 if RNG.random() < 0.08 else 0) if tier == 1 else (RNG.randint(1, 5) if tier == 2 else RNG.randint(4, 12))
        absences = RNG.randint(0, 5) if tier == 1 else (RNG.randint(5, 11) if tier == 2 else RNG.randint(10, 20))
        gpa = round(RNG.uniform(2.6, 4.0) if tier == 1 else (RNG.uniform(1.8, 2.9) if tier == 2 else RNG.uniform(1.0, 2.1)), 2)
        f_count = RNG.randint(2, 4) if gpa < 1.7 else (RNG.randint(1, 2) if gpa < 2.2 else 0)
        is_sped = RNG.random() < 0.13
        is_504 = (not is_sped) and (RNG.random() < 0.06)
        is_el = RNG.random() < 0.18
        points = RNG.randint(25, 120) if tier == 1 else (RNG.randint(10, 55) if tier == 2 else RNG.randint(0, 25))
        reading_lvl = max(5, min(12, grade - (2 if is_sped or is_el else RNG.choice([-1, 0, 0, 1]))))

        # Assign 6 periods; ensure teacher 0 (Jordan Martinez) gets ~165 students across P1-P6 (~27/period)
        period_teacher_idxs = []
        if i < 165:
            p_jm = (i % 6) + 1
            for p in range(1, 7):
                if p == p_jm:
                    period_teacher_idxs.append(0)
                else:
                    period_teacher_idxs.append(1 + ((i + p * 7) % (len(TEACHERS) - 1)))
        else:
            for p in range(1, 7):
                period_teacher_idxs.append(1 + ((i + p * 11) % (len(TEACHERS) - 1)))

        schedule = []
        for p_idx, t_i in enumerate(period_teacher_idxs):
            t = TEACHERS[t_i]
            schedule.append({
                "period": p_idx + 1,
                "course": t["course"],
                "teacher": t["name"],
                "teacherDisplay": t["display"],
                "teacherEmail": t["email"],
                "room": t["room"],
                "gradeMark": "A" if gpa >= 3.4 else ("B" if gpa >= 2.6 else ("C" if gpa >= 2.0 else ("D" if gpa >= 1.5 else "F"))),
            })

        st = {
            "uid": uid,
            "stateId": state_id,
            "first": first,
            "last": last,
            "middle": chr(65 + (i % 26)) + ".",
            "name": f"{last}, {first}",
            "fullName": f"{first} {last}",
            "grade": grade,
            "gender": gender,
            "ethnicity": eth,
            "language": lang,
            "dob": dob,
            "address": f"{100 + (i * 17) % 9800} {STREETS[i % len(STREETS)]}",
            "city": "Oakridge",
            "state": "CA",
            "zip": "90210",
            "phone": f"(555) 01{(i // 1000) % 10}-{i % 10000:04d}",
            "parentEmail": f"parent.{last.lower()}.{uid[-4:]}@example.com",
            "counselorIdx": c_idx,
            "counselor": counselor["name"],
            "counselorDisplay": counselor["display"],
            "counselorEmail": counselor["email"],
            "tier": tier,
            "gpa": gpa,
            "fCount": f_count,
            "tardies": tardies,
            "cuts": cuts,
            "absences": absences,
            "isSped": is_sped,
            "is504": is_504,
            "isEl": is_el,
            "points": points,
            "readingLevel": reading_lvl,
            "periodTeacherIdxs": period_teacher_idxs,
            "schedule": schedule,
            "referrals": 0,
            "suspensions": 0,
        }

        # Realistic referral counts (~1,500–1,800 ODRs YTD across 2,500 students)
        ref_n = (1 if RNG.random() < 0.12 else 0) if tier == 1 else (RNG.randint(2, 4) if tier == 2 else RNG.randint(4, 7))
        for _ in range(ref_n):
            beh, sev, code = RNG.choice(BEHAVIORS)
            m_iso, m_lbl, m_num = RNG.choice(MONTHS_26)
            day = RNG.randint(3, 25)
            d_str = f"2026-{m_num:02d}-{day:02d}"
            rep = TEACHERS[period_teacher_idxs[RNG.randint(0, 5)]]
            susp = sev == "Major" and RNG.random() < 0.38
            inc_id = f"INC-{10001 + len(incidents)}"
            incidents.append({
                "id": inc_id,
                "uid": uid,
                "studentName": st["name"],
                "fullName": st["fullName"],
                "grade": grade,
                "gender": gender,
                "ethnicity": eth,
                "isSped": is_sped,
                "date": d_str,
                "month": m_lbl,
                "monthIso": m_iso,
                "time": f"{RNG.randint(8,14):02d}:{RNG.choice(['05','15','30','45'])}",
                "behavior": beh,
                "severity": sev,
                "edCode": code,
                "location": RNG.choice(LOCATIONS),
                "period": RNG.randint(1, 6),
                "reporter": rep["name"],
                "reporterDisplay": rep["display"],
                "reporterEmail": rep["email"],
                "disposition": "OSS - Out of School Suspension" if susp else ("Restorative Conference" if sev == "Major" else "Lunch Detention"),
                "dispCode": "SUS" if susp else ("RC" if sev == "Major" else "LD"),
                "days": 1 if susp else 0,
                "suspended": susp,
                "status": "Closed" if RNG.random() < 0.85 else "Open",
            })
            st["referrals"] += 1
            if susp:
                st["suspensions"] += 1

        if (tardies >= 11 or cuts >= 5 or st["suspensions"] >= 1) and len(lop_cases) < 280:
            status = "Active LOP" if RNG.random() < 0.55 else ("Pending Review" if RNG.random() < 0.8 else "Restored")
            lop_cases.append({
                "caseId": f"LOP-{201 + len(lop_cases)}",
                "uid": uid,
                "name": st["name"],
                "fullName": st["fullName"],
                "grade": grade,
                "scope": "attendance" if (cuts >= 5 or tardies >= 11) else "behavior_grades",
                "reason": f"Class Cuts ({cuts})" if cuts >= 5 else (f"Excessive Tardies ({tardies})" if tardies >= 11 else "Major Behavior / Academic Review"),
                "fCount": f_count,
                "status": status,
                "counselor": counselor["name"],
                "parentEmail": st["parentEmail"],
                "language": lang,
                "entryDate": f"2026-{RNG.randint(9,11):02d}-{RNG.randint(4,24):02d}",
                "expDate": "2027-01-29",
                "reviewer": RNG.choice(ADMINS)["email"],
                "tardies": tardies,
                "cuts": cuts,
            })

        if tardies >= 7 and RNG.random() < 0.35 and len(detentions) < 160:
            detentions.append({
                "ldId": f"LD-{501 + len(detentions)}",
                "uid": uid,
                "name": st["name"],
                "grade": grade,
                "counselor": counselor["name"],
                "serveDate": "2026-12-16",
                "status": RNG.choice(["Assigned", "Served", "No-Show", "Rescheduled"]),
                "assignedBy": RNG.choice(ADMINS)["email"],
                "behavior": f"Tardy Threshold ({tardies})",
            })

        # Sample attendance events (~4,500 events across 2,500 students)
        ev_n = min(3, tardies + cuts) if (i % 2 == 0 or tier >= 2) else 0
        for e_idx in range(ev_n):
            m_iso, m_lbl, m_num = RNG.choice(MONTHS_26)
            d_str = f"2026-{m_num:02d}-{RNG.randint(3,25):02d}"
            code, cat = ("C", "Cut") if e_idx < cuts else ("T", "Tardy")
            attendance_events.append({
                "uid": uid,
                "name": st["name"],
                "grade": grade,
                "date": d_str,
                "month": m_iso,
                "period": RNG.randint(1, 6),
                "code": code,
                "category": cat,
            })

        students.append(st)

    return {
        "students": students,
        "incidents": incidents,
        "lop_cases": lop_cases,
        "detentions": detentions,
        "attendance_events": attendance_events,
    }


def fill_cell_by_header(header: str, row_idx: int, data: dict, tab_name: str):
    h = header.strip()
    if not h:
        return ""
    hl = h.lower()
    students = data["students"]
    incidents = data["incidents"]
    lop_cases = data["lop_cases"]
    detentions = data["detentions"]

    st = students[row_idx % len(students)]
    inc = incidents[row_idx % len(incidents)] if incidents else None
    lop = lop_cases[row_idx % len(lop_cases)] if lop_cases else None
    det = detentions[row_idx % len(detentions)] if detentions else None
    teacher = TEACHERS[row_idx % len(TEACHERS)]
    counselor = COUNSELORS[row_idx % len(COUNSELORS)]
    admin = ADMINS[row_idx % len(ADMINS)]

    if hl in ("uid", "student uid", "student_uid", "studentuid", "student id", "student_id", "sis number", "local", "id"):
        if "lop" in tab_name.lower() and lop and hl == "id":
            return lop["uid"]
        if "ld" in tab_name.lower() and det and hl == "id":
            return det["uid"]
        if hl == "id" and ("resource" in tab_name.lower() or "support" in tab_name.lower()):
            return f"RES-{row_idx + 101}"
        if "ids" in tab_name.lower() and inc:
            return inc["uid"]
        return st["uid"]
    if "case id" in hl or hl == "case_id":
        return lop["caseId"] if lop else f"LOP-{201 + row_idx}"
    if ("incident" in hl and "id" in hl) or hl == "incid":
        return inc["id"] if inc else f"INC-{10001 + row_idx}"
    if "ld_id" in hl:
        return det["ldId"] if det else f"LD-{501 + row_idx}"
    if "pass_id" in hl:
        return f"PASS-{1001 + row_idx}"
    if "request_id" in hl:
        return f"REQ-{2001 + row_idx}"
    if "batch" in hl and "id" in hl:
        return f"BATCH-2026-12-{1 + (row_idx % 5):02d}"
    if "run" in hl and "id" in hl:
        return f"RUN-20261214-{row_idx + 1:02d}"
    if "cycle id" in hl:
        return f"CYC-{row_idx + 1:03d}"
    if "record id" in hl:
        return f"REC-{row_idx + 1:03d}"
    if "action_id" in hl or "assignment id" in hl or "review id" in hl or "noticeid" in hl:
        return f"ACT-{row_idx + 101}"
    if "popupid" in hl:
        return f"POPUP-{row_idx + 1:02d}"
    if "survey_id" in hl or "survey id" in hl:
        return "CLIMATE-2026-FALL"
    if "metric_id" in hl or "metric id" in hl:
        return f"M-{row_idx + 1:02d}"
    if ("state" in hl and ("id" in hl or "number" in hl)) or hl in ("ssid", "ed-fi id"):
        return st["stateId"]

    if hl in ("first name", "firstname", "legal first name", "first name (optional)", "first_name"):
        return st["first"]
    if hl in ("last name", "lastname", "legal last name", "last name (optional)", "last_name", "last name goes by"):
        return st["last"]
    if hl in ("middle name", "legal middle name"):
        return st["middle"]
    if hl == "nick name":
        return st["first"]
    if hl in ("student name", "studentname", "student", "student_name", "legal formatted name", "name"):
        if "counselor" in tab_name.lower() and hl == "name":
            return counselor["name"]
        if "lop" in tab_name.lower() and lop:
            return lop["name"]
        if "ids" in tab_name.lower() and inc:
            return inc["studentName"]
        return st["name"]
    if "counselor" in hl and "email" not in hl:
        return st["counselor"]
    if "teacher" in hl and "email" not in hl:
        return teacher["name"]
    if hl in ("staff name", "staff member", "referred by", "user", "uploadername", "display_name", "facilitator"):
        return inc["reporterDisplay"] if ("ids" in tab_name.lower() and inc) else teacher["display"]
    if hl in ("assigned reviewer", "previous reviewer", "owner", "created by", "updatedby", "updated by", "assigned by", "verified by", "actor", "performedby", "generatedby", "importedby", "imported_by", "requested by", "approved by", "decided_by_email"):
        return admin["email"] if "email" in hl else admin["display"]

    if "parent email" in hl:
        return st["parentEmail"]
    if "email" in hl or "recipient" in hl:
        if "counselor" in tab_name.lower():
            return counselor["email"]
        if "teacher" in hl or "staff" in hl:
            return teacher["email"]
        return admin["email"]
    if "phone" in hl:
        return st["phone"]
    if hl == "address":
        return st["address"]
    if hl == "city":
        return st["city"]
    if hl == "state":
        return st["state"]
    if "zip" in hl:
        return st["zip"]

    if hl == "grade":
        return inc["grade"] if ("ids" in tab_name.lower() and inc) else st["grade"]
    if hl == "gender":
        return st["gender"]
    if "race" in hl or "ethnic" in hl:
        return st["ethnicity"]
    if "language" in hl:
        return st["language"]
    if "birth" in hl:
        return st["dob"]
    if hl in ("organization", "organization name", "school", "school name", "site"):
        return SCHOOL_NAME
    if "school year" in hl or hl in ("schoolyear", "year"):
        return "25-26" if "25-26" in tab_name else SCHOOL_YEAR

    m_sched = re.match(r"^(course|tname|room)(\d+)$", hl)
    if m_sched:
        kind, pnum = m_sched.group(1), int(m_sched.group(2))
        per = st["schedule"][(pnum - 1) % len(st["schedule"])]
        return per["course"] if kind == "course" else (per["teacher"] if kind == "tname" else per["room"])
    if hl in ("course", "course title"):
        return teacher["course"]
    if hl in ("room", "location"):
        return teacher["room"] if hl == "room" else (inc["location"] if inc else "Classroom")
    if hl == "period":
        return (row_idx % 6) + 1
    if hl == "section id":
        return f"SEC-{100 + (row_idx % 90)}"

    m_per_tc = re.match(r"^period\s*(\d+)\s*(t|c)$", hl)
    if m_per_tc:
        return RNG.randint(0, 3) if m_per_tc.group(2) == "t" else RNG.randint(0, 1)

    if hl == "gpa":
        return st["gpa"]
    if "credit" in hl:
        return round(RNG.uniform(45, 190), 1)
    if hl in ("fs", "official f count"):
        return st["fCount"]
    if "progress" in hl:
        return st["schedule"][row_idx % 6]["gradeMark"]
    if "reading" in hl:
        return st["readingLevel"]
    if hl in ("iep", "indicator special ed"):
        return "Y" if st["isSped"] else "N"
    if hl == "plan504":
        return "Y" if st["is504"] else "N"
    if "ell" in hl:
        return "Y" if st["isEl"] else "N"

    if hl in ("behavior", "violation", "reasons", "reason", "primary reason", "entryreason", "escort_reason", "existing reasons", "reason for visit", "incident context code"):
        if "lop" in tab_name.lower() and lop:
            return lop["reason"]
        return inc["behavior"] if inc else "Class Disruption"
    if hl in ("major/minor", "severity"):
        return inc["severity"] if inc else "Minor"
    if "disposition" in hl and "code" in hl:
        return inc["dispCode"] if inc else "LD"
    if "disposition" in hl:
        return inc["disposition"] if inc else "Lunch Detention"
    if "discipline code" in hl or "authority code" in hl:
        return inc["edCode"] if inc else "48900(k)"
    if hl == "status":
        if "lop" in tab_name.lower() and lop:
            return lop["status"]
        if "ld" in tab_name.lower() and det:
            return det["status"]
        return RNG.choice(["Active", "Resolved", "Current", "Completed"])
    if hl in ("active", "enabled"):
        return "TRUE"
    if hl == "role":
        return ALL_STAFF[row_idx % len(ALL_STAFF)].get("role", "teacher")

    if "tard" in hl:
        return st["tardies"]
    if "cut" in hl and "date" not in hl and "period" not in hl:
        return st["cuts"]
    if "point" in hl:
        return st["points"]
    if "pass" in hl and ("issued" in hl or "over" in hl):
        return RNG.randint(1, 14)
    if "time" in hl and "stamp" not in hl and "date" not in hl and "at" not in hl:
        return f"00:{RNG.randint(4,35):02d}:00"
    if "rate" in hl or "pct" in hl or "score" in hl:
        return round(RNG.uniform(72.0, 96.5), 1)
    if any(k in hl for k in ("count", "total", "rows", "students", "participants", "occurrences", "days", "capacity", "quantity", "violations", "enrolled", "enrollment")):
        return RNG.randint(1, 85)

    if hl == "month":
        return MONTHS_26[row_idx % len(MONTHS_26)][1]
    if "timestamp" in hl or hl.endswith("at") or "updated" in hl or "imported" in hl or "evaluated" in hl:
        return f"2026-12-{1 + (row_idx % 14):02d}T08:{10 + (row_idx % 45):02d}:00Z"
    if "date" in hl or "expiration" in hl or "as of" in hl:
        return inc["date"] if ("ids" in tab_name.lower() and inc) else f"2026-12-{1 + (row_idx % 14):02d}"
    if "url" in hl or "link" in hl:
        return "https://example.com/oakridge-demo-document"
    if "code" in hl:
        return ATT_CODES[row_idx % len(ATT_CODES)][0]
    if any(k in hl for k in ("category", "domain", "scope", "tier")):
        return RNG.choice(["Attendance", "Behavior", "Tier 1", "Recognition"])
    if any(k in hl for k in ("note", "detail", "summary", "description", "message", "comment", "evidence", "title")):
        return f"Synthetic demo record #{row_idx + 1} for {SCHOOL_NAME}."

    return f"Demo-{row_idx + 1}"


def row_count_for_tab(tab_name: str, data: dict) -> int:
    tl = tab_name.lower()
    if tl in ("ustudwn", "map_student", "reading_levels", "attendance_summary", "watch list", "student photo map", "student info"):
        return len(data["students"])
    if tl in ("stu201", "stu201 25-26"):
        # Full 2,500 students (trimmed to core columns if >40 cols to keep xlsx fast & lightweight)
        return len(data["students"])
    if tl in ("ids202", "ids202 25-26", "ids201", "ids201 25-26"):
        return len(data["incidents"])
    if tl in ("sped", "sped100"):
        return sum(1 for s in data["students"] if s["isSped"])
    if tl == "el":
        return sum(1 for s in data["students"] if s["isEl"])
    if tl == "504":
        return sum(1 for s in data["students"] if s["is504"])
    if tl in ("attendance_history", "attendance_daily_counts", "attendance_period_code_summary"):
        return len(data["attendance_events"])
    if tl in ("grd401", "grd401_current", "map_teacher_roster"):
        return 1200
    if tl == "counselor emails":
        return len(COUNSELORS)
    if tl == "pbis_app_users":
        return len(ALL_STAFF)
    if tl in ("5star_staff", "spartan_lessons", "spartan_lessons_log"):
        return len(TEACHERS)
    if tl in ("5star_grades", "stu601", "stu602"):
        return 4
    if tl == "schoolyears":
        return 3
    if tl == "incidents_by_month_25-26":
        return 10
    if tl == "atp401":
        return 1
    if "lop" in tl:
        return len(data["lop_cases"])
    if tl.startswith("ld_"):
        return len(data["detentions"])
    return 40


def write_ids202_rows(ws, headers, incidents, is_prior_year=False):
    """Populate exact Synergy IDS202 columns matching the original workbook."""
    n_cols = len(headers)
    h_idx = {h.strip(): i for i, h in enumerate(headers)}
    written = 0
    for inc in incidents:
        row = [""] * n_cols
        d_str = inc["date"].replace("2026-", "2025-") if is_prior_year else inc["date"]
        d_val = datetime.date.fromisoformat(d_str)
        def set_col(col_idx, val):
            if 0 <= col_idx < n_cols:
                row[col_idx] = val
        def set_name(col_name, val, fallback_idx=None):
            idx = h_idx.get(col_name, fallback_idx)
            if idx is not None and 0 <= idx < n_cols:
                row[idx] = val

        set_name("Incident ID", inc["id"] if not is_prior_year else inc["id"].replace("INC-", "INC25-"), 0)
        set_name("Description", f"{inc['behavior']} reported in {inc['location']} during Period {inc['period']}.", 1)
        set_name("Staff Name", inc["reporter"], 2)
        set_name("Gang Related", False, 3)
        set_name("Hate Related", False, 4)
        set_name("Incident Context Code", inc["location"], 5)
        set_name("Incident Date", d_val, 8)
        set_name("Incident Time", inc["time"] + ":00", 9)
        set_name("Major/Minor", inc["severity"], 10)
        set_name("Organization Name", SCHOOL_NAME, 11)
        set_name("Referred By", inc["reporter"], 12)
        set_name("Referral Date", d_val, 13)
        set_name("Review Status", inc["status"], 15)
        set_name("Location", inc["location"], 16)
        set_name("Student Name", inc["studentName"], 19)
        set_name("Gender", inc["gender"], 20)
        set_name("Grades", inc["grade"], 21)
        set_col(22, "Offender")
        set_col(23, False)
        set_col(24, f"{inc['edCode']} - {inc['behavior']}")
        set_name("School", SCHOOL_NAME, 25)
        set_name("SIS Number", inc["uid"], 26)
        parts = inc["studentName"].split(", ")
        set_name("Last Name", parts[0] if parts else "", 27)
        set_name("First Name", parts[1] if len(parts) > 1 else "", 28)
        ws.append(row)
        written += 1
    return written


def write_ids201_rows(ws, headers, incidents, stu_by_uid, is_prior_year=False):
    """Populate exact Synergy IDS201 columns matching the original workbook."""
    n_cols = len(headers)
    written = 0
    for inc in incidents:
        st = stu_by_uid.get(inc["uid"])
        if not st:
            continue
        row = [""] * n_cols
        d_str = inc["date"].replace("2026-", "2025-") if is_prior_year else inc["date"]
        d_val = datetime.date.fromisoformat(d_str)
        dob_val = datetime.date.fromisoformat(st["dob"])
        enter_val = datetime.date(2025 if is_prior_year else 2026, 8, 12)

        def set_col(ci, val):
            if 0 <= ci < n_cols:
                row[ci] = val

        set_col(0, SCHOOL_NAME)
        set_col(1, 2025 if is_prior_year else 2026)
        set_col(2, st["name"])
        set_col(3, int(st["uid"]))
        set_col(4, st["gender"])
        set_col(5, st["grade"])
        set_col(8, dob_val)
        set_col(9, st["address"])
        set_col(10, st["city"])
        set_col(11, st["state"])
        set_col(12, st["zip"])
        set_col(13, st["phone"])
        set_col(14, st["language"])
        set_col(15, st["ethnicity"])
        set_col(16, enter_val)
        set_col(18, st["counselor"])
        set_col(19, d_val)
        set_col(20, "Offender")
        set_col(21, inc["id"] if not is_prior_year else inc["id"].replace("INC-", "INC25-"))
        set_col(22, 0)
        set_col(23, 0)
        set_col(24, SCHOOL_NAME)
        set_col(25, f"{inc['edCode']} - {inc['behavior']}")
        set_col(27, f"{inc['behavior']} in {inc['location']} (Period {inc['period']}).")
        set_col(28, inc["status"])
        set_col(29, inc["severity"])
        # Disposition 1
        set_col(30, d_val)
        set_col(31, inc["dispCode"])
        set_col(32, inc["disposition"])
        set_col(33, d_val + datetime.timedelta(days=inc["days"]))
        set_col(34, float(inc["days"]))
        set_col(36, ADMINS[written % len(ADMINS)]["name"])
        set_col(37, "Yes" if inc["status"] == "Closed" else "No")
        # Disposition 2 (Parent Contact)
        set_col(38, d_val)
        set_col(39, "PC")
        set_col(40, "Parent / Guardian Contacted")
        set_col(41, d_val)
        set_col(42, 0.0)
        set_col(44, ADMINS[written % len(ADMINS)]["name"])
        set_col(45, "Yes")

        ws.append(row)
        written += 1
    return written


def write_stu201_rows(ws, headers, students, is_prior_year=False):
    """Populate exact Synergy STU201 active columns (demographics, Parent 1/2, Counselor, Enter Date, SSID, Emergency Contacts)."""
    n_cols = len(headers)
    h_idx = {h.strip(): i for i, h in enumerate(headers)}
    enter_val = datetime.date(2025 if is_prior_year else 2026, 8, 12)
    written = 0
    for idx, st in enumerate(students):
        row = [""] * n_cols
        dob_val = datetime.date.fromisoformat(st["dob"])
        p1_first = FIRST_NAMES[(idx * 5 + 3) % len(FIRST_NAMES)]
        p2_first = FIRST_NAMES[(idx * 9 + 7) % len(FIRST_NAMES)]
        city_st_zip = f"{st['city']}, {st['state']} {st['zip']}"

        def set_col(ci, val):
            if 0 <= ci < n_cols:
                row[ci] = val

        # Core student demographics (cols 0-27)
        set_col(0, int(st["uid"]))
        set_col(1, st["first"])
        set_col(2, st["last"])
        set_col(3, st["middle"])
        set_col(4, st["name"])
        set_col(5, st["first"])
        set_col(6, st["last"])
        set_col(7, st["middle"])
        set_col(8, dob_val)
        set_col(9, st["gender"])
        set_col(10, st["grade"])
        set_col(11, st["last"])
        set_col(12, st["first"])
        set_col(13, st["phone"])
        set_col(14, st["address"])
        set_col(15, st["city"])
        set_col(16, st["state"])
        set_col(17, st["zip"])
        set_col(18, st["address"])
        set_col(19, st["city"])
        set_col(20, st["state"])
        set_col(21, st["zip"])
        set_col(22, "CA")
        set_col(23, "Oakridge")
        set_col(24, st["ethnicity"])
        set_col(25, st["language"])
        set_col(26, st["name"])
        set_col(27, "Yes" if st["ethnicity"] == "Hispanic" else "No")

        # Parent 1 (cols 28-49)
        set_col(28, True)
        set_col(29, True)
        set_col(30, True)
        set_col(31, True)
        set_col(32, True)
        set_col(33, True)
        set_col(34, True)
        set_col(35, p1_first)
        set_col(36, st["last"])
        set_col(37, "Mother" if idx % 2 == 0 else "Father")
        set_col(38, "F" if idx % 2 == 0 else "M")
        set_col(40, f"{st['last']}, {p1_first}")
        set_col(41, st["address"])
        set_col(42, city_st_zip)
        set_col(43, st["parentEmail"])
        set_col(44, "Mobile")
        set_col(45, st["phone"])
        set_col(47, True)
        set_col(48, True)
        set_col(49, True)

        # Parent 2 (cols 80-101)
        if idx % 3 != 0:
            set_col(80, True)
            set_col(81, True)
            set_col(82, True)
            set_col(83, True)
            set_col(84, True)
            set_col(85, False)
            set_col(86, False)
            set_col(87, p2_first)
            set_col(88, st["last"])
            set_col(89, "Father" if idx % 2 == 0 else "Mother")
            set_col(92, f"{st['last']}, {p2_first}")
            set_col(93, st["address"])
            set_col(94, city_st_zip)
            set_col(95, f"guardian2.{st['last'].lower()}.{st['uid'][-4:]}@example.com")
            set_col(96, "Mobile")
            set_col(97, f"(555) 019-{idx % 10000:04d}")
            set_col(99, True)
            set_col(100, False)
            set_col(101, True)

        # Counselor, Room, Enter Date, SSID, Medical (lookup by header name so both 26-27 and 25-26 align!)
        for h_name, val in [
            ("Room Name", st["schedule"][0]["room"]),
            ("Counselor Name", st["counselor"]),
            ("Enter Date", enter_val),
            ("Birth Verification", "Birth Certificate"),
            ("State Student Number", int(st["stateId"])),
            ("HomeCityStateZip", city_st_zip),
            ("MailCityStateZip", city_st_zip),
            ("Physician", "Dr. Jordan Ellis"),
            ("Allow Medical Treatment", "Yes"),
            ("Hospital", "Oakridge Community Hospital"),
            ("Name1", f"{st['last']}, {p1_first}"),
            ("ReleaseTo1", "Yes"),
            ("Relationship1", "Parent/Guardian"),
            ("HomePhone1", st["phone"]),
            ("MobilePhone1", st["phone"]),
        ]:
            ci = h_idx.get(h_name)
            if ci is not None:
                set_col(ci, val)

        ws.append(row)
        written += 1
    return written


def write_synthetic_workbook(src_path: Path, out_path: Path, data: dict):
    schema = extract_workbook_schema(src_path)
    wb = openpyxl.Workbook(write_only=True)
    stu_by_uid = {s["uid"]: s for s in data["students"]}

    header_fill = PatternFill(start_color="0B2A58", end_color="0B2A58", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True)

    total_rows_written = 0
    for tab_name, headers in schema:
        ws = wb.create_sheet(title=tab_name[:31])
        if not headers:
            headers = ["Demo_Column"]

        # Style header row in write_only mode
        h_cells = []
        for h in headers:
            c = WriteOnlyCell(ws, value=h)
            c.fill = header_fill
            c.font = header_font
            h_cells.append(c)
        ws.append(h_cells)

        if tab_name in ("IDS202", "IDS202 25-26"):
            total_rows_written += write_ids202_rows(ws, headers, data["incidents"], is_prior_year=("25-26" in tab_name))
            continue
        if tab_name in ("IDS201", "IDS201 25-26"):
            total_rows_written += write_ids201_rows(ws, headers, data["incidents"], stu_by_uid, is_prior_year=("25-26" in tab_name))
            continue
        if tab_name in ("STU201", "STU201 25-26"):
            total_rows_written += write_stu201_rows(ws, headers, data["students"], is_prior_year=("25-26" in tab_name))
            continue

        if tab_name == "Counselor Emails":
            for c in COUNSELORS:
                ws.append([c["name"], c["email"]])
                total_rows_written += 1
            continue
        if tab_name == "PBIS_APP_USERS":
            for s in ALL_STAFF:
                ws.append([s["email"], s["display"], "TRUE", s.get("role", "teacher"), "2026-08-12T08:00:00Z", f"m.patel@{DOMAIN}", "Synthetic demo staff"])
                total_rows_written += 1
            continue
        if tab_name == "SchoolYears":
            for yr, lbl, st in [("26-27", "2026-27", "Active"), ("25-26", "2025-26", "Archived"), ("24-25", "2024-25", "Archived")]:
                ws.append([yr, lbl, st, f"20{yr[:2]}-08-12", f"20{yr[3:]}-06-04", "", "Complete", "2026-06-10", f"m.patel@{DOMAIN}", "Synthetic demo year", ""])
                total_rows_written += 1
            continue
        if tab_name == "Incidents_By_Month_25-26":
            for m, cnt in [("Aug", 240), ("Sep", 385), ("Oct", 460), ("Nov", 340), ("Dec", 290), ("Jan", 315), ("Feb", 295), ("Mar", 260), ("Apr", 210), ("May", 155)]:
                ws.append([m, cnt])
                total_rows_written += 1
            continue
        if tab_name == "Attendance_Represented_Days":
            d = datetime.date(2026, 8, 12)
            for _ in range(82):
                while d.weekday() >= 5:
                    d += datetime.timedelta(days=1)
                ws.append([d.isoformat()])
                d += datetime.timedelta(days=1)
                total_rows_written += 1
            continue
        if tab_name == "Tier1_Instructional_Calendar":
            d = datetime.date(2026, 8, 12)
            for day_num in range(1, 83):
                while d.weekday() >= 5:
                    d += datetime.timedelta(days=1)
                q = "Q1" if day_num <= 43 else "Q2"
                ws.append([SCHOOL_YEAR, d.isoformat(), day_num, q, "S1", "TRUE", "DEMO-CAL", "Oakridge 26-27 Calendar"])
                d += datetime.timedelta(days=1)
                total_rows_written += 1
            continue
        if tab_name == "Attendance_History":
            for ev in data["attendance_events"]:
                ws.append([ev["uid"], ev["name"], ev["grade"], ev["date"], ev["period"], ev["code"], "BATCH-2026-12-14", "2026-12-14T08:00:00Z", ev["month"], ev["category"], "ATP401_Demo.csv"])
                total_rows_written += 1
            continue
        if tab_name == "STU601":
            for g in [9, 10, 11, 12]:
                grp = [s for s in data["students"] if s["grade"] == g]
                am = sum(1 for s in grp if s["gender"] == "M")
                af = sum(1 for s in grp if s["gender"] == "F")
                ax = sum(1 for s in grp if s["gender"] == "X")
                ws.append([g, am, af, ax, 0, 0, 0, len(grp), 0])
                total_rows_written += 1
            continue

        # Fast-fill wide SIS tables (>35 columns like STU201's 489 cols) by populating first 35 meaningful cols + blank padding
        n_rows = row_count_for_tab(tab_name, data)
        max_fill_cols = 35 if len(headers) > 40 else len(headers)
        pad = [""] * (len(headers) - max_fill_cols)
        for r_idx in range(n_rows):
            row = [fill_cell_by_header(headers[c], r_idx, data, tab_name) for c in range(max_fill_cols)]
            if pad:
                row.extend(pad)
            ws.append(row)
            total_rows_written += 1

    out_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(out_path)
    return len(schema), total_rows_written


def main():
    print(f"🏫 Building interconnected {TOTAL_STUDENTS:,}-student synthetic Oakridge High School dataset...")
    data = build_synthetic_school()
    print(
        f"   Students: {len(data['students']):,}, Teachers: {len(TEACHERS)}, Counselors: {len(COUNSELORS)}, Admins: {len(ADMINS)}\n"
        f"   Incidents: {len(data['incidents']):,}, LOP: {len(data['lop_cases']):,}, Detentions: {len(data['detentions']):,}, Attendance Events: {len(data['attendance_events']):,}"
    )

    n_tabs_main, n_rows_main = write_synthetic_workbook(SRC_MAIN, OUT_MAIN, data)
    print(f"   ✓ Wrote {OUT_MAIN.name}: {n_tabs_main} tabs, {n_rows_main:,} synthetic rows")

    n_tabs_att, n_rows_att = write_synthetic_workbook(SRC_ATT, OUT_ATT, data)
    print(f"   ✓ Wrote {OUT_ATT.name}: {n_tabs_att} tabs, {n_rows_att:,} synthetic rows")

    # Also export a direct compact JSON seed for the static demo site so all 2,500 students stay 100% in sync!
    compact_students = []
    active_lop_uids = {c["uid"] for c in data["lop_cases"] if c["status"] == "Active LOP"}
    for s in data["students"]:
        compact_students.append([
            s["uid"], s["first"], s["last"], s["grade"], s["tier"], s["gpa"], s["fCount"],
            s["tardies"], s["cuts"], s["absences"], int(s["isSped"]), int(s["is504"]), int(s["isEl"]),
            s["counselorIdx"], s["points"], s["referrals"], s["suspensions"], int(s["uid"] in active_lop_uids),
            s["periodTeacherIdxs"],
        ])

    seed_obj = {
        "meta": {
            "schoolName": SCHOOL_NAME,
            "shortCode": SHORT_CODE,
            "mascot": "Titans",
            "schoolYear": SCHOOL_YEAR,
            "tier1SloganShort": "PRIDE",
            "tier1SloganFull": "Titans Lead With Pride",
            "tier1RecognitionProgram": "Titan 300",
            "fiveStarEnabled": True,
            "enrollment": len(data["students"]),
            "source": "2,500-student Oakridge High DEMO Workbooks (129 tabs)",
            "generatedAt": "2026-12-14T08:00:00Z",
        },
        "staff": {
            "admins": [{"name": a["display"], "email": a["email"], "role": a["role"], "title": a["title"]} for a in ADMINS],
            "counselors": [{"name": c["display"], "email": c["email"], "alpha": c["alpha"], "caseloadRange": list(c["range"])} for c in COUNSELORS],
            "teachers": [{"name": t["display"], "email": t["email"], "dept": t["dept"], "room": t["room"], "course": t["course"], "isSped": t["isSped"]} for t in TEACHERS],
        },
        "compactStudents": compact_students,
        "referrals": [
            {
                "id": r["id"], "studentId": r["uid"], "studentName": r["fullName"], "grade": r["grade"],
                "date": r["date"], "month": r["month"], "behavior": r["behavior"], "severity": r["severity"],
                "edCode": r["edCode"], "location": r["location"], "period": r["period"],
                "reporterName": r["reporterDisplay"], "reporterEmail": r["reporterEmail"],
                "actionTaken": r["disposition"], "suspended": r["suspended"], "status": r["status"],
            }
            for r in data["incidents"]
        ],
        "lopCases": [
            {
                "id": c["caseId"], "studentId": c["uid"], "studentName": c["name"], "grade": c["grade"],
                "scope": c["scope"], "reason": c["reason"], "status": c["status"],
                "tardies": c["tardies"], "cuts": c["cuts"], "failingCourses": c["fCount"],
                "counselorName": c["counselor"], "assignedReviewer": c["reviewer"],
                "updatedAt": c["entryDate"], "expirationDate": c["expDate"],
            }
            for c in data["lop_cases"]
        ],
        "detentions": [
            {
                "id": d["ldId"], "studentId": d["uid"], "studentName": d["name"], "grade": d["grade"],
                "date": d["serveDate"], "reason": d["behavior"], "status": d["status"], "assignedBy": d["assignedBy"],
            }
            for d in data["detentions"]
        ],
        "historicalYears": [
            {
                "schoolYear": "24-25", "enrollment": 2480, "totalReferrals": 3120, "suspensions": 310,
                "chronicAbsentPct": 16.4, "activeLopPeak": 295,
                "monthlyReferrals": {"Aug": 280, "Sep": 420, "Oct": 510, "Nov": 380, "Dec": 320, "Jan": 340, "Feb": 310, "Mar": 270, "Apr": 180, "May": 110},
            },
            {
                "schoolYear": "25-26", "enrollment": 2492, "totalReferrals": 2950, "suspensions": 265,
                "chronicAbsentPct": 13.8, "activeLopPeak": 245,
                "monthlyReferrals": {"Aug": 240, "Sep": 385, "Oct": 460, "Nov": 340, "Dec": 290, "Jan": 315, "Feb": 295, "Mar": 260, "Apr": 210, "May": 155},
            },
        ],
    }

    seed_js = ROOT / "src" / "runtime" / "demo-seed.js"
    seed_js.write_text(
        "/* Auto-generated from 2,500-student Oakridge High DEMO Excel Workbooks */\nwindow.__PBIS_WORKBOOK_SEED__ = "
        + json.dumps(seed_obj, separators=(",", ":"))
        + ";\n",
        encoding="utf-8",
    )
    print(f"   ✓ Wrote {seed_js.name} ({seed_js.stat().st_size / 1024:.1f} KB) for instant web demo loading")

    manifest = {
        "schoolName": SCHOOL_NAME,
        "shortCode": SHORT_CODE,
        "schoolYear": SCHOOL_YEAR,
        "totalStudents": len(data["students"]),
        "workbooks": [
            {"file": OUT_MAIN.name, "tabs": n_tabs_main, "rows": n_rows_main},
            {"file": OUT_ATT.name, "tabs": n_tabs_att, "rows": n_rows_att},
        ],
    }
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print("✅ Done! Both 2,500-student synthetic demo workbooks and web seed are ready.")


if __name__ == "__main__":
    main()
