/* PBIS Portfolio Demo — 2,500-Student Synthetic School Dataset Hydrator
 * Loads compact workbook-synced seed (window.__PBIS_WORKBOOK_SEED__) into memory
 * in <25ms without exceeding browser localStorage quotas.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'pbis_demo_mutations_v3';
  var BG_PALETTES = [
    ['#dbeafe', '#bfdbfe'], ['#e0e7ff', '#c7d2fe'], ['#ccfbf1', '#99f6e4'],
    ['#fef3c7', '#fde68a'], ['#fce7f3', '#fbcfe8'], ['#e2e8f0', '#cbd5e1'],
    ['#dcfce7', '#bbf7d0'], ['#ede9fe', '#ddd6fe']
  ];
  var SKIN_TONES = ['#f9d8c0', '#f1c29b', '#e0a97f', '#c68657', '#9b603d', '#6d4129'];
  var HAIR_COLORS = ['#1e1b18', '#3b2618', '#5c3a21', '#8a5a32', '#b8864b', '#2c221e', '#4a2c2a'];
  var SHIRT_COLORS = ['#0b2a58', '#1d4ed8', '#0f766e', '#7c3aed', '#b45309', '#be123c', '#334155', '#15803d', '#c2410c'];

  var avatarCache = {};
  function makeAvatarSvg(initials, idx) {
    // 256 deterministic illustrated portrait variants for fast caching + high visual diversity
    var variant = idx % 256;
    if (avatarCache[variant]) return avatarCache[variant];

    var bg = BG_PALETTES[variant % BG_PALETTES.length];
    var skin = SKIN_TONES[Math.floor(variant / 3) % SKIN_TONES.length];
    var hair = HAIR_COLORS[Math.floor(variant / 5) % HAIR_COLORS.length];
    var shirt = SHIRT_COLORS[Math.floor(variant / 7) % SHIRT_COLORS.length];
    var hairStyle = variant % 6;
    var hasGlasses = (variant % 5) === 0;
    var smileCurve = (variant % 3 === 0) ? 'M34 51 Q40 56 46 51' : 'M35 51 Q40 54.5 45 51';

    var hairBack = '';
    var hairFront = '';
    if (hairStyle === 0) {
      // Short textured crop
      hairFront = '<path d="M22 36 C22 20 58 20 58 36 C56 28 48 25 40 25 C32 25 24 28 22 36 Z" fill="' + hair + '"/>';
    } else if (hairStyle === 1) {
      // Long flowing hair
      hairBack = '<path d="M18 38 C18 18 62 18 62 38 L64 66 C56 70 24 70 16 66 Z" fill="' + hair + '"/>';
      hairFront = '<path d="M21 35 C22 21 58 21 59 35 C52 27 30 27 21 35 Z" fill="' + hair + '"/>';
    } else if (hairStyle === 2) {
      // Curly / afro crown
      hairBack = '<circle cx="40" cy="31" r="22" fill="' + hair + '"/>';
      hairFront = '<path d="M22 33 C25 24 55 24 58 33 C52 27 28 27 22 33 Z" fill="' + hair + '"/>';
    } else if (hairStyle === 3) {
      // Side-swept medium hair
      hairBack = '<path d="M20 38 C20 19 60 19 60 38 L59 54 L21 54 Z" fill="' + hair + '"/>';
      hairFront = '<path d="M20 35 C23 20 59 20 59 34 C49 26 32 30 20 35 Z" fill="' + hair + '"/>';
    } else if (hairStyle === 4) {
      // Top bun / updo
      hairBack = '<circle cx="40" cy="14" r="9" fill="' + hair + '"/>';
      hairFront = '<path d="M22 36 C22 20 58 20 58 36 C53 27 27 27 22 36 Z" fill="' + hair + '"/>';
    } else {
      // Shoulder-length bob
      hairBack = '<path d="M19 37 C19 18 61 18 61 37 L61 58 C54 61 26 61 19 58 Z" fill="' + hair + '"/>';
      hairFront = '<path d="M21 35 C25 23 55 23 59 35 C52 28 28 28 21 35 Z" fill="' + hair + '"/>';
    }

    var glassesSvg = hasGlasses
      ? '<g stroke="#1e293b" stroke-width="1.6" fill="rgba(255,255,255,0.28)">' +
        '<rect x="27.5" y="38.5" width="10" height="7" rx="2.5"/>' +
        '<rect x="42.5" y="38.5" width="10" height="7" rx="2.5"/>' +
        '<line x1="37.5" y1="42" x2="42.5" y2="42"/>' +
        '</g>'
      : '';

    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + bg[0] + '"/><stop offset="100%" stop-color="' + bg[1] + '"/>' +
      '</linearGradient></defs>' +
      '<rect width="80" height="80" rx="40" fill="url(#g)"/>' +
      hairBack +
      // Shoulders & shirt
      '<path d="M14 82 C16 64 27 59 40 59 C53 59 64 64 66 82 Z" fill="' + shirt + '"/>' +
      // Collar accent
      '<path d="M33 60 L40 67 L47 60" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      // Neck
      '<rect x="35" y="52" width="10" height="10" rx="4" fill="' + skin + '"/>' +
      // Ears
      '<circle cx="22.5" cy="42" r="3.4" fill="' + skin + '"/>' +
      '<circle cx="57.5" cy="42" r="3.4" fill="' + skin + '"/>' +
      // Head
      '<ellipse cx="40" cy="41" rx="17" ry="18.5" fill="' + skin + '"/>' +
      // Subtle blush
      '<ellipse cx="29" cy="46" rx="3" ry="1.6" fill="rgba(225,29,72,0.14)"/>' +
      '<ellipse cx="51" cy="46" rx="3" ry="1.6" fill="rgba(225,29,72,0.14)"/>' +
      // Eyes & eyebrows
      '<circle cx="33" cy="42" r="2.1" fill="#1e293b"/>' +
      '<circle cx="47" cy="42" r="2.1" fill="#1e293b"/>' +
      '<circle cx="33.7" cy="41.3" r="0.7" fill="#ffffff"/>' +
      '<circle cx="47.7" cy="41.3" r="0.7" fill="#ffffff"/>' +
      '<path d="M29.5 37.5 Q33 35.8 36.5 37.5" fill="none" stroke="' + hair + '" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M43.5 37.5 Q47 35.8 50.5 37.5" fill="none" stroke="' + hair + '" stroke-width="1.4" stroke-linecap="round"/>' +
      // Smile
      '<path d="' + smileCurve + '" fill="none" stroke="#7c2d12" stroke-width="1.7" stroke-linecap="round"/>' +
      glassesSvg +
      hairFront +
      '</svg>';

    avatarCache[variant] = 'data:image/svg+xml;base64,' + btoa(svg);
    return avatarCache[variant];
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
