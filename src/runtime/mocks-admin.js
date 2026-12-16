/* PBIS Portfolio Demo — Admin Dashboard Core Mock RPCs */
(function (global) {
  'use strict';

  global.PBIS_DEMO_RPC = global.PBIS_DEMO_RPC || {};

  function buildAdminOverview() {
    var db = global.PBIS_DEMO_DB.get();
    var students = db.students;
    var refs = db.referrals;
    var pop = students.length;

    var affectedIds = {};
    var majorIds = {};
    var violCounts = {};
    var staffCounts = {};
    var locCounts = {};
    var periodCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

    refs.forEach(function (r) {
      affectedIds[r.studentId] = true;
      if (r.severity === 'Major') majorIds[r.studentId] = true;
      violCounts[r.behavior] = (violCounts[r.behavior] || 0) + 1;
      staffCounts[r.reporterName] = (staffCounts[r.reporterName] || 0) + 1;
      locCounts[r.location] = (locCounts[r.location] || 0) + 1;
      periodCounts[r.period] = (periodCounts[r.period] || 0) + 1;
    });

    var topViolations = Object.keys(violCounts)
      .map(function (k) { return { name: k, label: k, count: violCounts[k] }; })
      .sort(function (a, b) { return b.count - a.count; });

    var topStaff = Object.keys(staffCounts)
      .map(function (k) { return { name: k, count: staffCounts[k] }; })
      .sort(function (a, b) { return b.count - a.count; });

    var locationData = Object.keys(locCounts)
      .map(function (k) { return { name: k, label: k, count: locCounts[k] }; })
      .sort(function (a, b) { return b.count - a.count; });

    var periodData = [1, 2, 3, 4, 5, 6].map(function (p) {
      return { period: 'P' + p, label: 'Period ' + p, count: periodCounts[p] || 0 };
    });

    var worstP = periodData.slice().sort(function (a, b) { return b.count - a.count; })[0];
    var totalTardies = students.reduce(function (sum, s) { return sum + s.tardies; }, 0);
    var attendanceEvidence = students
      .filter(function (s) { return s.cuts >= 3 || s.tardies >= 5; })
      .map(function (s) {
        return {
          uid: s.id,
          id: s.id,
          name: s.name,
          fullName: s.fullName,
          grade: String(s.grade),
          counselor: s.counselorName,
          tardies: s.tardies,
          cuts: s.cuts,
          absences: s.absences,
          lostMinutes: s.tardies * 5,
          iep: s.isSped
        };
      });

    var cleanCount = students.filter(function (s) { return s.referralCount <= 1; }).length;
    var cleanPct = ((cleanCount / pop) * 100).toFixed(1);
    var suspEvents = refs.filter(function (r) { return r.suspended; }).length;

    var rawIncidents = refs.map(function (r) {
      return {
        id: r.id,
        uid: r.studentId,
        studentId: r.studentId,
        studentName: r.studentName,
        grade: String(r.grade),
        date: r.date,
        month: r.month,
        behavior: r.behavior,
        violation: r.behavior,
        severity: r.severity,
        edCode: r.edCode,
        location: r.location,
        period: String(r.period),
        staff: r.reporterName,
        reporter: r.reporterName,
        action: r.actionTaken,
        suspended: r.suspended,
        status: r.status
      };
    });

    var gradeCounts = { '9': 0, '10': 0, '11': 0, '12': 0 };
    students.forEach(function (s) { gradeCounts[String(s.grade)] = (gradeCounts[String(s.grade)] || 0) + 1; });

    return {
      kpis: {
        total: refs.length,
        studentsAffected: Object.keys(affectedIds).length,
        majorAffected: Object.keys(majorIds).length,
        cleanPct: cleanPct,
        popTotal: pop,
        enrollmentData: {
          total: pop,
          byGrade: gradeCounts,
          source: 'Synthetic STU201'
        },
        topViolation: topViolations[0] ? topViolations[0].name : 'None',
        worstPeriod: worstP ? worstP.period : 'P3',
        totalMinutesLost: totalTardies * 5,
        attendanceRiskStudents: attendanceEvidence.length,
        s1: refs.length,
        s2: 0,
        q1: Math.round(refs.length * 0.56),
        q2: refs.length - Math.round(refs.length * 0.56),
        q3: 0,
        q4: 0,
        snicTotal: Math.round(refs.length * 0.24),
        snicUniqueStudents: Math.round(Object.keys(affectedIds).length * 0.35),
        snicWorstPeriod: 'Period 3',
        snicQualityPct: 96.4,
        suspensionDays: suspEvents * 1.5
      },
      topViolations: topViolations,
      topViolationMetric: {
        label: 'Top Behaviors (Synthetic Entries)',
        grain: 'Offender-student violation entry',
        source: 'Synthetic IDS202'
      },
      topStaff: topStaff,
      locationData: locationData,
      periodData: periodData,
      snic: {
        kpis: {
          totalIncidents: Math.round(refs.length * 0.24),
          uniqueStudents: Math.round(Object.keys(affectedIds).length * 0.35),
          worstPeriodLabel: 'Period 3',
          qualityPct: 96.4
        },
        heatmap: { columns: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'], rows: [], columnTotals: [4, 6, 9, 5, 4, 3], grandTotal: 31, max: 9 },
        incidentTypeMix: topViolations.slice(0, 5),
        actionData: [
          { label: 'Restorative Conference', count: 14 },
          { label: 'Lunch Detention', count: 19 },
          { label: 'Parent Contact', count: 24 }
        ],
        staffData: topStaff.slice(0, 6),
        tier2Rows: [],
        dataQuality: { completenessPct: 96.4 }
      },
      adultImplementation: {
        lessonCompletionPct: 91.7,
        recognitionStaffPct: 92.3,
        activeTeachers: db.staff.teachers.length
      },
      attendanceEvidence: attendanceEvidence,
      firstPeriodTardy: {
        total: Math.round(totalTardies * 0.28),
        uniqueStudents: attendanceEvidence.length,
        spedCount: attendanceEvidence.filter(function (s) { return s.iep; }).length
      },
      suspensionDays: {
        totalDays: suspEvents * 1.5,
        events: suspEvents,
        uniqueStudents: students.filter(function (s) { return s.suspensionCount > 0; }).length
      },
      attendanceEvidenceMeta: {
        title: 'Students Losing Class Time',
        formula: 'Student is counted when Sem Cuts >= 3 or Sem Tardies >= 5. Estimated lost minutes = Sem Tardies x 5.',
        source: 'Synthetic Watch List & ATP401',
        currentWindow: '2026–27 Active Year'
      },
      yoy: {
        months: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        curr: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(function (m) { return refs.filter(function (r) { return r.month === m; }).length; }),
        prev: [14, 23, 29, 21, 18],
        pctChange: '-14.8'
      },
      rawIncidents: rawIncidents,
      referralIncidents: rawIncidents,
      iepUids: students.filter(function (s) { return s.isSped; }).map(function (s) { return s.id; }),
      syncTime: '12/14/2026 @ 8:00 AM'
    };
  }

  Object.assign(global.PBIS_DEMO_RPC, {
    getAdminDashboardData: function () {
      return buildAdminOverview();
    },
    getAdminByTheNumbersData: function () {
      var db = global.PBIS_DEMO_DB.get();
      return {
        ok: true,
        byTheNumbers: {
          enrollment: db.students.length,
          referrals: db.referrals.length,
          activeLop: db.lopCases.filter(function (c) { return c.status === 'Active LOP'; }).length,
          checkConnect: db.checkConnect.length,
          cleanPct: 81.4
        },
        syncTime: '12/14/2026 @ 8:00 AM'
      };
    },
    getAdminCultureData: function () {
      var db = global.PBIS_DEMO_DB.get();
      var totalPoints = db.students.reduce(function (sum, s) { return sum + s.fiveStarPoints; }, 0);
      return {
        ok: true,
        totalPoints: totalPoints,
        staffParticipationPct: 92.3,
        studentCoveragePct: 84.3,
        topEarners: db.students.slice().sort(function (a, b) { return b.fiveStarPoints - a.fiveStarPoints; }).slice(0, 10).map(function (s) {
          return { uid: s.id, name: s.fullName, grade: s.grade, points: s.fiveStarPoints };
        }),
        categories: [
          { name: 'Respect', points: 1420 },
          { name: 'Perseverance', points: 1180 },
          { name: 'Integrity', points: 960 },
          { name: 'Dedication', points: 890 },
          { name: 'Excellence', points: 740 }
        ]
      };
    },
    getSuspensionData: function () {
      var db = global.PBIS_DEMO_DB.get();
      var susp = db.referrals.filter(function (r) { return r.suspended; });
      return {
        ok: true,
        totalEvents: susp.length,
        uniqueStudents: db.students.filter(function (s) { return s.suspensionCount > 0; }).length,
        ratePct: +((db.students.filter(function (s) { return s.suspensionCount > 0; }).length / db.students.length) * 100).toFixed(1),
        totalDays: susp.length * 1.5,
        rows: susp
      };
    },
    getSuspensionDataWithDates: function () {
      return global.PBIS_DEMO_RPC.getSuspensionData();
    },
    getSheetDataForSuspensionRates: function () {
      return global.PBIS_DEMO_RPC.getSuspensionData();
    },
    getYearComparisonData: function () {
      var db = global.PBIS_DEMO_DB.get();
      var currMonthly = {};
      ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'].forEach(function (m) {
        currMonthly[m] = db.referrals.filter(function (r) { return r.month === m; }).length;
      });
      return {
        ok: true,
        activeYear: '26-27',
        years: [
          {
            schoolYear: '26-27',
            enrollment: db.students.length,
            totalReferrals: db.referrals.length,
            suspensions: db.referrals.filter(function (r) { return r.suspended; }).length,
            chronicAbsentPct: +((db.students.filter(function (s) { return s.chronicAbsent; }).length / db.students.length) * 100).toFixed(1),
            activeLopPeak: db.lopCases.filter(function (c) { return c.status === 'Active LOP'; }).length,
            monthlyReferrals: currMonthly
          }
        ].concat(db.historicalYears)
      };
    },
    getSchoolYearCenterData: function () {
      var db = global.PBIS_DEMO_DB.get();
      return {
        ok: true,
        activeSchoolYear: '26-27',
        availableYears: ['26-27', '25-26', '24-25'],
        archives: db.historicalYears,
        handoffNotes: [
          { id: 'HN-1', schoolYear: '25-26', author: 'Dr. Maya Patel', note: 'Keep Period 2–3 passing period active supervision team in place for Fall 2026.', date: '2026-06-05' }
        ]
      };
    },
    getHandoffNotes: function () {
      return global.PBIS_DEMO_RPC.getSchoolYearCenterData().handoffNotes;
    },
    getAvailableSchoolYears: function () {
      return ['26-27', '25-26', '24-25'];
    },
    getActiveSchoolYear: function () {
      return '26-27';
    },
    getDashboardYearContext: function () {
      return { schoolYear: '26-27', label: '2026–27 (Active)', isArchive: false };
    },
    getComprehensiveProfileByUID: function (uid) {
      var db = global.PBIS_DEMO_DB.get();
      var st = global.PBIS_DEMO_DB.findStudent(uid) || db.students[0];
      var H = global.PBIS_DEMO_HELPERS;
      var fullRows = H ? H.buildScheduleRows(st) : (st.schedule || []);
      var incs = H ? H.buildIncidents(st, db) : [];
      var readGrade = H ? H.readingGrade(st) : st.grade;
      var lop = db.lopCases.filter(function (c) { return c.studentId === st.id; });
      return {
        ok: true,
        found: true,
        uid: st.id,
        id: st.id,
        name: st.name,
        fullName: st.fullName,
        grade: String(st.grade),
        counselor: st.counselorName,
        counselorEmail: st.counselorEmail,
        readingLevel: 'Grade ' + readGrade,
        readingGradeLevel: readGrade,
        gpa: st.gpa,
        failingCourses: st.failingCourses,
        tardies: st.tardies,
        cuts: st.cuts,
        absences: st.absences,
        attendanceRate: st.attendanceRate,
        tier: st.tier,
        iep: st.isSped,
        plan504: st.is504,
        el: st.isEl,
        fiveStarPoints: st.fiveStarPoints,
        photoUrl: st.avatar,
        schedule: fullRows,
        grades: fullRows,
        courseGrades: fullRows,
        allCourseGrades: fullRows,
        classAttendance: fullRows,
        referrals: incs,
        incidents: incs,
        lopCases: lop,
        summary: st.fullName + ' (Grade ' + st.grade + ') — Tier ' + st.tier + ' support profile.'
      };
    },
    getAIBehaviorSummary: function (uid) {
      var st = global.PBIS_DEMO_DB.findStudent(uid) || global.PBIS_DEMO_DB.get().students[0];
      return {
        ok: true,
        summary: 'Synthetic Demo Insight: ' + st.fullName + ' currently has ' + st.referralCount + ' referral(s) and ' + st.tardies + ' tardies YTD. Recommended next step: positive check-in with ' + st.counselorName + ' and Titan 300 goal reinforcement.'
      };
    },
    getStudentDisciplineProfileCore: function (uid) {
      var prof = global.PBIS_DEMO_RPC.getComprehensiveProfileByUID(uid);
      return {
        ok: true,
        revision: 'demo-2.1',
        data: {
          identity: {
            uid: prof.uid,
            name: prof.name,
            fullName: prof.fullName,
            grade: prof.grade,
            counselor: prof.counselor,
            counselorEmail: prof.counselorEmail,
            readingLevel: prof.readingLevel,
            gpa: prof.gpa,
            iep: prof.iep,
            plan504: prof.plan504,
            el: prof.el,
            photoUrl: prof.photoUrl
          },
          summary: {
            referrals: prof.incidents.length,
            suspensions: prof.incidents.filter(function (i) { return i.suspended; }).length,
            tardies: prof.tardies,
            cuts: prof.cuts,
            absences: prof.absences,
            attendanceRate: prof.attendanceRate,
            failingCourses: prof.failingCourses,
            fiveStarPoints: prof.fiveStarPoints
          },
          schedule: prof.schedule,
          grades: prof.grades,
          attendance: {
            tardies: prof.tardies,
            cuts: prof.cuts,
            absences: prof.absences,
            attendanceRate: prof.attendanceRate,
            rows: prof.classAttendance
          },
          incidents: prof.incidents,
          lop: { active: prof.lopCases.some(function (c) { return c.status === 'Active LOP'; }), cases: prof.lopCases },
          supports: []
        }
      };
    },
    getStudentDisciplineProfileSection: function (uid, section) {
      var core = global.PBIS_DEMO_RPC.getStudentDisciplineProfileCore(uid);
      return { ok: true, revision: core.revision, section: section, data: core.data };
    },
    getStudentDisciplineAttendance: function (uid) {
      return global.PBIS_DEMO_RPC.getStudentDrawerClassAttendance(uid);
    },
    getFreshmanCheckConnectData: function () {
      var db = global.PBIS_DEMO_DB.get();
      return {
        ok: true,
        rows: db.checkConnect,
        summary: {
          total: db.checkConnect.length,
          onTrack: db.checkConnect.filter(function (c) { return c.goalStatus === 'On Track'; }).length,
          needsFollowUp: db.checkConnect.filter(function (c) { return c.goalStatus === 'Needs Follow-Up'; }).length
        }
      };
    },
    getLOPWorkflowStatus: function () {
      var db = global.PBIS_DEMO_DB.get();
      return {
        ok: true,
        cases: db.lopCases,
        activeCount: db.lopCases.filter(function (c) { return c.status === 'Active LOP'; }).length,
        pendingCount: db.lopCases.filter(function (c) { return c.status === 'Pending Review'; }).length,
        restoredCount: db.lopCases.filter(function (c) { return c.status === 'Restored'; }).length
      };
    },
    getLOPGroupedAccess: function () {
      return { ok: true, attendance: true, behaviorGrades: true, canReview: true };
    },
    // --- Interactive Site Launcher / Guided Onboarding (persisted in localStorage) ---
    getStoredSettings: function () {
      var custom = {};
      try { custom = JSON.parse(global.localStorage.getItem('pbis_demo_custom_site_v1') || '{}'); } catch (e) {}
      var defaults = {
        SCHOOL_NAME: 'Oakridge High School',
        SCHOOL_SHORT_CODE: 'OHS',
        SCHOOL_MASCOT: 'Titans',
        ACTIVE_SCHOOL_YEAR: '26-27',
        SCHOOL_YEAR: '26-27',
        TIER1_SLOGAN_SHORT: 'PRIDE',
        TIER1_SLOGAN_FULL: 'Titans Lead With Pride',
        TIER1_RECOGNITION_PROGRAM: 'Titan 300',
        TIER1_EXPECTATIONS: 'Perseverance, Respect, Integrity, Dedication, Excellence',
        BRAND_PRIMARY_COLOR: '#0b2a58',
        BRAND_ACCENT_COLOR: '#d97706',
        FIVE_STAR_ENABLED: 'true',
        SCHOOL_LOGO_FILE_ID: custom.SCHOOL_LOGO_FILE_ID || 'DEMO-CREST-OHS',
        ADMIN_EMAILS: 'm.patel@oakridgeusd.edu, m.vance@oakridgeusd.edu, e.brooks@oakridgeusd.edu',
        SITE_PROVISIONED: custom.SITE_PROVISIONED || 'false',
        TEMPLATES_CLONED: custom.TEMPLATES_CLONED || 'false'
      };
      return Object.assign({}, defaults, custom);
    },
    getSetupConfigurationSettings: function () {
      var s = global.PBIS_DEMO_RPC.getStoredSettings();
      return {
        ok: true,
        settings: s,
        branding: {
          schoolName: s.SCHOOL_NAME,
          shortCode: s.SCHOOL_SHORT_CODE,
          mascot: s.SCHOOL_MASCOT,
          tier1SloganShort: s.TIER1_SLOGAN_SHORT,
          tier1SloganFull: s.TIER1_SLOGAN_FULL,
          tier1RecognitionProgram: s.TIER1_RECOGNITION_PROGRAM,
          primaryColor: s.BRAND_PRIMARY_COLOR,
          accentColor: s.BRAND_ACCENT_COLOR,
          schoolYear: s.ACTIVE_SCHOOL_YEAR || s.SCHOOL_YEAR || '26-27',
          fiveStarEnabled: s.FIVE_STAR_ENABLED !== 'false'
        }
      };
    },
    saveSystemSettings: function (formData) {
      var current = global.PBIS_DEMO_RPC.getStoredSettings();
      var merged = Object.assign({}, current, formData || {}, { SITE_IDENTITY_SAVED: 'true' });
      try { global.localStorage.setItem('pbis_demo_custom_site_v1', JSON.stringify(merged)); } catch (e) {}
      global.__SITE_BRANDING__ = {
        schoolName: merged.SCHOOL_NAME,
        shortCode: merged.SCHOOL_SHORT_CODE,
        mascot: merged.SCHOOL_MASCOT,
        tier1SloganShort: merged.TIER1_SLOGAN_SHORT,
        tier1SloganFull: merged.TIER1_SLOGAN_FULL,
        tier1RecognitionProgram: merged.TIER1_RECOGNITION_PROGRAM,
        primaryColor: merged.BRAND_PRIMARY_COLOR,
        accentColor: merged.BRAND_ACCENT_COLOR,
        fiveStarEnabled: merged.FIVE_STAR_ENABLED !== 'false',
        archive: null
      };
      if (merged.BRAND_PRIMARY_COLOR) document.documentElement.style.setProperty('--site-primary', merged.BRAND_PRIMARY_COLOR);
      if (merged.BRAND_ACCENT_COLOR) document.documentElement.style.setProperty('--site-accent', merged.BRAND_ACCENT_COLOR);
      if (typeof global.__PBIS_APPLY_DEMO_BRANDING__ === 'function') {
        global.__PBIS_APPLY_DEMO_BRANDING__();
      }
      return 'All settings saved for ' + (merged.SCHOOL_NAME || 'your test site') + '! Switch to any dashboard to preview your custom site live.';
    },
    uploadSiteLogo: function (dataUrl, fileName) {
      var fileId = 'DEMO-LOGO-' + Date.now();
      try {
        global.localStorage.setItem('pbis_demo_custom_logo_v1', String(dataUrl || ''));
        var cur = global.PBIS_DEMO_RPC.getStoredSettings();
        cur.SCHOOL_LOGO_FILE_ID = fileId;
        global.localStorage.setItem('pbis_demo_custom_site_v1', JSON.stringify(cur));
      } catch (e) {}
      if (typeof global.__PBIS_APPLY_DEMO_BRANDING__ === 'function') {
        global.__PBIS_APPLY_DEMO_BRANDING__();
      }
      return {
        ok: true,
        fileId: fileId,
        logoBase64: dataUrl,
        message: 'Uploaded custom test logo "' + (fileName || 'logo.png') + '" and applied across all dashboards!'
      };
    },
    provisionSiteWorkspace: function () {
      var s = global.PBIS_DEMO_RPC.getStoredSettings();
      var code = s.SCHOOL_SHORT_CODE || 'TEST';
      s.SITE_PROVISIONED = 'true';
      try { global.localStorage.setItem('pbis_demo_custom_site_v1', JSON.stringify(s)); } catch (e) {}
      return {
        ok: true,
        message: 'Test site workspace provisioned for ' + (s.SCHOOL_NAME || 'Test High School') + ' (' + code + ')!',
        created: [
          'Core Workbook Tabs (STU201, USTUDWN, IDS202, IDS201, ATP401, GRD401, LOP_Cases, LD_Assignments)',
          code + ' PBIS Root Folder',
          code + ' Notice Templates',
          code + ' PBIS Archives',
          code + ' Student Photos'
        ],
        rootFolderUrl: '#demo-site-folder',
        linkedFolders: [
          { name: code + ' Notice Templates', status: 'created', url: '#demo-templates' },
          { name: code + ' PBIS Archives', status: 'created', url: '#demo-archives' },
          { name: code + ' Student Photos', status: 'created', url: '#demo-photos' },
          { name: code + ' Exports', status: 'created', url: '#demo-exports' }
        ]
      };
    },
    cloneStarterNoticeTemplates: function () {
      var s = global.PBIS_DEMO_RPC.getStoredSettings();
      s.TEMPLATES_CLONED = 'true';
      try { global.localStorage.setItem('pbis_demo_custom_site_v1', JSON.stringify(s)); } catch (e) {}
      return {
        ok: true,
        folderUrl: '#demo-templates',
        message: 'Cloned 6 starter notice templates (LOP Initial, LOP Restoration, Tardy Warning, Cut Warning, Escort Notice, Lunch Detention) branded for ' + (s.SCHOOL_NAME || 'your test site') + '!'
      };
    },
    getSetupHealth: function () {
      var s = global.PBIS_DEMO_RPC.getStoredSettings();
      return {
        ok: true,
        healthy: true,
        checks: [
          { name: 'Synthetic Student Roster (STU201)', status: 'ok', detail: '2,500 fictional students loaded' },
          { name: 'Synthetic Behavior Log (IDS202)', status: 'ok', detail: '2,144 incidents connected to in-browser demo store' },
          { name: 'Site Branding Profile', status: 'ok', detail: (s.SCHOOL_NAME || 'Oakridge High School') + ' (' + (s.SCHOOL_SHORT_CODE || 'OHS') + ' — ' + (s.SCHOOL_MASCOT || 'Titans') + ')' },
          { name: 'Site Workspace Provisioning', status: s.SITE_PROVISIONED === 'true' ? 'ok' : 'warn', detail: s.SITE_PROVISIONED === 'true' ? 'Folders & core tabs provisioned' : 'Click "Provision Site Folders & Tabs" to test' }
        ]
      };
    },
    getSiteOnboardingStatus: function () {
      var s = global.PBIS_DEMO_RPC.getStoredSettings();
      var customLogo = '';
      try { customLogo = global.localStorage.getItem('pbis_demo_custom_logo_v1') || ''; } catch (e) {}
      var iconLink = document.querySelector('link[rel="icon"]');
      var logoBase64 = customLogo || (iconLink ? iconLink.href : '');
      var identityDone = s.SITE_IDENTITY_SAVED === 'true' || s.SCHOOL_NAME !== 'Oakridge High School';
      var logoDone = !!customLogo || !!s.SCHOOL_LOGO_FILE_ID;
      var provisionedDone = s.SITE_PROVISIONED === 'true';
      var templatesDone = s.TEMPLATES_CLONED === 'true';
      var steps = [
        { title: 'School Identity & Branding', done: identityDone, detail: (s.SCHOOL_NAME || 'Oakridge High School') + ' (' + (s.SCHOOL_SHORT_CODE || 'OHS') + ' ' + (s.SCHOOL_MASCOT || 'Titans') + ') — edit fields below and click SAVE ALL SETTINGS.' },
        { title: 'School Crest / Logo', done: logoDone, detail: customLogo ? 'Custom logo uploaded and active across all dashboards.' : 'Using default crest — click Upload Logo to test your own PNG/SVG.' },
        { title: 'Provision Site Folders & Tabs', done: provisionedDone, detail: provisionedDone ? 'Site folder tree and core workbook tabs provisioned.' : 'Click "Provision Site Folders & Tabs" above to simulate workspace setup.' },
        { title: 'Clone Starter Notice Templates', done: templatesDone, detail: templatesDone ? '6 starter notice templates cloned and branded.' : 'Click "Clone Notice Templates" above to generate site-branded letters.' }
      ];
      var doneCount = steps.filter(function (x) { return x.done; }).length;
      return {
        ok: true,
        completed: doneCount === steps.length,
        step: doneCount,
        totalSteps: steps.length,
        readinessPct: Math.round((doneCount / steps.length) * 100),
        logoBase64: logoBase64,
        steps: steps
      };
    },
    getLunchDetentionTeacherList: function () {
      return global.PBIS_DEMO_DB.get().staff.teachers.slice(0, 4).map(function (t) {
        return { name: t.name, email: t.email, room: t.room };
      });
    },
    getTeacherListByDepartment: function () {
      var db = global.PBIS_DEMO_DB.get();
      var teachers = (db.staff.teachers || []).map(function (t) {
        var parts = String(t.name || '').trim().split(/\s+/);
        var ids201Name = parts.length >= 2 ? (parts[parts.length - 1] + ', ' + parts[0]) : t.name;
        // Collect unique courses taught by this teacher across USTUDWN schedules
        var courseSet = {};
        if (t.course) courseSet[t.course] = true;
        (db.students || []).forEach(function (s) {
          (s.schedule || []).forEach(function (p) {
            if (p.teacherEmail === t.email && p.course) courseSet[p.course] = true;
          });
        });
        return {
          ids201Name: ids201Name,
          name: t.name,
          displayName: t.name,
          email: t.email,
          department: t.dept || 'Faculty',
          room: t.room || '',
          courses: Object.keys(courseSet)
        };
      }).sort(function (a, b) {
        return String(a.ids201Name).localeCompare(String(b.ids201Name));
      });
      return { ok: true, teachers: teachers };
    },
    getAdminSurveyCatalog: function () {
      return {
        ok: true,
        surveys: [
          { id: 'CLIMATE-2026-FALL', name: 'Fall 2026 Student Climate Pulse', enabled: true, responses: 126 }
        ]
      };
    },
    getReportCenterState: function () {
      var db = global.PBIS_DEMO_DB.get();
      return {
        ok: true,
        generatedAt: '2026-12-14T08:00:00Z',
        reports: [
          { id: 'rep-monthly-pbis', title: 'Monthly PBIS Executive Summary', category: 'Schoolwide', status: 'Ready', rows: db.referrals.length, updatedAt: '2026-12-14' },
          { id: 'rep-chronic-att', title: 'Attendance & Tardy Risk Roster', category: 'Attendance', status: 'Ready', rows: db.students.filter(function (s) { return s.chronicAbsent; }).length, updatedAt: '2026-12-14' },
          { id: 'rep-lop-active', title: 'Active LOP & Restoration Status', category: 'LOP', status: 'Ready', rows: db.lopCases.length, updatedAt: '2026-12-14' },
          { id: 'rep-yoy-trend', title: '3-Year PBIS Trend Comparison (24-25 to 26-27)', category: 'Analytics', status: 'Ready', rows: 3, updatedAt: '2026-12-14' }
        ],
        summary: {
          enrollment: db.students.length,
          referrals: db.referrals.length,
          activeLop: db.lopCases.filter(function (c) { return c.status === 'Active LOP'; }).length
        }
      };
    }
  });
})(window);
