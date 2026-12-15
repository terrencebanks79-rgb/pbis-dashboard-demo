import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEMO_BRAND,
  DEMO_LOGO_BASE64,
  getDemoBrandingScriptTag,
  sanitizeBranding
} from '../src/brand.mjs';
import { runPrivacyCheck } from './privacy-check.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOURCE_REPO = process.env.PBIS_SOURCE_DIR
  ? path.resolve(process.env.PBIS_SOURCE_DIR)
  : path.resolve(ROOT, '../26-27 PBIS-Dashboard');
const DOCS_DIR = path.join(ROOT, 'docs');
const ASSETS_DIR = path.join(DOCS_DIR, 'assets');

// Dashboard compilation definitions.
// Phase 1 compiles the core shell + verifies the compiler pipeline;
// Phase 2 & 3 expand full RPC mocks for every dashboard.
const DASHBOARD_TARGETS = [
  {
    source: 'Tier1Dashboard.html',
    output: 'tier1.html',
    title: `Tier 1 PBIS Dashboard — ${DEMO_BRAND.appTitle}`,
    role: 'superadmin',
    email: `m.patel@${DEMO_BRAND.emailDomain}`,
    mockScripts: ['mocks-shared.js', 'mocks-tier1.js'],
    phase: 2
  },
  {
    source: 'CounselorDashboard.html',
    output: 'counselor.html',
    title: `Counselor Dashboard — ${DEMO_BRAND.appTitle}`,
    role: 'counselor',
    email: `e.rodriguez@${DEMO_BRAND.emailDomain}`,
    extra: { VIEW_AS_COUNSELOR: '' },
    mockScripts: ['mocks-shared.js', 'mocks-counselor.js'],
    phase: 2
  },
  {
    source: 'TeacherDashboard.html',
    output: 'teacher.html',
    title: `Teacher Dashboard — ${DEMO_BRAND.appTitle}`,
    role: 'teacher',
    email: `j.martinez@${DEMO_BRAND.emailDomain}`,
    extra: { VIEW_AS_VAL: '', OPEN_SUGGESTION: '' },
    mockScripts: ['mocks-shared.js', 'mocks-teacher.js'],
    phase: 2
  },
  {
    source: 'AdminDashboard.html',
    output: 'admin.html',
    title: `Admin Dashboard — ${DEMO_BRAND.appTitle}`,
    role: 'superadmin',
    email: `m.patel@${DEMO_BRAND.emailDomain}`,
    extra: {
      previewRole: '',
      previewViewAs: '',
      previewViewAsCounselor: '',
      siteAdminFlag: '1',
      lopAttendanceAccess: true,
      lopBehaviorGradesAccess: true
    },
    mockScripts: ['mocks-shared.js', 'mocks-counselor.js', 'mocks-teacher.js', 'mocks-admin.js', 'mocks-specialized.js'],
    phase: 2
  },
  {
    source: 'LOPWorkspaceDashboard.html',
    output: 'lop-attendance.html',
    title: `LOP Attendance Dashboard — ${DEMO_BRAND.appTitle}`,
    role: 'superadmin',
    email: `m.vance@${DEMO_BRAND.emailDomain}`,
    extra: {
      workspaceScope: 'attendance',
      workspaceTitle: 'LOP Attendance Dashboard',
      workspaceSubtitle: 'Tardy and class-cut review, restoration, continuation, notices, and source readiness'
    },
    mockScripts: ['mocks-shared.js', 'mocks-specialized.js'],
    phase: 3
  },
  {
    source: 'LOPWorkspaceDashboard.html',
    output: 'lop-behavior.html',
    title: `LOP Behavior & Grades Dashboard — ${DEMO_BRAND.appTitle}`,
    role: 'superadmin',
    email: `e.brooks@${DEMO_BRAND.emailDomain}`,
    extra: {
      workspaceScope: 'behavior_grades',
      workspaceTitle: 'LOP Behavior & Grades Dashboard',
      workspaceSubtitle: 'Behavior and academic review, restoration, continuation, notices, and source readiness'
    },
    mockScripts: ['mocks-shared.js', 'mocks-specialized.js'],
    phase: 3
  },
  {
    source: 'AttendanceDashboard.html',
    output: 'attendance.html',
    title: `Attendance Decision Center — ${DEMO_BRAND.appTitle}`,
    role: 'superadmin',
    email: `m.patel@${DEMO_BRAND.emailDomain}`,
    mockScripts: ['mocks-shared.js', 'mocks-specialized.js'],
    phase: 3
  },
  {
    source: 'SPEDDashboard.html',
    output: 'sped.html',
    title: `SPED Dashboard — ${DEMO_BRAND.appTitle}`,
    role: 'spedadmin',
    email: `b.taylor@${DEMO_BRAND.emailDomain}`,
    mockScripts: ['mocks-shared.js', 'mocks-specialized.js'],
    phase: 3
  },
  {
    source: 'SecurityPassConsole.html',
    output: 'security.html',
    title: `Security Pass Console — ${DEMO_BRAND.appTitle}`,
    role: 'admin',
    email: `campus.security@${DEMO_BRAND.emailDomain}`,
    mockScripts: ['mocks-shared.js', 'mocks-specialized.js'],
    phase: 3
  },
  {
    source: 'SnicStandaloneDashboard.html',
    output: 'snic.html',
    title: `SNIC / Class Access Dashboard — ${DEMO_BRAND.appTitle}`,
    role: 'superadmin',
    email: `m.patel@${DEMO_BRAND.emailDomain}`,
    mockScripts: ['mocks-shared.js', 'mocks-specialized.js'],
    phase: 3
  }
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function readSourceHtml(name) {
  const filename = name.endsWith('.html') ? name : `${name}.html`;
  const fullPath = path.join(SOURCE_REPO, filename);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing source template: ${fullPath}`);
  }
  return fs.readFileSync(fullPath, 'utf8');
}

/**
 * Evaluates Apps Script HTML template tags:
 * - <?!= expr ?> (raw output)
 * - <?= expr ?> (HTML-escaped output)
 * - <? if (...) { ?> / <? } else { ?> / <? } ?> (control flow)
 * Carefully ignores JS string literals like raw.indexOf('<?') in TeacherDashboard.html.
 */
function compileGasTemplate(sourceHtml, ctx) {
  const fnBody = ['const __out = [];'];
  let idx = 0;

  while (idx < sourceHtml.length) {
    const start = sourceHtml.indexOf('<?', idx);
    if (start === -1) {
      fnBody.push(`__out.push(${JSON.stringify(sourceHtml.slice(idx))});`);
      break;
    }

    // Check if this is a real Apps Script tag (not a JS string like indexOf('<?'))
    const nextChar = sourceHtml[start + 2];
    const isRawPrint = sourceHtml.startsWith('<?!=', start);
    const isEscPrint = !isRawPrint && sourceHtml.startsWith('<?=', start);
    const isCodeBlock = !isRawPrint && !isEscPrint && /\s/.test(nextChar || '');

    if (!isRawPrint && !isEscPrint && !isCodeBlock) {
      fnBody.push(`__out.push(${JSON.stringify(sourceHtml.slice(idx, start + 2))});`);
      idx = start + 2;
      continue;
    }

    const end = sourceHtml.indexOf('?>', start + 2);
    if (end === -1) {
      fnBody.push(`__out.push(${JSON.stringify(sourceHtml.slice(idx))});`);
      break;
    }

    if (start > idx) {
      fnBody.push(`__out.push(${JSON.stringify(sourceHtml.slice(idx, start))});`);
    }

    if (isRawPrint) {
      const expr = sourceHtml.slice(start + 4, end).trim();
      fnBody.push(`__out.push(String((${expr}) ?? ''));`);
    } else if (isEscPrint) {
      const expr = sourceHtml.slice(start + 3, end).trim();
      fnBody.push(`__out.push(__escapeHtml((${expr}) ?? ''));`);
    } else {
      const code = sourceHtml.slice(start + 2, end).trim();
      fnBody.push(code);
    }

    idx = end + 2;
  }

  fnBody.push('return __out.join("");');

  const keys = Object.keys(ctx);
  const values = Object.values(ctx);
  const evaluator = new Function('__escapeHtml', ...keys, fnBody.join('\n'));
  return evaluator(escapeHtml, ...values);
}

function injectDemoRuntime(html, target) {
  const mockTags = (target.mockScripts || []).map((s) => `<script src="./assets/${s}"></script>`);
  const headScripts = [
    `<meta name="pbis-demo-view" content="${target.output}">`,
    `<meta name="pbis-demo-role" content="${target.role}">`,
    `<link rel="icon" type="image/svg+xml" href="${DEMO_LOGO_BASE64}">`,
    `<script src="./assets/demo-seed.js"></script>`,
    `<script src="./assets/demo-data.js"></script>`,
    `<script src="./assets/demo-shim.js"></script>`,
    ...mockTags
  ].join('\n  ');

  const barScript = `<script src="./assets/demo-bar.js" defer></script>`;

  let out = html;
  if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/<head[^>]*>/i, (m) => `${m}\n  ${headScripts}`);
  } else {
    out = `${headScripts}\n${out}`;
  }

  const lastBodyIdx = out.toLowerCase().lastIndexOf('</body>');
  if (lastBodyIdx !== -1) {
    out = out.slice(0, lastBodyIdx) + `  ${barScript}\n` + out.slice(lastBodyIdx);
  } else {
    out = `${out}\n${barScript}`;
  }

  // Tier 1 Demo compatibility: wire the section renderer map to the latest declared V6-V12 renderers
  if (target.output === 'tier1.html') {
    out = out.replace(
      'const renderers={meeting:renderMeeting,behavior:renderBehavior,attendance:renderAttendance,academics:renderAcademicsV5,climate:renderClimate,equity:renderEquity,fidelity:renderFidelity,actions:renderActionsV4,analysis:renderAnalysisV4,reports:renderReportsV6,community:renderCommunityV4,data:renderData};',
      'const renderers={meeting:renderMeetingV8,behavior:renderBehaviorV12,attendance:renderAttendanceV8,academics:renderAcademicsV8,climate:renderClimateV7,equity:renderEquityV8,fidelity:renderFidelityV7,actions:renderActionsV6,analysis:renderAnalysisV4,reports:renderReportsV6,community:renderCommunityV4,data:renderDataV2};'
    );
  }

  // Ensure document title matches fictional school
  if (/<title>[\s\S]*?<\/title>/i.test(out)) {
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${target.title}</title>`);
  }

  return out;
}

function copyStaticFiles() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  const srcAssets = path.join(ROOT, 'src', 'runtime');
  if (fs.existsSync(srcAssets)) {
    for (const file of fs.readdirSync(srcAssets)) {
      fs.copyFileSync(path.join(srcAssets, file), path.join(ASSETS_DIR, file));
    }
  }

  const landingSrc = path.join(ROOT, 'src', 'index.html');
  if (fs.existsSync(landingSrc)) {
    const landingHtml = fs.readFileSync(landingSrc, 'utf8')
      .replace(/__DEMO_LOGO_BASE64__/g, DEMO_LOGO_BASE64)
      .replace(/__SCHOOL_NAME__/g, DEMO_BRAND.schoolName)
      .replace(/__APP_TITLE__/g, DEMO_BRAND.appTitle)
      .replace(/__SCHOOL_YEAR__/g, DEMO_BRAND.schoolYear);
    fs.writeFileSync(path.join(DOCS_DIR, 'index.html'), landingHtml, 'utf8');
  }

  // Required by GitHub Pages so files/folders starting with underscore aren't skipped
  fs.writeFileSync(path.join(DOCS_DIR, '.nojekyll'), '', 'utf8');
}

function build() {
  console.log(`🔨 Building PBIS Portfolio Demo`);
  console.log(`   Source repo : ${SOURCE_REPO}`);
  console.log(`   Output dir  : ${DOCS_DIR}`);

  fs.mkdirSync(DOCS_DIR, { recursive: true });
  copyStaticFiles();

  const includeFn = (name) => {
    const raw = readSourceHtml(name);
    return sanitizeBranding(raw);
  };

  for (const target of DASHBOARD_TARGETS) {
    const rawHtml = readSourceHtml(target.source);
    const ctx = {
      _include_: includeFn,
      include: includeFn,
      getSiteBrandingScriptTag: getDemoBrandingScriptTag,
      getWebAppUrl: () => './',
      webAppUrl: './',
      logoBase64: DEMO_LOGO_BASE64,
      role: target.role,
      email: target.email,
      initialPayloadJson: '',
      initialTeacherPayloadJson: '',
      initialCounselorPayloadJson: '',
      workspaceScope: '',
      workspaceTitle: '',
      workspaceSubtitle: '',
      ...(target.extra || {})
    };

    const compiled = compileGasTemplate(rawHtml, ctx);
    const sanitized = sanitizeBranding(compiled);
    const finalHtml = injectDemoRuntime(sanitized, target);

    const outPath = path.join(DOCS_DIR, target.output);
    fs.writeFileSync(outPath, finalHtml, 'utf8');
    console.log(`   ✓ Compiled ${target.source} -> docs/${target.output} (${(finalHtml.length / 1024).toFixed(1)} KB)`);
  }

  // Always run privacy check at end of build
  const audit = runPrivacyCheck(DOCS_DIR);
  if (audit.violations.length > 0) {
    console.error(`\n❌ Build aborted: Privacy check found ${audit.violations.length} violation(s):`);
    for (const v of audit.violations.slice(0, 20)) {
      console.error(`  - ${v.file}:${v.line} [${v.rule}] matched "${v.match}"`);
    }
    process.exit(1);
  }

  console.log(`\n✅ Build complete & privacy audit PASSED (${audit.scannedFiles} files verified, 0 leaks).`);
}

build();
