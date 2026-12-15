/* PBIS Portfolio Demo — Shared RPC Mocks across Admin, Teacher, Counselor, and Tier 1 */
(function (global) {
  'use strict';

  global.PBIS_DEMO_RPC = global.PBIS_DEMO_RPC || {};
  var activeYear = '26-27';

  Object.assign(global.PBIS_DEMO_RPC, {
    getActiveDashboardPopupForUser: function () {
      return { ok: true, hasPopup: false, popup: null };
    },
    getDashboardYearOptions: function () {
      return {
        ok: true,
        activeSchoolYear: '26-27',
        selectedSchoolYear: activeYear,
        isArchive: activeYear !== '26-27',
        options: [
          { schoolYear: '26-27', label: '2026–27 (Active Year)', isActive: true, isArchive: false },
          { schoolYear: '25-26', label: '2025–26 (Archived)', isActive: false, isArchive: true },
          { schoolYear: '24-25', label: '2024–25 (Archived)', isActive: false, isArchive: true }
        ]
      };
    },
    setDashboardYearContext: function (year) {
      activeYear = String(year || '26-27');
      return { ok: true, selectedSchoolYear: activeYear, isArchive: activeYear !== '26-27' };
    },
    getStudentPhotoImage: function (studentId) {
      var st = global.PBIS_DEMO_DB.findStudent(studentId);
      var url = st ? st.avatar : '';
      return { ok: true, uid: String(studentId || ''), status: url ? 'ok' : 'missing', dataUrl: url, cacheHit: true };
    },
    getStudentPhotoImages: function (ids) {
      var photos = [];
      var images = {};
      (ids || []).forEach(function (id) {
        var uid = String(id || '').trim();
        var st = global.PBIS_DEMO_DB.findStudent(uid);
        var url = st ? st.avatar : '';
        photos.push({ uid: uid, status: url ? 'ok' : 'missing', dataUrl: url, cacheHit: true });
        if (url) images[uid] = url;
      });
      return { ok: true, photos: photos, images: images };
    },
    getStudentDrawerClassAttendance: function (studentId) {
      var st = global.PBIS_DEMO_DB.findStudent(studentId);
      if (!st) return { ok: true, rows: [], summary: { tardies: 0, cuts: 0, absences: 0 } };
      var rows = (st.schedule || []).map(function (c, i) {
        var t = Math.max(0, Math.round(st.tardies / 6) + (i === 0 ? 1 : 0));
        var cuts = i === 2 ? Math.min(st.cuts, 2) : Math.max(0, Math.floor(st.cuts / 6));
        return {
          period: c.period,
          course: c.course,
          teacher: c.teacherName,
          room: c.room,
          tardies: t,
          cuts: cuts,
          absences: Math.max(0, Math.round(st.absences / 6)),
          grade: st.gpa >= 3.0 ? 'A-' : st.gpa >= 2.2 ? 'B-' : st.gpa >= 1.7 ? 'C-' : 'D'
        };
      });
      return {
        ok: true,
        uid: st.id,
        rows: rows,
        summary: { tardies: st.tardies, cuts: st.cuts, absences: st.absences, attendanceRate: st.attendanceRate }
      };
    },
    getTeacherStudentAccommodationSummary: function (studentId) {
      var st = global.PBIS_DEMO_DB.findStudent(studentId);
      if (!st || (!st.isSped && !st.is504)) {
        return { ok: true, hasPlan: false, planType: '', accommodations: [] };
      }
      return {
        ok: true,
        hasPlan: true,
        planType: st.isSped ? 'IEP' : '504 Plan',
        accommodations: [
          'Extended time (1.5x) on quizzes and assessments',
          'Preferential seating away from high-traffic hallway doors',
          'Check-in for understanding after multi-step directions',
          'Access to quiet testing location upon request'
        ]
      };
    },
    getTeacherIepAtAGlanceLink: function (studentId) {
      var st = global.PBIS_DEMO_DB.findStudent(studentId);
      return {
        ok: true,
        available: !!(st && st.isSped),
        url: '',
        demoMessage: 'Demo Mode: IEP-at-a-Glance PDF links are disabled in the public portfolio showcase.'
      };
    },
    submitAnonymousSuggestion: function (text) {
      return { ok: true, message: 'Thank you! Your demo suggestion was recorded locally.' };
    },
    generateStudentSchedulePDF: function (studentId) {
      return {
        ok: true,
        demoSimulated: true,
        message: 'Demo Mode: Schedule PDF generation is simulated (no Google Drive file created).'
      };
    }
  });
})(window);
