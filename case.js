// Страница проекта: цифры, «было и стало», переключение темы
(() => {
  const once = (el, run, part = 0.4) => {
    if (!('IntersectionObserver' in window)) return run();
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); run(); } }, { threshold: part });
    o.observe(el);
  };

  // Цифры досчитывают до результата
  if (!calm) $$('[data-count]').forEach((el) => {
    const { count, from = 0, before = '', after = '' } = el.dataset;
    const digits = (count.split('.')[1] || '').length;
    const show = (v) => { el.textContent = before + v.toFixed(digits).replace('.', ',') + after; };
    show(+from);
    once(el, () => {
      const start = performance.now();
      (function tick(now) {
        const t = Math.min(1, Math.max(0, now - start) / 1300);
        show(+from + (count - from) * (1 - (1 - t) ** 4));
        if (t < 1) requestAnimationFrame(tick);
      })(start);
    });
  });
  if ($('.bars')) once($('.bars'), () => $('.bars').classList.add('is-in'));

  // Граф «было и стало»: линии между узлами, бегущие огоньки, узлы можно двигать мышкой
  $$('.net').forEach((net) => {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'wires');
    svg.setAttribute('aria-hidden', 'true');
    const add = (tag, name) => {
      const el = document.createElementNS(NS, tag);
      if (name) el.setAttribute('class', name);
      if (tag === 'path') el.setAttribute('pathLength', 100);
      svg.append(el);
      return el;
    };
    const nodes = $$('.node', net);
    const links = nodes.slice(1).map((b, k) => ({ a: nodes[k], b, k, wire: add('path', 'wire'), spark: add('path', 'spark') }));
    links.forEach((l) => { l.ends = [add('circle'), add('circle')]; l.ends.forEach((c) => c.setAttribute('r', 3)); });
    net.prepend(svg);

    const draw = () => {
      // Берём место узла в самой вёрстке: появление блока на экране на линии не влияет
      const spot = (n) => {
        const [dx, dy] = n.moved || [0, 0];
        const left = n.offsetLeft + dx, top = n.offsetTop + dy, width = n.offsetWidth, height = n.offsetHeight;
        return { left, top, width, height, right: left + width, bottom: top + height };
      };
      links.forEach(({ a, b, wire, spark, ends }) => {
        const p = spot(a);
        const q = spot(b);
        // Узел стоит прямо под предыдущим – линия идёт вниз, иначе вбок
        const down = q.top > p.bottom && q.left < p.right && q.right > p.left;
        const s = down ? [p.left + p.width / 2, p.bottom] : [p.right, p.top + p.height / 2];
        const e = down ? [q.left + q.width / 2, q.top] : [q.left, q.top + q.height / 2];
        const pull = Math.max(16, Math.abs(down ? e[1] - s[1] : e[0] - s[0]) * 0.5);
        const d = down
          ? `M${s} C${s[0]},${s[1] + pull} ${e[0]},${e[1] - pull} ${e}`
          : `M${s} C${s[0] + pull},${s[1]} ${e[0] - pull},${e[1]} ${e}`;
        wire.removeAttribute('pathLength');
        wire.setAttribute('d', d);
        spark.setAttribute('d', d);
        [s, e].forEach((at, i) => { ends[i].setAttribute('cx', at[0]); ends[i].setAttribute('cy', at[1]); });
      });
    };
    draw();
    new ResizeObserver(draw).observe(net);
    document.fonts.ready.then(draw);

    // Огонёк проходит путь по шагам: раньше их было три, теперь один
    if (!calm) {
      const STEP = 900;
      const total = STEP * links.length + 700;
      const runs = links.map(({ spark, k }) => {
        const start = k * STEP / total;
        const end = start + STEP / total;
        const off = { strokeDasharray: '22 200', opacity: 0 };
        const run = spark.animate([
          { ...off, strokeDashoffset: 22, offset: 0 },
          { ...off, strokeDashoffset: 22, offset: start },
          { ...off, strokeDashoffset: 0, opacity: 1, offset: start + (end - start) * 0.2 },
          { ...off, strokeDashoffset: -78, opacity: 1, offset: start + (end - start) * 0.85 },
          { ...off, strokeDashoffset: -100, offset: end },
          { ...off, strokeDashoffset: -100, offset: 1 },
        ], { duration: total, iterations: Infinity });
        run.pause();
        return run;
      });
      new IntersectionObserver(([e]) => runs.forEach((r) => (e.isIntersecting ? r.play() : r.pause()))).observe(net);
    }

    $$('.node', net).forEach((node) => {
      let held = null;
      let at = [0, 0];
      node.addEventListener('pointerdown', (e) => {
        if (e.button || e.pointerType === 'touch') return;
        const r = node.getBoundingClientRect();
        const z = net.parentElement.getBoundingClientRect();
        held = { x: e.clientX - at[0], y: e.clientY - at[1],
          min: [z.left + 8 - r.left + at[0], z.top + 8 - r.top + at[1]], max: [z.right - 8 - r.right + at[0], z.bottom - 8 - r.bottom + at[1]] };
        node.setPointerCapture(e.pointerId);
        node.classList.add('is-held');
      });
      node.addEventListener('pointermove', (e) => {
        if (!held) return;
        at = [e.clientX - held.x, e.clientY - held.y].map((v, i) => Math.max(held.min[i], Math.min(held.max[i], v)));
        node.moved = at;
        node.style.transform = `translate(${at[0]}px, ${at[1]}px)`;
        draw();
      });
      node.addEventListener('lostpointercapture', () => { held = null; node.classList.remove('is-held'); });
      // Сменилась ширина окна – узлы возвращаются на место
      addEventListener('resize', () => { at = node.moved = [0, 0]; node.style.transform = ''; draw(); });
    });
  });

  // Живой главный экран: сам показывает «Приём оплаты» и виджет продаж, а если его тронуть – отдаёт управление
  const live = $('.live');
  if (live) {
  const page = $('.live__scroll--now', live);
  const old = $('.live__scroll--was', live);
  const tap = $('.live__tap', live);
  const sales = $('.live__sales', live);
  const sheets = $$('.live__sheet', live);
  const unit = () => page.clientWidth / 390;
  const place = () => sales.style.setProperty('--y', page.scrollTop + 'px');
  const sheet = (name) => {
    live.classList.toggle('is-sheet', !!name);
    sheets.forEach((s) => { const open = s.dataset.name === name; s.classList.toggle('is-open', open); s.inert = !open; });
  };
  const lift = (on) => live.classList.toggle('is-sales', on);

  let show = 0;        // номер показа: сменился – прошлый показ останавливается
  let visible = false;
  let idle;
  const play = async () => {
    const id = ++show;
    const check = () => { if (id !== show) throw 0; };
    const wait = async (ms) => { await new Promise((r) => setTimeout(r, ms)); check(); };
    const slide = (to, ms, list = [page, old]) => new Promise((done, stop) => {
      const from = list.map((el) => el.scrollTop);
      const start = performance.now();
      requestAnimationFrame(function step(now) {
        if (id !== show) return stop(0);
        const t = Math.min(1, Math.max(0, now - start) / ms);
        const k = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
        list.forEach((el, i) => { el.scrollTop = from[i] + (to - from[i]) * k; });
        if (t < 1) requestAnimationFrame(step); else done();
      });
    });
    // Палец: точки в координатах макета
    const press = async (x, y) => {
      const at = `translate(${x * unit()}px, ${y * unit()}px)`;
      tap.animate([{ transform: at + ' scale(1.7)', opacity: 0 }, { transform: at + ' scale(1)', opacity: 1, offset: 0.45 }, { transform: at + ' scale(.8)', opacity: 1, offset: 0.65 }, { transform: at + ' scale(1.3)', opacity: 0 }], { duration: 900, easing: 'ease-out' });
      await wait(520);
    };
    const swipe = (y1, y2, ms) => tap.animate([
      { transform: `translate(${300 * unit()}px, ${y1 * unit()}px)`, opacity: 0 },
      { transform: `translate(${300 * unit()}px, ${y1 * unit()}px)`, opacity: 1, offset: 0.15 },
      { transform: `translate(${300 * unit()}px, ${y2 * unit()}px)`, opacity: 1, offset: 0.8 },
      { transform: `translate(${300 * unit()}px, ${y2 * unit()}px)`, opacity: 0 },
    ], { duration: ms, easing: 'ease-in-out' });
    const pay = $('[data-sheet="pay"]', live);
    try {
      sheet(); lift(false);
      if (page.scrollTop > 1 || old.scrollTop > 1) await slide(0, 700);
      for (;;) {
        await wait(1100);
        await press(60, 415);
        pay.classList.add('is-press');
        await wait(160);
        pay.classList.remove('is-press');
        sheet('pay');
        await wait(2400);
        await press(364, 586);
        sheet();
        await wait(700);
        swipe(620, 330, 1300);
        await slide(300 * unit(), 1300);
        await wait(250);
        lift(true);
        await wait(1000);
        // А в «Было» до продаж нужно листать ещё
        await slide(480 * unit(), 1200, [old]);
        await wait(1600);
        lift(false);
        await wait(700);
        swipe(330, 620, 1200);
        await slide(0, 1200);
      }
    } catch (stop) { if (stop !== 0) throw stop; } finally { pay.classList.remove('is-press'); }
  };
  const halt = () => { show++; tap.getAnimations().forEach((a) => a.cancel()); };
  // Человек сам взялся за экран: показ ждёт и возвращается, когда его оставили в покое
  let byHand = false;
  let over = false;     // курсор над телефонами
  const take = () => {
    if (!byHand) { byHand = true; halt(); lift(false); }
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (over) return take();
      byHand = false;
      if (visible && !calm) play();
    }, 6000);
  };
  ['pointerdown', 'wheel', 'keydown'].forEach((n) => $('.live__pair', live).addEventListener(n, take, { passive: true }));

  const pair = $('.live__pair', live);
  ['pointerenter', 'pointermove'].forEach((n) => pair.addEventListener(n, (e) => { over = e.pointerType === 'mouse'; }));
  pair.addEventListener('wheel', () => { over = true; }, { passive: true });
  pair.addEventListener('pointerleave', () => { over = false; });

  let wasSeen = false;
  let grow;
  page.addEventListener('scroll', () => {
    place();
    if (!byHand) return;
    take();
    const y = 676 - page.scrollTop / unit();
    const seen = y > 130 && y + 104 < 700;
    if (seen && !wasSeen) { clearTimeout(grow); grow = setTimeout(() => { if (byHand && wasSeen) { lift(true); grow = setTimeout(() => byHand && lift(false), 2200); } }, 200); }
    if (!seen && wasSeen) { clearTimeout(grow); lift(false); }
    wasSeen = seen;
  }, { passive: true });
  live.addEventListener('click', (e) => {
    const spot = e.target.closest('[data-sheet]');
    if (spot) { lift(false); sheet(spot.dataset.sheet); }
    else if (e.target.closest('[data-close], .live__dim')) sheet();
  });
  live.addEventListener('keydown', (e) => { if (e.key === 'Escape') sheet(); });
  new ResizeObserver(place).observe(page);
  if (!calm) new IntersectionObserver(([e]) => {
    if (e.isIntersecting === visible) return;
    visible = e.isIntersecting;
    if (visible && !byHand) play();
    if (!visible) halt();
  }, { threshold: 0.6 }).observe($('.live__phone--now', live));
  }

  // Ползунок «было и стало»
  const box = $('.compare');
  if (box) {
  const range = $('input', box);
  let x = 50;
  let move;
  const put = (v) => { x = Math.max(0, Math.min(100, v)); box.style.setProperty('--x', `${x}%`); range.value = x; };
  const glide = (from, to) => {
    cancelAnimationFrame(move);
    if (calm) return put(to);
    const start = performance.now();
    (function tick(now) {
      const t = Math.min(1, Math.max(0, now - start) / 1000);
      put(from + (to - from) * (1 - (1 - t) ** 3));
      if (t < 1) move = requestAnimationFrame(tick);
    })(start);
  };
  const drag = (e) => {
    const r = box.getBoundingClientRect();
    put((e.clientX - r.left - box.clientLeft) / box.clientWidth * 100);
  };
  box.addEventListener('pointerdown', (e) => { cancelAnimationFrame(move); box.setPointerCapture(e.pointerId); drag(e); });
  box.addEventListener('pointermove', (e) => { if (box.hasPointerCapture(e.pointerId)) drag(e); });
  range.addEventListener('input', () => { cancelAnimationFrame(move); put(+range.value); });
  if (!calm) { put(100); once(box, () => glide(100, 50)); }

  const items = $$('.redo__item[data-shot]');
  let turn = 0;
  items.forEach((b) => b.addEventListener('click', async () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    items.forEach((i) => i.setAttribute('aria-pressed', i === b));
    const mine = ++turn;
    const url = (s) => `${box.dataset.dir || 'img/case/'}${b.dataset.shot}-${s}.webp`;
    const load = ['before', 'after'].map((s) => { const i = new Image(); i.src = url(s); return i.decode().catch(() => {}); });
    box.classList.add('is-swap');
    await Promise.all([...load, new Promise((r) => setTimeout(r, calm ? 0 : 200))]);
    if (mine !== turn) return;
    [['before', 'до'], ['after', 'после']].forEach(([s, word]) => {
      const i = $(`.compare__${s}`);
      i.src = url(s);
      i.alt = `${b.dataset.name} ${word} редизайна`;
    });
    box.classList.remove('is-swap');
    glide(100, 50);
  }));
  }

  // Светлая и тёмная тема приложения
  const themes = $('.themes');
  if (themes) {
  const sw = $('.themes__switch');
  const setMode = (light) => { themes.dataset.mode = light ? 'light' : 'dark'; sw.setAttribute('aria-checked', light); };
  let touched = false;
  sw.addEventListener('click', () => { touched = true; setMode(themes.dataset.mode === 'dark'); });
  if (!calm) once(themes, () => setTimeout(() => { if (!touched) setMode(false); }, 1100), 0.6);
  }

  // Лента баннеров: единое полотно, как теги в «Навыках», только изгиб мягче.
  // Чтобы добавить баннер, достаточно ещё одной картинки в .gallery
  const tape = $('.gallery');
  const own = tape ? $$('.promo', tape) : [];
  if (tape && !calm) Promise.all(own.map((i) => i.decode().catch(() => {}))).then(() => {
    const GAP = 14;     // отступ между баннерами
    const SPEED = 22;   // пикселей в секунду
    const GROW = 0.2;   // насколько лента выше у самого края (у тегов 0.6)
    const PAD = 2;      // запас, чтобы края были гладкими

    const canvas = document.createElement('canvas');
    canvas.className = 'gallery__view';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
    if (!gl) return;
    const shader = (type, text) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }'));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
      precision highp float;
      uniform vec2 size, sheet;
      uniform float dpr, offset;
      uniform sampler2D pics;
      void main() {
        vec2 at = gl_FragCoord.xy / dpr - size * .5;
        float zone = min(size.x * .34, 380.);
        float edge = clamp((abs(at.x) - size.x * .5 + zone) / zone, 0., 1.);
        float bend = pow(edge, 2.4);
        float x = at.x - sign(at.x) * zone * .045 * bend * edge;
        float y = -at.y / (1. + ${GROW} * bend) + sheet.y * .5;
        if (y < 0. || y > sheet.y) { gl_FragColor = vec4(0.); return; }
        gl_FragColor = texture2D(pics, vec2(mod(x + size.x * .5 + offset, sheet.x), y) / sheet);
      }`));
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    ['size', 'sheet', 'dpr', 'offset'].forEach((n) => { u[n] = gl.getUniformLocation(program, n); });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]
      .forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    let total = 1;
    let offset = 0;
    let push = 0;
    let flow = 1;
    let still = false;
    let held = null;
    let seen = false;
    let last = 0;
    const draw = () => { gl.uniform1f(u.offset, offset); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    // Все баннеры один раз рисуются в общую картинку, видеокарта только сдвигает и изгибает её
    const lay = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const ph = h / (1 + GROW);
      const sizes = own.map((i) => ph * i.naturalWidth / i.naturalHeight);
      total = sizes.reduce((a, b) => a + b + GAP, 0);
      const scale = Math.min(dpr * 1.15, gl.getParameter(gl.MAX_TEXTURE_SIZE) / total);
      const sheet = document.createElement('canvas');
      sheet.width = Math.floor(total * scale);
      sheet.height = Math.ceil((ph + PAD * 2) * scale);
      const c = sheet.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.scale(scale, scale);
      let x = GAP / 2;
      own.forEach((i, k) => {
        const r = 20, e = x + sizes[k], b = PAD + ph;
        c.save();
        c.beginPath();
        c.moveTo(x + r, PAD);
        c.arcTo(e, PAD, e, b, r); c.arcTo(e, b, x, b, r); c.arcTo(x, b, x, PAD, r); c.arcTo(x, PAD, e, PAD, r);
        c.closePath();
        c.clip();
        c.drawImage(i, x, PAD, sizes[k], ph);
        c.restore();
        x += sizes[k] + GAP;
      });
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
      gl.uniform2f(u.size, w, h);
      gl.uniform2f(u.sheet, total, ph + PAD * 2);
      gl.uniform1f(u.dpr, dpr);
      draw();
    };
    const loop = (now) => {
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!seen || document.hidden) return;
      flow += ((still || held ? 0 : 1) - flow) * Math.min(1, dt * 5);
      if (held) push *= Math.exp(-dt * 8);
      else { offset += push * dt; push *= Math.exp(-dt * 3); }
      offset = (((offset + SPEED * flow * dt) % total) + total) % total;
      draw();
    };
    const cap = (v) => Math.max(-1400, Math.min(1400, v));
    canvas.addEventListener('pointerenter', (e) => { still = e.pointerType !== 'touch'; });
    canvas.addEventListener('pointerleave', () => { still = false; });
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      held = { x: e.clientX, t: e.timeStamp };
      push = 0;
      canvas.setPointerCapture(e.pointerId);
      tape.classList.add('is-held');
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!held) return;
      const dx = held.x - e.clientX;
      offset += dx;
      push += (cap(dx / (Math.max(8, e.timeStamp - held.t) / 1000)) - push) * 0.35;
      held = { x: e.clientX, t: e.timeStamp };
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => canvas.addEventListener(n, () => { held = null; tape.classList.remove('is-held'); }));
    canvas.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      push = cap(push + e.deltaX * 3);
    }, { passive: false });
    tape.addEventListener('keydown', (e) => {
      const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (side) { e.preventDefault(); push = side * 700; }
    });
    canvas.addEventListener('webglcontextlost', () => { seen = false; canvas.remove(); tape.classList.remove('gallery--flow'); });
    tape.classList.add('gallery--flow');
    tape.append(canvas);
    new ResizeObserver(lay).observe(canvas);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);
    requestAnimationFrame(loop);
  });

  $('button.next')?.addEventListener('click', () => say(`${$('.next').dataset.next}: кейс скоро появится`));
})();
