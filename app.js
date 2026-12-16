const $ = i => document.getElementById(i);
let CH = [];
let S = { solved: [], nick: '' };
try { S = Object.assign(S, JSON.parse(localStorage.getItem('rf')) || {}) } catch (e) { }
const save = () => { try { localStorage.setItem('rf', JSON.stringify(S)) } catch (e) { } };
const el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); n.append(...k); return n };
let currentCat = 'all';

async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') }

function board() {
  const pts = CH.filter(c => S.solved.includes(c.id)).reduce((a, c) => a + c.pts, 0);
  const list = [['player_demo_1', 450], ['player_demo_2', 300], ['player_demo_3', 175]].map(([n, p]) => ({ n, p }));
  list.push({ n: S.nick || 'أنت', p: pts, me: true });
  list.sort((a, b) => b.p - a.p);
  if (!$('rows')) return;
  const mine = CH.filter(c => S.solved.includes(c.id)).length;
  $('pts').textContent = pts; $('cnt').textContent = mine + '/' + CH.length; $('rank').textContent = list.findIndex(r => r.me) + 1;
  $('bar').style.width = (CH.length ? mine / CH.length * 100 : 0) + '%';
  const top = list.slice(0, 3);
  $('podium').replaceChildren(...[1, 0, 2].filter(i => top[i]).map(i => el('div', { className: 'place p' + (i + 1) + (top[i].me ? ' me' : '') },
    el('bdi', { textContent: top[i].n }), el('span', { textContent: top[i].p + ' pts', dir: 'ltr' }), el('div', { className: 'bar', textContent: i + 1 }))));
  $('rows').replaceChildren(...list.slice(3).map((r, i) => { const li = el('li', { className: r.me ? 'me' : '' }, el('span', { className: 'n', textContent: i + 4 }), el('bdi', { textContent: r.n }), el('span', { className: 's', textContent: r.p })); li.style.setProperty('--i', i); return li; }));
}

function isImage(f) { return /\.(png|jpg|jpeg|gif|webp)$/i.test(f) }

const GLYPH = { Crypto: '{ }', Web: '</>', Reverse: '0x', Forensics: '?!', OSINT: '@', General: '$_', Network: '::', Exploitation: '>_' };

function sparks(card) {
  for (let i = 0; i < 22; i++) {
    const p = el('span', { className: 'spark' });
    p.style.setProperty('--a', (i * 360 / 22 + Math.random() * 14) + 'deg');
    p.style.setProperty('--d', (70 + Math.random() * 90) + 'px');
    card.append(p); setTimeout(() => p.remove(), 900);
  }
}

function replay(card, cls) { card.classList.remove('wrong', 'win'); void card.offsetWidth; card.classList.add(cls); }

function render() {
  if (!$('grid')) return;
  $('grid').replaceChildren();
  const filtered = CH.filter(c => currentCat === 'all' || c.cat === currentCat);
  $('empty').hidden = filtered.length > 0;
  filtered.forEach((c, i) => {
    const done = S.solved.includes(c.id);
    const msg = el('p', { className: 'msg', textContent: done ? 'اتحل ✓' : '' });
    msg.setAttribute('role', 'status');
    const inp = el('input', { placeholder: 'RF{...}', autocomplete: 'off', spellcheck: false });
    inp.setAttribute('aria-label', 'flag ' + c.title);
    const form = el('form', {}, inp, el('button', { textContent: 'ابعت' }));
    const parts = [
      el('div', { className: 'tile-head' },
        el('span', { className: 'glyph', textContent: GLYPH[c.cat] || 'RF' }),
        el('div', {}, el('h2', { textContent: c.title }), el('div', { className: 'tags' }, el('span', { textContent: c.cat }), el('span', { textContent: c.level || 'سهل' }))),
        el('div', { className: 'points' }, String(c.pts), el('small', { textContent: 'pts' }))),
      el('p', { textContent: c.desc })
    ];
    if (c.blob) parts.push(el('pre', { textContent: c.blob }));
    if (c.page) parts.push(el('a', { href: c.page, className: 'download', target: '_blank', textContent: '🚀 افتح صفحة التحدي' }));
    if (c.file) {
      if (isImage(c.file)) parts.push(el('img', { src: c.file, className: 'ch-img', alt: c.title }));
      parts.push(el('a', { href: c.file, className: 'download', download: '', target: '_blank', textContent: isImage(c.file) ? '📥 تحميل الصورة' : '📥 تحميل الملف' }));
    }
    parts.push(el('details', {}, el('summary', { textContent: 'تلميح' }), el('p', { textContent: c.hint })), form, msg);
    const card = el('article', { className: 'tile' + (done ? ' done' : '') }, ...parts);
    card.style.setProperty('--i', i);
    if (!/^[0-9a-f]{64}$/.test(c.hash)) { inp.disabled = true; form.querySelector('button').disabled = true; msg.textContent = 'التحدي ده لسه مش جاهز'; }
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (await sha(inp.value.trim()) === c.hash) {
        if (!S.solved.includes(c.id)) S.solved.push(c.id);
        save(); card.classList.add('done'); msg.textContent = 'صح ✓'; replay(card, 'win'); sparks(card); board();
      } else { msg.textContent = 'مش هو، راجع وجرّب تاني'; replay(card, 'wrong'); }
    });
    $('grid').append(card);
  });
}

function renderCards(list, containerId) {
  const grid = $(containerId);
  if (!grid) return;
  grid.replaceChildren();
  if (!list.length) { grid.append(el('p', { className: 'mute', textContent: 'لسه مفيش حاجة هنا.' })); return; }
  list.forEach((item, i) => {
    const card = el('a', { className: 'doc', href: item.file, target: '_blank' },
      el('span', { className: 'glyph', textContent: GLYPH[item.cat] || 'RF' }),
      el('h2', { textContent: item.title }),
      el('p', { textContent: item.desc || '' }),
      el('p', { textContent: [item.cat, item.lab, item.author && 'كتبه: ' + item.author].filter(Boolean).join(' · ') }),
      el('span', { className: 'go', textContent: 'افتح الشرح ←' }));
    card.style.setProperty('--i', i);
    grid.append(card);
  });
}

const PAGES = ['v-home', 'v-ch', 'v-lb', 'v-wr', 'v-tools'];
const BTNS = ['t-home', 't-ch', 't-lb', 't-wr', 't-tools'];
function show(id) {
  PAGES.forEach(v => { const s = $(v); if (s) s.hidden = v !== id; });
  BTNS.forEach((t, i) => { const b = $(t); if (b) b.setAttribute('aria-pressed', PAGES[i] === id); });
}
BTNS.forEach((t, i) => { const b = $(t); if (b) b.onclick = () => { show(PAGES[i]); history.replaceState(null, '', '#' + PAGES[i].slice(2)); }; });
const start = 'v-' + location.hash.slice(1);
if (PAGES.includes(start)) show(start);
window.addEventListener('hashchange', () => { const id = 'v-' + location.hash.slice(1); if (PAGES.includes(id)) { show(id); window.scrollTo(0, 0); } });

document.querySelectorAll('#filters button').forEach(b => {
  b.onclick = () => { document.querySelectorAll('#filters button').forEach(x => x.classList.remove('active')); b.classList.add('active'); currentCat = b.dataset.cat; render(); }
});

if ($('nick')) {
  $('nick').value = S.nick;
  $('nick').oninput = e => { S.nick = e.target.value.trim(); save(); board() };
}

function loadError(id, e) { console.error(e); const g = $(id); if (g) g.textContent = 'مقدرناش نحمّل البيانات. شغّل الموقع من سيرفر، وراجع ملف الـ JSON.'; }

fetch('challenges.json').then(r => r.json()).then(data => { CH = data; render(); board(); }).catch(e => loadError('grid', e));
fetch('writeups.json').then(r => r.json()).then(data => renderCards(data, 'writeups-grid')).catch(e => loadError('writeups-grid', e));
document.querySelectorAll('#subtabs button').forEach(b => {
  b.onclick = () => {
    document.querySelectorAll('#subtabs button').forEach(x => x.classList.toggle('active', x === b));
    document.querySelectorAll('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== b.dataset.sub);
  };
});
fetch('learn.json').then(r => r.json()).then(data => ['paths', 'net', 'linux', 'web'].forEach(g => renderCards(data.filter(x => x.group === g), 'learn-' + g))).catch(e => loadError('learn-paths', e));
fetch('tools.json').then(r => r.json()).then(data => renderCards(data, 'tools-grid')).catch(e => loadError('tools-grid', e));
