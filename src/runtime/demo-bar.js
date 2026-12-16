/* PBIS Portfolio Demo — Collapsible Role Switcher Bar (Shadow DOM isolated) */
(function (global) {
  'use strict';

  var COLLAPSE_KEY = 'pbis_demo_bar_collapsed';
  var VIEWS = [
    { file: 'index.html', label: 'Home' },
    { file: 'admin.html', label: 'Admin' },
    { file: 'teacher.html', label: 'Teacher' },
    { file: 'counselor.html', label: 'Counselor' },
    { file: 'tier1.html', label: 'Tier 1' },
    { file: 'lop-attendance.html', label: 'LOP Att' },
    { file: 'lop-behavior.html', label: 'LOP Beh' },
    { file: 'attendance.html', label: 'Attendance' },
    { file: 'sped.html', label: 'SPED' },
    { file: 'security.html', label: 'Security' },
    { file: 'snic.html', label: 'SNIC' }
  ];

  function currentFile() {
    var meta = document.querySelector('meta[name="pbis-demo-view"]');
    if (meta && meta.content) return meta.content;
    var path = global.location.pathname.split('/').pop();
    return path || 'index.html';
  }

  function applyCustomDemoBranding() {
    var custom = null;
    var customLogo = '';
    try {
      var raw = global.localStorage.getItem('pbis_demo_custom_site_v1');
      if (raw) custom = JSON.parse(raw);
      customLogo = global.localStorage.getItem('pbis_demo_custom_logo_v1') || '';
    } catch (e) {}

    if (custom && custom.BRAND_PRIMARY_COLOR) {
      document.documentElement.style.setProperty('--site-primary', custom.BRAND_PRIMARY_COLOR);
    }
    if (custom && custom.BRAND_ACCENT_COLOR) {
      document.documentElement.style.setProperty('--site-accent', custom.BRAND_ACCENT_COLOR);
    }
    if (customLogo) {
      var icon = document.querySelector('link[rel="icon"]');
      if (icon) icon.href = customLogo;
      document.querySelectorAll('img').forEach(function (img) {
        if (img.id === 'sidebarLogo' || img.id === 'cfg-logo-preview' || /crest|logo/i.test(img.alt || img.className || img.id || '')) {
          img.src = customLogo;
        }
      });
    }
    if (custom && custom.SCHOOL_NAME && custom.SCHOOL_NAME !== 'Oakridge High School') {
      var name = custom.SCHOOL_NAME;
      var shortSchool = name.replace(/\s+School$/i, '');
      var code = custom.SCHOOL_SHORT_CODE || 'TEST';
      var mascot = custom.SCHOOL_MASCOT || 'Eagles';
      var mascotSing = mascot.replace(/s$/i, '');
      document.title = document.title
        .replace(/Oakridge High School/gi, name)
        .replace(/Oakridge PBIS Command/gi, name + ' PBIS Command')
        .replace(/Oakridge High/gi, shortSchool);
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) {
        if (!node.nodeValue || !/Oakridge|Titan|OHS/i.test(node.nodeValue)) continue;
        var parentTag = node.parentElement && node.parentElement.tagName;
        if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'TEXTAREA') continue;
        node.nodeValue = node.nodeValue
          .replace(/Oakridge High School/gi, name)
          .replace(/Oakridge High/gi, shortSchool)
          .replace(/TITAN CMD/g, code.toUpperCase() + ' CMD')
          .replace(/Titans/g, mascot)
          .replace(/Titan/g, mascotSing)
          .replace(/\bOHS\b/g, code);
      }
    }
  }
  global.__PBIS_APPLY_DEMO_BRANDING__ = applyCustomDemoBranding;

  function mountBar() {
    applyCustomDemoBranding();
    if (!document.body || document.getElementById('pbis-demo-switcher-host')) return;

    var host = document.createElement('div');
    host.id = 'pbis-demo-switcher-host';
    host.style.position = 'fixed';
    host.style.bottom = '12px';
    host.style.left = '14px';
    host.style.zIndex = '2147483647';
    document.body.appendChild(host);

    var shadow = host.attachShadow({ mode: 'open' });
    var active = currentFile();
    var collapsed = false;
    try {
      collapsed = global.sessionStorage.getItem(COLLAPSE_KEY) === '1';
    } catch (e) {}

    function render() {
      var linksHtml = VIEWS.map(function (v) {
        var isCurrent = v.file === active;
        return (
          '<a class="nav-btn' + (isCurrent ? ' active' : '') + '" href="./' + v.file + '">' +
          v.label +
          '</a>'
        );
      }).join('');

      shadow.innerHTML =
        '<style>' +
        ':host { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }' +
        '.dock { display:flex; align-items:center; gap:8px; background:rgba(11,42,88,0.96); color:#f8fafc; ' +
        'border:1px solid rgba(245,158,11,0.55); border-radius:999px; padding:6px 10px 6px 14px; ' +
        'box-shadow:0 12px 32px rgba(2,6,23,0.38); backdrop-filter:blur(10px); font-size:12px; }' +
        '.pill-badge { display:inline-flex; align-items:center; gap:6px; font-weight:700; letter-spacing:.03em; color:#fde68a; white-space:nowrap; }' +
        '.dot { width:7px; height:7px; border-radius:50%; background:#22c55e; box-shadow:0 0 0 3px rgba(34,197,94,0.25); }' +
        '.nav { display:flex; align-items:center; gap:4px; flex-wrap:wrap; }' +
        '.nav-btn { color:#e2e8f0; text-decoration:none; padding:5px 10px; border-radius:999px; font-weight:600; transition:all .15s; white-space:nowrap; }' +
        '.nav-btn:hover { background:rgba(255,255,255,0.14); color:#ffffff; }' +
        '.nav-btn.active { background:#f59e0b; color:#0b2a58; }' +
        '.action-btn { background:rgba(255,255,255,0.1); color:#f8fafc; border:1px solid rgba(255,255,255,0.2); ' +
        'border-radius:999px; padding:5px 10px; font-size:11px; font-weight:600; cursor:pointer; white-space:nowrap; }' +
        '.action-btn:hover { background:rgba(255,255,255,0.2); }' +
        '.min-pill { display:flex; align-items:center; gap:7px; background:rgba(11,42,88,0.95); color:#fde68a; ' +
        'border:1px solid rgba(245,158,11,0.65); border-radius:999px; padding:7px 14px; cursor:pointer; ' +
        'font-size:12px; font-weight:700; box-shadow:0 10px 26px rgba(2,6,23,0.35); }' +
        '@media (max-width: 720px) { .dock { border-radius:16px; flex-wrap:wrap; max-width:92vw; } }' +
        '</style>' +
        (collapsed
          ? '<button class="min-pill" id="expandBtn" title="Open Portfolio Demo Role Switcher"><span class="dot"></span>Demo Switcher</button>'
          : '<div class="dock">' +
              '<span class="pill-badge"><span class="dot"></span>DEMO</span>' +
              '<div class="nav">' + linksHtml + '</div>' +
              '<button class="action-btn" id="resetBtn" title="Reset synthetic demo data">Reset</button>' +
              '<button class="action-btn" id="collapseBtn" title="Minimize switcher">✕</button>' +
            '</div>');

      var collapseBtn = shadow.getElementById('collapseBtn');
      if (collapseBtn) {
        collapseBtn.addEventListener('click', function () {
          collapsed = true;
          try { global.sessionStorage.setItem(COLLAPSE_KEY, '1'); } catch (e) {}
          render();
        });
      }

      var expandBtn = shadow.getElementById('expandBtn');
      if (expandBtn) {
        expandBtn.addEventListener('click', function () {
          collapsed = false;
          try { global.sessionStorage.setItem(COLLAPSE_KEY, '0'); } catch (e) {}
          render();
        });
      }

      var resetBtn = shadow.getElementById('resetBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          try {
            global.localStorage.removeItem('pbis_demo_custom_site_v1');
            global.localStorage.removeItem('pbis_demo_custom_logo_v1');
          } catch (e) {}
          if (global.PBIS_DEMO_DB && typeof global.PBIS_DEMO_DB.reset === 'function') {
            global.PBIS_DEMO_DB.reset();
          }
          global.location.reload();
        });
      }
    }

    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountBar);
  } else {
    mountBar();
  }
})(window);
