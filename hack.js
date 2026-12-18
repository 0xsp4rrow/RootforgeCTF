(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const page = location.pathname.split('/').pop() || 'index.html';

  // progress bar
  const bar = make('div', { id: 'progress' }); document.body.append(bar);

  // boot screen: home page only, once per visit
  let booted = false; try { booted = sessionStorage.getItem('rf-boot') } catch (e) { }
  if (!calm && !booted && document.getElementById('v-home') && !location.hash) {
    const b = make('div', { id: 'boot' }); b.onclick = () => b.classList.add('off'); document.body.append(b);
    try { sessionStorage.setItem('rf-boot', '1') } catch (e) { }
    (async () => { for (const l of ['[*] booting rootforge...', '[*] loading challenges', '[+] forge is hot', '[+] access granted', '', '> click to skip']) { b.textContent += l + '\n'; await wait(240) } await wait(300); b.classList.add('off') })();
  }

  // glitch headings (plain text only)
  document.querySelectorAll('h1').forEach(h => { if (!h.children.length) { h.classList.add('glitch'); h.dataset.t = h.textContent } });

  // tool and lesson pages: terminal windows, demo shell, copy buttons
  const sections = [...document.querySelectorAll('.wrap>section[id]:not([id^="v-"])')];
  if (sections.length) {
    const name = page.replace('.html', '');
    sections.forEach(s => {
      const top = make('div', { className: 'bar' });
      top.append(make('i'), make('i'), make('i'), make('span', { textContent: 'root@forge:~/' + name + '/' + s.id }));
      const inner = make('div', { className: 'in' }); inner.append(...s.childNodes);
      s.append(top, inner); s.classList.add('pane');
    });
    document.querySelectorAll('.pane pre').forEach(p => {
      const text = p.textContent, b = make('button', { className: 'copy', textContent: 'copy' });
      b.onclick = () => navigator.clipboard.writeText(text).then(() => { b.textContent = 'copied ✓'; setTimeout(() => b.textContent = 'copy', 1200) }, () => b.textContent = 'select manually');
      p.append(b);
    });
    const demos = {
      linux: ['ls -la', '-rwxr-xr-x  script.sh'],
      networks: ['ping -c 1 127.0.0.1', '1 packets transmitted, 1 received'],
      'path-beginner': ['cat roadmap.txt', 'linux > network > general > crypto'],
      'path-web': ['cat roadmap.txt', 'http > devtools > owasp > tools']
    };
    const d = demos[name], nav = document.querySelector('.wrap>nav');
    if (d && nav) {
      const box = make('div', { className: 'demo' }), shell = make('div', { className: 'shell' }), cur = make('span', { className: 'cur' });
      shell.append(make('small', { textContent: '# example output, nothing is run\n' }), cur);
      box.append(shell); nav.before(box);
      const type = async s => cur.before(s);
      (async () => {
        await type('$ ');
        if (calm) { await type(d[0]) } else for (const ch of d[0]) { await type(ch); await wait(45) }
        for (const l of d.slice(1)) { if (!calm) await wait(350); await type('\n' + l) }
      })();
    }
  }

  // reveal on scroll (content is visible even if this never runs)
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in-view'); seen.unobserve(e.target); e.target.addEventListener('animationend', () => e.target.classList.remove('in-view'), { once: true }) } }));
    document.querySelectorAll('.pane,.card,.steps li,blockquote,.cta,.intro .term').forEach(n => seen.observe(n));
  }

  // scroll progress and active section link
  const links = [...document.querySelectorAll('.wrap>nav a[href^="#"]')];
  addEventListener('scroll', () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
    let id = ''; sections.forEach(s => { if (s.getBoundingClientRect().top < 140) id = s.id });
    links.forEach(a => a.classList.toggle('on', a.hash === '#' + id));
  }, { passive: true });

  // code rain
  if (!calm) {
    const c = make('canvas', { id: 'rain' }); c.setAttribute('aria-hidden', 'true'); document.body.prepend(c);
    const x = c.getContext('2d'), set = '01<>{}$#/'; let drops = [];
    const size = () => { c.width = innerWidth; c.height = innerHeight; drops = Array.from({ length: Math.ceil(c.width / 18) }, () => Math.random() * c.height / 18) };
    size(); addEventListener('resize', size);
    setInterval(() => {
      if (document.hidden) return;
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = 'source-over'; x.fillStyle = '#ff7a29'; x.font = '14px monospace';
      drops.forEach((y, i) => { x.fillText(set[Math.floor(Math.random() * set.length)], i * 18, y * 18); drops[i] = y * 18 > c.height && Math.random() > .975 ? 0 : y + 1 });
    }, 75);
  }
})();
