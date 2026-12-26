'use strict';
/* ---------- áreas (projection mapping): vários objetos com um projetor só ----------
   Cada área é um quadrilátero sobre a projeção e mostra uma cena fixa ou o que está ao vivo; fora das áreas fica preto.
   state.areas: [{ id, c: [4 cantos 0..1], scene: 'live' | 'span' | id da cena, round }]. É calibração da sala, como os cantos: não entra nas cenas.
     '@id': segue outra área (mostra sempre o mesmo que ela)
     live: a cena no ar, inteira dentro da área · span: a área é uma janela para a imagem ao vivo do quadro todo
   Um só contexto WebGL por janela (o navegador limita a uns 16 no total): cada cena fixa tem o seu motor, mas todos desenham no mesmo canvas .map;
   o resultado é copiado para a textura da área e, no fim, as áreas são desenhadas nesse mesmo canvas, em perspectiva. */
const AREA_MAX = 8;
const mapOn = () => !!(state.mapOn && state.areas && state.areas.length);
const areaOf = id => state.areas.find(a => a.id === id);
function areaSrc(a) {                                          // o que a área mostra de fato, seguindo as que ela segue
  for (let n = 0; a && n <= AREA_MAX; n++) { if (a.scene[0] !== '@') return a.scene; a = areaOf(a.scene.slice(1)); }
  return 'live';
}
const areaFixed = a => !/^(live|span)$/.test(areaSrc(a));
function areaFollows(a, id) { for (let n = 0; a && n <= AREA_MAX; n++) { if (a.id === id) return true; a = a.scene[0] === '@' ? areaOf(a.scene.slice(1)) : null; } return false; }   // a é id, ou segue id (direto ou não)
const mapCanvas = () => document.querySelector(isOut ? '#content canvas.map' : '.pvc canvas.map');
function sceneById(id) { for (const b of state.banks) for (const s of b.scenes) if (s && s.id === id) return s; return null; }
const areaScenes = () => mapOn() ? state.areas.filter(areaFixed).map(a => sceneById(areaSrc(a))).filter(Boolean) : [];
const mapCam = () => areaScenes().some(s => s.source === 'cam');

/* geometria: homografia do quadrado unitário para o quadrilátero, e a inversa (o shader anda da tela para a área) */
function quadH([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}
function quadInv(q) {
  const [a, b, c, d, e, f, g, h, i] = quadH(q);
  const m = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
  const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2, s = m[6] * cx + m[7] * cy + m[8] < 0 ? -1 : 1;
  return m.map(v => v * s);
}
function quadOk(q) {                                           // só quadriláteros convexos: a perspectiva dos outros não existe
  let s = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4], k = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(k) < 2e-4 || s && Math.sign(k) !== s) return false;
    s = Math.sign(k);
  }
  return true;
}
function areaPts(a) {                                          // contorno em frações do quadro
  if (!a.round) return a.c;
  const h = quadH(a.c), o = [];
  for (let i = 0; i < 40; i++) {
    const u = .5 + .5 * Math.cos(i / 20 * Math.PI), v = .5 + .5 * Math.sin(i / 20 * Math.PI), w = h[6] * u + h[7] * v + 1;
    o.push([(h[0] * u + h[1] * v + h[2]) / w, (h[3] * u + h[4] * v + h[5]) / w]);
  }
  return o;
}
function areaClip() {                                          // recorte das camadas (flash, strobo, logo): a união das áreas, num polígono só
  const p = ([x, y]) => (x * 100).toFixed(2) + '% ' + (y * 100).toFixed(2) + '%', out = [];
  const o = state.areas[0].c[0];
  for (const a of state.areas) {
    let q = areaPts(a), s = 0;
    q.forEach(([x, y], i) => { const n = q[(i + 1) % q.length]; s += x * n[1] - n[0] * y; });
    if (s < 0) q = q.slice().reverse();                        // todas no mesmo sentido: onde duas se cruzam continua dentro
    out.push(p(o), ...q.map(p), p(q[0]), p(o));
  }
  return `polygon(nonzero, ${out.join(', ')})`;
}

/* ---------- desenho ---------- */
const MAP_VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const MAP_FS = `#version 300 es
precision highp float;
uniform sampler2D uA, uB; uniform mat3 uInv; uniform vec2 uRes; uniform vec4 uCrop; uniform float uK, uRound, uSpan, uFull;
out vec4 o;
void main(){
  vec2 p = gl_FragCoord.xy / uRes; p.y = 1. - p.y;
  vec3 q = vec3(p, 1.) * uInv; vec2 uv = q.xy / q.z, st = p; float a = 1.;
  if (uFull < .5) {
    vec2 d = min(uv, 1. - uv) / max(fwidth(uv), 1e-6); float r = length(uv - .5) * 2., fr = max(fwidth(r), 1e-6);
    a = q.z > 0. ? clamp(min(d.x, d.y) + .5, 0., 1.) : 0.;
    if (uRound > .5) a *= clamp((1. - r) / fr + .5, 0., 1.);
    if (a <= 0.) discard;
    if (uSpan < .5) st = uCrop.xy + clamp(uv, 0., 1.) * uCrop.zw;
  }
  st.y = 1. - st.y;
  o = vec4(mix(texture(uA, st).rgb, texture(uB, st).rgb, uK), a);
}`;
let mapper = null, mapN = 0;
const areaRun = new Map(), areaBg = new Map(), areaClock = new Map();                 // por área: motor, textura e relógio · por cena: o vídeo ou a imagem de fundo
function getMapper() {
  if (mapper) return mapper;
  const cv = mapCanvas(), gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const T2 = gl.TEXTURE_2D, P = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, MAP_VS], [gl.FRAGMENT_SHADER, MAP_FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(P, x); }
  gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P);
  if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P));
  const L = {}; ['uA', 'uB', 'uInv', 'uRes', 'uCrop', 'uK', 'uRound', 'uSpan', 'uFull'].forEach(n => { L[n] = gl.getUniformLocation(P, n); });
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = () => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(T2, k, v);
    return t;
  };
  const target = () => ({ t: tex(), f: gl.createFramebuffer(), w: 0, h: 0 });
  const size = (o, w, h) => {
    if (o.w === w && o.h === h) return;
    o.w = w; o.h = h; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, o.t); gl.texImage2D(T2, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, o.t, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  return mapper = { gl, cv, P, L, vao, tex, size, progs: {}, inA: tex(), inB: tex(), live: target(), prev: target(), fade: 0, dur: 0, hold: 0 };
}
const upload = (m, t, src) => { const gl = m.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
const areaSizes = (a, W, H) => {
  const d = (i, j) => Math.hypot((a.c[i][0] - a.c[j][0]) * W, (a.c[i][1] - a.c[j][1]) * H);
  return [(d(0, 1) + d(3, 2)) / 2, (d(0, 3) + d(1, 2)) / 2];   // largura e altura médias, em pixels
};
// os ajustes de uma cena salva como o motor os lê do state. O logo é uma camada da saída inteira: não entra aqui
function areaUse(sc) {
  const u = { ovlOn: false, styleIsf: sc.styleIsf || '', style: morphStyle(sc) };
  SCENE_KEYS.forEach(k => { if (!(k in u)) u[k] = k in sc ? sc[k] : DEF[k]; });
  for (const k in sc.sa) { const el = document.getElementById(k); if (el && k in u) u[k] = waveVal(sc.sa[k], el); }
  const I = isfOf(u.style);
  if (sc.styleIsf && I) { u.isfVals = { ...state.isfVals, [I.id]: isfSanitize(I.def, sc.isfv) }; u.isfAuto = { ...state.isfAuto, [I.id]: sc.isfa || {} }; }
  return u;
}
function areaRender(m, a, sc, W, H, t, dt) {
  const gl = m.gl; let R = areaRun.get(a.id);
  let [w, h] = areaSizes(a, W, H); const k = Math.min(1, W / w, H / h), q = v => Math.max(32, Math.ceil(v * k / 16) * 16);
  w = Math.min(W, q(w)); h = Math.min(H, q(h));
  if (!R) {
    R = { eng: createEngine(m.cv, null, { sub: [w, h], progs: m.progs }), tex: m.tex(), tw: 0, th: 0, w, h, since: 0, ok: false, scene: '' };
    areaRun.set(a.id, R);
  }
  if (R.scene !== sc.id) { R.scene = sc.id; R.wait = t + 2; }       // troca de cena: a imagem antiga fica até a nova ter o que mostrar
  if (t < R.wait && (sc.source === 'video' || sc.source === 'image')) { const b = areaBg.get(sc.id); if (!b || !(b.ready || b.imgOk)) return R; }
  if (w !== R.w || h !== R.h) { R.w = w; R.h = h; R.since = t; }          // arrastando: espera assentar, para não recriar os buffers a cada quadro
  if (R.since && t - R.since > .25) { R.since = 0; R.eng.resize(w, h); }
  const use = areaUse(sc), keep = {}, bg = BG, fid = frameId, clk = [shpT, txtT, txtBeat, txtBeatN, txtAge, txtSeed];
  R.eng.prepare(use.style); if (!R.eng.isReady(use.style)) return R;       // compilando: preto (ou o último quadro), sem travar as outras
  for (const key in use) { keep[key] = state[key]; state[key] = use[key]; }
  try {
    BG = areaBg.get(sc.id) || NO_BG;
    const C = areaClock.get(sc.id) || { v: [0, 0, -1, 0, 0, 1], t: -1 }, step = C.t === t ? 0 : dt; areaClock.set(sc.id, C);
    [shpT, txtT, txtBeat, txtBeatN, txtAge, txtSeed] = C.v;                 // formas e texto: cada cena no seu tempo; em duas áreas, anda uma vez só e as duas ficam iguais
    frameId = sc.source === 'cam' && vfc ? 1e9 + camSeq : -2 * ++mapN;      // câmera: só reenvia quando chega quadro novo
    lutOf(lut, t); drawSource(step); R.eng.setStyle(use.style, true); R.eng.render(getSource(t), t, dt, audio, true);
    C.v = [shpT, txtT, txtBeat, txtBeatN, txtAge, txtSeed]; C.t = t;
    const [ew, eh] = R.eng.size; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.tex);
    if (R.tw !== ew || R.th !== eh) { R.tw = ew; R.th = eh; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, ew, eh, 0, gl.RGB, gl.UNSIGNED_BYTE, null); }
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, ew, eh); R.ok = true;
  } catch (e) { if (R.err !== sc.id) { R.err = sc.id; console.error(e); } }
  finally {
    Object.assign(state, keep); BG = bg; frameId = fid; [shpT, txtT, txtBeat, txtBeatN, txtAge, txtSeed] = clk;
  }
  return R;
}
// chamado no fim do drawFrame, na mesma tarefa: a cena ao vivo ainda está no canvas dela
function mapDraw(t, dt) {
  const cv = mapCanvas(), on = mapOn(); cv.hidden = !on; if (!on) return;
  const m = getMapper(); if (!m) return;
  const gl = m.gl, L = m.L, main = document.querySelector(isOut ? '#out' : '#pv'), W = main.width, H = main.height, T2 = gl.TEXTURE_2D;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const runs = state.areas.map(a => { const sc = areaFixed(a) && sceneById(areaSrc(a)); return sc ? areaRender(m, a, sc, W, H, t, dt) : null; });
  if (runs.some(Boolean)) buildLut(t);
  const live = state.areas.some(a => !areaFixed(a));
  if (live) {
    const mc = mixCanvas(), two = !mc.hidden;
    upload(m, m.inA, main); if (two) upload(m, m.inB, mc);
    m.size(m.live, W, H); m.size(m.prev, W, H);
  }
  gl.useProgram(m.P); gl.bindVertexArray(m.vao); gl.uniform1i(L.uA, 0); gl.uniform1i(L.uB, 1); gl.uniform2f(L.uRes, W, H); gl.viewport(0, 0, W, H);
  const draw = (A, B, k) => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(T2, B); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, A); gl.uniform1f(L.uK, k); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  if (live) {                                                  // o ao vivo (com os dois decks já misturados) num buffer: serve às áreas e à transição
    const two = !mixCanvas().hidden;
    gl.bindFramebuffer(gl.FRAMEBUFFER, m.live.f); gl.uniform1f(L.uFull, 1); draw(m.inA, two ? m.inB : m.inA, two ? state.morph.k : 0);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.uniform1f(L.uFull, 0);
  gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST);
  if (m.fade && !m.dur && t - m.hold > 4) m.fade = 0;          // a troca nunca terminou: não deixa a imagem antiga presa
  if (m.fade && m.dur) { m.fade = Math.max(0, m.fade - dt / m.dur); if (!m.fade) m.dur = 0; }
  state.areas.forEach((a, i) => {
    const R = runs[i], fixed = areaFixed(a); if (fixed && !(R && R.ok)) return;
    const xs = a.c.map(p => p[0]), ys = a.c.map(p => p[1]), x0 = Math.floor(Math.min(...xs) * W) - 1, x1 = Math.ceil(Math.max(...xs) * W) + 1, y0 = Math.floor((1 - Math.max(...ys)) * H) - 1, y1 = Math.ceil((1 - Math.min(...ys)) * H) + 1;
    gl.scissor(Math.max(0, x0), Math.max(0, y0), x1 - Math.max(0, x0), y1 - Math.max(0, y0));
    const [w, h] = areaSizes(a, W, H), r = w / h / (W / H);    // ao vivo: corta para preencher a área sem esticar
    gl.uniform4fv(L.uCrop, fixed ? [0, 0, 1, 1] : r > 1 ? [0, (1 - 1 / r) / 2, 1, 1 / r] : [(1 - r) / 2, 0, r, 1]);
    gl.uniform1f(L.uSpan, areaSrc(a) === 'span' ? 1 : 0); gl.uniform1f(L.uRound, a.round ? 1 : 0); gl.uniformMatrix3fv(L.uInv, false, quadInv(a.c));
    if (fixed) draw(R.tex, R.tex, 0); else draw(m.live.t, m.prev.t, m.fade);
  });
  gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);           // os motores que dividem este contexto contam com os dois desligados
}
// transição com áreas ligadas: sempre um fade, e só nas áreas ao vivo (as fixas não piscam)
function mapFreeze() { const m = mapper; if (!m || !m.live.w) return; [m.live, m.prev] = [m.prev, m.live]; m.fade = 1; m.dur = 0; m.hold = performance.now() / 1000; }
function mapFade(secs) { const m = mapper; if (m && m.fade) m.dur = Math.max(.05, secs); }
function areaReset() { areaRun.forEach(R => R.eng.reset()); }    // a lista de efeitos mudou
const NO_BG = mkBg();

/* ---------- arquivos de fundo e limpeza ---------- */
function areaSweep() {                                         // solta o que nenhuma área usa mais
  const used = new Set(areaScenes().filter(s => s.source === 'video' || s.source === 'image').map(s => s.id)), ids = new Set(mapOn() ? state.areas.filter(areaFixed).map(a => a.id) : []);
  areaBg.forEach((m, id) => { if (!used.has(id)) { areaBg.delete(id); loadBg(m, null); } });
  areaClock.forEach((_, id) => { if (!areaScenes().some(s => s.id === id)) areaClock.delete(id); });
  areaRun.forEach((R, id) => { if (!ids.has(id)) { areaRun.delete(id); R.eng.free(); mapper.gl.deleteTexture(R.tex); } });
  return used;
}
async function areaFile(id, blob) {
  let m = areaBg.get(id); if (m && m.blob === blob) return;
  if (!m) { m = mkBg(); m.area = id; areaBg.set(id, m); }
  if (!isOut) send({ t: 'areafile', id, blob });
  await loadBg(m, blob);
}
let areaHadCam = false;
function areaSync() {                                          // painel: depois de mexer nas áreas ou nas cenas
  if (isOut) return;
  for (const id of areaSweep()) sceneBlob(sceneById(id)).then(b => { if (b && areaScenes().some(s => s.id === id)) areaFile(id, b); });
  if (areaScenes().some(s => s.cutout)) loadCut();
  if (mapCam() !== areaHadCam) { areaHadCam = mapCam(); applySource(); }
  if (mapOn()) pushState();                                    // apagar ou editar uma cena só salva: o projetor também precisa saber
  applyMask(); if (areaDraw) { areaDraw(); areaBar(); }
}
const areaHello = () => areaBg.forEach((m, id) => { if (m.blob) send({ t: 'areafile', id, blob: m.blob }); });
function areaLoad() {                                          // o que veio salvo: descarta o que estiver estragado
  state.areas = (Array.isArray(state.areas) ? state.areas : []).filter(a => a && a.id && Array.isArray(a.c) && a.c.length === 4 && a.c.every(p => Array.isArray(p) && p.every(Number.isFinite)) && quadOk(a.c)).slice(0, AREA_MAX);
  state.areas.forEach(a => { if (typeof a.scene !== 'string' || !a.scene) a.scene = 'live'; });
  areaHadCam = mapCam();
}

/* ---------- contornos: no projetor (guia) e no editor ---------- */
function areaOutline(box) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), tags = document.createElement('div');
  svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); box.append(svg, tags);
  return sel => {
    svg.replaceChildren(...state.areas.map((a, i) => { const p = document.createElementNS(NS, 'polygon'); p.dataset.i = i; p.setAttribute('points', areaPts(a).map(([x, y]) => x * 100 + ',' + y * 100).join(' ')); p.classList.toggle('sel', i === sel); return p; }));
    tags.replaceChildren(...state.areas.map((a, i) => { const b = document.createElement('b'); b.textContent = i + 1; b.classList.toggle('sel', i === sel); b.style.left = a.c.reduce((s, p) => s + p[0], 0) * 25 + '%'; b.style.top = a.c.reduce((s, p) => s + p[1], 0) * 25 + '%'; return b; }));
  };
}
let areaDraw = null, areaGuide = null;
function areaGuideDraw() {                                     // projetor: os contornos só aparecem enquanto a aba Areas está aberta
  const g = $('#areaGuide'); if (!areaGuide) areaGuide = areaOutline(g);
  const on = state.areaEdit >= 0; g.hidden = !on; if (on) areaGuide(state.areaEdit);
}

/* ---------- editor (aba Areas da janela Keystone) ---------- */
let areaPt = -1;                                               // canto selecionado na área atual; -1 = a área inteira
const areaTab = () => !isOut && $('#warpDlg').open && !$('#paneAreas').hidden;
function areaMove(i, pt, dx, dy, from) {                       // move um canto, ou a área toda, a partir de `from`
  const a = state.areas[i], c = from.map(p => p.slice());
  if (pt >= 0) c[pt] = [clamp(c[pt][0] + dx), clamp(c[pt][1] + dy)];
  else {
    const xs = c.map(p => p[0]), ys = c.map(p => p[1]); dx = clamp(dx, -Math.min(...xs), 1 - Math.max(...xs)); dy = clamp(dy, -Math.min(...ys), 1 - Math.max(...ys));
    c.forEach(p => { p[0] += dx; p[1] += dy; });
  }
  if (!quadOk(c)) return;
  a.c = c.map(p => p.map(v => Math.round(v * 1e4) / 1e4)); areaDraw(); applyMask(); commit();
}
function areaKey(e) {
  if (!areaTab() || !state.areas[state.areaEdit]) return false;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return false;
  e.preventDefault(); const st = e.shiftKey ? .01 : .002;
  areaMove(state.areaEdit, areaPt, d[0] * st, d[1] * st, state.areas[state.areaEdit].c); return true;
}
function areaMirror() {                                        // o que está no ar, por trás do editor
  if (!areaTab()) return;
  const c = $('#areaBox canvas'); c.getContext('2d').drawImage(mapOn() ? mapCanvas() : $('#pv'), 0, 0, c.width, c.height);
}
function areaOpen(on) { state.areaEdit = on ? clamp(state.areaEdit, 0, Math.max(0, state.areas.length - 1)) : -1; areaPt = -1; if (on) areaDraw(); else areaBar(); commit(); }
/* ---------- trocar a cena de uma área na tela principal ----------
   Arrastar uma cena para cima da área na prévia, ou escolher a área (na prévia, na barra ou num pad MIDI) e clicar na cena. */
let areaTo = null, areaPick = null;                            // id da área que recebe as próximas cenas; null = ao vivo, como sempre
function areaPut(id, scene) { const a = areaOf(id); if (!a) return; a.scene = scene; commit(); renderScenes(); }
function areaFollow(a) {                                       // opções de seguir: o ao vivo e as outras áreas (menos as que já seguem esta: daria volta)
  const opt = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; return o; };
  return [opt('live', 'Follow live'), ...state.areas.map((b, i) => areaFollows(b, a.id) ? null : opt('@' + b.id, 'Follow area ' + (i + 1))).filter(Boolean)];
}
function areaChoose(id) { areaTo = areaTo === id ? null : id; renderScenes(); }
function areaBar() {
  const on = mapOn(), bar = $('#areaBar'), box = $('#areaPick'), was = bar.hidden;
  if (areaTo && (!on || !areaOf(areaTo))) areaTo = null;
  bar.hidden = box.hidden = !on; if (was !== bar.hidden) layoutPv(); if (!on) return;
  const btn = (n, txt, title, cls, fn) => { const b = document.createElement('button'); b.className = 'small' + (cls ? ' picked' : ''); b.textContent = txt; b.title = title; if (n != null) { b.dataset.midi = 'area' + n; b.dataset.label = n ? 'Area ' + n : 'Scenes to live'; b.setAttribute('aria-pressed', String(!!cls)); } b.onclick = fn; return b; };
  const shows = a => areaFixed(a) ? (s => s ? s.name || (scFx(s) ? scFx(s).name : 'Scene') : 'deleted scene')(sceneById(areaSrc(a))) : 'the live scene', lb = document.createElement('span');
  lb.textContent = 'Scenes go to';
  bar.replaceChildren(lb, btn(0, 'Live', 'Clicking a scene puts it on air', !areaTo, () => areaTo && areaChoose(areaTo)),
    ...state.areas.map((a, i) => btn(i + 1, i + 1, 'Area ' + (i + 1) + ', showing ' + shows(a) + (a.scene[0] === '@' ? ' (follows area ' + (state.areas.findIndex(b => b.id === a.scene.slice(1)) + 1) + ')' : '') + '. Pick it, then click a scene', a.id === areaTo, () => areaChoose(a.id))));
  if (areaTo) {
    const a = areaOf(areaTo), s = document.createElement('select'), fol = areaFollow(a);
    s.id = 'areaFollow'; s.title = 'What area ' + (state.areas.indexOf(a) + 1) + ' follows: it always shows the same as what it follows, until you click a scene for it'; s.setAttribute('aria-label', 'Follow');
    if (!fol.some(o => o.value === a.scene)) { const o = document.createElement('option'); o.value = ''; o.textContent = 'Own scene'; o.disabled = true; s.append(o); }
    s.append(...fol); s.value = fol.some(o => o.value === a.scene) ? a.scene : '';
    s.onchange = () => { const v = s.value; s.blur(); areaPut(areaTo, v); }; bar.append(s);
  }
  areaPick(state.areas.findIndex(a => a.id === areaTo)); box.classList.toggle('has', !!areaTo); renderMidi();
}
function initAreaPick() {
  const box = $('#areaPick'), hit = e => { const p = e.target.closest('polygon'); return p && state.areas[+p.dataset.i]; };
  const over = p => box.querySelectorAll('polygon').forEach(x => x.classList.toggle('over', x === p));
  areaPick = areaOutline(box);
  box.onclick = e => { const a = hit(e); if (a) areaChoose(a.id); };
  box.ondragover = e => { if (!slotDrag || !hit(e)) return over(null); e.preventDefault(); over(e.target.closest('polygon')); };
  box.ondragleave = () => over(null);
  box.ondrop = e => {
    const a = hit(e), d = e.dataTransfer.getData('text/plain'); if (!a || !d.startsWith('scene:')) return;
    e.preventDefault(); slotDragEnd(); const sc = state.scenes[+d.slice(6)]; if (sc) areaPut(a.id, sc.id);
  };
  addEventListener('keydown', e => { if (e.key === 'Escape' && areaTo && !document.querySelector('dialog[open]')) areaChoose(areaTo); });
}
function initAreas() {
  initAreaPick();
  const box = $('#areaBox'), outline = areaOutline(box), sel = $('#areaScene');
  const hs = [0, 1, 2, 3].map(i => {
    const h = document.createElement('div'); h.className = 'hd'; box.append(h);
    h.onpointerdown = e => { areaPt = i; drag(e, h); }; return h;
  });
  const cur = () => state.areas[state.areaEdit];
  function drag(e, el) {
    e.preventDefault(); e.stopPropagation(); if (document.activeElement) document.activeElement.blur();   // as setas voltam a valer para a área
    el.setPointerCapture(e.pointerId); const r = box.getBoundingClientRect(), i = state.areaEdit, from = cur().c, pt = areaPt; areaDraw();
    el.onpointermove = m => areaMove(i, pt, (m.clientX - e.clientX) / r.width, (m.clientY - e.clientY) / r.height, from);
    el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; };
  }
  box.onpointerdown = e => { const p = e.target.closest('polygon'); if (!p) return; state.areaEdit = +p.dataset.i; areaPt = -1; commit(); drag(e, box); };
  const options = () => {
    const opt = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; return o; };
    const l = [...areaFollow(cur()), opt('span', 'Live, one picture across the areas')];
    state.banks.forEach(b => {
      const g = document.createElement('optgroup'); g.label = b.name;
      b.scenes.forEach((s, i) => { if (s) g.append(opt(s.id, i + 1 + '. ' + (s.name || (scFx(s) ? scFx(s).name : 'Scene')))); }); if (g.children.length) l.push(g);
    });
    const a = cur(); if (areaFixed(a) && a.scene[0] !== '@' && !sceneById(a.scene)) l.push(opt(a.scene, 'Deleted scene (black)'));
    return l;
  };
  areaDraw = () => {
    if (!areaTab()) return;
    const a = cur(); outline(state.areaEdit); $('#mapOn').checked = !!state.mapOn;
    hs.forEach((h, i) => { h.hidden = !a; if (a) { h.style.left = a.c[i][0] * 100 + '%'; h.style.top = a.c[i][1] * 100 + '%'; h.classList.toggle('sel', i === areaPt); } });
    $('#areaRow').hidden = !a; $('#areaEmpty').hidden = !!state.areas.length; $('#areaAdd').disabled = $('#areaDup').disabled = state.areas.length >= AREA_MAX;
    if (!a) return;
    $('#areaNum').textContent = 'Area ' + (state.areaEdit + 1); $('#areaRound').checked = !!a.round;
    if (document.activeElement !== sel) sel.replaceChildren(...options()); sel.value = a.scene;
  };
  const done = () => { areaDraw(); commit(); areaSync(); };
  const add = a => { state.areas = [...state.areas, a]; state.areaEdit = state.areas.length - 1; areaPt = -1; if (state.areas.length === 1) state.mapOn = true; done(); };
  $('#areaAdd').onclick = () => {
    const n = state.areas.length, x = .04 + n % 4 * .24, y = n < 4 ? .08 : .54, free = state.scenes.find(s => s && !state.areas.some(a => a.scene === s.id));
    add({ id: newId('a'), c: [[x, y], [x + .2, y], [x + .2, y + .38], [x, y + .38]], scene: n && free ? free.id : 'live', round: false });
  };
  $('#areaDup').onclick = () => {
    const a = structuredClone(cur()); a.id = newId('a');
    const mx = Math.max(...a.c.map(p => p[0])) + .04 <= 1 ? .04 : -.04, my = Math.max(...a.c.map(p => p[1])) + .04 <= 1 ? .04 : -.04;
    a.c = a.c.map(([u, v]) => [clamp(u + mx), clamp(v + my)]); if (quadOk(a.c)) add(a);
  };
  $('#areaDel').onclick = () => {
    const gone = cur(), had = areaSrc(gone); state.areas.forEach(a => { if (a.scene === '@' + gone.id) a.scene = had; });   // quem a seguia fica com o que ela mostrava
    state.areas = state.areas.filter((_, i) => i !== state.areaEdit); state.areaEdit = Math.max(0, state.areaEdit - 1); areaPt = -1; done(); };
  $('#mapOn').onchange = e => { state.mapOn = e.target.checked; done(); };
  sel.onchange = () => { cur().scene = sel.value; done(); };
  $('#areaRound').onchange = e => { cur().round = e.target.checked; done(); };
  areaSync();
}
