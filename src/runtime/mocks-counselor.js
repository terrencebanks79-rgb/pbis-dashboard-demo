/* PBIS Portfolio Demo — Counselor Dashboard Mock RPCs */
(function (global) {
  'use strict';

  global.PBIS_DEMO_RPC = global.PBIS_DEMO_RPC || {};

  function buildCounselorStudent(s, db) {
    var lop = db.lopCases.find(function (c) { return c.studentId === s.id && c.status === 'Active LOP'; });
    var H = global.PBIS_DEMO_HELPERS;
    var fullRows = H ? H.buildScheduleRows(s) : (s.schedule || []);
    var incs = H ? H.buildIncidents(s, db) : [];
    var readGrade = H ? H.readingGrade(s) : s.grade;
    var tags = [];
    if (lop) tags.push({ key: 'lop', label: 'LOP Active', color: '#dc2626' });
    if (s.tier === 3) tags.push({ key: 'escort', label: 'Escort Watch', color: '#b45309' });
    if (s.chronicAbsent) tags.push({ key: 'attendance', label: 'Attendance Risk', color: '#d97706' });
    if (s.isSped) tags.push({ key: 'iep', label: 'IEP', color: '#2563eb' });
    if (s.is504) tags.push({ key: '504', label: '504', color: '#7c3aed' });
    if (!tags.length) tags.push({ key: 'clear', label: 'Clear', color: '#16a34a' });

    return {
      id: s.id,
      uid: s.id,
      name: s.name,
      fullName: s.fullName,
      grade: String(s.grade),
      counselor: s.counselorName,
      counselorEmail: s.counselorEmail,
      readingLevel: 'Grade ' + readGrade,
      readingGradeLevel: readGrade,
      gpa: s.gpa,
      failingCourses: s.failingCourses,
      tardies: s.tardies,
      cuts: s.cuts,
      absences: s.absences,
      attendanceRate: s.attendanceRate,
      chronicAbsent: s.chronicAbsent,
      referrals: incs.length,
      incidents: incs,
      suspensions: s.suspensionCount,
      suspensionDays: s.suspensionCount * 1.5,
      suspensionDaysAvailable: true,
      tier: s.tier,
      iep: s.isSped,
      hasIepDocument: s.isSped,
      plan504: s.is504,
      el: s.isEl,
      hasLOP: !!lop,
      lopStatus: lop ? lop.status : '',
      escortOnly: s.tier === 3,
      checkFirst: s.tier === 3 || !!lop,
      supportPrompt: s.tier >= 2,
      loggedToday: false,
      photoUrl: s.avatar,
      birthday: '',
      fiveStarPoints: s.fiveStarPoints,
      rosterTags: tags,
      planActions: {
        canViewIep: s.isSped,
        canView504: s.is504,
        canViewAccommodations: s.isSped || s.is504
      },
      schedule: fullRows,
      allCourseGrades: fullRows,
      courseGrades: fullRows,
      classAttendance: fullRows,
      disciplineHistory: incs
    };
  }

  function buildCounselorDashboard(targetEmail) {
    var db = global.PBIS_DEMO_DB.get();
    var resolvedTarget = targetEmail;
    if (!resolvedTarget) {
      try {
        var sp = new URLSearchParams(global.location.search || '');
        resolvedTarget = sp.get('viewascounselor') || sp.get('counselor') || '';
      } catch (e) {}
    }
    var counselor = db.staff.counselors.find(function (c) {
      return resolvedTarget && (c.email.toLowerCase() === String(resolvedTarget).toLowerCase() || c.name.toLowerCase() === String(resolvedTarget).toLowerCase());
    }) || db.staff.counselors[0];

    var caseloadStudents = db.students
      .filter(function (s) { return s.counselorEmail === counselor.email; })
      .map(function (s) { return buildCounselorStudent(s, db); });

    var myLOP = caseloadStudents.filter(function (s) { return s.hasLOP; }).map(function (s) {
      return { id: s.uid, uid: s.uid, name: s.name, grade: s.grade, expiration: '2027-01-29', status: 'ACTIVE', source: 'LOP Attendance' };
    });

    var myEscort = caseloadStudents.filter(function (s) { return s.escortOnly; }).map(function (s) {
      return { id: s.uid, uid: s.uid, name: s.name, grade: s.grade, status: 'ACTIVE ESCORT', expiration: '2027-01-15' };
    });

    var myLunch = db.detentions
      .filter(function (d) { return caseloadStudents.some(function (s) { return s.uid === d.studentId; }); })
      .map(function (d) { return { id: d.studentId, uid: d.studentId, name: d.studentName, date: d.date, status: d.status, reason: d.reason }; });

    return {
      email: counselor.email,
      counselorKey: counselor.name,
      counselorDisplay: counselor.name + ' (' + counselor.alpha + ')',
      syncTime: '12/14/2026 @ 8:00 AM',
      currentSemester: 'S1',
      semesterWindow: { code: 'S1', start: '08/12/2026', end: '12/18/2026' },
      totalStudents: caseloadStudents.length,
      caseload: caseloadStudents,
      pendingList: [],
      myLOP: myLOP,
      myEscort: myEscort,
      myLunch: myLunch,
      supportTodayByUid: {},
      parentContactTodayByUid: {},
      supportQueue: { ok: true, counselor: counselor.name, rows: [] },
      referrals: { isp: [], vista: [], summary: { total: 0 } },
      tier23: {
        ok: true,
        rows: caseloadStudents.filter(function (s) { return s.tier >= 2; }).slice(0, 8).map(function (s) {
          return { uid: s.uid, studentName: s.fullName, grade: s.grade, tier: 'Tier ' + s.tier, status: 'Active Support', counselor: counselor.name };
        }),
        queues: {},
        summary: { total: caseloadStudents.filter(function (s) { return s.tier >= 2; }).length }
      },
      nowSummary: {
        rosterStudents: caseloadStudents.length,
        birthdaysNext14: 2,
        upcomingBirthdays: caseloadStudents.slice(0, 2).map(function (s, idx) {
          return { uid: s.uid, name: s.name, grade: s.grade, birthday: '12-' + (16 + idx * 3), daysUntil: 2 + idx * 3 };
        }),
        studentsToNotice: caseloadStudents.filter(function (s) { return s.supportPrompt; }).length,
        escortOnly: myEscort.length,
        checkFirst: caseloadStudents.filter(function (s) { return s.checkFirst; }).length,
        loggedToday: 3,
        planSupported: caseloadStudents.filter(function (s) { return s.iep || s.plan504; }).length,
        recognitionReady: caseloadStudents.filter(function (s) { return s.fiveStarPoints >= 40; }).length,
        recognitionDeferred: false
      },
      sourceStatus: {
        caseload: { ok: true, source: 'Synthetic STU201', matchedStudents: caseloadStudents.length, cacheHit: true, error: '' },
        birthdays: { ok: true, source: 'Synthetic USTUDWN', matchedStudents: caseloadStudents.length, privacy: 'MM-DD only' },
        photos: { ok: true, source: 'Synthetic Avatars', matchedStudents: caseloadStudents.length, cacheHit: true },
        rosterSignals: { ok: true, source: 'Synthetic Signal Index', cacheHit: true, matchedStudents: caseloadStudents.length, deferredSignals: [], partial: false, sources: {}, error: '' },
        attendance: { ok: true, source: 'Synthetic ATP401', error: '' },
        suspensions: { ok: true, source: 'Synthetic IDS201', error: '' },
        discipline: { ok: true, source: 'Synthetic IDS202', error: '' },
        iep: { ok: true, source: 'Synthetic IEP List', matchedStudents: caseloadStudents.filter(function (s) { return s.iep; }).length, cacheHit: true, error: '' },
        plan504: { ok: true, source: 'Synthetic 504 List', matchedStudents: caseloadStudents.filter(function (s) { return s.plan504; }).length },
        accommodations: { ok: true, source: 'Synthetic Accommodations', error: '' },
        notifications: { ok: true, source: "Dean's Office live alerts", error: '' },
        effectiveness: { ok: true, source: 'Synthetic Outcomes', error: '' }
      },
      _payloadProfile: 'full',
      _essentialPayloadDeferred: false,
      _fullPayloadDeferred: false
    };
  }

  Object.assign(global.PBIS_DEMO_RPC, {
    getCounselorList: function () {
      var list = global.PBIS_DEMO_DB.get().staff.counselors.map(function (c) {
        return {
          name: c.name,
          ids201Name: c.name + (c.alpha ? ' (' + c.alpha + ')' : ''),
          email: c.email,
          viewKey: c.email,
          alpha: c.alpha,
          hasCaseload: true
        };
      });
      return { ok: true, counselors: list };
    },
    getCounselorDashboardData: function () {
      return buildCounselorDashboard();
    },
    getCounselorDashboardDataAs: function (targetEmail) {
      return buildCounselorDashboard(targetEmail);
    },
    getCounselorDeansList: function () {
      var db = global.PBIS_DEMO_DB.get();
      return {
        ok: true,
        rows: db.referrals.slice(0, 12).map(function (r) {
          return {
            id: r.id,
            uid: r.studentId,
            studentName: r.studentName,
            grade: r.grade,
            date: r.date,
            reason: r.behavior,
            status: r.status
          };
        })
      };
    },
    getCounselorDashboardBootstrap: function (viewAs) {
      return {
        dashboard: buildCounselorDashboard(viewAs),
        deansList: global.PBIS_DEMO_RPC.getCounselorDeansList(viewAs)
      };
    },
    getCounselorReferralSummary: function () {
      return { ok: true, isp: [], vista: [], summary: { total: 0, pending: 0, active: 0 } };
    },
    getCounselorTier23ReferralSummary: function () {
      var db = global.PBIS_DEMO_DB.get();
      var rows = db.checkConnect.map(function (c) {
        return { id: c.id, uid: c.studentId, studentName: c.studentName, grade: c.grade, tier: 'Tier ' + c.tier, mentor: c.mentorName, status: c.goalStatus };
      });
      return { ok: true, rows: rows, summary: { total: rows.length } };
    },
    counselorUpdateStudentGrade: function () {
      return { ok: true, message: 'Demo Mode: Grade update recorded locally.' };
    },
    saveGradeStatusVerification: function () {
      return { ok: true, message: 'Demo Mode: Grade verification saved locally.' };
    },
    updateSupportCase: function () {
      return { ok: true, message: 'Demo Mode: Support case updated locally.' };
    },
    sendReferralAdminReminder: function () {
      return { ok: true, demoSimulated: true, message: 'Demo Mode: Admin reminder email simulated.' };
    }
  });
})(window);
