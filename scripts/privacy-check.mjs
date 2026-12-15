import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs');

// Patterns that must NEVER appear in the published public demo
const FORBIDDEN_PATTERNS = [
  { name: 'Real school name (South High)', regex: /\bSouth\s+High\b/i },
  { name: 'Real mascot (Spartan)', regex: /\bSpartan(?:s)?\b/i },
  { name: 'Real district (KHSD)', regex: /\bKHSD\b/i },
  { name: 'Real district (Kern High)', regex: /\bKern\s+High\b/i },
  { name: 'Real email domain (kernhigh.org)', regex: /kernhigh\.org/i },
  { name: 'Real email domain (khsd.k12.ca.us)', regex: /khsd\.k12\.ca\.us/i },
  { name: 'Real slogan acronym (SDIR)', regex: /\bSDIR\b/ },
  { name: 'Real school code (SHS)', regex: /\bSHS\b/ },
  { name: 'Google Apps Script deployment ID', regex: /script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}/i }
];

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(full));
    } else if (/\.(html|js|mjs|css|json|md|svg)$/i.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

export function runPrivacyCheck(targetDir = DOCS_DIR) {
  const files = walkFiles(targetDir);
  const violations = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file);
    for (const rule of FORBIDDEN_PATTERNS) {
      const match = rule.regex.exec(content);
      if (match) {
        // Compute approximate line number
        const before = content.slice(0, match.index);
        const line = before.split('\n').length;
        const snippet = content.slice(Math.max(0, match.index - 40), match.index + match[0].length + 40).replace(/\s+/g, ' ');
        violations.push({ file: rel, line, rule: rule.name, match: match[0], snippet });
      }
    }
  }

  return { scannedFiles: files.length, violations };
}

// Run as CLI if executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = runPrivacyCheck();
  if (result.violations.length > 0) {
    console.error(`\n❌ Privacy check FAILED (${result.violations.length} issue(s) across ${result.scannedFiles} files):`);
    for (const v of result.violations) {
      console.error(`  - ${v.file}:${v.line} [${v.rule}] matched "${v.match}" -> "...${v.snippet}..."`);
    }
    process.exit(1);
  }
  console.log(`✅ Privacy check PASSED (${result.scannedFiles} files scanned, 0 real school/district/staff leaks).`);
}
