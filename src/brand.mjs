// Fictional school identity for the PBIS Portfolio Demo.
// Zero references to any real school, district, or staff.

export const DEMO_BRAND = {
  schoolName: 'Oakridge High School',
  shortCode: 'OHS',
  districtCode: 'OUSD',
  districtName: 'Oakridge Unified School District',
  mascot: 'Titans',
  mascotSingular: 'Titan',
  appTitle: 'Oakridge PBIS Command',
  appShortTitle: 'OHS PBIS CMD',
  tier1SloganShort: 'PRIDE',
  tier1SloganFull: 'Titans Lead With Pride',
  tier1RecognitionProgram: 'Titan 300',
  tier1Expectations: ['Perseverance', 'Respect', 'Integrity', 'Dedication', 'Excellence'],
  tier1ExpectationsText: 'Perseverance, Respect, Integrity, Dedication, Excellence',
  primaryColor: '#0b2a58',
  accentColor: '#d97706',
  schoolYear: '26-27',
  fiveStarEnabled: true,
  emailDomain: 'oakridgeusd.edu'
};

// Crisp vector school crest SVG encoded as a base64 data URI
const CREST_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <defs>
    <linearGradient id="shieldBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b2a58"/>
      <stop offset="100%" stop-color="#164285"/>
    </linearGradient>
    <linearGradient id="goldTrim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
  </defs>
  <path d="M60 6 L106 24 V60 C106 88 86 107 60 115 C34 107 14 88 14 60 V24 Z" fill="url(#shieldBg)" stroke="url(#goldTrim)" stroke-width="5"/>
  <path d="M60 16 L96 30 V58 C96 81 80 96 60 103 C40 96 24 81 24 58 V30 Z" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
  <text x="60" y="64" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="34" fill="#ffffff" letter-spacing="1">OHS</text>
  <rect x="33" y="73" width="54" height="3" rx="1.5" fill="url(#goldTrim)"/>
  <text x="60" y="90" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="11" fill="#fde68a" letter-spacing="2.2">TITANS</text>
</svg>`;

export const DEMO_LOGO_BASE64 = `data:image/svg+xml;base64,${Buffer.from(CREST_SVG, 'utf8').toString('base64')}`;

export function getDemoBrandingScriptTag() {
  const payload = JSON.stringify({
    schoolName: DEMO_BRAND.schoolName,
    shortCode: DEMO_BRAND.shortCode,
    mascot: DEMO_BRAND.mascot,
    tier1SloganShort: DEMO_BRAND.tier1SloganShort,
    tier1SloganFull: DEMO_BRAND.tier1SloganFull,
    tier1RecognitionProgram: DEMO_BRAND.tier1RecognitionProgram,
    primaryColor: DEMO_BRAND.primaryColor,
    accentColor: DEMO_BRAND.accentColor,
    fiveStarEnabled: DEMO_BRAND.fiveStarEnabled,
    archive: null
  }).replace(/</g, '\\u003c');

  return `<script>(function(){` +
    `var b=${payload};` +
    `window.__SITE_BRANDING__=b;` +
    `window._fiveStarEnabled=b.fiveStarEnabled!==false;` +
    `if(b.primaryColor)document.documentElement.style.setProperty("--site-primary",b.primaryColor);` +
    `if(b.accentColor)document.documentElement.style.setProperty("--site-accent",b.accentColor);` +
    `})();</script>`;
}

// Ordered replacements applied to compiled HTML so no real school/district names remain.
// Uses word boundaries where needed so JS identifiers and CSS classes are never broken.
export const SANITIZE_REPLACEMENTS = [
  [/\bSOUTH HIGH SCHOOL\b/g, DEMO_BRAND.schoolName.toUpperCase()],
  [/\bSouth High School\b/gi, DEMO_BRAND.schoolName],
  [/\bSOUTH HIGH\b/g, 'OAKRIDGE HIGH'],
  [/\bSouth High\b/gi, 'Oakridge High'],
  [/\bSPARTANS DO IT RIGHT\b/g, DEMO_BRAND.tier1SloganFull.toUpperCase()],
  [/\bSpartans Do It Right\b/gi, DEMO_BRAND.tier1SloganFull],
  [/\bSPARTAN COMMAND\b/g, DEMO_BRAND.appTitle.toUpperCase()],
  [/\bSpartan Command\b/gi, DEMO_BRAND.appTitle],
  [/\bSPARTAN CMD\b/g, DEMO_BRAND.appShortTitle.toUpperCase()],
  [/\bSpartan CMD\b/gi, DEMO_BRAND.appShortTitle],
  [/\bSPARTAN 300\b/g, DEMO_BRAND.tier1RecognitionProgram.toUpperCase()],
  [/\bSpartan 300\b/gi, DEMO_BRAND.tier1RecognitionProgram],
  [/\bSPARTANS\b/g, DEMO_BRAND.mascot.toUpperCase()],
  [/\bSPARTAN\b/g, DEMO_BRAND.mascotSingular.toUpperCase()],
  [/\bSpartans\b/g, DEMO_BRAND.mascot],
  [/\bSpartan\b/g, DEMO_BRAND.mascotSingular],
  [/\bspartans\b/g, DEMO_BRAND.mascot.toLowerCase()],
  [/\bspartan\b/g, DEMO_BRAND.mascotSingular.toLowerCase()],
  [/\bKern High School District\b/gi, DEMO_BRAND.districtName],
  [/\bKern High\b/gi, 'Oakridge Unified'],
  [/\bKHSD\b/gi, DEMO_BRAND.districtCode],
  [/\bkhsd\.k12\.ca\.us\b/gi, DEMO_BRAND.emailDomain],
  [/\bkernhigh\.org\b/gi, DEMO_BRAND.emailDomain],
  [/\bSDIR\b/g, DEMO_BRAND.tier1SloganShort],
  [/\bSHS\b/g, DEMO_BRAND.shortCode],
  // Scrub any hard-coded real staff email addresses if present in comments/placeholders
  [/[a-zA-Z0-9._%+-]+@(?:kernhigh\.org|khsd\.k12\.ca\.us)/gi, `demo.staff@${DEMO_BRAND.emailDomain}`]
];

export function sanitizeBranding(html) {
  let out = html;
  for (const [pattern, replacement] of SANITIZE_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}
