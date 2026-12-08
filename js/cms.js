/* =====================================================================
   NABA — CMS / backend abstraction layer
   Uses Supabase for content management and form submissions.
   ===================================================================== */

/* ---- Supabase SDK (lazy-loaded) ---- */
var supabaseClient = null;

async function loadSupabase() {
  if (supabaseClient) return supabaseClient;
  if (!window.NABA_SUPABASE_ENABLED) return null;

  try {
    // Load Supabase v2 from CDN
    if (!window.supabase) {
      await new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/dist/umd/supabase.min.js';
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
    }
    supabaseClient = window.supabase.createClient(
      window.NABA_SUPABASE_URL,
      window.NABA_SUPABASE_ANON_KEY
    );
    return supabaseClient;
  } catch (err) {
    console.error('[NABA CMS] Failed to load Supabase:', err);
    return null;
  }
}

/* =====================================================================
   AUTH
   ===================================================================== */

async function login(email, password) {
  var sb = await loadSupabase();
  if (!sb) return { ok: false, message: 'Live authentication is not configured.' };
  var { data, error } = await sb.auth.signInWithPassword({ email: email, password: password });
  if (!error && data && data.user) {
    return { ok: true, user: data.user };
  }
  return { ok: false, message: friendlyAuthError(error) };
}

async function logout() {
  var sb = await loadSupabase();
  if (!sb) return;
  var { error } = await sb.auth.signOut();
  if (error) console.error('[NABA CMS] Sign out failed:', error);
}

async function onAuthChange(cb) {
  var sb = await loadSupabase();
  if (!sb) {
    cb(null, new Error('Live Supabase authentication is not configured.'));
    return;
  }
  try {
    var { data: { session }, error } = await sb.auth.getSession();
    if (error) throw error;
    cb(session ? session.user : null);
  } catch (error) {
    console.error('[NABA CMS] Could not restore the staff session:', error);
    cb(null, error);
  }
  sb.auth.onAuthStateChange(function (event, session) {
    cb(session ? session.user : null);
  });
}

async function getStaffRole(user) {
  var sb = await loadSupabase();
  if (!sb || !user || !user.id) throw new Error('A live staff session is required.');
  var { data, error } = await sb
    .from('staff_roles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw new Error('Could not verify the staff role: ' + error.message);
  return data ? data.role : null;
}

async function listStaffRoles() {
  var sb = await loadSupabase();
  if (!sb) throw new Error('Supabase is not connected.');
  var { data, error } = await sb
    .from('staff_roles')
    .select('user_id, role, created_at')
    .order('created_at', { ascending: true });
  if (error) throw new Error('Could not load assigned staff: ' + error.message);
  return data || [];
}

async function assignStaffRole(userId, role) {
  var sb = await loadSupabase();
  var allowedRoles = ['owner', 'editor', 'moderator', 'viewer'];
  var cleanId = String(userId || '').trim();
  if (!sb) return { ok: false, message: 'Supabase is not connected.' };
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cleanId)) {
    return { ok: false, message: 'Enter the UUID of an existing Supabase Auth user.' };
  }
  if (allowedRoles.indexOf(role) === -1) return { ok: false, message: 'Choose a valid staff role.' };
  var { error } = await sb.from('staff_roles').upsert({ user_id: cleanId, role: role }, { onConflict: 'user_id' });
  if (error) return { ok: false, message: 'Staff role was not saved: ' + error.message };
  return { ok: true };
}

async function removeStaffRole(userId) {
  var sb = await loadSupabase();
  if (!sb) return { ok: false, message: 'Supabase is not connected.' };
  var { error } = await sb.from('staff_roles').delete().eq('user_id', userId);
  if (error) return { ok: false, message: 'Staff role was not removed: ' + error.message };
  return { ok: true };
}

async function sendMagicLink(email, redirectFile) {
  var sb = await loadSupabase();
  if (!sb) {
    return { ok: false, message: 'Live Supabase Auth is not connected.' };
  }
  var cleanEmail = (email || '').trim();
  if (!cleanEmail) return { ok: false, message: 'Enter your staff email address first.' };
  var target = new URL(redirectFile || 'admin.html', window.location.href).href;
  var { error } = await sb.auth.signInWithOtp({
    email: cleanEmail,
    options: { shouldCreateUser: false, emailRedirectTo: target }
  });
  if (error) return { ok: false, message: friendlyAuthError(error) };
  return { ok: true, message: 'Magic sign-in link sent to ' + cleanEmail + '. Check your inbox.' };
}

function friendlyAuthError(err) {
  var msg = err && err.message ? err.message.toLowerCase() : '';
  if (msg.includes('invalid') || msg.includes('credentials') || msg.includes('password')) {
    return 'Incorrect email or password. Confirm your account exists in Supabase Authentication → Users, or request a Magic Link.';
  }
  if (msg.includes('rate') || msg.includes('too many')) {
    return 'Too many attempts — please wait a moment and try again.';
  }
  return 'Sign-in failed: ' + (err && err.message ? err.message : 'unknown error');
}

/* =====================================================================
   CRUD — Collection operations
   ===================================================================== */

/* Map frontend collection names to Supabase table names */
var TABLE_MAP = {
  events:                 'events',
  news:                   'news',
  gallery:                'gallery',
  volunteerApplications:  'volunteer_applications',
  partnerEnquiries:       'partner_enquiries',
  contactMessages:        'contact_messages',
  newsletterSignups:      'newsletter_signups',
  members:                'members',
  youthHub:               'youth_hub_entries'
};

function tableName(col) {
  return TABLE_MAP[col] || col;
}

/**
 * List items from a collection.
 * @param {string} collectionName
 * @param {function} cb  - called with items array; called again on real-time update
 * @returns {function}   - unsubscribe function
 */
async function listItems(collectionName, cb) {
  var sb = await loadSupabase();
  if (!sb) {
    cb([], new Error('Supabase is not connected. This section could not be loaded.'));
    return function () {};
  }

  var tbl = tableName(collectionName);

  var data;
  var error;
  try {
    var result = await sb
      .from(tbl)
      .select('*')
      .order('created_at', { ascending: false });
    data = result.data;
    error = result.error;
  } catch (requestError) {
    console.error('[NABA CMS] listItems failed for ' + tbl + ':', requestError);
    cb([], requestError);
    return function () {};
  }

  if (error) { console.error('[NABA CMS] listItems failed for ' + tbl + ':', error); cb([], error); return function () {}; }
  cb(data || []);

  // Real-time subscription
  var channel = sb
    .channel('rt-' + tbl)
    .on('postgres_changes', { event: '*', schema: 'public', table: tbl }, async function () {
      try {
        var { data: fresh, error: freshError } = await sb.from(tbl).select('*').order('created_at', { ascending: false });
        if (freshError) throw freshError;
        cb(fresh || []);
      } catch (refreshError) {
        console.error('[NABA CMS] listItems refresh failed for ' + tbl + ':', refreshError);
        cb([], refreshError);
      }
    })
    .subscribe();

  return function () { sb.removeChannel(channel); };
}

/**
 * Upload image to Supabase Storage.
 * @returns {string|null} public URL
 */
async function uploadMedia(file, folder) {
  var sb = await loadSupabase();
  if (!sb || !file) return null;

  var ext = file.name.split('.').pop().replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  var imageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  var videoTypes = ['video/mp4', 'video/webm', 'video/ogg'];
  var isImage = imageTypes.indexOf(file.type) !== -1;
  var isVideo = videoTypes.indexOf(file.type) !== -1;
  if ((!isImage && !isVideo) || !ext) {
    throw new Error('Choose a JPEG, PNG, WebP or GIF image, or an MP4, WebM or Ogg video.');
  }
  if (isVideo && folder !== 'events') throw new Error('Video uploads are currently supported for events only.');
  if (file.size > (isVideo ? 50 : 10) * 1024 * 1024) throw new Error(isVideo ? 'Videos must be 50 MB or smaller.' : 'Images must be 10 MB or smaller.');
  var path = folder + '/' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + ext;
  var bucket = window.NABA_SUPABASE_STORAGE_BUCKET || 'naba-site';

  var { error } = await sb.storage.from(bucket).upload(path, file, {
    cacheControl: '31536000',
    upsert: false
  });

  if (error) throw error;

  var { data } = sb.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

async function uploadImage(file, folder) {
  if (file && file.type.indexOf('image/') !== 0) throw new Error('Choose an image file to upload.');
  return uploadMedia(file, folder);
}

/**
 * Add item to a collection.
 */
async function addItem(collectionName, data, imageFile) {
  var sb = await loadSupabase();
  if (!sb) return { ok: false, message: 'Supabase is not connected. Nothing was saved.' };

  try {
    var payload = Object.assign({}, data, {
      image_url: data.image_url || null,
      created_at: new Date().toISOString(),
      status: data.status || 'published'
    });
    if (collectionName === 'events') payload.video_url = data.video_url || null;
    if (imageFile) {
      var mediaUrl = await uploadMedia(imageFile, collectionName);
      if (imageFile.type.indexOf('video/') === 0) {
        payload.video_url = mediaUrl;
        payload.image_url = null;
      } else {
        payload.image_url = mediaUrl;
        if (collectionName === 'events') payload.video_url = null;
      }
    }

    var { error } = await sb.from(tableName(collectionName)).insert([payload]);
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err.message };
  }
}

/**
 * Update an item.
 */
async function updateItem(collectionName, id, data, imageFile) {
  var sb = await loadSupabase();
  if (!sb) return { ok: false, message: 'Supabase is not connected. Nothing was saved.' };

  try {
    var patch = Object.assign({}, data);
    if (imageFile) {
      var mediaUrl = await uploadMedia(imageFile, collectionName);
      if (imageFile.type.indexOf('video/') === 0) {
        patch.video_url = mediaUrl;
        patch.image_url = null;
      } else {
        patch.image_url = mediaUrl;
        if (collectionName === 'events') patch.video_url = null;
      }
    }
    var { error } = await sb.from(tableName(collectionName)).update(patch).eq('id', id);
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err.message };
  }
}

/**
 * Delete an item.
 */
async function deleteItem(collectionName, id) {
  var sb = await loadSupabase();
  if (!sb) return { ok: false, message: 'Supabase is not connected. Nothing was deleted.' };

  try {
    var { error } = await sb.from(tableName(collectionName)).delete().eq('id', id);
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err.message };
  }
}

/**
 * Public (unauthenticated) form submission — newsletter, contact, volunteer, partner.
 */
async function submitPublic(collectionName, data) {
  var sb = await loadSupabase();
  if (!sb) return { ok: false, message: 'The form is temporarily unavailable because the live service is not connected.' };
  if (!['volunteerApplications', 'partnerEnquiries', 'contactMessages', 'newsletterSignups'].includes(collectionName)) {
    return { ok: false, message: 'This form is not configured for submissions.' };
  }
  var fieldsByCollection = {
    volunteerApplications: ['name', 'email', 'phone', 'interest', 'availability', 'message', 'role_type', 'age', 'guardian_consent', 'guardian_contact', 'support_area', 'about'],
    partnerEnquiries: ['company', 'name', 'email', 'phone', 'message', 'type'],
    contactMessages: ['name', 'email', 'phone', 'subject', 'message'],
    newsletterSignups: ['email', 'consent']
  };
  var allowedFields = fieldsByCollection[collectionName];
  var cleanData = {};
  Object.keys(data || {}).forEach(function (key) {
    if (allowedFields.indexOf(key) !== -1) {
      cleanData[key] = typeof data[key] === 'string' ? data[key].trim() : data[key];
    }
  });
  if (!cleanData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(cleanData.email))) {
    return { ok: false, message: 'Enter a valid email address.' };
  }
  if (Object.keys(cleanData).some(function (key) {
    return typeof cleanData[key] === 'string' && cleanData[key].length > 5000;
  })) return { ok: false, message: 'One or more fields are too long. Please shorten your response.' };
  if (collectionName === 'newsletterSignups' && cleanData.consent !== true) {
    return { ok: false, message: 'Please confirm consent to receive email updates.' };
  }
  if (collectionName === 'volunteerApplications') {
    if (!cleanData.name || !cleanData.email) return { ok: false, message: 'Name and email are required.' };
    if (cleanData.role_type === 'Youth Mentee') {
      var age = Number(cleanData.age);
      if (!Number.isInteger(age) || age < 13 || age > 25) return { ok: false, message: 'Enter an age from 13 to 25.' };
      if (age < 16 && (cleanData.guardian_consent !== true || !String(cleanData.guardian_contact || '').trim())) {
        return { ok: false, message: 'Guardian consent and contact details are required for applicants under 16.' };
      }
    }
  }
  if (collectionName === 'partnerEnquiries' && (!cleanData.company || !cleanData.name)) {
    return { ok: false, message: 'Organisation and contact name are required.' };
  }
  if (collectionName === 'contactMessages' && (!cleanData.name || !cleanData.message)) {
    return { ok: false, message: 'Name and message are required.' };
  }

  try {
    var payload = Object.assign({}, cleanData, {
      created_at: new Date().toISOString(),
      status: collectionName === 'newsletterSignups' ? 'subscribed' : 'new'
    });
    if (collectionName === 'newsletterSignups') {
      payload.consent_at = payload.created_at;
      payload.consent_source = window.location.pathname;
    }
    var { error } = await sb.from(tableName(collectionName)).insert([payload]);
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err.message };
  }
}

/**
 * Fetch public data for rendering on public pages (events, news, gallery, etc.)
 */
async function fetchPublic(collectionName, options) {
  options = options || {};
  var sb = await loadSupabase();
  if (!sb) return [];

  try {
    var q = sb.from(tableName(collectionName))
      .select('*')
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    if (options.limit) q = q.limit(options.limit);
    if (options.filter) {
      Object.entries(options.filter).forEach(function ([k, v]) { q = q.eq(k, v); });
    }

    var { data, error } = await q;
    if (error) { console.error('[NABA CMS] fetchPublic failed:', error); return []; }
    return data || [];
  } catch (err) {
    console.error('[NABA CMS] fetchPublic failed:', err);
    return [];
  }
}

/* ---- Site Settings (Top Ribbon / Ticker & global config) ---- */
var SITE_SETTINGS_KEY = 'naba_site_settings';

function readLocalSettings() {
  try { return JSON.parse(localStorage.getItem(SITE_SETTINGS_KEY) || '{}'); }
  catch (_) { return {}; }
}

function writeLocalSettings(obj) {
  localStorage.setItem(SITE_SETTINGS_KEY, JSON.stringify(obj));
}

async function getSiteSetting(key) {
  var cached = readLocalSettings();
  var sb = await loadSupabase();
  if (!sb) return cached[key] || null;

  try {
    var { data, error } = await sb
      .from('site_settings')
      .select('value')
      .eq('key', key)
      .maybeSingle();
    if (!error && data && data.value) {
      cached[key] = data.value;
      writeLocalSettings(cached);
      return data.value;
    }
  } catch (_) {}
  return cached[key] || null;
}

async function setSiteSetting(key, value) {
  var sb = await loadSupabase();
  if (!sb) return { ok: false, message: 'Supabase is not connected. Nothing was saved.' };

  try {
    var { error } = await sb
      .from('site_settings')
      .upsert({ key: key, value: value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (error) return { ok: false, message: 'The setting was not saved: ' + error.message };
    var cached = readLocalSettings();
    cached[key] = value;
    writeLocalSettings(cached);
    return { ok: true };
  } catch (err) {
    return { ok: false, message: 'The setting was not saved: ' + err.message };
  }
}

/* ---- Verified repository data import for a live Supabase sync ---- */
async function loadVerifiedSnapshot() {
  var results = await Promise.all([
    fetch('assets/events.json').then(function (r) {
      if (!r.ok) throw new Error('Could not load assets/events.json for sync.');
      return r.json();
    }),
    fetch('assets/community_data.json').then(function (r) {
      if (!r.ok) throw new Error('Could not load assets/community_data.json for sync.');
      return r.json();
    }),
    fetch('assets/cms_seed_extras.json').then(function (r) {
      if (!r.ok) throw new Error('Could not load assets/cms_seed_extras.json for sync.');
      return r.json();
    })
  ]);
  var evs = (Array.isArray(results[0]) ? results[0] : []).map(function (e, i) {
    return {
      id: 'seed-ev-' + (i + 1),
      title: e.title || '',
      date: e.startDate || e.date || '',
      end_date: e.endDate || '',
      location: e.location || e.city || 'Scotland',
      category: e.category || 'Community',
      description: e.description || '',
      link: e.wpLink || e.link || '',
      image_url: e.image || '',
      status: 'published',
      created_at: new Date().toISOString()
    };
  });
  var mems = (Array.isArray(results[1]) ? results[1] : []).map(function (m, i) {
    return {
      id: 'seed-mem-' + (i + 1),
      name: m.title || m.name || '',
      category: (Array.isArray(m.categories) && m.categories[0]) || m.category || 'Community',
      location: m.location || 'Scotland',
      phone: (Array.isArray(m.phones) && m.phones[0]) || m.phone || '',
      email: (Array.isArray(m.emails) && m.emails[0]) || m.email || '',
      website: m.wpLink || m.website || '',
      description: m.description || '',
      image_url: m.image || '',
      status: 'published',
      created_at: new Date().toISOString()
    };
  });
  var extras = results[2] || {};
  var news = (Array.isArray(extras.news) ? extras.news : []).map(function (n, i) {
    return Object.assign({ id: 'seed-news-' + (i + 1), status: 'published', created_at: new Date().toISOString() }, n);
  });
  var gallery = (Array.isArray(extras.gallery) ? extras.gallery : []).map(function (g, i) {
    return Object.assign({ id: 'seed-gal-' + (i + 1), status: 'published', created_at: new Date().toISOString() }, g);
  });
  var youthHub = (Array.isArray(extras.youthHub) ? extras.youthHub : []).map(function (y, i) {
    return Object.assign({ id: 'seed-yh-' + (i + 1), status: 'published', created_at: new Date().toISOString() }, y);
  });
  return { events: evs, members: mems, news: news, gallery: gallery, youthHub: youthHub };
}

async function syncSiteDataToSupabase() {
  var sb = await loadSupabase();
  if (!sb) {
    return { ok: false, added: 0, message: 'Supabase is not connected. No data was synced.' };
  }
  var snap = await loadVerifiedSnapshot();
  var specs = [
    { key: 'events', table: 'events', unique: 'title' },
    { key: 'members', table: 'members', unique: 'name' },
    { key: 'news', table: 'news', unique: 'title' },
    { key: 'gallery', table: 'gallery', unique: 'caption' },
    { key: 'youthHub', table: 'youth_hub_entries', unique: 'title' }
  ];
  var totalAdded = 0;
  for (var i = 0; i < specs.length; i++) {
    var sp = specs[i];
    var existingRes = await sb.from(sp.table).select(sp.unique);
    if (existingRes.error) {
      return { ok: false, message: 'Table "' + sp.table + '" sync failed: ' + existingRes.error.message + ' (Run supabase/schema.sql first.)' };
    }
    var seen = {};
    (existingRes.data || []).forEach(function (r) {
      if (r[sp.unique]) seen[String(r[sp.unique]).trim().toLowerCase()] = true;
    });
    var toInsert = (snap[sp.key] || []).filter(function (row) {
      var val = row[sp.unique];
      return val && !seen[String(val).trim().toLowerCase()];
    }).map(function (row) {
      var copy = Object.assign({}, row);
      delete copy.id;
      return copy;
    });
    if (toInsert.length) {
      var ins = await sb.from(sp.table).insert(toInsert);
      if (ins.error) {
        return { ok: false, message: 'Insert into "' + sp.table + '" failed: ' + ins.error.message };
      }
      totalAdded += toInsert.length;
    }
  }
  return { ok: true, added: totalAdded, message: totalAdded ? ('Synced ' + totalAdded + ' verified records into Supabase.') : 'Supabase already contains all verified records.' };
}

/* ---- Expose public API ---- */
window.nabaCMS = {
  isEnabled:            function () { return !!window.NABA_SUPABASE_ENABLED; },
  isLive:               function () { return !!window.NABA_SUPABASE_ENABLED; },
  login:                login,
  sendMagicLink:        sendMagicLink,
  logout:               logout,
  onAuthChange:         onAuthChange,
  getStaffRole:         getStaffRole,
  listStaffRoles:       listStaffRoles,
  assignStaffRole:      assignStaffRole,
  removeStaffRole:      removeStaffRole,
  listItems:            listItems,
  addItem:              addItem,
  updateItem:           updateItem,
  deleteItem:           deleteItem,
  submitPublic:         submitPublic,
  fetchPublic:          fetchPublic,
  uploadImage:          uploadImage,
  uploadMedia:          uploadMedia,
  getSiteSetting:       getSiteSetting,
  setSiteSetting:       setSiteSetting,
  syncSiteDataToSupabase: syncSiteDataToSupabase
};


