/* =====================================================================
   NABA — Shared Header & Footer Injector
   Injects consistent nav, social bar, and footer across all pages.
   Run BEFORE main.js to avoid flash of unstyled navigation.
   ===================================================================== */
(function () {

  /* ---- Social links (update when handles confirmed) ---- */
  var SOCIALS = {
    tiktok:    { url: 'https://www.tiktok.com/@nabacommunity', label: 'TikTok' },
    facebook:  { url: 'https://www.facebook.com/profile.php?id=61578371739909', label: 'Facebook' },
    instagram: { url: 'https://www.instagram.com/nabacommunity/', label: 'Instagram' },
    youtube:   { url: 'https://www.youtube.com/@nabacommunity', label: 'YouTube' }
  };

  var SOCIAL_ICONS = {
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.74a4.85 4.85 0 0 1-1.01-.05Z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>'
  };

  /* ---- Determine current page for nav active state ---- */
  function currentPage() {
    var path = window.location.pathname;
    var file = path.split('/').pop() || 'index.html';
    return file;
  }

  /* ---- URL normalizer: strip /index.html from URL bar ---- */
  try {
    if (typeof window !== 'undefined' && window.location.pathname.endsWith('/index.html')) {
      var cleanPath = window.location.pathname.replace(/\/index\.html$/, '/') + window.location.search + window.location.hash;
      window.history.replaceState(null, document.title, cleanPath);
    }
  } catch (_) {}

  function navLink(href, label, i18nKey, extra) {
    var page = currentPage();
    var isHome = (href === './' || href === 'index.html') && (page === 'index.html' || page === '' || page === '/');
    var isActive = isHome || page === href;
    var ariaCurrent = isActive ? ' aria-current="page"' : '';
    var dataI18n = i18nKey ? ' data-i18n="' + i18nKey + '"' : '';
    var cls = extra || '';
    return '<li' + (cls ? ' class="' + cls + '"' : '') + '>' +
      '<a href="' + href + '"' + ariaCurrent + dataI18n + '>' + label + '</a></li>';
  }

  /* ---- Build header pre-brand (socials only) ---- */
  function buildHeaderPreBrand() {
    var links = Object.keys(SOCIALS).map(function (key) {
      var s = SOCIALS[key];
      return '<a href="' + s.url + '" class="header-social-link header-social-link--' + key +
        '" aria-label="' + s.label + '" target="_blank" rel="noopener noreferrer">' +
        SOCIAL_ICONS[key] + '</a>';
    });
    return '<div class="header-pre-brand">' +
      '<div class="header-socials" aria-label="NABA on social media">' + links.join('') + '</div>' +
    '</div>';
  }

  /* ---- Top Ribbon / Ticker helpers ---- */
  var DEFAULT_TICKER = {
    enabled: true,
    items: [
      'Youth Hub is now live \u00b7 Mentorship applications open',
      'Edinburgh to Lagos Road Trip \u00b7 6 Nov 2027',
      '70+ Community Businesses Listed'
    ]
  };

  function getCachedTicker() {
    try {
      var raw = localStorage.getItem('naba_site_settings');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.ticker && Array.isArray(parsed.ticker.items)) {
          return parsed.ticker;
        }
      }
    } catch (_) {}
    return DEFAULT_TICKER;
  }

  function escTicker(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderTickerSpans(cfg) {
    var items = (cfg && Array.isArray(cfg.items) && cfg.items.length) ? cfg.items : DEFAULT_TICKER.items;
    var once = items.map(function (txt, idx) {
      var isDefault = cfg === DEFAULT_TICKER;
      var i18nAttr = isDefault ? ' data-i18n="ticker.' + (idx + 1) + '"' : '';
      return '<span' + i18nAttr + '>' + escTicker(txt) + '</span>';
    }).join('');
    return once + once;
  }

  function syncTickerFromSupabase() {
    if (!window.NABA_SUPABASE_ENABLED || !window.NABA_SUPABASE_URL || !window.NABA_SUPABASE_ANON_KEY) return;
    try {
      var url = window.NABA_SUPABASE_URL + '/rest/v1/site_settings?key=eq.ticker&select=value';
      fetch(url, {
        headers: {
          apikey: window.NABA_SUPABASE_ANON_KEY,
          Authorization: 'Bearer ' + window.NABA_SUPABASE_ANON_KEY
        }
      })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (rows) {
          if (!Array.isArray(rows) || !rows.length || !rows[0].value) return;
          var cfg = rows[0].value;
          try {
            var all = JSON.parse(localStorage.getItem('naba_site_settings') || '{}');
            all.ticker = cfg;
            localStorage.setItem('naba_site_settings', JSON.stringify(all));
          } catch (_) {}
          var wrap = document.querySelector('.site-header .ticker-wrap');
          var track = document.querySelector('.site-header .ticker');
          if (!wrap || !track) return;
          wrap.style.display = cfg.enabled === false ? 'none' : '';
          track.innerHTML = renderTickerSpans(cfg);
        })
        .catch(function () {});
    } catch (_) {}
  }

  /* ---- Build header HTML ---- */
  function buildHeader() {
    var page = currentPage();
    var tickerCfg = getCachedTicker();
    var tickerHidden = tickerCfg.enabled === false ? ' style="display:none;"' : '';

    var html =
      '<a class="skip-link" href="#main">Skip to main content</a>' +
      '<div class="progress-bar" id="progressBar"></div>' +
      '<header class="site-header">' +

      /* Ticker */
      '<div class="ticker-wrap" aria-live="off" aria-atomic="false"' + tickerHidden + '>' +
        '<div class="ticker">' +
          renderTickerSpans(tickerCfg) +
        '</div>' +
        '<button type="button" id="tickerPauseBtn" class="ticker-pause" aria-label="Pause announcements" title="Pause announcements">❚❚</button>' +
      '</div>' +

      /* Main nav */
      '<div class="wrap">' +
        '<nav class="nav" aria-label="Primary">' +
          buildHeaderPreBrand() +
          '<a class="brand" href="./" aria-label="NABA &middot; Home">' +
            '<span class="brand__badge">' +
              '<img src="assets/logo-light.png" alt="NABA logo" width="56" height="66">' +
            '</span>' +
            '<span class="brand__name">' +
              '<b>National African &amp;</b>' +
              '<span>Black Association</span>' +
            '</span>' +
          '</a>' +
          '<ul class="nav__links" id="nav-links">' +
            navLink('./', 'Home', 'nav.home') +

            /* Events dropdown (Events + Activities) */
            '<li class="has-dropdown">' +
              '<a href="events.html" aria-expanded="false" data-i18n="nav.events">Events</a>' +
              '<div class="dropdown" role="menu">' +
                '<a href="events.html" role="menuitem">All Events</a>' +
                '<a href="activities.html" role="menuitem">Activities</a>' +
              '</div>' +
            '</li>' +

            /* About dropdown */
            '<li class="has-dropdown">' +
              '<a href="about.html" aria-expanded="false" data-i18n="nav.about">About</a>' +
              '<div class="dropdown" role="menu">' +
                '<a href="about.html" role="menuitem">About NABA</a>' +
                '<a href="impact.html" role="menuitem">Our Impact</a>' +
                '<a href="legacy.html" role="menuitem">Legacy of Sheku Bayoh</a>' +
                '<a href="safeguarding.html" role="menuitem">Safeguarding</a>' +
                '<a href="accessibility.html" role="menuitem">Accessibility</a>' +
                '<a href="privacy.html" role="menuitem">Privacy Policy</a>' +
              '</div>' +
            '</li>' +

            /* Get Involved dropdown */
            '<li class="has-dropdown">' +
              '<a href="volunteer.html" aria-expanded="false" data-i18n="nav.involved">Get Involved</a>' +
              '<div class="dropdown" role="menu">' +
                '<a href="volunteer.html" role="menuitem">Volunteering &amp; Careers</a>' +
                '<a href="youth-hub.html" role="menuitem">Youth Hub</a>' +
                '<a href="news.html" role="menuitem">News &amp; Updates</a>' +
              '</div>' +
            '</li>' +

            /* Resources dropdown */
            '<li class="has-dropdown">' +
              '<a href="directory.html" aria-expanded="false" data-i18n="nav.resources">Resources</a>' +
              '<div class="dropdown" role="menu">' +
                '<a href="directory.html" role="menuitem">Community Directory</a>' +
                '<a href="cuisine.html" role="menuitem">Black Businesses in Scotland</a>' +
                '<a href="map.html" role="menuitem">Community Map</a>' +
                '<a href="embassy.html" role="menuitem">Embassies &amp; Consulates</a>' +
                '<a href="useful-information.html" role="menuitem">Useful Contacts</a>' +
                '<a href="gallery.html" role="menuitem">Photo Gallery</a>' +
              '</div>' +
            '</li>' +

            navLink('contact.html', 'Contact', 'nav.contact') +
          '</ul>' +
          '<div class="nav__actions">' +
            '<button class="icon-btn" id="searchBtn" aria-label="Search the site" type="button">' +
              '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="5.5"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>' +
            '</button>' +
            '<button class="icon-btn" id="langBtn" aria-label="Change language" type="button" data-lang="en">' +
              '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3c-2.8 3 -4.3 6 -4.3 9s1.5 6 4.3 9c2.8-3 4.3-6 4.3-9s-1.5-6-4.3-9z"/></svg>' +
            '</button>' +
            '<a class="icon-btn" href="login.html" id="accountBtn" aria-label="My account">' +
              '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>' +
            '</a>' +
            '<button class="nav__toggle" id="menuBtn" aria-label="Open menu" aria-expanded="false" aria-controls="nav-links" type="button">' +
              '<span></span>' +
            '</button>' +
          '</div>' +
        '</nav>' +
      '</div>' +
      '</header>' +

      /* Language modal */
      '<div id="langModal" class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="langModalTitle" hidden>' +
        '<div class="modal-box">' +
          '<button class="modal-close" id="langModalClose" aria-label="Close language picker" type="button">&times;</button>' +
          '<h2 id="langModalTitle" data-i18n="lang.choose">Choose Language</h2>' +
          '<div class="lang-grid">' +
            '<button class="lang-option" data-lang="en" type="button"><span class="lang-flag">🇬🇧</span> <span>English</span></button>' +
            '<button class="lang-option" data-lang="fr" type="button"><span class="lang-flag">🇫🇷</span> <span>Français</span></button>' +
            '<button class="lang-option" data-lang="es" type="button"><span class="lang-flag">🇪🇸</span> <span>Español</span></button>' +
            '<button class="lang-option" data-lang="ar" type="button"><span class="lang-flag">🇸🇦</span> <span>العربية</span></button>' +
            '<button class="lang-option" data-lang="pt" type="button"><span class="lang-flag">🇵🇹</span> <span>Português</span></button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* Search overlay */
      '<div id="searchOverlay" class="search-overlay" hidden>' +
        '<button class="search-close" id="searchClose" aria-label="Close search" type="button">&times;</button>' +
        '<form class="search-form" id="searchForm" role="search">' +
          '<label for="searchInput" class="sr-only">Search NABA</label>' +
          '<input type="search" id="searchInput" placeholder="Search events, news, services…" autocomplete="off">' +
          '<button type="submit" aria-label="Submit search">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
              '<circle cx="11" cy="11" r="5.5"/><path d="M16 16L21 21" stroke-linecap="round"/>' +
            '</svg>' +
          '</button>' +
        '</form>' +
        '<div id="searchResults" class="search-results"></div>' +
      '</div>' +

      /* Toast notification */
      '<div id="toast" role="status" aria-live="polite" aria-atomic="true"></div>' +

      /* Chat assistant launcher */
      '<button class="assistant-fab" id="assistantLauncher" aria-label="Open chat assistant" type="button">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M6 18.5 3 21V6.8A2.8 2.8 0 0 1 5.8 4h12.4A2.8 2.8 0 0 1 21 6.8v7.4A2.8 2.8 0 0 1 18.2 17H6Z" ' +
            'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
          '<path d="M8 9h8M8 12h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
        '</svg>' +
      '</button>' +

      /* Chat assistant panel */
      '<div class="assistant-panel" id="assistantPanel" role="dialog" aria-labelledby="assistantTitle" aria-modal="false" hidden>' +
        '<div class="asst-header">' +
          '<span id="assistantTitle">NABA Assistant</span>' +
          '<button class="asst-close" id="assistantClose" aria-label="Close assistant" type="button">&times;</button>' +
        '</div>' +
        '<div class="asst-messages" id="assistantMessages"></div>' +
        '<div class="asst-quick" id="assistantQuick"></div>' +
        '<form class="asst-form" id="assistantForm">' +
          '<input type="text" id="assistantInput" placeholder="Ask a question…" autocomplete="off">' +
          '<button type="submit" aria-label="Send">&#9654;</button>' +
        '</form>' +
      '</div>';

    return html;
  }

  /* ---- Build footer HTML ---- */
  function buildFooter() {
    return '<footer class="site-footer">' +
      '<div class="wrap">' +

        /* Newsletter */
        '<div class="newsletter">' +
          '<h4 data-i18n="footer.newsletter">Stay in the loop</h4>' +
          '<p data-i18n="footer.newsletter.sub">Cultural weeks, town halls, and road trip updates straight to your inbox.</p>' +
          '<form data-form data-collection="newsletterSignups">' +
            '<input type="email" name="email" required placeholder="you@email.com" data-i18n-ph="footer.newsletter.ph">' +
            '<button type="submit" data-i18n="footer.newsletter.btn">Join</button>' +
          '</form>' +
          '<div class="success-msg">Subscribed &middot; welcome to NABA.</div>' +
        '</div>' +

        '<div class="footer-top">' +
          /* Brand col */
          '<div>' +
            '<div class="footer-brand">' +
              '<img src="assets/logo-dark.png" alt="NABA logo" width="110" height="92" ' +
                'onerror="this.src=\'assets/logo-light.png\'">' +
              '<b>National African &amp;<br>Black Association</b>' +
            '</div>' +
            '<p class="footer-tagline" data-i18n="footer.tagline">' +
              'Our community is our strength &middot; connecting African and Black communities across Scotland to trusted services, culture, and each other.' +
            '</p>' +
            /* Social row in footer */
            '<div class="social-row">' +
              '<a href="' + SOCIALS.tiktok.url + '" aria-label="TikTok" target="_blank" rel="noopener noreferrer">' + SOCIAL_ICONS.tiktok + '</a>' +
              '<a href="' + SOCIALS.facebook.url + '" aria-label="Facebook" target="_blank" rel="noopener noreferrer">' + SOCIAL_ICONS.facebook + '</a>' +
              '<a href="' + SOCIALS.instagram.url + '" aria-label="Instagram" target="_blank" rel="noopener noreferrer">' + SOCIAL_ICONS.instagram + '</a>' +
              '<a href="' + SOCIALS.youtube.url + '" aria-label="YouTube" target="_blank" rel="noopener noreferrer">' + SOCIAL_ICONS.youtube + '</a>' +
            '</div>' +
          '</div>' +

          /* Explore col */
          '<div class="footer-col">' +
            '<h4 data-i18n="footer.explore">Explore</h4>' +
            '<ul>' +
              '<li><a href="about.html">About Us</a></li>' +
              '<li><a href="directory.html">Community</a></li>' +
              '<li><a href="events.html">Events</a></li>' +
              '<li><a href="news.html">News</a></li>' +
              '<li><a href="gallery.html">Gallery</a></li>' +
              '<li><a href="youth-hub.html">Youth Hub</a></li>' +
              '<li><a href="impact.html">Impact Tree</a></li>' +
            '</ul>' +
          '</div>' +

          /* Offices col */
          '<div class="footer-col">' +
            '<h4 data-i18n="footer.offices">Offices</h4>' +
            '<address><b>Glasgow</b><br>Parkhead Schoolhouse, 135 Westmuir St<br>Glasgow, G31 5EX</address>' +
            '<address style="margin-top:14px;"><b>Edinburgh</b><br>Gyleview House, 3 Redheughs Rigg<br>Edinburgh, EH12 9DQ</address>' +
            '<address style="margin-top:14px;"><b>Glasgow Correspondence</b><br>Clyde Offices, 2nd Floor<br>48 West George St, Glasgow, G2 1BP</address>' +
          '</div>' +

          /* Connect col */
          '<div class="footer-col">' +
            '<h4 data-i18n="footer.connect">Connect</h4>' +
            '<ul>' +
              '<li><a href="volunteer.html">Get Involved</a></li>' +
              '<li><a href="volunteer.html#careers">Careers &amp; Vacancies</a></li>' +
              '<li><a href="cuisine.html">Black Businesses in Scotland</a></li>' +
              '<li><a href="contact.html">Contact us</a></li>' +
              '<li><a href="tel:07990753498">07990 753 498</a></li>' +
              '<li><a href="mailto:admin@nabaorg.uk">admin@nabaorg.uk</a></li>' +
            '</ul>' +
          '</div>' +
        '</div>' + /* end footer-top */

        '<div class="footer-bar">' +
          '<span>&copy; <span id="year"></span> <span data-i18n="footer.copyright">National African &amp; Black Association.</span></span>' +
          '<ul>' +
            '<li><a href="privacy.html" data-i18n="footer.privacy">Privacy</a></li>' +
            '<li><a href="accessibility.html" data-i18n="footer.accessibility">Accessibility</a></li>' +
            '<li><a href="safeguarding.html" data-i18n="footer.safeguarding">Safeguarding</a></li>' +
            '<li><a href="admin.html" data-i18n="footer.stafflogin">Staff Login</a></li>' +
          '</ul>' +
          '<span style="display:block;opacity:.8;margin-top:8px;" data-i18n="footer.credit">Web design by Kaabu Technologies</span>' +
        '</div>' +

      '</div>' + /* end wrap */
      '</footer>';
  }

  /* ---- Inject on DOMContentLoaded or immediately if ready ---- */
  function initLayout() {
    /* Use one generated header on every public and admin page. */
    var oldSkip = document.querySelector('.skip-link');
    if (oldSkip) oldSkip.remove();
    var oldPb = document.querySelector('.progress-bar');
    if (oldPb) oldPb.remove();
    var oldHeader = document.querySelector('.site-header');
    if (oldHeader) oldHeader.remove();
    document.body.insertAdjacentHTML('afterbegin', buildHeader());
    syncTickerFromSupabase();

    /* Ticker pause/resume control for accessibility */
    var pauseBtn = document.getElementById('tickerPauseBtn');
    var tickerEl = document.querySelector('.site-header .ticker');
    if (pauseBtn && tickerEl) {
      pauseBtn.addEventListener('click', function () {
        var paused = tickerEl.style.animationPlayState === 'paused';
        tickerEl.style.animationPlayState = paused ? 'running' : 'paused';
        pauseBtn.textContent = paused ? '❚❚' : '▶';
        pauseBtn.setAttribute('aria-label', paused ? 'Pause announcements' : 'Resume announcements');
      });
    }

    /* Ensure Accessibility Toolbar exists on every page */
    if (!document.querySelector('.a11y-toolbar')) {
      document.body.insertAdjacentHTML('beforeend',
        '<div class="a11y-toolbar" aria-label="Accessibility controls">' +
          '<button id="a11yContrast" aria-label="Toggle high contrast" title="High contrast" type="button"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18V3z" fill="currentColor"/></svg></button>' +
          '<button id="a11yMinus" aria-label="Decrease text size" title="Smaller text" type="button">A−</button>' +
          '<button id="a11yPlus" aria-label="Increase text size" title="Larger text" type="button">A+</button>' +
        '</div>'
      );
    }

    /* Ensure floating Get Help Now button exists on every page */
    if (!document.querySelector('.help-now-btn')) {
      document.body.insertAdjacentHTML('beforeend',
        '<a class="help-now-btn" href="contact.html" aria-label="Get help now" data-open-finder>' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>' +
          'Get Help Now' +
        '</a>'
      );
    }

    /* Inject Sticky Mobile Bottom Bar & Guided Finder script */
    if (!document.querySelector('.mobile-bottom-bar')) {
      document.body.insertAdjacentHTML('beforeend',
        '<nav class="mobile-bottom-bar" aria-label="Quick actions">' +
          '<button type="button" data-open-finder>Find Help</button>' +
          '<a href="tel:07990753498">Call NABA</a>' +
          '<a href="events.html">Events</a>' +
        '</nav>'
      );
    }
    if (!document.querySelector('script[src*="finder.js"]')) {
      var fs = document.createElement('script');
      fs.src = 'js/finder.js';
      document.body.appendChild(fs);
    }

    /* Use one generated footer on every public and admin page. */
    var oldFooter = document.querySelector('.site-footer');
    if (oldFooter) oldFooter.remove();
    document.body.insertAdjacentHTML('beforeend', buildFooter());

    /* Footer year */
    var yr = document.getElementById('year');
    if (yr) yr.textContent = new Date().getFullYear();

    document.documentElement.classList.add('layout-ready');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      initLayout();
      updateHeaderHeight();
    });
  } else {
    initLayout();
    updateHeaderHeight();
  }

  function updateHeaderHeight() {
    var header = document.querySelector('.site-header');
    if (header) {
      var h = header.offsetHeight;
      document.documentElement.style.setProperty('--header-h', h + 'px');
    }
  }
  window.addEventListener('resize', function() {
    updateHeaderHeight();
  }, { passive: true });

  function patchExistingHeader() {
    /* Replace old logo src */
    document.querySelectorAll('img[src*="new-naba-logo"], img[src*="crest.png"], img[src*="naba-brand-mark"]').forEach(function (img) {
      var w = img.width || 68;
      if (w > 100) {
        img.src = 'assets/logo-light.png';
      } else {
        img.src = 'assets/logo-light.png';
      }
    });

    /* Remove any old social-topbar from the DOM */
    document.querySelectorAll('.social-topbar').forEach(function (el) {
      el.remove();
    });

    /* Inject header-pre-brand before brand if not already present */
    var nav = document.querySelector('.site-header .nav');
    var brand = nav ? nav.querySelector('.brand') : null;
    if (nav && brand && !nav.querySelector('.header-pre-brand')) {
      brand.insertAdjacentHTML('beforebegin', buildHeaderPreBrand());
    }
    if (brand) {
      brand.setAttribute('href', './');
      brand.setAttribute('aria-label', 'NABA \u00B7 Home');
    }
    var homeLink = document.querySelector('.nav__links a[href="index.html"]');
    if (homeLink) homeLink.setAttribute('href', './');

    /* Remove conflicting static langBackdrop if present to avoid dual-modal screen takeover */
    var oldBackdrop = document.getElementById('langBackdrop');
    if (oldBackdrop) {
      oldBackdrop.remove();
    }

    /* Add modal and overlays if missing */
    if (!document.getElementById('langModal')) {
      document.body.insertAdjacentHTML('beforeend',
        '<div id="langModal" class="modal-overlay" role="dialog" aria-modal="true" ' +
          'aria-labelledby="langModalTitle" hidden>' +
          '<div class="modal-box">' +
            '<button class="modal-close" id="langModalClose" aria-label="Close" type="button">&times;</button>' +
            '<h2 id="langModalTitle" data-i18n="lang.choose">Choose Language</h2>' +
            '<div class="lang-grid">' +
              '<button class="lang-option" data-lang="en" type="button"><span class="lang-flag">🇬🇧</span> <span>English</span></button>' +
              '<button class="lang-option" data-lang="fr" type="button"><span class="lang-flag">🇫🇷</span> <span>Français</span></button>' +
              '<button class="lang-option" data-lang="es" type="button"><span class="lang-flag">🇪🇸</span> <span>Español</span></button>' +
              '<button class="lang-option" data-lang="ar" type="button"><span class="lang-flag">🇸🇦</span> <span>العربية</span></button>' +
              '<button class="lang-option" data-lang="pt" type="button"><span class="lang-flag">🇵🇹</span> <span>Português</span></button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    if (!document.getElementById('toast')) {
      document.body.insertAdjacentHTML('beforeend',
        '<div id="toast" role="status" aria-live="polite" aria-atomic="true"></div>');
    }

    if (!document.getElementById('searchOverlay')) {
      document.body.insertAdjacentHTML('beforeend',
        '<div id="searchOverlay" class="search-overlay" hidden>' +
          '<button class="search-close" id="searchClose" aria-label="Close search" type="button">&times;</button>' +
          '<form class="search-form" id="searchForm" role="search">' +
            '<label for="searchInput" class="sr-only">Search NABA</label>' +
            '<input type="search" id="searchInput" placeholder="Search events, news, services…" autocomplete="off">' +
            '<button type="submit" aria-label="Submit search">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
                '<circle cx="11" cy="11" r="5.5"/><path d="M16 16L21 21" stroke-linecap="round"/>' +
              '</svg>' +
            '</button>' +
          '</form>' +
          '<div id="searchResults" class="search-results"></div>' +
        '</div>'
      );
    }

    if (!document.getElementById('assistantLauncher')) {
      document.body.insertAdjacentHTML('beforeend',
        '<button class="assistant-fab" id="assistantLauncher" aria-label="Open chat assistant" type="button">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
            '<path d="M6 18.5 3 21V6.8A2.8 2.8 0 0 1 5.8 4h12.4A2.8 2.8 0 0 1 21 6.8v7.4A2.8 2.8 0 0 1 18.2 17H6Z" ' +
              'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
            '<path d="M8 9h8M8 12h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
          '</svg>' +
        '</button>' +
        '<div class="assistant-panel" id="assistantPanel" role="dialog" aria-labelledby="assistantTitle" aria-modal="false" hidden>' +
          '<div class="asst-header">' +
            '<span id="assistantTitle">NABA Assistant</span>' +
            '<button class="asst-close" id="assistantClose" aria-label="Close assistant" type="button">&times;</button>' +
          '</div>' +
          '<div class="asst-messages" id="assistantMessages"></div>' +
          '<div class="asst-quick" id="assistantQuick"></div>' +
          '<form class="asst-form" id="assistantForm">' +
            '<input type="text" id="assistantInput" placeholder="Ask a question…" autocomplete="off">' +
            '<button type="submit" aria-label="Send">&#9654;</button>' +
          '</form>' +
        '</div>'
      );
    }
  }

  function patchExistingFooter() {
    /* Keep one concise involvement label across every static footer */
    document.querySelectorAll('.footer-col a').forEach(function (link) {
      if (link.getAttribute('href') === 'volunteer.html' && /Volunteering|Partnership/i.test(link.textContent)) {
        link.textContent = 'Get Involved';
      }
    });

    /* Replace old logo in footer */
    document.querySelectorAll('.footer-brand img, .site-footer img[src*="new-naba-logo"]').forEach(function (img) {
      img.src = 'assets/logo-dark.png';
    });

    /* Replace generic social links with real ones */
    var socialRow = document.querySelector('.social-row');
    if (socialRow) {
      socialRow.innerHTML =
        '<a href="' + SOCIALS.tiktok.url + '" aria-label="TikTok" target="_blank" rel="noopener noreferrer">' + SOCIAL_ICONS.tiktok + '</a>' +
        '<a href="' + SOCIALS.facebook.url + '" aria-label="Facebook" target="_blank" rel="noopener noreferrer">' + SOCIAL_ICONS.facebook + '</a>' +
        '<a href="' + SOCIALS.instagram.url + '" aria-label="Instagram" target="_blank" rel="noopener noreferrer">' + SOCIAL_ICONS.instagram + '</a>' +
        '<a href="' + SOCIALS.youtube.url + '" aria-label="YouTube" target="_blank" rel="noopener noreferrer">' + SOCIAL_ICONS.youtube + '</a>';
    }
  }

})();
