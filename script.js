// Файл резюме, который скачивается по кнопкам «Резюме» и «Скачать CV»
const RESUME = 'cv/Alexandra_Serdtsova_Product Designer_CV.pdf';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MAIL = $('[data-link="email"]').href.replace('mailto:', '');
const content = $('#content');

// Подсказка внизу экрана
const toast = $('.toast');
let toastTimer;
function say(text) {
  toast.textContent = text;
  toast.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2200);
}

// Почта: открывается письмо, а адрес на всякий случай копируется
$$('[data-link="email"]').forEach((a) => a.addEventListener('click', () => {
  navigator.clipboard?.writeText(MAIL).then(() => say(`Адрес скопирован: ${MAIL}`), () => say(MAIL));
}));
// Резюме скачивается
$$('[data-link="resume"]').forEach((b) => b.addEventListener('click', () => {
  if (!RESUME) return say('Резюме скоро появится');
  const a = document.createElement('a');
  a.href = RESUME;
  a.download = '';
  a.click();
}));
// Переключатели темы и языка: пока только движение, без самой темы и перевода
$$('[data-switch]').forEach((b) => b.addEventListener('click', () => {
  const on = b.getAttribute('aria-checked') !== 'true';
  $$(`[data-switch="${b.dataset.switch}"]`).forEach((x) => x.setAttribute('aria-checked', on));
  if (on) say(b.dataset.soon);
}));
$$('button.card').forEach((c) => c.addEventListener('click', () => say(`${$('b', c).textContent}: кейс скоро появится`)));

// Цвет кнопки разливается от того места, где вошёл курсор
$$('.pill').forEach((b) => b.addEventListener('pointerenter', (e) => {
  const r = b.getBoundingClientRect();
  b.style.setProperty('--px', `${e.clientX - r.left}px`);
  b.style.setProperty('--py', `${e.clientY - r.top}px`);
}));

// Скопировать email
const copy = $('[data-copy-email]');
copy?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(MAIL);
    const label = $('span', copy);
    copy.style.minWidth = copy.offsetWidth + 'px';
    label.textContent = 'Скопировано';
    setTimeout(() => { label.textContent = 'Скопировать email'; copy.style.minWidth = ''; }, 1800);
  } catch { say(MAIL); }
});

// Меню на планшете и телефоне
const burger = $('.burger');
function menu(open) {
  document.body.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}
burger.addEventListener('click', () => menu(!document.body.classList.contains('menu-open')));
$('[data-close-menu]').addEventListener('click', () => menu(false));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { menu(false); burger.focus(); }
});

// Переход к разделам и подсветка пункта меню
const nav = $$('.menu a[href^="#"]');
const mark = $('.menu__mark');
const go = (hash) => {
  const top = hash === '#top' ? 0
    : $(hash).getBoundingClientRect().top - content.getBoundingClientRect().top + content.scrollTop - 40;
  content.scrollTo({ top, behavior: calm ? 'auto' : 'smooth' });
};
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  menu(false);
  go(a.getAttribute('href'));
}));
const stops = nav.map((a) => [a, $(a.getAttribute('href'))])
  .sort((a, b) => (a[1].compareDocumentPosition(b[1]) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
function markNav() {
  const line = content.getBoundingClientRect().top + content.clientHeight * 0.35;
  let now = stops[0][0];
  if (content.scrollTop > 40) stops.forEach(([a, el]) => { if (el.getBoundingClientRect().top < line) now = a; });
  if (content.scrollTop + content.clientHeight > content.scrollHeight - 8) now = stops[stops.length - 1][0];
  nav.forEach((a) => {
    const on = a === now;
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  mark.style.setProperty('--my', `${now.offsetTop}px`);
  mark.style.setProperty('--mh', `${now.offsetHeight}px`);
}
new ResizeObserver(markNav).observe(mark.parentElement);
content.addEventListener('scroll', markNav, { passive: true });

// Фильтр: карточки мягко переезжают на новые места
const cards = $$('.card');
$$('.filters button').forEach((b) => b.addEventListener('click', () => {
  $$('.filters button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  const before = new Map(cards.filter((c) => !c.hidden).map((c) => [c, c.getBoundingClientRect()]));
  cards.forEach((c) => {
    c.classList.remove('reveal', 'is-in');
    c.hidden = b.dataset.filter !== 'all' && c.dataset.type !== b.dataset.filter;
  });
  if (calm) return;
  cards.filter((c) => !c.hidden).forEach((c) => {
    const was = before.get(c);
    const is = c.getBoundingClientRect();
    const from = was
      ? { transform: `translate(${was.left - is.left}px, ${was.top - is.top}px)` }
      : { opacity: 0, transform: 'scale(.92)' };
    c.animate([from, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}));

// Изгибающаяся лента тегов (ribbon.js). Если она не запустилась, остаются обычные бегущие строки:
// повторяем набор, чтобы лента не прерывалась
const bent = !calm && window.ribbon && window.ribbon($('.lines'));
if (!bent) $$('.line').forEach((line) => {
  const items = [...line.children];
  const copies = calm ? 1 : 6;
  for (let i = 1; i < copies; i++) {
    items.forEach((li) => {
      const c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      line.append(c);
    });
  }
  line.style.setProperty('--shift', `${-100 / copies}%`);
});

// Блоки появляются при прокрутке
if (!calm && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    seen.unobserve(e.target);
  }), { threshold: 0.08 });
  $$('.head, .show, .stats .tile, .bento .tile, .card, .job, .skill, .lines, .tools li, .cta').forEach((el) => {
    const group = [...el.parentElement.children].filter((x) => x.className === el.className);
    el.style.setProperty('--d', `${(group.indexOf(el) % 3) * 0.07}s`);
    el.classList.add('reveal');
    seen.observe(el);
    el.addEventListener('transitionend', function done(e) {
      if (e.target !== el || e.propertyName !== 'transform') return;
      el.classList.remove('reveal', 'is-in');
      el.removeEventListener('transitionend', done);
    });
  });
}

// Котик поворачивается за курсором, подпрыгивает и отвечает на нажатие
const cat = $('.cat');
const catSay = $('.cat__say');
const phrases = ['Мур!', 'Ещё разок', 'Я тут за дизайн-ревью', 'Рад, что вы заглянули'];
let phrase = 0;
let catTimer;
// Прыжок: присел, вытянулся, мягко приземлился
function hop() {
  if (calm) return;
  $('.cat__in', cat).animate([
    { translate: '0 0', scale: '1 1', easing: 'ease-out' },
    { translate: '0 0', scale: '1.1 .86', offset: 0.16, easing: 'cubic-bezier(.2, .7, .4, 1)' },
    { translate: '0 -13px', scale: '.95 1.07', offset: 0.42, easing: 'cubic-bezier(.6, 0, .8, .4)' },
    { translate: '0 0', scale: '1.08 .9', offset: 0.66, easing: 'ease-in-out' },
    { translate: '0 0', scale: '.98 1.03', offset: 0.83, easing: 'ease-in-out' },
    { translate: '0 0', scale: '1 1' },
  ], { duration: 900 });
}
// Моргает и поглядывает по сторонам, когда курсор давно не двигался
const eyes = $('.cat__eyes');
const look = (x, y) => { cat.style.setProperty('--ex', `${x * 14}px`); cat.style.setProperty('--ey', `${y * 10}px`); };
let moved = -9999;
function blink() {
  const twice = Math.random() < 0.25;
  if (!document.hidden && !cat.classList.contains('is-joy')) {
    eyes.animate(
      [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.06)', offset: 0.4 }, { transform: 'scaleY(.06)', offset: 0.5 }, { transform: 'scaleY(1)' }],
      { duration: 300, easing: 'ease-in-out', iterations: twice ? 2 : 1 },
    );
    if (performance.now() - moved > 4000 && Math.random() < 0.6) look(Math.random() * 1.8 - 0.8, Math.random() * 1.2 - 0.6);
  }
  setTimeout(blink, 2400 + Math.random() * 3200);
}
if (!calm) setTimeout(blink, 1800);
cat.addEventListener('click', () => {
  hop();
  catSay.textContent = phrases[phrase++ % phrases.length];
  catSay.classList.add('is-on');
  cat.classList.add('is-joy');
  clearTimeout(catTimer);
  catTimer = setTimeout(() => { catSay.classList.remove('is-on'); cat.classList.remove('is-joy'); }, 1800);
});
const canHover = matchMedia('(hover: hover)').matches;
if (!calm && canHover) {
  addEventListener('pointermove', (e) => {
    const r = cat.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 500));
    const y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / 500));
    cat.style.setProperty('--cx', `${x * 4}px`);
    cat.style.setProperty('--cy', `${y * 3}px`);
    cat.style.setProperty('--cr', `${x * 8}deg`);
    moved = performance.now();
    look(x, y);
  }, { passive: true });

  // Свет на карточке тянется к курсору
  cards.forEach((c) => {
    const cover = $('.card__cover', c);
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      cover.style.setProperty('--lx', `${25 + 50 * (e.clientX - r.left) / r.width}%`);
      cover.style.setProperty('--ly', `${25 + 50 * (e.clientY - r.top) / r.height}%`);
    }, { passive: true });
    c.addEventListener('pointerleave', () => { cover.style.removeProperty('--lx'); cover.style.removeProperty('--ly'); });
  });
}

// Фокус камеры на заголовке: резкость проходит по словам, потом следует за курсором
function cameraFocus(el) {
  const text = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', text.join(' '));
  el.textContent = '';
  const words = text.map((t, i) => {
    const w = document.createElement('span');
    w.className = 'word';
    w.setAttribute('aria-hidden', 'true');
    for (const ch of t) {
      const s = document.createElement('span');
      s.textContent = ch;
      w.append(s);
    }
    if (i) el.append(' ');
    el.append(w);
    return w;
  });
  const letters = words.flatMap((w) => [...w.children]);
  const frame = document.createElement('i');
  frame.className = 'viewfinder';
  frame.setAttribute('aria-hidden', 'true');
  el.append(frame);

  const paint = (s, amount, size) => {
    s.style.filter = amount > 0.02 ? `blur(${(amount * size * 0.11).toFixed(2)}px)` : 'blur(0)';
    const p = (amount * size * 0.045).toFixed(1);
    s.style.textShadow = amount > 0.02 ? `-${p}px 0 rgb(255 120 90 / .4), ${p}px 0 rgb(91 140 255 / .55)` : 'none';
  };
  const size = () => parseFloat(getComputedStyle(el).fontSize);
  function focusOn(w) {
    const f = size();
    const pad = f * 0.12;
    const box = { l: w.offsetLeft, r: w.offsetLeft + w.offsetWidth, t: w.offsetTop };
    letters.forEach((s) => {
      const x = s.offsetLeft + s.offsetWidth / 2;
      const dx = Math.max(0, box.l - x, x - box.r);
      const dy = Math.abs(s.offsetTop - box.t) * 1.5;
      paint(s, w.contains(s) ? 0 : Math.min(1, 0.15 + Math.hypot(dx, dy) / (f * 4.5)), f);
    });
    frame.style.width = `${w.offsetWidth + pad * 2}px`;
    frame.style.height = `${w.offsetHeight}px`;
    frame.style.transform = `translate(${box.l - pad}px, ${box.t}px)`;
    frame.classList.add('is-on');
  }
  function sharp() {
    letters.forEach((s) => paint(s, 0, 1));
    frame.classList.remove('is-on');
  }

  let timers = [];
  let now = null;
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const pick = (e) => {
    stop();
    const near = words.map((w) => {
      const r = w.getBoundingClientRect();
      return [Math.hypot(Math.max(0, r.left - e.clientX, e.clientX - r.right), Math.max(0, r.top - e.clientY, e.clientY - r.bottom)), w];
    }).sort((a, b) => a[0] - b[0])[0][1];
    if (near !== now) { now = near; focusOn(near); }
  };
  const leave = (delay) => { stop(); now = null; timers.push(setTimeout(sharp, delay)); };
  el.addEventListener('pointermove', pick);
  el.addEventListener('pointerdown', pick);
  el.addEventListener('pointerleave', (e) => leave(e.pointerType === 'mouse' ? 250 : 1400));

  letters.forEach((s) => paint(s, 1, size()));
  return () => {
    words.forEach((w, i) => timers.push(setTimeout(() => focusOn(w), i * 620)));
    timers.push(setTimeout(sharp, words.length * 620 + 300));
  };
}
if (!calm) {
  $$('[data-focus]').forEach((el) => {
    const play = cameraFocus(el);
    if (el.tagName === 'H1') { setTimeout(play, 700); return; }
    const once = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      once.disconnect();
      setTimeout(play, 300);
    }, { threshold: 0.6 });
    once.observe(el);
  });
}
