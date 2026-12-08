/* =====================================================================
   NABA — public content renderer
   Injects published Events / News / Gallery / Directory items
   from the configured backend into the existing static pages.
   No-ops completely if Supabase isn't configured — the static
   content already on each page is the fallback, always.
   ===================================================================== */
import {} from "./cms.js"; // ensures load order isn't required; cms.js attaches window.nabaCMS itself

function waitForCMS(){
  return new Promise(function(resolve){
    (function check(){
      if (window.nabaCMS) resolve(window.nabaCMS);
      else setTimeout(check, 30);
    })();
  });
}

function fmtDate(ts){
  try{
    var d = ts && ts.toDate ? ts.toDate() : new Date(ts);
    return { day: d.toLocaleDateString('en-GB',{day:'2-digit'}), month: d.toLocaleDateString('en-GB',{month:'short'}) };
  }catch(e){ return { day:'—', month:'' }; }
}

function normText(s){ return String(s||'').replace(/\s+/g,' ').trim().toLowerCase(); }

function existingTitles(container, selector){
  var map = {};
  container.querySelectorAll(selector).forEach(function(el){
    var k = normText(el.textContent);
    if (k) map[k] = true;
  });
  return map;
}

async function renderEvents(cms){
  var listEl = document.getElementById('eventList');
  if (!listEl) return;
  var items = await cms.fetchPublic('events');
  if (!items.length) return;
  var seen = existingTitles(listEl, 'h3, .faq-q span:first-child');
  var isGrid = listEl.classList.contains('event-grid');
  document.querySelectorAll('[data-dynamic-event]').forEach(function(n){ n.remove(); });
  items.forEach(function(ev){
    var key = normText(ev.title);
    if (isGrid && key) {
      Array.prototype.forEach.call(listEl.querySelectorAll('.event-card:not([data-dynamic-event])'), function(card){
        var title = card.querySelector('h3');
        if (title && normText(title.textContent) === key) {
          card.remove();
          delete seen[key];
        }
      });
    }
    if (!key || seen[key]) return;
    seen[key] = true;
    var el = document.createElement(isGrid ? 'article' : 'div');
    if (isGrid) {
      var img = ev.image_url || ev.imageUrl || 'assets/culturalweek.jpg';
      var desc = ev.description || 'Details available from NABA.';
      var media = ev.video_url
        ? '<video src="'+escapeAttr(ev.video_url)+'" controls preload="metadata" aria-label="'+escapeAttr(ev.title||'Event video')+'"></video>'
        : '<img src="'+escapeAttr(img)+'" alt="'+escapeAttr(ev.image_alt||ev.title||'')+'" loading="lazy">';
      el.className = 'event-card';
      el.setAttribute('data-dynamic-event','1');
      el.innerHTML =
        '<div class="event-card__media">'+media+'</div>' +
        '<div class="event-card__body">' +
          '<div class="event-card__meta"><span>'+escapeHtml(ev.date||'')+'</span><span>'+escapeHtml(ev.location||'Scotland')+'</span></div>' +
          '<h3>'+escapeHtml(ev.title||'Untitled event')+'</h3>' +
          '<p>'+escapeHtml(desc)+'</p>' +
        '</div>';
    } else {
      el.className = 'faq-item';
      el.setAttribute('data-dynamic-event','1');
      el.innerHTML = '<button class="faq-q" aria-expanded="false"><span>' +
        (ev.date ? escapeHtml(ev.date) + ' — ' : '') + escapeHtml(ev.title||'Untitled event') +
        '</span><span class="plus">+</span></button>' +
        '<div class="faq-a"><p>' + escapeHtml(ev.description||'') +
        (ev.location ? ' <strong>(' + escapeHtml(ev.location) + ')</strong>' : '') + '</p></div>';
      var btn = el.querySelector('.faq-q');
      btn.addEventListener('click', function(){
        var wasOpen = el.classList.contains('open');
        el.parentElement.querySelectorAll('.faq-item').forEach(function(i){ i.classList.remove('open'); i.querySelector('.faq-q').setAttribute('aria-expanded','false'); });
        if(!wasOpen){ el.classList.add('open'); btn.setAttribute('aria-expanded','true'); }
      });
    }
    listEl.prepend(el);
  });
}

async function renderNews(cms){
  var grid = document.getElementById('mediaGrid');
  if (!grid) return;
  var items = await cms.fetchPublic('news');
    document.querySelectorAll('.media-card[data-dynamic]').forEach(function(n){ n.remove(); });
    var seen = existingTitles(grid, '.media-card h3');
    items.forEach(function(n){
      var key = normText(n.title);
      if (!key || seen[key]) return;
      seen[key] = true;
      var img = n.image_url || n.imageUrl;
      var el = document.createElement('div');
      el.className = 'media-card reveal in';
      el.setAttribute('data-dynamic','1');
      el.innerHTML =
        (img ? '<img src="'+escapeAttr(img)+'" alt="'+escapeAttr(n.image_alt||n.title||'')+'">' : '') +
        '<div class="mc-body"><div class="mc-tag">'+escapeHtml(n.tag||'News')+'</div>' +
        '<h3>'+escapeHtml(n.title||'Untitled')+'</h3>' +
        '<p>'+escapeHtml(n.excerpt || n.body || '')+'</p>' +
        (n.body && n.excerpt && n.body !== n.excerpt ? '<div class="expand-content"><p>'+escapeHtml(n.body)+'</p></div><button type="button" class="read-more-btn" aria-expanded="false">Read more →</button>' : '') +
        '</div>';
      grid.prepend(el);
    });
}

async function renderGallery(cms){
  var grid = document.getElementById('galleryGrid');
  if (!grid) return;
  var items = await cms.fetchPublic('gallery');
    document.querySelectorAll('.gallery-item[data-dynamic]').forEach(function(n){ n.remove(); });
    var seen = existingTitles(grid, '.gallery-item figcaption');
    items.forEach(function(g){
      var img = g.image_url || g.imageUrl;
      var key = normText(g.caption);
      if (!img || (key && seen[key])) return;
      if (key) seen[key] = true;
      var fig = document.createElement('figure');
      fig.className = 'gallery-item reveal in';
      fig.setAttribute('data-dynamic','1');
      fig.innerHTML = '<img src="'+escapeAttr(img)+'" alt="'+escapeAttr(g.image_alt||g.caption||'')+'" loading="lazy">' +
        '<figcaption>'+escapeHtml(g.caption||'')+'</figcaption>';
      grid.prepend(fig);
    });
}

async function renderMembers(cms){
  var grid = document.getElementById('dirGrid') || document.getElementById('bizGrid');
  if (!grid) return;
  var items = await cms.fetchPublic('members');
  var isBizGrid = grid.id === 'bizGrid';
    document.querySelectorAll('[data-dynamic-member]').forEach(function(n){ n.remove(); });
    var seen = existingTitles(grid, '.biz-card__title, .dir-card h3');
    items.forEach(function(m){
      var key = normText(m.name);
      if (!key || seen[key]) return;
      seen[key] = true;
      var img = m.image_url || m.imageUrl || 'assets/food-spread.jpg';
      var el = document.createElement('div');
      if (isBizGrid) {
        el.className = 'biz-card';
        el.setAttribute('data-dynamic-member','1');
        el.innerHTML =
          '<div class="biz-card__img">' +
          '<img src="'+escapeAttr(img)+'" alt="'+escapeAttr(m.image_alt||m.name||'')+'" loading="lazy">' +
          (m.location ? '<span class="biz-card__badge">'+escapeHtml(m.location)+'</span>' : '') +
          '</div>' +
          '<div class="biz-card__body">' +
          '<div>' +
          '<div class="biz-card__tags"><span class="biz-tag">'+escapeHtml(m.category||'Business')+'</span></div>' +
          '<h3 class="biz-card__title">'+escapeHtml(m.name||'Untitled')+'</h3>' +
          '<p class="biz-card__desc">'+escapeHtml(m.description||'')+'</p>' +
          '</div>' +
          '<div class="biz-card__actions">' +
          (m.phone ? '<a class="biz-btn biz-btn--primary" href="tel:'+escapeAttr(m.phone.replace(/\s+/g,''))+'"><span>Call '+escapeHtml(m.phone)+'</span></a>' : '') +
          (m.website ? '<a class="biz-btn" href="'+escapeAttr(m.website)+'" target="_blank" rel="noopener"><span>Website &rarr;</span></a>' : '') +
          '</div></div>';
      } else {
        el.className = 'dir-card card reveal in';
        el.setAttribute('data-dynamic-member','1');
        el.innerHTML =
          (img ? '<div class="dir-card__img"><img src="'+escapeAttr(img)+'" alt="'+escapeAttr(m.image_alt||m.name||'')+'"></div>' : '') +
          '<div class="dir-card__body">' +
          '<span class="tag">'+escapeHtml(m.category||'Business')+'</span>' +
          '<h3>'+escapeHtml(m.name||'Untitled')+'</h3>' +
          '<p>'+escapeHtml(m.description||'')+'</p>' +
          (m.location ? '<p class="muted" style="font-size:0.8rem;">'+escapeHtml(m.location)+'</p>' : '') +
          (m.website ? '<p style="margin-top:8px;"><a href="'+escapeAttr(m.website)+'" target="_blank" rel="noopener" class="link-btn">Visit Website &rarr;</a></p>' : '') +
          '</div>';
      }
      grid.prepend(el);
    });
}

async function renderYouthHub(cms){
  var grid = document.querySelector('#resources .resource-grid');
  if (!grid) return;
  var items = await cms.fetchPublic('youthHub');
    document.querySelectorAll('.resource-card[data-dynamic]').forEach(function(n){ n.remove(); });
    var seen = existingTitles(document.getElementById('resources'), '.resource-card h4');
    items.forEach(function(y){
      var key = normText(y.title);
      if (!key || seen[key]) return;
      seen[key] = true;
      var el = document.createElement('a');
      el.className = 'resource-card reveal in';
      el.setAttribute('data-dynamic','1');
      el.href = y.link || '#';
      if (y.link) { el.target = '_blank'; el.rel = 'noopener'; }
      el.innerHTML =
        '<span class="rc-tag">'+escapeHtml(y.category||'Opportunity')+'</span>' +
        '<h4>'+escapeHtml(y.title||'Untitled')+'</h4>' +
        '<p>'+escapeHtml(y.description||'')+'</p>' +
        (y.deadline ? '<p class="muted" style="font-size:0.75rem;margin-top:4px;">Deadline: '+escapeHtml(y.deadline)+'</p>' : '');
      grid.prepend(el);
    });
}

function escapeHtml(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function escapeAttr(s){ return escapeHtml(s); }

(async function(){
  var cms = await waitForCMS();
  if (!cms.isEnabled()) return;
  renderEvents(cms);
  renderNews(cms);
  renderGallery(cms);
  renderMembers(cms);
  renderYouthHub(cms);
})();
