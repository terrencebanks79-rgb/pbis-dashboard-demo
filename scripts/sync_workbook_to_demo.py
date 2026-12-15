#!/usr/bin/env python3
"""
Reads the generated Oakridge High mock Excel workbooks and exports
src/runtime/demo-seed.js so the static web app uses the EXACT same
140 students, 108 incidents, 18 LOP cases, 8 detentions, and staff
as the Excel mock workbooks.
"""

import json
from pathlib import Path
import openpyxl

ROOT = Path(__file__).resolve().parent.parent
MAIN_XLSX = ROOT / "mock-workbooks" / "Oakridge High PBIS Command Center 2026-2027 (DEMO).xlsx"
ATT_XLSX = ROOT / "mock-workbooks" / "Oakridge High PBIS Attendance Data 2026-2027 (DEMO).xlsx"
OUT_JS = ROOT / "src" / "runtime" / "demo-seed.js"


def read_tab_dicts(wb, name):
    if name not in wb.sheetnames:
        return []
    ws = wb[name]
    rows = list(ws.iter_rows(values_only=True))
    if len(rows) < 2:
        return []
    headers = [str(c).strip() if c is not None else "" for c in rows[0]]
    out = []
    for r in rows[1:]:
        d = {}
        for idx, h in enumerate(headers):
            if h and idx < len(r):
                d[h] = r[idx]
        if any(v not in (None, "") for v in d.values()):
            out.append(d)
    return out


def main():
    wb_main = openpyxl.load_workbook(MAIN_XLSX, read_only=True, data_only=True)
    wb_att = openpyxl.load_workbook(ATT_XLSX, read_only=True, data_only=True)

    stu_rows = read_tab_dicts(wb_main, "USTUDWN")
    map_stu = {str(r.get("UID", "")): r for r in read_tab_dicts(wb_main, "Map_Student")}
    att_sum = {str(r.get("UID", "")): r for r in read_tab_dicts(wb_att, "Attendance_Summary")}
    inc_rows = read_tab_dicts(wb_main, "IDS202")
    lop_rows = read_tab_dicts(wb_main, "LOP_Cases")
    ld_rows = read_tab_dicts(wb_main, "LD_Assignments")
    att_hist = read_tab_dicts(wb_att, "Attendance_History")
    users = read_tab_dicts(wb_main, "PBIS_APP_USERS")
    counselors_raw = read_tab_dicts(wb_main, "Counselor Emails")
    hist_25_26 = read_tab_dicts(wb_main, "Incidents_By_Month_25-26")

    wb_main.close()
    wb_att.close()

    # Build staff lists from PBIS_APP_USERS & Counselor Emails
    admins, counselors, teachers = [], [], []
    c_email_map = {str(c.get("Counselor Name", "")): str(c.get("Email", "")) for c in counselors_raw}
    alphas = ["A–E", "F–L", "M–R", "S–Z"]
    alpha_ranges = [["A", "E"], ["F", "L"], ["M", "R"], ["S", "Z"]]
    depts = ["English", "Mathematics", "Science", "Social Studies", "PE", "English", "Mathematics", "Science", "CTE", "World Languages", "Visual Arts", "SPED"]
    rooms = ["B-204", "C-112", "S-105", "A-118", "GYM-1", "B-208", "C-109", "S-201", "T-104", "A-210", "F-102", "D-106"]
    courses = ["English 10", "Algebra II", "Biology", "US History", "PE 9/10", "AP Literature", "Geometry", "Chemistry", "Computer Science", "Spanish II", "Digital Media", "Learning Lab"]

    for u in users:
        role = str(u.get("ROLE", "teacher")).lower()
        item = {"name": str(u.get("DISPLAY_NAME", "")), "email": str(u.get("EMAIL", "")), "role": role}
        if role in ("superadmin", "admin"):
            item["title"] = "Principal" if role == "superadmin" else "Assistant Principal / Dean"
            admins.append(item)
        elif item["email"] in c_email_map.values():
            idx = len(counselors)
            item["alpha"] = alphas[idx % len(alphas)]
            item["caseloadRange"] = alpha_ranges[idx % len(alpha_ranges)]
            counselors.append(item)
        else:
            idx = len(teachers)
            item["dept"] = depts[idx % len(depts)]
            item["room"] = rooms[idx % len(rooms)]
            item["course"] = courses[idx % len(courses)]
            item["isSped"] = item["dept"] == "SPED"
            teachers.append(item)

    # Referrals from IDS202
    referrals = []
    ref_count_by_uid = {}
    susp_count_by_uid = {}
    for idx, r in enumerate(inc_rows):
        uid = str(r.get("UID", r.get("Student UID", f"9001001")))
        date_str = str(r.get("Incident Date", "2026-10-14"))[:10]
        m_num = int(date_str[5:7]) if len(date_str) >= 7 and date_str[5:7].isdigit() else 10
        month_lbl = {8: "Aug", 9: "Sep", 10: "Oct", 11: "Nov", 12: "Dec"}.get(m_num, "Oct")
        sev = str(r.get("Major/Minor", "Minor"))
        susp = sev == "Major" and (idx % 3 == 0)
        beh = str(r.get("Incident Context Code", r.get("Description", "Class Disruption")))
        if beh.startswith("Demo-") or beh.startswith("Synthetic"):
            beh = ["Defiance / Non-Compliance", "Class Disruption", "Cell Phone / Technology Misuse", "Tardy / Truancy Pattern", "Skipping / Out of Bounds", "Verbal Altercation"][idx % 6]
        t_rep = teachers[idx % len(teachers)] if teachers else {"name": "Jordan Martinez", "email": "j.martinez@oakridgeusd.edu"}
        ref_count_by_uid[uid] = ref_count_by_uid.get(uid, 0) + 1
        if susp:
            susp_count_by_uid[uid] = susp_count_by_uid.get(uid, 0) + 1
        referrals.append({
            "id": str(r.get("Incident ID", f"INC-{10001 + idx}")),
            "studentId": uid,
            "studentName": str(r.get("Student Name", map_stu.get(uid, {}).get("Name", f"Student {uid}"))),
            "grade": int(map_stu.get(uid, {}).get("Grade", 9 + (idx % 4))),
            "date": date_str,
            "month": month_lbl,
            "behavior": beh,
            "severity": sev,
            "edCode": "48900(a)(1)" if sev == "Major" else "48900(k)",
            "location": ["Classroom", "Hallway", "Cafeteria", "Quad", "Gymnasium"][idx % 5],
            "period": (idx % 6) + 1,
            "reporterName": t_rep["name"],
            "reporterEmail": t_rep["email"],
            "actionTaken": "Out-of-School Suspension (1 Day)" if susp else ("Restorative Conference" if sev == "Major" else "Lunch Detention"),
            "suspended": susp,
            "status": "Resolved" if idx % 6 != 0 else "Open",
        })

    # LOP cases from LOP_Cases
    lop_cases = []
    active_lop_uids = set()
    for idx, r in enumerate(lop_rows):
        uid = str(r.get("ID", f"9001001"))
        status = str(r.get("Status", "Active LOP"))
        if status == "Active LOP":
            active_lop_uids.add(uid)
        lop_cases.append({
            "id": f"LOP-{201 + idx}",
            "studentId": uid,
            "studentName": str(r.get("Name", "")),
            "grade": int(r.get("Grade", 10)),
            "scope": "attendance" if idx % 3 != 0 else "behavior_grades",
            "reason": str(r.get("Reasons", "Excessive Tardies / Cuts")),
            "status": status,
            "tardies": int(att_sum.get(uid, {}).get("Tardies", 10) or 10),
            "cuts": int(att_sum.get(uid, {}).get("Cuts", 3) or 3),
            "failingCourses": int(r.get("Fs", 1) or 0),
            "counselorName": str(r.get("Counselor", "Elena Rodriguez")),
            "assignedReviewer": admins[idx % len(admins)]["name"] if admins else "Dr. Maya Patel",
            "updatedAt": str(r.get("Entry Date", "2026-12-10"))[:10],
            "expirationDate": str(r.get("Expiration Date", "2027-01-29"))[:10],
        })

    # Detentions from LD_Assignments
    detentions = []
    for idx, r in enumerate(ld_rows):
        detentions.append({
            "id": str(r.get("LD_ID", f"LD-{501 + idx}")),
            "studentId": str(r.get("UID", "9001001")),
            "studentName": str(r.get("Student Name", "")),
            "grade": int(r.get("Grade", 10)),
            "date": str(r.get("Serve Date", "2026-12-16"))[:10],
            "reason": str(r.get("Behavior", "Tardy Threshold")),
            "status": str(r.get("Status", "Assigned")),
            "assignedBy": str(r.get("Assigned By", "m.vance@oakridgeusd.edu")),
        })

    # Students from USTUDWN + Map_Student + Attendance_Summary
    students = []
    check_connect = []
    for idx, r in enumerate(stu_rows):
        uid = str(r.get("UID", f"9001001"))
        first = str(r.get("FIRSTNAME", "Student"))
        last = str(r.get("LASTNAME", str(idx + 1)))
        grade = int(r.get("GRADE", 9 + (idx % 4)))
        ms = map_stu.get(uid, {})
        asum = att_sum.get(uid, {})
        tardies = int(asum.get("Tardies", 2) or 0)
        cuts = int(asum.get("Cuts", 0) or 0)
        absences = max(cuts, min(19, tardies // 2 + cuts))
        ref_c = ref_count_by_uid.get(uid, 0)
        susp_c = susp_count_by_uid.get(uid, 0)
        tier = 3 if (ref_c >= 4 or susp_c >= 1 or tardies >= 14) else (2 if (ref_c >= 2 or tardies >= 6 or cuts >= 2) else 1)
        is_sped = str(ms.get("IEP", "N")).upper() == "Y"
        is_504 = str(ms.get("Plan504", "N")).upper() == "Y"
        is_el = (idx % 6 == 0)
        gpa = round(3.4 - (tier - 1) * 0.8 - (idx % 5) * 0.12, 2)
        failing = 2 if gpa < 1.8 else (1 if gpa < 2.2 else 0)

        c_name = str(ms.get("Counselor", counselors[0]["name"] if counselors else "Elena Rodriguez"))
        c_obj = next((c for c in counselors if c["name"].split()[0] in c_name or c_name.split(",")[0] in c["name"]), counselors[0])

        schedule = []
        for p in range(1, 7):
            t_obj = teachers[(idx + p * 2) % len(teachers)]
            schedule.append({
                "period": p,
                "course": str(r.get(f"COURSE{p}", t_obj["course"])),
                "teacherName": t_obj["name"],
                "teacherEmail": t_obj["email"],
                "room": str(r.get(f"ROOM{p}", t_obj["room"])),
            })

        st = {
            "id": uid,
            "studentId": uid,
            "firstName": first,
            "lastName": last,
            "name": f"{last}, {first}",
            "fullName": f"{first} {last}",
            "grade": grade,
            "tier": tier,
            "gpa": max(1.0, min(4.0, gpa)),
            "failingCourses": failing,
            "tardies": tardies,
            "cuts": cuts,
            "absences": absences,
            "attendanceRate": round(max(72.0, min(100.0, 100.0 - absences * 1.15)), 1),
            "chronicAbsent": absences >= 10,
            "isSped": is_sped,
            "is504": is_504,
            "isEl": is_el,
            "counselorName": c_obj["name"],
            "counselorEmail": c_obj["email"],
            "fiveStarPoints": max(5, 95 - tier * 20 + (idx % 25)),
            "schedule": schedule,
            "referralCount": ref_c,
            "suspensionCount": susp_c,
            "lopActive": uid in active_lop_uids,
        }
        students.append(st)

        if tier >= 2 and len(check_connect) < 24:
            check_connect.append({
                "id": f"CC-{301 + len(check_connect)}",
                "studentId": uid,
                "studentName": st["fullName"],
                "grade": grade,
                "mentorName": c_obj["name"],
                "mentorEmail": c_obj["email"],
                "tier": tier,
                "lastCheckIn": f"2026-12-{5 + (idx % 9):02d}",
                "goalStatus": ["On Track", "Needs Follow-Up", "Improving"][idx % 3],
                "weeklyPointsAvg": 72 + (idx % 24),
            })

    hist_monthly_25 = {str(r.get("Month", "")): int(r.get("Count", 0) or 0) for r in hist_25_26}

    seed = {
        "meta": {
            "schoolName": "Oakridge High School",
            "shortCode": "OHS",
            "mascot": "Titans",
            "schoolYear": "26-27",
            "tier1SloganShort": "PRIDE",
            "tier1SloganFull": "Titans Lead With Pride",
            "tier1RecognitionProgram": "Titan 300",
            "fiveStarEnabled": True,
            "source": "Synced directly from Oakridge High DEMO Excel Workbooks (129 tabs)",
            "generatedAt": "2026-12-14T08:00:00Z",
        },
        "staff": {"admins": admins, "counselors": counselors, "teachers": teachers},
        "students": students,
        "referrals": referrals,
        "lopCases": lop_cases,
        "detentions": detentions,
        "checkConnect": check_connect,
        "attendanceEvents": att_hist[:200],
        "historicalYears": [
            {
                "schoolYear": "24-25",
                "enrollment": 142,
                "totalReferrals": 214,
                "suspensions": 24,
                "chronicAbsentPct": 16.4,
                "activeLopPeak": 29,
                "monthlyReferrals": {"Aug": 18, "Sep": 28, "Oct": 34, "Nov": 26, "Dec": 21, "Jan": 24, "Feb": 22, "Mar": 19, "Apr": 13, "May": 9},
            },
            {
                "schoolYear": "25-26",
                "enrollment": 141,
                "totalReferrals": sum(hist_monthly_25.values()) or 178,
                "suspensions": 17,
                "chronicAbsentPct": 13.8,
                "activeLopPeak": 22,
                "monthlyReferrals": hist_monthly_25 or {"Aug": 14, "Sep": 23, "Oct": 29, "Nov": 21, "Dec": 18},
            },
        ],
    }

    OUT_JS.write_text(
        "/* Auto-generated from Oakridge High DEMO Excel Workbooks */\nwindow.__PBIS_WORKBOOK_SEED__ = "
        + json.dumps(seed, separators=(",", ":"))
        + ";\n",
        encoding="utf-8",
    )
    print(f"✓ Synced {OUT_JS.name}: {len(students)} students, {len(referrals)} referrals, {len(lop_cases)} LOP cases, {len(detentions)} detentions, {len(teachers)} teachers, {len(counselors)} counselors, {len(admins)} admins.")


if __name__ == "__main__":
    main()
