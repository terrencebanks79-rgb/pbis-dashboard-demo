/* PBIS Portfolio Demo — Deterministic Synthetic School Dataset
 * 100% fictional students, staff, referrals, attendance, LOP, and multi-year trends.
 * Persists user mutations in localStorage with one-click reset.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'pbis_demo_state_v2';

  // Deterministic PRNG (Mulberry32) so every visitor sees a realistic, consistent school
  function createRng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function randInt(rng, min, max) {
    return Math.floor(rng() * (max - min + 1)) + min;
  }

  function makeAvatarSvg(initials, bgColor) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80">' +
      '<rect width="80" height="80" rx="40" fill="' + bgColor + '"/>' +
      '<text x="40" y="47" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="700" font-size="26" fill="#ffffff">' +
      initials +
      '</text></svg>';
    return 'data:image/svg+xml;base64,' + btoa(svg);
  }

  var FIRST_NAMES = [
    'Aiden', 'Maya', 'Mateo', 'Chloe', 'Lucas', 'Sofia', 'Noah', 'Zoe', 'Ethan', 'Camila',
    'Liam', 'Aria', 'Julian', 'Layla', 'Caleb', 'Hannah', 'Gabriel', 'Nora', 'Isaac', 'Elena',
    'Owen', 'Mia', 'Sebastian', 'Avery', 'Jayden', 'Scarlett', 'Daniel', 'Penelope', 'Leo', 'Riley',
    'Adrian', 'Amara', 'Nathan', 'Grace', 'Dylan', 'Victoria', 'Samuel', 'Aubrey', 'Eli', 'Addison',
    'Isaiah', 'Natalie', 'Jaxon', 'Leah', 'Christian', 'Savannah', 'Aaron', 'Audrey', 'Landon', 'Claire',
    'Jordan', 'Skylar', 'Roman', 'Paisley', 'Xavier', 'Everly', 'Dominic', 'Genesis', 'Miles', 'Naomi',
    'Micah', 'Eliana', 'Evan', 'Bella', 'Carlos', 'Kinsley', 'Diego', 'Ruby', 'Malachi', 'Serenity'
  ];

  var LAST_NAMES = [
    'Alvarez', 'Bennett', 'Castillo', 'Delgado', 'Edwards', 'Flores', 'Garcia', 'Hernandez',
    'Ibarra', 'Jenkins', 'Kim', 'Lopez', 'Mendoza', 'Nguyen', 'Ortega', 'Patel', 'Quinn',
    'Ramirez', 'Sanchez', 'Torres', 'Uribe', 'Vargas', 'Walker', 'Xu', 'Young', 'Zamora',
    'Brooks', 'Chavez', 'Diaz', 'Espinoza', 'Foster', 'Gomez', 'Hayes', 'Jimenez', 'Keller',
    'Morales', 'Navarro', 'Ochoa', 'Perez', 'Reyes', 'Salazar', 'Tran', 'Valdez', 'Washington'
  ];

  var AVATAR_COLORS = [
    '#0b2a58', '#1d4ed8', '#0f766e', '#7c3aed', '#b45309', '#be123c', '#0369a1', '#4338ca'
  ];

  var STAFF = {
    admins: [
      { name: 'Dr. Maya Patel', email: 'm.patel@oakridgeusd.edu', role: 'superadmin', title: 'Principal' },
      { name: 'Marcus Vance', email: 'm.vance@oakridgeusd.edu', role: 'admin', title: 'Dean of Students' },
      { name: 'Elena Brooks', email: 'e.brooks@oakridgeusd.edu', role: 'admin', title: 'Assistant Principal' }
    ],
    counselors: [
      { name: 'Elena Rodriguez', email: 'e.rodriguez@oakridgeusd.edu', alpha: 'A–E', caseloadRange: ['A', 'E'] },
      { name: 'David Kim', email: 'd.kim@oakridgeusd.edu', alpha: 'F–L', caseloadRange: ['F', 'L'] },
      { name: 'Priya Nair', email: 'p.nair@oakridgeusd.edu', alpha: 'M–R', caseloadRange: ['M', 'R'] },
      { name: 'Andre Washington', email: 'a.washington@oakridgeusd.edu', alpha: 'S–Z', caseloadRange: ['S', 'Z'] }
    ],
    teachers: [
      { name: 'Jordan Martinez', email: 'j.martinez@oakridgeusd.edu', dept: 'English', room: 'B-204', course: 'English 10' },
      { name: 'Rachel Chen', email: 'r.chen@oakridgeusd.edu', dept: 'Mathematics', room: 'C-112', course: 'Algebra II' },
      { name: 'Devon Brooks', email: 'd.brooks@oakridgeusd.edu', dept: 'Science', room: 'S-105', course: 'Biology' },
      { name: 'Hannah Morales', email: 'h.morales@oakridgeusd.edu', dept: 'Social Studies', room: 'A-118', course: 'US History' },
      { name: 'Trevor Hayes', email: 't.hayes@oakridgeusd.edu', dept: 'Physical Education', room: 'GYM-1', course: 'PE 9/10' },
      { name: 'Natalie Okafor', email: 'n.okafor@oakridgeusd.edu', dept: 'English', room: 'B-208', course: 'AP Literature' },
      { name: 'Samuel Ortiz', email: 's.ortiz@oakridgeusd.edu', dept: 'Mathematics', room: 'C-109', course: 'Geometry' },
      { name: 'Claire Sullivan', email: 'c.sullivan@oakridgeusd.edu', dept: 'Science', room: 'S-201', course: 'Chemistry' },
      { name: 'Kevin Nguyen', email: 'k.nguyen@oakridgeusd.edu', dept: 'CTE', room: 'T-104', course: 'Computer Science' },
      { name: 'Rosa Delgado', email: 'r.delgado@oakridgeusd.edu', dept: 'World Languages', room: 'A-210', course: 'Spanish II' },
      { name: 'Owen Foster', email: 'o.foster@oakridgeusd.edu', dept: 'Visual Arts', room: 'F-102', course: 'Digital Media' },
      { name: 'Brianna Taylor', email: 'b.taylor@oakridgeusd.edu', dept: 'SPED', room: 'D-106', course: 'Learning Lab', isSped: true }
    ]
  };

  var BEHAVIORS = [
    { name: 'Defiance / Non-Compliance', severity: 'Minor', edCode: '48900(k)' },
    { name: 'Class Disruption', severity: 'Minor', edCode: '48900(k)' },
    { name: 'Cell Phone / Technology Misuse', severity: 'Minor', edCode: 'Site Policy' },
    { name: 'Tardy / Truancy Pattern', severity: 'Minor', edCode: 'Attendance' },
    { name: 'Inappropriate Language', severity: 'Minor', edCode: '48900(i)' },
    { name: 'Skipping / Out of Bounds', severity: 'Major', edCode: 'Attendance' },
    { name: 'Verbal Altercation', severity: 'Major', edCode: '48900(a)(1)' },
    { name: 'Physical Aggression', severity: 'Major', edCode: '48900(a)(1)' },
    { name: 'Property Damage / Vandalism', severity: 'Major', edCode: '48900(f)' }
  ];

  var LOCATIONS = ['Classroom', 'Hallway', 'Cafeteria', 'Quad / Courtyard', 'Gymnasium', 'Restroom', 'Parking Lot'];
  var MONTHS = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function buildSeedDatabase() {
    if (global.__PBIS_WORKBOOK_SEED__ && Array.isArray(global.__PBIS_WORKBOOK_SEED__.students)) {
      var cloned = JSON.parse(JSON.stringify(global.__PBIS_WORKBOOK_SEED__));
      cloned.students.forEach(function (st, i) {
        if (!st.avatar) {
          var initials = ((st.firstName || 'S')[0] + (st.lastName || 'T')[0]).toUpperCase();
          st.avatar = makeAvatarSvg(initials, AVATAR_COLORS[i % AVATAR_COLORS.length]);
        }
      });
      return cloned;
    }
    var rng = createRng(20262701);
    var students = [];
    var referrals = [];
    var lopCases = [];
    var detentions = [];
    var checkConnect = [];

    var totalStudents = 140;
    for (var i = 0; i < totalStudents; i++) {
      var first = FIRST_NAMES[i % FIRST_NAMES.length];
      var last = LAST_NAMES[(i * 7 + Math.floor(i / 5)) % LAST_NAMES.length];
      var grade = 9 + (i % 4);
      var id = String(9001001 + i);
      var initials = (first[0] + last[0]).toUpperCase();
      var avatar = makeAvatarSvg(initials, AVATAR_COLORS[i % AVATAR_COLORS.length]);

      var firstLetter = last[0].toUpperCase();
      var counselor = STAFF.counselors.find(function (c) {
        return firstLetter >= c.caseloadRange[0] && firstLetter <= c.caseloadRange[1];
      }) || STAFF.counselors[0];

      // Realistic PBIS Tier distribution: ~80% Tier 1, ~14% Tier 2, ~6% Tier 3
      var tierRoll = rng();
      var tier = tierRoll < 0.79 ? 1 : tierRoll < 0.93 ? 2 : 3;

      var tardies = tier === 1 ? randInt(rng, 0, 3) : tier === 2 ? randInt(rng, 4, 11) : randInt(rng, 10, 22);
      var cuts = tier === 1 ? (rng() < 0.12 ? 1 : 0) : tier === 2 ? randInt(rng, 1, 5) : randInt(rng, 4, 12);
      var absences = tier === 1 ? randInt(rng, 0, 5) : tier === 2 ? randInt(rng, 5, 11) : randInt(rng, 10, 19);
      var gpa = tier === 1
        ? +(2.6 + rng() * 1.4).toFixed(2)
        : tier === 2
          ? +(1.8 + rng() * 1.1).toFixed(2)
          : +(1.1 + rng() * 1.0).toFixed(2);
      var failingCourses = gpa < 1.7 ? randInt(rng, 2, 4) : gpa < 2.2 ? randInt(rng, 1, 2) : 0;

      var isSped = rng() < 0.13;
      var is504 = !isSped && rng() < 0.06;
      var isEl = rng() < 0.18;
      var fiveStarPoints = tier === 1 ? randInt(rng, 25, 110) : tier === 2 ? randInt(rng, 10, 55) : randInt(rng, 0, 25);

      // Assign 6 class periods from fictional teachers
      var schedule = [];
      for (var p = 1; p <= 6; p++) {
        var t = STAFF.teachers[(i + p * 2) % STAFF.teachers.length];
        schedule.push({
          period: p,
          course: t.course,
          teacherName: t.name,
          teacherEmail: t.email,
          room: t.room
        });
      }

      var student = {
        id: id,
        studentId: id,
        firstName: first,
        lastName: last,
        name: last + ', ' + first,
        fullName: first + ' ' + last,
        grade: grade,
        tier: tier,
        gpa: gpa,
        failingCourses: failingCourses,
        tardies: tardies,
        cuts: cuts,
        absences: absences,
        attendanceRate: Math.max(72, Math.min(100, +(100 - absences * 1.15).toFixed(1))),
        chronicAbsent: absences >= 10,
        isSped: isSped,
        is504: is504,
        isEl: isEl,
        counselorName: counselor.name,
        counselorEmail: counselor.email,
        fiveStarPoints: fiveStarPoints,
        avatar: avatar,
        schedule: schedule,
        referralCount: 0,
        suspensionCount: 0,
        lopActive: false
      };

      // Generate referrals based on tier
      var refCount = tier === 1 ? (rng() < 0.18 ? 1 : 0) : tier === 2 ? randInt(rng, 2, 4) : randInt(rng, 4, 8);
      for (var r = 0; r < refCount; r++) {
        var beh = pick(rng, BEHAVIORS);
        var monthIdx = randInt(rng, 0, MONTHS.length - 1);
        var monthNum = 8 + monthIdx;
        var dayNum = randInt(rng, 2, 26);
        var dateIso = '2026-' + String(monthNum).padStart(2, '0') + '-' + String(dayNum).padStart(2, '0');
        var reporter = pick(rng, STAFF.teachers);
        var isSuspended = beh.severity === 'Major' && rng() < 0.42;

        referrals.push({
          id: 'REF-' + String(referrals.length + 1001),
          studentId: id,
          studentName: student.fullName,
          grade: grade,
          date: dateIso,
          month: MONTHS[monthIdx],
          behavior: beh.name,
          severity: beh.severity,
          edCode: beh.edCode,
          location: pick(rng, LOCATIONS),
          period: randInt(rng, 1, 6),
          reporterName: reporter.name,
          reporterEmail: reporter.email,
          actionTaken: isSuspended ? 'Out-of-School Suspension (1 Day)' : (beh.severity === 'Major' ? 'Restorative Conference & Parent Contact' : 'Lunch Detention / Reflection'),
          suspended: isSuspended,
          status: rng() < 0.85 ? 'Resolved' : 'Open'
        });

        student.referralCount += 1;
        if (isSuspended) student.suspensionCount += 1;
      }

      // Generate LOP cases for high-tardy / high-cut / major behavior students
      if (tardies >= 10 || cuts >= 4 || student.suspensionCount >= 1) {
        var lopStatus = rng() < 0.55 ? 'Active LOP' : rng() < 0.8 ? 'Pending Review' : 'Restored';
        student.lopActive = lopStatus === 'Active LOP';
        lopCases.push({
          id: 'LOP-' + String(lopCases.length + 201),
          studentId: id,
          studentName: student.fullName,
          grade: grade,
          scope: cuts >= 4 || tardies >= 10 ? 'attendance' : 'behavior_grades',
          reason: cuts >= 4 ? 'Class Cuts (' + cuts + ')' : tardies >= 10 ? 'Excessive Tardies (' + tardies + ')' : 'Major Behavior / Academic Review',
          status: lopStatus,
          tardies: tardies,
          cuts: cuts,
          failingCourses: failingCourses,
          counselorName: counselor.name,
          assignedReviewer: pick(rng, STAFF.admins).name,
          updatedAt: '2026-12-' + String(randInt(rng, 1, 13)).padStart(2, '0')
        });
      }

      // Lunch detention queue
      if (tardies >= 6 && rng() < 0.45) {
        detentions.push({
          id: 'LD-' + String(detentions.length + 501),
          studentId: id,
          studentName: student.fullName,
          grade: grade,
          date: '2026-12-14',
          reason: 'Tardy Threshold (' + tardies + ' tardies)',
          status: pick(rng, ['Scheduled', 'Attended', 'No-Show', 'Rescheduled']),
          assignedBy: pick(rng, STAFF.admins).name
        });
      }

      // Check & Connect caseload for Tier 2/3 students
      if (tier >= 2 && rng() < 0.55) {
        checkConnect.push({
          id: 'CC-' + String(checkConnect.length + 301),
          studentId: id,
          studentName: student.fullName,
          grade: grade,
          mentorName: counselor.name,
          mentorEmail: counselor.email,
          tier: tier,
          lastCheckIn: '2026-12-' + String(randInt(rng, 5, 13)).padStart(2, '0'),
          goalStatus: pick(rng, ['On Track', 'Needs Follow-Up', 'Improving']),
          weeklyPointsAvg: randInt(rng, 68, 96)
        });
      }

      students.push(student);
    }

    return {
      meta: {
        schoolName: 'Oakridge High School',
        shortCode: 'OHS',
        mascot: 'Titans',
        schoolYear: '26-27',
        tier1SloganShort: 'PRIDE',
        tier1SloganFull: 'Titans Lead With Pride',
        tier1RecognitionProgram: 'Titan 300',
        fiveStarEnabled: true,
        generatedAt: '2026-12-14T08:00:00Z'
      },
      staff: STAFF,
      students: students,
      referrals: referrals,
      lopCases: lopCases,
      detentions: detentions,
      checkConnect: checkConnect,
      historicalYears: [
        {
          schoolYear: '24-25',
          enrollment: 142,
          totalReferrals: 214,
          suspensions: 24,
          chronicAbsentPct: 16.4,
          activeLopPeak: 29,
          monthlyReferrals: { Aug: 18, Sep: 28, Oct: 34, Nov: 26, Dec: 21, Jan: 24, Feb: 22, Mar: 19, Apr: 13, May: 9 }
        },
        {
          schoolYear: '25-26',
          enrollment: 141,
          totalReferrals: 178,
          suspensions: 17,
          chronicAbsentPct: 13.8,
          activeLopPeak: 22,
          monthlyReferrals: { Aug: 14, Sep: 23, Oct: 29, Nov: 21, Dec: 18, Jan: 20, Feb: 19, Mar: 15, Apr: 11, May: 8 }
        }
      ]
    };
  }

  function loadState() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.students) && parsed.students.length > 0) {
          return parsed;
        }
      }
    } catch (e) {}
    var seeded = buildSeedDatabase();
    saveState(seeded);
    return seeded;
  }

  function saveState(state) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch (e) {}
  }

  var db = loadState();

  global.PBIS_DEMO_DB = {
    get: function () {
      return db;
    },
    save: function () {
      saveState(db);
    },
    reset: function () {
      db = buildSeedDatabase();
      saveState(db);
      return db;
    },
    findStudent: function (studentId) {
      var idStr = String(studentId || '').trim();
      return db.students.find(function (s) {
        return String(s.id) === idStr;
      }) || null;
    }
  };
})(window);
