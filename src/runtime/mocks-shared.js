/* PBIS Portfolio Demo — Shared RPC Mocks across Admin, Teacher, Counselor, and Tier 1 */
(function (global) {
  'use strict';

  global.PBIS_DEMO_RPC = global.PBIS_DEMO_RPC || {};
  var activeYear = '26-27';

  // Unified full-student builder used across Admin, Counselor, Teacher, SPED, Attendance, and LOP
  global.PBIS_DEMO_HELPERS = {
    buildScheduleRows: function (s, highlightTeacherEmail) {
      var gradesList = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F'];
      var baseIdx = s.gpa >= 3.5 ? 0 : s.gpa >= 3.0 ? 2 : s.gpa >= 2.4 ? 4 : s.gpa >= 1.9 ? 6 : 8;
      return (s.schedule || []).map(function (c, i) {
        var gIdx = Math.min(gradesList.length - 1, Math.max(0, baseIdx + ((i % 3) - 1)));
        var letter = gradesList[gIdx];
        var pct = Math.max(52, Math.min(98, 96 - gIdx * 4));
        var tCount = Math.max(0, Math.floor(s.tardies / 6) + (i < (s.tardies % 6) ? 1 : 0));
        var cCount = Math.max(0, Math.floor(s.cuts / 6) + (i < (s.cuts % 6) ? 1 : 0));
        var aCount = Math.max(0, Math.floor(s.absences / 6) + (i < (s.absences % 6) ? 1 : 0));
        return {
          period: Number(c.period || (i + 1)),
          course: c.course || 'Core Course',
          courseTitle: c.course || 'Core Course',
          teacher: c.teacherName || 'Oakridge Faculty',
          tName: c.teacherName || 'Oakridge Faculty',
          teacherName: c.teacherName || 'Oakridge Faculty',
          teacherEmail: c.teacherEmail || '',
          room: c.room || 'B-101',
          grade: letter,
          currentGrade: letter,
          mark: letter,
          pct: pct,
          canOverride: !!(highlightTeacherEmail && c.teacherEmail === highlightTeacherEmail),
          tardies: tCount,
          cuts: cCount,
          absences: aCount,
          isCurrentClass: !!(highlightTeacherEmail && c.teacherEmail === highlightTeacherEmail)
        };
      });
    },
    buildIncidents: function (s, db) {
      return (db.referrals || [])
        .filter(function (r) { return String(r.studentId) === String(s.id); })
        .map(function (r) {
          return {
            id: r.id,
            incidentId: r.id,
            date: r.date,
            incidentDate: r.date,
            incDateFmt: r.date,
            behavior: r.behavior,
            category: r.behavior,
            violation: r.behavior,
            viols: r.behavior,
            major: r.behavior,
            severity: r.severity,
            edCode: r.edCode,
            location: r.location,
            period: String(r.period || ''),
            reporter: r.reporterName,
            staff: r.reporterName,
            action: r.actionTaken,
            disposition: r.actionTaken,
            dispositions: [r.actionTaken],
            suspended: !!r.suspended,
            isPending: r.status === 'Open',
            status: r.status,
            daysOpen: r.status === 'Open' ? 3 : 0,
            semester: 'S1'
          };
        });
    },
    readingGrade: function (s) {
      return Math.max(6, Math.min(12, Number(s.grade || 10) - (s.isSped ? 2 : (s.isEl ? 1 : 0))));
    }
  };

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
