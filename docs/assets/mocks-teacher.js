/* PBIS Portfolio Demo — Teacher Dashboard Mock RPCs */
(function (global) {
  'use strict';

  global.PBIS_DEMO_RPC = global.PBIS_DEMO_RPC || {};

  var activePasses = [
    {
      passId: 'PASS-101',
      studentUid: '800003',
      studentName: 'Mateo Castillo',
      grade: '11',
      period: '3',
      course: 'English 10',
      room: 'B-204',
      destination: 'Restroom',
      durationMinutes: 6,
      createdAt: new Date(Date.now() - 3 * 60000).toISOString(),
      scheduledReturnAt: new Date(Date.now() + 3 * 60000).toISOString(),
      status: 'active',
      overdueMinutes: 0
    }
  ];

  var kudosFeed = [
    { id: 'K-1', from: 'Rachel Chen', to: 'Jordan Martinez', message: 'Thanks for sharing the PRIDE hallway slides with the 10th grade team!', date: '2026-12-13' },
    { id: 'K-2', from: 'Dr. Maya Patel', to: 'Jordan Martinez', message: 'Awesome student engagement during walkthrough today!', date: '2026-12-11' },
    { id: 'K-3', from: 'Elena Rodriguez', to: 'Devon Brooks', message: 'Appreciate the quick check-in on Mateo this week.', date: '2026-12-10' }
  ];

  var recentInteractions = [
    { id: 'INT-1', uid: '800005', studentName: 'Lucas Edwards', type: 'Positive Check-In', note: 'Praised strong essay draft and on-time arrival.', date: '2026-12-13', staff: 'Jordan Martinez' },
    { id: 'INT-2', uid: '800011', studentName: 'Liam Lopez', type: 'Parent Phone Call', note: 'Discussed tardy plan and upcoming unit quiz.', date: '2026-12-11', staff: 'Jordan Martinez' }
  ];

  function getTeacherStudents(db, teacherEmail) {
    var matches = db.students.filter(function (s) {
      return (s.schedule || []).some(function (p) { return p.teacherEmail === teacherEmail; });
    });
    return matches.length ? matches : db.students.slice(0, 32);
  }

  function buildStudentScheduleAndGrades(s, teacherEmail) {
    var gradesList = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F'];
    var baseIdx = s.gpa >= 3.5 ? 0 : s.gpa >= 3.0 ? 2 : s.gpa >= 2.4 ? 4 : s.gpa >= 1.9 ? 6 : 8;
    var sched = (s.schedule || []).map(function (c, i) {
      var gIdx = Math.min(gradesList.length - 1, Math.max(0, baseIdx + ((i % 3) - 1)));
      var letter = gradesList[gIdx];
      var pct = Math.max(52, Math.min(98, 96 - gIdx * 4));
      var tCount = Math.max(0, Math.floor(s.tardies / 6) + (i < (s.tardies % 6) ? 1 : 0));
      var cCount = Math.max(0, Math.floor(s.cuts / 6) + (i < (s.cuts % 6) ? 1 : 0));
      var aCount = Math.max(0, Math.floor(s.absences / 6) + (i < (s.absences % 6) ? 1 : 0));
      return {
        period: Number(c.period || (i + 1)),
        course: c.course || 'Core Course',
        teacher: c.teacherName || 'Oakridge Faculty',
        tName: c.teacherName || 'Oakridge Faculty',
        teacherEmail: c.teacherEmail || '',
        room: c.room || 'B-101',
        grade: letter,
        mark: letter,
        pct: pct,
        canOverride: !!(teacherEmail && c.teacherEmail === teacherEmail),
        tardies: tCount,
        cuts: cCount,
        absences: aCount,
        isCurrentClass: !!(teacherEmail && c.teacherEmail === teacherEmail)
      };
    });
    return sched;
  }

  function buildStudentIncidents(s, db) {
    return db.referrals
      .filter(function (r) { return String(r.studentId) === String(s.id); })
      .map(function (r) {
        return {
          id: r.id,
          date: r.date,
          incidentDate: r.date,
          incDateFmt: r.date,
          behavior: r.behavior,
          category: r.behavior,
          violation: r.behavior,
          viols: r.behavior,
          major: r.behavior,
          severity: r.severity,
          location: r.location,
          reporter: r.reporterName,
          action: r.actionTaken,
          dispositions: [r.actionTaken],
          isPending: r.status === 'Open',
          status: r.status,
          daysOpen: r.status === 'Open' ? 3 : 0,
          semester: 'S1'
        };
      });
  }

  function resolveViewAsTeacherEmail(explicitViewAs) {
    if (explicitViewAs) return String(explicitViewAs).trim();
    try {
      var sp = new URLSearchParams(global.location.search || '');
      var q = sp.get('viewas') || sp.get('teacher') || '';
      if (q) return q.trim();
    } catch (e) {}
    return '';
  }

  function buildTeacherDashboard(viewAs) {
    var db = global.PBIS_DEMO_DB.get();
    var targetEmail = resolveViewAsTeacherEmail(viewAs);
    var teacher = db.staff.teachers.find(function (t) {
      return targetEmail && (t.email.toLowerCase() === targetEmail.toLowerCase() || t.name.toLowerCase() === targetEmail.toLowerCase());
    }) || db.staff.teachers[0];

    var rosterStudents = getTeacherStudents(db, teacher.email);
    var myRefs = db.referrals.filter(function (r) { return r.reporterEmail === teacher.email; });
    if (myRefs.length < 4) myRefs = db.referrals.slice(0, 8);

    var rosterSummary = rosterStudents.map(function (s, idx) {
      var fullRows = buildStudentScheduleAndGrades(s, teacher.email);
      var myRow = fullRows.find(function (p) { return p.teacherEmail === teacher.email; }) || fullRows[0] || { period: (idx % 6) + 1, course: teacher.course, room: teacher.room, tardies: s.tardies, cuts: s.cuts, absences: s.absences, grade: 'B' };
      var pNum = Number(myRow.period || ((idx % 6) + 1));
      var lop = db.lopCases.find(function (c) { return c.studentId === s.id && c.status === 'Active LOP'; });
      var incs = buildStudentIncidents(s, db);
      var readGrade = Math.max(6, Math.min(12, s.grade - (s.isSped ? 2 : (s.isEl ? 1 : 0))));
      // Add 3 upcoming birthdays within the next 14 days (relative to Dec 14)
      var bday = idx === 1 ? '12-16' : idx === 4 ? '12-20' : idx === 9 ? '12-25' : '';
      return {
        id: s.id,
        uid: s.id,
        name: s.name,
        fullName: s.fullName,
        grade: String(s.grade),
        period: String(pNum),
        periods: [{ period: pNum, course: myRow.course, room: myRow.room, teacher: teacher.name, tardies: myRow.tardies, cuts: myRow.cuts, absences: myRow.absences }],
        schedule: fullRows,
        allCourseGrades: fullRows,
        courseGrades: fullRows,
        classAttendance: fullRows,
        _allClassAttendanceLoaded: true,
        course: myRow.course,
        room: myRow.room,
        counselor: s.counselorName,
        counselorEmail: s.counselorEmail,
        readingLevel: 'Grade ' + readGrade,
        readingGradeLevel: readGrade,
        gpa: s.gpa,
        gradeMark: myRow.grade,
        tardies: s.tardies,
        cuts: s.cuts,
        absences: s.absences,
        attendanceRate: s.attendanceRate,
        referrals: incs.length,
        incidents: incs,
        suspensions: s.suspensionCount,
        tier: s.tier,
        iep: s.isSped,
        plan504: s.is504,
        el: s.isEl,
        hasLOP: !!lop,
        escortOnly: s.tier === 3,
        fiveStarPoints: s.fiveStarPoints,
        birthday: bday,
        photoUrl: s.avatar
      };
    });

    var myLOP = rosterSummary.filter(function (s) { return s.hasLOP; }).map(function (s) {
      return { id: s.uid, uid: s.uid, name: s.name, grade: s.grade, period: s.period, status: 'ACTIVE', expiration: '2027-01-29' };
    });

    var myEscort = rosterSummary.filter(function (s) { return s.escortOnly; }).map(function (s) {
      return { id: s.uid, uid: s.uid, name: s.name, grade: s.grade, period: s.period, status: 'ACTIVE ESCORT', entryReason: 'Safety / Restorative Plan' };
    });

    var myWatch = rosterSummary.filter(function (s) { return s.tier >= 2; }).slice(0, 10);
    var myLunch = db.detentions.slice(0, 6).map(function (d) {
      return { id: d.studentId, uid: d.studentId, name: d.studentName, grade: String(d.grade), date: d.date, status: d.status, reason: d.reason };
    });

    var violMap = {};
    myRefs.forEach(function (r) { violMap[r.behavior] = (violMap[r.behavior] || 0) + 1; });
    var topViolations = Object.keys(violMap).map(function (k) {
      return { name: k, label: k, viol: k, violation: k, type: k, count: violMap[k], s1: violMap[k], s2: 0, change: 0 };
    }).sort(function (a, b) { return b.count - a.count; });

    // Deduplicate studentsReferred by uid so each student appears once with accurate counts & last violation
    var refByStu = {};
    myRefs.forEach(function (r) {
      var k = String(r.studentId);
      if (!refByStu[k]) {
        refByStu[k] = {
          uid: k,
          id: k,
          name: r.studentName,
          studentName: r.studentName,
          grade: String(r.grade),
          count: 0,
          totalCount: 0,
          myCount: 0,
          s1: 0,
          s2: 0,
          latestDate: r.date,
          lastViolation: r.behavior,
          behavior: r.behavior
        };
      }
      refByStu[k].count += 1;
      refByStu[k].totalCount += 1;
      refByStu[k].myCount += 1;
      refByStu[k].s1 += 1;
      if (r.date >= refByStu[k].latestDate) {
        refByStu[k].latestDate = r.date;
        refByStu[k].lastViolation = r.behavior;
        refByStu[k].behavior = r.behavior;
      }
    });
    var studentsReferred = Object.keys(refByStu).map(function (k) { return refByStu[k]; }).sort(function (a, b) { return b.count - a.count; });

    // Ensure at least 3 open/pending items in Referral Pipeline Submitted lane
    var recentList = myRefs.slice(0, 15).map(function (r, idx) {
      var isPending = idx < 3 || r.status === 'Open';
      return {
        id: r.id,
        uid: r.studentId,
        student: r.studentName,
        name: r.studentName,
        studentName: r.studentName,
        grade: String(r.grade),
        viol: r.behavior,
        violation: r.behavior,
        behavior: r.behavior,
        action: isPending ? 'Pending Dean Review' : r.actionTaken,
        officeAction: isPending ? 'Pending Dean Review' : r.actionTaken,
        outcome: isPending ? 'Submitted' : r.actionTaken,
        disposition: isPending ? 'Pending' : r.actionTaken,
        by: isPending ? 'Jordan Martinez' : 'Marcus Vance (Dean)',
        date: r.date,
        dateFmt: r.date,
        status: isPending ? 'Pending' : 'Closed',
        isPending: isPending
      };
    });

    var periodBreakdown = [1, 2, 3, 4, 5, 6].map(function (p) {
      var pRefs = myRefs.filter(function (r) { return Number(r.period) === p; });
      var uniq = {};
      pRefs.forEach(function (r) { uniq[r.studentId] = true; });
      return { period: String(p), totalRefs: pRefs.length, count: pRefs.length, referrals: pRefs.length, students: Object.keys(uniq).length, uniqueStudents: Object.keys(uniq).length };
    });

    var totalPoints = rosterSummary.reduce(function (sum, s) { return sum + Math.round(s.fiveStarPoints / 3); }, 0);
    var ratio = myRefs.length ? (totalPoints / myRefs.length).toFixed(1) : String(totalPoints);

    return {
      email: teacher.email,
      staffKey: teacher.name.toLowerCase(),
      displayName: teacher.name,
      department: teacher.dept,
      room: teacher.room,
      currentSemester: 'S1',
      hasData: true,
      myReferrals: myRefs.length,
      topViolations: topViolations,
      studentsReferred: studentsReferred,
      myWatchStudents: myWatch,
      myLOP: myLOP,
      myEscort: myEscort,
      myLunchDet: myLunch,
      myLunchDetHistory: myLunch,
      recentInterventions: recentInteractions,
      struggling: rosterSummary.filter(function (s) { return s.gpa < 2.0; }).slice(0, 8),
      mySpartan300: rosterSummary.filter(function (s) { return s.fiveStarPoints >= 50; }).slice(0, 10),
      myPassData: { issued: 28, expired: 2, timeLost: '01:42:00', rank: '#4 of 72' },
      myPassViolators: rosterSummary.filter(function (s) { return s.tardies >= 8; }).slice(0, 4),
      passRestrictionStudents: myEscort,
      teacherActivePasses: activePasses,
      myPointsGiven: totalPoints,
      ratio: ratio,
      myLessons: 11,
      lessonRankStr: '91.7% Complete',
      cleanPct: '82.4',
      schoolTotalODRs: db.referrals.length,
      schoolTopViols: topViolations,
      topEarners: rosterSummary.slice().sort(function (a, b) { return b.fiveStarPoints - a.fiveStarPoints; }).slice(0, 8),
      kudosFeed: kudosFeed,
      pointsByWeek: [42, 56, 61, 74],
      recognitionTrend: 'up',
      recognitionPct: 86,
      myKudosReceived: kudosFeed.filter(function (k) { return k.to === teacher.name; }),
      turnAroundStudents: rosterSummary.filter(function (s) { return s.tier === 2; }).slice(0, 4),
      rosterSummary: rosterSummary,
      suggestedRecognitions: rosterSummary.filter(function (s) { return s.tardies <= 2 && s.referrals === 0; }).slice(0, 5),
      earlyWarningStudents: rosterSummary.filter(function (s) { return s.absences >= 8 || s.gpa < 1.8; }).slice(0, 6),
      referralClosure: {
        total: myRefs.length,
        recent: recentList.length,
        pending: recentList.filter(function (x) { return x.isPending; }).length,
        closed: recentList.filter(function (x) { return !x.isPending; }).length,
        older: Math.max(0, myRefs.length - recentList.length),
        avgDaysAgo: 3,
        byType: topViolations,
        recentList: recentList
      },
      yoy: { months: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'], curr: [210, 345, 420, 310, 250], prev: [240, 385, 460, 340, 290], pctChange: '-10.5' },
      periodBreakdown: periodBreakdown,
      repeatVisitors: studentsReferred.filter(function (s) { return s.count >= 2; }).slice(0, 6),
      myViolationTrend: topViolations,
      recentTeacherInteractions: recentInteractions,
      tier23SupportByUid: {},
      supportTodayByUid: {},
      support7ByUid: {},
      parentContactTodayByUid: {},
      parentContact7ByUid: {},
      supportMetrics: { totalInteractions: recentInteractions.length, parentContacts: 4, positiveCheckIns: 9 },
      morningPulse: [
        { type: 'info', title: 'PRIDE Weekly Focus: Respectful Transitions', detail: '3-minute advisory slide deck ready for Period 2.' },
        { type: 'watch', title: myEscort.length + ' Escort Protocol Student(s) on Roster', detail: 'Check before issuing independent hallway passes.' }
      ],
      teacherHomePayload: {
        todayThree: myWatch.slice(0, 3).map(function (s, idx) {
          return { uid: s.uid, name: s.name, grade: s.grade, rank: idx + 1, tag: s.escortOnly ? 'restriction' : 'support', badgeType: s.escortOnly ? 'red' : 'blue', title: s.name + ' — Quick Check-In', reason: s.escortOnly ? 'Escort protocol active' : 'Recent tardy/attendance shift', actionLabel: 'Check in' };
        })
      },
      dataFreshness: {
        syncTime: '12/14/2026 @ 8:00 AM',
        generatedAt: '2026-12-14T08:00:00Z',
        sources: [
          { name: 'Behavior', status: 'current', updatedAt: '2026-12-14' },
          { name: 'Attendance', status: 'current', updatedAt: '2026-12-14' },
          { name: 'Grades', status: 'current', updatedAt: '2026-12-08' },
          { name: 'Roster', status: 'current', updatedAt: '2026-12-14' }
        ],
        staleCount: 0,
        missingCount: 0
      },
      syncTime: '12/14/2026 @ 8:00 AM',
      fiveStarEnabled: true,
      siteBranding: global.__SITE_BRANDING__ || db.meta,
      _payloadProfile: 'full',
      _fullPayloadDeferred: false
    };
  }

  Object.assign(global.PBIS_DEMO_RPC, {
    getTeacherDashboardBootstrap: function (viewAs) {
      var dash = buildTeacherDashboard(viewAs);
      return {
        dashboard: dash,
        deansList: global.PBIS_DEMO_RPC.getDeansList(),
        fiveStarEnabled: true,
        siteBranding: dash.siteBranding
      };
    },
    getTeacherDashboardData: function () {
      return buildTeacherDashboard();
    },
    getTeacherDashboardDataAs: function (viewAs) {
      return buildTeacherDashboard(viewAs);
    },
    getDeansList: function () {
      var db = global.PBIS_DEMO_DB.get();
      return {
        ok: true,
        rows: db.referrals.slice(0, 10).map(function (r) {
          return { id: r.id, uid: r.studentId, studentName: r.studentName, grade: r.grade, date: r.date, behavior: r.behavior, status: r.status };
        })
      };
    },
    getTeacherSchoolContextPayload: function () {
      var db = global.PBIS_DEMO_DB.get();
      return {
        ok: true,
        payload: {
          schoolTotalODRs: db.referrals.length,
          yoy: { months: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'], curr: [12, 18, 22, 16, 11], prev: [15, 22, 27, 20, 15], pctChange: '-16.2' },
          byTheNumbers: { enrollment: db.students.length, referrals: db.referrals.length, zeroOnePct: 81.4 },
          deptAvg: { dept: 'English', avgReferrals: 6.2, myReferrals: 5 },
          deptTable: [
            { dept: 'English', avg: 6.2 },
            { dept: 'Mathematics', avg: 7.4 },
            { dept: 'Science', avg: 5.8 },
            { dept: 'Social Studies', avg: 4.9 }
          ],
          syncTime: '12/14/2026 @ 8:00 AM',
          _schoolContextLoaded: true
        }
      };
    },
    getTeacherReferralPayload: function (viewAs) {
      var dash = buildTeacherDashboard(viewAs);
      return { ok: true, payload: { myReferrals: dash.myReferrals, studentsReferred: dash.studentsReferred, topViolations: dash.topViolations } };
    },
    getTeacherReferralStudentSemesterCounts: function () {
      var db = global.PBIS_DEMO_DB.get();
      var counts = {};
      var schoolTotals = {};
      db.students.forEach(function (s) {
        counts[s.id] = { s1: s.referralCount, s2: 0 };
        schoolTotals[s.id] = s.referralCount;
      });
      return { ok: true, counts: counts, schoolTotals: schoolTotals };
    },
    getTeacherInterventionEscortPayload: function (viewAs) {
      var dash = buildTeacherDashboard(viewAs);
      return { ok: true, myEscort: dash.myEscort, myLOP: dash.myLOP, myWatchStudents: dash.myWatchStudents };
    },
    getTeacherRosterClassAttendance: function (uids) {
      var db = global.PBIS_DEMO_DB.get();
      var teacher = db.staff.teachers[0] || { email: 'j.martinez@oakridgeusd.edu' };
      var byUid = {};
      var gradesByUid = {};
      var targetIds = Array.isArray(uids) && uids.length ? uids : db.students.slice(0, 170).map(function (s) { return s.id; });
      targetIds.forEach(function (rawId) {
        var uid = String(rawId || '').trim();
        var s = global.PBIS_DEMO_DB.findStudent(uid);
        if (!s) return;
        var rows = buildStudentScheduleAndGrades(s, teacher.email);
        byUid[uid] = rows;
        gradesByUid[uid] = rows;
      });
      return { ok: true, byUid: byUid, gradesByUid: gradesByUid };
    },
    getTeacherStudentClassAttendance: function (uid) {
      var s = global.PBIS_DEMO_DB.findStudent(uid);
      if (!s) return { ok: true, rows: [], classAttendance: [] };
      var db = global.PBIS_DEMO_DB.get();
      var teacher = db.staff.teachers[0] || { email: 'j.martinez@oakridgeusd.edu' };
      var rows = buildStudentScheduleAndGrades(s, teacher.email);
      return { ok: true, uid: s.id, rows: rows, classAttendance: rows };
    },
    getTeacherRosterSupportAlerts: function () {
      return { ok: true, alerts: [] };
    },
    getTeacherStudentAcademicSnapshot: function (uid) {
      var db = global.PBIS_DEMO_DB.get();
      var st = global.PBIS_DEMO_DB.findStudent(uid);
      if (!st) return { ok: true, courses: [], grades: [], allCourseGrades: [], classAttendance: [], schedule: [], gpa: 0 };
      var teacher = db.staff.teachers[0] || { email: 'j.martinez@oakridgeusd.edu' };
      var rows = buildStudentScheduleAndGrades(st, teacher.email);
      var readGrade = Math.max(6, Math.min(12, st.grade - (st.isSped ? 2 : (st.isEl ? 1 : 0))));
      return {
        ok: true,
        uid: st.id,
        gpa: st.gpa,
        failingCourses: st.failingCourses,
        counselor: st.counselorName,
        counselorEmail: st.counselorEmail,
        readingLevel: 'Grade ' + readGrade,
        courses: rows,
        grades: rows,
        courseGrades: rows,
        allCourseGrades: rows,
        schedule: rows,
        classAttendance: rows,
        incidents: buildStudentIncidents(st, db),
        sourceStatus: {
          attendance: { ok: true, error: '' },
          grades: { ok: true, error: '' }
        }
      };
    },
    getTeacherTardyQuarterComparison: function () {
      return {
        ok: true,
        quarters: [
          { label: 'Q1', total: 48, days: 43, current: false, periods: { 1: 12, 2: 9, 3: 14, 4: 6, 5: 4, 6: 3 } },
          { label: 'Q2', total: 36, days: 39, current: true, periods: { 1: 8, 2: 7, 3: 11, 4: 5, 5: 3, 6: 2 } },
          { label: 'Q3', total: 0, days: 0, current: false, periods: {} },
          { label: 'Q4', total: 0, days: 0, current: false, periods: {} }
        ],
        q1: 48,
        q2: 36,
        deltaPct: -25.0
      };
    },
    getTeacherDashboardPassState: function () {
      return { ok: true, activePasses: activePasses, recentPasses: activePasses };
    },
    issueTeacherDashboardPass: function (req) {
      var pass = {
        passId: 'PASS-' + (100 + activePasses.length + 1),
        studentUid: String((req && req.studentUid) || '800001'),
        studentName: (req && req.studentName) || 'Aiden Alvarez',
        grade: String((req && req.grade) || '10'),
        period: String((req && req.period) || '3'),
        course: (req && req.course) || 'English 10',
        room: 'B-204',
        destination: (req && req.destination) || 'Restroom',
        durationMinutes: Number((req && req.durationMinutes) || 6),
        createdAt: new Date().toISOString(),
        scheduledReturnAt: new Date(Date.now() + 6 * 60000).toISOString(),
        status: 'active',
        overdueMinutes: 0
      };
      activePasses.unshift(pass);
      return { ok: true, pass: pass, activePasses: activePasses };
    },
    returnTeacherDashboardPass: function (passId) {
      activePasses = activePasses.filter(function (p) { return p.passId !== passId; });
      return { ok: true, activePasses: activePasses };
    },
    logTeacherInteraction: function (payload) {
      var rec = {
        id: 'INT-' + (recentInteractions.length + 1),
        uid: (payload && payload.uid) || '',
        studentName: (payload && payload.studentName) || 'Student',
        type: (payload && payload.type) || 'Check-In',
        note: (payload && payload.note) || 'Logged in portfolio demo.',
        date: '2026-12-14',
        staff: 'Jordan Martinez'
      };
      recentInteractions.unshift(rec);
      return { ok: true, interaction: rec, recentTeacherInteractions: recentInteractions };
    },
    postKudos: function (payload) {
      var item = {
        id: 'K-' + (kudosFeed.length + 1),
        from: 'Jordan Martinez',
        to: (payload && (payload.to || payload.recipient)) || 'Oakridge Staff',
        message: (payload && payload.message) || 'Great teamwork!',
        date: '2026-12-14'
      };
      kudosFeed.unshift(item);
      return { ok: true, kudos: item, kudosFeed: kudosFeed };
    },
    getSupportResources: function () {
      return {
        ok: true,
        resources: [
          { id: 'RES-1', title: 'PRIDE Classroom Expectations Poster (PDF)', category: 'Tier 1', updatedAt: '2026-09-01' },
          { id: 'RES-2', title: 'Restorative Conversation Quick Guide', category: 'Tier 2', updatedAt: '2026-10-12' },
          { id: 'RES-3', title: 'Passing Period Active Supervision Map', category: 'Schoolwide', updatedAt: '2026-11-03' }
        ]
      };
    },
    teacherOverrideOwnGrade: function () {
      return { ok: true, message: 'Demo Mode: Grade override saved locally.' };
    },
    clearTeacherDashboardCache: function () {
      return { ok: true, message: 'Demo Mode: Cache refreshed.' };
    },
    warmTeacherClassAttendanceIndex: function () {
      return { ok: true };
    },
    exportDataToGoogleSheet: function () {
      return { ok: true, demoSimulated: true, message: 'Demo Mode: Google Sheet export simulated.' };
    },
    uploadSupportResource: function () {
      return { ok: true, demoSimulated: true, message: 'Demo Mode: Resource upload simulated.' };
    }
  });
})(window);
