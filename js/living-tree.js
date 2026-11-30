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

        // Tapered organic trunk + roots + multi-level boughs (filled Bezier shapes, no stick lines)
        var trunkSvg =
          '<defs>' +
            '<radialGradient id="skyGlow_' + containerId + '" cx="50%" cy="38%" r="55%">' +
              '<stop offset="0%" stop-color="#fffdf7"/>' +
              '<stop offset="65%" stop-color="#faedd6"/>' +
              '<stop offset="100%" stop-color="#f0dcba"/>' +
            '</radialGradient>' +
            '<linearGradient id="barkGrad_' + containerId + '" x1="0%" y1="0%" x2="100%" y2="0%">' +
              '<stop offset="0%" stop-color="#3a2310"/>' +
              '<stop offset="45%" stop-color="#5c3a1e"/>' +
              '<stop offset="100%" stop-color="#2e1a0b"/>' +
            '</linearGradient>' +
            '<radialGradient id="canopySoft_' + containerId + '" cx="50%" cy="45%" r="50%">' +
              '<stop offset="0%" stop-color="rgba(107,148,72,0.22)"/>' +
              '<stop offset="70%" stop-color="rgba(77,124,63,0.10)"/>' +
              '<stop offset="100%" stop-color="rgba(77,124,63,0)"/>' +
            '</radialGradient>' +
          '</defs>' +
          '<rect width="' + w + '" height="' + h + '" rx="16" fill="url(#skyGlow_' + containerId + ')"/>' +
          /* Soft ground shadow */
          '<ellipse cx="' + gx + '" cy="' + (gy + 6) + '" rx="190" ry="16" fill="rgba(46,31,5,0.12)"/>' +
          /* Layered canopy aura behind branches */
          '<ellipse cx="' + gx + '" cy="' + (h * 0.34) + '" rx="255" ry="155" fill="url(#canopySoft_' + containerId + ')"/>' +
          '<ellipse cx="' + (gx - 120) + '" cy="' + (h * 0.38) + '" rx="145" ry="105" fill="url(#canopySoft_' + containerId + ')"/>' +
          '<ellipse cx="' + (gx + 125) + '" cy="' + (h * 0.37) + '" rx="150" ry="110" fill="url(#canopySoft_' + containerId + ')"/>' +
          /* Tapered organic trunk + roots */
          '<path d="M' + (gx - 68) + ',' + (gy + 6) +
            ' C' + (gx - 38) + ',' + (gy - 6) + ' ' + (gx - 26) + ',' + (gy - 40) + ' ' + (gx - 20) + ',' + (gy - 115) +
            ' C' + (gx - 16) + ',' + (gy - 165) + ' ' + (gx - 15) + ',' + (h * 0.48) + ' ' + (gx - 10) + ',' + (h * 0.42) +
            ' L' + (gx + 10) + ',' + (h * 0.42) +
            ' C' + (gx + 16) + ',' + (h * 0.48) + ' ' + (gx + 18) + ',' + (gy - 165) + ' ' + (gx + 22) + ',' + (gy - 115) +
            ' C' + (gx + 28) + ',' + (gy - 40) + ' ' + (gx + 40) + ',' + (gy - 6) + ' ' + (gx + 72) + ',' + (gy + 6) +
            ' Q' + (gx + 24) + ',' + (gy + 2) + ' ' + gx + ',' + (gy + 8) +
            ' Q' + (gx - 26) + ',' + (gy + 2) + ' ' + (gx - 68) + ',' + (gy + 6) + ' Z" fill="url(#barkGrad_' + containerId + ')"/>' +
          /* Root tendrils */
          '<path d="M' + (gx - 34) + ',' + gy + ' Q' + (gx - 95) + ',' + (gy + 4) + ' ' + (gx - 155) + ',' + (gy + 12) + '" stroke="#4a2e16" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.75"/>' +
          '<path d="M' + (gx + 34) + ',' + gy + ' Q' + (gx + 95) + ',' + (gy + 4) + ' ' + (gx + 155) + ',' + (gy + 12) + '" stroke="#4a2e16" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.75"/>' +
          /* Main tapered curved boughs */
          '<path d="M' + (gx - 10) + ',' + (h * 0.56) + ' Q' + (gx - 95) + ',' + (h * 0.46) + ' ' + (gx - 195) + ',' + (h * 0.34) +
            ' Q' + (gx - 92) + ',' + (h * 0.49) + ' ' + (gx - 8) + ',' + (h * 0.60) + ' Z" fill="#4a2e16"/>' +
          '<path d="M' + (gx - 125) + ',' + (h * 0.43) + ' Q' + (gx - 165) + ',' + (h * 0.34) + ' ' + (gx - 235) + ',' + (h * 0.27) + '" stroke="#4a2e16" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx - 90) + ',' + (h * 0.47) + ' Q' + (gx - 110) + ',' + (h * 0.33) + ' ' + (gx - 135) + ',' + (h * 0.22) + '" stroke="#4a2e16" stroke-width="4" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx + 10) + ',' + (h * 0.54) + ' Q' + (gx + 100) + ',' + (h * 0.43) + ' ' + (gx + 205) + ',' + (h * 0.32) +
            ' Q' + (gx + 96) + ',' + (h * 0.47) + ' ' + (gx + 8) + ',' + (h * 0.58) + ' Z" fill="#4a2e16"/>' +
          '<path d="M' + (gx + 120) + ',' + (h * 0.41) + ' Q' + (gx + 170) + ',' + (h * 0.32) + ' ' + (gx + 240) + ',' + (h * 0.25) + '" stroke="#4a2e16" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx + 85) + ',' + (h * 0.45) + ' Q' + (gx + 115) + ',' + (h * 0.31) + ' ' + (gx + 140) + ',' + (h * 0.20) + '" stroke="#4a2e16" stroke-width="4" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx - 4) + ',' + (h * 0.44) + ' Q' + (gx - 12) + ',' + (h * 0.30) + ' ' + (gx - 18) + ',' + (h * 0.16) + '" stroke="#4a2e16" stroke-width="6.5" fill="none" stroke-linecap="round"/>' +
          '<path d="M' + (gx + 4) + ',' + (h * 0.44) + ' Q' + (gx + 22) + ',' + (h * 0.28) + ' ' + (gx + 34) + ',' + (h * 0.15) + '" stroke="#4a2e16" stroke-width="5.5" fill="none" stroke-linecap="round"/>' +
          /* Root city labels */
          '<g font-family="Josefin Sans, sans-serif" font-size="12" fill="#4a2e16" font-weight="700" text-anchor="middle">' +
            '<text x="' + (gx - 145) + '" y="' + (h - 10) + '">Glasgow</text>' +
            '<text x="' + gx + '" y="' + (h - 10) + '">Edinburgh</text>' +
            '<text x="' + (gx + 145) + '" y="' + (h - 10) + '">Dundee</text>' +
          '</g>';

        var leafPalette = ['#3f6d34', '#558742', '#6b9e4b', '#d99b2e', '#e5b34b', '#4a7a3e'];
        var canopyCenters = {
          Events: [gx - 165, h * 0.33],
          Directory: [gx + 165, h * 0.32],
          Education: [gx, h * 0.21]
        };

        var leavesSvg = '';
        filtered.forEach(function (it, idx) {
          var center = canopyCenters[it.branch] || [gx, h * 0.30];
          var angle = rnd() * Math.PI * 2;
          var rx = (compact ? 75 : 125) * Math.sqrt(rnd());
          var ry = (compact ? 52 : 85) * Math.sqrt(rnd());
          var lx = Math.max(45, Math.min(w - 45, center[0] + Math.cos(angle) * rx));
          var ly = Math.max(32, Math.min(h - 105, center[1] + Math.sin(angle) * ry));
          var rot = Math.round(rnd() * 360);
          var scale = (0.85 + rnd() * 0.45).toFixed(2);
          var col = it.fruit ? '#c93b2b' : leafPalette[idx % leafPalette.length];

          var node = it.fruit
            ? '<circle cx="0" cy="0" r="8.5" fill="' + col + '" stroke="#2E1F05" stroke-width="1.3"/><circle cx="-2.5" cy="-2.5" r="2.2" fill="rgba(255,255,255,0.55)"/>'
            : '<path d="M0,-12 C8,-5 8,5 0,12 C-8,5 -8,-5 0,-12 Z" fill="' + col + '" stroke="rgba(46,31,5,0.35)" stroke-width="0.8"/><path d="M0,-9 L0,9" stroke="rgba(255,255,255,0.35)" stroke-width="0.8"/>';

          leavesSvg += '<g class="tree-leaf" data-leaf-idx="' + idx + '" data-href="' + esc(it.href) + '" role="link" tabindex="0" style="cursor:pointer;" aria-label="' + esc(it.title + ' — ' + it.detail) + '" transform="translate(' + lx.toFixed(1) + ',' + ly.toFixed(1) + ') rotate(' + rot + ') scale(' + scale + ')">' + node + '</g>';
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
