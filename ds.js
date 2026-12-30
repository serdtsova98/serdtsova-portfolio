// Страница дизайн-системы: примерка темы и акцента, находки на экранах
(() => {
  const press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', b === on));

  // Один раз показывает всё само, пока человек не вмешался
  const tour = (el, steps, every, part = 0.6) => {
    let timer;
    let n = 0;
    const stop = () => { clearInterval(timer); eye.disconnect(); };
    const eye = new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (!e.isIntersecting) return;
      timer = setInterval(() => { steps[n++](); if (n === steps.length) stop(); }, every);
    }, { threshold: part });
    ['pointerdown', 'keydown', 'focusin'].forEach((t) => el.addEventListener(t, stop));
    if (!calm) eye.observe(el);
  };

  // Приложение, уровень и тема: меняются только цвета, компоненты те же
  const skin = $('.skin');
  const brands = $$('.seg [data-brand]', skin);
  const tones = $$('.seg [data-tone]', skin);
  const themes = $$('.seg [data-theme]', skin);
  const names = { base: 'Графит', prime: 'Золото', prestige: 'Синий' };
  const pick = { brand: 'retail', tone: 'base', theme: 'light' };

  // Свойства кнопки: вид, цвет, размер, состояние, иконки
  const key = $('.key', skin);
  const prop = { variant: 'primary', color: 'accent', size: 'l', state: 'default', leading: false, trailing: false };
  const heights = { l: 56, m: 48, s: 40, xs: 32 };
  const rules = {
    primary: 'Главное действие. На экране такая кнопка одна',
    secondary: 'Второе по важности действие рядом с главным',
    ghost: 'Тихое действие, которое не спорит с главным: «Позже», «Пропустить»',
  };
  const tints = { accent: '', error: 'Красный только для опасного: удалить, заблокировать', success: 'Зелёный подтверждает хороший итог' };
  const states = { default: '', pressed: '', disabled: 'Недоступна, пока не заполнено обязательное', loading: 'Ждём ответ: текст сменяется индикатором, нажать второй раз нельзя' };
  const draw = () => {
    const { variant, color, size, state } = prop;
    const css = (name) => `var(--${{ accent: '', error: 'e-', success: 's-' }[color]}${name})`;
    const css0 = (name) => (color === 'accent' && name === 'press' ? 'var(--press)' : css(name));
    const off = state === 'disabled';
    const down = state === 'pressed';
    let bg = down ? [css0('press'), 'pressed'] : [css('a'), 'default'];
    let fg = [css('on'), `on-${color}`];
    if (variant === 'secondary') { bg = down ? [css('off'), 'muted'] : [css('soft'), 'container']; fg = [css('on-soft'), 'on-container']; }
    if (variant === 'ghost') { fg = bg; bg = ['transparent', '']; }
    bg = [bg[0], bg[1] ? `${color}/${bg[1]}` : 'без фона'];
    fg = [fg[0], `${color}/${fg[1]}`];
    if (off) {
      if (variant !== 'ghost') bg = ['color-mix(in srgb, var(--dis) 10%, transparent)', 'background/disabled'];
      fg = ['color-mix(in srgb, var(--dis) 50%, transparent)', 'foreground/disabled'];
    }
    key.style.setProperty('--bg', bg[0]);
    key.style.setProperty('--fg', fg[0]);
    key.dataset.size = size;
    [['bg', bg], ['fg', fg]].forEach(([k, v]) => { $(`[data-dot="${k}"]`, skin).style.background = v[0]; $(`[data-out="${k}"]`, skin).textContent = v[1]; });
    $('[data-out="height"]', skin).textContent = heights[size];
    const wait = state === 'loading';
    $('.key__wait', key).hidden = !wait;
    $('span', key).hidden = wait;
    ['leading', 'trailing'].forEach((n) => { $(`[data-icon="${n}"]`, key).toggleAttribute('hidden', wait || !prop[n]); });
    $('span', key).textContent = { accent: pick.brand === 'business' ? 'Подписать' : 'Продолжить', error: 'Удалить', success: 'Принять' }[color];
    $('[data-out="rule"]', skin).textContent = [rules[variant], states[state] || tints[color]].filter(Boolean).join('. ');
  };
  const props = $$('[data-prop]', skin);
  const set = (name, value) => {
    prop[name] = value;
    const list = props.filter((b) => b.dataset.prop === name);
    press(list, list.find((b) => b.dataset.value === value));
    draw();
  };
  props.forEach((b) => b.addEventListener('click', () => set(b.dataset.prop, b.dataset.value)));
  $$('[data-toggle]', skin).forEach((b) => b.addEventListener('click', () => {
    prop[b.dataset.toggle] = !prop[b.dataset.toggle];
    b.setAttribute('aria-pressed', prop[b.dataset.toggle]);
    draw();
  }));
  const dress = (part) => {
    Object.assign(pick, part);
    const business = pick.brand === 'business';
    const tone = business ? 'base' : pick.tone;
    Object.assign(skin.dataset, { brand: pick.brand, tone, theme: pick.theme });
    press(brands, brands.find((b) => b.dataset.brand === pick.brand));
    press(tones, tones.find((b) => b.dataset.tone === tone));
    press(themes, themes.find((b) => b.dataset.theme === pick.theme));
    tones.forEach((b) => { b.disabled = business; });
    $('[data-name]', skin).textContent = names[tone];
    draw();
  };
  brands.forEach((b) => b.addEventListener('click', () => dress({ brand: b.dataset.brand })));
  tones.forEach((b) => b.addEventListener('click', () => dress({ tone: b.dataset.tone })));
  themes.forEach((b) => b.addEventListener('click', () => dress({ theme: b.dataset.theme })));

  dress({});
  tour(skin, [
    () => dress({ tone: 'prime' }), () => dress({ tone: 'prestige' }), () => set('variant', 'secondary'), () => dress({ theme: 'dark' }),
    () => { set('variant', 'primary'); set('state', 'loading'); }, () => { set('state', 'default'); dress({ brand: 'business' }); },
    () => dress({ brand: 'retail', tone: 'base', theme: 'light' }),
  ], 1900, 0.4);

  const finder = $('.finder');
  const finds = $$('.find', finder);
  const stage = $('.finder__stage', finder);
  const show = (b) => { press(finds, b); stage.dataset.shot = b.dataset.shot; };
  finds.forEach((b) => b.addEventListener('click', () => show(b)));
  tour(finder, [() => show(finds[1]), () => show(finds[2]), () => show(finds[0])], 4500);

  // Значение в коде меняет кнопку и в макете, и в приложении
  const git = $('.git');
  const rounds = $$('.seg button', git);
  const round = (b) => {
    press(rounds, b);
    git.dataset.round = $('[data-value]', git).textContent = b.dataset.round;
  };
  rounds.forEach((b) => b.addEventListener('click', () => round(b)));
  tour(git, [() => round(rounds[2]), () => round(rounds[0]), () => round(rounds[1])], 2000);
})();
