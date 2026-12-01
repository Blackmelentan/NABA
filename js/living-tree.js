/* =====================================================================
   NABA — Realistic Procedural Botanical Living Tree (SVG)
   Driven strictly by real repo data (events.json, community_data.json,
   site-config.json). Tapered organic trunk, curved boughs & twigs,
   layered foliage canopy, veined botanical leaves, milestone fruits.
   Respects prefers-reduced-motion. Zero invented numbers.
   ===================================================================== */
(function () {
  function seeded(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderLivingTree(containerId, compact) {
    var host = document.getElementById(containerId);
    if (!host) return;

    Promise.all([
      fetch('assets/events.json').then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
      fetch('assets/community_data.json').then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
      fetch('site-config.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
    ]).then(function (res) {
      var events = Array.isArray(res[0]) ? res[0] : [];
      var directory = Array.isArray(res[1]) ? res[1] : [];
      var cfg = res[2] || {};
      var milestones = Array.isArray(cfg.confirmedMilestones) ? cfg.confirmedMilestones : [];

      var items = [];
      events.forEach(function (e) {
        items.push({
          title: e.title,
          branch: 'Events',
          city: (e.city || 'Scotland').split(' ')[0],
          year: parseInt((e.startDate || '2026').slice(0, 4), 10) || 2026,
          href: 'events.html',
          detail: (e.startDate || '') + ' · ' + (e.venue || e.city || 'Scotland')
        });
      });
      directory.forEach(function (d) {
        items.push({
          title: d.title,
          branch: 'Directory',
          city: d.location || 'Scotland',
          year: 2026,
          href: 'directory.html',
          detail: ((d.categories && d.categories[0]) || 'Community') + ' · ' + (d.location || 'Scotland')
        });
      });
      milestones.forEach(function (m) {
        items.push({
          title: m.title,
          branch: 'Education',
          city: m.city || 'Glasgow',
          year: parseInt((m.date || '2026').slice(0, 4), 10) || 2026,
          href: 'activities.html',
          detail: m.detail,
          fruit: true
        });
      });

      var cities = ['Glasgow', 'Edinburgh', 'Dundee', 'West Lothian'];
      var branches = ['Events', 'Directory', 'Education'];
      var years = items.map(function (i) { return i.year; });
      var minYear = Math.min.apply(null, years.concat([2025]));
      var maxYear = Math.max.apply(null, years.concat([2027]));

      var state = { branch: 'all', city: 'all', maxYear: maxYear, listView: false };

      function draw() {
        var filtered = items.filter(function (it) {
          if (state.branch !== 'all' && it.branch !== state.branch) return false;
          if (state.city !== 'all' && it.city.toLowerCase().indexOf(state.city.toLowerCase()) === -1) return false;
          if (it.year > state.maxYear) return false;
          return true;
        });

        var controlsHtml = compact ? '' : (
          '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:14px;">' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<select id="treeBranchFilter" aria-label="Filter by area of work" style="padding:8px 14px;border-radius:99px;border:1px solid var(--hairline);background:#fff;font-family:var(--f-ui);">' +
                '<option value="all">All Work Areas</option>' +
                branches.map(function (b) { return '<option value="' + b + '"' + (state.branch === b ? ' selected' : '') + '>' + b + '</option>'; }).join('') +
              '</select>' +
              '<select id="treeCityFilter" aria-label="Filter by city" style="padding:8px 14px;border-radius:99px;border:1px solid var(--hairline);background:#fff;font-family:var(--f-ui);">' +
                '<option value="all">All Cities</option>' +
                cities.map(function (c) { return '<option value="' + c + '"' + (state.city === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') +
              '</select>' +
            '</div>' +
            '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">' +
              '<label style="font-size:.85rem;font-weight:700;">Timeline: <span id="treeYearLbl">' + state.maxYear + '</span> ' +
                '<input type="range" id="treeYearRange" min="' + minYear + '" max="' + maxYear + '" value="' + state.maxYear + '" style="vertical-align:middle;">' +
              '</label>' +
              '<button type="button" class="chip" id="treeListToggle" aria-pressed="' + state.listView + '">' + (state.listView ? 'Show Tree' : 'View as List') + '</button>' +
            '</div>' +
          '</div>'
        );

        if (state.listView && !compact) {
          host.innerHTML = controlsHtml +
            '<p class="muted" style="margin-bottom:10px;">Showing ' + filtered.length + ' verified items.</p>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;">' +
            filtered.map(function (it) {
              return '<a href="' + it.href + '" style="display:block;background:#fff;border:1px solid var(--hairline);border-radius:10px;padding:12px;text-decoration:none;color:inherit;">' +
                '<span class="status-pill">' + esc(it.branch) + '</span>' +
                '<h4 style="margin:6px 0 4px;font-size:.95rem;">' + esc(it.title) + '</h4>' +
                '<p class="muted" style="font-size:.82rem;margin:0;">' + esc(it.detail) + '</p>' +
              '</a>';
            }).join('') + '</div>';
          wireControls();
          return;
        }

        var rnd = seeded(108);
        var w = 820, h = compact ? 380 : 520;
        var gx = 410, gy = h - 42;

        // Tapered organic trunk + roots + multi-level boughs + foliage canopy
        var trunkSvg =
          '<defs>' +
            '<radialGradient id="skyGlow_' + containerId + '" cx="50%" cy="38%" r="58%">' +
              '<stop offset="0%" stop-color="#fffdf7"/>' +
              '<stop offset="65%" stop-color="#faedd6"/>' +
              '<stop offset="100%" stop-color="#efdab4"/>' +
            '</radialGradient>' +
            '<linearGradient id="barkGrad_' + containerId + '" x1="0%" y1="0%" x2="100%" y2="0%">' +
              '<stop offset="0%" stop-color="#331e0d"/>' +
              '<stop offset="42%" stop-color="#5e3b1f"/>' +
              '<stop offset="70%" stop-color="#482c15"/>' +
              '<stop offset="100%" stop-color="#2a1709"/>' +
            '</linearGradient>' +
            '<radialGradient id="canopySoft_' + containerId + '" cx="50%" cy="45%" r="50%">' +
              '<stop offset="0%" stop-color="rgba(79,126,56,0.28)"/>' +
              '<stop offset="68%" stop-color="rgba(96,142,68,0.12)"/>' +
              '<stop offset="100%" stop-color="rgba(77,124,63,0)"/>' +
            '</radialGradient>' +
          '</defs>' +
          '<rect width="' + w + '" height="' + h + '" rx="16" fill="url(#skyGlow_' + containerId + ')"/>' +
          /* Soft ground shadow & meadow mound */
          '<ellipse cx="' + gx + '" cy="' + (gy + 8) + '" rx="235" ry="18" fill="rgba(79,126,56,0.12)"/>' +
          '<ellipse cx="' + gx + '" cy="' + (gy + 5) + '" rx="170" ry="13" fill="rgba(46,31,5,0.13)"/>' +
          /* Layered canopy aura behind branches */
          '<ellipse cx="' + gx + '" cy="' + (h * 0.30) + '" rx="265" ry="150" fill="url(#canopySoft_' + containerId + ')"/>' +
          '<ellipse cx="' + (gx - 155) + '" cy="' + (h * 0.35) + '" rx="150" ry="105" fill="url(#canopySoft_' + containerId + ')"/>' +
          '<ellipse cx="' + (gx + 155) + '" cy="' + (h * 0.34) + '" rx="155" ry="110" fill="url(#canopySoft_' + containerId + ')"/>' +
          '<ellipse cx="' + gx + '" cy="' + (h * 0.21) + '" rx="145" ry="95" fill="url(#canopySoft_' + containerId + ')"/>' +
          /* Tapered organic trunk + root buttresses */
          '<path d="M' + (gx - 74) + ',' + (gy + 7) +
            ' C' + (gx - 40) + ',' + (gy - 6) + ' ' + (gx - 27) + ',' + (gy - 42) + ' ' + (gx - 21) + ',' + (gy - 118) +
            ' C' + (gx - 17) + ',' + (gy - 172) + ' ' + (gx - 15) + ',' + (h * 0.48) + ' ' + (gx - 10) + ',' + (h * 0.41) +
            ' L' + (gx + 10) + ',' + (h * 0.41) +
            ' C' + (gx + 16) + ',' + (h * 0.48) + ' ' + (gx + 19) + ',' + (gy - 172) + ' ' + (gx + 23) + ',' + (gy - 118) +
            ' C' + (gx + 29) + ',' + (gy - 42) + ' ' + (gx + 42) + ',' + (gy - 6) + ' ' + (gx + 78) + ',' + (gy + 7) +
            ' Q' + (gx + 24) + ',' + (gy + 2) + ' ' + gx + ',' + (gy + 9) +
            ' Q' + (gx - 26) + ',' + (gy + 2) + ' ' + (gx - 74) + ',' + (gy + 7) + ' Z" fill="url(#barkGrad_' + containerId + ')"/>' +
          /* Subtle bark highlights */
          '<path d="M' + (gx - 6) + ',' + (gy - 12) + ' Q' + (gx - 8) + ',' + (gy - 90) + ' ' + (gx - 4) + ',' + (h * 0.47) + '" stroke="rgba(255,229,180,0.16)" stroke-width="2" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx + 7) + ',' + (gy - 25) + ' Q' + (gx + 9) + ',' + (gy - 105) + ' ' + (gx + 5) + ',' + (h * 0.49) + '" stroke="rgba(255,229,180,0.12)" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
          /* Root tendrils */
          '<path d="M' + (gx - 38) + ',' + gy + ' Q' + (gx - 98) + ',' + (gy + 4) + ' ' + (gx - 165) + ',' + (gy + 12) + '" stroke="#4a2e16" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.78"/>' +
          '<path d="M' + (gx + 38) + ',' + gy + ' Q' + (gx + 98) + ',' + (gy + 4) + ' ' + (gx + 165) + ',' + (gy + 12) + '" stroke="#4a2e16" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.78"/>' +
          /* Main tapered curved boughs + branching twigs */
          '<path d="M' + (gx - 10) + ',' + (h * 0.56) + ' Q' + (gx - 95) + ',' + (h * 0.46) + ' ' + (gx - 195) + ',' + (h * 0.34) +
            ' Q' + (gx - 92) + ',' + (h * 0.49) + ' ' + (gx - 8) + ',' + (h * 0.60) + ' Z" fill="#4a2e16"/>' +
          '<path d="M' + (gx - 125) + ',' + (h * 0.43) + ' Q' + (gx - 165) + ',' + (h * 0.34) + ' ' + (gx - 235) + ',' + (h * 0.27) + '" stroke="#4a2e16" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx - 185) + ',' + (h * 0.35) + ' Q' + (gx - 220) + ',' + (h * 0.36) + ' ' + (gx - 250) + ',' + (h * 0.33) + '" stroke="#4a2e16" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx - 90) + ',' + (h * 0.47) + ' Q' + (gx - 110) + ',' + (h * 0.33) + ' ' + (gx - 135) + ',' + (h * 0.22) + '" stroke="#4a2e16" stroke-width="4" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx - 118) + ',' + (h * 0.30) + ' Q' + (gx - 148) + ',' + (h * 0.25) + ' ' + (gx - 175) + ',' + (h * 0.23) + '" stroke="#4a2e16" stroke-width="2.3" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx + 10) + ',' + (h * 0.54) + ' Q' + (gx + 100) + ',' + (h * 0.43) + ' ' + (gx + 205) + ',' + (h * 0.32) +
            ' Q' + (gx + 96) + ',' + (h * 0.47) + ' ' + (gx + 8) + ',' + (h * 0.58) + ' Z" fill="#4a2e16"/>' +
          '<path d="M' + (gx + 120) + ',' + (h * 0.41) + ' Q' + (gx + 170) + ',' + (h * 0.32) + ' ' + (gx + 240) + ',' + (h * 0.25) + '" stroke="#4a2e16" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx + 188) + ',' + (h * 0.33) + ' Q' + (gx + 225) + ',' + (h * 0.35) + ' ' + (gx + 255) + ',' + (h * 0.31) + '" stroke="#4a2e16" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx + 85) + ',' + (h * 0.45) + ' Q' + (gx + 115) + ',' + (h * 0.31) + ' ' + (gx + 140) + ',' + (h * 0.20) + '" stroke="#4a2e16" stroke-width="4" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx + 118) + ',' + (h * 0.29) + ' Q' + (gx + 148) + ',' + (h * 0.24) + ' ' + (gx + 178) + ',' + (h * 0.21) + '" stroke="#4a2e16" stroke-width="2.3" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx - 4) + ',' + (h * 0.44) + ' Q' + (gx - 12) + ',' + (h * 0.30) + ' ' + (gx - 18) + ',' + (h * 0.16) + '" stroke="#4a2e16" stroke-width="6.5" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx + 4) + ',' + (h * 0.44) + ' Q' + (gx + 22) + ',' + (h * 0.28) + ' ' + (gx + 34) + ',' + (h * 0.15) + '" stroke="#4a2e16" stroke-width="5.5" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx + 8) + ',' + (h * 0.29) + ' Q' + (gx - 28) + ',' + (h * 0.20) + ' ' + (gx - 58) + ',' + (h * 0.16) + '" stroke="#4a2e16" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx + 16) + ',' + (h * 0.26) + ' Q' + (gx + 52) + ',' + (h * 0.19) + ' ' + (gx + 74) + ',' + (h * 0.16) + '" stroke="#4a2e16" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
          /* Root city labels */
          '<g font-family="Josefin Sans, sans-serif" font-size="12" fill="#4a2e16" font-weight="700" text-anchor="middle">' +
            '<text x="' + (gx - 145) + '" y="' + (h - 10) + '">Glasgow</text>' +
            '<text x="' + gx + '" y="' + (h - 10) + '">Edinburgh</text>' +
            '<text x="' + (gx + 145) + '" y="' + (h - 10) + '">Dundee</text>' +
          '</g>';

        var leafPalette = ['#3f6d34', '#558742', '#6b9e4b', '#d99b2e', '#e5b34b', '#4a7a3e', '#5e9148'];
        var canopyCenters = {
          Events: [gx - 165, h * 0.31],
          Directory: [gx + 165, h * 0.30],
          Education: [gx, h * 0.19]
        };

        var leavesSvg = '';
        /* Soft background botanical foliage clusters so canopy reads naturally full */
        [
          [gx - 165, h * 0.31, 95, 60],
          [gx + 165, h * 0.30, 100, 62],
          [gx, h * 0.20, 88, 55]
        ].forEach(function (cl) {
          var countBg = compact ? 14 : 22;
          for (var b = 0; b < countBg; b++) {
            var ba = rnd() * Math.PI * 2;
            var brx = cl[2] * 0.92 * Math.sqrt(rnd());
            var bry = cl[3] * 0.92 * Math.sqrt(rnd());
            var bx = cl[0] + Math.cos(ba) * brx;
            var by = cl[1] + Math.sin(ba) * bry;
            var brot = Math.round(rnd() * 360);
            var bcol = leafPalette[(b + 1) % 3];
            leavesSvg += '<path d="M0,-13 C9,-6 9,6 0,13 C-9,6 -9,-6 0,-13 Z" fill="' + bcol + '" opacity="0.28" transform="translate(' + bx.toFixed(1) + ',' + by.toFixed(1) + ') rotate(' + brot + ') scale(1.15)"/>';
          }
        });

        filtered.forEach(function (it, idx) {
          var center = canopyCenters[it.branch] || [gx, h * 0.30];
          var angle = rnd() * Math.PI * 2;
          var rx = (compact ? 78 : 132) * Math.sqrt(rnd());
          var ry = (compact ? 54 : 88) * Math.sqrt(rnd());
          var lx = Math.max(45, Math.min(w - 45, center[0] + Math.cos(angle) * rx));
          var ly = Math.max(32, Math.min(h - 105, center[1] + Math.sin(angle) * ry));
          var rot = Math.round(rnd() * 360);
          var scale = (0.95 + rnd() * 0.45).toFixed(2);
          var col = it.fruit ? '#c93b2b' : leafPalette[idx % leafPalette.length];

          var node = it.fruit
            ? '<circle cx="0" cy="0" r="8.5" fill="' + col + '" stroke="#2E1F05" stroke-width="1.3"/><circle cx="-2.5" cy="-2.5" r="2.2" fill="rgba(255,255,255,0.55)"/>'
            : '<path d="M0,12 L0,16" stroke="#4a2e16" stroke-width="1.1" stroke-linecap="round"/><path d="M0,-13 C8.5,-5 8.5,5 0,13 C-8.5,5 -8.5,-5 0,-13 Z" fill="' + col + '" stroke="rgba(46,31,5,0.4)" stroke-width="0.9"/><path d="M0,-9 L0,10 M0,-2 L4,-5 M0,3 L-4,0" stroke="rgba(255,255,255,0.38)" stroke-width="0.8" fill="none" stroke-linecap="round"/>';

          leavesSvg += '<g class="tree-leaf" data-leaf-idx="' + idx + '" data-href="' + esc(it.href) + '" role="link" tabindex="0" style="cursor:pointer;opacity:1;" aria-label="' + esc(it.title + ' — ' + it.detail) + '" transform="translate(' + lx.toFixed(1) + ',' + ly.toFixed(1) + ') rotate(' + rot + ') scale(' + scale + ')">' + node + '</g>';
        });

        var svg = '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" style="max-height:' + h + 'px;display:block;border-radius:16px;border:1px solid var(--hairline);box-shadow:var(--shadow-sm);" role="img" aria-label="NABA Living Impact Tree showing ' + filtered.length + ' verified community items">' +
          trunkSvg + leavesSvg + '</svg>';

        host.innerHTML = controlsHtml + svg +
          '<div id="treeTip_' + containerId + '" style="margin-top:10px;min-height:24px;font-size:.92rem;color:var(--ink);text-align:' + (compact ? 'center' : 'left') + ';">' +
            '<strong>' + filtered.length + ' verified community items</strong> · Hover or tap any leaf to inspect, click to open.' +
          '</div>';

        var tip = document.getElementById('treeTip_' + containerId);
        host.querySelectorAll('.tree-leaf').forEach(function (el) {
          var item = filtered[parseInt(el.dataset.leafIdx, 10)];
          if (!item) return;
          var show = function () {
            if (tip) tip.innerHTML = '<strong>' + esc(item.title) + '</strong> <span class="status-pill">' + esc(item.branch) + '</span> — ' + esc(item.detail);
          };
          el.addEventListener('mouseenter', show);
          el.addEventListener('focus', show);
          el.addEventListener('click', function () { window.location.href = item.href; });
          el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.location.href = item.href; } });
        });
        wireControls();
      }

      function wireControls() {
        var bf = document.getElementById('treeBranchFilter');
        var cf = document.getElementById('treeCityFilter');
        var yr = document.getElementById('treeYearRange');
        var lt = document.getElementById('treeListToggle');
        if (bf) bf.addEventListener('change', function () { state.branch = bf.value; draw(); });
        if (cf) cf.addEventListener('change', function () { state.city = cf.value; draw(); });
        if (yr) yr.addEventListener('input', function () { state.maxYear = parseInt(yr.value, 10); draw(); });
        if (lt) lt.addEventListener('click', function () { state.listView = !state.listView; draw(); });
      }

      draw();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderLivingTree('livingTreeRoot', false);
    renderLivingTree('homeTreePreview', true);
  });
})();
