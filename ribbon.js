// Лента тегов в «Навыках»: плывёт сама, у краёв изгибается и растёт, её можно тянуть.
// Если видеокарта недоступна, вернёт false, и останутся обычные бегущие строки.
window.ribbon = (box) => {
  const ROW = 40;      // высота тега
  const STEP = 50;     // тег вместе с отступом до следующей строки
  const SPACE = 8;     // отступ между тегами
  const FLARE = 46;    // запас сверху и снизу, куда лента расширяется у краёв
  const GROW = 0.6;    // насколько лента больше у самого края
  const SPEED = 26;    // скорость сама по себе, пикселей в секунду

  const rows = [...box.querySelectorAll('.line')].map((ul) => ({
    tags: [...ul.children].map((li) => li.textContent),
    dir: ul.classList.contains('line--back') ? -1 : 1,
    length: 1, offset: 0,
  }));
  if (!rows.length || rows.length > 4) return false;

  const canvas = document.createElement('canvas');
  canvas.className = 'ribbon';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
  if (!gl) return false;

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
    uniform vec2 size;       // размер ленты в пикселях страницы
    uniform vec2 sheet;      // размер картинки с тегами
    uniform float dpr, count, blur;
    uniform vec4 lengths, offsets;
    uniform sampler2D tags;
    float pick(vec4 v, float i) { return i < .5 ? v.x : i < 1.5 ? v.y : i < 2.5 ? v.z : v.w; }
    void main() {
      vec2 at = gl_FragCoord.xy / dpr - size * .5;
      float zone = min(size.x * .3, 380.);
      float edge = clamp((abs(at.x) - size.x * .5 + zone) / zone, 0., 1.);
      float bend = pow(edge, 2.4);
      float x = at.x - sign(at.x) * zone * .11 * bend * edge;
      float y = -at.y / (1. + ${GROW} * bend) + count * ${STEP}. * .5 - ${(STEP - ROW) / 2}.;
      float row = floor(y / ${STEP}.);
      if (row < 0. || row >= count) { gl_FragColor = vec4(0.); return; }
      float len = pick(lengths, row);
      float from = x + size.x * .5 + pick(offsets, row);
      vec4 sum = vec4(0.);
      for (int i = -4; i <= 4; i++) {
        sum += texture2D(tags, vec2(mod(from + float(i) * blur * .25, len), y) / sheet);
      }
      gl_FragColor = sum / 9.;
    }`));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const u = {};
  ['size', 'sheet', 'dpr', 'count', 'blur', 'lengths', 'offsets'].forEach((n) => { u[n] = gl.getUniformLocation(program, n); });
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]
    .forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  // Рисуем каждый тег один раз; дальше видеокарта только сдвигает и изгибает картинку
  let dpr = 1;
  let width = 0;
  function paint() {
    const li = getComputedStyle(box.querySelector('li'));
    const font = `${li.fontWeight} ${li.fontSize} ${li.fontFamily}`;
    const sheet = document.createElement('canvas');
    const c = sheet.getContext('2d');
    c.font = font;
    rows.forEach((r) => {
      r.sizes = r.tags.map((t) => Math.ceil(c.measureText(t).width) + 32);
      r.length = r.sizes.reduce((a, b) => a + b + SPACE, 0);
    });
    const w = Math.max(...rows.map((r) => r.length));
    const h = rows.length * STEP;
    const scale = Math.min(dpr * 1.4, gl.getParameter(gl.MAX_TEXTURE_SIZE) / w);
    sheet.width = Math.floor(w * scale);
    sheet.height = Math.floor(h * scale);
    c.scale(scale, scale);
    c.font = font;
    c.textBaseline = 'middle';
    const round = parseFloat(li.borderTopLeftRadius) || 14;
    rows.forEach((r, i) => {
      let x = SPACE / 2;
      const y = i * STEP;
      r.tags.forEach((t, n) => {
        const a = x + 0.5, b = y + 0.5, e = x + r.sizes[n] - 0.5, d = y + ROW - 0.5;
        c.beginPath();
        c.moveTo(a + round, b);
        c.arcTo(e, b, e, d, round); c.arcTo(e, d, a, d, round); c.arcTo(a, d, a, b, round); c.arcTo(a, b, e, b, round);
        c.closePath();
        c.fillStyle = li.backgroundColor; c.fill();
        c.strokeStyle = li.outlineColor; c.lineWidth = 1; c.stroke();
        c.fillStyle = li.color;
        c.fillText(t, x + 16, y + ROW / 2 + 1);
        x += r.sizes[n] + SPACE;
      });
    });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.uniform2f(u.sheet, sheet.width / scale, sheet.height / scale);
  }

  let push = 0;        // скорость от руки, пикселей в секунду
  let flow = 1;        // 1 плывёт сама, 0 стоит под курсором
  let hover = false;
  let drag = null;
  function draw() {
    const four = (k) => [0, 1, 2, 3].map((i) => (rows[i] ? rows[i][k] : 1));
    gl.uniform4fv(u.lengths, four('length'));
    gl.uniform4fv(u.offsets, four('offset'));
    gl.uniform1f(u.blur, Math.min(4, Math.max(0, Math.abs(push) - 200) * 0.004));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function move(px) {
    rows.forEach((r) => { r.offset = (((r.offset + px) % r.length) + r.length) % r.length; });
  }
  function resize() {
    if (!canvas.clientWidth) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    if (ratio !== dpr || !width) { dpr = ratio; }
    width = canvas.clientWidth;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.size, width, canvas.clientHeight);
    gl.uniform1f(u.dpr, dpr);
    gl.uniform1f(u.count, rows.length);
    paint();
    draw();
  }

  let visible = false;
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible || document.hidden) return;
    flow += ((hover || drag ? 0 : 1) - flow) * Math.min(1, dt * 5);
    rows.forEach((r) => { r.offset = (((r.offset + r.dir * SPEED * flow * dt) % r.length) + r.length) % r.length; });
    if (drag) push *= Math.exp(-dt * 8);
    else { move(push * dt); push *= Math.exp(-dt * 2.6); }
    draw();
  }

  canvas.addEventListener('pointerenter', (e) => { hover = e.pointerType !== 'touch'; });
  canvas.addEventListener('pointerleave', () => { hover = false; });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    drag = { x: e.clientX, t: e.timeStamp };
    push = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('is-held');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = drag.x - e.clientX;
    const dt = Math.max(8, e.timeStamp - drag.t) / 1000;
    move(dx);
    push += (Math.max(-1800, Math.min(1800, dx / dt)) - push) * 0.35;
    drag = { x: e.clientX, t: e.timeStamp };
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => canvas.addEventListener(n, () => {
    drag = null;
    canvas.classList.remove('is-held');
  }));
  // Листание тачпадом вбок; вверх и вниз страница прокручивается как обычно
  canvas.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    push = Math.max(-1800, Math.min(1800, push + e.deltaX * 3));
  }, { passive: false });
  canvas.addEventListener('webglcontextlost', () => { visible = false; canvas.remove(); box.classList.remove('lines--ribbon'); });

  box.style.setProperty('--flare', `${FLARE}px`);
  box.classList.add('lines--ribbon');
  box.append(canvas);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  document.fonts?.ready.then(resize);
  requestAnimationFrame(loop);
  return true;
};
