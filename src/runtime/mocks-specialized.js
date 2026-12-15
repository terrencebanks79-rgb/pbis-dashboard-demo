/* PBIS Portfolio Demo — Phase 3 Specialized Dashboard Mocks
 * Covers: LOP Workspace (Attendance & Behavior/Grades), Attendance Decision Center,
 * SPED Dashboard, Security Pass Console, and SNIC / Class Access Standalone Dashboard.
 */
(function (global) {
  'use strict';

  global.PBIS_DEMO_RPC = global.PBIS_DEMO_RPC || {};

  // --- Security Pass Console State ---
  var securityRequests = [
    {
      requestId: 'REQ-2001',
      createdAt: new Date(Date.now() - 4 * 60000).toISOString(),
      updatedAt: new Date(Date.now() - 2 * 60000).toISOString(),
      studentUid: '9001007',
      studentName: 'Alvarez, Noah',
      grade: '11',
      teacherEmail: 'j.martinez@oakridgeusd.edu',
      teacherName: 'Jordan Martinez',
      period: '3',
      course: 'English 10',
      room: 'B-204',
      destination: 'Restroom',
      escortReason: 'Active Escort Protocol',
      riskSummary: 'Tier 3 safety check-in plan',
      status: 'open',
      assignedToEmail: '',
      assignedToName: '',
      note: 'Please escort from Building B.'
    },
    {
      requestId: 'REQ-2002',
      createdAt: new Date(Date.now() - 12 * 60000).toISOString(),
      updatedAt: new Date(Date.now() - 6 * 60000).toISOString(),
      studentUid: '9001014',
      studentName: 'Castillo, Gabriel',
      grade: '10',
      teacherEmail: 'r.chen@oakridgeusd.edu',
      teacherName: 'Rachel Chen',
      period: '3',
      course: 'Algebra II',
      room: 'C-112',
      destination: 'Counseling Office',
      escortReason: 'Restorative Transition Support',
      riskSummary: 'Escort watch active through Jan 15',
      status: 'en_route',
      assignedToEmail: 'campus.security@oakridgeusd.edu',
      assignedToName: 'Officer Sam Morales',
      note: 'En route to Building C.'
    }
  ];

  // --- Attendance Support Plans State ---
  var savedAttendancePlans = {};

  function buildLopWorkspacePayload(scope) {
    var db = global.PBIS_DEMO_DB.get();
    var targetScope = scope === 'behavior_grades' ? 'behavior_grades' : 'attendance';
    var scopedCases = db.lopCases.filter(function (c) { return c.scope === targetScope; });
    if (!scopedCases.length) scopedCases = db.lopCases.slice(0, 8);

    var cases = scopedCases.map(function (c) {
      var st = global.PBIS_DEMO_DB.findStudent(c.studentId) || db.students[0];
      return {
        caseId: c.id,
        id: c.id,
        uid: c.studentId,
        studentId: c.studentId,
        name: c.studentName,
        studentName: c.studentName,
        grade: String(c.grade),
        scope: targetScope,
        status: c.status,
        reason: c.reason,
        reasons: c.reason,
        tardies: c.tardies,
        cuts: c.cuts,
        fCount: c.failingCourses,
        fs: c.failingCourses,
        counselor: c.counselorName,
        assignedReviewer: c.assignedReviewer,
        expirationDate: c.expirationDate || '2027-01-29',
        entryDate: c.updatedAt || '2026-11-12',
        reviewDueDate: '2026-12-18',
        parentEmail: 'parent.' + (st ? st.lastName.toLowerCase() : 'demo') + '@example.com',
        language: 'English',
        noticeSent: c.status === 'Active LOP',
        photoUrl: st ? st.avatar : ''
      };
    });

    var active = cases.filter(function (c) { return c.status === 'Active LOP'; });
    var pending = cases.filter(function (c) { return c.status === 'Pending Review'; });
    var restored = cases.filter(function (c) { return c.status === 'Restored'; });

    return {
      ok: true,
      scope: targetScope,
      title: targetScope === 'behavior_grades' ? 'LOP Behavior & Grades Dashboard' : 'LOP Attendance Dashboard',
      generatedAt: '2026-12-14T08:00:00Z',
      syncTime: '12/14/2026 @ 8:00 AM',
      summary: {
        total: cases.length,
        active: active.length,
        pendingReview: pending.length,
        restored: restored.length,
        reviewDueToday: Math.min(3, pending.length),
        noticesPending: Math.min(2, active.length)
      },
      cases: cases,
      activeCases: active,
      candidates: pending,
      restoredCases: restored,
      sourceStatus: [
        { key: 'attendance', label: 'Attendance_History (ATP401)', required: true, freshness: { stale: false, label: 'Current (Dec 14, 2026)' } },
        { key: 'grades', label: 'GRD401_Current', required: true, freshness: { stale: false, label: 'Current (Dec 8, 2026)' } },
        { key: 'behavior', label: 'IDS202 Behavior Log', required: true, freshness: { stale: false, label: 'Current (Dec 14, 2026)' } }
      ],
      sourceReadiness: {
        ok: true,
        overall: 'Current',
        sources: [
          { name: 'Attendance_History (ATP401)', status: 'Current', dataThrough: '2026-12-14' },
          { name: 'GRD401_Current', status: 'Current', dataThrough: '2026-12-08' },
          { name: 'IDS202 Behavior Log', status: 'Current', dataThrough: '2026-12-14' }
        ]
      }
    };
  }

  Object.assign(global.PBIS_DEMO_RPC, {
    // 1. Attendance Decision Center (2 RPCs)
    getAttendanceDecisionCenterData: function () {
      var db = global.PBIS_DEMO_DB.get();
      var atRisk = db.students.filter(function (s) { return s.tardies >= 5 || s.cuts >= 2 || s.chronicAbsent; });
      var rows = atRisk.map(function (s) {
        var plan = savedAttendancePlans[s.id] || {};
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
          attendanceRate: s.attendanceRate,
          chronicAbsent: s.chronicAbsent,
          tier: s.tier,
          iep: s.isSped,
          plan504: s.is504,
          decisionRule: s.cuts >= 4 ? 'Class Cut Pattern (4+ Cuts)' : (s.tardies >= 10 ? 'Chronic Tardy Tier 2/3' : 'Early Warning Attendance'),
          barrier: plan.barrier || (s.tardies >= 10 ? 'Passing Period / Morning Arrival' : 'Academic Avoidance'),
          interventionFit: plan.interventionFit || (s.tier === 3 ? 'Check & Connect + Family Conference' : 'Tardy Reset Contract'),
          owner: plan.owner || s.counselorName,
          status: plan.status || (s.tier >= 2 ? 'Active Plan' : 'Needs Review'),
          notes: plan.notes || 'Synthetic attendance support tracking.'
        };
      });
      return {
        ok: true,
        syncTime: '12/14/2026 @ 8:00 AM',
        summary: {
          totalStudents: db.students.length,
          atRiskCount: rows.length,
          chronicAbsentCount: db.students.filter(function (s) { return s.chronicAbsent; }).length,
          totalTardies: db.students.reduce(function (a, s) { return a + s.tardies; }, 0),
          totalCuts: db.students.reduce(function (a, s) { return a + s.cuts; }, 0),
          activePlans: rows.filter(function (r) { return r.status === 'Active Plan'; }).length
        },
        rows: rows,
        students: rows
      };
    },
    saveAttendanceSupportPlan: function (payload) {
      if (payload && (payload.uid || payload.studentId)) {
        var key = String(payload.uid || payload.studentId);
        savedAttendancePlans[key] = Object.assign({}, savedAttendancePlans[key] || {}, payload);
      }
      return { ok: true, message: 'Demo Mode: Attendance support plan saved locally.' };
    },

    // 2. SPED Dashboard (3 RPCs)
    checkSPEDTeacherAccess: function () {
      return { ok: true, authorized: true, isSPEDTeacher: true, role: 'spedadmin', isSpedAdmin: true, email: 'b.taylor@oakridgeusd.edu' };
    },
    getSPEDDashboardData: function () {
      var db = global.PBIS_DEMO_DB.get();
      var spedStudents = db.students.filter(function (s) { return s.isSped; });
      var rows = spedStudents.map(function (s) {
        return {
          uid: s.id,
          id: s.id,
          name: s.name,
          fullName: s.fullName,
          grade: String(s.grade),
          counselor: s.counselorName,
          caseManager: 'Brianna Taylor',
          gpa: s.gpa,
          failingCourses: s.failingCourses,
          tardies: s.tardies,
          cuts: s.cuts,
          absences: s.absences,
          attendanceRate: s.attendanceRate,
          referrals: s.referralCount,
          suspensions: s.suspensionCount,
          suspensionDays: s.suspensionCount * 1.5,
          tier: s.tier,
          hasIepDocument: true,
          lopActive: s.lopActive,
          photoUrl: s.avatar
        };
      });
      return {
        ok: true,
        syncTime: '12/14/2026 @ 8:00 AM',
        role: 'spedadmin',
        email: 'b.taylor@oakridgeusd.edu',
        summary: {
          totalSpedStudents: rows.length,
          studentsWithReferrals: rows.filter(function (r) { return r.referrals > 0; }).length,
          studentsSuspended: rows.filter(function (r) { return r.suspensions > 0; }).length,
          totalSuspensionDays: rows.reduce(function (a, r) { return a + r.suspensionDays; }, 0),
          chronicAbsentCount: rows.filter(function (r) { return r.absences >= 10; }).length,
          activeLopCount: rows.filter(function (r) { return r.lopActive; }).length
        },
        students: rows,
        caseload: rows,
        spedTeachers: db.staff.teachers.filter(function (t) { return t.isSped || t.dept === 'SPED' || t.dept === 'English'; }).slice(0, 3)
      };
    },

    // 3. Security Pass Console (2 RPCs)
    getSecurityPassRequests: function () {
      return {
        ok: true,
        syncTime: '12/14/2026 @ 8:00 AM',
        requests: securityRequests,
        activeCount: securityRequests.filter(function (r) { return r.status !== 'completed' && r.status !== 'cancelled'; }).length
      };
    },
    updateSecurityPassRequest: function (requestId, nextStatus, note) {
      securityRequests.forEach(function (r) {
        if (r.requestId === requestId) {
          r.status = nextStatus || 'completed';
          r.updatedAt = new Date().toISOString();
          if (note) r.note = note;
        }
      });
      return { ok: true, requests: securityRequests, message: 'Demo Mode: Pass request status updated.' };
    },

    // 4. SNIC / Class Access Standalone Dashboard (1 RPC)
    getStandaloneSnicDashboardData: function () {
      var db = global.PBIS_DEMO_DB.get();
      var snicRefs = db.referrals.slice(0, Math.max(18, Math.round(db.referrals.length * 0.3)));
      var byPeriod = [1, 2, 3, 4, 5, 6].map(function (p) {
        return { period: 'P' + p, label: 'Period ' + p, count: snicRefs.filter(function (r) { return r.period === p; }).length };
      });
      return {
        ok: true,
        syncTime: '12/14/2026 @ 8:00 AM',
        schoolName: 'Oakridge High School',
        kpis: {
          totalIncidents: snicRefs.length,
          uniqueStudents: new Set(snicRefs.map(function (r) { return r.studentId; })).size,
          worstPeriodLabel: 'Period 3',
          qualityPct: 96.4,
          avgMinutesLost: 18
        },
        periodData: byPeriod,
        heatmap: {
          columns: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'],
          rows: [
            { label: 'Grade 9', cells: [3, 4, 6, 3, 2, 2] },
            { label: 'Grade 10', cells: [2, 3, 5, 2, 3, 1] },
            { label: 'Grade 11', cells: [1, 2, 4, 2, 1, 1] },
            { label: 'Grade 12', cells: [1, 1, 2, 1, 1, 1] }
          ],
          columnTotals: [7, 10, 17, 8, 7, 5],
          grandTotal: 54,
          max: 6
        },
        incidentTypeMix: [
          { label: 'Class Disruption', count: 14 },
          { label: 'Defiance / Non-Compliance', count: 11 },
          { label: 'Cell Phone / Tech Misuse', count: 8 },
          { label: 'Skipping / Out of Bounds', count: 6 }
        ],
        actionData: [
          { label: 'Restorative Conference', count: 16 },
          { label: 'Lunch Detention', count: 13 },
          { label: 'Parent Contact', count: 19 }
        ],
        dataQuality: { completenessPct: 96.4 }
      };
    },

    // 5. LOP Workspace Dashboard (Attendance & Behavior/Grades)
    getLOPWorkspaceData: function (scope) {
      return buildLopWorkspacePayload(scope);
    },
    refreshLOPWorkspaceData: function (scope) {
      return buildLopWorkspacePayload(scope);
    },
    getLOPWorkspaceSupplementalData: function (scope) {
      var base = buildLopWorkspacePayload(scope);
      return { ok: true, scope: base.scope, noticeQueue: base.activeCases.slice(0, 4), reprintCandidates: base.activeCases.slice(0, 3) };
    },
    getLOPWorkspaceHistoryData: function (scope) {
      var base = buildLopWorkspacePayload(scope);
      return { ok: true, scope: base.scope, history: base.cases };
    },
    getLOPWorkspaceCaseEvidence: function (caseId) {
      var db = global.PBIS_DEMO_DB.get();
      var c = db.lopCases.find(function (x) { return x.id === caseId; }) || db.lopCases[0];
      return {
        ok: true,
        caseId: c ? c.id : caseId,
        tardies: c ? c.tardies : 11,
        cuts: c ? c.cuts : 4,
        failingCourses: c ? c.failingCourses : 1,
        summary: 'Synthetic attendance & academic evidence snapshot (through 2026-12-14).'
      };
    },
    getLOPWorkspaceCaseEvidenceBatch: function (caseIds) {
      var map = {};
      (caseIds || []).forEach(function (id) {
        map[id] = global.PBIS_DEMO_RPC.getLOPWorkspaceCaseEvidence(id);
      });
      return { ok: true, evidenceById: map };
    },
    getLOPWorkspaceParentNoticePreview: function (caseId) {
      return {
        ok: true,
        subject: 'Oakridge High School — Loss of Privilege (LOP) Notice (Demo Preview)',
        html: '<div style="font-family:Arial,sans-serif;padding:16px"><h3>Oakridge High School — PBIS Support Notice</h3><p>This is a simulated parent notice preview for case <strong>' + String(caseId || 'LOP-201') + '</strong>. No real email is sent in Demo Mode.</p></div>'
      };
    },
    getLOPWorkspaceParentNoticeBatchPreview: function (ids) {
      return global.PBIS_DEMO_RPC.getLOPWorkspaceParentNoticePreview((ids && ids[0]) || 'Batch');
    },
    getLOPWorkspaceRestorationParentNoticePreview: function (caseId) {
      return {
        ok: true,
        subject: 'Oakridge High School — Privileges Restored! (Demo Preview)',
        html: '<div style="font-family:Arial,sans-serif;padding:16px"><h3>Privileges Restored — Oakridge High School</h3><p>Simulated restoration celebration notice for case <strong>' + String(caseId || 'LOP-201') + '</strong>.</p></div>'
      };
    },
    reviewLOPWorkspaceCase: function (caseId, decision) {
      var db = global.PBIS_DEMO_DB.get();
      var c = db.lopCases.find(function (x) { return x.id === caseId; });
      if (c && decision) {
        c.status = /restore/i.test(String(decision)) ? 'Restored' : (/active|continue/i.test(String(decision)) ? 'Active LOP' : c.status);
        global.PBIS_DEMO_DB.save();
      }
      return { ok: true, message: 'Demo Mode: Case review saved locally.' };
    },
    activateLOPWorkspaceCase: function (caseId) {
      return global.PBIS_DEMO_RPC.reviewLOPWorkspaceCase(caseId, 'Active LOP');
    },
    searchLOPWorkspaceStudent: function (query) {
      var q = String(query || '').toLowerCase();
      var db = global.PBIS_DEMO_DB.get();
      var matches = db.students.filter(function (s) {
        return s.fullName.toLowerCase().indexOf(q) >= 0 || s.id.indexOf(q) >= 0;
      }).slice(0, 10);
      return { ok: true, results: matches };
    },
    searchLOPCaseRecords: function (query) {
      var q = String(query || '').toLowerCase();
      var db = global.PBIS_DEMO_DB.get();
      var matches = db.lopCases.filter(function (c) {
        return c.studentName.toLowerCase().indexOf(q) >= 0 || c.studentId.indexOf(q) >= 0 || c.id.toLowerCase().indexOf(q) >= 0;
      });
      return { ok: true, rows: matches };
    }
  });
})(window);
