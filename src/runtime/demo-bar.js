/* PBIS Portfolio Demo — Collapsible Role Switcher Bar (Shadow DOM isolated) */
(function (global) {
  'use strict';

  var COLLAPSE_KEY = 'pbis_demo_bar_collapsed';
  var POS_KEY = 'pbis_demo_bar_pos';
  var VIEWS = [
    { file: 'index.html', label: 'Home' },
    { file: 'admin.html', label: 'Admin' },
    { file: 'teacher.html', label: 'Teacher' },
    { file: 'counselor.html', label: 'Counselor' },
    { file: 'tier1.html', label: 'Tier 1' },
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
    host.style.zIndex = '2147483647';
    host.style.touchAction = 'none';

    // Restore saved position or default to bottom-left
    var savedPos = null;
    try { savedPos = JSON.parse(global.sessionStorage.getItem(POS_KEY) || 'null'); } catch (e) {}
    if (savedPos && typeof savedPos.left === 'number' && typeof savedPos.top === 'number') {
      host.style.left = Math.max(8, Math.min(global.innerWidth - 140, savedPos.left)) + 'px';
      host.style.top = Math.max(8, Math.min(global.innerHeight - 48, savedPos.top)) + 'px';
    } else {
      host.style.bottom = '12px';
      host.style.left = '14px';
    }
    document.body.appendChild(host);

    function clampToViewport() {
      var rect = host.getBoundingClientRect();
      if (!rect.width && !rect.height) return;
      if (host.style.top) {
        var maxL = Math.max(8, global.innerWidth - rect.width - 8);
        var maxT = Math.max(8, global.innerHeight - rect.height - 8);
        var l = Math.max(8, Math.min(maxL, rect.left));
        var t = Math.max(8, Math.min(maxT, rect.top));
        host.style.left = l + 'px';
        host.style.top = t + 'px';
        host.style.bottom = 'auto';
        host.style.right = 'auto';
      }
    }
    global.addEventListener('resize', clampToViewport);

    function enableDragging(handleEl) {
      if (!handleEl) return;
      var dragging = false;
      var moved = false;
      var startX = 0, startY = 0, origLeft = 0, origTop = 0;

      handleEl.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        // Don't start drag when clicking nav links or action buttons directly
        if (e.target && e.target.closest && e.target.closest('a, #resetBtn, #collapseBtn')) return;
        var rect = host.getBoundingClientRect();
        dragging = true;
        moved = false;
        startX = e.clientX;
        startY = e.clientY;
        origLeft = rect.left;
        origTop = rect.top;
        host.style.left = origLeft + 'px';
        host.style.top = origTop + 'px';
        host.style.bottom = 'auto';
        host.style.right = 'auto';
        handleEl.setPointerCapture && handleEl.setPointerCapture(e.pointerId);
        handleEl.style.cursor = 'grabbing';
        e.preventDefault();
      });

      handleEl.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        var dx = e.clientX - startX;
        var dy = e.clientY - startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
        var rect = host.getBoundingClientRect();
        var maxL = Math.max(8, global.innerWidth - rect.width - 8);
        var maxT = Math.max(8, global.innerHeight - rect.height - 8);
        var nextL = Math.max(8, Math.min(maxL, origLeft + dx));
        var nextT = Math.max(8, Math.min(maxT, origTop + dy));
        host.style.left = nextL + 'px';
        host.style.top = nextT + 'px';
      });

      function endDrag(e) {
        if (!dragging) return;
        dragging = false;
        handleEl.style.cursor = 'grab';
        var rect = host.getBoundingClientRect();
        try {
          global.sessionStorage.setItem(POS_KEY, JSON.stringify({ left: Math.round(rect.left), top: Math.round(rect.top) }));
        } catch (err) {}
        if (moved && e && e.type === 'pointerup') {
          handleEl.dataset.justDragged = '1';
          setTimeout(function () { delete handleEl.dataset.justDragged; }, 80);
        }
      }

      handleEl.addEventListener('pointerup', endDrag);
      handleEl.addEventListener('pointercancel', endDrag);
    }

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
        'border:1px solid rgba(245,158,11,0.55); border-radius:999px; padding:6px 10px 6px 12px; ' +
        'box-shadow:0 12px 32px rgba(2,6,23,0.38); backdrop-filter:blur(10px); font-size:12px; cursor:grab; user-select:none; }' +
        '.grip { opacity:0.65; font-size:12px; letter-spacing:-1px; margin-right:2px; }' +
        '.pill-badge { display:inline-flex; align-items:center; gap:6px; font-weight:700; letter-spacing:.03em; color:#fde68a; white-space:nowrap; }' +
        '.dot { width:7px; height:7px; border-radius:50%; background:#22c55e; box-shadow:0 0 0 3px rgba(34,197,94,0.25); }' +
        '.nav { display:flex; align-items:center; gap:4px; flex-wrap:wrap; }' +
        '.nav-btn { color:#e2e8f0; text-decoration:none; padding:5px 10px; border-radius:999px; font-weight:600; transition:all .15s; white-space:nowrap; cursor:pointer; }' +
        '.nav-btn:hover { background:rgba(255,255,255,0.14); color:#ffffff; }' +
        '.nav-btn.active { background:#f59e0b; color:#0b2a58; }' +
        '.action-btn { background:rgba(255,255,255,0.1); color:#f8fafc; border:1px solid rgba(255,255,255,0.2); ' +
        'border-radius:999px; padding:5px 10px; font-size:11px; font-weight:600; cursor:pointer; white-space:nowrap; }' +
        '.action-btn:hover { background:rgba(255,255,255,0.2); }' +
        '.min-pill { display:flex; align-items:center; gap:7px; background:rgba(11,42,88,0.95); color:#fde68a; ' +
        'border:1px solid rgba(245,158,11,0.65); border-radius:999px; padding:7px 14px; cursor:grab; user-select:none; ' +
        'font-size:12px; font-weight:700; box-shadow:0 10px 26px rgba(2,6,23,0.35); }' +
        '@media (max-width: 720px) { .dock { border-radius:16px; flex-wrap:wrap; max-width:92vw; } }' +
        '</style>' +
        (collapsed
          ? '<button class="min-pill" id="expandBtn" title="Drag to move or click to open Demo Switcher"><span class="grip">⋮⋮</span><span class="dot"></span>Demo Switcher</button>'
          : '<div class="dock" id="demoDock" title="Drag anywhere to move">' +
              '<span class="pill-badge"><span class="grip">⋮⋮</span><span class="dot"></span>DEMO</span>' +
              '<div class="nav">' + linksHtml + '</div>' +
              '<button class="action-btn" id="resetBtn" title="Reset synthetic demo data">Reset</button>' +
              '<button class="action-btn" id="collapseBtn" title="Minimize switcher">✕</button>' +
            '</div>');

      enableDragging(shadow.getElementById('demoDock') || shadow.getElementById('expandBtn'));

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
          if (expandBtn.dataset.justDragged === '1') return;
          collapsed = false;
          try { global.sessionStorage.setItem(COLLAPSE_KEY, '0'); } catch (e) {}
          render();
          clampToViewport();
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
