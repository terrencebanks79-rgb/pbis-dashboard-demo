/* PBIS Portfolio Demo — 2,500-Student Synthetic School Dataset Hydrator
 * Loads compact workbook-synced seed (window.__PBIS_WORKBOOK_SEED__) into memory
 * in <25ms without exceeding browser localStorage quotas.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'pbis_demo_mutations_v3';
  var AVATAR_COLORS = [
    '#0b2a58', '#1d4ed8', '#0f766e', '#7c3aed', '#b45309', '#be123c', '#0369a1', '#4338ca'
  ];

  var avatarCache = {};
  function makeAvatarSvg(initials, colorIdx) {
    var key = initials + '_' + (colorIdx % AVATAR_COLORS.length);
    if (avatarCache[key]) return avatarCache[key];
    var bgColor = AVATAR_COLORS[colorIdx % AVATAR_COLORS.length];
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80">' +
      '<rect width="80" height="80" rx="40" fill="' + bgColor + '"/>' +
      '<text x="40" y="47" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="700" font-size="26" fill="#ffffff">' +
      initials +
      '</text></svg>';
    avatarCache[key] = 'data:image/svg+xml;base64,' + btoa(svg);
    return avatarCache[key];
  }

  function hydrateFromSeed() {
    var raw = global.__PBIS_WORKBOOK_SEED__;
    if (!raw || !Array.isArray(raw.compactStudents)) {
      return {
        meta: { schoolName: 'Oakridge High School', shortCode: 'OHS', mascot: 'Titans', schoolYear: '26-27' },
        staff: { admins: [], counselors: [], teachers: [] },
        students: [],
        referrals: [],
        lopCases: [],
        detentions: [],
        checkConnect: [],
        historicalYears: []
      };
    }

    var staff = raw.staff || { admins: [], counselors: [], teachers: [] };
    var counselors = staff.counselors || [];
    var teachers = staff.teachers || [];
    var students = new Array(raw.compactStudents.length);
    var studentById = {};
    var checkConnect = [];

    for (var i = 0; i < raw.compactStudents.length; i++) {
      var r = raw.compactStudents[i];
      var id = String(r[0]);
      var first = r[1];
      var last = r[2];
      var grade = r[3];
      var tier = r[4];
      var gpa = r[5];
      var failing = r[6];
      var tardies = r[7];
      var cuts = r[8];
      var absences = r[9];
      var isSped = !!r[10];
      var is504 = !!r[11];
      var isEl = !!r[12];
      var cObj = counselors[r[13]] || counselors[0] || { name: 'Elena Rodriguez', email: 'e.rodriguez@oakridgeusd.edu' };
      var points = r[14];
      var refCount = r[15];
      var suspCount = r[16];
      var lopActive = !!r[17];
      var tIdxs = r[18] || [0, 1, 2, 3, 4, 5];

      var schedule = [];
      for (var p = 0; p < tIdxs.length; p++) {
        var tObj = teachers[tIdxs[p]] || teachers[0] || { name: 'Jordan Martinez', email: 'j.martinez@oakridgeusd.edu', course: 'English 10', room: 'B-204' };
        schedule.push({
          period: p + 1,
          course: tObj.course,
          teacherName: tObj.name,
          teacherEmail: tObj.email,
          room: tObj.room
        });
      }

      var initials = ((first || 'S')[0] + (last || 'T')[0]).toUpperCase();
      var st = {
        id: id,
        studentId: id,
        firstName: first,
        lastName: last,
        name: last + ', ' + first,
        fullName: first + ' ' + last,
        grade: grade,
        tier: tier,
        gpa: gpa,
        failingCourses: failing,
        tardies: tardies,
        cuts: cuts,
        absences: absences,
        attendanceRate: Math.max(72, Math.min(100, +(100 - absences * 1.15).toFixed(1))),
        chronicAbsent: absences >= 10,
        isSped: isSped,
        is504: is504,
        isEl: isEl,
        counselorName: cObj.name,
        counselorEmail: cObj.email,
        fiveStarPoints: points,
        avatar: makeAvatarSvg(initials, i),
        schedule: schedule,
        referralCount: refCount,
        suspensionCount: suspCount,
        lopActive: lopActive
      };

      students[i] = st;
      studentById[id] = st;

      if (tier >= 2 && checkConnect.length < 85) {
        checkConnect.push({
          id: 'CC-' + (301 + checkConnect.length),
          studentId: id,
          studentName: st.fullName,
          grade: grade,
          mentorName: cObj.name,
          mentorEmail: cObj.email,
          tier: tier,
          lastCheckIn: '2026-12-' + String(5 + (i % 9)).padStart(2, '0'),
          goalStatus: i % 3 === 0 ? 'On Track' : (i % 3 === 1 ? 'Improving' : 'Needs Follow-Up'),
          weeklyPointsAvg: 70 + (i % 26)
        });
      }
    }

    return {
      meta: raw.meta,
      staff: staff,
      students: students,
      _studentById: studentById,
      referrals: (raw.referrals || []).slice(),
      lopCases: (raw.lopCases || []).slice(),
      detentions: (raw.detentions || []).slice(),
      checkConnect: checkConnect,
      historicalYears: (raw.historicalYears || []).slice()
    };
  }

  var db = hydrateFromSeed();

  global.PBIS_DEMO_DB = {
    get: function () {
      return db;
    },
    save: function () {
      try {
        if (global.localStorage) {
          global.localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedAt: Date.now() }));
        }
      } catch (e) {}
    },
    reset: function () {
      try {
        if (global.localStorage) global.localStorage.removeItem(STORAGE_KEY);
      } catch (e) {}
      db = hydrateFromSeed();
      return db;
    },
    findStudent: function (studentId) {
      var idStr = String(studentId || '').trim();
      if (db._studentById && db._studentById[idStr]) return db._studentById[idStr];
      return db.students.find(function (s) { return String(s.id) === idStr; }) || null;
    }
  };
})(window);
