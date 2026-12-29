// Появление волной: на главной от имени к краям, в кейсе от середины обложки.
// За волной картинка чёткая, на гребне размыта и расслоена на цвета, перед ней пусто.
// Волна рисуется в WebGL поверх спрятанного блока, в конце показывается сам блок.

const DURATION = 1700;
const root = document.documentElement;
const hero = document.querySelector('.hero');
const cover = document.querySelector('.case__cover .cover');
const show = () => root.classList.remove('wave');

const VERTEX = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D picture;
uniform vec2 size, center;
uniform float front, width, unit, fade;
out vec4 color;

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 way = p - center;
  float d = length(way);
  vec2 dir = way / max(d, 1.);
  float angle = atan(way.y, way.x);
  // Гребень слегка неровный, как у капли
  d *= 1. + 0.045 * sin(angle * 2. + 0.7) + 0.025 * sin(angle * 3. - 1.1);

  float edge = clamp((d - front + width) / width, 0., 1.); // 0 за волной, 1 на гребне
  if (edge >= 1.) { color = vec4(0.); return; }
  float s = edge * edge;

  float blur = 46. * unit * s;
  float split = 34. * unit * s;
  vec2 from = p - dir * 70. * unit * s;
  float lod = max(0., log2(max(blur, split) * 0.42));

  vec3 sum = vec3(0.), weight = vec3(0.);
  float alpha = 0.;
  const int N = 20;
  for (int i = 0; i < N; i++) {
    float t = (float(i) + 0.5) / float(N);
    float turn = float(i) * 2.39996;
    float side = t * 2. - 1.;
    vec2 at = from + dir * side * split + vec2(cos(turn), sin(turn)) * sqrt(fract(t * 7.3)) * blur;
    vec4 c = textureLod(picture, at / size, lod);
    vec3 w = vec3(smoothstep(-0.35, 0.9, side), 1. - abs(side) * 0.8, smoothstep(-0.35, 0.9, -side)) + 0.12;
    w = mix(vec3(1.), w, smoothstep(0., 0.05, s));
    sum += c.rgb * w;
    weight += w;
    alpha += c.a;
  }
  float seen = 1. - smoothstep(0.62, 1., edge);
  color = vec4(sum / weight, alpha / float(N)) * seen;
  // Сам гребень чуть светится, чтобы волну было видно и на пустом фоне
  float crest = smoothstep(0.35, 0.72, edge) * (1. - smoothstep(0.72, 1., edge));
  color.rgb += vec3(0.62, 0.66, 0.8) * crest * 0.1 * (1. - color.a * 0.6);
  color *= fade;
}`;

// Рисует элемент с фоном, скруглением, тенью, поворотом и картинками внутри.
function paint(ctx, el, scale) {
  const style = getComputedStyle(el);
  const [w, h] = [el.offsetWidth, el.offsetHeight];
  if (style.display === 'none' || style.position === 'static' && !w) return;
  const parent = el.parentElement;
  const own = el.offsetParent === parent;
  ctx.save();
  ctx.translate(el.offsetLeft - (own ? 0 : parent.offsetLeft) + w / 2, el.offsetTop - (own ? 0 : parent.offsetTop) + h / 2);
  const turn = new DOMMatrixReadOnly(style.transform);
  ctx.transform(turn.a, turn.b, turn.c, turn.d, turn.e, turn.f);
  ctx.translate(-w / 2, -h / 2);

  const shape = new Path2D();
  if (shape.roundRect) shape.roundRect(0, 0, w, h, parseFloat(style.borderTopLeftRadius) || 0);
  else shape.rect(0, 0, w, h);
  const filled = !/^(transparent|rgba\(.*, 0\))$/.test(style.backgroundColor);
  if (w && (filled || style.boxShadow !== 'none')) {
    ctx.save();
    if (style.boxShadow !== 'none') {
      ctx.shadowColor = 'rgb(0 0 0 / 0.4)';
      ctx.shadowBlur = 55 * scale;
      ctx.shadowOffsetY = 26 * scale;
    }
    ctx.fillStyle = filled ? style.backgroundColor : '#fff';
    ctx.fill(shape);
    ctx.restore();
  }
  if (w && style.overflow !== 'visible') ctx.clip(shape);

  if (el instanceof HTMLImageElement) {
    ctx.save();
    ctx.clip(shape);
    const [nw, nh] = [el.naturalWidth, el.naturalHeight];
    if (style.objectFit === 'cover') {
      const [px, py] = style.objectPosition.split(' ').map((v) => parseFloat(v) / 100);
      const k = Math.max(w / nw, h / nh);
      ctx.drawImage(el, (w - nw * k) * px, (h - nh * k) * py, nw * k, nh * k);
    } else ctx.drawImage(el, 0, 0, w, h);
    ctx.restore();
  }

  [...el.children]
    .filter((child) => !child.matches('source, canvas, .hero__text'))
    .sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0))
    .forEach((child) => paint(ctx, child, scale));
  ctx.restore();
}

// host: внутри чего лежит волна, block: что рисуем, from: от середины чего волна идёт,
// pad: насколько волне можно выйти за блок сверху и снизу
function start({ host, block, from, pad }) {
  const [w, h] = [host.offsetWidth, host.offsetHeight + pad * 2];
  const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.5e6 / (w * h)));
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!gl) return show();

  const picture = document.createElement('canvas');
  canvas.width = picture.width = Math.round(w * scale);
  canvas.height = picture.height = Math.round(h * scale);
  const ctx = picture.getContext('2d');
  ctx.scale(scale, scale);
  ctx.translate(0, pad);
  paint(ctx, block, scale);
  canvas.className = 'wave__canvas';
  canvas.style.top = `${-pad}px`;
  canvas.style.height = `${h}px`;
  gl.viewport(0, 0, canvas.width, canvas.height);

  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return show();
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const box = host.getBoundingClientRect();
  const name = from.getBoundingClientRect();
  const cx = (name.left + name.width / 2 - box.left) * scale;
  const cy = (name.top + name.height / 2 - box.top + pad) * scale;
  const reach = Math.hypot(Math.max(cx, canvas.width - cx), Math.max(cy, canvas.height - cy)) * 1.08;
  const at = (n) => gl.getUniformLocation(program, n);
  gl.uniform2f(at('size'), canvas.width, canvas.height);
  gl.uniform2f(at('center'), cx, cy);
  gl.uniform1f(at('unit'), scale * Math.max(0.6, Math.min(1.25, w / 1440)));
  const [front, width, fade] = ['front', 'width', 'fade'].map(at);
  host.append(canvas);

  let began = 0;
  const draw = (now) => {
    began ||= now;
    const t = Math.min(1, (now - began) / DURATION);
    const eased = 1 - (1 - t) ** 3;
    const wide = reach * (0.3 + 0.35 * eased);
    gl.uniform1f(width, wide);
    gl.uniform1f(front, eased * (reach + wide));
    const left = Math.min(1, (1 - t) / 0.1);
    if (left < 1) show(); // под волной уже стоят настоящие экраны
    gl.uniform1f(fade, left);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (t < 1) return requestAnimationFrame(draw);
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  requestAnimationFrame(draw);
}

const scene = hero
  ? { host: hero, block: hero.querySelector('.hero__stage'), from: hero.querySelector('h1'), pad: 0, delay: 260 }
  : cover && { host: cover.parentElement, block: cover, from: cover, pad: 60, delay: 160 };

if (scene && root.classList.contains('wave')) {
  const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });
  const pictures = [...scene.block.querySelectorAll('img')].filter((img) => img.offsetWidth);
  const ready = Promise.all(pictures.map((img) => img.decode()));
  Promise.race([
    Promise.all([ready, document.fonts.ready, pause(scene.delay)]).then(() => true),
    pause(2500),
  ]).then((loaded) => { if (loaded && root.classList.contains('wave')) start(scene); else show(); }).catch(show);
}
