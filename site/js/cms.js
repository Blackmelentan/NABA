/* =====================================================================
   NABA — CMS / backend abstraction layer
   Uses Supabase as primary backend, falls back to localStorage for
   local development when credentials are not yet configured.
   ===================================================================== */

/* ---- Local-storage fallback constants ---- */
var LOCAL_DATA_KEY    = 'naba_local_admin_data';
var LOCAL_SESSION_KEY = 'naba_local_admin_email';
var LOCAL_ADMIN_EMAIL = 'admin@nabaorg.uk';
var LOCAL_ADMIN_PASS  = 'naba1234';

/* ---- Supabase SDK (lazy-loaded) ---- */
var supabaseClient = null;
var firebaseState = null;

async function ensureFirebaseConfig() {
  if (window.NABA_FIREBASE_CONFIG) return;
  await new Promise(function (resolve) {
    var script = document.createElement('script');
    script.src = 'js/firebase-config.js';
    script.onload = resolve;
    script.onerror = resolve;
    document.head.appendChild(script);
  });
}

async function loadFirebase() {
  if (window.NABA_SUPABASE_ENABLED) return null;
  await ensureFirebaseConfig();
  if (firebaseState) return firebaseState;
  if (!window.NABA_FIREBASE_ENABLED) return null;
  try {
    var appModule = await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js');
    var authModule = await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js');
    var firestoreModule = await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');
    var storageModule = await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js');
    var app = appModule.initializeApp(window.NABA_FIREBASE_CONFIG);
    firebaseState = {
      app: app,
      auth: authModule.getAuth(app),
      authModule: authModule,
      firestore: firestoreModule.getFirestore(app),
      firestoreModule: firestoreModule,
      storage: storageModule.getStorage(app),
      storageModule: storageModule
    };
    return firebaseState;
  } catch (err) {
    console.error('[NABA CMS] Firebase initialization failed: - cms.js:37', err);
    return null;
  }
}

async function loadSupabase() {
  if (supabaseClient) return supabaseClient;
  if (!window.NABA_SUPABASE_ENABLED) return null;

  try {
    // Load Supabase v2 from CDN
    if (!window.supabase) {
      await new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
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
    console.error('[NABA CMS] Failed to load Supabase: - cms.js:63', err);
    return null;
  }
}

/* ---- LocalStorage helpers ---- */
var localListeners = {};

function isLocalHost() {
  try {
    var h = window.location && window.location.hostname;
    return h === 'localhost' || h === '127.0.0.1';
  } catch (_) { return false; }
}

function readLocalData() {
  try { return JSON.parse(localStorage.getItem(LOCAL_DATA_KEY) || '{}'); }
  catch (_) { return {}; }
}
function writeLocalData(data) {
  localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(data));
}
function getLocalCollection(name) {
  var all = readLocalData();
  return Array.isArray(all[name]) ? all[name] : [];
}
function setLocalCollection(name, items) {
  var all = readLocalData();
  all[name] = items;
  writeLocalData(all);
  notifyLocalListeners(name, items);
}
function notifyLocalListeners(name, items) {
  var list = localListeners[name];
  if (!Array.isArray(list)) return;
  list.forEach(function (fn) {
    try { fn(items); } catch (_) {}
  });
}
function fileToDataUrl(file) {
  return new Promise(function (resolve) {
    if (!file) return resolve(null);
    var reader = new FileReader();
    reader.onload = function () { resolve(reader.result); };
    reader.onerror = function () { resolve('local:' + file.name); };
    reader.readAsDataURL(file);
  });
}
function localUser() {
  if (!isLocalHost() && window.NABA_SUPABASE_ENABLED) return null;
  var email = localStorage.getItem(LOCAL_SESSION_KEY);
  return email ? { email: email, local: true } : null;
}
function useLocalMode() {
  return !!localUser() || !window.NABA_SUPABASE_ENABLED;
}

/* =====================================================================
   AUTH
   ===================================================================== */

async function login(email, password) {
  var fb = await loadFirebase();
  if (fb) {
    try {
      var credential = await fb.authModule.signInWithEmailAndPassword(fb.auth, email.trim(), password);
      return { ok: true, user: credential.user };
    } catch (err) {
      return { ok: false, message: friendlyAuthError(err) };
    }
  }
  var sb = await loadSupabase();
  if (!sb) {
    // Local-mode login
    if (email.trim().toLowerCase() === LOCAL_ADMIN_EMAIL && password === LOCAL_ADMIN_PASS) {
      localStorage.setItem(LOCAL_SESSION_KEY, email.trim());
      return { ok: true };
    }
    return { ok: false, message: 'Incorrect email or password.' };
  }
  var { data, error } = await sb.auth.signInWithPassword({ email: email, password: password });
  if (!error && data && data.user) {
    localStorage.removeItem(LOCAL_SESSION_KEY);
    return { ok: true, user: data.user };
  }
  // On localhost only: allow local testing credentials if Supabase Auth user is not set up yet
  if (isLocalHost() && email.trim().toLowerCase() === LOCAL_ADMIN_EMAIL && password === LOCAL_ADMIN_PASS) {
    localStorage.setItem(LOCAL_SESSION_KEY, email.trim());
    return { ok: true, user: localUser(), localFallback: true };
  }
  return { ok: false, message: friendlyAuthError(error) };
}

async function logout() {
  localStorage.removeItem(LOCAL_SESSION_KEY);
  var fb = await loadFirebase();
  if (fb) await fb.authModule.signOut(fb.auth);
  var sb = await loadSupabase();
  if (sb) await sb.auth.signOut();
}

async function onAuthChange(cb) {
  var fb = await loadFirebase();
  if (fb) {
    fb.authModule.onAuthStateChanged(fb.auth, function (user) { cb(user); });
    return;
  }
  var lu = localUser();
  if (lu) {
    cb(lu);
    return;
  }
  var sb = await loadSupabase();
  if (!sb) {
    cb(localUser());
    return;
  }
  // Fire immediately with current session
  var { data: { session } } = await sb.auth.getSession();
  cb(session ? session.user : null);
  // Then listen for changes
  sb.auth.onAuthStateChange(function (event, session) {
    cb((session && session.user) || localUser());
  });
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
    options: { emailRedirectTo: target }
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
  var fb = await loadFirebase();
  if (fb) {
    var fm = fb.firestoreModule;
    var col = fm.collection(fb.firestore, collectionName);
    var q = fm.query(col, fm.orderBy('created_at', 'desc'));
    return fm.onSnapshot(q, function (snapshot) {
      cb(snapshot.docs.map(function (doc) { return Object.assign({ id: doc.id }, doc.data()); }));
    }, function (err) { console.error('[NABA CMS] Firestore list: - cms.js:192', err); cb([]); });
  }
  var sb = useLocalMode() ? null : await loadSupabase();
  if (!sb) {
    if (!localListeners[collectionName]) localListeners[collectionName] = [];
    localListeners[collectionName].push(cb);
    cb(getLocalCollection(collectionName));
    return function () {
      localListeners[collectionName] = (localListeners[collectionName] || []).filter(function (fn) { return fn !== cb; });
    };
  }

  var tbl = tableName(collectionName);

  // Initial fetch
  var { data, error } = await sb
    .from(tbl)
    .select('*')
    .order('created_at', { ascending: false });

  if (error) { console.error('[NABA CMS] listItems: - cms.js:208', error); cb([]); return function () {}; }
  cb(data || []);

  // Real-time subscription
  var channel = sb
    .channel('rt-' + tbl)
    .on('postgres_changes', { event: '*', schema: 'public', table: tbl }, async function () {
      var { data: fresh } = await sb.from(tbl).select('*').order('created_at', { ascending: false });
      cb(fresh || []);
    })
    .subscribe();

  return function () { sb.removeChannel(channel); };
}

/**
 * Upload image to Supabase Storage.
 * @returns {string|null} public URL
 */
async function uploadImage(file, folder) {
  var fb = await loadFirebase();
  if (fb && file) {
    var fm = fb.storageModule;
    var path = folder + '/' + Date.now() + '-' + Math.random().toString(36).slice(2) + '-' + file.name;
    var ref = fm.ref(fb.storage, path);
    await fm.uploadBytes(ref, file);
    return await fm.getDownloadURL(ref);
  }
  var sb = await loadSupabase();
  if (!sb || !file) return null;

  var ext = file.name.split('.').pop().replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  if (!file.type || file.type.indexOf('image/') !== 0 || !ext) {
    throw new Error('Choose a valid image file to upload.');
  }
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

/**
 * Add item to a collection.
 */
async function addItem(collectionName, data, imageFile) {
  var fb = await loadFirebase();
  if (fb) {
    try {
      var imageUrl = imageFile ? await uploadImage(imageFile, collectionName) : (data.image_url || null);
      var payload = Object.assign({}, data, { image_url: imageUrl, created_at: new Date().toISOString(), status: data.status || 'published' });
      await fb.firestoreModule.addDoc(fb.firestoreModule.collection(fb.firestore, collectionName), payload);
      return { ok: true };
    } catch (err) { return { ok: false, message: err.message }; }
  }
  var sb = useLocalMode() ? null : await loadSupabase();
  if (!sb) {
    // Local mode
    var items = getLocalCollection(collectionName);
    var localImg = imageFile ? await fileToDataUrl(imageFile) : (data.image_url || null);
    var item = Object.assign({}, data, {
      id: String(Date.now()),
      created_at: new Date().toISOString(),
      status: data.status || 'published',
      image_url: localImg
    });
    items.unshift(item);
    setLocalCollection(collectionName, items);
    return { ok: true };
  }

  try {
    var imageUrl = imageFile ? await uploadImage(imageFile, collectionName) : (data.image_url || null);
    var payload = Object.assign({}, data, {
      image_url: imageUrl,
      created_at: new Date().toISOString(),
      status: data.status || 'published'
    });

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
  var fb = await loadFirebase();
  if (fb) {
    try {
      var patch = Object.assign({}, data);
      if (imageFile) patch.image_url = await uploadImage(imageFile, collectionName);
      await fb.firestoreModule.updateDoc(fb.firestoreModule.doc(fb.firestore, collectionName, id), patch);
      return { ok: true };
    } catch (err) { return { ok: false, message: err.message }; }
  }
  var sb = useLocalMode() ? null : await loadSupabase();
  if (!sb) {
    var items = getLocalCollection(collectionName);
    var idx = items.findIndex(function (i) { return String(i.id) === String(id); });
    if (idx === -1) return { ok: false, message: 'Item not found.' };
    items[idx] = Object.assign({}, items[idx], data);
    if (imageFile) items[idx].image_url = await fileToDataUrl(imageFile);
    setLocalCollection(collectionName, items);
    return { ok: true };
  }

  try {
    var patch = Object.assign({}, data);
    if (imageFile) patch.image_url = await uploadImage(imageFile, collectionName);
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
  var fb = await loadFirebase();
  if (fb) {
    try {
      await fb.firestoreModule.deleteDoc(fb.firestoreModule.doc(fb.firestore, collectionName, id));
      return { ok: true };
    } catch (err) { return { ok: false, message: err.message }; }
  }
  var sb = useLocalMode() ? null : await loadSupabase();
  if (!sb) {
    var items = getLocalCollection(collectionName).filter(function (i) { return String(i.id) !== String(id); });
    setLocalCollection(collectionName, items);
    return { ok: true };
  }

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
  var sb = useLocalMode() ? null : await loadSupabase();
  if (!sb) {
    var items = getLocalCollection(collectionName);
    items.unshift(Object.assign({}, data, {
      id: String(Date.now()),
      status: collectionName === 'newsletterSignups' ? 'subscribed' : 'new',
      created_at: new Date().toISOString()
    }));
    setLocalCollection(collectionName, items);
    return { ok: true };
  }

  try {
    var payload = Object.assign({}, data, {
      created_at: new Date().toISOString(),
      status: collectionName === 'newsletterSignups' ? 'subscribed' : 'new'
    });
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
  var sb = useLocalMode() ? null : await loadSupabase();
  if (!sb) {
    var fb = await loadFirebase();
    if (fb) {
      try {
        var fm = fb.firestoreModule;
        var snapshot = await fm.getDocs(fm.collection(fb.firestore, collectionName));
        var firebaseItems = snapshot.docs.map(function (doc) {
          return Object.assign({ id: doc.id }, doc.data());
        }).filter(function (item) {
          return item.status === 'published' && (!options.filter || Object.entries(options.filter).every(function ([key, value]) {
            return item[key] === value;
          }));
        }).sort(function (a, b) {
          return new Date(b.created_at || 0) - new Date(a.created_at || 0);
        });
        if (options.limit) firebaseItems = firebaseItems.slice(0, options.limit);
        return firebaseItems;
      } catch (err) {
        console.error('[NABA CMS] fetchPublic:', err);
        return [];
      }
    }
    var items = getLocalCollection(collectionName);
    items = items.filter(function (item) {
      return item.status === 'published' && (!options.filter || Object.entries(options.filter).every(function ([key, value]) {
        return item[key] === value;
      }));
    });
    if (options.limit) items = items.slice(0, options.limit);
    return items;
  }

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
    if (error) { console.error('[NABA CMS] fetchPublic: - cms.js:405', error); return []; }
    return data || [];
  } catch (err) {
    console.error('[NABA CMS] fetchPublic: - cms.js:408', err);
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
  var sb = useLocalMode() ? null : await loadSupabase();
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
  var cached = readLocalSettings();
  cached[key] = value;
  writeLocalSettings(cached);

  var sb = useLocalMode() ? null : await loadSupabase();
  if (!sb) return { ok: true, localOnly: true };

  try {
    var { error } = await sb
      .from('site_settings')
      .upsert({ key: key, value: value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (error) {
      return { ok: true, localOnly: true, warning: 'Saved locally (run site_settings migration in Supabase to sync globally: ' + error.message + ')' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: true, localOnly: true, warning: err.message };
  }
}

/* ---- Verified Repo Snapshot Seeding (Local Mode + Live Sync) ---- */
async function loadVerifiedSnapshot() {
  var results = await Promise.all([
    fetch('assets/events.json').then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
    fetch('assets/community_data.json').then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
    fetch('assets/cms_seed_extras.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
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

async function seedLocalDefaults() {
  var all = readLocalData();
  var needs = ['events', 'members', 'news', 'gallery', 'youthHub'].some(function (k) {
    return !Array.isArray(all[k]) || all[k].length === 0;
  });
  if (!needs) return false;
  var snap = await loadVerifiedSnapshot();
  ['events', 'members', 'news', 'gallery', 'youthHub'].forEach(function (k) {
    if (!Array.isArray(all[k]) || all[k].length === 0) {
      all[k] = snap[k] || [];
    }
  });
  writeLocalData(all);
  ['events', 'members', 'news', 'gallery', 'youthHub'].forEach(function (k) {
    notifyLocalListeners(k, all[k]);
  });
  return true;
}

async function syncSiteDataToSupabase() {
  var sb = await loadSupabase();
  if (!sb) {
    await seedLocalDefaults();
    return { ok: true, added: 0, message: 'Local data populated from verified website files.' };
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
  isEnabled:            function () { return true; },  // always true (local-mode is still "enabled")
  isLive:               function () { return !!(window.NABA_SUPABASE_ENABLED || window.NABA_FIREBASE_ENABLED) && !localUser(); },
  login:                login,
  sendMagicLink:        sendMagicLink,
  logout:               logout,
  onAuthChange:         onAuthChange,
  listItems:            listItems,
  addItem:              addItem,
  updateItem:           updateItem,
  deleteItem:           deleteItem,
  submitPublic:         submitPublic,
  fetchPublic:          fetchPublic,
  uploadImage:          uploadImage,
  getSiteSetting:       getSiteSetting,
  setSiteSetting:       setSiteSetting,
  seedLocalDefaults:    seedLocalDefaults,
  syncSiteDataToSupabase: syncSiteDataToSupabase
};


