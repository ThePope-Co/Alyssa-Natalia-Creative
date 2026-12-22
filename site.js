const ART = 'PLACEHOLDER FOR ALYSSAS AMAZING ART';
const NEED = "(Need Alyssa's words)";
const SIGNATURE = 'M4 42C60 22 120 50 170 40C216 31 234 5 217 5C199 5 201 44 242 42C300 39 344 46 396 22';
const FLICK = 'M4 30C60 14 130 38 200 28C270 19 340 36 396 8';

const one = (s, el = document) => el.querySelector(s);
const all = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const safe = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

const pen = d => `<svg class="pen" viewBox="0 0 400 54" aria-hidden="true"><path pathLength="1" d="${d}"/></svg>`;
const hold = note => `<div class="hold">${ART}<small>(${note})</small></div>`;
const words = (text, label) => text ? safe(text) : `<span class="need">PLACEHOLDER FOR ${label} <em>${NEED}</em></span>`;
const list = (items, count) => items && items.length ? items : Array.from({ length: count }, () => ({}));

function videoTag(file, image) {
  return `<video src="${safe(file)}" ${image ? `poster="${safe(image)}"` : ''} muted loop playsinline preload="metadata" ${calm ? 'controls' : ''}></video>`;
}

function embed(link) {
  const yt = link.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  const vm = link.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?mute=1`;
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?muted=1${vm[2] ? '&h=' + vm[2] : ''}`;
  return '';
}

/* ---------- words and pictures from content.json ---------- */

function fillWords(c) {
  all('[data-words]').forEach(el => {
    const text = c[el.dataset.words], draft = el.dataset.draft;
    el.innerHTML = !text && draft
      ? `${draft} <span class="need"><em>${NEED}</em></span>`
      : words(text, el.dataset.label);
  });
}

function fillHome(c) {
  const landing = one('[data-landing-video]');
  if (!landing) return;
  landing.innerHTML = c.landingVideo ? videoTag(c.landingVideo, c.landingImage) : hold('Video');
  one('[data-headshot]').innerHTML = c.headshot
    ? `<img src="${safe(c.headshot)}" alt="Alyssa Natalia">`
    : '<div class="hold">PLACEHOLDER FOR ALYSSA<small>(Headshot)</small></div>';
  const bio = c.bio && c.bio.some(Boolean) ? c.bio.filter(Boolean) : null;
  const parts = ['BIO: WHO SHE IS', 'BIO: WHAT SHE MAKES AND WHERE IT HAS BEEN SEEN', 'BIO: WHAT IT IS LIKE TO WORK WITH HER'];
  one('[data-bio]').innerHTML = bio
    ? bio.map(p => `<p>${safe(p)}</p>`).join('')
    : parts.map(p => `<p>${words('', p)}</p>`).join('');
  const v = list(c.videos, 5)[0];
  one('[data-feature]').innerHTML = (v.file ? videoTag(v.file, v.image)
    : v.image ? `<img src="${safe(v.image)}" alt="">`
    : hold('Featured video, silent')) + pen(SIGNATURE);
}

function fillPanels(c) {
  const cats = list(c.categories, 4);
  all('[data-panels]').forEach(box => {
    box.innerHTML = cats.map((cat, i) => {
      const cover = (cat.photos || []).find(p => p.file);
      return `<button class="panel lit" data-cat="${i}">
        ${cover ? `<img src="${safe(cover.file)}" alt="" loading="lazy">` : `<span class="hold">${ART}<small>(Photo)</small></span>`}
        <span class="label">${words(cat.name, `CATEGORY ${i + 1} NAME`)}</span>${pen(SIGNATURE)}</button>`;
    }).join('');
    box.addEventListener('click', e => {
      const p = e.target.closest('.panel');
      if (p) openViewer(cats[+p.dataset.cat], +p.dataset.cat, p);
    });
  });
}

function fillVideos(c) {
  const box = one('[data-videos]');
  if (!box) return;
  box.innerHTML = list(c.videos, 5).map((v, i) => {
    const src = v.link ? embed(v.link) : '';
    const frame = src ? `<iframe src="${safe(src)}" title="${safe(v.title || 'Video ' + (i + 1))}" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>`
      : v.file ? videoTag(v.file, v.image)
      : hold('Video ' + (i + 1));
    return `<li><div class="frame">${frame}</div>
      <div class="cap"><div><h2>${words(v.title, `VIDEO ${i + 1} TITLE`)}</h2><p>${words(v.description, `VIDEO ${i + 1} DESCRIPTION`)}</p></div>
      ${src ? '' : '<button class="link" data-sound>Sound off</button>'}</div></li>`;
  }).join('');
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-sound]');
    if (!b) return;
    const turnOn = b.firstChild.nodeValue === 'Sound off';
    all('[data-sound]', box).forEach(x => {
      const on = x === b && turnOn, vid = one('video', x.closest('li'));
      x.firstChild.nodeValue = on ? 'Sound on' : 'Sound off';
      if (vid) vid.muted = !on;
    });
  });
}

/* ---------- photo viewer ---------- */

let viewer, slides = [], shots = [], now = 0, group = '', opener;

function buildViewer() {
  if (!one('[data-panels]')) return;
  viewer = document.createElement('div');
  viewer.className = 'viewer shade';
  viewer.setAttribute('role', 'dialog');
  viewer.setAttribute('aria-modal', 'true');
  viewer.setAttribute('aria-label', 'Photo viewer');
  viewer.innerHTML = `<div class="stage"></div><p class="words"></p>
    <div class="tools"><button class="link" data-close>Close</button><span class="count" aria-live="polite"></span>
    <div><button class="link" data-prev>Previous</button><button class="link" data-next>Next</button></div></div>`;
  document.body.append(viewer);
  one('[data-close]').onclick = closeViewer;
  one('[data-prev]').onclick = () => show(now - 1);
  one('[data-next]').onclick = () => show(now + 1);

  let start = null;
  const stage = one('.stage');
  stage.addEventListener('pointerdown', e => { start = e.clientX; });
  stage.addEventListener('pointerup', e => {
    if (start !== null && Math.abs(e.clientX - start) > 40) show(now + (e.clientX < start ? 1 : -1));
    start = null;
  });
  document.addEventListener('keydown', e => {
    if (!viewer.classList.contains('open')) return;
    if (e.key === 'ArrowRight') show(now + 1);
    if (e.key === 'ArrowLeft') show(now - 1);
    if (e.key === 'Escape') closeViewer();
    if (e.key === 'Tab') {
      const f = all('button', viewer), i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
}

function openViewer(cat, i, from) {
  const real = (cat.photos || []).filter(p => p.file);
  shots = real.length ? real : list(cat.photos, 4);
  group = cat.name || `Category ${i + 1}`;
  opener = from;
  one('.stage').innerHTML = shots.map((p, n) => `<div class="slide">${p.file
    ? `<img data-src="${safe(p.file)}" alt="${safe(p.caption || group)}" draggable="false">`
    : hold('Photo ' + (n + 1))}</div>`).join('');
  slides = all('.slide');
  show(0);
  viewer.classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => one('[data-next]').focus({ preventScroll: true }), 60);
}

function show(n) {
  const total = slides.length;
  now = (n + total) % total;
  slides.forEach((s, i) => {
    s.classList.toggle('on', i === now);
    s.setAttribute('aria-hidden', i !== now);
    const img = one('img[data-src]', s);
    if (img && (i === now || i === (now + 1) % total)) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
  });
  const shot = shots[now];
  one('.words').innerHTML = shot.file && !shot.caption ? '' : words(shot.caption, `PHOTO ${now + 1} CAPTION`);
  one('.count').textContent = `${group}, ${now + 1} of ${total}`;
}

function closeViewer() {
  viewer.classList.remove('open');
  document.body.style.overflow = '';
  if (opener) opener.focus({ preventScroll: true });
}

/* ---------- movement ---------- */

function drawStrokes() {
  all('.link').forEach(el => el.insertAdjacentHTML('beforeend', pen(FLICK)));
  const rule = one('.rule');
  if (!rule) return;
  rule.innerHTML = pen(SIGNATURE);
  const check = () => {
    const y = rule.getBoundingClientRect().top;
    if (y < innerHeight - 40 && one('.front').getBoundingClientRect().bottom < y) rule.classList.add('drawn');
  };
  addEventListener('scroll', check, { passive: true });
}

function playVideos() {
  if (calm || !('IntersectionObserver' in window)) return;
  const watch = new IntersectionObserver(seen => seen.forEach(s => {
    if (s.isIntersecting) s.target.play().catch(() => {});
    else s.target.pause();
  }), { threshold: .25 });
  all('video').forEach(v => watch.observe(v));
}

function smoothScroll() {
  const down = one('.down');
  if (down) down.addEventListener('click', e => {
    e.preventDefault();
    one('#preview').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  });
}

async function loadLogo() {
  const spot = one('[data-logo]');
  if (!spot) return;
  try {
    const r = await fetch('logo.svg');
    if (!r.ok) return;
    spot.innerHTML = await r.text();
    setTimeout(() => spot.classList.add('drawn'), 400);
  } catch { /* the written name stays in place */ }
}

/* ---------- contact form ---------- */

function setUpForm(c) {
  const form = one('#form');
  if (!form) return;
  const note = one('#note');
  form.addEventListener('input', () => { note.textContent = ''; });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const stop = (text, id) => { note.textContent = text; one(id).focus(); };
    if (!one('#want-photos').checked && !one('#want-videos').checked) return stop('Choose photos, videos, or both.', '#want-photos');
    if (!one('#who').value.trim()) return stop('Add your name.', '#who');
    if (!/^\S+@\S+\.\S+$/.test(one('#mail').value.trim())) return stop('Add a valid email address.', '#mail');
    if (!one('#project').value.trim()) return stop('Add a few words about your project.', '#project');
    if (!c.formAddress) {
      note.innerHTML = `${words(c.thankYou, 'THANK-YOU MESSAGE')}<br>The form is not connected yet, so nothing was sent.`;
      return;
    }
    note.textContent = 'Sending...';
    try {
      const r = await fetch(c.formAddress, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error();
      form.reset();
      note.innerHTML = words(c.thankYou, 'THANK-YOU MESSAGE');
    } catch {
      note.textContent = 'That did not send. Please try again.';
    }
  });
}

/* ---------- start ---------- */

async function start() {
  let c = {};
  try {
    const text = await (await fetch('content.json', { cache: 'no-cache' })).text();
    try { c = JSON.parse(text); }
    catch { document.body.insertAdjacentHTML('afterbegin', '<p style="padding:12px 20px;background:#e95c2a;color:#111214">content.json has a typo, so the placeholders are showing. Look for a missing comma or quotation mark.</p>'); }
  } catch { /* opened straight from a folder: placeholders only */ }
  fillWords(c);
  fillHome(c);
  fillPanels(c);
  fillVideos(c);
  buildViewer();
  setUpForm(c);
  drawStrokes();
  playVideos();
  smoothScroll();
  loadLogo();
}
start();
