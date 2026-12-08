import "./cms.js";

const root = document.getElementById('adminRoot');
var activeStaffRole = null;
var dashboardCollections = {};
function canManageContent() {
  return activeStaffRole === 'owner' || activeStaffRole === 'editor';
}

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

function showLogin(cms, message){
  root.innerHTML = '';
  root.appendChild(document.getElementById('tpl-login').content.cloneNode(true));
  var form = document.getElementById('loginForm');
  var magicBtn = document.getElementById('magicLinkBtn');
  var errEl = document.getElementById('loginError');
  var okEl = document.getElementById('loginSuccess');
  if (message) errEl.textContent = message;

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
    try {
      var res = await cms.login(email, pw);
      if (res.ok) return;
      errEl.textContent = res.message;
    } catch (error) {
      console.error('[NABA Admin] Sign-in failed:', error);
      errEl.textContent = 'Sign-in failed. Please try again.';
    }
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
      try {
        var res = await cms.sendMagicLink(email, 'admin.html');
        if (res.ok && okEl) {
          okEl.textContent = res.message;
          okEl.classList.add('show');
        } else {
          errEl.textContent = res.message || 'Could not send magic link.';
        }
      } catch (error) {
        console.error('[NABA Admin] Magic link failed:', error);
        errEl.textContent = 'Could not send the sign-in link. Please try again.';
      } finally {
        magicBtn.disabled = false;
      }
    });
  }
}

function setTabCount(name, count){
  var el = document.querySelector('.tab-count[data-count-for="' + name + '"]');
  if (el) el.textContent = '(' + count + ')';
}

function updateDashboardStats(name, items) {
  dashboardCollections[name] = items;
  var contentNames = ['events', 'news', 'gallery', 'members', 'youthHub'];
  var submissionNames = ['volunteerApplications', 'partnerEnquiries', 'contactMessages'];
  var published = 0;
  var drafts = 0;
  var openSubmissions = 0;
  contentNames.forEach(function(collection){
    (dashboardCollections[collection] || []).forEach(function(item){
      if (item.status === 'published') published++;
      else if (item.status === 'draft') drafts++;
    });
  });
  submissionNames.forEach(function(collection){
    (dashboardCollections[collection] || []).forEach(function(item){
      if (item.status !== 'reviewed' && item.status !== 'approved') openSubmissions++;
    });
  });
  var publishedEl = document.getElementById('statPublished');
  var draftsEl = document.getElementById('statDrafts');
  var openEl = document.getElementById('statOpenSubmissions');
  var subscriberEl = document.getElementById('statSubscribers');
  if (publishedEl) publishedEl.textContent = published;
  if (draftsEl) draftsEl.textContent = drafts;
  if (openEl) openEl.textContent = openSubmissions;
  if (subscriberEl) subscriberEl.textContent = (dashboardCollections.newsletterSignups || []).length;
  var updatedEl = document.getElementById('dashboardUpdatedAt');
  if (updatedEl) updatedEl.textContent = 'Updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

async function showDashboard(cms, user, role){
  activeStaffRole = role;
  dashboardCollections = {};
  root.innerHTML = '';
  root.appendChild(document.getElementById('tpl-dashboard').content.cloneNode(true));
  document.getElementById('whoami').textContent = '— ' + (user.email || '') + ' · ' + role;
  document.getElementById('logoutBtn').addEventListener('click', function(){ cms.logout(); location.reload(); });
  var moderator = role === 'moderator';
  var canManage = canManageContent();
  var ownerOnly = document.querySelectorAll('[data-owner-only]');
  ownerOnly.forEach(function(element){ element.hidden = role !== 'owner'; });
  if (!canManage) {
    document.querySelectorAll('form[data-add], #topRibbonForm').forEach(function(form){ form.hidden = true; });
    document.querySelectorAll('#syncSiteDataBtn, #exportNewsletterBtn').forEach(function(button){ button.hidden = true; });
  }
  if (moderator || role === 'viewer') {
    var allowedPanels = moderator
      ? ['overview', 'volunteerApplications', 'partnerEnquiries', 'contactMessages', 'newsletterSignups']
      : ['overview', 'events', 'news', 'gallery', 'members', 'youthHub'];
    document.querySelectorAll('.admin-tab, .admin-panel').forEach(function(element){
      element.hidden = allowedPanels.indexOf(element.dataset.panel) === -1;
    });
    document.querySelectorAll('.admin-tab-group').forEach(function(group){
      group.hidden = !group.querySelector('.admin-tab:not([hidden])');
    });
    var firstPanelName = 'overview';
    var firstTab = document.querySelector('.admin-tab[data-panel="' + firstPanelName + '"]');
    var firstPanel = document.querySelector('.admin-panel[data-panel="' + firstPanelName + '"]');
    document.querySelectorAll('.admin-tab, .admin-panel').forEach(function(element){ element.classList.remove('active'); });
    if (firstTab) firstTab.classList.add('active');
    if (firstPanel) firstPanel.classList.add('active');
  } else if (!canManage) {
    document.querySelectorAll('.admin-tab[data-panel="topRibbon"], .admin-panel[data-panel="topRibbon"]').forEach(function(element){ element.hidden = true; });
  }
  root.querySelectorAll('[data-open-panel]').forEach(function(button){
    var targetTab = root.querySelector('.admin-tab[data-panel="' + button.dataset.openPanel + '"]');
    button.hidden = !targetTab || targetTab.hidden;
  });
  if (role === 'moderator') {
    var contentStats = root.querySelectorAll('#statPublished, #statDrafts');
    contentStats.forEach(function(stat){ stat.closest('.admin-stat').hidden = true; });
  }
  if (role === 'viewer') {
    var restrictedStats = root.querySelectorAll('#statOpenSubmissions, #statSubscribers');
    restrictedStats.forEach(function(stat){ stat.closest('.admin-stat').hidden = true; });
  }

  /* Supabase connection status badge */
  var badge = document.getElementById('dbStatusBadge');
  var isLive = !!(cms.isLive && cms.isLive());
  if (badge) {
    if (isLive) {
      badge.textContent = '● Live (Supabase)';
      badge.style.background = '#e8f5e9';
      badge.style.color = '#2e7d32';
    }
  }

  var syncBtn = document.getElementById('syncSiteDataBtn');
  var syncBanner = document.getElementById('syncStatusBanner');
  if (syncBtn && cms.syncSiteDataToSupabase) {
    syncBtn.addEventListener('click', async function(){
      syncBtn.disabled = true;
      syncBtn.textContent = 'Syncing…';
      try {
        var res = await cms.syncSiteDataToSupabase();
        if (syncBanner) {
          syncBanner.style.display = 'block';
          syncBanner.textContent = res.message;
        }
        if (res.ok && res.added > 0) {
          showDashboard(cms, user, role);
        }
      } catch (error) {
        console.error('[NABA Admin] Site data sync failed:', error);
        if (syncBanner) {
          syncBanner.style.display = 'block';
          syncBanner.textContent = error.message || 'Site data could not be synced.';
        }
      } finally {
        syncBtn.disabled = false;
        syncBtn.textContent = 'Sync Site Data';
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
    var search = document.getElementById('adminSearch');
    if (search) search.value = '';
    filterActiveAdminRows('');
  });
  var adminSearch = document.getElementById('adminSearch');
  if (adminSearch) adminSearch.addEventListener('input', function(){ filterActiveAdminRows(adminSearch.value); });
  root.querySelectorAll('[data-open-panel]').forEach(function(button){
    button.addEventListener('click', function(){
      var tab = root.querySelector('.admin-tab[data-panel="' + button.dataset.openPanel + '"]');
      if (tab && !tab.hidden) tab.click();
    });
  });

  if (!moderator) {
    wireCollection(cms, 'events', renderEventRow, buildEventForm, function(items){
      updateDashboardStats('events', items);
      if (isLive && items.length === 0 && syncBanner) {
        syncBanner.style.display = 'block';
        syncBanner.innerHTML = 'Your live Supabase database currently has 0 events. Click <strong>Sync Site Data</strong> above to import all verified events, directory businesses, news, gallery photos, and Youth Hub resources.';
      }
    });
    wireCollection(cms, 'news', renderNewsRow, buildNewsForm, function(items){ updateDashboardStats('news', items); });
    wireCollection(cms, 'gallery', renderGalleryRow, buildGalleryForm, function(items){ updateDashboardStats('gallery', items); });
    wireCollection(cms, 'members', renderMemberRow, buildMemberForm, function(items){ updateDashboardStats('members', items); });
    wireCollection(cms, 'youthHub', renderYouthHubRow, buildYouthHubForm, function(items){ updateDashboardStats('youthHub', items); });
  }
  if (role !== 'viewer') {
    wireReadOnly(cms, 'volunteerApplications', renderVolunteerRow, function(items){ updateDashboardStats('volunteerApplications', items); });
    wireReadOnly(cms, 'partnerEnquiries', renderPartnerRow, function(items){ updateDashboardStats('partnerEnquiries', items); });
    wireReadOnly(cms, 'contactMessages', renderContactRow, function(items){ updateDashboardStats('contactMessages', items); });
    wireNewsletter(cms, function(items){ updateDashboardStats('newsletterSignups', items); });
  }
  if (canManage) wireTopRibbon(cms);
  if (role === 'owner') wireStaffRoles(cms, user);
}

function filterActiveAdminRows(query) {
  var activePanel = root.querySelector('.admin-panel.active');
  if (!activePanel) return;
  var term = String(query || '').trim().toLowerCase();
  activePanel.querySelectorAll('.admin-row').forEach(function(row){
    row.hidden = !!term && row.textContent.toLowerCase().indexOf(term) === -1;
  });
}

/* ---------------- Add-form builders (data collected from the form) ---------------- */
function buildEventForm(fd){
  var media = fd.get('media');
  return {
    data: {
      title: fd.get('title'),
      date: String(fd.get('date') || '').slice(0, 10),
      end_date: String(fd.get('end_date') || '').slice(0, 10),
      location: fd.get('location'),
      category: fd.get('category'),
      description: fd.get('description'),
      link: fd.get('link'),
      image_alt: fd.get('image_alt'),
      status: fd.get('status')
    },
    file: media && media.size ? media : null
  };
}
function buildNewsForm(fd){
  return {
    data: {
      tag: fd.get('tag'),
      title: fd.get('title'),
      excerpt: fd.get('excerpt'),
      body: fd.get('body'),
      image_alt: fd.get('image_alt'),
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
      image_alt: fd.get('image_alt'),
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
      image_alt: fd.get('image_alt'),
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
  var media = item.video_url
    ? '<video src="'+esc(item.video_url)+'" controls preload="metadata" aria-label="'+esc(item.title||'Event video')+'"></video>'
    : (item.image_url ? '<img src="'+esc(item.image_url)+'" alt="'+esc(item.image_alt||item.title||'')+'">' : '');
  return media + '<div class="body"><h4>'+esc(item.title)+' <span class="status-pill '+esc(item.status)+'">'+esc(item.status||'published')+'</span></h4><p>'+esc(item.description||'')+'</p>' +
    '<div class="meta">'+esc(item.date||'')+(item.location?' · '+esc(item.location):'')+(item.category?' · <span class="status-pill">'+esc(item.category)+'</span>':'')+'</div></div>';
}
function renderNewsRow(item){
  var img = item.image_url || item.imageUrl;
  return (img ? '<img src="'+esc(img)+'" alt="'+esc(item.image_alt||item.title||'')+'">' : '') +
    '<div class="body"><h4>'+esc(item.title)+' <span class="status-pill '+esc(item.status)+'">'+esc(item.status||'published')+'</span></h4><p>'+esc(item.excerpt || item.body || '')+'</p><div class="meta">'+(item.tag ? '<span class="status-pill">'+esc(item.tag)+'</span>' : '')+'</div></div>';
}
function renderGalleryRow(item){
  var img = item.image_url || item.imageUrl;
  return (img ? '<img src="'+esc(img)+'" alt="'+esc(item.image_alt||item.caption||'')+'">' : '') +
    '<div class="body"><h4>'+esc(item.caption||'Untitled')+' <span class="status-pill '+esc(item.status)+'">'+esc(item.status||'published')+'</span></h4>'+(item.category?'<div class="meta"><span class="status-pill">'+esc(item.category)+'</span></div>':'')+'</div>';
}
function renderMemberRow(item){
  var img = item.image_url || item.imageUrl;
  return (img ? '<img src="'+esc(img)+'" alt="'+esc(item.image_alt||item.name||'')+'">' : '') +
    '<div class="body"><h4>'+esc(item.name)+' <span class="status-pill">'+esc(item.category||'Business')+'</span> <span class="status-pill '+esc(item.status)+'">'+esc(item.status||'published')+'</span></h4>' +
    '<p>'+esc(item.description||'')+'</p>' +
    '<div class="meta">'+(item.location ? esc(item.location)+' · ' : '')+(item.email ? esc(item.email)+' · ' : '')+(item.phone ? esc(item.phone) : '')+'</div></div>';
}
function renderYouthHubRow(item){
  return '<div class="body"><h4>'+esc(item.title)+' <span class="status-pill">'+esc(item.category||'Opportunity')+'</span> <span class="status-pill '+esc(item.status)+'">'+esc(item.status||'published')+'</span></h4>' +
    '<p>'+esc(item.description||'')+'</p>' +
    '<div class="meta">'+(item.eligibility ? 'For: '+esc(item.eligibility)+' · ' : '')+(item.deadline ? 'Deadline: '+esc(item.deadline) : '')+'</div></div>';
}

/* ---------------- Read-only submission renderers ---------------- */
function renderVolunteerRow(item){
  var details = [];
  if (item.role_type) details.push(esc(item.role_type));
  if (item.age != null) details.push('Age: ' + esc(item.age));
  if (item.support_area) details.push('Support: ' + esc(item.support_area));
  if (item.interest) details.push('Interest: ' + esc(item.interest));
  if (item.availability) details.push('Availability: ' + esc(item.availability));
  if (item.guardian_consent) details.push('Guardian consent: confirmed');
  if (item.guardian_contact) details.push('Guardian contact: ' + esc(item.guardian_contact));
  return '<div class="body"><h4>'+esc(item.name||'Unnamed')+' <span class="status-pill '+esc(item.status)+'">'+esc(item.status||'new')+'</span></h4>' +
    '<p>'+esc(item.email||'')+(item.phone?' · '+esc(item.phone):'')+'</p>' +
    (details.length ? '<p>'+details.join(' · ')+'</p>' : '') +
    (item.about || item.message ? '<p>'+esc(item.about || item.message)+'</p>' : '') + '</div>';
}
function renderPartnerRow(item){
  return '<div class="body"><h4>'+esc(item.company||'Organisation not provided')+' <span class="status-pill '+esc(item.status)+'">'+esc(item.status||'new')+'</span></h4>' +
    '<p>'+esc(item.name||'')+' · '+esc(item.email||'')+(item.phone?' · '+esc(item.phone):'')+'</p>' +
    (item.type ? '<p><b>Partnership type:</b> '+esc(item.type)+'</p>' : '') +
    '<p>'+esc(item.message||'')+'</p></div>';
}
function renderContactRow(item){
  return '<div class="body"><h4>'+esc(item.name||'Unnamed')+' <span class="status-pill '+esc(item.status)+'">'+esc(item.status||'new')+'</span></h4>' +
    '<p>'+esc(item.email||'')+(item.phone?' · '+esc(item.phone):'')+'</p><p><b>'+esc(item.subject||'')+'</b>: '+esc(item.message||'')+'</p></div>';
}
function renderNewsletterRow(item){
  var dateStr = item.created_at ? new Date(item.created_at).toLocaleDateString() : '';
  var consentDate = item.consent_at ? new Date(item.consent_at).toLocaleDateString() : '';
  return '<div class="body"><h4>'+esc(item.email||'Unnamed')+'</h4><div class="meta">Subscribed: '+esc(dateStr)+' · Consent: '+(item.consent ? 'recorded' : 'not recorded')+(consentDate ? ' ('+esc(consentDate)+')' : '')+'</div></div>';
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
  var mediaInput = form && form.querySelector('input[type="file"]');
  var mediaRequired = mediaInput ? mediaInput.required : false;
  var mediaPreview = form && form.querySelector('[data-media-preview]');
  var previewObjectUrl = null;
  function showMediaPreview(url, isVideo, alt) {
    if (!mediaPreview) return;
    mediaPreview.replaceChildren();
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
    if (!url) return;
    var element = document.createElement(isVideo ? 'video' : 'img');
    element.src = url;
    if (isVideo) {
      element.controls = true;
      element.preload = 'metadata';
    } else {
      element.alt = alt || '';
    }
    mediaPreview.appendChild(element);
  }
  if (mediaInput && mediaPreview) {
    mediaInput.addEventListener('change', function(){
      var file = mediaInput.files && mediaInput.files[0];
      if (!file) return;
      var objectUrl = URL.createObjectURL(file);
      showMediaPreview(objectUrl, file.type.indexOf('video/') === 0, file.name);
      previewObjectUrl = objectUrl;
    });
  }
  var cancelBtn = null;
  if (form && canManageContent()) {
    cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn--gold';
    cancelBtn.textContent = 'Cancel edit';
    cancelBtn.hidden = true;
    form.appendChild(cancelBtn);
  }

  cms.listItems(name, function(items, error){
    if (error) {
      listEl.innerHTML = '<p class="admin-empty">Could not load this section: ' + esc(error.message || 'Check your connection and staff permissions.') + '</p>';
      return;
    }
    setTabCount(name, items.length);
    if (onData) onData(items);
    listEl.innerHTML = items.length ? '' : '<p class="admin-empty">Nothing here yet.</p>';
    items.forEach(function(item){
      var row = document.createElement('div');
      row.className = 'admin-row';
      row.innerHTML = rowFn(item) + (canManageContent()
        ? '<div class="actions"><button type="button" data-edit>Edit</button><button type="button" data-del class="danger">Delete</button></div>'
        : '');
      var editButton = row.querySelector('[data-edit]');
      if (editButton) editButton.addEventListener('click', function(){
        if (!form) return;
        editingId = item.id;
        Array.prototype.forEach.call(form.elements, function(field){
          if (!field.name || field.type === 'file') return;
          if (Object.prototype.hasOwnProperty.call(item, field.name)) {
            var value = item[field.name] == null ? '' : item[field.name];
            field.value = field.type === 'date' ? String(value).slice(0, 10) : value;
          }
        });
        if (mediaInput) mediaInput.required = false;
        if (mediaPreview) {
          if (item.video_url) showMediaPreview(item.video_url, true);
          else if (item.image_url || item.imageUrl) showMediaPreview(item.image_url || item.imageUrl, false, item.image_alt || item.title);
          else showMediaPreview('');
        }
        if (submitBtn) submitBtn.textContent = 'Save changes';
        if (titleEl) titleEl.textContent = 'Edit item';
        cancelBtn.hidden = false;
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      var deleteButton = row.querySelector('[data-del]');
      if (deleteButton) deleteButton.addEventListener('click', async function(){
        if (!confirm('Delete this item?')) return;
        var result = await cms.deleteItem(name, item.id);
        if (!result.ok) window.nabaToast ? window.nabaToast(result.message) : alert(result.message);
      });
      listEl.appendChild(row);
    });
    filterActiveAdminRows(document.getElementById('adminSearch').value);
  });

  if (form && canManageContent()){
    cancelBtn.addEventListener('click', function(){
      editingId = null;
      form.reset();
      if (mediaInput) mediaInput.required = mediaRequired;
      showMediaPreview('');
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
      if (msgEl) {
        msgEl.className = 'admin-msg';
        msgEl.textContent = editingId ? 'Saving…' : 'Publishing…';
      }
      if (submitBtn) submitBtn.disabled = true;
      try {
        var fd = new FormData(form);
        var built = formFn(fd);
        if (built.file && built.file.type.indexOf('image/') === 0 && !String(built.data.image_alt || '').trim()) {
          throw new Error('Add alt text for the selected image.');
        }
        if (built.file && built.file.type.indexOf('video/') === 0 && built.file.size > 50 * 1024 * 1024) {
          throw new Error('Videos must be 50 MB or smaller.');
        }
        if (built.file && built.file.type.indexOf('image/') === 0 && built.file.size > 10 * 1024 * 1024) {
          throw new Error('Images must be 10 MB or smaller.');
        }
        var res = editingId
          ? await cms.updateItem(name, editingId, built.data, built.file)
          : await cms.addItem(name, built.data, built.file);
        if (!res.ok) throw new Error(res.message || 'The item was not saved.');
        if (msgEl) {
          msgEl.className = 'admin-msg ok';
          msgEl.textContent = editingId ? 'Changes saved.' : 'Published.';
        }
        editingId = null;
        form.reset();
        if (mediaInput) mediaInput.required = mediaRequired;
        showMediaPreview('');
        if (submitBtn) submitBtn.textContent = defaultSubmitText;
        if (titleEl) titleEl.textContent = defaultTitle;
        cancelBtn.hidden = true;
      } catch (error) {
        console.error('[NABA Admin] Save failed for ' + name + ':', error);
        if (msgEl) {
          msgEl.className = 'admin-msg err';
          msgEl.textContent = error.message || 'The item was not saved. Please try again.';
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
}

function wireReadOnly(cms, name, rowFn, onData){
  var listEl = document.querySelector('.admin-list[data-list="'+name+'"]');
  if (!listEl) return;
  cms.listItems(name, function(items, error){
    if (error) {
      listEl.innerHTML = '<p class="admin-empty">Could not load this inbox: ' + esc(error.message || 'Check your connection and staff permissions.') + '</p>';
      return;
    }
    setTabCount(name, items.length);
    if (onData) onData(items);
    listEl.innerHTML = items.length ? '' : '<p class="admin-empty">No submissions yet.</p>';
    items.forEach(function(item){
      var row = document.createElement('div');
      row.className = 'admin-row';
      row.innerHTML = rowFn(item) + (canManageContent() ? '<div class="actions">' +
        (item.status !== 'reviewed' ? '<button type="button" data-review>Mark reviewed</button>' : '') +
        (item.status !== 'approved' && name === 'volunteerApplications' ? '<button type="button" data-approve style="color:#1a7a34;">Approve</button>' : '') +
        '<button type="button" data-del class="danger">Delete</button></div>' : '');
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
      var deleteButton = row.querySelector('[data-del]');
      if (deleteButton) deleteButton.addEventListener('click', async function(){
        if (!confirm('Delete this submission?')) return;
        var result = await cms.deleteItem(name, item.id);
        if (!result.ok) window.nabaToast ? window.nabaToast(result.message) : alert(result.message);
      });
      listEl.appendChild(row);
    });
    filterActiveAdminRows(document.getElementById('adminSearch').value);
  });
}

function wireNewsletter(cms, onData){
  var listEl = document.querySelector('.admin-list[data-list="newsletterSignups"]');
  var exportBtn = document.getElementById('exportNewsletterBtn');
  var subscribers = [];

  cms.listItems('newsletterSignups', function(items, error){
    if (error) {
      if (listEl) listEl.innerHTML = '<p class="admin-empty">Could not load subscribers: ' + esc(error.message || 'Check your connection and staff permissions.') + '</p>';
      return;
    }
    subscribers = items;
    setTabCount('newsletterSignups', items.length);
    if (onData) onData(items);
    if (!listEl) return;
    listEl.innerHTML = items.length ? '' : '<p class="admin-empty">No subscribers yet.</p>';
    items.forEach(function(item){
      var row = document.createElement('div');
      row.className = 'admin-row';
      row.innerHTML = renderNewsletterRow(item) + (canManageContent()
        ? '<div class="actions"><button type="button" data-del class="danger">Delete</button></div>'
        : '');
      var deleteButton = row.querySelector('[data-del]');
      if (deleteButton) deleteButton.addEventListener('click', async function(){
        if (!confirm('Remove subscriber?')) return;
        var result = await cms.deleteItem('newsletterSignups', item.id);
        if (!result.ok) window.nabaToast ? window.nabaToast(result.message) : alert(result.message);
      });
      listEl.appendChild(row);
    });
    filterActiveAdminRows(document.getElementById('adminSearch').value);
  });

  if (exportBtn && canManageContent()) {
    exportBtn.addEventListener('click', function(){
      if (!subscribers.length) { alert('No subscribers to export.'); return; }
      var csv = 'Email,Date,Consent,Consent date,Source\n' + subscribers.map(function(s){
        return [s.email || '', s.created_at || '', s.consent ? 'yes' : 'no', s.consent_at || '', s.consent_source || '']
          .map(function(value){ return '"' + String(value).replace(/"/g, '""') + '"'; }).join(',');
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

function wireStaffRoles(cms, currentUser){
  var form = document.getElementById('staffRoleForm');
  var listEl = document.getElementById('staffRoleList');
  var messageEl = document.getElementById('staffRoleMsg');
  if (!form || !listEl) return;
  var roles = [];
  var roleLabels = {
    owner: 'Owner',
    editor: 'Editor',
    moderator: 'Moderator',
    viewer: 'Viewer'
  };

  async function refresh(){
    listEl.innerHTML = '<p class="admin-empty">Loading staff roles…</p>';
    try {
      roles = await cms.listStaffRoles();
      listEl.innerHTML = roles.length ? '' : '<p class="admin-empty">No staff roles are assigned yet.</p>';
      roles.forEach(function(staff){
        var row = document.createElement('div');
        row.className = 'admin-row';
        var body = document.createElement('div');
        body.className = 'body';
        var heading = document.createElement('h4');
        heading.textContent = roleLabels[staff.role] || staff.role;
        var userId = document.createElement('p');
        userId.className = 'admin-staff-id';
        userId.textContent = staff.user_id;
        body.appendChild(heading);
        body.appendChild(userId);
        row.appendChild(body);
        var actions = document.createElement('div');
        actions.className = 'actions';
        var useButton = document.createElement('button');
        useButton.type = 'button';
        useButton.textContent = 'Edit role';
        useButton.addEventListener('click', function(){
          form.elements.namedItem('user_id').value = staff.user_id;
          form.elements.namedItem('role').value = staff.role;
          form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        actions.appendChild(useButton);
        var ownerCount = roles.filter(function(entry){ return entry.role === 'owner'; }).length;
        if (!(staff.user_id === currentUser.id && staff.role === 'owner') && !(staff.role === 'owner' && ownerCount <= 1)) {
          var removeButton = document.createElement('button');
          removeButton.type = 'button';
          removeButton.className = 'danger';
          removeButton.textContent = 'Remove access';
          removeButton.addEventListener('click', async function(){
            if (!confirm('Remove this staff role? The account will lose dashboard access.')) return;
            removeButton.disabled = true;
            var result = await cms.removeStaffRole(staff.user_id);
            if (!result.ok) {
              if (messageEl) {
                messageEl.className = 'admin-msg err';
                messageEl.textContent = result.message;
              }
              removeButton.disabled = false;
              return;
            }
            if (messageEl) {
              messageEl.className = 'admin-msg ok';
              messageEl.textContent = 'Staff access removed.';
            }
            refresh();
          });
          actions.appendChild(removeButton);
        }
        row.appendChild(actions);
        listEl.appendChild(row);
      });
    } catch (error) {
      console.error('[NABA Admin] Staff role list failed:', error);
      listEl.innerHTML = '<p class="admin-empty">Could not load assigned staff: ' + esc(error.message || 'Check owner permissions and the staff_roles migration.') + '</p>';
    }
  }

  form.addEventListener('submit', async function(event){
    event.preventDefault();
    var userId = form.elements.namedItem('user_id').value.trim();
    var role = form.elements.namedItem('role').value;
    var currentRecord = roles.find(function(staff){ return staff.user_id === userId; });
    var ownerCount = roles.filter(function(staff){ return staff.role === 'owner'; }).length;
    if (currentRecord && currentRecord.user_id === currentUser.id && currentRecord.role === 'owner' && ownerCount <= 1 && role !== 'owner') {
      messageEl.className = 'admin-msg err';
      messageEl.textContent = 'Assign another owner before changing your own owner role.';
      return;
    }
    var submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    messageEl.className = 'admin-msg';
    messageEl.textContent = 'Saving staff role…';
    try {
      var result = await cms.assignStaffRole(userId, role);
      if (!result.ok) throw new Error(result.message);
      messageEl.className = 'admin-msg ok';
      messageEl.textContent = 'Role assigned. Only existing Auth users can be assigned; no account was created.';
      form.reset();
      await refresh();
    } catch (error) {
      console.error('[NABA Admin] Staff role save failed:', error);
      messageEl.className = 'admin-msg err';
      messageEl.textContent = error.message || 'Staff role was not saved.';
    } finally {
      submitButton.disabled = false;
    }
  });
  refresh();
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
    } else if (res && res.ok) {
      msgEl.textContent = 'Top ribbon updated and published.';
    } else {
      msgEl.textContent = res && res.message ? res.message : 'Top ribbon was not saved.';
    }
  });
}

/* ---------------- Boot ---------------- */
(async function(){
  try {
    var cms = await waitForCMS();
    if (!cms.isEnabled()){ showSetup(); return; }
    showLogin(cms);
    cms.onAuthChange(async function(user, authError){
      if (authError) {
        activeStaffRole = null;
        console.error('[NABA Admin] Session verification failed:', authError);
        showLogin(cms, authError.message || 'Could not verify the staff session.');
        return;
      }
      if (!user) {
        activeStaffRole = null;
        showLogin(cms);
        return;
      }
      try {
        var role = await cms.getStaffRole(user);
        if (!role) {
          activeStaffRole = null;
          showLogin(cms, 'This account has no assigned staff role. Ask an owner to grant access.');
          return;
        }
        showDashboard(cms, user, role);
      } catch (error) {
        activeStaffRole = null;
        console.error('[NABA Admin] Staff role verification failed:', error);
        showLogin(cms, error.message || 'Could not verify staff access. Please try again.');
      }
    });
  } catch (error) {
    root.innerHTML = '<div class="admin-setup"><h1>Admin could not start</h1><p></p></div>';
    root.querySelector('p').textContent = error.message;
    console.error('[NABA Admin] Startup failed:', error);
  }
})();
