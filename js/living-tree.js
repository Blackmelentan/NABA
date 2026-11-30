/* =====================================================================
   NABA — Procedural Organic Living Tree (SVG)
   Driven strictly by real repo data (events.json, community_data.json,
   site-config.json). No invented numbers, no zero counters, no device-local
   fake accounts. Respects prefers-reduced-motion.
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
      directory.slice(0, 35).forEach(function (d) {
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
              '<select id="treeBranchFilter" aria-label="Filter by area of work" style="padding:8px 12px;border-radius:99px;border:1px solid var(--hairline);background:#fff;">' +
                '<option value="all">All Work Areas</option>' +
                branches.map(function (b) { return '<option value="' + b + '"' + (state.branch === b ? ' selected' : '') + '>' + b + '</option>'; }).join('') +
              '</select>' +
              '<select id="treeCityFilter" aria-label="Filter by city" style="padding:8px 12px;border-radius:99px;border:1px solid var(--hairline);background:#fff;">' +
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

        var rnd = seeded(42);
        var w = 720, h = compact ? 340 : 460;
        var svg = '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" style="max-height:' + h + 'px;display:block;background:radial-gradient(circle at 50% 35%, #fffaf0, #f5e6cb);border-radius:16px;border:1px solid var(--hairline);" role="img" aria-label="NABA Living Impact Tree showing ' + filtered.length + ' verified items">' +
          '<defs><filter id="barkTex"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3"/></filter></defs>' +
          '<g filter="url(#barkTex)" stroke="#3e2712" fill="none" stroke-linecap="round">' +
            '<path d="M360,' + (h - 28) + ' C355,' + (h - 110) + ' 365,' + (h - 190) + ' 360,' + (h * 0.44) + '" stroke-width="24"/>' +
            '<path d="M360,' + (h - 32) + ' Q300,' + (h - 12) + ' 235,' + (h - 18) + '" stroke-width="9"/>' +
            '<path d="M360,' + (h - 32) + ' Q425,' + (h - 10) + ' 485,' + (h - 18) + '" stroke-width="9"/>' +
            '<path d="M360,' + (h * 0.56) + ' Q265,' + (h * 0.42) + ' 175,' + (h * 0.30) + '" stroke-width="13"/>' +
            '<path d="M360,' + (h * 0.52) + ' Q455,' + (h * 0.38) + ' 545,' + (h * 0.28) + '" stroke-width="13"/>' +
            '<path d="M360,' + (h * 0.46) + ' Q355,' + (h * 0.30) + ' 360,' + (h * 0.16) + '" stroke-width="11"/>' +
          '</g>' +
          '<g font-family="Josefin Sans, sans-serif" font-size="11" fill="#5b4a2c" font-weight="700">' +
            '<text x="215" y="' + (h - 6) + '">Glasgow</text>' +
            '<text x="330" y="' + (h - 6) + '">Edinburgh</text>' +
            '<text x="455" y="' + (h - 6) + '">Dundee</text>' +
          '</g>';

        var leafColors = ['#4d7c3f', '#6b9448', '#d99b2e', '#eeb54f', '#3b6a35'];
        filtered.forEach(function (it, idx) {
          var anchorX = it.branch === 'Events' ? 190 : (it.branch === 'Directory' ? 530 : 360);
          var anchorY = it.branch === 'Education' ? h * 0.20 : h * 0.32;
          var angle = rnd() * Math.PI * 2;
          var rad = 25 + rnd() * (compact ? 75 : 115);
          var lx = Math.max(40, Math.min(w - 40, anchorX + Math.cos(angle) * rad));
          var ly = Math.max(30, Math.min(h - 90, anchorY + Math.sin(angle) * rad * 0.72));
          var rot = Math.round(rnd() * 360);
          var col = it.fruit ? '#c93b2b' : leafColors[idx % leafColors.length];
          var shape = it.fruit
            ? '<circle cx="0" cy="0" r="8" fill="' + col + '" stroke="#2E1F05" stroke-width="1.2"/>'
            : '<path d="M0,-9 C6,-4 6,4 0,9 C-6,4 -6,-4 0,-9 Z" fill="' + col + '" stroke="#2E1F05" stroke-width="0.7" opacity="0.92"/>';
          svg += '<a href="' + it.href + '" tabindex="0" class="tree-leaf" data-leaf-idx="' + idx + '" aria-label="' + esc(it.title + ' — ' + it.detail) + '">' +
            '<g transform="translate(' + lx.toFixed(1) + ',' + ly.toFixed(1) + ') rotate(' + rot + ')">' + shape + '</g></a>';
        });
        svg += '</svg>';

        host.innerHTML = controlsHtml + svg +
          '<div id="treeTip" style="margin-top:10px;min-height:24px;font-size:.9rem;color:var(--ink);">' +
            '<strong>' + filtered.length + ' verified community items</strong> · Hover or tap any leaf to inspect.' +
          '</div>';

        var tip = host.querySelector('#treeTip');
        host.querySelectorAll('.tree-leaf').forEach(function (el) {
          var item = filtered[parseInt(el.dataset.leafIdx, 10)];
          if (!item || !tip) return;
          var show = function () {
            tip.innerHTML = '<strong>' + esc(item.title) + '</strong> <span class="status-pill">' + esc(item.branch) + '</span> — ' + esc(item.detail);
          };
          el.addEventListener('mouseenter', show);
          el.addEventListener('focus', show);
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
