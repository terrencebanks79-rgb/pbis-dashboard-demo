/* PBIS Portfolio Demo — Phase 3 Specialized Dashboard Mocks
 * Complete exact-schema mocks for:
 * - LOP Workspace (Attendance & Behavior/Grades)
 * - Attendance Decision Center
 * - SPED Dashboard
 * - Security Pass Console
 * - SNIC / Class Access Standalone Dashboard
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
    if (!scopedCases.length) scopedCases = db.lopCases.slice(0, 10);

    var mapped = scopedCases.map(function (c, idx) {
      var st = global.PBIS_DEMO_DB.findStudent(c.studentId) || db.students[idx % db.students.length];
      var normStatus = c.status === 'Active LOP' ? 'ACTIVE' : (c.status === 'Restored' ? 'RESTORED' : 'PENDING');
      var trigReason = targetScope === 'behavior_grades'
        ? (c.failingCourses >= 2 ? 'Grades (' + c.failingCourses + ' Fs)' : 'Behavior / Suspension')
        : (c.cuts >= 4 ? 'Cuts (' + c.cuts + ')' : 'Tardies (' + c.tardies + ')');
      return {
        caseId: c.id,
        candidateId: 'CAND-' + (301 + idx),
        id: c.id,
        uid: c.studentId,
        studentId: c.studentId,
        name: c.studentName,
        studentName: c.studentName,
        grade: String(c.grade),
        scope: targetScope,
        status: normStatus,
        isOpen: normStatus !== 'RESTORED',
        reason: trigReason,
        reasons: trigReason,
        primaryReason: trigReason,
        tardies: c.tardies,
        cuts: c.cuts,
        fCount: c.failingCourses,
        fs: c.failingCourses,
        counselor: c.counselorName,
        assignedReviewer: c.assignedReviewer,
        expirationDate: c.expirationDate || '2027-01-29',
        expiration: c.expirationDate || '2027-01-29',
        expirationKey: c.expirationDate || '2027-01-29',
        entryDate: c.updatedAt || '2026-11-12',
        reviewDueDate: '2026-12-18',
        parentEmail: 'parent.' + (st ? st.lastName.toLowerCase() : 'demo') + '@example.com',
        language: 'English',
        noticeSent: normStatus === 'ACTIVE',
        photoUrl: st ? st.avatar : ''
      };
    });

    var active = mapped.filter(function (c) { return c.status === 'ACTIVE'; });
    var candidates = mapped.filter(function (c) { return c.status === 'PENDING'; });
    var restored = mapped.filter(function (c) { return c.status === 'RESTORED'; });

    return {
      ok: true,
      scope: targetScope,
      title: targetScope === 'behavior_grades' ? 'LOP Behavior & Grades Dashboard' : 'LOP Attendance Dashboard',
      generatedAt: '2026-12-14T08:00:00Z',
      syncTime: '12/14/2026 @ 8:00 AM',
      supplementalPending: false,
      supplementalError: '',
      sourceStatus: [
        { key: 'attendance', label: 'Attendance_History (ATP401)', required: true, freshness: { stale: false, label: 'Current (Dec 14, 2026)' } },
        { key: 'grades', label: 'GRD401_Current', required: true, freshness: { stale: false, label: 'Current (Dec 8, 2026)' } },
        { key: 'behavior', label: 'IDS202 Behavior Log', required: true, freshness: { stale: false, label: 'Current (Dec 14, 2026)' } }
      ],
      summary: {
        total: mapped.length,
        active: active.length,
        pendingReview: candidates.length,
        restored: restored.length,
        reviewDueToday: Math.min(3, candidates.length),
        noticesPending: Math.min(2, active.length)
      },
      cases: active.concat(restored),
      activeCases: active,
      candidates: candidates,
      restoredCases: restored,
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
    // 1. Attendance Decision Center (exact adcBuildQueue + metrics schema)
    getAttendanceDecisionCenterData: function (windowKey) {
      var db = global.PBIS_DEMO_DB.get();
      var students = db.students;
      var toRow = function (s) {
        var absPct = +(100 - s.attendanceRate).toFixed(1);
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
          odrs: s.referralCount,
          attendanceRate: s.attendanceRate,
          absencePct: absPct,
          currentPct: absPct,
          projectedPct: +(absPct + 2.4).toFixed(1),
          truancyOccurrences: s.cuts + Math.floor(s.tardies / 3),
          attendanceConcernEvents: s.tardies + s.cuts,
          riskFactors: (s.cuts >= 3 ? 'Class Cuts + ' : '') + (s.tardies >= 8 ? 'Tardies + ' : '') + (s.referralCount >= 2 ? 'ODRs' : 'Absences'),
          riskScore: s.tardies + s.cuts * 3 + s.referralCount * 4,
          tier: s.tier === 3 ? 'Severe' : 'Moderate',
          iep: s.isSped,
          plan504: s.is504
        };
      };

      var chronicSevere = students.filter(function (s) { return s.absences >= 14; }).map(toRow);
      var chronicModerate = students.filter(function (s) { return s.absences >= 10 && s.absences < 14; }).map(toRow);
      var tripleThreats = students.filter(function (s) { return s.tier === 3; }).map(toRow);
      var attBehCorr = students.filter(function (s) { return s.tardies >= 6 && s.referralCount >= 2; }).map(toRow);
      var sarb = students.filter(function (s) { return s.cuts >= 5; }).map(toRow);
      var sart = students.filter(function (s) { return s.cuts >= 3 && s.cuts < 5; }).map(toRow);
      var earlyWarning = students.filter(function (s) { return s.tardies >= 5 && s.absences < 10; }).slice(0, 12).map(toRow);
      var firstTimeChronic = chronicModerate.slice(0, 6);

      var totalTardies = students.reduce(function (a, s) { return a + s.tardies; }, 0);
      var totalCuts = students.reduce(function (a, s) { return a + s.cuts; }, 0);

      return {
        ok: true,
        windowKey: windowKey || 'currentSemester',
        syncTime: '12/14/2026 @ 8:00 AM',
        source: 'Attendance_History (Oakridge Demo)',
        totalRows: db.attendanceEvents ? db.attendanceEvents.length : 339,
        totalStudents: students.length,
        sourceDays: 82,
        totalTardies: totalTardies,
        totalCuts: totalCuts,
        kpis: {
          totalStudents: students.length,
          totalTardies: totalTardies,
          totalCuts: totalCuts,
          chronicCount: chronicSevere.length + chronicModerate.length,
          chronicRate: +(((chronicSevere.length + chronicModerate.length) / students.length) * 100).toFixed(1),
          earlyWarningCount: earlyWarning.length,
          sourceDays: 82
        },
        chronicSevere: chronicSevere,
        chronicModerate: chronicModerate,
        tripleThreats: tripleThreats,
        attBehCorr: attBehCorr,
        sarb: sarb,
        sart: sart,
        earlyWarning: earlyWarning,
        firstTimeChronic: firstTimeChronic,
        supportPlans: savedAttendancePlans
      };
    },
    saveAttendanceSupportPlan: function (payload) {
      if (payload && (payload.uid || payload.studentId)) {
        var key = String(payload.uid || payload.studentId).toLowerCase();
        savedAttendancePlans[key] = Object.assign({}, savedAttendancePlans[key] || {}, payload);
      }
      return { ok: true, message: 'Demo Mode: Attendance support plan saved locally.' };
    },

    // 2. SPED Dashboard (exact applyLiveSPEDDashboardData schema)
    checkSPEDTeacherAccess: function () {
      return { ok: true, authorized: true, isSPEDTeacher: true, role: 'spedadmin', isSpedAdmin: true, email: 'b.taylor@oakridgeusd.edu' };
    },
    getSPEDDashboardData: function () {
      var db = global.PBIS_DEMO_DB.get();
      var spedStudents = db.students.filter(function (s) { return s.isSped; });
      var spedUids = {};
      spedStudents.forEach(function (s) { spedUids[s.id] = true; });

      var incidentRows = db.referrals.filter(function (r) { return spedUids[r.studentId]; }).map(function (r) {
        return {
          id: r.id,
          uid: r.studentId,
          studentName: r.studentName,
          grade: String(r.grade),
          date: r.date,
          violationType: r.behavior,
          severity: r.severity,
          disciplinaryResponse: r.actionTaken,
          days: r.suspended ? 1 : 0,
          reporter: r.reporterName,
          status: r.status
        };
      });

      var caseloadSnapshot = spedStudents.map(function (s) {
        var myRefs = incidentRows.filter(function (r) { return r.uid === s.id; });
        return {
          uid: s.id,
          id: s.id,
          name: s.name,
          fullName: s.fullName,
          grade: String(s.grade),
          counselor: s.counselorName,
          caseManager: 'Brianna Taylor',
          owner: 'Brianna Taylor',
          gpa: s.gpa,
          failingCourses: s.failingCourses,
          tardies: s.tardies,
          cuts: s.cuts,
          absences: s.absences,
          attendanceRate: s.attendanceRate,
          referrals: myRefs.length,
          suspensions: s.suspensionCount,
          suspensionDays: s.suspensionCount * 1.5,
          violationType: myRefs[0] ? myRefs[0].violationType : 'None on file',
          disciplinaryResponse: myRefs[0] ? myRefs[0].disciplinaryResponse : 'Universal Support',
          nextAction: myRefs.length >= 2 ? 'Schedule IEP Team Behavior Review' : 'Continue Accommodations Check-In',
          tier: s.tier,
          hasIepDocument: true,
          lopActive: s.lopActive,
          photoUrl: s.avatar
        };
      });

      var atRiskStudents = caseloadSnapshot.filter(function (s) { return s.referrals >= 1 || s.tardies >= 6 || s.failingCourses >= 1; });

      return {
        ok: true,
        timestamp: Date.now(),
        syncTime: '12/14/2026 @ 8:00 AM',
        role: 'spedadmin',
        email: 'b.taylor@oakridgeusd.edu',
        scopeLabel: 'Oakridge High SPED Caseload (Grades 9–12)',
        canViewSpedTeacherDashboards: true,
        dataStatus: {
          dataThrough: 'Dec 14, 2026',
          schoolYear: '2026–27',
          warning: ''
        },
        summary: {
          totalSpedStudents: caseloadSnapshot.length,
          totalIncidents: incidentRows.length,
          studentsAffected: caseloadSnapshot.filter(function (r) { return r.referrals > 0; }).length,
          studentsWithReferrals: caseloadSnapshot.filter(function (r) { return r.referrals > 0; }).length,
          studentsSuspended: caseloadSnapshot.filter(function (r) { return r.suspensions > 0; }).length,
          totalSuspensionDays: caseloadSnapshot.reduce(function (a, r) { return a + r.suspensionDays; }, 0),
          chronicAbsentCount: caseloadSnapshot.filter(function (r) { return r.absences >= 10; }).length,
          activeLopCount: caseloadSnapshot.filter(function (r) { return r.lopActive; }).length
        },
        documents: {
          total: caseloadSnapshot.length,
          linked: caseloadSnapshot.length,
          missing: 0
        },
        caseloadSnapshot: caseloadSnapshot,
        atRiskStudents: atRiskStudents,
        incidentRows: incidentRows,
        students: caseloadSnapshot,
        caseload: caseloadSnapshot,
        spedTeachers: db.staff.teachers.filter(function (t) { return t.isSped || t.dept === 'SPED' || t.dept === 'English'; }).slice(0, 3)
      };
    },

    // 3. Security Pass Console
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

    // 4. SNIC / Class Access Standalone Dashboard (exact renderSnicDashboard schema)
    getStandaloneSnicDashboardData: function () {
      var db = global.PBIS_DEMO_DB.get();
      var snicRefs = db.referrals.slice(0, Math.max(24, Math.round(db.referrals.length * 0.35)));
      var stuCounts = {};
      snicRefs.forEach(function (r) { stuCounts[r.studentId] = (stuCounts[r.studentId] || 0) + 1; });
      var repeatStudents = Object.keys(stuCounts).filter(function (id) { return stuCounts[id] >= 2; }).length;
      var totalCuts = db.students.reduce(function (a, s) { return a + s.cuts; }, 0);

      return {
        ok: true,
        syncTime: '12/14/2026 @ 8:00 AM',
        windowLabel: '2026–27 Year to Date',
        schoolName: 'Oakridge High School',
        kpis: {
          totalIncidents: snicRefs.length,
          uniqueStudents: Object.keys(stuCounts).length,
          repeatStudents: repeatStudents,
          classCuts: totalCuts,
          topPeriodLabel: 'Period 3',
          topPeriodCount: 11,
          topLocationLabel: 'Hallway',
          topLocationCount: 14,
          qualityPct: 96.4
        },
        heatmap: {
          columns: ['Hallway', 'Restroom', 'Quad', 'Cafeteria', 'Parking Lot'],
          rows: [
            { label: 'Period 1', values: [3, 2, 1, 0, 1], cells: [3, 2, 1, 0, 1] },
            { label: 'Period 2', values: [4, 2, 2, 1, 0], cells: [4, 2, 2, 1, 0] },
            { label: 'Period 3', values: [5, 3, 2, 1, 0], cells: [5, 3, 2, 1, 0] },
            { label: 'Period 4', values: [2, 2, 1, 2, 1], cells: [2, 2, 1, 2, 1] },
            { label: 'Period 5', values: [2, 1, 2, 1, 1], cells: [2, 1, 2, 1, 1] },
            { label: 'Period 6', values: [1, 1, 1, 0, 1], cells: [1, 1, 1, 0, 1] }
          ],
          max: 5
        },
        monthData: [
          { label: 'Aug', month: 'Aug', count: 5 },
          { label: 'Sep', month: 'Sep', count: 8 },
          { label: 'Oct', month: 'Oct', count: 11 },
          { label: 'Nov', month: 'Nov', count: 8 },
          { label: 'Dec', month: 'Dec', count: 6 }
        ],
        reasonMix: [
          { label: 'Class Disruption', count: 13 },
          { label: 'Skipping / Out of Bounds', count: 10 },
          { label: 'Tardy / Hallway Sweep', count: 8 },
          { label: 'Defiance / Non-Compliance', count: 7 }
        ],
        reviewQueue: db.students.filter(function (s) { return s.cuts >= 2 || s.referralCount >= 2; }).slice(0, 10).map(function (s) {
          return {
            uid: s.id,
            name: s.name,
            studentName: s.fullName,
            grade: String(s.grade),
            incidents: Math.max(2, s.referralCount),
            count: Math.max(2, s.referralCount),
            cuts: s.cuts,
            topPeriod: 'Period 3',
            topLocation: 'Hallway',
            status: s.tier === 3 ? 'Priority Review' : 'Monitor'
          };
        })
      };
    },

    // 5. LOP Workspace Dashboard
    getLOPWorkspaceData: function (scope) {
      return buildLopWorkspacePayload(scope);
    },
    refreshLOPWorkspaceData: function (scope) {
      return buildLopWorkspacePayload(scope);
    },
    getLOPWorkspaceSupplementalData: function (scope) {
      var base = buildLopWorkspacePayload(scope);
      return {
        ok: true,
        scope: base.scope,
        sourceStatus: base.sourceStatus,
        noticeQueue: base.activeCases.slice(0, 4),
        reprintCandidates: base.activeCases.slice(0, 3)
      };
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
