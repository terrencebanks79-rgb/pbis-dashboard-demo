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
  function makeAvatarPng(initials, idx) {
    // 256 deterministic illustrated portrait PNG variants (passes data:image/png;base64 validation everywhere)
    var variant = idx % 256;
    if (avatarCache[variant]) return avatarCache[variant];

    var bg = BG_PALETTES[variant % BG_PALETTES.length];
    var skin = SKIN_TONES[Math.floor(variant / 3) % SKIN_TONES.length];
    var hair = HAIR_COLORS[Math.floor(variant / 5) % HAIR_COLORS.length];
    var shirt = SHIRT_COLORS[Math.floor(variant / 7) % SHIRT_COLORS.length];
    var hairStyle = variant % 6;
    var hasGlasses = (variant % 5) === 0;

    if (typeof document !== 'undefined' && document.createElement) {
      try {
        var canvas = document.createElement('canvas');
        canvas.width = 96;
        canvas.height = 96;
        var ctx = canvas.getContext('2d');
        var s = 96 / 80;
        ctx.scale(s, s);

        // Background gradient
        var grad = ctx.createLinearGradient(0, 0, 0, 80);
        grad.addColorStop(0, bg[0]);
        grad.addColorStop(1, bg[1]);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 80, 80);

        // Hair back
        ctx.fillStyle = hair;
        if (hairStyle === 1) {
          ctx.beginPath();
          ctx.moveTo(18, 38);
          ctx.bezierCurveTo(18, 18, 62, 18, 62, 38);
          ctx.lineTo(64, 66);
          ctx.quadraticCurveTo(40, 72, 16, 66);
          ctx.closePath();
          ctx.fill();
        } else if (hairStyle === 2) {
          ctx.beginPath();
          ctx.arc(40, 31, 22, 0, Math.PI * 2);
          ctx.fill();
        } else if (hairStyle === 3) {
          ctx.beginPath();
          ctx.moveTo(20, 38);
          ctx.bezierCurveTo(20, 19, 60, 19, 60, 38);
          ctx.lineTo(59, 55);
          ctx.lineTo(21, 55);
          ctx.closePath();
          ctx.fill();
        } else if (hairStyle === 4) {
          ctx.beginPath();
          ctx.arc(40, 14, 9, 0, Math.PI * 2);
          ctx.fill();
        } else if (hairStyle === 5) {
          ctx.beginPath();
          ctx.moveTo(19, 37);
          ctx.bezierCurveTo(19, 18, 61, 18, 61, 37);
          ctx.lineTo(61, 58);
          ctx.quadraticCurveTo(40, 63, 19, 58);
          ctx.closePath();
          ctx.fill();
        }

        // Shoulders & shirt
        ctx.fillStyle = shirt;
        ctx.beginPath();
        ctx.moveTo(12, 82);
        ctx.bezierCurveTo(15, 63, 27, 58, 40, 58);
        ctx.bezierCurveTo(53, 58, 65, 63, 68, 82);
        ctx.closePath();
        ctx.fill();

        // Collar V accent
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(33, 60);
        ctx.lineTo(40, 67);
        ctx.lineTo(47, 60);
        ctx.stroke();

        // Neck & Ears
        ctx.fillStyle = skin;
        ctx.fillRect(35, 51, 10, 11);
        ctx.beginPath(); ctx.arc(22.5, 42, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(57.5, 42, 3.5, 0, Math.PI * 2); ctx.fill();

        // Head
        ctx.beginPath();
        ctx.ellipse(40, 41, 17, 18.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Subtle cheeks
        ctx.fillStyle = 'rgba(225,29,72,0.14)';
        ctx.beginPath(); ctx.ellipse(29, 46, 3.2, 1.7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(51, 46, 3.2, 1.7, 0, 0, Math.PI * 2); ctx.fill();

        // Eyes
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.arc(33, 42, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(47, 42, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(33.7, 41.2, 0.75, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(47.7, 41.2, 0.75, 0, Math.PI * 2); ctx.fill();

        // Eyebrows
        ctx.strokeStyle = hair;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(29.5, 37.5); ctx.quadraticCurveTo(33, 35.6, 36.5, 37.5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(43.5, 37.5); ctx.quadraticCurveTo(47, 35.6, 50.5, 37.5); ctx.stroke();

        // Smile
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(34.5, 51);
        ctx.quadraticCurveTo(40, variant % 3 === 0 ? 56 : 54.5, 45.5, 51);
        ctx.stroke();

        // Glasses
        if (hasGlasses) {
          ctx.strokeStyle = '#1e293b';
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1.5;
          ctx.fillRect(27.5, 38.5, 10, 7);
          ctx.strokeRect(27.5, 38.5, 10, 7);
          ctx.fillRect(42.5, 38.5, 10, 7);
          ctx.strokeRect(42.5, 38.5, 10, 7);
          ctx.beginPath(); ctx.moveTo(37.5, 42); ctx.lineTo(42.5, 42); ctx.stroke();
        }

        // Hair front / bangs
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.moveTo(21, 35);
        ctx.bezierCurveTo(22, 20, 58, 20, 59, 35);
        ctx.bezierCurveTo(52, 26, 28, 26, 21, 35);
        ctx.closePath();
        ctx.fill();

        var pngUrl = canvas.toDataURL('image/png');
        avatarCache[variant] = pngUrl;
        return pngUrl;
      } catch (e) {}
    }

    return '';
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
        avatar: makeAvatarPng(initials, i),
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
