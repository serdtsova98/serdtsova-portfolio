// Живое приложение Magnum Club: само показывает главное, а если его тронуть – отдаёт управление
(() => {
  // Ползунок «было и стало». onDrag срабатывает, когда границу двигает человек
  const cutter = (box, handle, onDrag = () => {}) => {
    const device = $('.device', box);
    const range = $('.cut__range', box);
    let move;
    const put = (v) => {
      box.x = Math.max(0, Math.min(100, v));
      box.style.setProperty('--x', box.x);
      box.classList.toggle('is-edge', box.x < 1 || box.x > 99);
      range.value = box.x;
      box.dispatchEvent(new Event('cut'));
    };
    const stop = () => cancelAnimationFrame(move);
    const glide = (to, from = box.x, ms = 1000) => {
      stop();
      if (calm || from === to) return put(to);
      const start = performance.now();
      (function tick(now) {
        const t = Math.min(1, Math.max(0, now - start) / ms);
        put(from + (to - from) * (1 - (1 - t) ** 3));
        if (t < 1) move = requestAnimationFrame(tick);
      })(start);
    };
    const drag = (e) => {
      const r = device.getBoundingClientRect();
      put((e.clientX - r.left - device.clientLeft) / device.clientWidth * 100);
    };
    handle.addEventListener('pointerdown', (e) => { stop(); handle.setPointerCapture(e.pointerId); onDrag(); drag(e); });
    handle.addEventListener('pointermove', (e) => { if (handle.hasPointerCapture(e.pointerId)) { onDrag(); drag(e); } });
    range.addEventListener('input', () => { const v = +range.value; stop(); onDrag(); put(v); });
    put(0);
    return { put, glide, stop };
  };
  const pinFor = (li, n, body) => {
    const pin = document.createElement('span');
    pin.className = 'pin';
    pin.textContent = n;
    pin.setAttribute('aria-hidden', 'true');
    if (li.dataset.y) pin.style.setProperty('--y', li.dataset.y);
    body.append(pin);
    [pin, li].forEach((el) => {
      el.addEventListener('pointerenter', () => { pin.classList.add('is-hot'); li.classList.add('is-hot'); });
      el.addEventListener('pointerleave', () => { pin.classList.remove('is-hot'); li.classList.remove('is-hot'); });
    });
    return pin;
  };

  const app = $('.app');
  const phone = $('.app__phone', app);
  const pages = $$('.app__page', app);
  const tabs = $$('.app__tabs button', app);
  const scan = $('.app__page--scan', app);
  const pops = $$('.app__pop', app);
  const notes = $$('[data-lift]', app);
  const home = $('[data-page="home"] .app__scroll', app);
  const tap = $('.live__tap', app);
  const unit = () => home.clientWidth / 375;

  let found;
  const open = (name) => {
    clearTimeout(found);
    pages.forEach((p) => {
      const on = p.dataset.page === name || (name === 'scan' && p.dataset.page === 'home');
      p.classList.toggle('is-open', on);
      p.inert = p.dataset.page !== name;
    });
    tabs.forEach((t) => t.setAttribute('aria-pressed', t.dataset.go === name));
    scan.classList.remove('is-found');
    place();
    if (name === 'scan') found = setTimeout(() => scan.classList.add('is-found'), calm ? 0 : 1500);
  };
  const note = (name) => notes.forEach((n) => n.setAttribute('aria-pressed', n.dataset.lift === name));
  const lift = (name) => {
    pops.forEach((p) => p.classList.toggle('is-up', p.dataset.pop === name));
    phone.classList.toggle('is-lift', !!name);
  };
  const pins = notes.map((n, k) => pinFor(n, k + 1, phone));
  const place = () => {
    pops.forEach((p) => p.style.setProperty('--y', home.scrollTop + 'px'));
    const main = home.parentElement.classList.contains('is-open') && !scan.classList.contains('is-open');
    pins.forEach((pin, k) => {
      const top = notes[k].dataset.top;
      // Метка едет вместе с блоком и прячется, когда его не видно
      const y = top ? 89 + +top - home.scrollTop / (unit() || 1) : 0;
      if (top) pin.style.setProperty('--y', Math.max(8, Math.min(88, y / 8.12)));
      pin.classList.toggle('is-off', !main || phone.x > 94 || (!!top && (y < 110 || y > 710)));
    });
  };
  const cut = cutter(phone, $('.cut__grip', phone), () => {
    take();
    if (!home.parentElement.classList.contains('is-open') || scan.classList.contains('is-open')) open('home');
    home.scrollTop = 0;
  });
  phone.addEventListener('cut', () => place());
  home.addEventListener('scroll', place, { passive: true });
  new ResizeObserver(place).observe(home);

  let show = 0;          // номер показа: сменился – прошлый останавливается
  let visible = false;
  let active = true;     // открыта вкладка «Главная»
  let byHand = false;
  let over = false;
  let idle;
  const COUPON = 760;    // докуда листать, чтобы купон встал в середину экрана
  const director = () => {
    const id = ++show;
    const check = () => { if (id !== show) throw 0; };
    const wait = async (ms) => { await new Promise((r) => setTimeout(r, ms)); check(); };
    const slide = (to, ms) => new Promise((done, stop) => {
      const from = home.scrollTop;
      const start = performance.now();
      if (calm || Math.abs(from - to) < 1) { home.scrollTop = to; return done(); }
      requestAnimationFrame(function step(now) {
        if (id !== show) return stop(0);
        const t = Math.min(1, Math.max(0, now - start) / ms);
        home.scrollTop = from + (to - from) * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
        if (t < 1) requestAnimationFrame(step); else done();
      });
    });
    return { wait, slide };
  };
  const press = async (x, y, wait) => {
    const at = `translate(${x * unit()}px, ${y * unit()}px)`;
    tap.animate([{ transform: at + ' scale(1.7)', opacity: 0 }, { transform: at + ' scale(1)', opacity: 1, offset: 0.45 }, { transform: at + ' scale(.8)', opacity: 1, offset: 0.65 }, { transform: at + ' scale(1.3)', opacity: 0 }], { duration: 900, easing: 'ease-out' });
    await wait(520);
  };
  // Одна сцена: подпись слева и то, что происходит в телефоне
  const scene = async (name, { wait, slide }, byTap) => {
    lift();
    if (!home.parentElement.classList.contains('is-open') || scan.classList.contains('is-open')) { open('home'); await wait(300); }
    note(name);
    if (name === 'scan') {
      if (byTap) await press(187, 750, wait);
      open('scan');
      await wait(4200);
    } else {
      await slide(name === 'coupon' ? COUPON * unit() : 0, 1200);
      await wait(200);
      lift(name);
      await wait(2300);
      lift();
      await wait(600);
    }
  };
  const quiet = (stop) => { if (stop !== 0) throw stop; };
  const play = async () => {
    const d = director();
    try {
      // Круг: сравнение со старым экраном, потом показ нового
      for (;;) {
        note(null);
        if (!home.parentElement.classList.contains('is-open') || scan.classList.contains('is-open')) open('home');
        await d.slide(0, 900);
        await d.wait(500);
        cut.glide(50);
        await d.wait(4500);
        cut.glide(0);
        await d.wait(1400);
        for (const name of ['card', 'disc', 'coupon', 'scan']) await scene(name, d, true);
      }
    } catch (stop) { quiet(stop); }
  };
  const halt = () => { show++; tap.getAnimations().forEach((a) => a.cancel()); };
  const rest = () => {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (over) return rest();
      byHand = false;
      if (visible && active && !calm) play();
    }, 6000);
  };
  const take = () => {
    if (!byHand) { byHand = true; halt(); lift(); }
    rest();
  };
  ['pointerdown', 'wheel', 'keydown'].forEach((n) => phone.addEventListener(n, take, { passive: true }));
  app.addEventListener('pointermove', (e) => { over = e.pointerType === 'mouse' && !!e.target.closest('.app__phone, .duel__lists'); });
  app.addEventListener('pointerleave', () => { over = false; });
  home.addEventListener('scroll', () => { if (byHand) rest(); }, { passive: true });

  app.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go) { take(); cut.glide(0, phone.x, 400); note(go.dataset.go === 'scan' ? 'scan' : null); return open(go.dataset.go); }
    const pick = e.target.closest('[data-lift]');
    if (!pick) return;
    byHand = true;
    halt();
    cut.glide(0, phone.x, 400);
    scene(pick.dataset.lift, director()).catch(quiet);
    rest();
  });
  phone.addEventListener('keydown', (e) => { if (e.key === 'Escape' && scan.classList.contains('is-open')) open('home'); });

  cut.put(calm ? 50 : 100);
  // Вкладка «Главная» открылась или закрылась
  const live = (on) => {
    active = on;
    clearTimeout(idle);
    halt();
    lift();
    if (!on) return;
    byHand = false;
    note(null);
    open('home');
    home.scrollTop = 0;
    cut.stop();
    cut.put(calm ? 50 : 100);
    if (visible && !calm) play();
  };
  if (!calm) new IntersectionObserver(([e]) => {
    if (e.isIntersecting === visible) return;
    visible = e.isIntersecting;
    if (visible && active && !byHand) play();
    if (!visible) { halt(); lift(); }
  }, { threshold: 0.6 }).observe(phone);

  // Своя полоска прокрутки вбок: видна всегда, её можно тянуть
  $$('.map, .trip').forEach((el) => {
    const side = document.createElement('div');
    side.className = 'side';
    el.before(side);
    const bar = document.createElement('div');
    bar.className = 'side__bar';
    bar.setAttribute('aria-hidden', 'true');
    const thumb = document.createElement('i');
    bar.append(thumb);
    side.append(el, bar);
    const sync = () => {
      const more = el.scrollWidth - el.clientWidth;
      bar.hidden = more < 2;
      side.classList.toggle('is-long', more >= 2);
      if (more < 2) return;
      const size = bar.clientWidth * el.clientWidth / el.scrollWidth;
      thumb.style.width = `${size}px`;
      thumb.style.transform = `translateX(${(bar.clientWidth - size) * el.scrollLeft / more}px)`;
    };
    let grab = 0;
    const drag = (e) => {
      const free = bar.clientWidth - thumb.offsetWidth;
      el.scrollLeft = (e.clientX - bar.getBoundingClientRect().left - grab) / free * (el.scrollWidth - el.clientWidth);
    };
    bar.addEventListener('pointerdown', (e) => {
      const r = thumb.getBoundingClientRect();
      const on = e.clientX >= r.left && e.clientX <= r.right;
      grab = on ? e.clientX - r.left : r.width / 2;
      bar.setPointerCapture(e.pointerId);
      bar.classList.add('is-drag');
      el.style.scrollSnapType = 'none';
      if (!on) drag(e);
    });
    bar.addEventListener('pointermove', (e) => { if (bar.hasPointerCapture(e.pointerId)) drag(e); });
    bar.addEventListener('lostpointercapture', () => { bar.classList.remove('is-drag'); el.style.scrollSnapType = ''; });
    el.addEventListener('scroll', sync, { passive: true });
    new ResizeObserver(sync).observe(el);
    sync();
  });

  // Блоки, которые оживают, когда до них долистали
  $$('.steps, .trip').forEach((el) => {
    if (calm || !('IntersectionObserver' in window)) return el.classList.add('is-on');
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); el.classList.add('is-on'); } }, { threshold: 0.35 });
    o.observe(el);
  });

  // Было и стало: экран выбирают сверху, метки на телефоне связаны с пояснениями
  const duel = $('#redesign');
  const body = $('.duel__phone:not(.app__phone)', duel);
  const lists = $$('.duel__lists ol', duel);
  const edge = cutter(body, body, () => { clearTimeout(timer); duel.classList.remove('is-wait'); });
  lists.filter((l) => l.dataset.shot !== 'home').forEach((list) => $$('li', list).forEach((li, k) => {
    li.pin = pinFor(li, k + 1, body);
    li.pin.style.setProperty('--d', `${calm ? 0 : k * 0.14}s`);
    li.pin.hidden = list.inert;
  }));
  // Если новый экран полностью закрыт старым, метки прячутся
  body.addEventListener('cut', () => $$('.pin', body).forEach((p) => p.classList.toggle('is-off', body.x > 94)));
  let turn = 0;
  let timer;
  // Сначала старый экран, потом граница едет и появляются метки
  const reveal = () => {
    clearTimeout(timer);
    const rest = +(lists.find((l) => !l.inert).dataset.rest || 50);
    if (calm) { duel.classList.remove('is-wait'); return edge.put(rest); }
    duel.classList.add('is-wait');
    edge.stop();
    edge.put(100);
    timer = setTimeout(() => {
      edge.glide(rest);
      timer = setTimeout(() => duel.classList.remove('is-wait'), 700);
    }, 700);
  };
  $$('button[data-shot]', duel).forEach((b) => b.addEventListener('click', async () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    const mine = ++turn;
    clearTimeout(timer);
    $$('button[data-shot]', duel).forEach((o) => o.setAttribute('aria-pressed', o === b));
    lists.forEach((l) => { l.inert = l.dataset.shot !== b.dataset.shot; });
    if (b.dataset.shot === 'home') {
      edge.stop();
      duel.classList.remove('is-wait');
      body.inert = true;
      phone.inert = false;
      return live(true);
    }
    if (active) live(false);
    const screen = $('.device', body);
    screen.classList.add('is-swap');
    if (!body.inert) duel.classList.add('is-wait');
    const url = (s) => `img/magnum/${b.dataset.shot}-${s}.webp`;
    const load = ['before', 'after'].map((s) => { const i = new Image(); i.src = url(s); return i.decode().catch(() => {}); });
    await Promise.all([...load, new Promise((r) => setTimeout(r, calm ? 0 : 200))]);
    if (mine !== turn) return;
    [['before', 'до'], ['after', 'после']].forEach(([s, word]) => {
      const i = $(`.duel__${s}`, body);
      i.src = url(s);
      i.alt = `${b.textContent} ${word} редизайна`;
    });
    lists.forEach((l) => $$('li', l).forEach((li) => { if (li.pin) li.pin.hidden = l.inert; }));
    phone.inert = true;
    body.inert = false;
    screen.classList.remove('is-swap');
    reveal();
  }));
  // Карта приложения: линии от блока к блоку и огонёк, который бежит по пути входа
  const map = $('.map__in');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'map__wires');
  svg.setAttribute('aria-hidden', 'true');
  map.prepend(svg);
  const spot = (el) => {
    let x = 0, y = 0;
    for (let n = el; n !== map; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return { x, y, r: x + el.offsetWidth, b: y + el.offsetHeight, cx: x + el.offsetWidth / 2, cy: y + el.offsetHeight / 2 };
  };
  const line = (d, name = '') => {
    const p = document.createElementNS(svg.namespaceURI, 'path');
    p.setAttribute('d', d);
    if (name) { p.setAttribute('class', name); p.setAttribute('pathLength', 100); }
    svg.append(p);
    return p;
  };
  let runs = [];
  let seen = false;
  const draw = () => {
    runs.forEach((a) => a.cancel());
    svg.replaceChildren();
    const main = $('#map-main');
    const ways = [];
    $$('[data-to]', map).forEach((from) => from.dataset.to.split(' ').forEach((id) => {
      const a = spot(from);
      const b = spot($('#map-' + id));
      // Соседний ряд: линия мягко уходит вверх или вниз, конец сдвинут, чтобы два входа не слились
      const y = id === 'main' ? b.cy + (a.cy < b.cy ? -10 : 10) : b.cy;
      const x = Math.max(a.r, b.x - 26);
      const mid = (x + b.x) / 2;
      ways.push(`M${a.r} ${a.cy} H${x} C${mid} ${a.cy} ${mid} ${y} ${b.x} ${y}`);
    }));
    const m = spot(main);
    const heads = $$('.map__tabs > div', map).map(spot);
    const bar = heads[0].y - 26;
    heads.forEach((h) => {
      const side = Math.sign(h.cx - m.cx) * Math.min(12, Math.abs(h.cx - m.cx));
      ways.push(`M${m.cx} ${m.b} V${bar - 12} Q${m.cx} ${bar} ${m.cx + side} ${bar} H${h.cx - side} Q${h.cx} ${bar} ${h.cx} ${bar + 12} V${h.y}`);
    });
    ways.forEach((d) => line(d));
    if (calm) return;
    // Порядок: телефон → код → две ветки → главный экран → разделы
    const at = [0, 1, 1, 2, 2, 3, 4, 5, 6, 6, 6, 6, 6];
    const total = 7600;
    runs = ways.map((d, k) => {
      const s = at[k] * 900 / total;
      const e = s + (at[k] === 6 ? 1300 : k === 3 ? 2600 : 800) / total;
      const a = line(d, 'spark').animate([{ strokeDashoffset: 9 }, { strokeDashoffset: 9, offset: s }, { strokeDashoffset: -101, offset: e }, { strokeDashoffset: -101 }], { duration: total, iterations: Infinity });
      if (!seen) a.pause();
      return a;
    });
  };
  new ResizeObserver(draw).observe(map);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; runs.forEach((a) => seen ? a.play() : a.pause()); }).observe(map);
})();
