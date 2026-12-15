/* PBIS Portfolio Demo — Tier 1 PBIS Meeting Dashboard Mock RPCs */
(function (global) {
  'use strict';

  global.PBIS_DEMO_RPC = global.PBIS_DEMO_RPC || {};

  function card(opts) {
    var delta = opts.previous != null ? +(opts.value - opts.previous).toFixed(1) : 0;
    var improved = opts.direction === 'higher' ? delta >= 0 : delta <= 0;
    var statusKey = opts.statusKey || (improved ? 'green' : 'yellow');
    var statusLabel = statusKey === 'green' ? 'On Track' : statusKey === 'yellow' ? 'Watch' : 'Review Needed';
    return {
      id: opts.id,
      title: opts.title,
      value: opts.value,
      unit: opts.unit || '',
      decimals: opts.decimals === undefined ? 1 : opts.decimals,
      comparisonValue: opts.previous,
      comparisonLabel: 'Last year at this time',
      direction: opts.direction || 'lower',
      target: opts.target != null ? opts.target : null,
      status: { key: statusKey, label: statusLabel },
      trend: Math.abs(delta) < 0.2 ? 'flat' : (improved ? 'improved' : 'worsened'),
      delta: delta,
      interpretation: opts.interpretation || '',
      whatShows: opts.whatShows || '',
      whyMatters: opts.whyMatters || '',
      teamQuestion: opts.teamQuestion || '',
      recommendedNextStep: opts.nextStep || 'Review the pattern with the PBIS team and confirm next action.',
      source: opts.source || 'Synthetic SIS / PBIS Data',
      dataThrough: '2026-12-14',
      tooltip: opts.tooltip || '',
      available: true,
      rawState: 'ready'
    };
  }

  function countBy(items, keyFn) {
    var map = {};
    items.forEach(function (it) {
      var k = keyFn(it) || 'Other';
      map[k] = (map[k] || 0) + 1;
    });
    return Object.keys(map)
      .map(function (label) { return { label: label, count: map[label], pct: items.length ? +((map[label] / items.length) * 100).toFixed(1) : 0 }; })
      .sort(function (a, b) { return b.count - a.count; });
  }

  var demoActions = [
    {
      id: 'ACT-101',
      title: 'Hallway Transition Reteach (Periods 2 → 3)',
      problem: '28% of tardies and hallway disruptions cluster between 2nd and 3rd period.',
      evidence: 'Synthetic IDS202 + ATP401 Oct–Dec trend',
      action: '3-minute PRIDE hallway expectation video + staff visibility at Building B/C intersections',
      owner: 'Marcus Vance (Dean)',
      reviewDate: '2027-01-22',
      status: 'In Progress',
      impactCheck: 'Tardies down 14% over last 2 weeks',
      nextDecision: 'Continue through Semester 1',
      updatedAt: '2026-12-10'
    },
    {
      id: 'ACT-102',
      title: 'Titan 300 Positive Recognition Push',
      problem: '10th-grade recognition coverage trailed 9th grade by 11 percentage points.',
      evidence: '5-Star Recognition log (Nov)',
      action: 'Weekly 5-point Friday raffle + advisory goal setting',
      owner: 'Elena Brooks (AP)',
      reviewDate: '2027-01-15',
      status: 'On Track',
      impactCheck: '81% of students recognized at least once YTD',
      nextDecision: 'Maintain and expand to elective periods',
      updatedAt: '2026-12-12'
    }
  ];

  var demoTfi = {
    available: true,
    scheduled: false,
    source: 'TIER1_TFI_Records',
    latest: {
      id: 'TFI-2026-FALL',
      administrationDate: '2026-10-18',
      totalScorePct: 83.3,
      teamsPct: 90,
      implementationPct: 82,
      evaluationPct: 78,
      notes: 'Strong Tier 1 expectations matrix and staff buy-in; next focus is monthly equity disaggregation.',
      updatedAt: '2026-10-20'
    },
    history: [
      { administrationDate: '2025-10-15', totalScorePct: 76.7, teamsPct: 80, implementationPct: 75, evaluationPct: 75 },
      { administrationDate: '2026-04-22', totalScorePct: 80.0, teamsPct: 85, implementationPct: 80, evaluationPct: 75 },
      { administrationDate: '2026-10-18', totalScorePct: 83.3, teamsPct: 90, implementationPct: 82, evaluationPct: 78 }
    ]
  };

  function buildTier1Payload(windowKey) {
    var db = global.PBIS_DEMO_DB.get();
    var students = db.students;
    var refs = db.referrals;
    var totalEnrollment = students.length;
    var instructionalDays = 82;

    var zeroOrOne = students.filter(function (s) { return s.referralCount <= 1; }).length;
    var twoToFive = students.filter(function (s) { return s.referralCount >= 2 && s.referralCount <= 5; }).length;
    var sixOrMore = students.filter(function (s) { return s.referralCount >= 6; }).length;
    var zeroOnePct = +((zeroOrOne / totalEnrollment) * 100).toFixed(1);

    var odrPer100 = +((refs.length / totalEnrollment) * 100).toFixed(1);
    var odrPerDay = +(refs.length / instructionalDays).toFixed(2);
    var suspendedStudents = students.filter(function (s) { return s.suspensionCount > 0; });
    var suspRate = +((suspendedStudents.length / totalEnrollment) * 100).toFixed(1);
    var suspEvents = refs.filter(function (r) { return r.suspended; }).length;
    var atRiskAttendance = students.filter(function (s) { return s.chronicAbsent; });
    var attRiskRate = +((atRiskAttendance.length / totalEnrollment) * 100).toFixed(1);
    var totalTardies = students.reduce(function (a, s) { return a + s.tardies; }, 0);
    var totalCuts = students.reduce(function (a, s) { return a + s.cuts; }, 0);

    var studentsWithF = students.filter(function (s) { return s.failingCourses >= 1; }).length;
    var studentsWith2PlusF = students.filter(function (s) { return s.failingCourses >= 2; }).length;
    var passingAll = totalEnrollment - studentsWithF;

    var cards = {
      odrPer100: card({
        id: 'odrPer100', title: 'ODRs per 100 Students', value: odrPer100, previous: +(odrPer100 + 8.4).toFixed(1),
        target: 95, direction: 'lower', statusKey: 'green',
        interpretation: 'Down 8.4 per 100 students compared to the same window last year.',
        whatShows: 'Total office discipline referrals normalized per 100 enrolled students.'
      }),
      odrPerDay: card({
        id: 'odrPerDay', title: 'ODRs per Instructional Day', value: odrPerDay, previous: +(odrPerDay + 0.25).toFixed(2),
        target: 2.0, decimals: 2, direction: 'lower', statusKey: 'green',
        interpretation: 'Average daily referral volume is trending below the school target.'
      }),
      zeroOne: card({
        id: 'zeroOne', title: 'Students with 0–1 Referrals', value: zeroOnePct, previous: +(zeroOnePct - 2.3).toFixed(1),
        unit: '%', target: 80, direction: 'higher', statusKey: zeroOnePct >= 80 ? 'green' : 'yellow',
        interpretation: zeroOnePct + '% of students are responding positively to Tier 1 universal supports.'
      }),
      suspensionRate: card({
        id: 'suspensionRate', title: 'Suspension Student Rate', value: suspRate, previous: +(suspRate + 1.4).toFixed(1),
        unit: '%', target: 5.0, direction: 'lower', statusKey: suspRate <= 5 ? 'green' : 'yellow',
        interpretation: suspendedStudents.length + ' unique students had an exclusionary disposition this window.'
      }),
      attendanceRisk: card({
        id: 'attendanceRisk', title: 'Attendance Risk Rate (≥10%)', value: attRiskRate, previous: +(attRiskRate + 2.1).toFixed(1),
        unit: '%', target: 12.0, direction: 'lower', statusKey: attRiskRate <= 12 ? 'green' : 'yellow',
        interpretation: atRiskAttendance.length + ' students are currently at or above the 10% absence risk threshold.'
      }),
      overdueActions: card({
        id: 'overdueActions', title: 'Overdue Action Items', value: 0, previous: 2,
        decimals: 0, target: 0, direction: 'lower', statusKey: 'green',
        interpretation: 'All Tier 1 PBIS decision-cycle action items are on schedule.'
      }),
      dfRate: card({
        id: 'dfRate', title: 'Course D/F Rate', value: 18.4, previous: 21.2, unit: '%', target: 18.0, direction: 'lower', statusKey: 'yellow',
        interpretation: 'Improved 2.8 points from last year; 9th grade Algebra & English show strongest gains.'
      }),
      studentDfRate: card({
        id: 'studentDfRate', title: 'Students with 1+ F', value: +((studentsWithF / totalEnrollment) * 100).toFixed(1),
        previous: 29.5, unit: '%', target: 22.0, direction: 'lower', statusKey: 'yellow'
      }),
      multipleFailureRate: card({
        id: 'multipleFailureRate', title: 'Students with 2+ Fs', value: +((studentsWith2PlusF / totalEnrollment) * 100).toFixed(1),
        previous: 14.8, unit: '%', target: 10.0, direction: 'lower', statusKey: 'yellow'
      }),
      belonging: card({
        id: 'belonging', title: 'Student Belonging (Climate)', value: 78.6, previous: 74.1, unit: '%', target: 75.0, direction: 'higher', statusKey: 'green',
        interpretation: 'Up 4.5 points from prior fall climate pulse.'
      }),
      lesson: card({
        id: 'lesson', title: 'Tier 1 Lesson Completion', value: 91.7, previous: 84.0, unit: '%', target: 85.0, direction: 'higher', statusKey: 'green'
      }),
      recognitionCoverage: card({
        id: 'recognitionCoverage', title: 'Titan 300 Recognition Coverage', value: 84.3, previous: 76.5, unit: '%', target: 80.0, direction: 'higher', statusKey: 'green'
      })
    };

    var behaviors = countBy(refs, function (r) { return r.behavior; });
    var locations = countBy(refs, function (r) { return r.location; });
    var grades = ['9', '10', '11', '12'].map(function (g) {
      var cnt = refs.filter(function (r) { return String(r.grade) === g; }).length;
      return { label: 'Grade ' + g, grade: g, count: cnt, pct: refs.length ? +((cnt / refs.length) * 100).toFixed(1) : 0 };
    });
    var months = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(function (m) {
      var cnt = refs.filter(function (r) { return r.month === m; }).length;
      return { label: m, month: m, count: cnt };
    });
    var majorCount = refs.filter(function (r) { return r.severity === 'Major'; }).length;
    var minorCount = refs.length - majorCount;

    return {
      ok: true,
      meta: {
        serviceVersion: 'demo-2.1',
        sourceProfile: 'full',
        payloadProfile: 'full',
        fullPayloadDeferred: false,
        buildMs: 42,
        generatedAt: '2026-12-14T08:00:00',
        viewer: { email: 'm.patel@oakridgeusd.edu', role: 'superadmin' },
        fromCache: true,
        privacy: 'Aggregate Tier 1 data only. 100% synthetic portfolio dataset.',
        configReady: true,
        sourceGuideReady: true,
        canEdit: true,
        spreadsheetUrl: '',
        configUrl: '',
        sourceUrl: ''
      },
      window: {
        key: windowKey || 'ytd',
        periodType: 'ytd',
        schoolYear: '26-27',
        schoolYearLabel: '2026–27',
        schoolYearStart: '2026-08-12',
        schoolYearEnd: '2027-06-04',
        previousSchoolYear: '25-26',
        start: '2026-08-12',
        end: '2026-12-14',
        label: 'Year to Date (Aug 12 – Dec 14, 2026)',
        comparisonStart: '2025-08-13',
        comparisonEnd: '2025-12-15',
        comparisonLabel: '2025–26 Same Window',
        wasClamped: false,
        note: 'Synthetic Oakridge High School portfolio dataset'
      },
      enrollment: { total: totalEnrollment, source: 'Synthetic STU201', asOf: '2026-12-14', policy: 'Active enrolled grades 9–12' },
      labels: {
        meeting: 'Meeting Overview',
        behavior: 'Behavior & Discipline',
        attendance: 'Attendance & Academics',
        climate: 'Climate & Recognition',
        equity: 'Equity',
        fidelity: 'Fidelity & Action Plan',
        data: 'Data Status & Update Guide'
      },
      overview: {
        cards: [cards.odrPer100, cards.zeroOne, cards.suspensionRate, cards.attendanceRisk, cards.overdueActions],
        changed: [cards.odrPer100, cards.belonging, cards.zeroOne, cards.attendanceRisk],
        decisions: [
          {
            id: 'hallway-tardies',
            title: 'Passing-Period Tardies (Periods 2–3)',
            reason: 'Hallway & tardy referrals account for 28% of minor incidents.',
            nextStep: 'Continue 3-minute PRIDE transition reteach and monitor January check-in.'
          }
        ],
        dataStatus: 'Current',
        currentPriorities: [
          {
            id: 'p1',
            title: 'Sustain Universal Tier 1 Momentum (80%+ at 0–1 ODRs)',
            reason: zeroOnePct + '% of students are in the 0–1 referral band, up 2.3 points YoY.',
            nextStep: 'Reinforce Titan 300 positive acknowledgments in 10th-grade advisory.'
          }
        ]
      },
      behavior: {
        cards: [cards.odrPer100, cards.odrPerDay, cards.zeroOne, cards.suspensionRate],
        incidentCount: refs.length,
        uniqueStudents: students.filter(function (s) { return s.referralCount > 0; }).length,
        incidentRatePer100: odrPer100,
        incidentRatePerDay: odrPerDay,
        incidentDayDenominator: instructionalDays,
        incidentDayBasis: 'Instructional calendar days',
        frequencyBands: { zeroOrOne: zeroOrOne, twoToFive: twoToFive, sixOrMore: sixOrMore },
        majorMinor: [
          { label: 'Major', key: 'major', count: majorCount, pct: refs.length ? +((majorCount / refs.length) * 100).toFixed(1) : 0 },
          { label: 'Minor', key: 'minor', count: minorCount, pct: refs.length ? +((minorCount / refs.length) * 100).toFixed(1) : 0 }
        ],
        behaviors: behaviors,
        behaviorCategories: behaviors,
        groupPatterns: {
          available: true,
          unmatchedEntries: 0,
          sections: [
            {
              dimensionKey: 'grade',
              dimension: 'Grade level',
              groups: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
              rows: behaviors.slice(0, 6).map(function (b) {
                return {
                  label: b.label,
                  cells: ['9', '10', '11', '12'].map(function (g) {
                    return { group: 'Grade ' + g, count: refs.filter(function (r) { return r.behavior === b.label && String(r.grade) === g; }).length };
                  })
                };
              })
            }
          ]
        },
        locations: locations,
        times: [
          { label: 'Period 1–2', count: Math.round(refs.length * 0.24) },
          { label: 'Period 3–4', count: Math.round(refs.length * 0.36) },
          { label: 'Lunch / Passing', count: Math.round(refs.length * 0.22) },
          { label: 'Period 5–6', count: refs.length - Math.round(refs.length * 0.82) }
        ],
        timeBands: [
          { label: 'Morning (P1–P2)', count: Math.round(refs.length * 0.28) },
          { label: 'Midday (P3–P4)', count: Math.round(refs.length * 0.42) },
          { label: 'Afternoon (P5–P6)', count: refs.length - Math.round(refs.length * 0.70) }
        ],
        days: [
          { label: 'Mon', count: Math.round(refs.length * 0.21) },
          { label: 'Tue', count: Math.round(refs.length * 0.19) },
          { label: 'Wed', count: Math.round(refs.length * 0.18) },
          { label: 'Thu', count: Math.round(refs.length * 0.20) },
          { label: 'Fri', count: refs.length - Math.round(refs.length * 0.78) }
        ],
        grades: grades,
        months: months,
        motivations: [],
        repeatPatterns: [],
        comparison: {
          available: true,
          current: { incidentCount: refs.length, firstDispositionIncidentCount: suspEvents, uniqueStudents: students.filter(function (s) { return s.referralCount > 0; }).length },
          prior: { incidentCount: Math.round(refs.length * 1.12), firstDispositionIncidentCount: Math.round(suspEvents * 1.18), uniqueStudents: Math.round(students.filter(function (s) { return s.referralCount > 0; }).length * 1.09) },
          incidentRatePer100: +(odrPer100 + 8.4).toFixed(1),
          firstDispositions: [
            { label: 'Lunch Detention', current: Math.round(refs.length * 0.42), prior: Math.round(refs.length * 0.46) },
            { label: 'Restorative Conference', current: Math.round(refs.length * 0.34), prior: Math.round(refs.length * 0.31) },
            { label: 'Out-of-School Suspension', current: suspEvents, prior: Math.round(suspEvents * 1.18) }
          ],
          dispositions: [
            { label: 'Restorative Conference', current: Math.round(refs.length * 0.34), prior: Math.round(refs.length * 0.31) },
            { label: 'Lunch Detention', current: Math.round(refs.length * 0.42), prior: Math.round(refs.length * 0.46) },
            { label: 'Parent Conference', current: Math.round(refs.length * 0.55), prior: Math.round(refs.length * 0.51) },
            { label: 'Out-of-School Suspension', current: suspEvents, prior: Math.round(suspEvents * 1.18) }
          ]
        },
        referralAuthors: {
          current: {
            total: refs.length,
            rows: [
              { label: 'Classroom Teachers', count: Math.round(refs.length * 0.78), pct: 78.0 },
              { label: 'Deans / Admin', count: Math.round(refs.length * 0.14), pct: 14.0 },
              { label: 'Campus Support / Security', count: refs.length - Math.round(refs.length * 0.92), pct: 8.0 }
            ]
          },
          prior: { total: Math.round(refs.length * 1.12), rows: [] }
        },
        suspensions: {
          uniqueStudents: suspendedStudents.length,
          uniqueStudentRate: suspRate,
          events: suspEvents,
          eventsPer100: +((suspEvents / totalEnrollment) * 100).toFixed(1),
          daysLost: suspEvents * 1.5,
          daysSupported: true,
          daysPartial: false,
          repeatStudents: suspendedStudents.filter(function (s) { return s.suspensionCount > 1; }).length,
          repeatRate: 1.4,
          triggers: behaviors.filter(function (b) { return b.count > 0; }).slice(0, 4),
          source: 'Synthetic IDS201',
          dataThrough: '2026-12-14'
        },
        preventionOpportunity: {
          behavior: behaviors[0] || null,
          location: locations[0] || null,
          time: { label: 'Period 3–4', count: Math.round(refs.length * 0.36) },
          grade: grades[0] || null,
          statement: 'Most frequent behavior clusters around classroom disruption and transitions during Periods 3–4.'
        },
        completenessPct: 98.5,
        source: 'Synthetic IDS202',
        dataThrough: '2026-12-14'
      },
      attendanceAcademics: {
        cards: [cards.attendanceRisk, cards.dfRate, cards.studentDfRate, cards.multipleFailureRate],
        attendance: {
          estimatedRiskRate: attRiskRate,
          atRiskStudents: atRiskAttendance.length,
          tardies: totalTardies,
          cuts: totalCuts,
          tardiesPer100: +((totalTardies / totalEnrollment) * 100).toFixed(1),
          tardiesPerDay: +(totalTardies / instructionalDays).toFixed(1),
          periods: [1, 2, 3, 4, 5, 6].map(function (p) { return { label: 'P' + p, tardies: Math.round(totalTardies * (p === 1 ? 0.28 : 0.144)), cuts: Math.round(totalCuts / 6) }; }),
          grades: grades,
          months: months,
          instructionalDays: instructionalDays,
          inferredDays: false,
          note: 'Synthetic attendance summary across Grades 9–12.',
          source: 'Synthetic ATP401',
          dataThrough: '2026-12-14',
          officialAdaAvailable: false,
          comparison: {
            available: true,
            priorAvailable: true,
            currentLabel: '26-27',
            priorLabel: '25-26',
            priorRiskRate: +(attRiskRate + 2.1).toFixed(1),
            metrics: [
              { label: 'Students tardy at least once', current: students.filter(function (s) { return s.tardies >= 1; }).length, prior: Math.round(students.filter(function (s) { return s.tardies >= 1; }).length * 1.08), unit: 'students' },
              { label: 'Students with 5+ tardies', current: students.filter(function (s) { return s.tardies >= 5; }).length, prior: Math.round(students.filter(function (s) { return s.tardies >= 5; }).length * 1.14), unit: 'students' },
              { label: 'Students with 1+ class cut', current: students.filter(function (s) { return s.cuts >= 1; }).length, prior: Math.round(students.filter(function (s) { return s.cuts >= 1; }).length * 1.11), unit: 'students' }
            ],
            weeks: [
              { label: 'Week 1–4', prior: 420, current: 365, change: -55 },
              { label: 'Week 5–8', prior: 510, current: 448, change: -62 },
              { label: 'Week 9–12', prior: 545, current: 472, change: -73 },
              { label: 'Week 13–16', prior: 495, current: 430, change: -65 }
            ],
            months: [
              { label: 'Aug', prior: 380, current: 332, change: -48 },
              { label: 'Sep', prior: 520, current: 458, change: -62 },
              { label: 'Oct', prior: 560, current: 486, change: -74 },
              { label: 'Nov', prior: 490, current: 425, change: -65 },
              { label: 'Dec', prior: 410, current: 356, change: -54 }
            ],
            weekdays: [
              { label: 'Monday', prior: 440, current: 388, change: -52 },
              { label: 'Tuesday', prior: 395, current: 348, change: -47 },
              { label: 'Wednesday', prior: 380, current: 335, change: -45 },
              { label: 'Thursday', prior: 410, current: 360, change: -50 },
              { label: 'Friday', prior: 455, current: 398, change: -57 }
            ],
            periods: [1, 2, 3, 4, 5, 6].map(function (p) {
              var cur = Math.round(totalTardies * (p === 1 ? 0.18 : 0.11));
              var pr = Math.round(cur * 1.12);
              return { label: 'Period ' + p, prior: pr, current: cur, change: cur - pr };
            }),
            demographics: [
              {
                key: 'grade',
                label: 'Grade level',
                rows: ['9', '10', '11', '12'].map(function (g) {
                  var grp = students.filter(function (s) { return String(s.grade) === g; });
                  var anyCur = grp.filter(function (s) { return s.tardies >= 1; }).length;
                  var fiveCur = grp.filter(function (s) { return s.tardies >= 5; }).length;
                  var n = grp.length || 1;
                  return {
                    group: 'Grade ' + g,
                    priorEnrollment: n,
                    currentEnrollment: n,
                    priorStudentsAny: Math.min(n, Math.round(anyCur * 1.07)),
                    currentStudentsAny: anyCur,
                    priorAnyRate: +((Math.min(n, Math.round(anyCur * 1.07)) / n) * 100).toFixed(1),
                    currentAnyRate: +((anyCur / n) * 100).toFixed(1),
                    priorStudents5Plus: Math.min(n, Math.round(fiveCur * 1.12)),
                    currentStudents5Plus: fiveCur,
                    prior5PlusRate: +((Math.min(n, Math.round(fiveCur * 1.12)) / n) * 100).toFixed(1),
                    current5PlusRate: +((fiveCur / n) * 100).toFixed(1)
                  };
                })
              }
            ],
            note: 'Comparing 2026–27 synthetic attendance against 2025–26 same instructional window.'
          }
        },
        academics: {
          checkpoint: 'Q2 Progress Report',
          importDate: '2026-12-08',
          dfRate: 18.4,
          failureRate: 9.2,
          gradedCourses: totalEnrollment * 6,
          dfCourses: Math.round(totalEnrollment * 6 * 0.184),
          fCourses: Math.round(totalEnrollment * 6 * 0.092),
          gradedStudents: totalEnrollment,
          studentsPassingAllCount: passingAll,
          studentsWithDfCount: studentsWithF + 14,
          studentsWithFCount: studentsWithF,
          studentsWith2PlusFsCount: studentsWith2PlusF,
          passingAllRate: +((passingAll / totalEnrollment) * 100).toFixed(1),
          studentDfRate: +(((studentsWithF + 14) / totalEnrollment) * 100).toFixed(1),
          studentFRate: +((studentsWithF / totalEnrollment) * 100).toFixed(1),
          multipleFailureRate: +((studentsWith2PlusF / totalEnrollment) * 100).toFixed(1),
          duplicateCourseRows: 0,
          gradeRates: ['9', '10', '11', '12'].map(function (g) {
            return { grade: g, dfRate: g === '9' ? 21.4 : g === '10' ? 19.2 : g === '11' ? 17.5 : 14.8, fRate: g === '9' ? 11.1 : 8.5 };
          }),
          note: 'Synthetic Q2 grade distribution.',
          source: 'Synthetic GRD401'
        },
        exclusionDays: { value: suspEvents * 1.5, supported: true, partial: false, source: 'Synthetic IDS201' },
        connections: [],
        unavailable: []
      },
      climateRecognition: {
        cards: [cards.belonging, cards.lesson, cards.recognitionCoverage],
        climate: {
          available: true,
          date: '2026-11-18',
          participants: 126,
          belonging: 78.6,
          safety: 82.4,
          help: 84.1,
          expectations: 88.9,
          kpis: [
            { label: 'Sense of Belonging', value: 78.6, delta: 4.5 },
            { label: 'Campus Safety', value: 82.4, delta: 2.8 },
            { label: 'Trusted Adult', value: 84.1, delta: 3.1 },
            { label: 'Clear PRIDE Expectations', value: 88.9, delta: 5.2 }
          ],
          needs: [],
          priorities: ['Increase positive student-staff connections in 10th-grade advisory.'],
          strengths: ['88.9% of students can name all five PRIDE expectations.'],
          bridge: [],
          heatmap: { columns: [], rows: [] },
          explorer: { metrics: [], segments: [], domains: [] },
          pulse: [],
          adultMoves: []
        },
        recognition: {
          available: true,
          acknowledgmentCount: students.reduce(function (a, s) { return a + s.fiveStarPoints; }, 0),
          participatingStaff: db.staff.teachers.length + db.staff.counselors.length,
          staffParticipationPct: 92.3,
          categories: [
            { label: 'Respect', count: 1420 },
            { label: 'Perseverance', count: 1180 },
            { label: 'Integrity', count: 960 },
            { label: 'Dedication', count: 890 },
            { label: 'Excellence', count: 740 }
          ],
          coverageAvailable: true,
          coveragePct: 84.3,
          acknowledgmentsPerStudent: 37.1,
          source: 'Synthetic 5-Star Recognition',
          coverageSource: 'Synthetic 5-Star',
          dataThrough: '2026-12-14',
          note: 'Titan 300 positive acknowledgments'
        },
        lessons: {
          available: true,
          completionPct: 91.7,
          completedCount: 66,
          totalCount: 72,
          lessonCount: 66,
          surveyResponses: 1940,
          surveyTeachers: 66,
          surveyResponsePct: 77.6,
          source: 'Synthetic Tier 1 Lesson Log',
          dataThrough: '2026-12-12'
        },
        unavailable: []
      },
      equity: {
        sections: [
          {
            dimensionKey: 'grade',
            dimension: 'Grade level',
            outcomeKey: 'odr',
            outcome: 'Office Referrals',
            title: 'Referrals by Grade Level',
            rows: ['9', '10', '11', '12'].map(function (g) {
              var grp = students.filter(function (s) { return String(s.grade) === g; });
              var aff = grp.filter(function (s) { return s.referralCount > 0; }).length;
              var n = grp.length || 1;
              return { group: 'Grade ' + g, enrollment: n, enrolled: n, students: aff, groupRate: +((aff / n) * 100).toFixed(1), rate: +((aff / n) * 100).toFixed(1), riskRatio: 1.0, status: 'On Track' };
            })
          },
          {
            dimensionKey: 'grade',
            dimension: 'Grade level',
            outcomeKey: 'suspension',
            outcome: 'Suspensions',
            title: 'Suspensions by Grade Level',
            rows: ['9', '10', '11', '12'].map(function (g) {
              var grp = students.filter(function (s) { return String(s.grade) === g; });
              var aff = grp.filter(function (s) { return s.suspensionCount > 0; }).length;
              var n = grp.length || 1;
              return { group: 'Grade ' + g, enrollment: n, enrolled: n, students: aff, groupRate: +((aff / n) * 100).toFixed(1), rate: +((aff / n) * 100).toFixed(1), riskRatio: 1.0, status: 'On Track' };
            })
          },
          {
            dimensionKey: 'disability',
            dimension: 'Special education (IEP)',
            outcomeKey: 'odr',
            outcome: 'Office Referrals',
            title: 'Students with Disabilities (IEP)',
            rows: [
              { group: 'IEP Students', enrollment: students.filter(function (s) { return s.isSped; }).length, enrolled: students.filter(function (s) { return s.isSped; }).length, students: students.filter(function (s) { return s.isSped && s.referralCount > 0; }).length, groupRate: 24.5, rate: 24.5, comparisonRate: 21.8, riskRatio: 1.12, status: 'Watch' },
              { group: 'Non-IEP Students', enrollment: students.filter(function (s) { return !s.isSped; }).length, enrolled: students.filter(function (s) { return !s.isSped; }).length, students: students.filter(function (s) { return !s.isSped && s.referralCount > 0; }).length, groupRate: 21.8, rate: 21.8, comparisonRate: 21.8, riskRatio: 1.0, status: 'Baseline' }
            ]
          },
          {
            dimensionKey: 'el',
            dimension: 'English learner status',
            outcomeKey: 'odr',
            outcome: 'Office Referrals',
            title: 'English Learners (EL)',
            rows: [
              { group: 'English Learners', enrollment: students.filter(function (s) { return s.isEl; }).length, enrolled: students.filter(function (s) { return s.isEl; }).length, students: students.filter(function (s) { return s.isEl && s.referralCount > 0; }).length, groupRate: 20.4, rate: 20.4, comparisonRate: 22.1, riskRatio: 0.92, status: 'On Track' },
              { group: 'Non-EL Students', enrollment: students.filter(function (s) { return !s.isEl; }).length, enrolled: students.filter(function (s) { return !s.isEl; }).length, students: students.filter(function (s) { return !s.isEl && s.referralCount > 0; }).length, groupRate: 22.1, rate: 22.1, comparisonRate: 22.1, riskRatio: 1.0, status: 'Baseline' }
            ]
          }
        ],
        reviewSignals: 1,
        dispositionSections: [
          {
            dimensionKey: 'grade',
            dimension: 'Grade level',
            rows: ['9', '10', '11', '12'].map(function (g) {
              var gRefs = refs.filter(function (r) { return String(r.grade) === g; });
              return { group: 'Grade ' + g, currentRecords: gRefs.length, priorSuspensionRate: 14.2, currentSuspensionRate: 11.8, priorWarningRate: 38.5, currentWarningRate: 42.1, currentInterventionRate: 24.0 };
            })
          }
        ],
        dispositionNote: 'Synthetic equity disaggregation across 2,500 Oakridge High students.'
      },
      fidelityAction: {
        outcomeContext: {
          referralEntryCompletenessPct: 98.5,
          lessonCompletionPct: 91.7,
          recognitionStaffParticipationPct: 92.3,
          tfiAvailable: true,
          tfiMessage: 'Latest Fall 2026 Tier 1 TFI score is 83.3% (above 70% fidelity benchmark).'
        },
        tfi: demoTfi,
        actionSummary: { total: demoActions.length, open: 2, overdue: 0, completed: 0 },
        actions: demoActions,
        cycle: ['Problem', 'Evidence', 'Action', 'Owner', 'Review date', 'Impact check', 'Next decision']
      },
      dataStatus: {
        overall: 'Current',
        sources: [
          { name: 'Enrollment', status: 'Current', sheet: 'STU201 (Demo)', dataThrough: '2026-12-14' },
          { name: 'ODR / behavior', status: 'Current', sheet: 'IDS202 (Demo)', dataThrough: '2026-12-14' },
          { name: 'Dispositions / suspensions', status: 'Current', sheet: 'IDS201 (Demo)', dataThrough: '2026-12-14' },
          { name: 'Attendance', status: 'Current', sheet: 'ATP401 (Demo)', dataThrough: '2026-12-14' },
          { name: 'Grades', status: 'Current', sheet: 'GRD401 (Demo)', dataThrough: '2026-12-08' },
          { name: 'Recognition', status: 'Current', sheet: 'Titan 300 (Demo)', dataThrough: '2026-12-14' },
          { name: 'School climate survey', status: 'Current', sheet: 'Fall Pulse (Demo)', dataThrough: '2026-11-18' }
        ]
      },
      config: {
        schoolYear: '26-27',
        meetingDates: ['2026-09-10', '2026-10-08', '2026-11-12', '2026-12-10', '2027-01-14'],
        defaultActionOwner: 'PBIS Tier 1 Team',
        helpContact: 'm.patel@oakridgeusd.edu',
        targetsConfigured: 8
      }
    };
  }

  Object.assign(global.PBIS_DEMO_RPC, {
    getTier1DashboardData: function (windowKey) {
      return buildTier1Payload(windowKey);
    },
    getTier1AcademicsAdminData: function () {
      var payload = buildTier1Payload('ytd');
      return {
        ok: true,
        available: true,
        summary: payload.attendanceAcademics.academics,
        departments: [
          { department: 'Mathematics', courses: 140, dfRate: 23.1, fRate: 11.4 },
          { department: 'English', courses: 140, dfRate: 17.8, fRate: 8.6 },
          { department: 'Science', courses: 140, dfRate: 19.4, fRate: 9.2 },
          { department: 'Social Studies', courses: 140, dfRate: 14.2, fRate: 6.8 }
        ]
      };
    },
    saveTier1ActionCycle: function (record) {
      var rec = Object.assign({ id: 'ACT-' + (100 + demoActions.length + 1), updatedAt: '2026-12-14' }, record || {});
      demoActions.unshift(rec);
      return { ok: true, saved: rec, actions: demoActions };
    },
    saveTier1TfiRecord: function (record) {
      var rec = Object.assign({ id: 'TFI-DEMO-' + Date.now(), updatedAt: '2026-12-14' }, record || {});
      demoTfi.latest = rec;
      demoTfi.history.push(rec);
      return { ok: true, tfi: demoTfi };
    },
    rebuildTier1DataMap: function () {
      return { ok: true, message: 'Demo Mode: Tier 1 data map refreshed from synthetic dataset.' };
    },
    setupTier1DashboardSheets: function () {
      return { ok: true, message: 'Demo Mode: Tier 1 configuration sheets are already initialized.' };
    },
    createTier1AcademicsAdminExport: function () {
      return { ok: true, demoSimulated: true, message: 'Demo Mode: Spreadsheet export is simulated in the static portfolio demo.' };
    }
  });
})(window);
