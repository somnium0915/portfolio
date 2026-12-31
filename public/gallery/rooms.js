// 개요관: Blender에서 빛을 미리 계산한 방 다섯 개를 WebGL로 걷는다. 외부 라이브러리는 쓰지 않는다.
// 좌표는 미터. x 오른쪽, y 위, z는 안쪽이 음수. i번 방의 안쪽 벽은 z = -i * L
const DIR = 'media/rooms/', EYE = 1.8, STOP = 6.3, FONT = 'Pretendard,sans-serif';
const INK = '#141312', PALE = '#f1ede3';
const ALB = { wall0:[.12,.113,.102], wall1:[.5,.475,.43], wall2:[.17,.16,.144], wall3:[.5,.475,.43], wall4:[.17,.16,.144], ceil_d:[.03,.032,.036], ceil_w:[.8,.8,.79], oak:[.42,.27,.165], conc:[.17,.173,.178], bronze:[.04,.036,.033], board:[.74,.73,.705], iron:[.055,.052,.048], wax:[.6,.54,.43], wick:[.03,.026,.022], dark:[.03,.03,.032], soil:[.045,.05,.04], stone:[.2,.195,.185], seat:[.36,.22,.125] };
const TEX = m => m.startsWith('wall') || m === 'ceil_w' || m === 'board' ? 'plaster' : m === 'conc' || m === 'stone' || m === 'soil' ? 'conc' : m === 'oak' || m === 'seat' ? 'oak' : 'white';

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec2 u; layout(location=2) in vec2 l;
uniform mat4 M; uniform float flip; out vec3 w; out vec2 vu, vl;
void main(){ w = p * 65.535 - vec3(20., 5., 52.9); vu = u * 65.535 - 20.; vl = l; vec3 q = w; if (flip > .5) q.y = -q.y; gl_Position = M * vec4(q, 1.); }`;
const TONE = `vec3 tone(vec3 c){ c *= 1.0; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }`;
const FS = `#version 300 es
precision highp float; in vec3 w; in vec2 vu, vl; out vec4 o;
uniform sampler2D lm, l0, l1, l2, tx, rf; uniform float ms; uniform vec3 mk, amt, alb, em, eye; uniform float ts, dyn, expo, refl, flip, amb, spc, gla, wx; uniform vec3 lc, gt; uniform vec2 res;
${TONE}
float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hs(vec2(i, 3.)), hs(vec2(i + 1., 3.)), f); }
// 문 밖의 밤하늘: 지평선의 옅은 빛, 별, 멀리 선 나무들의 그림자
vec3 night(vec2 p){ float h = clamp((p.y - 1.) / 11., 0., 1.); vec3 k = mix(vec3(.15,.175,.2), vec3(.022,.03,.05), pow(h, .55));
  vec2 g = p * 3.2, id = floor(g); float r = hs(id); vec2 c = vec2(hs(id + 7.), hs(id + 13.)) * .7 + .15; k += vec3(.85,.88,.95) * step(.86, r) * smoothstep(.075, .0, length(fract(g) - c)) * (r - .8) * 4. * smoothstep(3.6, 6., p.y);
  float far = 2.25 + ns(p.x * .7) * .7 + ns(p.x * 2.9) * .28 + ns(p.x * 11.) * .1, near = 1.35 + ns(p.x * .45 + 20.) * 1.5 + ns(p.x * 3.7 + 9.) * .34 + ns(p.x * 17.) * .12;
  k = mix(k, vec3(.075,.092,.1), smoothstep(.06, -.06, p.y - far)); return mix(k, vec3(.03,.037,.036), smoothstep(.05, -.05, p.y - near)); }
vec3 L(sampler2D s, float m){ vec3 a = texture(s, vl).rgb; return a * a * m; }
void main(){ if (flip > .5 && w.y < 0.002) discard;
  if (em.r < 0.) { float h = clamp((w.y + 1.) / 9., 0., 1.); vec3 k = em.r < -1.5 ? night(w.xy) : mix(vec3(.13,.17,.22), vec3(.03,.045,.08), pow(h, .7)); o = vec4(k, 1.); return; } if (em.r > 0.) { o = vec4(em, 1.); return; }
  vec3 N = normalize(cross(dFdx(w), dFdy(w))), V = normalize(eye - w); if (dot(N, V) < 0.) N = -N; vec3 Rf = reflect(-V, N); float fr = pow(1. - max(dot(N, V), 0.), 5.);
  // 매끈한 면에 비치는 것: 천장 조명과 옆방에서 드는 빛
  vec3 env = vec3(1.,.93,.82) * pow(max(dot(Rf, normalize(vec3(-.25,.8,.55))), 0.), 22.) * 1.5 + vec3(.78,.88,1.) * (pow(max(dot(Rf, normalize(vec3(.85,.12,-.35))), 0.), 9.) * .55 + .035);
  if (gla >= 0.) { float d = distance(w, lc); vec3 k = gt * (.07 + .34 * exp(-d * d * 34.)) * gla + gt * gt * .012; float a = .1 + .05 * min(gla, 1.); vec3 c = tone(k + env * mix(vec3(1.), gt, .6) * (.10 + .9 * fr)); o = vec4(c * (a + .1), a); return; }
  vec3 e = L(lm, ms); if (dyn > .5) e += L(l0, mk.x) * amt.x + L(l1, mk.y) * amt.y + L(l2, mk.z) * amt.z;
  vec3 t = texture(tx, (ts < 0. ? vu.yx : vu) * abs(ts)).rgb; t = pow(t / .73, vec3(1.8)); vec3 c = alb * t * (e + amb) * expo; if (spc > 0.) c += env * spc * (.12 + .88 * fr) * (.35 + min(dot(e, vec3(1.)) * expo, 1.6));
  // 불이 붙으면 초의 윗부분은 속까지 빛이 스미고 심지 끝은 달아오른다
  if (wx > 0.) { float h = lc.y - w.y; c = min(c, alb * 2.2) + (alb.r > .2 ? vec3(1.,.5,.17) * (1.5 * exp(-max(h - .08, 0.) * 17.) + .1) : vec3(1.,.3,.05) * 1.6 * smoothstep(.085, .06, h)) * wx; }
  // 비친 모습은 미리 흐려 둔 그림을 그대로 읽는다. 바닥 무늬로 휘게 하면 걸을 때 세로선이 떨려 보인다
  if (refl > 0.) { vec3 v = normalize(eye - w); float f = refl * (.16 + .84 * pow(1. - max(v.y, 0.), 4.)); vec2 q = gl_FragCoord.xy / res;
    vec3 r = texture(rf, q).rgb; c = mix(c, r * r * 1.15, clamp(f * (.75 + .5 * t.g), 0., .8)); }
  o = vec4(tone(c), 1.); }`;
// 바닥에 비친 모습을 가로로 한 번, 세로로 한 번 고르게 흐린다
const VZ = `#version 300 es
out vec2 t; void main(){ t = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.); gl_Position = vec4(t * 2. - 1., 0., 1.); }`;
const FZ = `#version 300 es
precision highp float; in vec2 t; out vec4 o; uniform sampler2D s; uniform vec2 d; uniform float g;
void main(){ vec3 r = vec3(0.); float n = 0.; int m = int(ceil(g * 2.6)); for (int i = -m; i <= m; i++) { float x = float(i), k = exp(-x * x / (2. * g * g)); r += texture(s, t + d * x).rgb * k; n += k; } o = vec4(r / n, 1.); }`;
// 글자, 그림, 불빛처럼 얇게 붙는 면
const VQ = `#version 300 es
layout(location=0) in vec2 a; uniform mat4 M; uniform vec3 o, ux, uy; uniform float flip; uniform vec3 mu, mv; uniform float ax; out vec2 t, vl; out float wy;
void main(){ vec3 q = o + ux * a.x + uy * a.y; wy = q.y; vec3 h = vec3(1., q.x, ax > .5 ? q.z : q.y); vl = vec2(dot(mu, h), dot(mv, h)); t = vec2(a.x, 1. - a.y); if (flip > .5) q.y = -q.y; gl_Position = M * vec4(q, 1.); }`;
const FQ = `#version 300 es
precision highp float; in vec2 t, vl; in float wy; out vec4 c; uniform sampler2D s, lm, l0, l1, l2; uniform float al, kind, flip, ms, dyn, expo, lt, tm; uniform vec3 tint, mk, amt;
${TONE}
vec3 L(sampler2D q, float m){ vec3 a = texture(q, vl).rgb; return a * a * m; }
void main(){ if (flip > .5 && wy < 0.002) discard;
  // 촛불: 아래는 푸르고 심지 둘레는 어둡고 끝으로 갈수록 가늘어지며 흔들린다
  if (kind > 1.5) { float y = 1. - t.y, x = (t.x - .5) * 2.; x -= (sin(tm * 3.1 + y * 2.6) * .13 + sin(tm * 7.7 + y * 5.) * .05) * y * y; y /= .9 + .06 * sin(tm * 4.3) + .03 * sin(tm * 11.); if (y > 1.) discard;
    float r = .62 * pow(y + .02, .42) * pow(1. - y, .78) * 1.25, d = abs(x) / max(r, .001), m = smoothstep(1., .62, d) * smoothstep(0., .06, y), core = smoothstep(.95, .15, d);
    vec3 k = mix(vec3(1.,.42,.07), vec3(1.,.86,.52), core * smoothstep(1., .45, y)); k = mix(k, vec3(1.,.97,.86), core * smoothstep(.16, .36, y) * smoothstep(.85, .5, y)); k = mix(vec3(.12,.2,.62), k, smoothstep(.04, .24, y)); float den = mix(.42, 1., smoothstep(.08, .34, y)); c = vec4(k * m * den, m * den * .85) * al; return; }
  if (kind > .5) { float d = length(t - .5) * 2.; float g = pow(max(0., 1. - d), 2.6); c = vec4(tint * g * al, 0.); return; }
  vec4 x = texture(s, t); if (x.a < .004) discard; vec3 e = L(lm, ms); if (dyn > .5) e += L(l0, mk.x) * amt.x + L(l1, mk.y) * amt.y + L(l2, mk.z) * amt.z;
  vec3 k = pow(x.rgb / x.a, vec3(2.2)) * .9; c = vec4(tone(k * ((lt < 0. ? vec3(1.,.9,.76) * -lt : e * expo * lt) + .03)) * x.a, x.a) * al; }`;

const emb = s => (s || '').replace(/<b>(.*?)<\/b>/g, '**$1**');
// 굵은 글씨가 섞인 문장을 낱말 단위로 줄바꿈해 그린다. 줄 길이를 고르게 맞춘다
function para(g, text, x, y, w, size, lh, col, wt = 500, draw = true, scale = 1){
  const f = b => `${b ? 800 : wt} ${size * scale}px ${FONT}`; g.letterSpacing = (-.02 * size * scale) + 'px';
  let b = false; const words = [[]]; text.split(/(\*\*|\s+)/).forEach(t => { if (t === '**') b = !b; else if (/^\s+$/.test(t)) words.push([]); else if (t) words[words.length - 1].push([t, b]); });
  const W = words.filter(q => q.length).map(q => q.map(([t, k]) => { g.font = f(k); return [t, k, g.measureText(t).width]; })); g.font = f(false); const sp = g.measureText(' ').width, ww = q => q.reduce((a, r) => a + r[2], 0);
  const lay = lim => { const out = [[]]; let c = 0; W.forEach(q => { const n = ww(q); if (c && c + sp + n > lim) { out.push([]); c = 0; } c += (c ? sp : 0) + n; out[out.length - 1].push(q); }); return out; };
  let L = lay(w * scale); const n = L.length; if (n > 1) for (let k = .97; k > .6; k -= .03) { const t = lay(w * scale * k); if (t.length > n) break; L = t; }
  if (draw) { g.fillStyle = col; g.textBaseline = 'alphabetic'; L.forEach((ln, i) => { let cx = x * scale; ln.forEach(q => { q.forEach(([t, k, m]) => { g.font = f(k); g.fillText(t, cx, (y + size * .86 + i * size * lh) * scale); cx += m; }); cx += sp; }); }); }
  return y + n * size * lh;
}
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// 준비하는 동안 걷는 화면이 멈추지 않게 한다: 그림은 뒤에서 풀고, 오래 걸리는 일은 한 장면에 조금씩 나눠 한다
const bmp = src => fetch(src).then(r => { if (!r.ok) throw new Error(src); return r.blob(); }).then(b => createImageBitmap(b, { premultiplyAlpha:'none', colorSpaceConversion:'none' })).catch(() => img(src));
const frame = () => new Promise(r => { let on = 0; const go = () => { if (!on) { on = 1; setTimeout(r, 0); } }; requestAnimationFrame(go); setTimeout(go, 60); });
let sliceAt = 0; const breath = async () => { if (performance.now() - sliceAt < 5) return; await frame(); sliceAt = performance.now(); };
const svgImg = (s, w, h) => img('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" ${s}</svg>`));

export async function createRooms(box, { works, feet, imgBase, reduced }){
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { antialias:true, alpha:false, powerPreference:'high-performance', failIfMajorPerformanceCaveat:true }); if (!gl) throw new Error('WebGL2 없음');
  // 그래픽카드 없이 CPU로 흉내 내는 곳은 한 장에 0.4초가 걸려 처음부터 글 화면으로 보여 준다
  const inf = gl.getExtension('WEBGL_debug_renderer_info'); if (/swiftshader|llvmpipe|basic render/i.test(gl.getParameter(inf ? inf.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) throw new Error('그래픽 가속 없음');
  const [G, buf] = await Promise.all([fetch(DIR + 'rooms.json').then(r => r.json()), fetch(DIR + 'rooms.bin').then(r => { if (!r.ok) throw new Error('rooms.bin'); return r.arrayBuffer(); })]);
  const PAR = gl.getExtension('KHR_parallel_shader_compile'), make = (v, f) => { const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); return { p, hs }; };
  const prog = async ({ p, hs }) => { if (PAR) for (let i = 0; i < 300 && !gl.isContextLost() && !gl.getProgramParameter(p, PAR.COMPLETION_STATUS_KHR); i++) await frame();
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(hs.map(h => gl.getShaderInfoLog(h)).join(' ') || gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
  const mA = make(VS, FS), mQ = make(VQ, FQ), mZ = make(VZ, FZ), A = await prog(mA), Q = await prog(mQ), Z = await prog(mZ), ANI = gl.getExtension('EXT_texture_filter_anisotropic'), AN = ANI ? Math.min(8, gl.getParameter(ANI.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;
  const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, 0, G.nv * 16), gl.STATIC_DRAW);
  [[0, 3, 0], [1, 2, 6], [2, 2, 10]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.UNSIGNED_SHORT, true, 16, o); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, G.nv * 16, G.ni * 4), gl.STATIC_DRAW);
  const vq = gl.createVertexArray(); gl.bindVertexArray(vq); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0,1,0,0,1,1,1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const tex = (src, rep, pm) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pm); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([186,186,186,255]));
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const w = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); if (AN) gl.texParameterf(gl.TEXTURE_2D, ANI.TEXTURE_MAX_ANISOTROPY_EXT, AN); return t; };
  const T = { white:tex(null, true) }, LM = {};
  await breath(); const pics = ['plaster', 'conc', 'oak', ...Object.keys(G.maps)].map(n => { const p = bmp(DIR + n + '.webp'); p.catch(() => {}); return [n, p]; });
  for (const [n, p] of pics) { const m = await p; await frame(); const base = n in G.maps, t = tex(m, !base); m.close?.(); if (!base) T[n] = t; else { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 2); LM[n] = t; } }
  await Promise.all([500, 700, 800].map(w => document.fonts.load(`${w} 40px Pretendard`, '가나다'))).catch(() => {});

  // 벽에 붙는 것들. at: [왼쪽, 아래, z], 크기는 미터
  const decals = [], PPM = Math.max(260, Math.min(540, innerHeight * Math.min(2, devicePixelRatio || 1) / 5 * 1.35));
  const plate = (room, x, y, z, w, h, draw, o = {}) => { const s = (o.k || 1) * PPM, c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s); const g = c.getContext('2d'); draw(g, s, w, h); const d = { room, o:[x, y, z], ux:[w, 0, 0], uy:o.floor ? [0, 0, -h] : [0, h, 0], t:tex(c, false, true), a:1, ...o }; decals.push(d); return d; };
  const L = G.L, wz = i => -i * L + .006, w = works;
  // 1 핵심 재미
  plate(0, -3.95, 1.71, wz(0), 4.95, 2.64, (g, s) => { let y = 0; w[0].wall.split('<br>').forEach(t => y = para(g, t, 0, y, 4.9, .43, 1.24, '#fff4dc', 800, true, s));
    y = para(g, w[0].sub, .02, y + .17, 4.9, .165, 1.6, '#fbeed4', 600, true, s) + .1; w[0].lamp.forEach(t => y = para(g, t, .02, y, 4.9, .15, 1.6, '#efdfc2', 500, true, s)); }, { lit:1, lt:1.65 });
  await breath();
  // 2 기획 철학
  plate(1, -3.9, .75, wz(1), 4.75, 3.15, (g, s) => { let y = para(g, w[1].title, 0, 0, 4, .27, 1.2, INK, 800, true, s) + .15; w[1].ps.forEach(t => y = para(g, emb(t), 0, y, 4.7, .168, 1.62, INK, 500, true, s) + .12); });
  // 발자국: 첫 방에서 문밖까지 한 줄로 이어진다. 한 방(10m)에 22걸음이라 방이 바뀌어도 보폭과 좌우가 어긋나지 않는다
  const GAP = 1000 / 22, SOFT = '#e8dcc2', sf = await svgImg(`viewBox="0 0 100 1000"><g fill="${SOFT}">${feet(`M50 ${1000 + 2 * GAP}V${-2 * GAP}`, GAP, 1.02)}</g>`, 260, 2600), step = (r, z, y0, h) => plate(r, G.DX - .5, .004, z, 1, h, (g, k, a, b) => g.drawImage(sf, 0, y0 * 2.6, 260, h * 260, 0, 0, a * k, b * k), { k:.8, floor:1, a:.9 });
  for (let r = 0; r < 5; r++) { await breath(); step(r, r ? -(r - 1) * L - G.T : L, 0, r ? L - G.T : L); step(r, -r * L, 1000 - G.T * 100, G.T); }
  // 기획 철학 방에서는 곁길 하나가 갈라져 방을 둘러본 뒤 다시 만난다. 가는 방식은 달라도 같은 문에 닿는다
  const FL = 965, ff = await svgImg(`viewBox="0 0 920 ${FL}"><g fill="#d9a25c">${feet('M612 890C560 780 240 790 200 590C170 430 390 400 385 260C382 150 470 128 550 108C590 98 610 84 620 58', 46, 1.02)}</g>`, 1840, 1930);
  plate(1, -4.6, .004, -G.T, 9.2, 9.65, (g, s, a, b) => g.drawImage(ff, 0, 0, a * s, b * s), { k:.7, floor:1, a:.9 });
  await breath();
  // 3 일하는 방식
  plate(2, G.pan[0][0], 3.86, wz(2), 3, .42, (g, s) => para(g, w[2].title, 0, .05, 3, .25, 1.2, PALE, 800, true, s), { lt:2.4 });
  // 그림만 봐도 무엇인지 알 수 있게 고른 장면 (원성민 요청): 만들기 전에 재미를 확인한 프로토타입의 플레이 화면, UI 기획서의 화면 흐름도, 고치기 전과 뒤의 설문 점수
  const CAP = ['AXIS7 프로토타입', 'R.A.M.P UI 기획서', 'R.A.M.P 의상실 문 설문'];
  await Promise.all(w[2].steps.map(async (m, k) => { const [x0, by, y0, x1, y1] = G.pan[k], W = x1 - x0, H = y1 - y0, im = k < 2 && await bmp(`${DIR}way-${k + 1}.webp`); await breath();
    plate(2, x0, y0, -by + .004, W, H, (g, s) => { const p = .1, iw = W - p * 2, ih = 1.02; para(g, m.title, p, .1, iw, .19, 1.2, INK, 800, true, s); para(g, CAP[k], p, .345, iw, .083, 1.2, '#5b564c', 600, true, s);
      const iy = .5; g.imageSmoothingQuality = 'high'; if (im && !k) { const pw = .76, sh = im.width * ih / pw, sy = Math.max(0, im.height - sh); g.fillStyle = '#0b0c13'; g.fillRect(p * s, iy * s, iw * s, ih * s); g.drawImage(im, 0, sy, im.width, im.height - sy, p * s, (iy + ih - (im.height - sy) * pw / im.width) * s, pw * s, (im.height - sy) * pw / im.width * s);
        ['이렇게', '누르는 게', '재미있게', '느껴질까?'].forEach((t, i) => para(g, t, p + pw + .05, iy + .2 + i * .16, 1, .118, 1.2, i < 2 ? '#fff' : '#5fe9ff', 800, true, s)); }
      else if (im) { const r = iw / ih, sw = Math.min(im.width, im.height * r), sh = sw / r; g.drawImage(im, (im.width - sw) / 2, 0, sw, sh, p * s, iy * s, iw * s, ih * s); }
      else { g.fillStyle = '#fff'; g.fillRect(p * s, iy * s, iw * s, ih * s); const x = p + .08, bw = iw - .16; para(g, '"문을 열고 나가는 과정을 알기 쉬웠다"', x, iy + .065, bw, .086, 1.25, INK, 700, true, s);
        [['고치기 전', 3.23, '#a39d91', '#5b564c'], ['고친 뒤', 3.93, '#2c5a94', '#2c5a94']].forEach(([t, v, c, tc], i) => { const y = iy + .305 + i * .29; para(g, t, x, y + .045, .8, .085, 1.2, '#5b564c', 600, true, s); g.font = `800 ${.155 * s}px ${FONT}`; g.letterSpacing = -.004 * s + 'px'; g.textAlign = 'right'; g.fillStyle = tc; g.fillText(v.toFixed(2), (x + bw) * s, (y + .135) * s); g.textAlign = 'left';
          g.fillStyle = '#e6e2d8'; g.fillRect(x * s, (y + .175) * s, bw * s, .075 * s); g.fillStyle = c; g.fillRect(x * s, (y + .175) * s, bw * v / 5 * s, .075 * s); });
        para(g, '5점 만점', x, iy + ih - .105, bw, .066, 1.2, '#6f6b63', 500, true, s); }
      para(g, m.text, p, iy + ih + .13, iw, .115, 1.56, INK, 500, true, s); }, { lt:.6, k:1.4 }); }));
  await breath();
  // 4 이 미술관을 만든 이유
  const [bx, bz, K, mx, my, yb] = G.relief, rx = bx - 2.3;
  plate(3, rx, 3.98, wz(3), 4.4, .4, (g, s) => para(g, w[3].title, 0, .04, 4.4, .25, 1.2, INK, 800, true, s));
  plate(3, rx, .12, wz(3), 4.8, 1.5, (g, s) => { para(g, emb(w[3].ps[0]), 0, .06, 2.22, .112, 1.55, INK, 500, true, s); para(g, emb(w[3].ps[1]), 2.4, .06, 2.4, .112, 1.55, INK, 500, true, s); });
  const lab = (px, py, d, t, col, size) => plate(3, bx + (px - mx) * K - .4, bz - (py - my) * K - .12, -yb + .07 + d + .004, .8, .24, (g, s) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = -.004 * s + 'px'; g.font = `800 ${size * s}px ${FONT}`; g.fillStyle = col; g.fillText(t, .4 * s, .12 * s); }, { k:1.3 });
  [[2800,1340,'개요관'],[4550,1180,'R.A.M.P관'],[5000,3300,'AXIS7관'],[2750,3150,'분석서관']].forEach(([x, y, t], i) => lab(x, y, i ? .15 : .2, t, i ? INK : PALE, .1)); lab(1300, 1150, 0, '입구', INK, .09); lab(1900, 3870, 0, '출구', INK, .09);
  await breath();
  // 5 사용 도구
  const tl = [...new DOMParser().parseFromString(w[4].html, 'text/html').querySelectorAll('li')].map(l => ({ src:l.querySelector('img').getAttribute('src'), n:l.querySelector('b').textContent, u:l.querySelector('span').textContent }));
  plate(4, G.tool[0][0] - .29, 3.55, wz(4), 4, .42, (g, s) => para(g, w[4].title, 0, .05, 4, .25, 1.2, PALE, 800, true, s), { lt:1.8 });
  await Promise.all(tl.map(async (t, i) => { const [x, y, z] = G.tool[i], im = await img(t.src).catch(() => null); await breath();
    if (im) plate(4, x - .22, z - .22, -y + .004, .44, .44, (g, s) => { const iw = im.width || 100, ih = im.height || 100, r = Math.min(1 / iw, 1 / ih) * .44 * s; g.imageSmoothingQuality = 'high'; g.drawImage(im, (.44 * s - iw * r) / 2, (.44 * s - ih * r) / 2, iw * r, ih * r); }, { k:1.4 });
    plate(4, x + .42, z - .29, wz(4), 1.72, .62, (g, s) => { const y1 = para(g, t.n, 0, .02, 1.7, .15, 1.3, PALE, 800, true, s); para(g, t.u, 0, y1 + .01, 1.75, .112, 1.4, '#e7e1d3', 500, true, s); }); }));

  // 문 밖: 관람길의 발자국이 다시 이어진다
  const YO = G.yo, way = t => G.DX + 3.4 * Math.pow(Math.max(0, t) / 12, 1.6), T0 = -G.T - GAP / 50, pts = Array.from({ length:50 }, (_, i) => T0 + i * .25).map(t => `${((way(t) + 1) * 100).toFixed(1)} ${(1150 - t * 100).toFixed(1)}`), of = await svgImg(`viewBox="0 0 800 1150"><g fill="#e8dcc2">${feet('M' + pts.join('L'), GAP, 1.02)}</g>`, 1600, 2300);
  plate(4, -1, .003, -YO, 8, 11.5, (g, s, a, b) => g.drawImage(of, 0, 0, a * s, b * s), { k:.6, floor:1, a:.9, out:1 });

  // 글자와 그림마다 뒤에 있는 면을 찾아 그 면의 빛 지도에 맞춘다
  const VB = new Uint16Array(buf, 0, G.nv * 8), IB = new Uint32Array(buf, G.nv * 16, G.ni), vert = i => [VB[i * 8] / 1000 - 20, VB[i * 8 + 1] / 1000 - 5, VB[i * 8 + 2] / 1000 - 52.9, VB[i * 8 + 5] / 65535, VB[i * 8 + 6] / 65535];
  for (const d of decals) { await breath(); const fl = !!d.floor, cx = d.o[0] + d.ux[0] / 2, cs = fl ? d.o[2] + d.uy[2] / 2 : d.o[1] + d.uy[1] / 2, pl = fl ? d.o[1] : d.o[2]; let best = 9;
    G.batches.forEach(([g, m, , s, n]) => { if (g === 'lan' || m[1] === '_' || g[0] === 'r' && +g[1] !== d.room) return;
      for (let i = s; i < s + n; i += 3) { const [a, b, c] = [vert(IB[i]), vert(IB[i + 1]), vert(IB[i + 2])], z = v => fl ? v[1] : v[2], y = v => fl ? v[2] : v[1], gap = pl - z(a); if (gap < -.002 || gap > .03 || gap >= best || Math.abs(z(a) - z(b)) > .002 || Math.abs(z(a) - z(c)) > .002) continue;
        const D = (b[0] - a[0]) * (y(c) - y(a)) - (c[0] - a[0]) * (y(b) - y(a)); if (Math.abs(D) < 1e-6) continue; const u = ((cx - a[0]) * (y(c) - y(a)) - (c[0] - a[0]) * (cs - y(a))) / D, v = ((b[0] - a[0]) * (cs - y(a)) - (cx - a[0]) * (y(b) - y(a))) / D; if (u < -.001 || v < -.001 || u + v > 1.001) continue;
        best = gap; d.g = g; const fit = k => { const p = b[k] - a[k], q = c[k] - a[k], X = (p * (y(c) - y(a)) - q * (y(b) - y(a))) / D, Y = ((b[0] - a[0]) * q - (c[0] - a[0]) * p) / D; return [a[k] - X * a[0] - Y * y(a), X, Y]; }; d.mu = fit(3); d.mv = fit(4); } });
    if (d.out) { d.g = 'out'; d.lt = -.32; d.mu = d.mv = [0, 0, 0]; } if (!d.g) console.warn('빛을 찾지 못한 글자', d.room, d.o); }

  // 바닥에 비치는 모습을 따로 그려 둔다
  const SCALE = [1, 1, .8, .7]; let low = 0;
  // 가장자리를 다듬어 그린 뒤(여러 점 평균) 4분의 1 크기에서 흐린다. 거칠게 줄이면 걸을 때마다 비친 모습이 자글거린다
  const HF = gl.getExtension('EXT_color_buffer_float'), CF = HF ? gl.RGBA16F : gl.RGBA8, CT = HF ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, MS = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  const fm = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rb = gl.createRenderbuffer(), RT = [0, 1, 2].map(() => ({ f:gl.createFramebuffer(), t:gl.createTexture() })), ft = RT[2].t; let RW = 0, RH = 0, QW = 0, QH = 0;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1) * SCALE[low], W = Math.round(box.clientWidth * d), H = Math.round(box.clientHeight * d); if (cv.width === W && cv.height === H && RW) return; cv.width = W; cv.height = H; QW = Math.max(1, Math.ceil(W / 4)); QH = Math.max(1, Math.ceil(H / 4)); RW = QW * 2; RH = QH * 2;
    gl.activeTexture(gl.TEXTURE0); RT.forEach(({ f, t }, i) => { const w = i ? QW : RW, h = i ? QH : RH; gl.bindTexture(gl.TEXTURE_2D, t); if (i) gl.texImage2D(gl.TEXTURE_2D, 0, CF, w, h, 0, gl.RGBA, CT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, fm); [[rc, gl.RGBA8, gl.COLOR_ATTACHMENT0], [rb, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([b, k, a]) => { gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MS, k, RW, RH); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, b); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  const soften = () => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT[0].f); gl.blitFramebuffer(0, 0, RW, RH, 0, 0, RW, RH, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.useProgram(Z.p); gl.bindVertexArray(vq); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.viewport(0, 0, QW, QH); gl.uniform1i(Z.u.s, 0); gl.activeTexture(gl.TEXTURE0);
    [[0, 1, 1 / QW, 0, Math.max(1.2, QH * .0065)], [1, 2, 0, 1 / QH, Math.max(1.2, QH * .013)]].forEach(([a, b, x, y, g]) => { gl.bindFramebuffer(gl.FRAMEBUFFER, RT[b].f); gl.bindTexture(gl.TEXTURE_2D, RT[a].t); gl.uniform2f(Z.u.d, x, y); gl.uniform1f(Z.u.g, g); gl.drawArrays(gl.TRIANGLES, 0, 3); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };

  // 느린 컴퓨터에서는 바닥 반사를 먼저 끄고 그래도 느리면 해상도를 낮춘다. 글자가 읽히는 선(0.7배)까지만 내린다. 한 번 낮추면 다시 올리지 않아 화면이 오락가락하지 않는다
  let last = 0, slow = 0, seen = 0, stuck = 0, dead = false;
  const pace = () => { const n = performance.now(), g = n - last; last = n; const end = SCALE.length - 1;
    // 한 번 길게 멈춘 것은 다른 탭에 다녀온 것이니 넘긴다. 세 번 이어지면 정말 느린 것이라 바로 끝까지 낮추고, 그래도 이어지면 3D를 그만둔다
    if (g > 250) { slow = seen = 0; if (++stuck >= 3) { stuck = 0; if (low < end) low = end; else dead = true; } return; } stuck = 0;
    slow += g; if (++seen < 45 && slow < 1500) return; const avg = slow / seen; if (avg > 23 && low < end) low = avg > 60 ? end : low + 1; else if (avg > 100) dead = true; slow = seen = 0; };
  // 불꽃은 하나이고 유리만 다르다
  const GLASS = [[1, .45, .14], [1, .72, .42], [.4, .74, .86]], HALO = [[.85, .34, .08], [.8, .4, .13], [.42, .5, .5]];
  let invite = true;
  const amt = [0, 0, 0]; let lit = -1, wall = 0, px = 0, py = 0, time = 0, M, eye = [0, EYE, STOP];
  const camera = (q, mouse, dt) => { const asp = cv.width / cv.height, i = Math.floor(q + 1e-4), f = q - i, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const door = STOP / L, x = f < door + .035 ? sm(f / (door - .1)) : 1 - sm((f - door - .035) / (1 - door - .035)), tx = mouse && !reduced ? (mouse[0] / innerWidth - .5) : 0, ty = mouse && !reduced ? (mouse[1] / innerHeight - .5) : 0;
    px += (tx - px) * Math.min(1, dt * 3); py += (ty - py) * Math.min(1, dt * 3); const calm = 1 - x * .8;
    eye = [G.DX * (q < 0 ? 0 : x) + px * .5 * calm, EYE - py * .16 * calm, -(q * L - STOP)];
    const th = Math.max(2.85 / STOP, 10.5 / 2 / asp / STOP), n = .06, fr = 60, sx = 1 / (th * asp), sy = 1 / th, a = (fr + n) / (n - fr), b = 2 * fr * n / (n - fr);
    // 벽이 화면에 반듯하게 놓이도록 시선은 돌리지 않고 화면만 옮긴다
    const oy = (2.2 - eye[1]) / STOP / th, ox = (-px * .5 * calm) / STOP / (th * asp);
    return (e => [sx,0,0,0, 0,sy,0,0, ox,oy,a,-1, -sx*e[0]-ox*e[2], -sy*e[1]-oy*e[2], -a*e[2]+b, e[2]])(eye); };
  const project = (m, x, y, z) => { const X = m[0]*x+m[4]*y+m[8]*z+m[12], Y = m[1]*x+m[5]*y+m[9]*z+m[13], W = m[3]*x+m[7]*y+m[11]*z+m[15]; return W > .01 ? [(X / W * .5 + .5) * box.clientWidth, (.5 - Y / W * .5) * box.clientHeight] : null; };
  const bindT = (n, t, u) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); if (u) gl.uniform1i(u, n); };
  const EXPO = { r0:1.05, r1:1, r2:1, r3:1.3, r4:1.1, prop:1, out:1.5, lan:1.5 };
  const light = (u, g, at = 6) => { const dyn = g === 'r0' || g === 'lan'; bindT(at ? 6 : 0, LM[g], u.lm); gl.uniform1f(u.ms, G.maps[g]); gl.uniform1f(u.dyn, dyn ? 1 : 0); gl.uniform1f(u.expo, EXPO[g] || 1);
    [u.l0, u.l1, u.l2].forEach((s, i) => bindT(1 + i, dyn ? LM[g + '_' + i] : T.white, s)); if (dyn) gl.uniform3f(u.mk, G.maps[g + '_0'], G.maps[g + '_1'], G.maps[g + '_2']); };
  function pass(flip, q){ const u = A.u; gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clearColor(.012, .012, .013, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);   // 깊이 쓰기를 켠 뒤에 지워야 이전 프레임이 남지 않는다
    gl.useProgram(A.p); gl.bindVertexArray(va); gl.uniformMatrix4fv(u.M, false, M); gl.uniform1f(u.flip, flip ? 1 : 0); gl.uniform3fv(u.eye, eye); gl.uniform2f(u.res, cv.width, cv.height); const fl = 1 + Math.sin(time * 9.1) * .012 + Math.sin(time * 5.3) * .016; const am = amt.map(a => a * fl * 1.5); gl.uniform3f(u.amt, am[0], am[1], am[2]);
    gl.uniform1f(u.gla, -1); bindT(5, flip ? T.white : ft, u.rf); const near = Math.floor(q);
    G.batches.forEach(([g, m, k, s, n]) => { const r = g[0] === 'r' ? +g[1] : g === 'lan' ? 0 : g === 'out' ? 4 : -1; if (m === 'glass') return; if (r >= 0 && (r < near - 1 || r > near + 4)) return; if (flip && (m === 'oak' && g !== 'prop' || m === 'conc')) return;
      const e = m === 'E_sky' ? [-1, 0, 0] : m === 'E_night' ? [-2, 0, 0] : m === 'E_soft' ? [.985, .985, .965] : m === 'E_spot' ? [1, .96, .86] : [0, 0, 0]; gl.uniform3fv(u.em, e); const wx = m === 'wax' || m === 'wick'; gl.uniform1f(u.wx, wx ? Math.min(1.15, amt[k] * fl) : 0); if (wx) { const [x, y, z] = G.lan[k]; gl.uniform3f(u.lc, x, .315 * z, -y); }
      if (!e[0]) { light(u, g, 0);
        const t = TEX(m); bindT(4, T[t], u.tx); gl.uniform1f(u.ts, t === 'oak' ? (m === 'seat' ? .5 : -.42) : t === 'conc' ? (g === 'out' ? .5 : .22) : .8); gl.uniform1f(u.spc, m === 'iron' ? .8 : m === 'bronze' ? .3 : 0); gl.uniform3fv(u.alb, ALB[m]); gl.uniform1f(u.amb, g === 'lan' ? .012 : .02); gl.uniform1f(u.refl, flip || low > 0 ? 0 : m === 'conc' ? .62 : m === 'oak' ? .34 : 0); }
      gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, s * 4); });
    const v = Q.u; gl.useProgram(Q.p); gl.bindVertexArray(vq); gl.uniformMatrix4fv(v.M, false, M); gl.uniform1f(v.flip, flip ? 1 : 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(v.kind, 0);
    gl.uniform3f(v.amt, am[0], am[1], am[2]); decals.forEach(d => { if (!d.g || d.room < near || d.room > near + 4 || flip && d.floor) return; const a = d.a * (d.lit ? d.lit > 0 ? wall : 1 - Math.min(1, wall * 2.5) : 1); if (a < .004) return; bindT(0, d.t, v.s); gl.uniform1f(v.al, a); light(v, d.g); gl.uniform1f(v.lt, d.lt || 1); gl.uniform3fv(v.mu, d.mu); gl.uniform3fv(v.mv, d.mv); gl.uniform1f(v.ax, d.floor ? 1 : 0); gl.uniform3fv(v.o, d.o); gl.uniform3fv(v.ux, d.ux); gl.uniform3fv(v.uy, d.uy); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
    if (near <= 0) { gl.useProgram(A.p); gl.bindVertexArray(va); G.batches.forEach(([g, m, k, s, n]) => { if (m !== 'glass') return; const [x, y, z] = G.lan[k]; gl.uniform3f(u.em, 0, 0, 0); gl.uniform3f(u.lc, x, .32 * z, -y); gl.uniform3fv(u.gt, GLASS[k]); gl.uniform1f(u.gla, Math.min(1.2, amt[k] * fl)); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, s * 4); }); gl.useProgram(Q.p); gl.bindVertexArray(vq);
      const put = (x, y, z, w, h) => { gl.uniform3f(v.o, x - w / 2, y, z); gl.uniform3f(v.ux, w, 0, 0); gl.uniform3f(v.uy, 0, h, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      G.lan.forEach(([x, y, s], k) => { const on = Math.min(1, amt[k]), cx = x + .009 * s;
        // 꺼져 있을 때는 심지 끝의 불씨만 천천히 밝아졌다 어두워진다
        if (k !== lit && (lit < 0 || invite)) { const r = .1 * s; gl.uniform1f(v.kind, 1); gl.uniform1f(v.al, .5 + .3 * Math.sin(time * 2.6 - k * .7)); gl.uniform3f(v.tint, 1, .36, .08); put(cx, .258 * s - r / 2, -y + .012 * s, r, r); }
        if (on < .01) return;
        gl.uniform1f(v.kind, 1); gl.uniform3fv(v.tint, HALO[k]); [[.42, .55], [1.7, .34]].forEach(([d, a]) => { const r = d * s * (.4 + .6 * on); gl.uniform1f(v.al, a * on * fl); put(cx, .32 * s - r / 2, -y + (d > 1 ? .2 : .012) * s, r, r); });
        gl.uniform1f(v.kind, 2); gl.uniform1f(v.tm, time + k * 5.3); gl.uniform1f(v.al, Math.min(1, on * 1.6)); put(cx, .246 * s, -y + .014 * s, .1 * s * (.5 + .5 * on), .17 * s * (.25 + .75 * on)); }); } }
  box.prepend(cv);
  return { canvas:cv, gl, G, get lit(){ return lit; }, set lit(v){ lit = v; },
    set invite(v){ invite = v; }, get low(){ return low; }, set low(v){ low = v; }, get dead(){ return dead; }, frame(q, mouse, dt){ pace(); size(); time += reduced ? 0 : dt; for (let k = 0; k < 3; k++) amt[k] += ((k === lit ? 1 : 0) - amt[k]) * Math.min(1, dt * 3.6); wall += ((lit >= 0 ? 1 : 0) - wall) * Math.min(1, dt * (lit >= 0 ? 1.8 : 4)); M = camera(q, mouse, dt);
      if (low < 1) { gl.bindFramebuffer(gl.FRAMEBUFFER, fm); gl.viewport(0, 0, RW, RH); pass(true, q); soften(); }
      gl.viewport(0, 0, cv.width, cv.height); pass(false, q); },
    // 누를 수 있는 곳의 화면 위치
    door(i){ const a = project(M, G.DX - G.DW / 2, G.DH, -i * L), b = project(M, G.DX + G.DW / 2, 0, -i * L); return a && b && [a[0], a[1], b[0] - a[0], b[1] - a[1]]; },
    lamp(k){ if (!M) return null; const [x, y, s] = G.lan[k], a = project(M, x - .34 * s, 1.0 * s, -y), b = project(M, x + .34 * s, -.03, -y); return a && b && [a[0], a[1], b[0] - a[0], b[1] - a[1]]; } };
}
