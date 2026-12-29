'use strict';
// Suporte a ISF (Interactive Shader Format, https://isf.video): lê o cabeçalho JSON, traduz o GLSL para o WebGL2 do app
// e guarda os shaders importados como efeitos no FIM da lista EFFECTS. Script comum, sem módulo, carregado depois de effects.js.
// Aqui só há lógica pura (sem GL e sem DOM): o desenho em si (passes, buffers, texturas) fica no createEngine do index.html.

const ISF_TYPES = ['event', 'bool', 'long', 'float', 'point2D', 'color', 'image', 'audio', 'audioFFT'];
const ISF_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
const ISF_RESERVED = new Set(['PASSINDEX', 'RENDERSIZE', 'TIME', 'TIMEDELTA', 'DATE', 'FRAMEINDEX', 'isf_FragNormCoord', 'vv_FragNormCoord', 'vUv', 'isf_Out']);
const ISF_LIMITS = { src: 512 * 1024, inputs: 64, passes: 16, samplers: 14, size: 4096 };
const ISF_BASE = typeof EFFECTS !== 'undefined' ? EFFECTS.length : 0;   // quantos efeitos o app já traz: os ISF entram depois deles
const ISF_AUDIO_N = 128;                                                // largura das texturas de áudio (forma de onda e espectro)

const isfNum = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;
const isfArr = (v, n, d) => Array.isArray(v) && v.length >= n ? v.slice(0, n).map((x, i) => isfNum(x, d[i])) : d.slice();

/* ---------- Shadertoy ----------
   Código com mainImage() e sem cabeçalho ISF. Vira um efeito como os ISF: o texto guardado é o original, e os controles
   (velocidade, cores, mouse e o que entra em cada iChannel) são entradas comuns, então cenas, projeto e projetor já funcionam. */
const isfStrip = s => s.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ' ');
function isShadertoy(src) {
  const m = /\/\*([\s\S]*?)\*\//.exec(src);
  return !(m && m[1].trim().startsWith('{')) && /\bvoid\s+mainImage\s*\(/.test(isfStrip(src));
}
function stDef(src, fileName) {
  const code = isfStrip(src), used = n => new RegExp('\\b' + n + '\\b').test(code), warnings = [];
  const inputs = [{ name: 'stSpeed', type: 'float', label: 'Speed', min: 0, max: 3, def: 1 },
    { name: 'stColors', type: 'long', label: 'Colors', values: [0, 1], labels: ['Original', 'App palette'], def: 0 }];
  const channels = [0, 1, 2, 3].filter(n => used('iChannel' + n));
  for (const n of channels) inputs.push({ name: 'stChan' + n, type: 'long', label: 'iChannel' + n, values: [0, 1, 2], labels: ['Scene background', 'Noise', 'Audio'], def: n ? 1 : 0 });
  if (used('iMouse')) inputs.push({ name: 'stMouse', type: 'point2D', label: 'Mouse', min: [0, 0], max: [1, 1], def: [0, 0] });
  if (channels.length) warnings.push('Choose what goes into each iChannel in the shader controls. Buffer passes are not supported.');
  const base = String(fileName || '').replace(/\.[^.]*$/, '').replace(/[-_]+/g, ' ').trim();
  return { ok: true, error: '', warnings, def: { name: (base || 'Shadertoy').slice(0, 40), description: 'Shadertoy shader', credit: '', inputs, passes: [{ target: '', persistent: false, float: false, width: null, height: null }],
    imported: [], usesAudio: channels.length > 0, usesImage: true, shadertoy: true, channels } };
}
function stGlsl(src) {
  return ['#version 300 es', 'precision highp float;', 'precision highp int;', 'precision highp sampler2D;', 'out vec4 isf_Out;', '#define texture2D texture', '#define texture2DLod textureLod',
    'uniform vec3 iResolution; uniform float iTime, iTimeDelta, iFrameRate, iSampleRate; uniform int iFrame; uniform vec4 iMouse, iDate;',
    'uniform sampler2D iChannel0, iChannel1, iChannel2, iChannel3; uniform float iChannelTime[4]; uniform vec3 iChannelResolution[4];',
    'uniform sampler2D stPal; uniform int stColors;', '#line 1'].join('\n') + '\n' + src.replace(/^[ \t]*#version.*$/gm, '') + '\n' + [
    'void main(){',
    '  vec4 c = vec4(0, 0, 0, 1); mainImage(c, gl_FragCoord.xy); vec3 r = clamp(c.rgb, 0., 1.);',
    '  if (stColors == 1) { float l = dot(r, vec3(.299, .587, .114)); r = texture(stPal, vec2(l * .99609 + .00195, .5)).rgb * smoothstep(0., .12, l); }',
    '  isf_Out = vec4(r, 1);', '}'].join('\n');
}

/* ---------- leitura do cabeçalho ---------- */
// devolve { ok, error, warnings, def }. def: { name, description, credit, inputs, passes, imported, usesAudio, usesImage }
function isfParse(src, fileName) {
  const out = { ok: false, error: '', warnings: [], def: null };
  if (typeof src !== 'string' || !src.trim()) { out.error = 'The file is empty.'; return out; }
  if (src.length > ISF_LIMITS.src) { out.error = 'The file is too big for a shader (over 512 KB).'; return out; }
  if (isShadertoy(src)) return stDef(src, fileName);
  const m = /\/\*([\s\S]*?)\*\//.exec(src);
  if (!m || !m[1].trim().startsWith('{')) { out.error = 'This is not a shader the app can read: it needs a mainImage() function (Shadertoy) or an ISF JSON header (/*{ … }*/).'; return out; }
  let raw;
  try { raw = JSON.parse(m[1]); }
  catch (e) {
    try { raw = JSON.parse(m[1].replace(/,\s*([}\]])/g, '$1')); }       // vírgula sobrando antes de } ou ]: erro comum em cabeçalhos escritos à mão
    catch (e2) { out.error = 'The ISF header is not valid JSON (' + e.message + ').'; return out; }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { out.error = 'The ISF header must be a JSON object.'; return out; }
  const inputs = [], names = new Set();
  const rawIn = raw.INPUTS === undefined ? [] : raw.INPUTS;
  if (!Array.isArray(rawIn)) { out.error = 'INPUTS must be a list.'; return out; }
  if (rawIn.length > ISF_LIMITS.inputs) { out.error = 'Too many inputs (the limit is ' + ISF_LIMITS.inputs + ').'; return out; }
  for (let k = 0; k < rawIn.length; k++) {
    const r = rawIn[k];
    if (!r || typeof r.NAME !== 'string' || !ISF_NAME.test(r.NAME) || ISF_RESERVED.has(r.NAME)) { out.error = 'Input ' + (k + 1) + ' has a missing or invalid NAME.'; return out; }
    if (!ISF_TYPES.includes(r.TYPE)) { out.error = 'Input "' + r.NAME + '" has an unknown TYPE (' + JSON.stringify(r.TYPE) + ').'; return out; }
    if (names.has(r.NAME)) { out.error = 'The name "' + r.NAME + '" is used twice.'; return out; }
    names.add(r.NAME);
    const i = { name: r.NAME, type: r.TYPE, label: typeof r.LABEL === 'string' && r.LABEL ? r.LABEL : r.NAME };
    if (i.type === 'float') {
      i.min = isfNum(r.MIN, 0); i.max = isfNum(r.MAX, 1); if (i.max <= i.min) i.max = i.min + 1;
      i.def = Math.min(i.max, Math.max(i.min, isfNum(r.DEFAULT, i.min)));
    } else if (i.type === 'long') {
      i.values = Array.isArray(r.VALUES) && r.VALUES.length ? r.VALUES.map(v => Math.round(isfNum(v, 0))) : [0, 1];
      i.labels = i.values.map((v, n) => Array.isArray(r.LABELS) && r.LABELS[n] != null ? String(r.LABELS[n]) : String(v));
      i.def = i.values.includes(r.DEFAULT) ? r.DEFAULT : i.values[0];
    } else if (i.type === 'bool') i.def = !!r.DEFAULT;
    else if (i.type === 'point2D') {
      i.min = isfArr(r.MIN, 2, [0, 0]); i.max = Array.isArray(r.MAX) && r.MAX.length >= 2 ? isfArr(r.MAX, 2, [1, 1]) : null;   // sem MAX: o tamanho da tela
      const ref = i.max || [1280, 720], d = isfArr(r.DEFAULT, 2, i.min);
      i.def = [0, 1].map(n => Math.min(1, Math.max(0, (d[n] - i.min[n]) / ((ref[n] - i.min[n]) || 1))));   // guardado de 0 a 1 entre MIN e MAX
    } else if (i.type === 'color') i.def = isfArr(r.DEFAULT, 4, [0, 0, 0, 1]).map(v => Math.min(1, Math.max(0, v)));
    inputs.push(i);
  }
  const rawPasses = Array.isArray(raw.PASSES) && raw.PASSES.length ? raw.PASSES : [{}];
  if (rawPasses.length > ISF_LIMITS.passes) { out.error = 'Too many passes (the limit is ' + ISF_LIMITS.passes + ').'; return out; }
  const passes = [], targets = new Set();
  for (let k = 0; k < rawPasses.length; k++) {
    const p = rawPasses[k] || {};
    let target = '';
    if (p.TARGET != null) {
      if (typeof p.TARGET !== 'string' || !ISF_NAME.test(p.TARGET) || ISF_RESERVED.has(p.TARGET) || names.has(p.TARGET)) { out.error = 'Pass ' + (k + 1) + ' has an invalid or repeated TARGET.'; return out; }
      target = p.TARGET; targets.add(target);
    }
    passes.push({ target, persistent: !!p.PERSISTENT, float: !!p.FLOAT, width: p.WIDTH == null ? null : p.WIDTH, height: p.HEIGHT == null ? null : p.HEIGHT });
  }
  const imported = raw.IMPORTED && typeof raw.IMPORTED === 'object' ? (Array.isArray(raw.IMPORTED) ? raw.IMPORTED.map(x => x && x.NAME) : Object.keys(raw.IMPORTED)).filter(n => typeof n === 'string' && ISF_NAME.test(n) && !names.has(n) && !targets.has(n)) : [];
  if (imported.length) out.warnings.push('Imported images are not supported (' + imported.join(', ') + '): they show as black.');
  if (inputs.filter(i => i.type === 'image').length > 1) out.warnings.push('Every image input uses the scene background.');
  const base = String(fileName || '').replace(/\.[^.]*$/, '').replace(/[-_]+/g, ' ').trim();
  out.def = {
    name: (base || (typeof raw.CREDIT === 'string' && raw.CREDIT.trim().slice(0, 40)) || 'ISF shader').slice(0, 40),
    description: typeof raw.DESCRIPTION === 'string' ? raw.DESCRIPTION.slice(0, 300) : '',
    credit: typeof raw.CREDIT === 'string' ? raw.CREDIT.slice(0, 120) : '',
    inputs, passes, imported,
    usesAudio: inputs.some(i => i.type === 'audio' || i.type === 'audioFFT'),
    usesImage: inputs.some(i => i.type === 'image') || passes.length > 0,
  };
  const samplers = inputs.filter(i => i.type === 'image' || i.type === 'audio' || i.type === 'audioFFT').length + imported.length + targets.size;
  if (samplers > ISF_LIMITS.samplers) { out.error = 'This shader needs ' + samplers + ' textures; the limit is ' + ISF_LIMITS.samplers + '.'; out.def = null; return out; }
  out.ok = true;
  return out;
}

/* ---------- tradução para GLSL ES 3.00 (WebGL2) ---------- */
// O ISF foi escrito para GLSL 1.20: gl_FragColor, texture2D e as funções IMG_*. Tudo vira macro por cima do código original,
// que entra intacto depois de "#line 1": as linhas dos erros do compilador são as do arquivo.
function isfSamplerNames(def) {
  return def.inputs.filter(i => i.type === 'image' || i.type === 'audio' || i.type === 'audioFFT').map(i => i.name)
    .concat(def.imported, def.passes.filter(p => p.target).map(p => p.target));
}
function isfGlsl(def, src) {
  if (def.shadertoy) return stGlsl(src);
  const L = ['#version 300 es', 'precision highp float;', 'precision highp int;', 'precision highp sampler2D;',
    'in vec2 vUv; out vec4 isf_Out;',
    '#define gl_FragColor isf_Out', '#define texture2D texture', '#define texture2DRect texture', '#define texture2DLod textureLod',
    'uniform int PASSINDEX, FRAMEINDEX; uniform vec2 RENDERSIZE; uniform float TIME, TIMEDELTA; uniform vec4 DATE;',
    '#define isf_FragNormCoord vUv', '#define vv_FragNormCoord vUv',
    '#define IMG_SIZE(i) vec2(textureSize(i, 0))', '#define IMG_PIXEL(i, c) texture(i, (c) / vec2(textureSize(i, 0)))',
    '#define IMG_NORM_PIXEL(i, c) texture(i, c)', '#define IMG_THIS_PIXEL(i) texture(i, vUv)', '#define IMG_THIS_NORM_PIXEL(i) texture(i, vUv)'];
  const GL = { float: 'float', long: 'int', bool: 'bool', event: 'bool', point2D: 'vec2', color: 'vec4' };
  for (const i of def.inputs) if (GL[i.type]) L.push('uniform ' + GL[i.type] + ' ' + i.name + ';');
  for (const n of isfSamplerNames(def)) L.push('uniform sampler2D ' + n + '; uniform vec4 _' + n + '_imgRect; uniform vec2 _' + n + '_imgSize; uniform bool _' + n + '_flip;');
  L.push('#line 1');
  return L.join('\n') + '\n' + src.replace(/^[ \t]*#version.*$/gm, '');   // o #version do ISF (se houver) já foi trocado pelo de cima
}

/* ---------- WIDTH e HEIGHT dos passes: expressões como "$WIDTH/4.0" ou "floor($WIDTH/$size)" ---------- */
// avaliador próprio (nunca eval): números, + - * / % ^, parênteses e algumas funções
function isfExpr(s, vars) {
  if (typeof s === 'number') return s;
  if (typeof s !== 'string') return NaN;
  const t = s.replace(/\$([A-Za-z_]\w*)/g, (m, n) => n in vars ? '(' + Number(vars[n]) + ')' : '(NaN)').match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[A-Za-z_]\w*|[-+*/%^(),]|\S/gi);
  if (!t) return NaN;
  let p = 0, bad = false;
  const FN = { floor: Math.floor, ceil: Math.ceil, round: Math.round, abs: Math.abs, sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, log: Math.log, exp: Math.exp, min: Math.min, max: Math.max, pow: Math.pow };
  const peek = () => t[p], eat = x => t[p] === x ? (p++, true) : false;
  function atom() {
    const x = t[p++];
    if (x === undefined) { bad = true; return NaN; }
    if (/^[\d.]/.test(x)) return parseFloat(x);
    if (x === '(') { const v = expr(); if (!eat(')')) bad = true; return v; }
    if (/^[A-Za-z_]/.test(x)) {
      const l = x.toLowerCase();
      if (l === 'nan') return NaN; if (l === 'pi') return Math.PI;
      if (FN[l] && eat('(')) { const a = []; if (!eat(')')) { do a.push(expr()); while (eat(',')); if (!eat(')')) bad = true; } return FN[l](...a); }
    }
    bad = true; return NaN;
  }
  function pow() { const b = atom(); return eat('^') ? Math.pow(b, unary()) : b; }
  function unary() { if (eat('-')) return -unary(); if (eat('+')) return unary(); return pow(); }
  function term() { let v = unary(); for (;;) { if (eat('*')) v *= unary(); else if (eat('/')) v /= unary(); else if (eat('%')) v %= unary(); else return v; } }
  function expr() { let v = term(); for (;;) { if (eat('+')) v += term(); else if (eat('-')) v -= term(); else return v; } }
  const v = expr();
  return bad || p < t.length || !isFinite(v) ? NaN : v;
}
const isfSize = (e, ref, vars) => { if (e == null) return ref; const v = isfExpr(e, vars); return Math.min(ISF_LIMITS.size, Math.max(1, Math.round(isFinite(v) ? v : ref))); };   // sem expressão: o tamanho de referência (da tela)

/* ---------- valores das entradas (o que o painel mostra e as cenas guardam) ---------- */
function isfDefaults(def) {
  const v = {};
  for (const i of def.inputs) {
    if (i.type === 'float' || i.type === 'long' || i.type === 'bool') v[i.name] = i.def;
    else if (i.type === 'point2D' || i.type === 'color') v[i.name] = i.def.slice();
  }
  return v;
}
// aceita o que veio de uma cena ou do disco: devolve só valores válidos, com o padrão no lugar do que faltar ou estiver errado
function isfSanitize(def, vals) {
  const o = isfDefaults(def), s = vals && typeof vals === 'object' ? vals : {};
  for (const i of def.inputs) {
    const x = s[i.name];
    if (i.type === 'float') { if (typeof x === 'number' && isFinite(x)) o[i.name] = Math.min(i.max, Math.max(i.min, x)); }
    else if (i.type === 'long') { if (i.values.includes(x)) o[i.name] = x; }
    else if (i.type === 'bool') { if (typeof x === 'boolean') o[i.name] = x; }
    else if (i.type === 'point2D') { if (Array.isArray(x) && x.length >= 2) o[i.name] = [0, 1].map(n => Math.min(1, Math.max(0, isfNum(x[n], i.def[n])))); }
    else if (i.type === 'color') { if (Array.isArray(x) && x.length >= 4) o[i.name] = [0, 1, 2, 3].map(n => Math.min(1, Math.max(0, isfNum(x[n], i.def[n])))); }
  }
  return o;
}
// valor que vai para o shader: point2D sai em pixels, entre MIN e MAX (sem MAX, até o tamanho da tela)
function isfPoint(i, v, w, h) { const mx = i.max || [w, h]; return [0, 1].map(n => i.min[n] + v[n] * (mx[n] - i.min[n])); }

/* ---------- a lista de efeitos ISF dentro de EFFECTS ---------- */
// items: [{ id, name, src }] na ordem em que aparecem. Devolve os que não deram certo: [{ id, name, error }]
function isfSetList(items) {
  EFFECTS.length = ISF_BASE;
  const bad = [];
  for (const it of items) {
    const r = isfParse(it.src, it.name);
    if (!r.ok) { bad.push({ id: it.id, name: it.name, error: r.error }); continue; }
    EFFECTS.push({ name: it.name, fs: '', isf: { id: it.id, def: r.def, glsl: isfGlsl(r.def, it.src), warnings: r.warnings } });
  }
  return bad;
}
const isfIndex = id => id ? EFFECTS.findIndex(e => e.isf && e.isf.id === id) : -1;
const isfOf = i => EFFECTS[i] && EFFECTS[i].isf || null;

/* ---------- pacote .zip com shaders ----------
   Leitor mínimo de zip (sem biblioteca): lê o diretório central e descomprime com o DecompressionStream do navegador (deflate-raw).
   Devolve os shaders (.fs, .isf, .frag) em [{ name, text }] ou [{ name, error }]; o resto do pacote (imagens, .vs, pastas) é ignorado.
   Não lê zip64 nem arquivos com senha. Os limites protegem de um zip "bomba": o tamanho declarado e o realmente descomprimido contam. */
const ISF_ZIP = { file: 64 * 1024 * 1024, entries: 400, shaders: 200 };
const isfIsShaderName = n => /\.(fs|isf|frag|glsl)$/i.test(n);
async function isfInflate(bytes, limit) {
  const ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(), rd = ds.readable.getReader();
  w.write(bytes).catch(() => {}); w.close().catch(() => {});
  const parts = []; let total = 0;
  for (;;) {
    const { value, done } = await rd.read(); if (done) break;
    total += value.length; if (total > limit) { rd.cancel().catch(() => {}); throw new Error('too big'); }
    parts.push(value);
  }
  const out = new Uint8Array(total); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
async function isfUnzip(buf) {
  const u8 = ArrayBuffer.isView(buf) ? new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength) : new Uint8Array(buf);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), bad = m => { throw new Error(m); };
  if (u8.length > ISF_ZIP.file) bad('The zip is too big (over 64 MB).');
  let e = -1;                                                    // fim do diretório central (EOCD): a assinatura 0x06054b50 nos últimos 64 KB
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 22 - 65535); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) bad('This is not a valid zip file.');
  const count = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
  if (count === 0xffff || p === 0xffffffff) bad('Zip64 files are not supported. Zip the shaders again, or add them one by one.');
  if (count > ISF_ZIP.entries) bad('The zip has too many files (over ' + ISF_ZIP.entries + ').');
  const dec = new TextDecoder('utf-8'), out = [];
  for (let k = 0; k < count; k++) {
    if (p + 46 > u8.length || dv.getUint32(p, true) !== 0x02014b50) bad('The zip is damaged.');
    const flag = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl)).replace(/\\/g, '/');
    p += 46 + nl + xl + cl;
    if (name.endsWith('/') || !isfIsShaderName(name) || /(^|\/)(__MACOSX|\.[^/]*)(\/|$)/.test(name)) continue;   // pastas, outros arquivos, lixo do macOS e arquivos ocultos
    if (out.length >= ISF_ZIP.shaders) { out.push({ name, error: 'Too many shaders in the zip (the limit is ' + ISF_ZIP.shaders + ').' }); break; }
    const base = name.slice(name.lastIndexOf('/') + 1);
    try {
      if (flag & 1) throw new Error('The file is password protected.');
      if (usize > ISF_LIMITS.src) throw new Error('The file is too big for a shader (over 512 KB).');
      if (off + 30 > u8.length || dv.getUint32(off, true) !== 0x04034b50) throw new Error('The zip is damaged.');
      const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
      if (start + csize > u8.length) throw new Error('The zip is damaged.');
      const raw = u8.subarray(start, start + csize);
      let bytes;
      if (method === 0) bytes = raw;
      else if (method === 8) bytes = await isfInflate(raw, ISF_LIMITS.src);
      else throw new Error('This zip uses a compression method that is not supported.');
      if (bytes.length > ISF_LIMITS.src) throw new Error('The file is too big for a shader (over 512 KB).');
      out.push({ name: base, path: name, text: dec.decode(bytes) });
    } catch (x) { out.push({ name: base, path: name, error: x && x.message === 'too big' ? 'The file is too big for a shader (over 512 KB).' : String(x && x.message || x) }); }
  }
  return out;
}
