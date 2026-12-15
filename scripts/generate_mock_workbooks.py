#!/usr/bin/env python3
"""
Generate 100% synthetic carbon-copy PBIS Excel workbooks matching every tab name
and column header of the production Command Center (117 tabs) and Attendance (12 tabs)
workbooks, populated with interconnected fictional Oakridge High School data.

ZERO real student, staff, or school rows are ever copied.
"""

import datetime
import json
import os
import random
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

import openpyxl
from openpyxl.styles import Font, PatternFill

ROOT = Path(__file__).resolve().parent.parent
PARENT = ROOT.parent

SRC_MAIN = PARENT / "PBIS Command Center 2026-2027.xlsx"
SRC_ATT = PARENT / "South High PBIS Attendance Data 2026-2027.xlsx"

OUT_DIR = ROOT / "mock-workbooks"
OUT_MAIN = OUT_DIR / "Oakridge High PBIS Command Center 2026-2027 (DEMO).xlsx"
OUT_ATT = OUT_DIR / "Oakridge High PBIS Attendance Data 2026-2027 (DEMO).xlsx"

RNG = random.Random(20262701)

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
]
LAST_NAMES = [
    "Alvarez", "Bennett", "Castillo", "Delgado", "Edwards", "Flores", "Garcia", "Hernandez",
    "Ibarra", "Jenkins", "Kim", "Lopez", "Mendoza", "Nguyen", "Ortega", "Patel", "Quinn",
    "Ramirez", "Sanchez", "Torres", "Uribe", "Vargas", "Walker", "Xu", "Young", "Zamora",
    "Brooks", "Chavez", "Diaz", "Espinoza", "Foster", "Gomez", "Hayes", "Jimenez", "Keller",
    "Morales", "Navarro", "Ochoa", "Perez", "Reyes", "Salazar", "Tran", "Valdez", "Washington",
]
STREETS = [
    "Maple Ave", "Oakridge Blvd", "Cedar Ln", "Summit Dr", "Willow Ct",
    "Pinecrest Way", "Meadow Rd", "Sycamore St", "Valley View Dr", "Creekside Pl",
]
ETHNICITIES = [
    "Hispanic", "White", "Black or African American", "Asian", "Two or More", "Filipino", "Native American"
]
GENDERS = ["F", "M", "X"]
LANGUAGES = ["English", "Spanish", "English", "English", "Spanish", "Vietnamese", "Punjabi"]

ADMINS = [
    {"name": "Patel, Maya", "display": "Dr. Maya Patel", "email": f"m.patel@{DOMAIN}", "role": "superadmin", "title": "Principal"},
    {"name": "Vance, Marcus", "display": "Marcus Vance", "email": f"m.vance@{DOMAIN}", "role": "admin", "title": "Dean of Students"},
    {"name": "Brooks, Elena", "display": "Elena Brooks", "email": f"e.brooks@{DOMAIN}", "role": "admin", "title": "Assistant Principal"},
]
COUNSELORS = [
    {"name": "Rodriguez, Elena", "display": "Elena Rodriguez", "email": f"e.rodriguez@{DOMAIN}", "alpha": "A-E", "range": ("A", "E")},
    {"name": "Kim, David", "display": "David Kim", "email": f"d.kim@{DOMAIN}", "alpha": "F-L", "range": ("F", "L")},
    {"name": "Nair, Priya", "display": "Priya Nair", "email": f"p.nair@{DOMAIN}", "alpha": "M-R", "range": ("M", "R")},
    {"name": "Washington, Andre", "display": "Andre Washington", "email": f"a.washington@{DOMAIN}", "alpha": "S-Z", "range": ("S", "Z")},
]
TEACHERS = [
    {"name": "Martinez, Jordan", "display": "Jordan Martinez", "email": f"j.martinez@{DOMAIN}", "dept": "English", "room": "B-204", "course": "English 10"},
    {"name": "Chen, Rachel", "display": "Rachel Chen", "email": f"r.chen@{DOMAIN}", "dept": "Mathematics", "room": "C-112", "course": "Algebra II"},
    {"name": "Brooks, Devon", "display": "Devon Brooks", "email": f"d.brooks@{DOMAIN}", "dept": "Science", "room": "S-105", "course": "Biology"},
    {"name": "Morales, Hannah", "display": "Hannah Morales", "email": f"h.morales@{DOMAIN}", "dept": "Social Studies", "room": "A-118", "course": "US History"},
    {"name": "Hayes, Trevor", "display": "Trevor Hayes", "email": f"t.hayes@{DOMAIN}", "dept": "PE", "room": "GYM-1", "course": "PE 9/10"},
    {"name": "Okafor, Natalie", "display": "Natalie Okafor", "email": f"n.okafor@{DOMAIN}", "dept": "English", "room": "B-208", "course": "AP Literature"},
    {"name": "Ortiz, Samuel", "display": "Samuel Ortiz", "email": f"s.ortiz@{DOMAIN}", "dept": "Mathematics", "room": "C-109", "course": "Geometry"},
    {"name": "Sullivan, Claire", "display": "Claire Sullivan", "email": f"c.sullivan@{DOMAIN}", "dept": "Science", "room": "S-201", "course": "Chemistry"},
    {"name": "Nguyen, Kevin", "display": "Kevin Nguyen", "email": f"k.nguyen@{DOMAIN}", "dept": "CTE", "room": "T-104", "course": "Computer Science"},
    {"name": "Delgado, Rosa", "display": "Rosa Delgado", "email": f"r.delgado@{DOMAIN}", "dept": "World Languages", "room": "A-210", "course": "Spanish II"},
    {"name": "Foster, Owen", "display": "Owen Foster", "email": f"o.foster@{DOMAIN}", "dept": "Visual Arts", "room": "F-102", "course": "Digital Media"},
    {"name": "Taylor, Brianna", "display": "Brianna Taylor", "email": f"b.taylor@{DOMAIN}", "dept": "SPED", "room": "D-106", "course": "Learning Lab"},
]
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
ATT_CODES = [("T", "Tardy"), ("T30", "Tardy30"), ("C", "Cut"), ("U", "Unexcused"), ("E", "Excused"), ("P", "Present")]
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
    """Read ONLY sheet names and row-1 headers via zipfile XML (fast, zero real rows read)."""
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

            # Trim trailing blank header cells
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

    for i in range(140):
        first = FIRST_NAMES[i % len(FIRST_NAMES)]
        last = LAST_NAMES[(i * 7 + i // 5) % len(LAST_NAMES)]
        grade = 9 + (i % 4)
        uid = str(9001001 + i)
        state_id = str(8100000000 + i * 13 + 7)
        gender = "F" if i % 2 == 0 else ("M" if i % 19 != 0 else "X")
        eth = ETHNICITIES[i % len(ETHNICITIES)]
        lang = LANGUAGES[i % len(LANGUAGES)]
        birth_year = 2012 - (grade - 9)
        dob = f"{birth_year}-{RNG.randint(1,12):02d}-{RNG.randint(1,28):02d}"

        c_letter = last[0].upper()
        counselor = next((c for c in COUNSELORS if c["range"][0] <= c_letter <= c["range"][1]), COUNSELORS[0])

        roll = RNG.random()
        tier = 1 if roll < 0.79 else (2 if roll < 0.93 else 3)
        tardies = RNG.randint(0, 3) if tier == 1 else (RNG.randint(4, 11) if tier == 2 else RNG.randint(10, 22))
        cuts = (1 if RNG.random() < 0.12 else 0) if tier == 1 else (RNG.randint(1, 5) if tier == 2 else RNG.randint(4, 12))
        absences = RNG.randint(0, 5) if tier == 1 else (RNG.randint(5, 11) if tier == 2 else RNG.randint(10, 19))
        gpa = round(RNG.uniform(2.6, 4.0) if tier == 1 else (RNG.uniform(1.8, 2.9) if tier == 2 else RNG.uniform(1.1, 2.1)), 2)
        f_count = RNG.randint(2, 4) if gpa < 1.7 else (RNG.randint(1, 2) if gpa < 2.2 else 0)
        is_sped = RNG.random() < 0.13
        is_504 = (not is_sped) and (RNG.random() < 0.06)
        is_el = RNG.random() < 0.18
        points = RNG.randint(25, 110) if tier == 1 else (RNG.randint(10, 55) if tier == 2 else RNG.randint(0, 25))
        reading_lvl = max(5, min(12, grade - (2 if is_sped or is_el else RNG.choice([-1, 0, 0, 1]))))

        schedule = []
        for p in range(1, 7):
            t = TEACHERS[(i + p * 2) % len(TEACHERS)]
            schedule.append({
                "period": p,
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
            "address": f"{100 + i * 17} {STREETS[i % len(STREETS)]}",
            "city": "Oakridge",
            "state": "CA",
            "zip": "90210",
            "phone": f"(555) 010-{1000 + i:04d}",
            "parentEmail": f"parent.{last.lower()}.{uid[-4:]}@example.com",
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
            "schedule": schedule,
            "referrals": 0,
            "suspensions": 0,
        }

        ref_n = (1 if RNG.random() < 0.18 else 0) if tier == 1 else (RNG.randint(2, 4) if tier == 2 else RNG.randint(4, 7))
        for _ in range(ref_n):
            beh, sev, code = RNG.choice(BEHAVIORS)
            m_iso, m_lbl, m_num = RNG.choice(MONTHS_26)
            day = RNG.randint(3, 25)
            d_str = f"2026-{m_num:02d}-{day:02d}"
            rep = RNG.choice(TEACHERS)
            susp = sev == "Major" and RNG.random() < 0.4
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

        if tardies >= 10 or cuts >= 4 or st["suspensions"] >= 1:
            status = "Active LOP" if RNG.random() < 0.55 else ("Pending Review" if RNG.random() < 0.8 else "Restored")
            lop_cases.append({
                "caseId": f"LOP-{201 + len(lop_cases)}",
                "uid": uid,
                "name": st["name"],
                "fullName": st["fullName"],
                "grade": grade,
                "reason": f"Class Cuts ({cuts})" if cuts >= 4 else (f"Excessive Tardies ({tardies})" if tardies >= 10 else "Major Behavior / Academic Review"),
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

        if tardies >= 6 and RNG.random() < 0.45:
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

        # Generate sample attendance events for attendance workbook tabs
        for e_idx in range(min(6, tardies + cuts)):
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
    """Generic, schema-aware synthetic value generator keyed on exact column header names."""
    h = header.strip()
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

    if not h:
        return ""

    # IDs
    if hl in ("uid", "student uid", "student_uid", "studentuid", "student id", "student_id", "sis number", "local", "id"):
        if "lop" in tab_name.lower() and lop and hl == "id":
            return lop["uid"]
        if "ld" in tab_name.lower() and det and hl == "id":
            return det["uid"]
        if hl == "id" and ("resource" in tab_name.lower() or "support" in tab_name.lower()):
            return f"RES-{row_idx + 101}"
        return st["uid"]
    if "case id" in hl or hl == "case_id":
        return lop["caseId"] if lop else f"LOP-{201 + row_idx}"
    if "incident" in hl and "id" in hl or hl == "incid":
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
    if "state" in hl and ("id" in hl or "number" in hl) or hl in ("ssid", "ed-fi id"):
        return st["stateId"]

    # Names
    if hl in ("first name", "firstname", "legal first name", "first name (optional)", "first_name"):
        return st["first"]
    if hl in ("last name", "lastname", "legal last name", "last name (optional)", "last_name", "last name goes by"):
        return st["last"]
    if hl in ("middle name", "legal middle name"):
        return st["middle"]
    if hl in ("nick name",):
        return st["first"]
    if hl in ("student name", "studentname", "student", "student_name", "legal formatted name", "name"):
        if "counselor" in tab_name.lower() and hl == "name":
            return counselor["name"]
        if "lop" in tab_name.lower() and lop:
            return lop["name"]
        return st["name"]
    if "counselor" in hl and "email" not in hl:
        return st["counselor"]
    if "teacher" in hl and "email" not in hl:
        return teacher["name"]
    if hl in ("staff name", "staff member", "referred by", "user", "uploadername", "display_name", "facilitator"):
        return teacher["display"]
    if hl in ("assigned reviewer", "previous reviewer", "owner", "created by", "updatedby", "updated by", "assigned by", "verified by", "actor", "performedby", "generatedby", "importedby", "imported_by", "requested by", "approved by", "decided_by_email"):
        return admin["email"] if "email" in hl or "@" in admin["email"] else admin["display"]

    # Emails & contact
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

    # Demographics & school
    if hl == "grade":
        return st["grade"]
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

    # Schedule / Courses (USTUDWN COURSE1..TNAME1..ROOM1 etc.)
    m_sched = re.match(r"^(course|tname|room)(\d+)$", hl)
    if m_sched:
        kind, pnum = m_sched.group(1), int(m_sched.group(2))
        per = st["schedule"][(pnum - 1) % len(st["schedule"])]
        if kind == "course":
            return per["course"]
        if kind == "tname":
            return per["teacher"]
        return per["room"]
    if hl in ("course", "course title"):
        return teacher["course"]
    if hl in ("room", "location"):
        return teacher["room"] if hl == "room" else RNG.choice(LOCATIONS)
    if hl == "period":
        return (row_idx % 6) + 1
    if hl == "section id":
        return f"SEC-{100 + (row_idx % 24)}"

    # Period T/C columns in Watch List
    m_per_tc = re.match(r"^period\s*(\d+)\s*(t|c)$", hl)
    if m_per_tc:
        return RNG.randint(0, 3) if m_per_tc.group(2) == "t" else RNG.randint(0, 1)

    # Academics / Special Programs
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
    if hl in ("plan504",):
        return "Y" if st["is504"] else "N"
    if "ell" in hl:
        return "Y" if st["isEl"] else "N"

    # Behavior / Discipline / LOP / Detention
    if hl in ("behavior", "violation", "reasons", "reason", "primary reason", "entryreason", "escort_reason", "existing reasons", "reason for visit"):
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
    if hl == "active":
        return "TRUE"
    if hl == "enabled":
        return "TRUE"
    if hl == "role":
        return ALL_STAFF[row_idx % len(ALL_STAFF)]["role"] if "role" in ALL_STAFF[row_idx % len(ALL_STAFF)] else "teacher"

    # Attendance / Counts / Metrics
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
    if "count" in hl or "total" in hl or "rows" in hl or "students" in hl or "participants" in hl or "occurrences" in hl or "days" in hl or "capacity" in hl or "quantity" in hl or "violations" in hl or "enrolled" in hl or "enrollment" in hl:
        return RNG.randint(1, 35)

    # Dates & Timestamps
    if hl == "month":
        return MONTHS_26[row_idx % len(MONTHS_26)][1]
    if "timestamp" in hl or hl.endswith("at") or "updated" in hl or "imported" in hl or "evaluated" in hl:
        return f"2026-12-{1 + (row_idx % 14):02d}T08:{10 + (row_idx % 45):02d}:00Z"
    if "date" in hl or "expiration" in hl or "as of" in hl:
        return f"2026-12-{1 + (row_idx % 14):02d}"
    if "url" in hl or "link" in hl:
        return "https://example.com/oakridge-demo-document"
    if "code" in hl:
        return ATT_CODES[row_idx % len(ATT_CODES)][0]
    if "category" in hl or "domain" in hl or "scope" in hl or "tier" in hl:
        return RNG.choice(["Attendance", "Behavior", "Tier 1", "Recognition"])
    if "note" in hl or "detail" in hl or "summary" in hl or "description" in hl or "message" in hl or "comment" in hl or "evidence" in hl or "title" in hl:
        return f"Synthetic demo record #{row_idx + 1} for {SCHOOL_NAME}."

    return f"Demo-{row_idx + 1}"


def row_count_for_tab(tab_name: str, data: dict) -> int:
    tl = tab_name.lower()
    if tl in ("stu201", "stu201 25-26", "ustudwn", "student info", "map_student", "reading_levels", "attendance_summary"):
        return len(data["students"])
    if tl in ("ids202", "ids202 25-26", "ids201", "ids201 25-26"):
        return len(data["incidents"])
    if tl in ("attendance_history", "attendance_daily_counts", "attendance_period_code_summary"):
        return min(350, len(data["attendance_events"]))
    if tl in ("grd401", "grd401_current", "map_teacher_roster"):
        return 180
    if tl in ("counselor emails",):
        return len(COUNSELORS)
    if tl in ("pbis_app_users",):
        return len(ALL_STAFF)
    if tl in ("5star_staff", "spartan_lessons", "spartan_lessons_log"):
        return len(TEACHERS)
    if tl in ("5star_grades", "stu601", "stu602"):
        return 4
    if tl in ("schoolyears",):
        return 3
    if tl in ("incidents_by_month_25-26",):
        return 10
    if tl in ("atp401",):
        return 1
    if "lop" in tl:
        return max(12, len(data["lop_cases"]))
    if tl.startswith("ld_"):
        return max(10, len(data["detentions"]))
    return 18


def write_synthetic_workbook(src_path: Path, out_path: Path, data: dict):
    schema = extract_workbook_schema(src_path)
    wb = openpyxl.Workbook()
    # remove default sheet
    wb.remove(wb.active)

    header_fill = PatternFill(start_color="0B2A58", end_color="0B2A58", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True)

    total_rows_written = 0
    for tab_name, headers in schema:
        ws = wb.create_sheet(title=tab_name[:31])
        if not headers:
            headers = ["Demo_Column"]
        ws.append(headers)
        for col_idx in range(1, len(headers) + 1):
            cell = ws.cell(row=1, column=col_idx)
            cell.fill = header_fill
            cell.font = header_font

        # Special clean static tabs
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
            for m, cnt in [("Aug", 14), ("Sep", 23), ("Oct", 29), ("Nov", 21), ("Dec", 18), ("Jan", 20), ("Feb", 19), ("Mar", 15), ("Apr", 11), ("May", 8)]:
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
            for ev in data["attendance_events"][:350]:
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

        n_rows = row_count_for_tab(tab_name, data)
        for r_idx in range(n_rows):
            row = [fill_cell_by_header(h, r_idx, data, tab_name) for h in headers]
            ws.append(row)
            total_rows_written += 1

    out_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(out_path)
    return len(schema), total_rows_written


def main():
    print("🏫 Building interconnected synthetic Oakridge High School dataset...")
    data = build_synthetic_school()
    print(f"   Students: {len(data['students'])}, Incidents: {len(data['incidents'])}, LOP: {len(data['lop_cases'])}, Detentions: {len(data['detentions'])}, Attendance Events: {len(data['attendance_events'])}")

    n_tabs_main, n_rows_main = write_synthetic_workbook(SRC_MAIN, OUT_MAIN, data)
    print(f"   ✓ Wrote {OUT_MAIN.name}: {n_tabs_main} tabs, {n_rows_main:,} synthetic rows")

    n_tabs_att, n_rows_att = write_synthetic_workbook(SRC_ATT, OUT_ATT, data)
    print(f"   ✓ Wrote {OUT_ATT.name}: {n_tabs_att} tabs, {n_rows_att:,} synthetic rows")

    # Save a lightweight manifest for the demo repo
    manifest = {
        "schoolName": SCHOOL_NAME,
        "shortCode": SHORT_CODE,
        "schoolYear": SCHOOL_YEAR,
        "workbooks": [
            {"file": OUT_MAIN.name, "tabs": n_tabs_main, "rows": n_rows_main},
            {"file": OUT_ATT.name, "tabs": n_tabs_att, "rows": n_rows_att},
        ],
    }
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print("✅ Done! Both synthetic demo workbooks are ready.")


if __name__ == "__main__":
    main()
