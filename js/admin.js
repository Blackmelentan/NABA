import "./cms.js";

const root = document.getElementById('adminRoot');

function waitForCMS(){
  return new Promise(function(resolve, reject){
    var startedAt = Date.now();
    (function check(){
      if (window.nabaCMS) return resolve(window.nabaCMS);
      if (Date.now() - startedAt >= 10000) return reject(new Error('The admin CMS did not load.'));
      setTimeout(check, 30);
    })();
  });
}

function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

function showSetup(){
  root.innerHTML = '';
  root.appendChild(document.getElementById('tpl-setup').content.cloneNode(true));
}

function showLogin(cms){
  root.innerHTML = '';
  root.appendChild(document.getElementById('tpl-login').content.cloneNode(true));
  var form = document.getElementById('loginForm');
  var magicBtn = document.getElementById('magicLinkBtn');
  var errEl = document.getElementById('loginError');
  var okEl = document.getElementById('loginSuccess');

  form.addEventListener('submit', async function(e){
    e.preventDefault();
    var email = document.getElementById('loginEmail').value.trim();
    var pw = document.getElementById('loginPassword').value;
    if (okEl) { okEl.classList.remove('show'); okEl.textContent = ''; }
    if (!pw) {
      errEl.textContent = 'Enter your password, or click "Email me a Magic Sign-In Link".';
      return;
    }
    errEl.textContent = 'Signing in…';
    var res = await cms.login(email, pw);
    if (res.ok) {
      if (!cms.isLive()) showDashboard(cms, { email: email });
      return;
    }
    errEl.textContent = res.message;
  });

  if (magicBtn) {
    magicBtn.addEventListener('click', async function(){
      var email = document.getElementById('loginEmail').value.trim();
      errEl.textContent = '';
      if (okEl) { okEl.classList.remove('show'); okEl.textContent = ''; }
      if (!email) {
        errEl.textContent = 'Enter your staff email address first.';
        return;
      }
      magicBtn.disabled = true;
      var res = await cms.sendMagicLink(email, 'admin.html');
      magicBtn.disabled = false;
      if (res.ok && okEl) {
        okEl.textContent = res.message;
        okEl.classList.add('show');
      } else {
        errEl.textContent = res.message || 'Could not send magic link.';
      }
    });
  }
}

function setTabCount(name, count){
  var el = document.querySelector('.tab-count[data-count-for="' + name + '"]');
  if (el) el.textContent = '(' + count + ')';
}

async function showDashboard(cms, user){
  root.innerHTML = '';
  root.appendChild(document.getElementById('tpl-dashboard').content.cloneNode(true));
  document.getElementById('whoami').textContent = '— ' + (user.email || '');
  document.getElementById('logoutBtn').addEventListener('click', function(){ cms.logout(); location.reload(); });

  /* Supabase connection status badge */
  var badge = document.getElementById('dbStatusBadge');
  var isLive = !!(cms.isLive && cms.isLive());
  if (badge) {
    if (isLive) {
      badge.textContent = '● Live (Supabase)';
      badge.style.background = '#e8f5e9';
      badge.style.color = '#2e7d32';
    } else {
      badge.textContent = '◎ Local Mode';
      badge.style.background = '#fff3e0';
      badge.style.color = '#e65100';
      if (cms.seedLocalDefaults) await cms.seedLocalDefaults();
    }
  }

  var syncBtn = document.getElementById('syncSiteDataBtn');
  var syncBanner = document.getElementById('syncStatusBanner');
  if (syncBtn && cms.syncSiteDataToSupabase) {
    syncBtn.addEventListener('click', async function(){
      syncBtn.disabled = true;
      syncBtn.textContent = 'Syncing…';
      var res = await cms.syncSiteDataToSupabase();
      syncBtn.disabled = false;
      syncBtn.textContent = 'Sync Site Data';
      if (syncBanner) {
        syncBanner.style.display = 'block';
        syncBanner.textContent = res.message;
      }
      if (res.ok && res.added > 0) {
        showDashboard(cms, user);
      }
    });
  }

  document.getElementById('adminTabs').addEventListener('click', function(e){
    var btn = e.target.closest('.admin-tab');
    if (!btn) return;
    document.querySelectorAll('.admin-tab').forEach(function(b){ b.classList.remove('active'); });
    btn.classList.add('active');
    var panel = btn.dataset.panel;
    document.querySelectorAll('.admin-panel').forEach(function(p){ p.classList.toggle('active', p.dataset.panel === panel); });
  });

  wireCollection(cms, 'events', renderEventRow, buildEventForm, function(items){
    if (isLive && items.length === 0 && syncBanner) {
      syncBanner.style.display = 'block';
      syncBanner.innerHTML = 'Your live Supabase database currently has 0 events. Click <strong>Sync Site Data</strong> above to import all verified events, directory businesses, news, gallery photos, and Youth Hub resources.';
    }
  });
  wireCollection(cms, 'news', renderNewsRow, buildNewsForm);
  wireCollection(cms, 'gallery', renderGalleryRow, buildGalleryForm);
  wireCollection(cms, 'members', renderMemberRow, buildMemberForm);
  wireCollection(cms, 'youthHub', renderYouthHubRow, buildYouthHubForm);
  wireReadOnly(cms, 'volunteerApplications', renderVolunteerRow);
  wireReadOnly(cms, 'partnerEnquiries', renderPartnerRow);
  wireReadOnly(cms, 'contactMessages', renderContactRow);
  wireNewsletter(cms);
  wireTopRibbon(cms);
}

/* ---------------- Add-form builders (data collected from the form) ---------------- */
function buildEventForm(fd){
  return {
    data: {
      title: fd.get('title'),
      date: fd.get('date'),
      end_date: fd.get('end_date'),
      location: fd.get('location'),
      category: fd.get('category'),
      description: fd.get('description'),
      link: fd.get('link'),
      status: fd.get('status')
    },
    file: null
  };
}
function buildNewsForm(fd){
  return {
    data: {
      tag: fd.get('tag'),
      title: fd.get('title'),
      excerpt: fd.get('excerpt'),
      body: fd.get('body'),
      status: fd.get('status')
    },
    file: fd.get('image') && fd.get('image').size ? fd.get('image') : null
  };
}
function buildGalleryForm(fd){
  return {
    data: {
      caption: fd.get('caption'),
      category: fd.get('category'),
      status: fd.get('status')
    },
    file: fd.get('image') && fd.get('image').size ? fd.get('image') : null
  };
}
function buildMemberForm(fd){
  return {
    data: {
      name: fd.get('name'),
      category: fd.get('category'),
      location: fd.get('location'),
      phone: fd.get('phone'),
      email: fd.get('email'),
      website: fd.get('website'),
      description: fd.get('description'),
      status: fd.get('status')
    },
    file: fd.get('image') && fd.get('image').size ? fd.get('image') : null
  };
}
function buildYouthHubForm(fd){
  return {
    data: {
      title: fd.get('title'),
      category: fd.get('category'),
      eligibility: fd.get('eligibility'),
      deadline: fd.get('deadline'),
      description: fd.get('description'),
      link: fd.get('link'),
      status: fd.get('status')
    },
    file: null
  };
}

/* ---------------- Row renderers (editable collections) ---------------- */
function renderEventRow(item){
  return '<div class="body"><h4>'+esc(item.title)+'</h4><p>'+esc(item.description||'')+'</p>' +
    '<div class="meta">'+esc(item.date||'')+(item.location?' · '+esc(item.location):'')+(item.category?' · <span class="status-pill">'+esc(item.category)+'</span>':'')+'</div></div>';
}
function renderNewsRow(item){
  var img = item.image_url || item.imageUrl;
  return (img ? '<img src="'+esc(img)+'" alt="">' : '') +
    '<div class="body"><h4>'+esc(item.title)+'</h4><p>'+esc(item.excerpt || item.body || '')+'</p><div class="meta">'+(item.tag ? '<span class="status-pill">'+esc(item.tag)+'</span>' : '')+'</div></div>';
}
function renderGalleryRow(item){
  var img = item.image_url || item.imageUrl;
  return (img ? '<img src="'+esc(img)+'" alt="">' : '') +
    '<div class="body"><h4>'+esc(item.caption||'Untitled')+'</h4>'+(item.category?'<div class="meta"><span class="status-pill">'+esc(item.category)+'</span></div>':'')+'</div>';
}
function renderMemberRow(item){
  var img = item.image_url || item.imageUrl;
  return (img ? '<img src="'+esc(img)+'" alt="">' : '') +
    '<div class="body"><h4>'+esc(item.name)+' <span class="status-pill">'+esc(item.category||'Business')+'</span></h4>' +
    '<p>'+esc(item.description||'')+'</p>' +
    '<div class="meta">'+(item.location ? esc(item.location)+' · ' : '')+(item.email ? esc(item.email)+' · ' : '')+(item.phone ? esc(item.phone) : '')+'</div></div>';
}
function renderYouthHubRow(item){
  return '<div class="body"><h4>'+esc(item.title)+' <span class="status-pill">'+esc(item.category||'Opportunity')+'</span></h4>' +
    '<p>'+esc(item.description||'')+'</p>' +
    '<div class="meta">'+(item.eligibility ? 'For: '+esc(item.eligibility)+' · ' : '')+(item.deadline ? 'Deadline: '+esc(item.deadline) : '')+'</div></div>';
}

/* ---------------- Read-only submission renderers ---------------- */
function renderVolunteerRow(item){
  return '<div class="body"><h4>'+esc(item.name||'Unnamed')+' <span class="status-pill '+esc(item.status)+'">'+esc(item.status||'new')+'</span></h4>' +
    '<p>'+esc(item.email||'')+(item.phone?' · '+esc(item.phone):'')+' · <b>Interest:</b> '+esc(item.interest||'')+'</p><p><b>Availability:</b> '+esc(item.availability||'')+'</p></div>';
}
function renderPartnerRow(item){
  return '<div class="body"><h4>'+esc(item.company||item.name||'Unnamed')+' <span class="status-pill '+esc(item.status)+'">'+esc(item.status||'new')+'</span></h4>' +
    '<p>'+esc(item.email||'')+(item.phone?' · '+esc(item.phone):'')+'</p><p>'+esc(item.message||'')+'</p></div>';
}
function renderContactRow(item){
  return '<div class="body"><h4>'+esc(item.name||'Unnamed')+' <span class="status-pill '+esc(item.status)+'">'+esc(item.status||'new')+'</span></h4>' +
    '<p>'+esc(item.email||'')+(item.phone?' · '+esc(item.phone):'')+'</p><p><b>'+esc(item.subject||'')+'</b>: '+esc(item.message||'')+'</p></div>';
}
function renderNewsletterRow(item){
  var dateStr = item.created_at ? new Date(item.created_at).toLocaleDateString() : '';
  return '<div class="body"><h4>'+esc(item.email||'Unnamed')+'</h4><div class="meta">'+esc(dateStr)+'</div></div>';
}

/* ---------------- Wiring helpers ---------------- */
function wireCollection(cms, name, rowFn, formFn, onData){
  var listEl = document.querySelector('.admin-list[data-list="'+name+'"]');
  var form = document.querySelector('form[data-add="'+name+'"]');
  if (!listEl) return;
  var editingId = null;
  var submitBtn = form && form.querySelector('[type="submit"]');
  var titleEl = form && form.querySelector('h3');
  var defaultSubmitText = submitBtn ? submitBtn.textContent : '';
  var defaultTitle = titleEl ? titleEl.textContent : '';
  var imageInput = form && form.querySelector('input[type="file"]');
  var imageRequired = imageInput ? imageInput.required : false;
  var cancelBtn = null;
  if (form) {
    cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn--gold';
    cancelBtn.textContent = 'Cancel edit';
    cancelBtn.hidden = true;
    form.appendChild(cancelBtn);
  }

  cms.listItems(name, function(items){
    setTabCount(name, items.length);
    if (onData) onData(items);
    listEl.innerHTML = items.length ? '' : '<p class="admin-empty">Nothing here yet.</p>';
    items.forEach(function(item){
      var row = document.createElement('div');
      row.className = 'admin-row';
      row.innerHTML = rowFn(item) +
        '<div class="actions"><button type="button" data-edit>Edit</button>' +
        '<button type="button" data-del class="danger">Delete</button></div>';
      row.querySelector('[data-edit]').addEventListener('click', function(){
        if (!form) return;
        editingId = item.id;
        Array.prototype.forEach.call(form.elements, function(field){
          if (!field.name || field.type === 'file') return;
          if (Object.prototype.hasOwnProperty.call(item, field.name)) field.value = item[field.name] == null ? '' : item[field.name];
        });
        if (imageInput) imageInput.required = false;
        if (submitBtn) submitBtn.textContent = 'Save changes';
        if (titleEl) titleEl.textContent = 'Edit item';
        cancelBtn.hidden = false;
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      row.querySelector('[data-del]').addEventListener('click', async function(){
        if (!confirm('Delete this item?')) return;
        var result = await cms.deleteItem(name, item.id);
        if (!result.ok) window.nabaToast ? window.nabaToast(result.message) : alert(result.message);
      });
      listEl.appendChild(row);
    });
  });

  if (form){
    cancelBtn.addEventListener('click', function(){
      editingId = null;
      form.reset();
      if (imageInput) imageInput.required = imageRequired;
      if (submitBtn) submitBtn.textContent = defaultSubmitText;
      if (titleEl) titleEl.textContent = defaultTitle;
      cancelBtn.hidden = true;
      var msgEl = form.querySelector('[data-msg]');
      msgEl.className = 'admin-msg';
      msgEl.textContent = '';
    });
    form.addEventListener('submit', async function(e){
      e.preventDefault();
      var msgEl = form.querySelector('[data-msg]');
      msgEl.className = 'admin-msg'; msgEl.textContent = editingId ? 'Saving…' : 'Publishing…';
      var fd = new FormData(form);
      var built = formFn(fd);
      var res = editingId
        ? await cms.updateItem(name, editingId, built.data, built.file)
        : await cms.addItem(name, built.data, built.file);
      if (res.ok){
        msgEl.className = 'admin-msg ok';
        msgEl.textContent = editingId ? 'Changes saved.' : 'Published.';
        editingId = null;
        form.reset();
        if (imageInput) imageInput.required = imageRequired;
        if (submitBtn) submitBtn.textContent = defaultSubmitText;
        if (titleEl) titleEl.textContent = defaultTitle;
        cancelBtn.hidden = true;
      }
      else { msgEl.className = 'admin-msg err'; msgEl.textContent = res.message; }
    });
  }
}

function wireReadOnly(cms, name, rowFn){
  var listEl = document.querySelector('.admin-list[data-list="'+name+'"]');
  if (!listEl) return;
  cms.listItems(name, function(items){
    setTabCount(name, items.length);
    listEl.innerHTML = items.length ? '' : '<p class="admin-empty">No submissions yet.</p>';
    items.forEach(function(item){
      var row = document.createElement('div');
      row.className = 'admin-row';
      row.innerHTML = rowFn(item) + '<div class="actions">' +
        (item.status !== 'reviewed' ? '<button type="button" data-review>Mark reviewed</button>' : '') +
        (item.status !== 'approved' && name === 'volunteerApplications' ? '<button type="button" data-approve style="color:#1a7a34;">Approve</button>' : '') +
        '<button type="button" data-del class="danger">Delete</button></div>';
      var reviewBtn = row.querySelector('[data-review]');
      if (reviewBtn) reviewBtn.addEventListener('click', async function(){
        var result = await cms.updateItem(name, item.id, { status: 'reviewed' });
        if (!result.ok) window.nabaToast ? window.nabaToast(result.message) : alert(result.message);
      });
      var approveBtn = row.querySelector('[data-approve]');
      if (approveBtn) approveBtn.addEventListener('click', async function(){
        var result = await cms.updateItem(name, item.id, { status: 'approved' });
        if (!result.ok) window.nabaToast ? window.nabaToast(result.message) : alert(result.message);
      });
      row.querySelector('[data-del]').addEventListener('click', async function(){
        if (!confirm('Delete this submission?')) return;
        var result = await cms.deleteItem(name, item.id);
        if (!result.ok) window.nabaToast ? window.nabaToast(result.message) : alert(result.message);
      });
      listEl.appendChild(row);
    });
  });
}

function wireNewsletter(cms){
  var listEl = document.querySelector('.admin-list[data-list="newsletterSignups"]');
  var exportBtn = document.getElementById('exportNewsletterBtn');
  var subscribers = [];

  cms.listItems('newsletterSignups', function(items){
    subscribers = items;
    setTabCount('newsletterSignups', items.length);
    if (!listEl) return;
    listEl.innerHTML = items.length ? '' : '<p class="admin-empty">No subscribers yet.</p>';
    items.forEach(function(item){
      var row = document.createElement('div');
      row.className = 'admin-row';
      row.innerHTML = renderNewsletterRow(item) +
        '<div class="actions"><button type="button" data-del class="danger">Delete</button></div>';
      row.querySelector('[data-del]').addEventListener('click', async function(){
        if (!confirm('Remove subscriber?')) return;
        var result = await cms.deleteItem('newsletterSignups', item.id);
        if (!result.ok) window.nabaToast ? window.nabaToast(result.message) : alert(result.message);
      });
      listEl.appendChild(row);
    });
  });

  if (exportBtn) {
    exportBtn.addEventListener('click', function(){
      if (!subscribers.length) { alert('No subscribers to export.'); return; }
      var csv = 'Email,Date\n' + subscribers.map(function(s){
        return '"' + (s.email || '').replace(/"/g, '""') + '","' + (s.created_at || '') + '"';
      }).join('\n');
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'naba-subscribers-' + new Date().toISOString().slice(0, 10) + '.csv';
      a.click();
    });
  }
}

function wireTopRibbon(cms){
  var form = document.getElementById('topRibbonForm');
  if (!form) return;
  var enabledEl = document.getElementById('ribbonEnabled');
  var linesEl = document.getElementById('ribbonLines');
  var previewEl = document.getElementById('ribbonPreview');
  var msgEl = document.getElementById('ribbonMsg');
  var resetBtn = document.getElementById('ribbonResetBtn');

  var DEFAULT_ITEMS = [
    'Youth Hub is now live · Mentorship applications open',
    'Edinburgh to Lagos Road Trip · 6 Nov 2027',
    '70+ Community Businesses Listed'
  ];

  function updatePreview(){
    var items = (linesEl.value || '').split(/\r?\n/).map(function(s){ return s.trim(); }).filter(Boolean);
    if (!enabledEl.checked) {
      previewEl.textContent = '(Top ribbon hidden)';
      previewEl.style.opacity = '.45';
      return;
    }
    previewEl.style.opacity = '1';
    previewEl.textContent = items.length ? items.join('  ✦  ') : '(No announcements entered)';
  }

  linesEl.addEventListener('input', updatePreview);
  enabledEl.addEventListener('change', updatePreview);

  (async function load(){
    var cfg = cms.getSiteSetting ? await cms.getSiteSetting('ticker') : null;
    if (cfg && Array.isArray(cfg.items) && cfg.items.length) {
      enabledEl.checked = cfg.enabled !== false;
      linesEl.value = cfg.items.join('\n');
    } else {
      enabledEl.checked = true;
      linesEl.value = DEFAULT_ITEMS.join('\n');
    }
    updatePreview();
  })();

  if (resetBtn) {
    resetBtn.addEventListener('click', function(){
      enabledEl.checked = true;
      linesEl.value = DEFAULT_ITEMS.join('\n');
      updatePreview();
    });
  }

  form.addEventListener('submit', async function(e){
    e.preventDefault();
    var items = (linesEl.value || '').split(/\r?\n/).map(function(s){ return s.trim(); }).filter(Boolean);
    if (!items.length && enabledEl.checked) {
      msgEl.textContent = 'Please enter at least one announcement, or uncheck "Show top ribbon".';
      return;
    }
    msgEl.textContent = 'Saving…';
    var res = await cms.setSiteSetting('ticker', {
      enabled: enabledEl.checked,
      items: items.length ? items : DEFAULT_ITEMS
    });
    if (res && res.warning) {
      msgEl.textContent = res.warning;
    } else {
      msgEl.textContent = 'Top ribbon updated and published.';
    }
  });
}

/* ---------------- Boot ---------------- */
(async function(){
  try {
    var cms = await waitForCMS();
    if (!cms.isEnabled()){ showSetup(); return; }
    showLogin(cms);
    cms.onAuthChange(function(user){
      if (user) showDashboard(cms, user);
      else showLogin(cms);
    });
  } catch (error) {
    root.innerHTML = '<div class="admin-setup"><h1>Admin could not start</h1><p></p></div>';
    root.querySelector('p').textContent = error.message;
    console.error('[NABA Admin] Startup failed:', error);
  }
})();
