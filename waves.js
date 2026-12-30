// Живой синий фон: полосы медленно текут и расступаются вокруг курсора.
// Если браузер не умеет такую графику, остаётся обычная картинка.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vertex = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';
  const fragment = `
    precision highp float;
    uniform vec2 size; uniform vec2 mouse; uniform float time; uniform float unit; uniform float banner;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * f * (f * (f * 6. - 15.) + 10.);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
    }
    void main() {
      vec2 uv = gl_FragCoord.xy / size;
      vec2 p = gl_FragCoord.xy / unit;
      vec2 m = p - mouse / unit;
      float near = exp(-dot(m, m) * 7.);
      vec2 q = p * vec2(1.1, 1.9) + vec2(time * .05, 0.);
      vec2 warp = vec2(noise(q + time * .06), noise(q + 9.3 - time * .05));
      float field = noise(q * .9 + warp * 1.7) + near * .22;
      float stripe = smoothstep(-.25, .3, sin(field * mix(40., 32., banner) - time * .35));

      float a = exp(-length((uv - vec2(.88 + .08 * sin(time * .13), 1.05)) * vec2(1.5, 1.25)) * 1.9);
      float b = exp(-length((uv - vec2(.12 + .1 * sin(time * .11 + 2.), -.08)) * vec2(1.3, 1.5)) * 2.);
      float c = exp(-length((uv - vec2(.75 + .1 * sin(time * .15), -.25)) * vec2(.9, 1.25)) * 1.5);
      float light = mix(a * 1.15 + b * .95, c * 1.05 + b * .3, banner);
      light += (warp.x - .5) * .22 * light + near * .1;
      light = clamp(light, 0., 1.);

      vec3 col = mix(vec3(.027, .035, .051), vec3(.004, .259, .741), smoothstep(.03, .55, light));
      col = mix(col, vec3(.3, .52, 1.), smoothstep(.55, .95, light));
      col = mix(col, vec3(.76, .84, 1.), smoothstep(.9, 1., light) * .35 * (1. - banner));
      col *= mix(.55, 1., stripe);
      col += (hash(gl_FragCoord.xy) - .5) / 160.;
      gl_FragColor = vec4(col, 1.);
    }`;

  function start(canvas, banner) {
    const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
    if (!gl) return canvas.remove();
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return canvas.remove();
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
    const u = (n) => gl.getUniformLocation(program, n);
    const [uSize, uMouse, uTime, uUnit] = ['size', 'mouse', 'time', 'unit'].map(u);
    gl.uniform1f(u('banner'), banner ? 1 : 0);

    // Считаем картинку в 0.6 размера: на глаз не отличить, а нагрузка в разы меньше
    const quality = 0.6;
    const to = { x: -999, y: -999 };
    const at = { x: -999, y: -999 };
    let visible = true;
    let last = 0;
    const resize = () => {
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * quality));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * quality));
      gl.viewport(0, 0, canvas.width, canvas.height);
      draw(performance.now());
    };
    function draw(now) {
      at.x += (to.x - at.x) * 0.08;
      at.y += (to.y - at.y) * 0.08;
      gl.uniform2f(uSize, canvas.width, canvas.height);
      gl.uniform2f(uMouse, at.x * quality, at.y * quality);
      gl.uniform1f(uUnit, (banner ? 420 : 620) * quality);
      gl.uniform1f(uTime, still ? 20 : 20 + now / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function loop(now) {
      requestAnimationFrame(loop);
      if (!visible || document.hidden || now - last < 30) return;
      last = now;
      draw(now);
    }
    new ResizeObserver(resize).observe(canvas);
    resize();
    canvas.classList.add('is-on');
    if (still) return;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = canvas.getBoundingClientRect();
      const first = to.x === -999;
      to.x = e.clientX - r.left;
      to.y = r.bottom - e.clientY;
      if (first) { at.x = to.x; at.y = to.y; }
    }, { passive: true });
    requestAnimationFrame(loop);
  }
  document.querySelectorAll('canvas[data-waves]').forEach((c) => start(c, c.dataset.waves === 'banner'));
})();
