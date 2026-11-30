/* =====================================================================
   NABA — "Find Help in 60 Seconds" Guided Finder
   4-tap guided finder (Need -> Area -> Language -> Urgency).
   Urgent path shows 999 / 101 / 111 + Safeguarding first.
   Standard path returns 2-4 matched services with Call, WhatsApp & Directions.
   Logs only anonymous aggregate counts (category, area, language, month).
   ===================================================================== */
(function () {
  var NEEDS = [
    { id: 'housing', label: 'Housing' },
    { id: 'immigration', label: 'Immigration' },
    { id: 'health', label: 'Health & Wellbeing' },
    { id: 'legal', label: 'Legal' },
    { id: 'education', label: 'Education' },
    { id: 'business', label: 'Business' },
    { id: 'youth', label: 'Youth' },
    { id: 'food', label: 'Food & Groceries' },
    { id: 'other', label: 'Other / General' }
  ];
  var AREAS = ['Glasgow', 'Edinburgh', 'Dundee', 'Aberdeen', 'Fife', 'Scotland-wide'];
  var LANGS = ['English', 'Français', 'Español', 'العربية', 'Português'];

  var CORE_SERVICES = [
    { name: 'Shelter Scotland (Housing Advice)', cats: ['housing', 'other'], area: 'Scotland-wide', phone: '0808 800 4444', address: 'Scotland-wide Helpline', desc: 'Free, confidential housing and homelessness advice across Scotland.' },
    { name: 'Scottish Refugee Council', cats: ['immigration', 'housing', 'other'], area: 'Glasgow', phone: '0808 196 7274', address: '160 Hope Street, Glasgow G2 2TJ', desc: 'Refugee and asylum support, integration, and immigration signposting.' },
    { name: 'Citizens Advice Scotland', cats: ['legal', 'immigration', 'housing', 'other'], area: 'Scotland-wide', phone: '0800 028 1456', address: 'Scotland-wide Bureaux', desc: 'Free, impartial advice on rights, benefits, debt, housing, and legal issues.' },
    { name: 'NHS 24 & Mental Health Hub', cats: ['health'], area: 'Scotland-wide', phone: '111', address: 'Scotland-wide 24/7', desc: 'Urgent medical and mental health advice 24 hours a day.' },
    { name: 'Breathing Space Scotland', cats: ['health'], area: 'Scotland-wide', phone: '0800 83 85 87', address: 'Scotland-wide Helpline', desc: 'Free confidential mental wellbeing listening service.' },
    { name: 'Victim Support Scotland', cats: ['legal', 'other'], area: 'Scotland-wide', phone: '0800 160 1985', address: 'Scotland-wide Support', desc: 'Free support for anyone affected by crime or discrimination.' },
    { name: 'NABA Youth Hub & Mentorship', cats: ['youth', 'education'], area: 'Glasgow', phone: '07990 753498', address: 'Parkhead Schoolhouse, 135 Westmuir St, Glasgow G31 5EX', desc: 'Mentorship, study support, and opportunities for young people aged 13-25.' },
    { name: 'NABA Edinburgh Office', cats: ['other', 'community', 'business', 'education'], area: 'Edinburgh', phone: '07990 753498', address: 'Gyleview House, 3 Redheughs Rigg, Edinburgh EH12 9DQ', desc: 'NABA community support, signposting, and local events in Edinburgh.' },
    { name: 'Scottish African Business Association (SABA)', cats: ['business'], area: 'Scotland-wide', phone: '07990 753498', address: 'Scotland-wide Network', desc: 'Enterprise support and networking for African and Black-owned businesses.' },
    { name: 'Taste of Home / Community Food', cats: ['food'], area: 'Glasgow', phone: '0141 420 1802', address: '136 Nelson Street, Glasgow G5 8EJ', desc: 'African restaurant and community food hub in Glasgow.' }
  ];

  var cachedCommunity = null;
  function loadCommunity() {
    if (cachedCommunity) return Promise.resolve(cachedCommunity);
    return fetch('assets/community_data.json')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (data) { cachedCommunity = Array.isArray(data) ? data : []; return cachedCommunity; })
      .catch(function () { return []; });
  }

  function recordAnonymousStat(need, area, lang) {
    try {
      var key = 'naba_finder_stats';
      var stats = JSON.parse(localStorage.getItem(key) || '[]');
      stats.push({
        category: need,
        area: area,
        language: lang,
        month: new Date().toISOString().slice(0, 7)
      });
      if (stats.length > 500) stats = stats.slice(-500);
      localStorage.setItem(key, JSON.stringify(stats));
    } catch (_) {}
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function ensureModal() {
    var existing = document.getElementById('nabaFinderModal');
    if (existing) return existing;

    var overlay = document.createElement('div');
    overlay.id = 'nabaFinderModal';
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'finderTitle');
    overlay.hidden = true;

    overlay.innerHTML =
      '<div class="modal-box" style="max-width:560px;text-align:left;max-height:90vh;overflow-y:auto;">' +
        '<button class="modal-close" id="finderClose" aria-label="Close finder" type="button">&times;</button>' +
        '<p class="eyebrow" style="margin:0 0 4px;">Find Help in 60 Seconds</p>' +
        '<h2 id="finderTitle" style="margin:0 0 12px;font-size:1.35rem;">What support do you need?</h2>' +
        '<div id="finderBody"></div>' +
      '</div>';

    document.body.appendChild(overlay);
    overlay.querySelector('#finderClose').addEventListener('click', closeFinder);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeFinder(); });
    return overlay;
  }

  var state = { step: 1, need: '', area: '', lang: 'English', urgent: false };

  function renderStep() {
    var modal = ensureModal();
    var body = modal.querySelector('#finderBody');
    var title = modal.querySelector('#finderTitle');

    if (state.step === 1) {
      title.textContent = '1. What do you need help with?';
      body.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        NEEDS.map(function (n) {
          return '<button type="button" class="chip" data-f-need="' + n.id + '">' + esc(n.label) + '</button>';
        }).join('') + '</div>';
    } else if (state.step === 2) {
      title.textContent = '2. Which area are you in?';
      body.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        AREAS.map(function (a) {
          return '<button type="button" class="chip" data-f-area="' + esc(a) + '">' + esc(a) + '</button>';
        }).join('') + '</div>' +
        '<p style="margin-top:14px;"><button type="button" class="textlink" data-f-back="1" style="background:none;border:0;cursor:pointer;">&larr; Back</button></p>';
    } else if (state.step === 3) {
      title.textContent = '3. Preferred language';
      body.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        LANGS.map(function (l) {
          return '<button type="button" class="chip" data-f-lang="' + esc(l) + '">' + esc(l) + '</button>';
        }).join('') + '</div>' +
        '<p style="margin-top:14px;"><button type="button" class="textlink" data-f-back="2" style="background:none;border:0;cursor:pointer;">&larr; Back</button></p>';
    } else if (state.step === 4) {
      title.textContent = '4. How urgent is this?';
      body.innerHTML =
        '<div style="display:grid;gap:10px;">' +
          '<button type="button" class="btn btn--solid" style="justify-content:center;background:#b3261e;border-color:#b3261e;" data-f-urgent="1">Urgent — I need immediate help / safety support</button>' +
          '<button type="button" class="btn btn--gold" style="justify-content:center;" data-f-urgent="0">Standard — Show me trusted local services</button>' +
        '</div>' +
        '<p style="margin-top:14px;"><button type="button" class="textlink" data-f-back="3" style="background:none;border:0;cursor:pointer;">&larr; Back</button></p>';
    } else if (state.step === 5) {
      renderResults(title, body);
    }
  }

  async function renderResults(title, body) {
    recordAnonymousStat(state.need, state.area, state.lang);

    if (state.urgent) {
      title.textContent = 'Immediate Help & Safeguarding';
      body.innerHTML =
        '<div style="background:#fff3f2;border:2px solid #b3261e;border-radius:12px;padding:14px;margin-bottom:14px;">' +
          '<p style="margin:0 0 8px;font-weight:700;color:#b3261e;">If anyone is in immediate danger, call 999 now.</p>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
            '<a class="btn btn--solid" style="background:#b3261e;border-color:#b3261e;" href="tel:999">Call 999 (Emergency)</a>' +
            '<a class="btn btn--gold" href="tel:101">Call 101 (Police Non-Emergency)</a>' +
            '<a class="btn btn--gold" href="tel:111">Call 111 (NHS 24)</a>' +
            '<a class="btn" href="tel:08088005000">NSPCC 0808 800 5000</a>' +
          '</div>' +
        '</div>' +
        '<div style="background:#fff7ea;border:1px solid var(--hairline);border-radius:12px;padding:14px;margin-bottom:14px;">' +
          '<strong>NABA Safeguarding Contact</strong><br>' +
          '<span class="muted">Phone: <a href="tel:07990753498">07990 753498</a> · Email: <a href="mailto:admin@nabaorg.uk">admin@nabaorg.uk</a></span>' +
        '</div>' +
        '<button type="button" class="textlink" data-f-restart="1" style="background:none;border:0;cursor:pointer;">Start again</button>';
      return;
    }

    title.textContent = 'Recommended Services (' + esc(state.area) + ')';
    body.innerHTML = '<p class="muted">Finding best matches…</p>';

    var community = await loadCommunity();
    var matches = CORE_SERVICES.filter(function (s) {
      var catOk = s.cats.indexOf(state.need) !== -1 || state.need === 'other';
      var areaOk = state.area === 'Scotland-wide' || s.area === 'Scotland-wide' || s.area.toLowerCase() === state.area.toLowerCase();
      return catOk && areaOk;
    });

    if (matches.length < 3) {
      community.forEach(function (c) {
        if (matches.length >= 4) return;
        var text = ((c.title || '') + ' ' + (c.description || '') + ' ' + (c.categories || []).join(' ')).toLowerCase();
        var areaOk = state.area === 'Scotland-wide' || (c.location || '').toLowerCase().indexOf(state.area.toLowerCase()) !== -1 || (c.location || '').toLowerCase() === 'scotland';
        if (areaOk && (text.indexOf(state.need) !== -1 || state.need === 'other')) {
          matches.push({
            name: c.title,
            area: c.location || 'Scotland',
            phone: (c.phones && c.phones[0]) || '07990 753498',
            address: c.location || 'Scotland',
            desc: c.description || 'Community support service.'
          });
        }
      });
    }

    matches = matches.slice(0, 4);
    if (!matches.length) matches = CORE_SERVICES.slice(0, 2);

    var waText = encodeURIComponent('Hello NABA, I am looking for ' + state.need + ' support in ' + state.area + ' (preferred language: ' + state.lang + ').');
    body.innerHTML = matches.map(function (m) {
      var tel = String(m.phone || '07990 753498').replace(/\s+/g, '');
      var mapsUrl = 'https://www.google.com/maps/search/' + encodeURIComponent((m.name || '') + ' ' + (m.address || 'Scotland'));
      return '<div style="background:#fff;border:1px solid var(--hairline);border-radius:12px;padding:14px;margin-bottom:10px;">' +
        '<div style="font-weight:700;font-size:1rem;color:var(--ink);">' + esc(m.name) + '</div>' +
        '<div class="muted" style="font-size:.82rem;margin:2px 0 6px;">' + esc(m.address) + '</div>' +
        '<p style="font-size:.88rem;margin:0 0 10px;">' + esc(m.desc) + '</p>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
          '<a class="biz-btn biz-btn--primary" href="tel:' + esc(tel) + '">Call ' + esc(m.phone) + '</a>' +
          '<a class="biz-btn" href="https://wa.me/447990753498?text=' + waText + '" target="_blank" rel="noopener">WhatsApp</a>' +
          '<a class="biz-btn" href="' + mapsUrl + '" target="_blank" rel="noopener">Directions</a>' +
        '</div>' +
      '</div>';
    }).join('') +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">' +
      '<button type="button" class="textlink" data-f-restart="1" style="background:none;border:0;cursor:pointer;">Start again</button>' +
      '<a class="textlink" href="directory.html?q=' + encodeURIComponent(state.need) + '">Browse full directory &rarr;</a>' +
    '</div>';
  }

  function openFinder(presetNeed) {
    var modal = ensureModal();
    state = { step: presetNeed ? 2 : 1, need: presetNeed || '', area: '', lang: 'English', urgent: false };
    renderStep();
    modal.hidden = false;
    modal.removeAttribute('hidden');
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeFinder() {
    var modal = document.getElementById('nabaFinderModal');
    if (!modal) return;
    modal.hidden = true;
    modal.setAttribute('hidden', '');
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  document.addEventListener('click', function (e) {
    var helpBtn = e.target.closest('.help-now-btn, [data-open-finder]');
    if (helpBtn) {
      e.preventDefault();
      openFinder(helpBtn.dataset.need || '');
      return;
    }
    var nBtn = e.target.closest('[data-f-need]');
    if (nBtn) { state.need = nBtn.dataset.fNeed; state.step = 2; renderStep(); return; }
    var aBtn = e.target.closest('[data-f-area]');
    if (aBtn) { state.area = aBtn.dataset.fArea; state.step = 3; renderStep(); return; }
    var lBtn = e.target.closest('[data-f-lang]');
    if (lBtn) { state.lang = lBtn.dataset.fLang; state.step = 4; renderStep(); return; }
    var uBtn = e.target.closest('[data-f-urgent]');
    if (uBtn) { state.urgent = uBtn.dataset.fUrgent === '1'; state.step = 5; renderStep(); return; }
    var backBtn = e.target.closest('[data-f-back]');
    if (backBtn) { state.step = parseInt(backBtn.dataset.fBack, 10) || 1; renderStep(); return; }
    var restartBtn = e.target.closest('[data-f-restart]');
    if (restartBtn) { state = { step: 1, need: '', area: '', lang: 'English', urgent: false }; renderStep(); return; }
  });

  window.openNabaFinder = openFinder;
})();
