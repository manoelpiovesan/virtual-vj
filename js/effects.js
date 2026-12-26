'use strict';
// Shaders e a lista de efeitos (EFFECTS). Script comum, sem módulo: assim o app também abre direto do disco (file://).
// Carregado antes do script principal do index.html. Efeitos novos entram sempre no FIM da lista.

/* ---------- shaders ---------- */
const RAMP = ' .,:;-=+*#%@', RAIN = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏ0123456789';
const ASC0 = RAMP.length + RAIN.length;   // daqui em diante: ASCII imprimível (códigos 33..126)
const GLYPHS = [...RAMP, ...RAIN, ...Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i))];   // 0..11 rampa, 12..51 chuva
const CAMW = 640;                    // resolução interna da câmera na GPU

const VS = `#version 300 es
in vec2 p; out vec2 vUv;
void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`;

const CAM_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uVid, uOvl; uniform vec4 uCrop, uOvlR, uBox, uOvlT; uniform vec2 uOvlS; uniform float uMirror, uOvlM, uOvlA, uOvlB, uExp, uCon;
void main(){
  vec2 uv = (vUv - uBox.xy) / uBox.zw + .5;  // tamanho e posição do fundo de arquivo; fora do quadro dele fica preto
  float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
  if (uMirror > .5) uv.x = 1. - uv.x;
  vec3 c = inside * clamp(((texture(uVid, uCrop.xy + uv * uCrop.zw).rgb - .5) * uCon + .5) * uExp, 0., 1.);   // contraste e exposição do painel
  if (uOvlA > 0.) {                       // imagem "junto da câmera": entra antes do efeito (o Mirror também vale para ela)
    vec2 p = vUv - (uOvlR.xy + uOvlR.zw * .5) - uOvlT.xy;      // animação: desloca, gira (em pixels, não em uv) e escala em volta do centro
    p.x *= uOvlT.w; float cs = cos(uOvlT.z), sn = sin(uOvlT.z); p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y); p.x /= uOvlT.w;
    vec2 q = p / uOvlS / uOvlR.zw + .5;
    if (q.x >= 0. && q.y >= 0. && q.x <= 1. && q.y <= 1.) {
      if (uOvlM > .5) q.x = 1. - q.x;
      vec4 t = texture(uOvl, q);
      vec3 m = uOvlB < .5 ? t.rgb : uOvlB < 1.5 ? 1. - (1. - c) * (1. - t.rgb) : abs(c - t.rgb);
      c = mix(c, m, t.a * uOvlA);
    }
  }
  o = vec4(c, 1);
}`;

const COPY_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uPrev;
void main(){ o = texture(uPrev, vUv); }`;

const HEAD = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uCam, uPrevCam, uLut, uPrev, uFont;
uniform vec2 uRes;
uniform float uT, uK, uD, uBass, uMid, uHigh, uPulse, uFlow, uBeatAge, uSeed, uCamCol, uNG, uCamW, uExp, uBlk;
uniform vec4 uSlices[6];
float luma(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
vec3 camL(vec2 uv, float l){ return textureLod(uCam, uv, l).rgb; }
float meanL(){ return luma(textureLod(uCam, vec2(.5), 12.).rgb); }          // brilho médio = último mipmap
float expo(float l, float m){ return clamp((l * .45 / max(m, .04) * uExp - uBlk) / (1. - uBlk), 0., 1.); }  // autoexposição × exposição do painel, menos o corte de pretos (threshold)
vec3 pal(float v){ return texture(uLut, vec2(clamp(v, 0., 1.) * .99609 + .00195, .5)).rgb; }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float cellLod(float cw){ return max(0., log2(cw * uCamW / uRes.x)); }
float glyph(float i, vec2 f, float cw){ f = clamp(f, .02, .98); return textureLod(uFont, vec2((i + f.x) / uNG, f.y), max(0., log2(32. / cw))).r; }
float chi(float code){ return ${ASC0}. + code - 33.; }   // código ASCII → índice no atlas
float hexI(float d){ return chi(d < 10. ? 48. + d : 55. + d); }
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.)); }
float beam(float d){ float w = 1.3 * uRes.x / 1280.; return exp(-d * d / (w * w)) + .3 * exp(-d / (w * 5.)); }   // traço de fósforo: núcleo + brilho
float grat(vec2 fc){                                                               // retícula do osciloscópio: 10×8 divisões
  vec2 g = uRes / vec2(10., 8.), e = abs(fract(fc / g + .5) - .5) * g, c = abs(fc - uRes * .5), s = abs(fract(fc / g * 5. + .5) - .5) * g / 5.;
  return step(min(e.x, e.y), .6) * .1 + min(1., step(c.x, 4.) * step(s.y, .6) + step(c.y, 4.) * step(s.x, .6)) * .14;
}
vec2 sobel(vec2 uv, float lod){                                                    // gradiente da imagem (Sobel 3×3)
  vec2 px = exp2(lod) / vec2(textureSize(uCam, 0));
  #define SL(x, y) luma(textureLod(uCam, uv + vec2(x, y) * px, lod).rgb)
  float tl = SL(-1., 1.), t = SL(0., 1.), tr = SL(1., 1.), l = SL(-1., 0.), r = SL(1., 0.), bl = SL(-1., -1.), b = SL(0., -1.), br = SL(1., -1.);
  #undef SL
  return vec2(tr + 2. * r + br - tl - 2. * l - bl, tl + 2. * t + tr - bl - 2. * b - br);
}
float obj(vec3 c){ return smoothstep(uBlk * .5, uBlk * .5 + .16, luma(c) * uExp); }  // 0 no fundo preto, 1 no objeto (Threshold e Exposure ajustam)
float fio(vec2 uv, float lod, float w, float gain){     // contorno de 1 traço: só a crista do gradiente, com w pixels de meia largura em 1280
  vec2 g = sobel(uv, lod); float m = length(g);
  if (m * gain < .35) return 0.;
  vec2 ts = vec2(textureSize(uCam, 0)), d = g / m * exp2(lod) / ts;
  float a = length(sobel(uv + d, lod)), b = length(sobel(uv - d, lod)), k = a - 2. * m + b;
  if (k > -1e-5) return 0.;
  float dist = abs(.5 * (b - a) / k) * exp2(lod) * uRes.x / ts.x, hw = w * uRes.x / 1280.;   // distância até a crista, em pixels da tela
  return smoothstep(hw + .7, hw - .5, dist) * smoothstep(.35, .9, m * gain);
}
float flashBeat(){ return .8 + .8 * uPulse + .9 * exp(-uBeatAge * 7.) * uK; }   // o traço pisca na batida
float tri(float x){ return abs(fract(x) * 2. - 1.); }                              // vai e volta sem salto (paleta cíclica)
`;

const PTS_VS = `#version 300 es
precision highp float;
uniform sampler2D uCam, uLut;
uniform vec2 uRes, uGrid;
uniform float uK, uPulse, uBeatAge, uSeed, uCamCol, uCamW, uExp, uBlk;
out vec3 vCol;
float luma(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  float id = float(gl_VertexID);
  vec2 g = vec2(mod(id, uGrid.x), floor(id / uGrid.x)), home = (g + .5) / uGrid;
  float cell = uRes.x / uGrid.x;
  vec3 c = textureLod(uCam, home, max(0., log2(cell * uCamW / uRes.x))).rgb;
  float m = luma(textureLod(uCam, vec2(.5), 12.).rgb), l = clamp((luma(c) * .45 / max(m, .04) * uExp - uBlk) / (1. - uBlk), 0., 1.);
  float ang = atan((home.y - .5) * uRes.y, (home.x - .5) * uRes.x) + (h21(g + uSeed) - .5) * 1.6;
  float sp = (150. + h21(g * 1.3 + uSeed) * 550.) * uK * uRes.x / 1280.;
  float disp = sp * exp(-uBeatAge * 1.6) * sin(uBeatAge * 6.2) / 6.2;   // mola amortecida após cada batida
  vec2 pos = home * uRes + vec2(cos(ang), sin(ang)) * disp;
  gl_PointSize = cell * (.3 + .55 * l) + uPulse * 3. * uRes.x / 1280.;
  gl_Position = l < .15 ? vec4(9., 9., 0, 1) : vec4(pos / uRes * 2. - 1., 0, 1);   // tamanho 0 vira 1px; fora da tela some de verdade
  vCol = uCamCol > .5 ? c : texture(uLut, vec2(clamp(.25 + l * .75, 0., 1.) * .99609 + .00195, .5)).rgb;
}`;
const PTS_FS = `#version 300 es
precision highp float;
in vec3 vCol; out vec4 o;
void main(){ o = vec4(vCol, 1); }`;

/* ---------- efeitos (cada um é um fragment shader) ---------- */
// fb: usa o quadro anterior (rastros); points: desenha partículas por cima
/* funções dos estilos de HUD/rastreio */
const HUD_GLSL = `
vec4 anchor(float i, vec2 lo, vec2 hi){   // trava num pedaço do objeto dentro da região lo–hi: xy = centro, z = achou, w = quanto do entorno é objeto
  float seed = floor(uSeed) * 7. + floor(uT * .35);
  vec2 p = vec2(.5); float ok = 0.;
  for (int k = 0; k < 14; k++) {
    p = mix(lo, hi, vec2(h21(vec2(i * 7. + float(k), seed)), h21(vec2(seed + 3., i * 5. + float(k)))));
    if (obj(textureLod(uCam, p, 4.).rgb) > .5) { ok = 1.; break; }
  }
  float w = 0.;
  if (ok > .5) for (int r = 0; r < 2; r++) {
    vec2 sum = vec2(0); w = 0.;
    for (int j = 0; j < 8; j++) {
      float a = float(j) * .785398;
      vec2 q = p + vec2(cos(a), sin(a) * uRes.x / uRes.y) * (r == 0 ? .09 : .05);
      float m = obj(textureLod(uCam, q, 4.).rgb); sum += q * m; w += m;
    }
    if (w > 0.) p = sum / w;
  }
  return vec4(p, ok, w / 8.);
}
float num(vec2 p, float cw, float v, float n){   // número de n dígitos
  vec2 t = p / vec2(cw, cw * 1.7);
  if (t.x < 0. || t.x >= n || t.y < 0. || t.y >= 1.) return 0.;
  return glyph(chi(48. + mod(floor(v / pow(10., n - 1. - floor(t.x)) + .0005), 10.)), fract(t), cw);
}
float ln(float d, float w){ return smoothstep(w + .8, w - .8, d); }
`;

/* funções dos estilos de tela (LCD, pixel) */
const PIX_GLSL = `
float tone(vec2 cell, float px, float n){                 // brilho da célula em n degraus com pontilhado; 0 no fundo preto
  vec3 c = camL((cell + .5) * px / uRes, cellLod(px)); float m = obj(c);
  vec2 b = mod(cell, 2.);
  float d = (b.x * 2. + b.y * 3. - b.x * b.y * 4.) / 4., l = clamp(pow(luma(c) * uExp, .85) * 1.15, 0., 1.) * m;
  return clamp(floor(l * n + d * .8 + .2 * m), 0., n) / n;
}
vec3 ink(vec2 cell, float px, float l){ return uCamCol > .5 ? min(camL((cell + .5) * px / uRes, cellLod(px)) * uExp * 1.5, 1.) : pal(.25 + .7 * l); }
vec3 halo(vec2 g, float px, float k){                     // luz que vaza dos pixels acesos em volta (k: quanto menor, mais longe)
  vec3 s = vec3(0); vec2 c0 = floor(g);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    vec2 c = c0 + vec2(x, y), r = (g - c - .5) / 2.5; float l = tone(c, px, 4.);
    if (l > 0.) s += ink(c, px, l) * l * exp(-dot(r, r) * k) * max(0., 1. - dot(r, r));
  }
  return s * .16;
}
`;
// estilos de dithering: matrizes de Bayer e afins; preto continua preto (nenhum pixel aceso no fundo)
const DTH_GLSL = `
float b2(vec2 a){ a = floor(a); return fract(a.x * .5 + a.y * a.y * .75); }          // Bayer 2×2, 4×4 e 8×8: limiares de 0 a 1
float b4(vec2 a){ return b2(a * .5) * .25 + b2(a); }
float b8(vec2 a){ return b4(a * .5) * .25 + b2(a); }
float bay(vec2 a, float n){ return n < 3. ? b2(a) + .125 : n < 5. ? b4(a) + .03125 : b8(a) + .0078; }
vec3 dsrc(vec2 cell, float px){ return camL((cell + .5) * px / uRes, cellLod(px)); }
float dlum(vec3 c){ return clamp(pow(luma(c) * uExp, .9) * 1.1, 0., 1.) * obj(c) * (1. + uPulse * .35 * uK); }
float dth(float l, float n, float th){ return clamp(floor(l * n + 1. - th - 1e-4), 0., n) / n; }   // l em n degraus acima do preto
vec3 dcol(vec3 c, float v){ return uCamCol > .5 ? min(c * uExp * 1.6, 1.) : pal(v); }
float dpx(float a, float b){ return max(1., floor(uRes.x / (a + uD * b) + .5)); }     // pixel sempre inteiro: a trama não faz ondas
`;
const EFFECTS = [
{ name: 'ASCII', fs: `
void main(){
  float cols = floor(60. + uD * 140.), cw = uRes.x / cols, ch = cw * 2.;
  vec2 g = gl_FragCoord.xy / vec2(cw, ch), cell = floor(g), f = fract(g);
  vec3 c = camL((cell + .5) * vec2(cw, ch) / uRes, cellLod(cw));
  float l = clamp(pow(expo(luma(c), meanL()), .9) * (1. + uPulse * .6 * uK + uBass * .3 * uK), 0., 1.);
  float k = floor(l * 11.);
  if (uPulse > .5 && k > 0. && h21(cell + floor(uT * 20.)) < .04 * uK) k = 12. + floor(h21(cell * 1.7 + uT) * 40.);
  float m = k < .5 ? 0. : glyph(k, f, cw);
  o = vec4((uCamCol > .5 ? min(c * 1.4, 1.) : pal(l)) * m, 1);
}` },

{ name: 'Digital Rain', fs: `
void main(){
  float fs = floor(uRes.x / (50. + uD * 90.)), rows = ceil(uRes.y / fs);
  vec2 g = gl_FragCoord.xy / fs, cell = floor(g), f = fract(g);
  float row = rows - 1. - cell.y;
  float sp = .5 + h21(vec2(cell.x, 1.7)) * .9, head = mod(uFlow * sp + h21(vec2(cell.x, 9.1)) * 200., rows + 20.);
  float d = head - row, len = 7. + (1. - uK) * 10.;
  float b = d < 0. ? 0. : exp(-d / len), isH = step(0., d) * step(d, 1.);
  vec2 cuv = (cell + .5) * fs / uRes; vec3 c = camL(cuv, cellLod(fs)); float l = expo(luma(c), meanL());
  float a = max(b * (.35 + .9 * l), step(.5, l) * step(h21(cell + floor(uT * 8.)), .5) * .7 * l);
  float gi = 12. + floor(h21(cell + floor(uT * (2. + h21(cell) * 6.))) * 40.);
  vec3 col = uCamCol > .5 ? c : pal(isH > 0. ? .95 : .35 + .55 * l);
  o = vec4(col * glyph(gi, f, fs) * a, 1);
}` },

{ name: 'Mosaic', fs: `
void main(){
  float cols = floor(14. + uD * 60.), cw = uRes.x / cols;
  vec2 g = gl_FragCoord.xy / cw, cell = floor(g), f = fract(g) - .5;
  vec3 c = camL((cell + .5) * cw / uRes, cellLod(cw));
  float lv = 3. + floor((1. - uK) * 5. + .5), ql = floor(expo(luma(c), meanL()) * lv + .5) / lv, p = uPulse * uK;
  float sz = min(1., .92 * (.5 + .5 * ql + .25 * p * (sin(cell.x * 1.7 + cell.y * 2.3) * .5 + .5)));
  float in_ = step(abs(f.x), sz * .5) * step(abs(f.y), sz * .5);
  o = vec4((uCamCol > .5 ? floor(c * lv + .5) / lv : pal(clamp(ql + p * .25, 0., 1.))) * in_, 1);
}` },

{ name: 'Neon Edges', fb: true, fs: `
#define L(x, y) luma(textureLod(uCam, uv + vec2(x, y) * px, lod).rgb)
float ed(vec2 uv, vec2 px, float lod){
  float tl = L(-1., 1.), t = L(0., 1.), tr = L(1., 1.), l = L(-1., 0.), r = L(1., 0.), bl = L(-1., -1.), b = L(0., -1.), br = L(1., -1.);
  return (abs(tr + 2. * r + br - tl - 2. * l - bl) + abs(tl + 2. * t + tr - bl - 2. * b - br)) * .5;
}
void main(){
  vec2 px = 1. / vec2(textureSize(uCam, 0)); float lod = mix(1., 0., uD), gain = (2. + uK * 5.) * (1. + uPulse * .8);
  float e1 = clamp(ed(vUv, px * exp2(lod), lod) * gain, 0., 1.), e2 = clamp(ed(vUv, px * exp2(lod + 2.), lod + 2.) * gain * 1.2, 0., 1.);
  vec3 c1 = uCamCol > .5 ? min(camL(vUv, lod) * 1.6, 1.) : pal(e1), c2 = uCamCol > .5 ? min(camL(vUv, lod + 2.) * 1.6, 1.) : pal(e2);
  vec3 col = c1 * min(1., e1 * 1.5) + c2 * min(1., e2 * 1.5) * .8;
  o = vec4(max(texture(uPrev, vUv).rgb * .55 - 1.5 / 255., 0.) + col, 1);
}` },

{ name: 'Thermal', fs: `
void main(){
  float lod = mix(2.5, .5, uD); vec3 c = camL(vUv, lod); float l = expo(luma(c), meanL());
  float v = mod(l * (1. + uK * 3.) + uT * .08 + uPulse * .15 * uK + uBass * .2, 2.); if (v > 1.) v = 2. - v;
  o = vec4(uCamCol > .5 ? c * (.35 + v * .9) : pal(v), 1);
}` },

{ name: 'RGB Glitch', fs: `
void main(){
  vec2 uv = vUv;
  for (int i = 0; i < 6; i++) { vec4 s = uSlices[i]; if (s.w > .5 && uv.y > s.x && uv.y < s.x + s.y) uv.x -= s.z; }
  float sep = (2. + uK * 14. + uPulse * uK * 40. + uBass * uK * 10.) * uRes.x / 1280.;
  vec3 c;
  for (int i = 0; i < 3; i++) { float a = uT * 1.3 + float(i) * 2.094; c[i] = textureLod(uCam, uv - vec2(cos(a) * sep, sin(a) * sep * .4) / uRes, 0.)[i]; }
  o = vec4(c * (mod(gl_FragCoord.y, 3.) < 1. ? .72 : 1.), 1);
}` },

{ name: 'Particles', fb: true, points: true, fs: `
void main(){ o = vec4(max(texture(uPrev, vUv).rgb * .68 - 1.5 / 255., 0.), 1); }` },

{ name: 'Kaleidoscope', fs: `
void main(){
  float n = 2. * floor(2. + uK * 4. + .5), seg = 6.28318 / n;
  vec2 p = gl_FragCoord.xy - uRes * .5; float r = length(p), a = atan(p.y, p.x) - (uT * .12 + uPulse * .15 * uK);
  a = mod(a, 2. * seg); if (a > seg) a = 2. * seg - a; a += uT * .25;
  float R = length(uRes) * .5, z = 1. + uPulse * .12 * uK + uBass * .1;
  vec2 q = vec2(cos(a), sin(a)) * r / (2. * R * z);
  vec3 c = textureLod(uCam, vec2(q.x * uRes.y / uRes.x, q.y) + .5, .5).rgb;
  if (uCamCol < .5) { vec3 b = pal(.745); c = mix(c, mix(2. * c * b, 1. - 2. * (1. - c) * (1. - b), step(.5, c)), .6); }
  o = vec4(c, 1);
}` },

{ name: 'Halftone', fs: `
void main(){
  float cols = floor(28. + uD * 70.), cw = uRes.x / cols, rh = cw * .866;
  float row = floor(gl_FragCoord.y / rh), sh = mod(row, 2.) * .5, cl = floor(gl_FragCoord.x / cw - sh);
  vec2 ctr = vec2((cl + .5 + sh) * cw, (row + .5) * rh);
  vec3 c = camL(ctr / uRes, cellLod(cw)); float l = expo(luma(c), meanL());
  float r = min(cw * .62 * sqrt(l) * (1. + uPulse * .35 * uK), rh * .5);
  float m = smoothstep(r + 1., r - 1., length(gl_FragCoord.xy - ctr));
  o = vec4((uCamCol > .5 ? c : pal(.25 + l * .75)) * m, 1);
}` },

{ name: 'Motion Aura', fb: true, fs: `
void main(){
  float lod = mix(2., 1., uD); vec3 c = camL(vUv, lod);
  float l = luma(c), lp = luma(textureLod(uPrevCam, vUv, lod).rgb);
  float m = clamp((abs(l - lp) - .03) * (6. + uK * 14. + uPulse * 6.), 0., 1.);
  vec3 add = m > .05 ? (uCamCol > .5 ? min(c * 1.5 + .23, 1.) : pal(m)) * min(1., m * 1.9) : pal(.43 + l * .4) * .06 * l;
  o = vec4(max(texture(uPrev, vUv).rgb * .84 - 1.5 / 255., 0.) + add, 1);
}` },

{ name: 'Tunnel', fs: `
vec2 mrep(vec2 u){ return 1. - abs(1. - mod(u, 2.)); }   // repete espelhando, sem emendas
void main(){
  vec2 p = (gl_FragCoord.xy - uRes * .5) / uRes.y; float r = length(p), a = atan(p.y, p.x);
  float z = 1. + uPulse * .25 * uK;
  vec2 uv = mrep(vec2(a / 3.14159 * 2. + uT * .05, .4 / (r * z) + uFlow * .015));
  vec3 c = camL(uv, 1.);
  if (uCamCol < .5) c = mix(c, pal(expo(luma(c), meanL())), .75);
  o = vec4(c * smoothstep(0., .45, r) * (1. + uPulse * .3), 1);
}` },

{ name: 'Liquid', fs: `
void main(){
  vec2 d = (vUv - .5) * vec2(uRes.x / uRes.y, 1.); float r = length(d);
  float rip = sin(r * 34. - uBeatAge * 14.) * exp(-uBeatAge * 2.2) * exp(-r * 1.5) * .035 * uK;   // onda a cada batida
  vec2 uv = vUv + vec2(sin(vUv.y * 9. + uT * 1.3), cos(vUv.x * 7. + uT * 1.1)) * .012 * (.4 + uK + uMid)
                + d / max(r, 1e-3) * rip;
  float s = .003 + .01 * uPulse * uK;
  vec3 c = vec3(camL(uv + s, .5).r, camL(uv, .5).g, camL(uv - s, .5).b);
  if (uCamCol < .5) c = mix(c, pal(expo(luma(c), meanL())), .7);
  o = vec4(c, 1);
}` },

{ name: 'VHS', fs: `
void main(){
  vec2 uv = vUv; float line = floor(uv.y * 240.);
  uv.x += (h21(vec2(line, floor(uT * 30.))) - .5) * .004 * (1. + uPulse * 5. * uK);
  float track = fract(uT * .11), band = smoothstep(0., .025, abs(uv.y - track));
  uv.x += (1. - band) * .03 * uK;
  float bl = .004 + .006 * uK;
  vec3 c = vec3(camL(uv + vec2(bl, 0), 1.).r, camL(uv, 1.).g, camL(uv - vec2(bl, 0), 1.).b);
  c = mix(vec3(luma(c)), c, .75) * 1.15;
  float n = h21(gl_FragCoord.xy + fract(uT) * 100.);
  c += (n - .5) * .14 + (1. - band) * .3 * n;
  c *= .82 + .18 * sin(gl_FragCoord.y * 3.14159);
  c *= 1. - .7 * pow(length(vUv - .5) * 1.25, 2.);
  if (uCamCol < .5) c = mix(c, c * pal(.8) * 1.6, .35);
  o = vec4(c, 1);
}` },

{ name: 'Pixel Dither', fs: `
const float BY[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
void main(){
  float px = max(2., floor(mix(10., 3., uD) * uRes.x / 640.));
  vec2 cell = floor(gl_FragCoord.xy / px);
  vec3 c = camL((cell + .5) * px / uRes, cellLod(px));
  float l = clamp(expo(luma(c), meanL()) * (1. + uPulse * .4 * uK), 0., 1.);
  float b = (BY[int(mod(cell.y, 4.)) * 4 + int(mod(cell.x, 4.))] + .5) / 16., lv = 1. + floor((1. - uK) * 3. + .5);
  o = vec4(uCamCol > .5 ? floor(c * lv + b) / lv : pal(floor(l * lv + b) / lv), 1);
}` },

{ name: 'Pop Art', fs: `
void main(){
  vec2 q = floor(vUv * 2.), uv = fract(vUv * 2.);
  vec3 c = camL(uv, 1.5); float l = expo(luma(c), meanL()), lv = floor(l * 3.99) / 3.;
  float off = fract((q.x + q.y * 2.) * .27 + floor(uSeed) * .13 + uT * .01);
  vec3 bg = pal(.35 + .6 * off), fg = pal(.35 + .6 * fract(off + .5));
  vec3 col = uCamCol > .5 ? floor(c * 4.) / 4. * (q.x + q.y == 1. ? vec3(1., .5, 1.) : vec3(.6, 1., 1.)) : (lv < .01 ? bg * .55 : mix(bg, fg, lv));
  vec2 e = min(uv, 1. - uv) * uRes * .5;
  o = vec4(min(e.x, e.y) < 4. ? vec3(0) : col, 1);
}` },

{ name: 'Infinite Feedback', fb: true, fs: `
void main(){
  vec2 p = vUv - .5; float a = .006 + .02 * uK * uMid, z = .975 - .025 * uBass * uK;
  vec2 puv = mat2(cos(a), -sin(a), sin(a), cos(a)) * (p * z) + .5;
  vec3 prev = max(texture(uPrev, puv).rgb * .95 - 1.5 / 255., 0.);
  vec3 c = camL(vUv, 1.); float l = expo(luma(c), meanL());
  float e = clamp(length(vec2(dFdx(l), dFdy(l))) * uRes.x / 160. * (1. + uK * 3.), 0., 1.);
  vec3 add = (uCamCol > .5 ? c : pal(.3 + .7 * l)) * (step(.6, l) * .25 + e) * (.35 + uPulse * .5);
  o = vec4(prev + add, 1);
}` },

{ name: 'Slit-scan', fb: true, fs: `
void main(){
  float sp = floor(2. + uK * 4. + uPulse * 6.), x = gl_FragCoord.x - uRes.x * .5;
  vec3 col;
  if (abs(x) < sp) {
    vec3 c = camL(vec2(.5, vUv.y), .5); float l = expo(luma(c), meanL());
    col = uCamCol > .5 ? c : pal(l);
  } else col = texture(uPrev, (gl_FragCoord.xy - vec2(sign(x) * sp, 0.)) / uRes).rgb;   // empurra para os lados
  o = vec4(col, 1);
}` },

{ name: 'Ridgelines', fs: `
void main(){
  float N = floor(30. + uD * 60.), gap = uRes.y / N, amp = gap * (3. + uK * 5.) * (1. + uPulse * .5), y = gl_FragCoord.y, m = meanL();
  float b = floor(y / gap); vec3 col = vec3(0);
  for (int k = 12; k >= 0; k--) {            // linhas de baixo ficam na frente
    float i = b - float(k); if (i < 0.) continue;
    float yi = (i + .5) * gap; vec3 c = camL(vec2(vUv.x, yi / uRes.y), 1.5); float l = expo(luma(c), m), h = yi + l * amp;
    if (y <= h + 1.5) { col = (uCamCol > .5 ? c * 1.3 : pal(.45 + .55 * l)) * smoothstep(1.6, .4, abs(y - h)); break; }
  }
  o = vec4(col, 1);
}` },

{ name: 'Terminal CRT', fs: `
vec2 bend(vec2 uv){ uv = uv * 2. - 1.; uv *= 1. + vec2(uv.y * uv.y * .045, uv.x * uv.x * .06); return uv * .5 + .5; }   // tela de tubo
void main(){
  vec2 uv = bend(vUv);
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) { o = vec4(0, 0, 0, 1); return; }
  vec2 fc = uv * uRes;
  float cols = floor(56. + uD * 80.), cw = uRes.x / cols, ch = cw * 1.9;
  float sc = floor(uFlow * .12);                                   // rola uma linha por vez
  float yT = uRes.y - fc.y, row = floor(yT / ch) + sc, col = floor(fc.x / cw);
  vec2 f = vec2(fract(fc.x / cw), 1. - fract(yT / ch));
  float len = 3. + floor(h21(vec2(row, 3.1)) * cols * .85), prm = step(h21(vec2(row, 7.7)), .3), idx = -1.;
  if (col < len) {
    if (prm > .5 && col < 2.) idx = col < 1. ? chi(62.) : -1.;     // prompt "> "
    else if (h21(vec2(col, row) + .11) > .12) idx = chi(33. + floor(h21(vec2(col, row) + .37) * 94.));
  }
  float br = floor((uRes.y - 1.) / ch) + sc;                       // última linha: sendo digitada
  float typed = row == br ? floor(fract(uFlow * .12) * len) : 1e4;
  float m = idx >= 0. && col < typed ? glyph(idx, f, cw) : 0.;
  if (col == typed && fract(uT * 2.) < .5) m = 1.;                 // cursor piscando
  m = mix(m, 1. - m, step(h21(vec2(row, floor(uSeed))), .06 * uK) * step(.3, uPulse) * step(col, len));   // linha invertida na batida
  vec3 c = camL(vUv, cellLod(cw)); float l = expo(luma(c), meanL());
  vec3 col3 = (uCamCol > .5 ? min(c * 1.6 + .1, 1.) : pal(.5 + .5 * l)) * m * (.4 + 1.5 * l * l) + pal(.4) * .07 * l;   // silhueta = texto aceso
  col3 *= .78 + .22 * sin(fc.y * 1.6);
  vec2 v = vUv - .5; col3 *= 1. - dot(v, v) * 1.2;
  o = vec4(col3, 1);
}` },

{ name: 'Hex Dump', fs: `
void main(){
  float cw = uRes.x / 76., ch = cw * 1.9, yT = uRes.y - gl_FragCoord.y, rs = floor(yT / ch), c = floor(gl_FragCoord.x / cw);
  vec2 f = vec2(fract(gl_FragCoord.x / cw), 1. - fract(yT / ch));
  float rows = ceil(uRes.y / ch), addr = (rs + floor(uFlow * .2)) * 16., idx = -1., v = 0., kind = 0., k = -1.;
  vec3 cc = vec3(0);
  if (c < 6.) idx = hexI(mod(floor(addr / pow(16., 5. - c)), 16.));      // endereço
  else if (c == 6.) idx = chi(58.);                                        // ":"
  else if (c >= 8. && c < 56.) { k = floor((c - 8.) / 3.); kind = 1.; }   // 16 bytes em hexa
  else if (c >= 58. && c < 74.) { k = c - 58.; kind = 2.; }               // coluna ASCII
  if (k >= 0.) {
    cc = camL(vec2((k + .5) / 16., 1. - (rs + .5) / rows), cellLod(ch));
    v = floor(expo(luma(cc), meanL()) * 255.);
    if (kind == 1.) { float p = mod(c - 8., 3.); idx = p < 1. ? hexI(floor(v / 16.)) : p < 2. ? hexI(mod(v, 16.)) : -1.; }
    else idx = v < 40. ? chi(46.) : chi(33. + mod(v * 7., 94.));
  }
  float m = idx < 0. ? 0. : glyph(idx, f, cw), l = v / 255.;
  float hot = step(h21(vec2(k, rs + floor(uSeed))), .03 * uK) * uPulse;  // bytes "corrompidos" na batida
  vec3 col = kind == 0. ? pal(.45) * .6 : (uCamCol > .5 ? min(cc * 1.4, 1.) : pal(.3 + .7 * l));
  o = vec4(mix(col, vec3(1), hot) * m * (kind == 0. ? 1. : .22 + .9 * l + hot), 1);
}` },

{ name: 'Binary', fs: `
void main(){
  float cols = floor(36. + uD * 80.), cw = uRes.x / cols, ch = cw * 1.5, col = floor(gl_FragCoord.x / cw);
  float sp = .4 + h21(vec2(col, 2.3)) * .8, yT = uRes.y - gl_FragCoord.y + uFlow * sp * ch * .25, row = floor(yT / ch);
  vec2 f = vec2(fract(gl_FragCoord.x / cw), 1. - fract(yT / ch));
  vec3 c = camL(vec2((col + .5) * cw / uRes.x, vUv.y), cellLod(cw)); float l = expo(luma(c), meanL());
  float bit = step(.5, l + (h21(vec2(col, row)) - .5) * .5);
  float flick = step(h21(vec2(col, row + floor(uT * 6.))), .04 + .1 * uPulse * uK);
  float m = glyph(chi(bit > .5 ? 49. : 48.), f, cw);
  o = vec4((uCamCol > .5 ? min(c * 1.4, 1.) : pal(.3 + .7 * l)) * m * (.12 + .95 * l + flick * .8), 1);
}` },

{ name: 'ANSI DOS', fs: `
const vec3 EGA[16] = vec3[16](vec3(0), vec3(0, 0, .67), vec3(0, .67, 0), vec3(0, .67, .67), vec3(.67, 0, 0), vec3(.67, 0, .67), vec3(.67, .33, 0), vec3(.67),
  vec3(.33), vec3(.33, .33, 1), vec3(.33, 1, .33), vec3(.33, 1, 1), vec3(1, .33, .33), vec3(1, .33, 1), vec3(1, 1, .33), vec3(1));
vec3 ega(vec3 c){ float bd = 9.; vec3 b = vec3(0); for (int i = 0; i < 16; i++) { vec3 d = c - EGA[i]; float e = dot(d, d); if (e < bd) { bd = e; b = EGA[i]; } } return b; }
void main(){
  float cols = floor(40. + uD * 80.), cw = uRes.x / cols, ch = cw * 2., yT = uRes.y - gl_FragCoord.y;
  vec2 cell = vec2(floor(gl_FragCoord.x / cw), floor(yT / ch)), f = vec2(fract(gl_FragCoord.x / cw), fract(yT / ch));
  vec3 c = camL(vec2((cell.x + .5) * cw / uRes.x, 1. - (cell.y + .5) * ch / uRes.y), cellLod(cw));
  float l = clamp((expo(luma(c), meanL()) - .12) / .88 * (1. + uPulse * .3 * uK), 0., 1.), lv = l * 4., base = floor(min(lv, 3.999)), fr = lv - base;
  vec2 p = floor(f * vec2(4., 8.));
  float lo = step(mod(p.x, 2.) + mod(p.y, 2.), .5);                                     // ░
  float on = fr < .25 ? 0. : fr < .5 ? lo : fr < .75 ? mod(p.x + p.y, 2.) : 1. - step(mod(p.x + 1., 2.) + mod(p.y + 1., 2.), .5);   // ▒ ▓
  vec3 bg = uCamCol > .5 ? ega(c * .55) : pal(base / 4.), fg = uCamCol > .5 ? ega(min(c * 1.6, 1.)) : pal((base + 1.) / 4.);
  o = vec4(mix(bg, fg, on), 1);
}` },

/* --- família feedback: todos reaproveitam o quadro anterior (uPrev) --- */
{ name: 'Infinite Mirror', fb: true, fs: `
void main(){
  float s = .8 - .08 * uK - .05 * uPulse * uK, a = .02 * sin(uT * .3) + .03 * uBass * uK;   // tamanho e giro do quadro interno
  vec2 p = (vUv - .5) / s;
  p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
  vec3 cam = camL(vUv, 0.); float l = expo(luma(cam), meanL());
  if (uCamCol < .5) cam = pal(.15 + .85 * l);
  vec3 bg = cam; vec2 q = abs(p);
  if (max(q.x, q.y) < .5) {                                                       // dentro: o quadro anterior, menor
    float edge = step(.5 - 3. / (uRes.y * s), max(q.x, q.y));
    bg = mix(texture(uPrev, p + .5).rgb * .97, pal(fract(uT * .05 + .5)), edge);  // moldura colorida entre níveis
  }
  o = vec4(mix(bg, cam, smoothstep(.4, .6, l)), 1);                                // a pessoa fica na frente dos quadros
}` },

{ name: 'Infinite Spiral', fb: true, fs: `
void main(){
  vec2 p = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
  float a = .035 + .09 * uK * uBass + .05 * uPulse, z = 1.025 + .02 * uMid * uK;
  p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p * z;                              // gira e afunda
  vec3 prev = max(texture(uPrev, p / vec2(uRes.x / uRes.y, 1.) + .5).rgb * .972 - 1.5 / 255., 0.);
  vec3 c = camL(vUv, 1.); float l = expo(luma(c), meanL()), m = smoothstep(.45, .7, l);
  vec3 add = (uCamCol > .5 ? c : pal(.3 + .7 * fract(uT * .3))) * m;              // cor muda rápido → espiral colorida
  o = vec4(mix(prev, add, m * (.35 + .5 * uPulse)), 1);
}` },

{ name: 'Smoke', fb: true, fs: `
void main(){
  float k = (1. + uK * 2.) * (1. + uBass);
  vec2 v = vec2(sin(vUv.y * 7. + uT * 1.3) + sin(vUv.y * 13. - uT), cos(vUv.x * 6. - uT * 1.1)) * .0018 * k + vec2(0., .0025 * k);   // sobe e ondula
  vec3 prev = max(texture(uPrev, vUv - v).rgb * .972 - 1.5 / 255., 0.);
  vec3 c = camL(vUv, 1.); float l = expo(luma(c), meanL());
  float e = clamp(length(vec2(dFdx(l), dFdy(l))) * uRes.x / 120., 0., 1.);
  vec3 add = (uCamCol > .5 ? c * 1.4 : pal(.4 + .6 * fract(vUv.y * .5 + uT * .05))) * e * (.35 + .6 * uPulse);
  o = vec4(prev + add, 1);
}` },

{ name: 'Datamosh', fb: true, fs: `
void main(){
  vec2 bs = vec2(32., 18.) * (1. + uD * 1.5), bu = (floor(vUv * bs) + .5) / bs, dx = vec2(1. / bs.x, 0.), dy = vec2(0., 1. / bs.y);
  float lc = luma(camL(bu, 3.)), d = lc - luma(textureLod(uPrevCam, bu, 3.).rgb);
  vec2 g = vec2(luma(camL(bu + dx, 3.)) - luma(camL(bu - dx, 3.)), luma(camL(bu + dy, 3.)) - luma(camL(bu - dy, 3.)));
  vec2 drift = (vec2(h21(floor(vUv * bs) + floor(uSeed)), h21(floor(vUv * bs) - floor(uSeed))) - .5) * .004 * uK;   // cada bloco escorre para um lado
  vec2 mv = g * d * (8. + uK * 24.) + drift;                                      // "vetor de movimento" por bloco
  vec3 prev = texture(uPrev, vUv - mv).rgb;
  vec3 c = camL(vUv, 0.); if (uCamCol < .5) c = pal(.15 + .85 * expo(luma(c), meanL()));
  float iframe = step(uBeatAge, .05) * step(h21(vec2(floor(uSeed), 3.)), .6 - .35 * uK);   // às vezes reconstrói na batida
  o = vec4(mix(prev, c, max(iframe, .03 + .05 * (1. - uK))), 1);
}` },

{ name: 'Beat Echo', fb: true, fs: `
void main(){
  vec3 prev = max(texture(uPrev, (vUv - .5) * (1. - .006 * uK) + .5).rgb * .935 - 1.5 / 255., 0.);   // ecos encolhem e somem
  vec3 c = camL(vUv, 1.); float l = expo(luma(c), meanL()), m = smoothstep(.45, .6, l);
  vec3 stamp = (uCamCol > .5 ? c : pal(.35 + .6 * fract(uSeed * .137))) * m * exp(-uBeatAge * 14.);   // carimbo a cada batida
  o = vec4(max(prev, stamp) + pal(.5) * m * .06, 1);
}` },

/* --- família linhas (parentes do Ridgelines) --- */
{ name: 'Contour Map', fs: `
void main(){
  vec3 c = camL(vUv, mix(3., 1.5, uD)); float l = expo(luma(c), meanL());
  float n = 6. + uK * 10., v = l * n - uT * .4 - uFlow * .004;                    // curvas de nível que "sobem"
  float r = floor(v + .5), dd = abs(v - r), w = max(fwidth(v), 1e-4), maj = step(mod(r, 4.), .5);
  float th = (.7 + maj * .9) * (1. + uPulse * uK);
  float m = 1. - smoothstep(th * w, (th + 1.2) * w, dd);
  vec3 col = (uCamCol > .5 ? min(c * 1.5, 1.) : pal(.3 + .7 * fract(r / n))) * m * (.55 + maj * .45);
  o = vec4(col + pal(.2) * .06 * l, 1);
}` },

{ name: 'Terrain', fs: `
void main(){
  float N = floor(22. + uD * 26.), hor = uRes.y * .64, y = gl_FragCoord.y, s = fract(uFlow * .03), m = meanL();
  float amp0 = uRes.y * (.1 + .16 * uK) * (1. + uPulse * .5 * uK);
  vec3 col = vec3(0);
  for (int j = 0; j < 48; j++) {             // da frente para o fundo: a linha mais próxima tampa as de trás
    float fj = float(j); if (fj >= N) break;
    float z = fj + 2. - s, yb = hor * (1. - 1. / z);
    vec3 c = camL(vec2(vUv.x, clamp(yb / hor, 0., 1.)), 1.5); float l = expo(luma(c), m);
    float h = yb + amp0 / z * l * (j == 0 ? 1. - s : 1.);
    if (y <= h + 1.5) {
      float fade = (1. - fj / N) * (j == 0 ? 1. - s : 1.);
      col = (uCamCol > .5 ? c * 1.4 : pal(.4 + .6 * l)) * smoothstep(1.6, .4, abs(y - h)) * fade;
      break;
    }
  }
  o = vec4(col, 1);
}` },

{ name: 'Engraving', fs: `
void main(){
  float N = floor(40. + uD * 80.), gap = uRes.y / N;
  vec3 c = camL(vUv, cellLod(gap)); float l = clamp(expo(luma(c), meanL()) * (1. + uPulse * .4 * uK), 0., 1.);
  float y = gl_FragCoord.y + l * gap * (1. + 2. * uK) + sin(gl_FragCoord.x * 6. / uRes.x + uT) * gap * .3;   // a linha entorta com o brilho
  float f = abs(fract(y / gap) - .5) * 2., aa = 2. / gap;
  float m = 1. - smoothstep(l - aa, l + aa, f);                                   // mais claro = traço mais grosso
  o = vec4((uCamCol > .5 ? min(c * 1.5, 1.) : pal(.25 + .75 * l)) * m, 1);
}` },

{ name: 'Radar Rings', fs: `
void main(){
  vec2 p = gl_FragCoord.xy - uRes * .5; float r = length(p), a = atan(p.y, p.x) + uT * .1;
  float N = floor(18. + uD * 30.), gap = length(uRes) * .5 / N, amp = gap * (2. + uK * 5.) * (1. + uPulse * .6), m = meanL();
  vec2 dir = vec2(cos(a - uT * .1), sin(a - uT * .1));
  float b = floor(r / gap); vec3 col = vec3(0);
  for (int k = 8; k >= 0; k--) {             // anéis de dentro ficam na frente
    float i = b - float(k); if (i < 0.) continue;
    float ri = (i + .5) * gap; vec3 c = camL(clamp((uRes * .5 + dir * ri) / uRes, 0., 1.), 1.5); float l = expo(luma(c), m), h = ri + l * amp;
    if (r <= h + 1.5) { col = (uCamCol > .5 ? c * 1.3 : pal(.4 + .6 * l)) * smoothstep(1.6, .4, abs(r - h)); break; }
  }
  o = vec4(col, 1);
}` },

{ name: 'Mesh Warp', fs: `
void main(){
  float N = floor(24. + uD * 40.), gap = uRes.x / N;
  vec3 c = camL(vUv, cellLod(gap) + 1.); float l = expo(luma(c), meanL());
  vec2 p = gl_FragCoord.xy, d = p - uRes * .5;
  vec2 q = p - d / max(length(d), 1.) * l * gap * (1.5 + uK * 3.) * (1. + uPulse * .7);   // o claro estufa a malha
  vec2 g = q / gap, w = max(fwidth(g), 1e-4), e = abs(fract(g + .5) - .5) / w;
  float m = 1. - smoothstep(.6, 1.8, min(e.x, e.y));
  o = vec4((uCamCol > .5 ? min(c * 1.5 + .1, 1.) : pal(.3 + .7 * l)) * m * (.35 + .8 * l), 1);
}` },

/* --- família mosaico (parentes do Mosaic) --- */
{ name: 'Hex Mosaic', fs: `
void main(){
  float s = uRes.x / floor(14. + uD * 50.);                                      // distância entre centros
  vec2 p = gl_FragCoord.xy / s, R = vec2(1., 1.732), a = mod(p, R) - R * .5, b = mod(p - R * .5, R) - R * .5;
  vec2 g = dot(a, a) < dot(b, b) ? a : b, ctr = (p - g) * s;
  vec3 c = camL(ctr / uRes, cellLod(s));
  float lv = 3. + floor((1. - uK) * 5. + .5), ql = floor(expo(luma(c), meanL()) * lv + .5) / lv, pp = uPulse * uK;
  float sz = min(.94, .5 + .45 * ql + .2 * pp * (sin(ctr.x * .01 + ctr.y * .013 + uT * 3.) * .5 + .5));
  float hd = max(abs(g.x), dot(abs(g), vec2(.5, .866)));
  float m = smoothstep(sz * .5 + .5 / s, sz * .5 - .5 / s, hd);
  o = vec4((uCamCol > .5 ? floor(c * lv + .5) / lv : pal(clamp(ql + pp * .25, 0., 1.))) * m, 1);
}` },

{ name: 'Triangles', fs: `
void main(){
  float cw = uRes.x / floor(12. + uD * 44.), h = cw * .866;
  vec2 ab = vec2(gl_FragCoord.x / cw - gl_FragCoord.y / h * .5, gl_FragCoord.y / h), cell = floor(ab), f = fract(ab);
  float up = step(1., f.x + f.y);
  vec2 cc = cell + mix(vec2(1. / 3.), vec2(2. / 3.), up), ctr = vec2((cc.x + cc.y * .5) * cw, cc.y * h);
  float md = up > .5 ? min(min(1. - f.x, 1. - f.y), f.x + f.y - 1.) : min(min(f.x, f.y), 1. - f.x - f.y);   // distância até a borda
  vec3 c = camL(ctr / uRes, cellLod(cw));
  float lv = 3. + floor((1. - uK) * 5. + .5), ql = floor(expo(luma(c), meanL()) * lv + .5) / lv;
  float sz = min(.92, .45 + .5 * ql + .3 * uPulse * uK * step(.5, h21(cell + up + floor(uSeed))));
  float m = smoothstep(-.6 / h, .6 / h, md - (1. - sz) / 3.);
  vec3 col = uCamCol > .5 ? floor(c * lv + .5) / lv : pal(clamp(ql, 0., 1.));
  o = vec4(col * m * (up > .5 ? 1. : .78), 1);
}` },

{ name: 'Bricks', fs: `
void main(){
  float cw = uRes.x / floor(16. + uD * 48.);
  vec2 g = gl_FragCoord.xy / cw, cell = floor(g), f = fract(g);
  vec3 c = camL((cell + .5) * cw / uRes, cellLod(cw));
  float lv = 3. + floor((1. - uK) * 4. + .5), ql = floor(expo(luma(c), meanL()) * lv + .5) / lv;
  vec3 base = uCamCol > .5 ? floor(c * lv + .5) / lv : pal(.15 + .85 * ql);
  base *= 1. + uPulse * uK * .6 * step(h21(cell + floor(uSeed)), .25);           // algumas peças acendem na batida
  float bev = .07, sh = 1.;
  if (f.x < bev || f.y > 1. - bev) sh = 1.3; if (f.x > 1. - bev || f.y < bev) sh = .55;   // chanfro: luz de cima à esquerda
  vec2 d = f - .5; float r = length(d), lt = dot(d / max(r, 1e-3), vec2(-.707, .707));
  if (r < .3) sh = mix(1.08, 1. + .45 * lt, smoothstep(.22, .3, r));              // pino redondo
  if (r > .3 && r < .34 && lt < 0.) sh *= .6;                                      // sombra do pino
  o = vec4(base * sh * step(.5 / cw, min(min(f.x, f.y), min(1. - f.x, 1. - f.y))), 1);
}` },

{ name: 'Truchet', fs: `
void main(){
  float cw = uRes.x / floor(16. + uD * 48.);
  vec2 g = gl_FragCoord.xy / cw, cell = floor(g), f = fract(g);
  vec3 c = camL((cell + .5) * cw / uRes, cellLod(cw)); float l = expo(luma(c), meanL());
  float flip = abs(step(.5, h21(cell)) - step(h21(cell + floor(uSeed)), .25 * uK));  // na batida alguns ladrilhos viram
  if (flip > .5) f.x = 1. - f.x;
  float d = min(abs(length(f) - .5), abs(length(f - 1.) - .5)), w = .03 + .22 * l * (1. + uPulse * .5 * uK), aa = 1.2 / cw;
  float m = smoothstep(w + aa, w - aa, d);
  o = vec4((uCamCol > .5 ? min(c * 1.4 + .1, 1.) : pal(.25 + .75 * l)) * m * (.3 + .8 * l), 1);
}` },

{ name: 'Stained Glass', fs: `
void main(){
  float cw = uRes.x / floor(10. + uD * 36.);
  vec2 g = gl_FragCoord.xy / cw, ci = floor(g), best = vec2(0); float d1 = 9., d2 = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {                   // voronoi: centro mais próximo e o segundo
    vec2 n = ci + vec2(x, y), j = vec2(h21(n), h21(n + 7.3));
    vec2 pt = n + .5 + (j - .5) * .8 * vec2(cos(uT * .4 + j.x * 6.3), sin(uT * .3 + j.y * 6.3));
    float d = length(g - pt);
    if (d < d1) { d2 = d1; d1 = d; best = pt; } else if (d < d2) d2 = d;
  }
  vec3 c = camL(best * cw / uRes, cellLod(cw)); float l = expo(luma(c), meanL());
  vec3 glass = uCamCol > .5 ? c * 1.3 : pal(.25 + .75 * l);
  glass *= (1.15 - d1 * .6) * (1. + uPulse * .35 * uK);                           // mais claro no meio do vidro
  float lead = smoothstep(.04 + .03 * uK, .07 + .03 * uK, d2 - d1);               // chumbo entre os vidros
  o = vec4(glass * lead, 1);
}` },

/* --- família osciloscópio: traço de fósforo verde, retícula, persistência --- */
{ name: 'Oscilloscope', fb: true, fs: `
void main(){
  float x = gl_FragCoord.x, y = gl_FragCoord.y, m = meanL(), row = .5 + .3 * sin(uT * .23);   // a linha da câmera lida passeia
  float amp = uRes.y * (.1 + .14 * uK) * (1. + uPulse * .5), car = 6.28318 * (2. + floor(uD * 6.)) / uRes.x;
  #define F(xx) (uRes.y * .5 + (expo(luma(camL(vec2((xx) / uRes.x, row), 2.)), m) - .5) * amp * 2. + sin((xx) * car + uT * 3.) * amp * .3 * (.3 + uBass))
  float f0 = F(x - 1.5), f1 = F(x), f2 = F(x + 1.5), d = max(0., max(min(f0, min(f1, f2)) - y, y - max(f0, max(f1, f2))));
  float sx = fract(uT * (.5 + uK)) * uRes.x, age = fract((sx - x) / uRes.x), on = step(age, .05);   // feixe varrendo →
  vec3 c = camL(vec2(x / uRes.x, row), 2.), ph = uCamCol > .5 ? min(c * 1.6 + .15, 1.) : pal(.75);
  float b = beam(d) * on;
  vec3 prev = texture(uPrev, vUv).rgb * (.93 - .05 * uK);
  o = vec4(max(prev, ph * b * 1.2 + vec3(b * b * .4) + pal(.6) * grat(gl_FragCoord.xy)), 1);
}` },

{ name: 'Lissajous', fb: true, fs: `
void main(){
  vec2 p = (gl_FragCoord.xy - uRes * .5) / uRes.y;
  float s = floor(uT * .1), fa = 1. + floor(h21(vec2(s, 1.)) * 4.), fb = fa + 1. + floor(h21(vec2(s, 2.)) * 3.), ph = uT * (.3 + uK * .6);
  float R = (.3 + .08 * uBass * uK) * (1. + uPulse * .15), m = meanL(), d = 9., lb = 0.; vec2 q0 = vec2(0);
  for (int i = 0; i <= 96; i++) {           // a figura XY "respira" com o brilho da câmera ao longo do caminho
    float t = float(i) / 96. * 6.28318, l = expo(luma(camL(vec2(fract(t / 6.28318 + uT * .05), .5 + .3 * sin(t * 2. + uT * .2)), 4.)), m);
    vec2 q = vec2(sin(fa * t + ph) * 1.4, sin(fb * t)) * R * (.8 + .35 * l);
    if (i > 0) { float dd = sdSeg(p, q0, q); if (dd < d) { d = dd; lb = l; } }
    q0 = q;
  }
  float b = beam(d * uRes.y);
  vec3 ph2 = uCamCol > .5 ? min(camL(vUv, 2.) * 1.6 + .2, 1.) : pal(.55 + .45 * lb);
  vec3 prev = texture(uPrev, vUv).rgb * (.86 - .06 * uK);
  o = vec4(max(prev, ph2 * b * 1.2 + vec3(b * b * .4) + pal(.6) * grat(gl_FragCoord.xy)), 1);
}` },

{ name: 'Multi-Trace', fs: `
void main(){
  float K = floor(3. + uD * 6.), gap = uRes.y / K, x = gl_FragCoord.x, y = gl_FragCoord.y, m = meanL(), best = 9e3, bk = 0.;
  float amp = gap * (.5 + uK * 1.3) * (1. + uPulse * .5);
  vec3 bc = vec3(0);
  for (int k = 0; k < 9; k++) {             // vários canais, um por faixa da câmera
    float fk = float(k); if (fk >= K) break;
    float yc = (fk + .5) * gap, v = yc / uRes.y;
    vec3 c = camL(vec2(x / uRes.x, v), 1.5);
    float f0 = yc + (expo(luma(camL(vec2((x - 2.) / uRes.x, v), 1.5)), m) - .5) * amp, f1 = yc + (expo(luma(c), m) - .5) * amp,
          f2 = yc + (expo(luma(camL(vec2((x + 2.) / uRes.x, v), 1.5)), m) - .5) * amp;
    float d = max(0., max(min(f0, min(f1, f2)) - y, y - max(f0, max(f1, f2))));
    if (d < best) { best = d; bc = c; bk = fk; }
  }
  float b = beam(best);
  vec3 ph = uCamCol > .5 ? min(bc * 1.6 + .15, 1.) : pal(.4 + .6 * (bk + .5) / K);
  o = vec4(ph * b * 1.2 + vec3(b * b * .35) + pal(.6) * grat(gl_FragCoord.xy), 1);
}` },

{ name: 'Polar Scope', fb: true, fs: `
void main(){
  vec2 p = gl_FragCoord.xy - uRes * .5; float r = length(p), a = atan(p.y, p.x), m = meanL();
  float R = uRes.y * (.2 + .05 * uBass * uK), amp = uRes.y * (.05 + .08 * uK) * (1. + uPulse * .6), da = min(2. / max(r, 1.), .02);
  #define G(aa) (R + (expo(luma(camL(.5 + vec2(cos((aa) - uT * .3), sin((aa) - uT * .3)) * vec2(uRes.y / uRes.x, 1.) * .3, 3.)), m) - .5) * amp * 2.)
  float f0 = G(a - da), f1 = G(a), f2 = G(a + da), d = max(0., max(min(f0, min(f1, f2)) - r, r - max(f0, max(f1, f2))));
  float b = beam(d);
  vec3 ph = uCamCol > .5 ? min(camL(.5 + vec2(cos(a), sin(a)) * vec2(uRes.y / uRes.x, 1.) * .3, 1.5) * 1.6 + .15, 1.) : pal(.5 + .5 * fract(uT * .05));
  vec3 prev = texture(uPrev, (vUv - .5) * (.985 - .015 * uPulse * uK) + .5).rgb * (.92 - .04 * uK);   // anéis antigos se expandem
  o = vec4(max(prev, ph * b * 1.2 + vec3(b * b * .4)), 1);
}` },

{ name: 'VU Bars', fb: true, fs: `
void main(){
  float N = floor(20. + uD * 52.), bw = uRes.x / N, i = floor(gl_FragCoord.x / bw), fx = fract(gl_FragCoord.x / bw), m = meanL();
  float l = 0.; for (int k = 0; k < 6; k++) l += expo(luma(camL(vec2((i + .5) / N, (float(k) + .5) / 6.), cellLod(bw) + 1.)), m);
  float h = clamp(l / 6. * (1.3 + uK) * (1. + uPulse * .5 * uK) * (.9 + .25 * uHigh * h21(vec2(i, floor(uT * 12.)))), 0., 1.);   // média da coluna
  float seg = uRes.y / floor(18. + uD * 28.), y = gl_FragCoord.y;
  float cell = step(.12, fx) * step(fx, .88) * step(.2, fract(y / seg));          // blocos de LED
  vec3 col = uCamCol > .5 ? min(camL(vec2((i + .5) / N, y / uRes.y), 2.) * 1.5 + .1, 1.) : pal(.3 + .7 * y / uRes.y);
  vec3 ghost = texture(uPrev, vUv + vec2(0., 2. / uRes.y)).rgb * .9;            // a sobra cai devagar: marca de pico
  o = vec4(max(col * step(y, h * uRes.y), ghost) * cell, 1);
}` },

{ name: 'Neon Bloom', fb: true, fs: `
void main(){
  float lod = mix(1., 0., uD), gain = (2. + uK * 5.) * (1. + uPulse * .8);
  vec2 g = sobel(vUv, lod); float e = clamp(length(g) * gain * .6, 0., 1.), glow = 0.;
  for (int i = 1; i < 4; i++) glow += smoothstep(.2, .9, length(sobel(vUv, lod + float(i) * 1.3)) * gain * .5) / float(i);   // halo largo
  vec3 tint = uCamCol > .5 ? min(camL(vUv, lod) * 1.6, 1.) : pal(.3 + .7 * tri(atan(g.y, g.x) / 6.2832 + uFlow * .004));   // cor pela direção da borda
  vec3 col = tint * (e * 1.4 + glow * .45 * (1. + uBass * uK)) + smoothstep(.6, 1., e) * .5;
  o = vec4(max(texture(uPrev, vUv).rgb * .6 - 1.5 / 255., 0.) + col, 1);
}` },

{ name: 'Neon Chroma', fb: true, fs: `
void main(){
  float lod = mix(1., 0., uD), gain = (2. + uK * 5.) * (1. + uPulse * .8);
  vec2 sh = vec2(cos(uT * .7), sin(uT * .9)) * (.002 + .014 * uK * (uBass + uPulse));     // separação RGB pulsa com o grave
  float r = clamp(length(sobel(vUv + sh, lod)) * gain * .6, 0., 1.), gr = clamp(length(sobel(vUv, lod)) * gain * .6, 0., 1.), b = clamp(length(sobel(vUv - sh, lod)) * gain * .6, 0., 1.);
  vec3 col = uCamCol > .5 ? vec3(r, gr, b) * 1.3 : pal(.95) * r + pal(.65) * gr + pal(.4) * b;
  o = vec4(max(texture(uPrev, (vUv - .5) * .997 + .5).rgb * .5 - 1.5 / 255., 0.) + col, 1);
}` },

{ name: 'Neon Zoom', fb: true, fs: `
void main(){
  float lod = mix(1., 0., uD), gain = (2. + uK * 5.) * (1. + uPulse * .8);
  float e = clamp(length(sobel(vUv, lod)) * gain * .6, 0., 1.);
  float z = 1. - (.006 + .03 * uK * (.3 + uBass + uPulse));                              // o rastro cresce para fora
  vec3 tint = uCamCol > .5 ? min(camL(vUv, lod) * 1.6, 1.) : pal(.35 + .65 * tri(uFlow * .006));   // cor muda com o tempo: faixas no túnel
  o = vec4(max(texture(uPrev, (vUv - .5) * z + .5).rgb * (.86 + .08 * uK) - 2. / 255., 0.) + tint * min(1., e * 1.5), 1);
}` },

{ name: 'Neon Sketch', fs: `
void main(){
  float lod = mix(1.5, .3, uD), gain = (2. + uK * 5.) * (1. + uPulse * .8), fr = floor(uT * 8.);
  vec3 col = vec3(0);
  for (int i = 0; i < 3; i++) {                                                       // três passadas tremidas de caneta
    float s = float(i) + fr * 3.;
    vec2 j = (vec2(h21(vec2(s, 1.3)), h21(vec2(s, 7.1))) - .5) * (.004 + .012 * uK);
    vec2 w = vec2(sin(vUv.y * 40. + s * 3.), cos(vUv.x * 35. + s * 2.)) * .002;
    float e = clamp(length(sobel(vUv + j + w, lod)) * gain * .5, 0., 1.);
    col += (uCamCol > .5 ? min(camL(vUv, lod) * 1.6, 1.) : pal(.35 + .25 * float(i))) * smoothstep(.15, .6, e) * .6;
  }
  o = vec4(min(col, 1.), 1);
}` },

{ name: 'Neon Mirror', fb: true, fs: `
void main(){
  vec2 p = (vUv - .5) * vec2(uRes.x / uRes.y, 1.); float r = length(p), a = uT * .05;
  p = abs(mat2(cos(a), -sin(a), sin(a), cos(a)) * p); if (p.y > p.x) p = p.yx;          // 8 fatias espelhadas
  vec2 uv = .25 + p * vec2(uRes.y / uRes.x, 1.) * .9;
  float lod = mix(1., 0., uD), gain = (2. + uK * 5.) * (1. + uPulse * .8);
  float e = clamp(length(sobel(uv, lod)) * gain * .6, 0., 1.);
  vec3 tint = uCamCol > .5 ? min(camL(uv, lod) * 1.6, 1.) : pal(.35 + .65 * tri(r * 1.5 - uFlow * .004));
  float b = .004 * (1. + uPulse * 3. * uK); vec2 q = mat2(cos(b), -sin(b), sin(b), cos(b)) * (vUv - .5) * .995;   // rastro gira e encolhe
  o = vec4(max(texture(uPrev, q + .5).rgb * .7 - 1.5 / 255., 0.) + tint * min(1., e * 1.5), 1);
}` },

/* --- mais estilos --- */
{ name: 'LED Wall', fs: `
void main(){
  float cols = floor(40. + uD * 80.), cw = uRes.x / cols;
  vec2 g = gl_FragCoord.xy / cw, cell = floor(g), f = fract(g);
  vec3 c = camL((cell + .5) * cw / uRes, cellLod(cw)); float l = expo(luma(c), meanL());
  vec3 v = uCamCol > .5 ? min(c * 1.3, 1.) : pal(l) * (.25 + .75 * l);
  float si = floor(f.x * 3.), sx = fract(f.x * 3.);                                // três subpixels R, G, B por LED
  vec3 sub = vec3(step(si, .5), step(.5, si) * step(si, 1.5), step(1.5, si));
  float m = smoothstep(.5, .3, abs(sx - .5)) * smoothstep(.5, .36, abs(f.y - .5));
  vec3 col = mix(v, v * sub * 2.6, .35 + .65 * uK) * m * (1. + uPulse * .6 * uK) + v * .07;   // + um brilho que vaza entre os LEDs
  o = vec4(min(col, 1.), 1);
}` },

{ name: 'Video Wall', fs: `
void main(){
  float n = floor(2. + uD * 4.);
  vec2 g = vUv * n, cell = floor(g), f = fract(g);
  float h = h21(cell + floor(uSeed));                                               // cada batida embaralha os monitores
  if (fract(h * 3.) < .5 * uK) f.x = 1. - f.x;
  if (fract(h * 7.) < .3 * uK) f.y = 1. - f.y;
  vec2 uv = (f - .5) * (1. - .25 * uK * fract(h * 13.)) + .5;
  vec3 c = camL(uv, 1.); float l = expo(luma(c), meanL());
  bool inv = fract(h * 5.) < .3 * uK;                                               // alguns em negativo
  vec3 col = uCamCol > .5 ? (inv ? 1. - c : c) : pal(inv ? 1. - l : l);
  col *= 1. + step(h, .25) * exp(-uBeatAge * 5.) * 1.2 * uK;                        // um ou outro acende na batida
  vec2 e = min(f, 1. - f) * uRes / n;
  o = vec4(col * step(2.5, min(e.x, e.y)), 1);
}` },

{ name: 'Tiny Planet', fs: `
void main(){
  vec2 p = (gl_FragCoord.xy - uRes * .5) / uRes.y; float r = length(p), a = atan(p.y, p.x);
  float z = 1. + uPulse * .2 * uK + uBass * .1 * uK;
  float u = fract(a / 6.28318 + .5 + uT * .015 * (.3 + uK)), x = 1. - abs(1. - 2. * u);   // espelhado: sem emenda
  float y = r * (1.6 + uD * 2.4) / z; y = 1. - abs(1. - mod(y, 2.));               // anéis concêntricos sem fim
  vec3 c = camL(vec2(x, y), .5);
  if (uCamCol < .5) c = mix(c, pal(expo(luma(c), meanL())), .75);
  o = vec4(c * (1. + uPulse * .25), 1);
}` },

{ name: 'Op Art', fs: `
void main(){
  vec3 c = camL(vUv, mix(3., 1.5, uD)); float l = expo(luma(c), meanL());
  float a = uT * .04, freq = 30. + uD * 70.;
  vec2 p = (gl_FragCoord.xy - uRes * .5) / uRes.y;
  float s = dot(p, vec2(cos(a), sin(a))) * freq + l * (2. + uK * 7.) + uFlow * .02;   // o brilho entorta as listras
  float w = clamp((.2 + .7 * l) * (1. + uPulse * .35 * uK), 0., .95), d = abs(fract(s) - .5) * 2., aa = fwidth(s) * 2.;
  float m = smoothstep(w + aa, w - aa, d);
  o = vec4((uCamCol > .5 ? min(c * 1.4, 1.) : pal(.3 + .7 * l)) * m, 1);
}` },

{ name: 'Zoom Blur', fs: `
void main(){
  vec2 ctr = .5 + vec2(sin(uT * .3), cos(uT * .23)) * .08 * uK;
  float amt = (.03 + .22 * uK) * (.25 + uPulse + uBass * .6);
  vec3 acc = vec3(0);
  for (int i = 0; i < 16; i++) {                                                    // amostras ao longo do raio, cada canal com um zoom
    float t = float(i) / 15.; vec2 d = vUv - ctr;
    acc += vec3(camL(ctr + d * (1. - amt * t), 1.).r, camL(ctr + d * (1. - amt * t * .85), 1.).g, camL(ctr + d * (1. - amt * t * .7), 1.).b);
  }
  acc /= 16.;
  if (uCamCol < .5) acc = mix(acc, pal(expo(luma(acc), meanL())), .7);
  o = vec4(acc * (1. + uPulse * .3 * uK), 1);
}` },

{ name: 'Cel Shade', fs: `
void main(){
  float lod = mix(2., .5, uD); vec3 c = camL(vUv, lod); float l = expo(luma(c), meanL());
  float lv = 2. + floor((1. - uK) * 3. + .5), q = floor(l * lv + .5) / lv;          // poucas faixas de tom, como desenho
  vec3 base = uCamCol > .5 ? floor(c * lv * 1.5 + .5) / (lv * 1.5) : pal(.15 + .85 * q);
  base *= 1. + uPulse * .3 * uK;
  float ink = smoothstep(.2, .45, length(sobel(vUv, lod)) * (2.5 + uK * 4.));       // contorno de nanquim
  float hp = 7. * uRes.x / 1280., hatch = step(q, .34) * step(.55, fract((gl_FragCoord.x + gl_FragCoord.y) / hp));   // hachura nas sombras
  o = vec4(base * (1. - ink) * (1. - hatch * .6), 1);
}` },

{ name: 'Pixel Sort', fb: true, fs: `
void main(){
  vec3 c = camL(vUv, 0.); float l = expo(luma(c), meanL());
  vec3 cur = uCamCol > .5 ? c : pal(l);
  float th = .75 - .4 * uK, m = smoothstep(th - .15, th, l);                        // só as áreas claras escorrem
  float cw = (1. + (1. - uD) * 4.) * uRes.x / 1280., col = floor(gl_FragCoord.x / cw);
  float sp = (1. + 9. * h21(vec2(col, floor(uSeed)))) * (1. + uPulse * 2.) / uRes.y;   // cada coluna numa velocidade
  vec3 prev = texture(uPrev, vUv + vec2(0., sp)).rgb * (.93 + .05 * uK);
  o = vec4(max(cur, prev * m), 1);
}` },

{ name: 'Starfield', fs: `
void main(){
  vec2 p = (gl_FragCoord.xy - uRes * .5) / uRes.y;
  vec3 col = vec3(0);
  for (int i = 0; i < 5; i++) {                                                     // camadas que vêm na sua direção
    float z = fract(float(i) * .2 + uFlow * .004 * (.5 + uK)), sc = mix(24., 1., z);
    vec2 q = p * sc + float(i) * 17.3, cell = floor(q), f = fract(q) - .5;
    float h = h21(cell + float(i) * 3.1);
    vec2 off = (vec2(h, fract(h * 31.)) - .5) * .7;
    float b = smoothstep(.07, 0., length(f - off)) * smoothstep(0., .3, z) * smoothstep(1., .8, z) * step(.55 - .3 * uD, fract(h * 7.));
    col += pal(.6 + .4 * fract(h * 13.)) * b * (1. + uPulse * uK);
  }
  vec3 c = camL(vUv, 1.); float l = expo(luma(c), meanL()), s = smoothstep(.3, .55, l);   // você na frente das estrelas
  vec3 fg = uCamCol > .5 ? c : pal(.2 + .8 * l);
  o = vec4(mix(col, fg, s), 1);
}` },

{ name: 'Night Vision', fs: `
void main(){
  vec3 c = camL(vUv, mix(1.5, .3, uD)); float l = expo(luma(c), meanL());
  l = clamp(l * (1.2 + uK * .8) + (h21(gl_FragCoord.xy + fract(uT) * 91.) - .5) * (.15 + .2 * uK), 0., 1.);   // granulado do intensificador
  float scan = .85 + .15 * sin(gl_FragCoord.y * 1.5708);
  vec2 d = (vUv - .5) * vec2(uRes.x / uRes.y, 1.); float vig = smoothstep(.78, .38, length(d));   // ocular redonda
  float flick = 1. + uPulse * .4 * uK + sin(uT * 50.) * .02;
  o = vec4((uCamCol > .5 ? c * (.4 + l) : pal(l)) * scan * vig * flick, 1);
}` },

{ name: 'Fisheye', fs: `
void main(){
  vec2 asp = vec2(uRes.x / uRes.y, 1.), c0 = vec2(sin(uT * .4), cos(uT * .31)) * .15 * uK;   // a lente passeia
  vec2 p = (vUv - .5) * asp - c0; float r = length(p);
  float k = (.4 + 1.2 * uK) * (1. + uPulse * .8 + uBass * .4);
  vec2 uv = (p / (1. + k * exp(-r * r * (3. + uD * 6.))) + c0) / asp + .5;          // aumenta o centro, estica as bordas
  uv = 1. - abs(1. - mod(uv, 2.));
  vec3 c = camL(uv, .5);
  if (uCamCol < .5) c = mix(c, pal(expo(luma(c), meanL())), .75);
  o = vec4(c, 1);
}` },

{ name: 'Swirl', fs: `
void main(){
  vec2 asp = vec2(uRes.x / uRes.y, 1.), p = (vUv - .5) * asp; float r = length(p);
  float tw = (1. + 5. * uK) * (sin(uT * .5) * .6 + .4 + uPulse * .8 + uBass * .5);   // o redemoinho aperta no grave
  float a = tw * exp(-r * (2. + uD * 3.));
  vec2 uv = mat2(cos(a), -sin(a), sin(a), cos(a)) * p / asp + .5;
  uv = 1. - abs(1. - mod(uv, 2.));
  vec3 c = camL(uv, .5);
  if (uCamCol < .5) c = mix(c, pal(expo(luma(c), meanL())), .75);
  o = vec4(c, 1);
}` },

{ name: 'Blueprint', fs: `
void main(){
  float lod = mix(1.5, .3, uD);
  float line = smoothstep(.2, .5, length(sobel(vUv, lod)) * (2. + uK * 5.) * .6) * (1. + uPulse * .4 * uK);
  float cs = uRes.x / 32.; vec2 d1 = abs(fract(gl_FragCoord.xy / cs + .5) - .5) * cs, d4 = abs(fract(gl_FragCoord.xy / (cs * 4.) + .5) - .5) * cs * 4.;
  float grid = max(step(min(d1.x, d1.y), .6) * .18, step(min(d4.x, d4.y), 1.) * .35);   // papel quadriculado
  float ruler = exp(-pow((vUv.y - fract(uT * .08)) * uRes.y / 3., 2.)) * .5;            // régua que varre a folha
  vec3 paper = uCamCol > .5 ? camL(vUv, 4.) * .3 : pal(.2) * .6, ink = uCamCol > .5 ? min(camL(vUv, lod) * 1.6 + .3, 1.) : pal(.95);
  o = vec4(mix(paper + ink * (grid + ruler) * .5, ink, clamp(line, 0., 1.)), 1);
}` },

{ name: 'Riso Print', fs: `
void main(){
  float gs = max(1., (1.5 + (1. - uD) * 3.) * uRes.x / 1280.), m = meanL();
  vec2 off = (vec2(h21(vec2(floor(uSeed), 1.)), h21(vec2(floor(uSeed), 2.))) - .5) * (4. + 18. * uK) / uRes;   // desalinho muda na batida
  vec3 ca = camL(vUv + off, 1.), cb = camL(vUv - off, 1.);
  float la = expo(luma(ca), m) * (1. + uPulse * .3 * uK), lb = expo(luma(cb), m);
  float n = h21(floor(gl_FragCoord.xy / gs));                                       // grão da tinta
  float aA = step(n, la), aB = step(fract(n * 7.13), lb * .8);
  vec3 inkA = uCamCol > .5 ? ca * vec3(1., .35, .55) * 1.4 : pal(.9), inkB = uCamCol > .5 ? cb * vec3(.2, .6, 1.) * 1.4 : pal(.45);
  o = vec4(1. - (1. - min(inkA, 1.) * aA) * (1. - min(inkB, 1.) * aB), 1);          // duas tintas sobrepostas
}` },

{ name: 'Prism', fs: `
void main(){
  float sep = (.01 + .05 * uK) * (1. + uPulse * 1.5 + uBass), lod = mix(2., .3, uD);
  vec3 acc = vec3(0);
  for (int i = 0; i < 3; i++) {                                                     // três cópias girando em volta
    float a = uT * .4 + float(i) * 2.0944; vec2 d = vec2(cos(a), sin(a)) * sep * vec2(uRes.y / uRes.x, 1.);
    vec3 c = camL(vUv + d, lod);
    acc += uCamCol > .5 ? c * vec3(float(i == 0), float(i == 1), float(i == 2)) : pal(.35 + .3 * float(i)) * expo(luma(c), meanL()) * .6;
  }
  o = vec4(min(acc, 1.), 1);
}` },

{ name: 'Shatter', fs: `
void main(){
  float n = 4. + uD * 10.; vec2 asp = vec2(uRes.x / uRes.y, 1.);
  vec2 p = vUv * asp * n, ip = floor(p), fp = fract(p), mc = vec2(0);
  float md = 9., md2 = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {                     // cacos de Voronoi
    vec2 b = vec2(x, y), id = ip + b, pt = b + vec2(h21(id), h21(id + 7.3)) - fp; float d = dot(pt, pt);
    if (d < md) { md2 = md; md = d; mc = id; } else if (d < md2) md2 = d;
  }
  float h = h21(mc + floor(uSeed)), kick = uK * (.15 + exp(-uBeatAge * 3.));       // a batida estilhaça
  vec2 ctr = (mc + .5) / n / asp, q = vUv - ctr; float rot = (fract(h * 29.) - .5) * .3 * kick;
  vec2 uv = ctr + mat2(cos(rot), -sin(rot), sin(rot), cos(rot)) * q + (vec2(h, fract(h * 17.)) - .5) * .12 * kick;
  vec3 c = camL(1. - abs(1. - mod(uv, 2.)), 1.);
  if (uCamCol < .5) c = pal(expo(luma(c), meanL()));
  c *= .8 + .4 * fract(h * 41.);
  float crack = smoothstep(.02, .07, sqrt(md2) - sqrt(md));
  o = vec4(mix(pal(.95) * (.25 + .75 * exp(-uBeatAge * 3.)), c, crack), 1);
}` },

{ name: 'Wave Flag', fs: `
void main(){
  float amp = (.01 + .04 * uK) * (1. + uPulse + uBass * .5) * (.2 + .8 * vUv.x), fr = 6. + uD * 10.;   // o mastro fica à esquerda
  float ph = vUv.x * fr - uT * 3. + vUv.y * 2.;
  vec2 uv = vUv + vec2(sin(ph * .7) * amp * .3, sin(ph) * amp);
  vec3 c = camL(uv, .8);
  if (uCamCol < .5) c = pal(expo(luma(c), meanL()));
  o = vec4(c * (.75 + .35 * cos(ph)), 1);                                           // dobras do pano: claro na crista, escuro no vale
}` },

{ name: 'Droste', fs: `
void main(){
  vec2 p = (gl_FragCoord.xy - uRes * .5) / uRes.y; float r = length(p), a = atan(p.y, p.x);
  float L = log(2.2 + (1. - uD) * 2.5), tw = floor(uK * 2. + .5);                  // quanto encolhe por nível · voltas da espiral
  float k = mod(log(max(r, 1e-4)) + a / 6.28318 * L * tw - uFlow * .01 * (.3 + uK), L);   // a imagem dentro da imagem, sem fim
  vec2 uv = vec2(cos(a), sin(a)) * .5 * exp(k - L) * vec2(uRes.y / uRes.x, 1.) + .5;
  vec3 c = camL(uv, .5);
  if (uCamCol < .5) c = mix(c, pal(expo(luma(c), meanL())), .75);
  o = vec4(c * (1. + uPulse * .25), 1);
}` },

{ name: 'Quad Mirror', fs: `
void main(){
  vec2 jump = vec2(h21(vec2(floor(uSeed), 3.)), h21(vec2(floor(uSeed), 5.))) - .5;
  vec2 c0 = .5 + vec2(sin(uT * .37), cos(uT * .29)) * .2 * uK + jump * .25 * uK * exp(-uBeatAge * 2.);   // o eixo pula na batida
  vec2 uv = c0 - abs(vUv - .5) * (.7 + uD * .8);
  uv = 1. - abs(1. - mod(uv, 2.));
  vec3 c = camL(uv, .5);
  if (uCamCol < .5) c = mix(c, pal(expo(luma(c), meanL())), .75);
  o = vec4(c * (1. + uPulse * .25 * uK), 1);
}` },

{ name: 'Emboss', fs: `
void main(){
  float lod = mix(1.5, .2, uD), a = uT * .5;                                        // a luz gira em volta
  float s = dot(sobel(vUv, lod), vec2(cos(a), sin(a))) * (1.5 + uK * 3.) * (1. + uPulse * .5);
  float spec = pow(max(s, 0.), 3.) * .5;
  vec3 col = uCamCol > .5 ? camL(vUv, lod + 1.) * .6 + s : pal(clamp(.5 + s, 0., 1.));
  o = vec4(clamp(col + spec, 0., 1.), 1);
}` },

{ name: 'Synthwave', fs: `
void main(){
  vec2 p = (gl_FragCoord.xy - uRes * vec2(.5, .42)) / uRes.y;                       // horizonte a 42% da altura
  vec3 col = vec3(0);
  if (p.y < 0.) {
    vec2 w = vec2(p.x * .25 / -p.y, .25 / -p.y + uFlow * .03) * (1. + uD * 2.), fw = fwidth(w), gf = .5 - abs(fract(w) - .5);   // chão em perspectiva
    float ln = max(1. - smoothstep(0., fw.x * 1.5, gf.x), 1. - smoothstep(0., fw.y * 1.5, gf.y));
    col = pal(.85) * ln * clamp(-p.y * 6., 0., 1.) * (1. + uPulse * uK);
  } else {
    vec2 sc = vec2(0., .18); float d = length(p - sc), R = .22 * (1. + uBass * .1 * uK), t = clamp((sc.y - p.y) / R, 0., 1.);
    float cut = step(fract(p.y * 16.), mix(0., .6, t));                             // o sol fatiado embaixo
    col = pal(.5 + p.y * 1.2) * step(d, R) * (1. - cut) + pal(.7) * exp(-max(d - R, 0.) * 10.) * .3;
  }
  vec3 c = camL(vUv, 1.); float l = expo(luma(c), meanL());                         // você na frente da paisagem
  o = vec4(mix(col, uCamCol > .5 ? c : pal(.2 + .8 * l), smoothstep(.35, .55, l)), 1);
}` },

{ name: 'Hologram', fs: `
void main(){
  vec2 uv = vUv; float row = floor(uv.y * 40.);
  float band = step(.97 - .05 * uK * uPulse, h21(vec2(row, floor(uT * 15.))));      // faixas que saltam
  uv.x += band * (h21(vec2(row, floor(uT * 30.))) - .5) * .05;
  vec3 c = camL(uv, mix(1.5, .5, uD)); float l = expo(luma(c), meanL());
  float e = clamp(length(sobel(uv, 1.)) * 3., 0., 1.);                              // contorno mais aceso
  float scan = .6 + .4 * step(.5, fract(gl_FragCoord.y / (3. * uRes.y / 720.) - uT * 2.));
  float bar = exp(-pow((fract(vUv.y + uT * .3) - .5) * 12., 2.)) * .5;               // faixa clara rolando
  float a = ((l * .7 + e * .8) * scan + bar * l) * (.85 + .15 * sin(uT * 37.)) * (1. + uPulse * .5 * uK);
  o = vec4((uCamCol > .5 ? c * 1.3 : pal(.75 + .25 * l)) * a, 1);
}` },

{ name: 'Spiral Line', fs: `
void main(){
  vec2 p = (gl_FragCoord.xy - uRes * .5) / uRes.y; float r = length(p), a = atan(p.y, p.x);
  float turns = 25. + uD * 55., s = r * turns - a / 6.28318 - uFlow * .01 * uK;      // uma linha só, em espiral
  vec3 c = camL(vUv, cellLod(uRes.y / turns)); float l = expo(luma(c), meanL());
  float w = clamp(l * .9 * (1. + uPulse * .4 * uK), 0., .95), d = abs(fract(s) - .5) * 2., aa = turns * fwidth(r) * 2. + .01;   // o brilho engrossa o traço
  o = vec4((uCamCol > .5 ? min(c * 1.4, 1.) : pal(.3 + .7 * l)) * smoothstep(w + aa, w - aa, d), 1);
}` },

{ name: 'Block Glitch', fs: `
void main(){
  vec2 bs = vec2(16., 9.) * (1. + floor(uD * 3.)), b = floor(vUv * bs);
  float s = floor(uSeed) + floor(uT * (2. + 10. * uHigh * uK)), h = h21(b + s * 1.37);
  float on = step(h, (.05 + .3 * uK) * (.3 + exp(-uBeatAge * 3.)));                 // blocos atingidos
  vec2 src = (floor(vec2(h21(b + s), h21(b - s)) * bs) + fract(vUv * bs)) / bs;     // conteúdo trocado com outro bloco
  vec2 uv = mix(vUv, src, on * step(.5, fract(h * 11.)));
  uv.x += on * (fract(h * 23.) - .5) * .08;
  vec3 c = camL(uv, .3); float md = fract(h * 37.);
  if (on > .5) c = md < .33 ? c.gbr : md < .66 ? 1. - c : floor(c * 3.) / 3.;
  if (uCamCol < .5) c = mix(c, pal(expo(luma(c), meanL())), .6);
  o = vec4(c, 1);
}` },
/* --- família "fundo preto": o preto continua preto e o efeito age no objeto (obj) e em volta dele --- */
{ name: 'CGA DOS', fs: `
void main(){
  float px = uRes.x / floor(140. + uD * 260.);
  vec2 cell = floor(gl_FragCoord.xy / px);
  vec3 c = camL((cell + .5) * px / uRes, cellLod(px));
  float l = clamp(pow(luma(c) * uExp, .9) * 1.15 * (1. + uPulse * .35 * uK), 0., 1.) * obj(c);   // brilho direto: a autoexposição estouraria para branco
  float d = (mod(cell.x, 2.) * 2. + mod(cell.y, 2.) * 3. - mod(cell.x, 2.) * mod(cell.y, 2.) * 4.) / 4.;   // Bayer 2×2
  float k = clamp(floor(l * 2.7 + d * .9 + .25 * obj(c)), 0., 3.);
  bool alt = mod(floor(uSeed), 2.) > .5 && uK > .5;                                       // troca de paleta CGA nas batidas
  vec3 col = k < .5 ? vec3(0) : uCamCol < .5 ? pal(k / 3.) : k < 1.5 ? (alt ? vec3(.33, 1, .33) : vec3(.33, 1, 1)) : k < 2.5 ? (alt ? vec3(1, .33, .33) : vec3(1, .33, 1)) : (alt ? vec3(1, 1, .33) : vec3(1));
  o = vec4(col, 1);
}` },

{ name: 'Teletext', fs: `
void main(){
  float cw = uRes.x / floor(32. + uD * 64.), ch = cw * 1.5;
  vec2 g = gl_FragCoord.xy / vec2(cw, ch), cell = floor(g), sub = floor(fract(g) * vec2(2., 3.)), sf = fract(fract(g) * vec2(2., 3.));
  vec3 cs = camL((cell + (sub + .5) / vec2(2., 3.)) * vec2(cw, ch) / uRes, cellLod(cw * .5));
  vec3 cc = camL((cell + .5) * vec2(cw, ch) / uRes, cellLod(cw));
  float on = step(.16, expo(luma(cs), meanL()) * obj(cs));
  float gap = uPulse > .4 * (1.2 - uK) ? step(.14, sf.x) * step(.1, sf.y) : 1.;            // "separated graphics" na batida
  float mx = max(max(cc.r, cc.g), max(cc.b, .001));
  vec3 col = uCamCol > .5 ? step(vec3(.55), cc / mx) : pal(.25 + floor(expo(luma(cc), meanL()) * 4.) / 4. * .75);
  o = vec4(col * on * gap, 1);
}` },

{ name: 'Braille', fs: `
void main(){
  float cw = uRes.x / floor(50. + uD * 110.);
  vec2 g = gl_FragCoord.xy / vec2(cw, cw * 2.), cell = floor(g), q = fract(g) * vec2(2., 4.), sub = floor(q);
  vec2 uv = (cell + (sub + .5) / vec2(2., 4.)) * vec2(cw, cw * 2.) / uRes;
  vec3 c = camL(uv, cellLod(cw * .5));
  float l = clamp(expo(luma(c), meanL()) * (1. + uBass * .4 * uK), 0., 1.) * obj(c);
  float on = step(.12 + h21(cell * 7. + sub) * .35, l);
  float dotm = smoothstep(.46, .3, length(fract(q) - .5)) * (.8 + .5 * uPulse * uK);
  vec3 col = uCamCol > .5 ? min(c * 1.6, 1.) : pal(.3 + l * .7);
  o = vec4(col * on * dotm, 1);
}` },

{ name: 'Code Object', fs: `
void main(){
  float cols = floor(55. + uD * 110.), cw = uRes.x / cols, ch = cw * 1.7;
  vec2 g = gl_FragCoord.xy / vec2(cw, ch), cell = floor(g), f = fract(g);
  vec3 c = camL((cell + .5) * vec2(cw, ch) / uRes, cellLod(cw));
  float l = clamp(expo(luma(c), meanL()), 0., 1.), m = obj(c);
  float tick = floor(uT * (2. + 10. * uK) + h21(cell) * 7.);
  float k = chi(33. + floor(h21(cell + tick * .37) * 94.));
  float wave = fract(cell.y * ch / uRes.y + uFlow * (.02 + h21(vec2(cell.x, 3.)) * .03) + h21(vec2(cell.x, 8.)));   // gotas de luz descendo
  float head = pow(wave, 12.);
  vec3 col = uCamCol > .5 ? min(c * 1.7, 1.) : pal(.25 + l * .6);
  col = col * (.45 + .55 * l + uPulse * .5 * uK) + head * .7;
  float halo = obj(textureLod(uCam, (cell + .5) * vec2(cw, ch) / uRes, 4.).rgb) * (1. - m);   // poeira de código em volta
  o = vec4(col * glyph(k, f, cw) * max(m, halo * step(.93 - uBass * .1, h21(cell + tick))), 1);
}` },

{ name: 'Echo Trails', fb: true, fs: `
void main(){
  float z = 1. - (.004 + .03 * uK * (.25 + uPulse + uBass * .5));
  float a = sin(uT * .5) * .012 * uK;
  vec2 p = vUv - .5; p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p * z;
  vec3 prev = texture(uPrev, p + .5).rgb;
  prev = max(mix(prev, prev.brg, .04 + uD * .16) * (.9 + uD * .07) - 2. / 255., 0.);   // o rastro vai mudando de cor
  vec3 c = camL(vUv, 0.); float l = expo(luma(c), meanL());
  vec3 cur = (uCamCol > .5 ? c : pal(.3 + l * .7)) * obj(c);
  o = vec4(max(cur, prev), 1);
}` },

{ name: 'Fire Aura', fb: true, fs: `
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
void main(){
  vec2 n = vec2(vn(vUv * 14. + vec2(0, -uT * 3.)), vn(vUv * 22. + vec2(5, -uT * 4.))) - .5;
  vec2 from = vUv + vec2(n.x * (.008 + .012 * uK), -(.004 + .012 * uK + .008 * uPulse) + n.y * .006);   // as chamas sobem
  vec3 prev = max(texture(uPrev, from).rgb * (.9 + uD * .075) * vec3(1., .965, .93) - 2. / 255., 0.);
  vec3 c = camL(vUv, 0.); float m = obj(c), edge = clamp(length(sobel(vUv, 1.)) * 1.5, 0., 1.);
  vec3 flame = uCamCol > .5 ? mix(c, vec3(1, .55, .12), .6) : pal(.72);
  vec3 body = (uCamCol > .5 ? c : pal(expo(luma(c), meanL()))) * m * .55;
  o = vec4(max(prev, max(flame * edge * (.8 + uBass * .5), body)), 1);
}` },

{ name: 'Electric Arc', fs: `
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
void main(){
  vec3 c = camL(vUv, 0.); float m = obj(c);
  vec3 col = (uCamCol > .5 ? c : pal(expo(luma(c), meanL()) * .6)) * m * (.25 + .35 * (1. - uK));
  vec3 arc = uCamCol > .5 ? vec3(.35, .7, 1) : pal(.75);
  for (int i = 0; i < 3; i++) {
    float fi = float(i), t = floor(uT * (14. + fi * 5.)) * 1.7;                            // o raio salta, não desliza
    vec2 off = vec2(vn(vUv * (14. + fi * 9.) + t), vn(vUv * (14. + fi * 9.) - t + 31.)) - .5;
    off *= (.012 + .06 * uK * (fi * .5 + .2)) * (1. + uPulse * 1.5 + uHigh);
    float e = smoothstep(.25, 1., length(sobel(vUv + off, 1. + fi * .5)));
    col += arc * e * (1. - fi * .28) + vec3(pow(e, 4.)) * .35 * step(fi, .5);
  }
  o = vec4(min(col, 1.), 1);
}` },

{ name: 'Aura Rings', fs: `
void main(){
  float f = 0.;                                                                            // campo suave em volta do objeto
  for (int i = 0; i < 24; i++) {
    float a = float(i) * 2.39996, r = .012 + .15 * sqrt((float(i) + .5) / 24.);
    f += obj(textureLod(uCam, vUv + vec2(cos(a), sin(a) * uRes.x / uRes.y) * r, 5.).rgb);
  }
  f /= 24.;
  vec3 c = camL(vUv, 0.); float m = obj(c);
  float ph = fract(f * (2.5 + uD * 5.) + uFlow * .12);
  float ring = smoothstep(.5, .65, ph) * smoothstep(1., .85, ph) * smoothstep(.01, .08, f) * (1. - m);
  vec3 rc = uCamCol > .5 ? textureLod(uCam, vUv, 6.).rgb * 3. + .1 : pal(.25 + tri(f * 1.5 + uT * .1) * .7);
  vec3 body = uCamCol > .5 ? c : pal(expo(luma(c), meanL()));
  o = vec4(min(body * m + rc * ring * (.5 + uK * .7 + uPulse * .8), 1.), 1);
}` },

{ name: 'Laser Scan', fs: `
void main(){
  float n = floor(50. + uD * 130.), row = floor(vUv.y * n), yc = (row + .5) / n;
  float l0 = luma(camL(vec2(vUv.x, yc), 1.));
  float y = vUv.y - (l0 * obj(vec3(l0)) - .3) * (.01 + .05 * uK * (1. + uPulse)) * obj(vec3(l0));   // a linha "sobe" no relevo
  vec3 c = camL(vec2(vUv.x, y), 1.); float l = expo(luma(c), meanL()), m = obj(c);
  float line = smoothstep(.45, .15, abs(fract(y * n) - .5));
  float scan = exp(-abs(vUv.y - (1. - fract(uFlow * .035))) * 28.);
  float edge = clamp(length(sobel(vUv, 1.)), 0., 1.);
  vec3 col = uCamCol > .5 ? min(c * 1.4, 1.) : pal(.2 + l * .7);
  o = vec4(min(col * m * line * (.6 + scan * 1.8) + (uCamCol > .5 ? vec3(.3, 1, .9) : pal(.9)) * edge * scan * (.6 + uK), 1.), 1);
}` },

{ name: 'Clone Burst', fs: `
void main(){
  vec3 c = camL(vUv, 0.); vec3 col = (uCamCol > .5 ? c : pal(.3 + expo(luma(c), meanL()) * .7)) * obj(c);
  float n = floor(3. + uD * 6.), r = (.1 + .3 * uK) * (.45 + .55 * exp(-uBeatAge * 2.5) + uBass * .2);
  vec2 asp = vec2(uRes.x / uRes.y, 1.);
  for (float i = 0.; i < 9.; i++) {
    if (i >= n) break;
    float a = i / n * 6.28318 + uT * .35;
    vec2 q = (vUv - .5 - vec2(cos(a), sin(a)) * r / asp * 1.3) * (1.5 + uPulse * .2) + .5;   // cópias menores em volta
    if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) continue;
    vec3 s = camL(q, 1.);
    vec3 tint = uCamCol > .5 ? .55 + .45 * cos(vec3(0, 2.1, 4.2) + i / n * 6.28318) : pal(.25 + i / n * .7);
    col = max(col, tint * expo(luma(s), meanL()) * obj(s) * .75);
  }
  o = vec4(col, 1);
}` },

{ name: 'Light Rays', fs: `
void main(){
  vec2 center = vec2(.5 + sin(uT * .37) * .18 * uD, .5 + cos(uT * .29) * .14 * uD), dir = vUv - center;
  vec3 acc = vec3(0); float w = 1., len = (.012 + .022 * uK) * (1. + uPulse * .9 + uBass * .4);
  float j = h21(gl_FragCoord.xy);
  for (int i = 1; i <= 28; i++) {
    vec3 s = textureLod(uCam, center + dir * (1. - (float(i) - j) * len), 2.).rgb;
    acc += s * obj(s) * w; w *= .91;
  }
  acc /= 12.;
  vec3 c = camL(vUv, 0.); float m = obj(c);
  vec3 ray = uCamCol > .5 ? acc * 1.2 : pal(clamp(luma(acc) * 1.4 + .15, 0., 1.)) * clamp(luma(acc) * 1.7, 0., 1.);
  vec3 body = uCamCol > .5 ? c : pal(.3 + expo(luma(c), meanL()) * .7);
  o = vec4(min(ray * (.35 + uK * .65) * (1. - m * .55) + body * m * .9, 1.), 1);
}` },

{ name: 'Signal Tear', fs: `
void main(){
  float t = floor(uT * 18.), rows = 20. + floor(uD * 70.), row = floor(vUv.y * rows);
  float burst = .15 + exp(-uBeatAge * 4.) + uHigh * .5;
  float tear = step(1. - (.08 + .35 * uK) * burst, h21(vec2(row, t)));
  vec2 uv = vUv;
  uv.x += tear * (h21(vec2(row + 9., t)) - .5) * (.05 + .3 * uK) + sin(vUv.y * 90. + uT * 20.) * .0015 * (1. + uK * 4. * burst);
  uv.y = fract(uv.y + step(.985 - uPulse * .03 * uK, h21(vec2(floor(uT * 6.), 4.))) * .12);   // salto vertical do sinal
  float sep = (.002 + .014 * uK) * (.5 + burst) * (1. + tear * 3.);
  vec3 c = vec3(camL(uv + vec2(sep, 0), 0.).r, camL(uv, 0.).g, camL(uv - vec2(sep, 0), 0.).b);
  float m = obj(c);
  vec3 col = uCamCol > .5 ? c : mix(pal(expo(luma(c), meanL())), c, .25);
  float snow = h21(gl_FragCoord.xy + t) * tear * obj(textureLod(uCam, uv, 4.).rgb);
  float drop = 1. - step(.93, h21(floor(vUv * vec2(24., rows)) + t)) * burst * uK;
  o = vec4(min((col * m + snow * .35) * drop * (mod(gl_FragCoord.y, 3.) < 1. ? .65 : 1.1), 1.), 1);
}` },

{ name: 'Pixel Dust', fs: `
void main(){
  vec2 n = vec2(1., uRes.y / uRes.x) * floor(60. + uD * 140.), cell = floor(vUv * n);
  float amp = (.01 + .22 * uK) * (exp(-uBeatAge * 3.) + uBass * .15);
  vec3 col = vec3(0);
  for (int k = 0; k < 3; k++) {                                                           // três camadas de grãos voando
    vec2 off = (vec2(h21(cell + float(k) * 17.), h21(cell + float(k) * 41. + 5.)) - .5) * amp * float(k);
    off.y -= amp * float(k) * .25;
    vec3 c = camL((cell + .5) / n - off, 1.);
    float l = expo(luma(c), meanL()) * obj(c);
    vec2 f = abs(fract(vUv * n) - .5);
    float sq = step(max(f.x, f.y), k == 0 ? .42 : .24) * step(k == 0 ? .05 : .5 + h21(cell + float(k)) * .4, l);
    col = max(col, (uCamCol > .5 ? c : pal(.25 + l * .75)) * sq * (k == 0 ? 1. - min(amp * 4., .6) : .8));
  }
  o = vec4(col, 1);
}` },
{ name: 'Edge ASCII', fs: `
void main(){
  float cw = uRes.x / floor(48. + uD * 100.), ch = cw * 1.7;
  vec2 g = gl_FragCoord.xy / vec2(cw, ch), cell = floor(g), f = fract(g), uv = (cell + .5) * vec2(cw, ch) / uRes;
  vec3 c = camL(uv, cellLod(cw));
  vec2 gr = sobel(uv, cellLod(cw)); float e = length(gr), m = obj(c);
  float o8 = mod(floor(atan(gr.y, gr.x) / .785398 + .5), 4.);                             // direção do contorno: | \ - /
  float edge = step(.3 - uK * .18, e);
  float code = edge > .5 ? (o8 < .5 ? 124. : o8 < 1.5 ? 92. : o8 < 2.5 ? 45. : 47.) : (h21(cell + floor(uT * 3.)) < .5 ? 46. : 58.);
  vec3 cc = textureLod(uCam, uv, cellLod(cw) + 1.).rgb;
  vec3 col = uCamCol > .5 ? min(cc / max(max(cc.r, cc.g), max(cc.b, .25)) * (.55 + .55 * edge), 1.) : pal(edge > .5 ? .9 : .55);   // cor cheia, sem escurecer na borda
  o = vec4(min(col * glyph(chi(code), f, cw) * max(edge, m * (.8 + uPulse * .2)) * 1.5, 1.), 1);
}` },

{ name: 'Extrude 3D', fs: `
void main(){
  vec2 vp = vec2(.5 + sin(uT * .6) * .35, .5 + cos(uT * .47) * .3);                       // ponto de fuga passeando
  float depth = (.06 + .3 * uK) * (1. + uPulse * .5 + uBass * .3), steps = floor(12. + uD * 28.);
  vec3 c = camL(vUv, 0.); float m = obj(c);
  vec3 col = (uCamCol > .5 ? c : pal(.55 + expo(luma(c), meanL()) * .45)) * m;
  if (m < .5) for (float i = 1.; i <= 40.; i++) {
    if (i > steps) break;
    float z = i / steps;
    vec2 q = vp + (vUv - vp) * (1. + z * depth);                                           // a lateral do objeto, camada por camada
    vec3 s = camL(q, 1.);
    if (obj(s) > .5) { col = (uCamCol > .5 ? s : pal(.6 - z * .35)) * (.7 - z * .55); break; }
  }
  o = vec4(col, 1);
}` },

{ name: 'Shockwave', fs: `
void main(){
  vec2 asp = vec2(uRes.x / uRes.y, 1.), p = (vUv - .5) * asp; float r = length(p) + 1e-4;
  float w = 0.;
  for (int i = 0; i < 3; i++) {                                                            // três ondas: a da batida e dois ecos
    float age = uBeatAge - float(i) * .12;
    if (age > 0.) { float d = r - age * (1. + uD); w += exp(-d * d * 220.) * sin(d * 60.) * exp(-age * 2.2); }
  }
  vec2 uv = vUv - p / r / asp * w * (.02 + .1 * uK);
  float sep = abs(w) * (.006 + .02 * uK) + .001;
  vec2 dir = p / r / asp;
  vec3 c = vec3(camL(uv + dir * sep, 0.).r, camL(uv, 0.).g, camL(uv - dir * sep, 0.).b);
  float m = obj(c), edge = clamp(length(sobel(uv, 1.)), 0., 1.);
  vec3 col = uCamCol > .5 ? c : pal(.2 + expo(luma(c), meanL()) * .65);
  o = vec4(min(col * m + (uCamCol > .5 ? vec3(.6, .9, 1) : pal(.9)) * edge * abs(w) * 3., 1.), 1);
}` },

{ name: 'Mandala', fs: `
void main(){
  float n = floor(3. + uD * 9.), seg = 6.28318 / n;
  vec2 asp = vec2(uRes.x / uRes.y, 1.), p = (vUv - .5) * asp; float r = length(p);
  float a = atan(p.y, p.x) + uT * .15;
  a = abs(mod(a, seg) - seg * .5);
  float zoom = 1. + .35 * uK * sin(uT * .5) - uPulse * .18 * uK;
  vec2 q = vec2(cos(a), sin(a)) * r * zoom;
  vec2 uv = q / asp + vec2(.5 - .22 * uK, .5 - .12 * uK) + vec2(sin(uT * .23), cos(uT * .19)) * .08;
  vec3 c = camL(uv, .3); float m = obj(c) * step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
  vec3 col = uCamCol > .5 ? c : pal(.15 + expo(luma(c), meanL()) * .55 + tri(r * 1.3 - uT * .12) * .3);
  o = vec4(col * m, 1);
}` },

{ name: 'Light Drip', fb: true, fs: `
void main(){
  float col = floor(vUv.x * (80. + uD * 240.));
  float speed = (.003 + .016 * uK * h21(vec2(col, 3.))) * (1. + uPulse * 1.5 + uBass);
  vec3 prev = max(texture(uPrev, vUv + vec2(0, speed)).rgb * (.93 + h21(vec2(col, 7.)) * .055) - 2. / 255., 0.);   // a tinta escorre
  vec3 c = camL(vUv, 0.); float l = expo(luma(c), meanL());
  vec3 cur = (uCamCol > .5 ? c : pal(.3 + l * .7)) * obj(c);
  o = vec4(max(cur, prev), 1);
}` },

{ name: 'Sparks', fb: true, fs: `
void main(){
  vec2 px = gl_FragCoord.xy;
  float sway = (h21(floor(px / 9.) + floor(uT * 8.)) - .5) * .006;
  vec3 prev = max(texture(uPrev, vUv + vec2(sway, -(.006 + .014 * uK))).rgb * vec3(.93, .88, .82) - 3. / 255., 0.);   // fagulhas sobem e esfriam
  vec3 c = camL(vUv, 0.); float m = obj(c), edge = clamp(length(sobel(vUv, .5)) * 1.3, 0., 1.);
  vec2 cell = floor(px / (3. * uRes.x / 1280.));
  float spark = step(1. - (.012 + .05 * uD) * (1. + uPulse * 4. + uHigh * 2.), h21(cell + floor(uT * 30.))) * step(.35, edge);
  vec3 hot = uCamCol > .5 ? mix(c, vec3(1, .8, .4), .5) : pal(.85);
  vec3 body = (uCamCol > .5 ? c : pal(expo(luma(c), meanL()) * .8)) * m * .65;
  o = vec4(min(max(prev, body) + hot * spark * 1.6, 1.), 1);
}` },

{ name: 'Liquid Chrome', fs: `
float H(vec2 uv){ return luma(textureLod(uCam, uv, 2.5).rgb); }
void main(){
  vec2 px = vec2(5. / uCamW, 5. / uCamW * uRes.x / uRes.y);
  vec2 w = vec2(sin(vUv.y * 14. + uT * 2.), cos(vUv.x * 11. - uT * 1.7)) * (.003 + .012 * uK) * (1. + uPulse);   // o metal ondula
  vec2 uv = vUv + w;
  vec3 nrm = normalize(vec3(H(uv - vec2(px.x, 0)) - H(uv + vec2(px.x, 0)), H(uv - vec2(0, px.y)) - H(uv + vec2(0, px.y)), .12 + .3 * (1. - uD)));
  vec3 c = camL(uv, 0.); float m = obj(c);
  float env = tri(nrm.x * 1.1 + nrm.y * .8 + uT * .15 + luma(c) * .6);
  float spec = pow(max(dot(nrm, normalize(vec3(sin(uT), .6, .7))), 0.), 24.);
  vec3 col = uCamCol > .5 ? mix(vec3(env), c, .45) : pal(env);
  o = vec4(min(col * (.55 + env * .7) + spec * (.6 + uHigh), 1.) * m, 1);
}` },

{ name: 'Constellation', fs: `
void main(){
  float cs = uRes.x / floor(22. + uD * 46.);
  vec2 g = gl_FragCoord.xy / cs, id = floor(g);
  vec3 col = vec3(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 a = id + vec2(x, y);
    vec2 pa = a + .5 + .38 * vec2(sin(uT * 1.3 + h21(a) * 6.28), cos(uT + h21(a + 7.) * 6.28));
    vec3 ca = textureLod(uCam, pa * cs / uRes, 2.).rgb; if (obj(ca) < .5) continue;
    vec3 tint = uCamCol > .5 ? min(ca * 1.6 + .1, 1.) : pal(.35 + expo(luma(ca), meanL()) * .65);
    float d = length(g - pa) * cs;
    float r = (1.6 + 2.6 * expo(luma(ca), meanL()) + 4. * uPulse * uK) * uRes.x / 1280.;
    col = max(col, tint * smoothstep(r + 1., r - 1., d));
    for (int k = 0; k < 3; k++) {                                                          // liga aos vizinhos que também estão no objeto
      vec2 b = a + (k == 0 ? vec2(1, 0) : k == 1 ? vec2(0, 1) : vec2(1, 1));
      vec2 pb = b + .5 + .38 * vec2(sin(uT * 1.3 + h21(b) * 6.28), cos(uT + h21(b + 7.) * 6.28));
      if (obj(textureLod(uCam, pb * cs / uRes, 2.).rgb) < .5) continue;
      float ds = sdSeg(g, pa, pb) * cs;
      col = max(col, tint * smoothstep(1.4 * uRes.x / 1280. + .5, 0., ds) * (.35 + .55 * uK + uBass * .2));
    }
  }
  o = vec4(col, 1);
}` },

{ name: 'Anaglyph 3D', fs: `
void main(){
  float s = (.006 + .045 * uK) * (1. + uPulse * .8 + uBass * .3);
  vec2 dir = vec2(cos(sin(uT * .5) * .5), sin(sin(uT * .5) * .5));
  float z = luma(textureLod(uCam, vUv, 4.).rgb);                                           // o que é claro "salta" mais
  vec2 off = dir * s * (.35 + z);
  vec3 a = camL(vUv + off, 0.), b = camL(vUv - off, 0.);
  float la = expo(luma(a), meanL()) * obj(a), lb = expo(luma(b), meanL()) * obj(b);
  vec3 left = uCamCol > .5 ? vec3(1, .08, .18) : pal(.45), right = uCamCol > .5 ? vec3(0, .9, 1) : pal(.85);
  float grid = mod(gl_FragCoord.y, 2. + floor(uD * 4.)) < 1. ? .65 : 1.;
  o = vec4(min(left * la + right * lb, 1.) * grid, 1);
}` },

{ name: 'Neon Stripes', fs: `
void main(){
  vec3 c = camL(vUv, 0.); float m = obj(c), l = expo(luma(c), meanL());
  float ang = .7 + floor(uSeed) * 1.5708 * step(.5, uK);                                   // as listras viram nas batidas
  vec2 p = gl_FragCoord.xy / uRes.x;
  float s = fract(dot(p, vec2(cos(ang), sin(ang))) * (25. + uD * 90.) - uFlow * .18 + l * 1.2);
  float band = smoothstep(.08, .16, s) * smoothstep(.62, .54, s);
  float edge = smoothstep(.2, .8, length(sobel(vUv, 1.)));
  vec3 tint = uCamCol > .5 ? min(c * 1.5, 1.) : pal(.25 + l * .5 + tri(p.x + uT * .1) * .25);
  o = vec4(min(tint * m * band * (.8 + uPulse * .5) + (uCamCol > .5 ? textureLod(uCam, vUv, 3.).rgb * 2. + .2 : pal(.95)) * edge, 1.), 1);
}` },
{ name: 'Pocket LCD', fs: `
void main(){
  float px = uRes.x / floor(110. + uD * 190.);
  vec2 cell = floor(gl_FragCoord.xy / px), f = fract(gl_FragCoord.xy / px);
  vec3 c = camL((cell + .5) * px / uRes, cellLod(px));
  float l = clamp(pow(luma(c) * uExp, .85) * 1.1 * (1. + uPulse * .4 * uK), 0., 1.) * obj(c);
  float d = (mod(cell.x, 2.) * 2. + mod(cell.y, 2.) * 3. - mod(cell.x, 2.) * mod(cell.y, 2.) * 4.) / 4.;
  float k = clamp(floor(l * 2.6 + d * .9 + .2 * obj(c)), 0., 3.);
  vec3 lcd = k < 1.5 ? vec3(.19, .38, .19) : k < 2.5 ? vec3(.55, .67, .06) : vec3(.8, .9, .3);   // os 4 tons esverdeados
  vec3 col = uCamCol > .5 ? lcd : pal(k / 3.);
  float grid = step(.12 * uK, f.x) * step(.12 * uK, f.y);
  o = vec4(k < .5 ? vec3(0) : col * grid, 1);
}` },

{ name: 'ZX Clash', fs: `
void main(){
  float px = uRes.x / floor(128. + uD * 128.);
  vec2 p = floor(gl_FragCoord.xy / px), blk = floor(p / 8.);
  vec3 bc = camL((blk + .5) * 8. * px / uRes, cellLod(px * 8.) - .5);                     // uma cor só por bloco 8×8
  vec3 c = camL((p + .5) * px / uRes, cellLod(px));
  float th = h21(mod(p, 4.) + 3.) * .5 + .18;
  float on = step(th, clamp(luma(c) * uExp * (1.2 + uPulse * uK), 0., 1.)) * obj(c);
  float mx = max(max(bc.r, bc.g), max(bc.b, .06));
  vec3 ink = step(vec3(.55), bc / mx); if (ink.r + ink.g + ink.b < .5) ink = vec3(1);
  vec3 col = uCamCol > .5 ? ink : pal(.3 + floor(mod(blk.x + blk.y + floor(uSeed) * step(.5, uK), 4.)) * .23);
  float bright = .75 + .25 * step(.35, luma(bc));
  o = vec4(col * on * bright, 1);
}` },

{ name: 'DOS Windows', fs: `
void main(){
  float cw = uRes.x / floor(64. + uD * 90.), ch = cw * 1.8;
  vec2 g = gl_FragCoord.xy / vec2(cw, ch), cell = floor(g), f = fract(g);
  vec2 ws = vec2(14., 6.), wid = floor(cell / ws), in_ = cell - wid * ws;                  // janelas de 14×6 caracteres
  vec3 wc = camL((wid + .5) * ws * vec2(cw, ch) / uRes, 5.);
  vec3 c = camL((cell + .5) * vec2(cw, ch) / uRes, cellLod(cw));
  float l = clamp(pow(luma(c) * uExp, .8), 0., 1.) * obj(c);
  float open = step(.035, luma(wc) * uExp) * step(h21(wid + floor(uSeed) * 3.7), .25 + .55 * uK);
  vec3 base = uCamCol > .5 ? vec3(.0, .66, .66) : pal(.45);
  float shade = l > .08 ? (l < .35 ? 46. : l < .55 ? 43. : l < .75 ? 37. : 35.) : 32.;
  vec3 col = (uCamCol > .5 ? min(c * 1.8 + .12 * step(.08, l), 1.) : pal(.4 + l * .6)) * min(glyph(chi(shade), f, cw) * step(.08, l) * 1.4 + .3 * step(.08, l), 1.);   // o atlas não tem espaço
  if (open > .5 && in_.x < 13. && in_.y < 5.) {
    float top = step(4., in_.y), side = step(in_.x, 0.) + step(12., in_.x) + step(in_.y, 0.);
    if (top > .5) {                                                                        // barra de título
      float k = in_.x > 1. && in_.x < 9. ? 65. + floor(h21(wid * 9. + in_.x) * 26.) : in_.x == 11. ? 88. : 32.;
      col = mix(base, vec3(0), glyph(chi(k), f, cw) * step(33., k));
    } else if (side > .5) {
      float k = in_.y < .5 ? ((in_.x < .5 || in_.x > 11.5) ? 43. : 45.) : 124.;
      col = base * glyph(chi(k), f, cw);
    }
  }
  o = vec4(col, 1);
}` },

{ name: 'Circuit Board', fs: `
void main(){
  float cs = uRes.x / floor(30. + uD * 60.);
  vec2 g = gl_FragCoord.xy / cs, id = floor(g), f = fract(g) - .5;
  vec3 c = camL((id + .5) * cs / uRes, cellLod(cs)); float m = obj(c);
  float h = h21(id);
  float d = h < .34 ? abs(f.y) : h < .67 ? abs(f.x) : min(sdSeg(f, vec2(-.5, 0), vec2(0, 0)), sdSeg(f, vec2(0, 0), vec2(0, .5)));
  float w = 1.2 * uRes.x / 1280. / cs;
  float trace = smoothstep(w * 2., w * .6, d);
  float pad = step(.78, h21(id + 4.)) * smoothstep(.06, .02, abs(length(f) - .2));
  float along = h < .34 ? f.x + id.x : h < .67 ? f.y + id.y : f.x + f.y + id.x + id.y;
  float cur = pow(fract(along * .13 - uFlow * .5 + h21(vec2(id.y, id.x) * .13)), 8.);        // corrente correndo na trilha
  vec3 col = uCamCol > .5 ? min(c * 1.6, 1.) : pal(.35 + expo(luma(c), meanL()) * .4);
  vec3 hot = uCamCol > .5 ? min(c * 1.5 + .5, 1.) : pal(.95);
  float edge = smoothstep(.2, .8, length(sobel(vUv, 1.)));
  o = vec4(min((col * max(trace, pad) + hot * trace * cur * (.8 + 2. * uK + uPulse)) * m + col * edge * .8, 1.), 1);
}` },

{ name: 'Target HUD', fs: `
void main(){
  float cs = uRes.x / floor(7. + uD * 14.);
  vec2 g = gl_FragCoord.xy / cs, id = floor(g), f = fract(g);
  float cw = 7. * uRes.x / 1280.;
  vec3 c = camL(vUv, 0.); float l = expo(luma(c), meanL());
  vec3 col = (uCamCol > .5 ? c : pal(l * .7)) * obj(c) * (.85 - .35 * uK);
  vec3 ac = uCamCol > .5 ? vec3(.2, 1, .55) : pal(.9);
  vec3 bc = textureLod(uCam, (id + .5) * cs / uRes, log2(max(cs * uCamW / uRes.x, 1.))).rgb;
  float lock = step(.05, luma(bc) * uExp) * step(h21(id + floor(uSeed) * 7.), .45 + .4 * uK);
  float t = 1.6 * uRes.x / 1280. / cs, pad = .08 + .06 * uPulse;
  vec2 q = min(f - pad, 1. - pad - f);                                                     // cantos da caixa de rastreio
  float corner = step(0., min(q.x, q.y)) * step(min(q.x, q.y), t) * step(max(q.x, q.y), .22);
  vec2 tp = (f - vec2(pad, pad + .02)) * cs / vec2(cw, cw * 1.7);
  float txt = 0.;
  if (tp.x >= 0. && tp.x < 4. && tp.y >= 0. && tp.y < 1.)
    txt = glyph(hexI(floor(h21(id * 3. + floor(tp.x) + floor(uT * 6.) * step(.5, h21(id))) * 16.)), fract(tp), cw);
  float cross = step(.96, h21(id + floor(uSeed) * 7. + 1.)) * step(min(abs(f.x - .5), abs(f.y - .5)), t * .6);
  float line = step(abs(vUv.y - fract(uFlow * .07)) * uRes.y, 1.) * .6;
  o = vec4(min(col + ac * lock * max(max(corner, txt), cross) + ac * line * obj(c), 1.), 1);
}` },

{ name: 'Barcode', fs: `
void main(){
  float rows = floor(3. + uD * 12.), row = floor(vUv.y * rows), fy = fract(vUv.y * rows);
  float bw = uRes.x / (150. + uD * 170.);
  float x = gl_FragCoord.x / bw + floor(uFlow * 12. * (h21(vec2(row, 2.)) - .5));
  float col_ = floor(gl_FragCoord.x / bw);
  vec2 uv = vec2((col_ + .5) * bw / uRes.x, (row + .5) / rows);
  uv.y += (fy - .5) / rows * .85;
  vec3 c = camL(uv, 1.); float m = obj(c), l = expo(luma(c), meanL());
  float th = h21(vec2(floor(x), row));                                                     // largura das barras segue o brilho
  float on = step(th, clamp(luma(c) * uExp, 0., 1.) * (.45 + uK * .15) + .2 + uPulse * .2) * m;
  float gap = step(.06 + .1 * uK, fy);
  vec3 col = uCamCol > .5 ? min(c * 1.6, 1.) : pal(.3 + l * .7);
  o = vec4(col * on * gap, 1);
}` },

{ name: 'Voxels', fs: `
void main(){
  float s = uRes.x / floor(30. + uD * 60.);
  vec2 p = gl_FragCoord.xy, dir = vec2(.7, .7);
  float maxH = s * (1. + 3. * uK) * (1. + uPulse * .6 + uBass * .4);
  vec3 col = vec3(0);
  for (int i = 16; i >= 0; i--) {                                                          // do topo para a base
    float h = float(i) / 16. * maxH;
    vec2 q = p - dir * h, id = floor(q / s), f = fract(q / s);
    vec3 c = camL((id + .5) * s / uRes, cellLod(s));
    float hh = luma(c) * uExp * maxH * obj(c);
    if (hh > 0. && h <= hh) {
      float top = step(hh - maxH / 16. - .5, h);
      float edge = step(.08, f.x) * step(.08, f.y);
      vec3 base = uCamCol > .5 ? c : pal(.25 + expo(luma(c), meanL()) * .7);
      col = base * (top > .5 ? (edge > .5 ? 1.15 : .7) : (f.x < f.y ? .5 : .3));
      break;
    }
  }
  o = vec4(min(col, 1.), 1);
}` },

{ name: 'Point Cloud', fs: `
void main(){
  float n = floor(60. + uD * 100.);
  vec2 asp = vec2(1., uRes.y / uRes.x), cells = vec2(n, floor(n * asp.y));
  float ax = sin(uT * .6) * .09 * (.4 + uK), ay = cos(uT * .45) * .05 * (.4 + uK);          // a nuvem gira de leve
  vec3 col = vec3(0);
  for (int i = 0; i < 6; i++) {
    float z = float(i) / 5. - .5;
    vec2 q = vUv - vec2(ax, ay) * z * 2. * (1. + uPulse * .8);
    vec2 g = q * cells, id = floor(g);
    vec3 c = camL((id + .5) / cells, 1.);
    float l = expo(luma(c), meanL()) * obj(c);
    if (l < .02) continue;
    float layer = floor(clamp(luma(c) * uExp, 0., .999) * 6.);                             // o brilho vira profundidade
    if (layer != float(i)) continue;
    float d = length((fract(g) - .5) * uRes / cells);
    float r = (1.2 + 2.2 * l + uHigh * 2.) * uRes.x / 1280.;
    col = max(col, (uCamCol > .5 ? min(c * 1.5 + .05, 1.) : pal(.2 + l * .8)) * smoothstep(r + 1., r - 1., d));
  }
  o = vec4(col, 1);
}` },

{ name: 'Plasma Fill', fs: `
void main(){
  vec3 c = camL(vUv, 0.); float m = obj(c), l = expo(luma(c), meanL());
  vec2 p = (vUv - .5) * vec2(uRes.x / uRes.y, 1.) * (3. + uD * 9.);
  float t = uFlow * .9;
  float v = sin(p.x + t) + sin(p.y * 1.3 - t * .7) + sin((p.x + p.y) * .7 + t * 1.3) + sin(length(p + vec2(sin(t * .5), cos(t * .4)) * 2.) * 1.7 - t * 2.);
  v = v * .25 + l * (1. - uK) + uPulse * .25;
  vec3 pl = uCamCol > .5 ? .5 + .5 * cos(6.28318 * (v + vec3(0, .33, .67))) : pal(tri(v * .8));
  vec3 col = pl * (.35 + .65 * mix(1., l, .6)) * m;
  float edge = smoothstep(.2, .9, length(sobel(vUv, 1.)));
  o = vec4(min(col + edge * (uCamCol > .5 ? vec3(1) : pal(.95)) * (.35 + uPulse * .5), 1.), 1);
}` },

{ name: 'Nebula Fill', fs: `
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
void main(){
  vec3 c = camL(vUv, 0.); float m = obj(c), l = expo(luma(c), meanL());
  vec2 asp = vec2(uRes.x / uRes.y, 1.), p = (vUv - .5) * asp;
  vec2 q = p * 3. + uT * .08;
  float n = vn(q) * .55 + vn(q * 2.3 - uT * .1) * .3 + vn(q * 5.1 + uT * .15) * .15;
  vec3 neb = uCamCol > .5 ? mix(vec3(.12, .02, .35), vec3(.95, .25, .55), n) + vec3(0, .3, .5) * pow(vn(q * 1.7 + 9.), 2.) : pal(.1 + n * .7);
  float stars = 0.;
  for (int k = 0; k < 3; k++) {                                                            // estrelas voando para fora, só dentro do objeto
    float z = fract(uFlow * .12 + float(k) / 3.);
    vec2 sp = p / (.15 + z * 1.6) * (14. + uD * 24.) + float(k) * 17.;
    vec2 id = floor(sp), f = fract(sp) - .5;
    stars += step(.9, h21(id)) * smoothstep(.22, .0, length(f)) * smoothstep(0., .3, z) * (1. + uPulse * 2.);
  }
  float edge = smoothstep(.2, .9, length(sobel(vUv, 1.)));
  o = vec4(min((neb * (.3 + n) * (.5 + l * .6) + stars) * m + edge * neb * (.6 + uK), 1.), 1);
}` },

{ name: 'Slice Explode', fs: `
void main(){
  float n = floor(6. + uD * 34.);
  float vert = step(1., mod(floor(uSeed), 2.)) * step(.5, uK);                             // alterna entre fatias deitadas e em pé
  float axis = mix(vUv.y, vUv.x, vert), id = floor(axis * n);
  float amp = uK * (.015 + .25 * exp(-uBeatAge * 4.) + uBass * .03);
  float sh = (mod(id, 2.) * 2. - 1.) * amp * (.4 + h21(vec2(id, floor(uSeed))));
  vec2 uv = vUv - (vert > .5 ? vec2(0, sh) : vec2(sh, 0));
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) { o = vec4(0, 0, 0, 1); return; }
  float gap = step(.04 + amp * .6, fract(axis * n));
  vec3 c = camL(uv, 0.); float m = obj(c);
  vec3 col = (uCamCol > .5 ? c : pal(.2 + expo(luma(c), meanL()) * .8)) * m;
  o = vec4(col * gap, 1);
}` },

{ name: 'Mirror Floor', fs: `
void main(){
  float hz = .3;
  vec2 uv; float fade = 1.;
  if (vUv.y >= hz) uv = vec2(vUv.x, (vUv.y - hz) / (1. - hz));
  else {                                                                                   // chão molhado refletindo o objeto
    float d = hz - vUv.y;
    uv = vec2(vUv.x, d / (1. - hz));
    uv.x += sin(d * 140. / (.3 + d * 3.) - uT * 4.) * d * (.02 + .09 * uK) * (1. + uPulse + uBass);
    fade = clamp(1. - d / hz * .8, 0., 1.) * .7;
  }
  vec3 c = camL(uv, vUv.y < hz ? (hz - vUv.y) * 8. * uD : 0.);
  vec3 col = (uCamCol > .5 ? c : pal(.2 + expo(luma(c), meanL()) * .8)) * obj(c) * fade;
  if (vUv.y < hz) {
    float d = hz - vUv.y;
    float gl = step(.985 - uHigh * .02, fract(1.4 / (d + .06) - uFlow * .6)) * .25 * d / hz;
    col += (uCamCol > .5 ? vec3(.25, .55, 1) : pal(.7)) * gl;
  }
  o = vec4(col, 1);
}` },

{ name: 'Laser Web', fs: `
void main(){
  vec3 c = camL(vUv, 0.); float m = obj(c);
  vec3 col = (uCamCol > .5 ? c : pal(.2 + expo(luma(c), meanL()) * .6)) * m * (.75 - .3 * uK);
  vec2 asp = vec2(uRes.x / uRes.y, 1.);
  for (int e = 0; e < 3; e++) {                                                            // três canhões passeando pela tela
    float fe = float(e);
    vec2 src = vec2(.5) + vec2(sin(uT * (.31 + fe * .17) + fe * 2.1), cos(uT * (.23 + fe * .11) + fe * 4.)) * .48;
    vec2 d = (vUv - src) * asp; float len = length(d);
    float n = 20. + floor(uD * 70.);
    float a = atan(d.y, d.x) / 6.28318 * n + uT * (.6 + fe * .3);
    float ray = floor(a), fr = abs(fract(a) - .5) * len * 6.28318 / n * uRes.y;
    float beam_ = smoothstep(2.2 * uRes.x / 1280., 0., fr) * step(.6 - uPulse * .25, h21(vec2(ray, fe + floor(uT * 5.))));
    float hit = 0.;
    for (int k = 1; k <= 8; k++) hit = max(hit, obj(textureLod(uCam, mix(vUv, src, float(k) / 9.), 3.).rgb));   // o raio nasce no objeto
    vec3 lc = uCamCol > .5 ? .55 + .45 * cos(fe * 2.1 + vec3(0, 2.1, 4.2)) : pal(.4 + fe * .25);
    col += lc * beam_ * hit * (1. - m * .6) * (.45 + .55 * uK);
  }
  o = vec4(min(col, 1.), 1);
}` },

{ name: 'Bubbles', fs: `
void main(){
  float cs = uRes.x / floor(20. + uD * 55.);
  vec2 g = gl_FragCoord.xy / cs;
  vec3 col = vec3(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 a = floor(g) + vec2(x, y); float h = h21(a);
    vec2 p = a + .5 + .3 * vec2(sin(uT * (1. + h) + h * 6.28), cos(uT * .8 + h21(a + 3.) * 6.28));
    vec3 ca = textureLod(uCam, p * cs / uRes, cellLod(cs)).rgb; float m = obj(ca);
    if (m < .05) continue;
    float l = expo(luma(ca), meanL());
    float r = (.25 + l * .55 + h * .15) * m * (1. + uPulse * uK * .6 + uBass * .25);
    float d = length(g - p);
    float disc = smoothstep(r + 1.5 / cs, r - 1.5 / cs, d);
    float rim = smoothstep(.45, 1., d / r) * disc;
    float spec = smoothstep(r * .3, 0., length(g - p - vec2(-.3, .35) * r));
    vec3 tint = uCamCol > .5 ? min(ca * 1.5, 1.) : pal(.3 + l * .65);
    col = col * (1. - disc * .35) + tint * (rim * .9 + disc * (.3 - .2 * uK)) + spec * disc * .6;
  }
  o = vec4(min(col, 1.), 1);
}` },

{ name: 'EQ Fill', fs: `
void main(){
  float cols = floor(16. + uD * 64.), col_ = floor(vUv.x * cols), rows = floor(cols * uRes.y / uRes.x);
  float row = floor(vUv.y * rows);
  vec2 uv = (vec2(col_, row) + .5) / vec2(cols, rows);
  vec3 c = camL(uv, cellLod(uRes.x / cols)); float m = step(.5, obj(c));
  float band = col_ / cols;
  float a = band < .33 ? uBass : band < .66 ? uMid : uHigh;
  float lv = clamp(.2 + a * (.7 + uK * .6) + .25 * sin(uT * (2. + h21(vec2(col_, 1.)) * 4.) + col_) + uPulse * .3, .05, 1.);
  float h = row / rows;
  float lit = step(h, lv);                                                                 // barras sobem dentro do objeto
  float peak = step(abs(h - min(lv + .12, .97)), .5 / rows);
  vec2 f = fract(vUv * vec2(cols, rows));
  float led = step(.1, f.x) * step(f.x, .9) * step(.15, f.y) * step(f.y, .85);
  vec3 tint = uCamCol > .5 ? min(c * 1.6, 1.) : pal(.2 + h * .75);
  o = vec4((tint * (lit + (1. - lit) * .12) + peak * vec3(1)) * led * m, 1);
}` },
{ name: 'Blob Tracker', fs: HUD_GLSL + `
void main(){
  vec2 P = gl_FragCoord.xy; float s = uRes.x / 1280.;
  vec3 c = camL(vUv, 0.);
  vec3 col = (uCamCol > .5 ? c : pal(expo(luma(c), meanL()) * .7)) * obj(c) * (.8 - .3 * uK);
  vec3 ac = uCamCol > .5 ? vec3(1) : pal(.95);
  float n = floor(3. + uD * 3.), hud = 0., box = 0.;
  vec4 prev = vec4(0), first = vec4(0);
  for (float i = 0.; i < 6.; i++) {
    if (i >= n) break;
    float gx = i < 3. ? i : 5. - i, gy = i < 3. ? 1. : 0.;
    vec2 lo = vec2(gx / 3., gy * .5) + .03;
    vec4 a = anchor(i, lo, lo + vec2(.27, .44)); if (a.z < .5) continue;
    vec2 p = a.xy * uRes, d = abs(P - p);
    float hs = (9. + 26. * a.w + 8. * uPulse) * s;
    box = max(box, ln(abs(max(d.x, d.y) - hs), .8 * s));
    box = max(box, ln(length(P - p), 2.5 * s));
    hud = max(hud, num(P - p - vec2(hs + 5. * s, 2. * s), 10. * s, a.x * 999., 3.));
    hud = max(hud, num(P - p - vec2(hs + 5. * s, -19. * s), 10. * s, a.y * 999., 3.));
    if (prev.z > .5) hud = max(hud, ln(sdSeg(P, prev.xy * uRes, p), .5 * s) * .7);
    if (first.z < .5) first = a;
    prev = a;
  }
  if (prev.z > .5) hud = max(hud, ln(sdSeg(P, prev.xy * uRes, first.xy * uRes), .5 * s) * .4);
  o = vec4(min(mix(col, ac, max(box, hud)), 1.), 1);
}` },

{ name: 'Reticle Lock', fs: HUD_GLSL + `
void main(){
  vec2 P = gl_FragCoord.xy; float s = uRes.x / 1280.;
  vec3 c = camL(vUv, 0.);
  vec3 col = (uCamCol > .5 ? c : pal(expo(luma(c), meanL()) * .7)) * obj(c) * (.85 - .3 * uK);
  float n = floor(2. + uD * 2.9);
  for (float i = 0.; i < 4.; i++) {
    if (i >= n) break;
    float x0 = .05 + .9 * i / n;
    vec4 a = anchor(i + 11., vec2(x0, .1), vec2(x0 + .9 / n, .9)); if (a.z < .5) continue;
    vec2 d = P - a.xy * uRes; float r = length(d);
    float R = (45. + 90. * a.w) * s * (1. + exp(-uBeatAge * 5.) * .5 * uK + uBass * .08);
    float an = atan(d.y, d.x) / 6.28318;
    vec3 ac = uCamCol > .5 ? (mod(i, 2.) < .5 ? vec3(1, .22, .18) : vec3(.2, 1, .75)) : pal(mod(i, 2.) < .5 ? .9 : .65);
    float m = ln(abs(r - R), 1.3 * s) * step(.45, fract(an * 3. + uT * .35 * (mod(i, 2.) * 2. - 1.)));   // anel girando
    m = max(m, ln(abs(r - R * .72), .6 * s) * step(.5, fract(an * 36. - uT)));
    float ax = min(abs(d.x), abs(d.y));
    m = max(m, ln(ax, .8 * s) * step(R * .85, r) * step(r, R * 1.3));                       // marcas N S L O
    m = max(m, ln(ax, .5 * s) * step(r, R * .2));
    float pct = 60. + floor(a.w * 39.);
    m = max(m, num(d - vec2(R * .8, R * .8), 13. * s, pct, 2.));
    m = max(m, ln(sdSeg(d, vec2(R * .71), vec2(R * .8)), .6 * s));
    col = mix(col, ac, clamp(m, 0., 1.));
  }
  o = vec4(col, 1);
}` },

{ name: 'Zoom Inspector', fs: HUD_GLSL + `
void main(){
  vec2 P = gl_FragCoord.xy; float s = uRes.x / 1280.;
  vec3 c = camL(vUv, 0.);
  vec3 col = (uCamCol > .5 ? c : pal(expo(luma(c), meanL()) * .7)) * obj(c) * .7;
  vec3 ac = uCamCol > .5 ? vec3(.3, .85, 1) : pal(.9);
  vec2 sz = vec2(.2, .26) * (.8 + uD * .35);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec4 a = anchor(fi + 23., vec2(.04 + fi * .31, .08), vec2(.34 + fi * .31, .92)); if (a.z < .5) continue;
    vec2 pc = i == 0 ? vec2(.03, .97 - sz.y) : i == 1 ? vec2(.5 - sz.x * .5, .03) : vec2(.97 - sz.x, .97 - sz.y);
    vec2 src = sz / (1.15 + uK * 1.6);                                                        // área ampliada
    vec2 d = abs(P - a.xy * uRes) - src * uRes * .5;
    col = mix(col, ac, ln(abs(max(d.x, d.y)), .8 * s));
    vec2 from = a.xy * uRes, to = (pc + sz * .5) * uRes;
    vec2 e = abs(P - to) - sz * uRes * .5;
    float outside = step(0., max(d.x, d.y)) * step(0., max(e.x, e.y));
    col = mix(col, ac, ln(sdSeg(P, from, to), .5 * s) * outside * .8);
    vec2 q = (vUv - pc) / sz;
    if (q.x >= 0. && q.x <= 1. && q.y >= 0. && q.y <= 1.) {
      vec3 z = camL(a.xy + (q - .5) * src, 0.);
      col = (uCamCol > .5 ? z : pal(expo(luma(z), meanL()))) * obj(z) * (mod(P.y, 3. * s) < s ? .7 : 1.15);
      col = mix(col, ac, ln(min(abs(q.x - .5) * sz.x * uRes.x, abs(q.y - .5) * sz.y * uRes.y), .4 * s) * step(.32, max(abs(q.x - .5), abs(q.y - .5))));
    }
    col = mix(col, ac, ln(abs(max(e.x, e.y)), 1. * s));
    col = mix(col, ac, num(P - pc * uRes - vec2(6. * s, 5. * s), 9. * s, fi * 100. + floor(a.w * 99.), 3.));
  }
  o = vec4(min(col, 1.), 1);
}` },

{ name: 'Scan Metrics', fs: HUD_GLSL + `
void main(){
  vec2 P = gl_FragCoord.xy; float s = uRes.x / 1280.;
  vec3 c = camL(vUv, 0.);
  float edge = smoothstep(.15, .7, length(sobel(vUv, 1.)));
  vec3 ac = uCamCol > .5 ? vec3(1, .75, .15) : pal(.9);
  vec3 col = (uCamCol > .5 ? c : pal(expo(luma(c), meanL()) * .7)) * obj(c) * (.7 - .45 * uK) + (uCamCol > .5 ? min(c * 1.8 + .25, 1.) : pal(.65)) * edge;
  float bw = (6. + (1. - uD) * 14.) * s;
  float hx = 0., hy = 0., bx = (floor(P.x / bw) + .5) * bw / uRes.x, by = (floor(P.y / bw) + .5) * bw / uRes.y;
  for (int k = 0; k < 20; k++) {                                                            // perfil do objeto por coluna e por linha
    float t = (float(k) + .5) / 20.;
    hx += obj(textureLod(uCam, vec2(bx, t), 3.).rgb);
    hy += obj(textureLod(uCam, vec2(t, by), 3.).rgb);
  }
  hx /= 20.; hy /= 20.;
  float gx = step(1.5 * s, mod(P.x, bw)), gy = step(1.5 * s, mod(P.y, bw));
  float hist = max(step(P.y, hx * uRes.y * (.2 + uPulse * .06)) * gx, step(P.x, hy * uRes.x * (.11 + uPulse * .03)) * gy);
  col = mix(col, ac, hist * .75);
  float minor = 16. * s, tick = step(mod(P.x, minor), 1.2 * s) * step(uRes.y - P.y, (mod(P.x, minor * 5.) < minor ? 14. : 7.) * s);
  tick = max(tick, step(mod(P.y, minor), 1.2 * s) * step(uRes.x - P.x, (mod(P.y, minor * 5.) < minor ? 14. : 7.) * s));
  vec2 cur = vec2(.5 + sin(uT * .43) * .34, .5 + cos(uT * .31) * .3) * uRes;                // cursor medindo
  float cross = max(ln(abs(P.x - cur.x), .5 * s), ln(abs(P.y - cur.y), .5 * s)) * step(.5, fract((P.x + P.y) / (10. * s)));
  float txt = max(num(P - cur - vec2(8. * s, 8. * s), 10. * s, cur.x / uRes.x * 999., 3.),
                  num(P - cur - vec2(8. * s, -24. * s), 10. * s, cur.y / uRes.y * 999., 3.));
  col = mix(col, ac, max(max(tick * .8, cross * .7), txt));
  o = vec4(min(col, 1.), 1);
}` },

{ name: 'Mesh Lock', fs: HUD_GLSL + `
vec2 vert(vec2 id, float cs){   // vértice da malha (grade triangular) com leve tremor
  vec2 p = vec2(id.x + mod(id.y, 2.) * .5, id.y * .866);
  return (p + (vec2(h21(id), h21(id + 9.)) - .5) * .3 + .04 * vec2(sin(uT * 3. + h21(id) * 6.), cos(uT * 2.6 + id.x))) * cs;
}
void main(){
  vec2 P = gl_FragCoord.xy; float s = uRes.x / 1280.;
  float cs = uRes.x / floor(18. + uD * 40.);
  float row = floor(P.y / (cs * .866)), column = floor(P.x / cs - mod(row, 2.) * .5);
  float wire = 0., dots = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 id = vec2(column + float(x), row + float(y));
    vec2 a = vert(id, cs);
    if (obj(textureLod(uCam, a / uRes, 2.).rgb) < .5) continue;
    dots = max(dots, ln(length(P - a), (1.8 + 2.5 * uPulse * uK) * s));
    float sh = mod(id.y, 2.);
    for (int k = 0; k < 3; k++) {
      vec2 nb = id + (k == 0 ? vec2(1, 0) : k == 1 ? vec2(sh, 1) : vec2(sh - 1., 1));
      vec2 b = vert(nb, cs);
      if (obj(textureLod(uCam, b / uRes, 2.).rgb) < .5) continue;
      wire = max(wire, ln(sdSeg(P, a, b), .5 * s));
    }
  }
  vec3 c = camL(vUv, 0.); float m = obj(c);
  float scanY = fract(uFlow * .09), band = exp(-abs(vUv.y - scanY) * 22.);
  vec3 ac = uCamCol > .5 ? vec3(.35, 1, .9) : pal(.85);
  vec3 col = (uCamCol > .5 ? c : pal(expo(luma(c), meanL()) * .6)) * m * (.6 - .35 * uK + band * .5);
  col += ac * (wire * (.45 + band * 1.2 + uPulse * .4) + dots);
  col += ac * ln(abs(P.y - scanY * uRes.y), 1. * s) * .8;
  vec4 t = anchor(41., vec2(.15), vec2(.85));                                                                     // moldura no alvo principal
  if (t.z > .5) {
    vec2 q = abs(P - t.xy * uRes); float hs = (40. + 110. * t.w) * s;
    float br = ln(abs(max(q.x, q.y) - hs), 1.2 * s) * step(hs * .6, min(q.x, q.y));
    br = max(br, num(P - t.xy * uRes - vec2(-hs, hs + 4. * s), 10. * s, 1000. + floor(t.x * 999.) + floor(uT * 8.), 4.));
    col = mix(col, ac, br);
  }
  o = vec4(min(col, 1.), 1);
}` },
{ name: 'Brick Handheld', fs: `
void main(){
  float px = uRes.x / floor(56. + uD * 100.);
  vec2 cell = floor(gl_FragCoord.xy / px), f = fract(gl_FragCoord.xy / px) - .5;
  vec3 c = camL((cell + .5) * px / uRes, cellLod(px));
  float m = step(.5, obj(c));
  float l = clamp(pow(luma(c) * uExp, .8) * 1.1 * (1. + uPulse * .5 * uK), 0., 1.);
  vec2 b = mod(cell, 2.);
  float th = (b.x * 2. + b.y * 3. - b.x * b.y * 4.) / 4. * .6 + .12;
  float d = max(abs(f.x), abs(f.y));
  float brick = max(step(d, .43) * step(.3, d), step(d, .18));                             // moldura + miolo, como no brick game
  vec3 ink = uCamCol > .5 ? vec3(.66, .78, .58) : pal(.35 + l * .55);
  o = vec4(ink * brick * m * mix(.16, 1., step(th, l)), 1);                                // segmento apagado fica como "fantasma"
}` },

{ name: 'Virtual Red', fs: `
float tone(vec2 cell, float px){
  vec3 c = camL((cell + .5) * px / uRes, cellLod(px));
  vec2 b = mod(cell, 2.);
  float d = (b.x * 2. + b.y * 3. - b.x * b.y * 4.) / 4.;
  float l = clamp(pow(luma(c) * uExp, .85) * 1.1, 0., 1.) * obj(c);
  return clamp(floor(l * 2.6 + d * .9 + .2 * obj(c)), 0., 3.) / 3.;
}
void main(){
  float px = uRes.x / floor(150. + uD * 230.);
  vec2 cell = floor(gl_FragCoord.xy / px), f = fract(gl_FragCoord.xy / px);
  float shift = floor(2. + uK * 6. + uPulse * uK * 10.);
  float front = tone(cell, px), back = tone(cell + vec2(shift, 0), px) * .34;              // segunda camada ao fundo: sensação de 3D
  float l = front > 0. ? front : back;
  vec3 col = uCamCol > .5 ? vec3(1, .07, .04) * l : pal(l) * step(.01, l);
  o = vec4(col * step(.22, f.y) * (1. + uPulse * .25), 1);                                 // linhas do visor
}` },

{ name: 'VFD Display', fs: `
void main(){
  float px = uRes.x / floor(90. + uD * 150.);
  vec2 cell = floor(gl_FragCoord.xy / px), f = fract(gl_FragCoord.xy / px) - .5;
  vec3 c = camL((cell + .5) * px / uRes, cellLod(px));
  float l = clamp(pow(luma(c) * uExp, .9) * 1.15 * (1. + uPulse * .35 * uK), 0., 1.) * obj(c);
  float lv = floor(l * 3. + .65 * obj(c)) / 3.;
  float dotm = smoothstep(.46, .34, max(abs(f.x), abs(f.y * 1.15)));
  vec3 teal = uCamCol > .5 ? vec3(.3, 1, .85) : pal(.55), hot = uCamCol > .5 ? vec3(1, .55, .15) : pal(.92);
  vec3 ink = mix(teal, hot, step(.99, lv));                                                // os picos acendem em outra cor
  vec3 g = textureLod(uCam, vUv, 4.).rgb;
  float glow = clamp(luma(g) * uExp, 0., 1.) * obj(g) * (.12 + .3 * uK);                   // brilho do tubo em volta
  float wire = 1. - .35 * step(mod(gl_FragCoord.x + gl_FragCoord.y, 7. * uRes.x / 1280.), 1.);
  o = vec4(min((ink * lv * dotm + teal * glow) * wire, 1.), 1);
}` },

{ name: 'Plasma Panel', fb: true, fs: `
void main(){
  float px = uRes.x / floor(100. + uD * 160.);
  vec2 cell = floor(gl_FragCoord.xy / px), f = fract(gl_FragCoord.xy / px) - .5;
  vec3 c = camL((cell + .5) * px / uRes, cellLod(px));
  float l = clamp(pow(luma(c) * uExp, .9) * 1.15 * (1. + uPulse * .3 * uK), 0., 1.) * obj(c);
  float lv = floor(l * 6. + .9 * obj(c)) / 6.;
  float d = length(f);
  float dotm = smoothstep(.5, .28, d) + smoothstep(.75, .2, d) * .25 * lv;                 // gás aceso, com halo
  vec3 ink = uCamCol > .5 ? mix(vec3(1, .28, .0), vec3(1, .72, .25), lv * lv) : pal(.3 + lv * .65);
  vec3 cur = min(ink * lv * dotm, 1.);
  vec3 prev = max(texture(uPrev, vUv).rgb * (.45 + .42 * uK) - 2. / 255., 0.);             // persistência da tela
  o = vec4(max(cur, prev), 1);
}` },

{ name: 'Color Handheld', fs: `
void main(){
  float px = uRes.x / floor(90. + uD * 150.);
  vec2 cell = floor(gl_FragCoord.xy / px), f = fract(gl_FragCoord.xy / px);
  vec3 c = camL((cell + .5) * px / uRes, cellLod(px));
  vec2 b = mod(cell, 2.);
  float d = (b.x * 2. + b.y * 3. - b.x * b.y * 4.) / 4. - .375;
  float m = obj(c);
  vec3 v = uCamCol > .5 ? clamp(c * uExp * 1.15, 0., 1.) : pal(expo(luma(c), meanL()));
  v = clamp(floor(v * 4. + .5 + d) / 4. * (1. + uPulse * .3 * uK), 0., 1.) * m;            // poucas cores, como num portátil colorido
  float third = floor(f.x * 3.);
  vec3 sub = third < .5 ? vec3(1, .2, .2) : third < 1.5 ? vec3(.2, 1, .2) : vec3(.25, .25, 1);
  vec3 stripes = mix(vec3(1), sub * 1.7, .25 + .6 * uK);                                   // subpixels RGB do LCD
  float grid = step(.1, f.x) * step(.12, f.y);
  o = vec4(min(v * stripes * grid, 1.), 1);
}` },

/* --- traço fino, piscando na batida --- */
{ name: 'Fine Sketch', fs: `
void main(){
  float lod = mix(1.5, .3, uD), gain = (1.5 + uK * 3.) * (1. + uPulse * .8), fr = floor(uT * 8.);
  vec3 col = vec3(0);
  for (int i = 0; i < 3; i++) {                                                       // três passadas tremidas de caneta fina
    float s = float(i) + fr * 3.;
    vec2 j = (vec2(h21(vec2(s, 1.3)), h21(vec2(s, 7.1))) - .5) * (.004 + .012 * uK);
    vec2 w = vec2(sin(vUv.y * 40. + s * 3.), cos(vUv.x * 35. + s * 2.)) * .002;
    col += (uCamCol > .5 ? min(camL(vUv, lod) * 1.6, 1.) : pal(.35 + .25 * float(i))) * fio(vUv + j + w, lod, .55, gain);
  }
  o = vec4(min(col * flashBeat(), 1.), 1);
}` },

{ name: 'Fine Neon', fs: `
void main(){
  float lod = mix(1.5, .3, uD), gain = (1.5 + uK * 3.) * (1. + uPulse * .8);
  vec2 g = sobel(vUv, lod);
  vec3 tint = uCamCol > .5 ? min(camL(vUv, lod) * 1.6, 1.) : pal(.3 + .7 * tri(atan(g.y, g.x) / 6.2832 + uFlow * .004));
  float line = fio(vUv, lod, .6, gain), halo = clamp(length(sobel(vUv, lod + 2.)) * gain * .25, 0., 1.);
  o = vec4(min((tint * (line + halo * halo * .15) + line * .2) * flashBeat(), 1.), 1);
}` },

{ name: 'Fine Echo', fb: true, fs: `
void main(){
  float lod = mix(1.5, .3, uD), gain = (1.5 + uK * 3.) * (1. + uPulse * .8);
  vec3 tint = uCamCol > .5 ? min(camL(vUv, lod) * 1.6, 1.) : pal(.35 + .65 * tri(uFlow * .006));
  float z = 1. - (.006 + .025 * uK * (.3 + uBass + uPulse));                          // cópias finas se afastando do centro
  vec3 prev = max(texture(uPrev, (vUv - .5) * z + .5).rgb * (.8 + .1 * uK) - 2. / 255., 0.);
  o = vec4(max(prev, min(tint * fio(vUv, lod, .55, gain) * flashBeat(), 1.)), 1);
}` },

{ name: 'Fine Chroma', fs: `
void main(){
  float lod = mix(1.5, .3, uD), gain = (1.5 + uK * 3.) * (1. + uPulse * .8);
  float a = uT * .7, sp = .002 + uK * (.004 * uBass + .014 * exp(-uBeatAge * 5.));    // as três cores se abrem na batida
  vec2 sh = vec2(cos(a), sin(a)) * sp;
  float r = fio(vUv + sh, lod, .6, gain), gr = fio(vUv, lod, .6, gain), b = fio(vUv - sh, lod, .6, gain);
  vec3 col = uCamCol > .5 ? vec3(r, gr, b) : pal(.95) * r + pal(.65) * gr + pal(.4) * b;
  o = vec4(min(col * flashBeat(), 1.), 1);
}` },

{ name: 'Fine Scribble', fs: `
void main(){
  float lod = mix(1.8, .6, uD), gain = (1.5 + uK * 3.) * (1. + uPulse * .8), sd = floor(uSeed);
  float amp = (.002 + .02 * uK * exp(-uBeatAge * 4.)) + .002;                          // o rabisco embaralha na batida e assenta
  vec3 col = vec3(0);
  for (int i = 0; i < 2; i++) {
    float s = sd * 1.7 + float(i) * 4.3;
    vec2 w = vec2(sin(vUv.y * (23. + 9. * float(i)) + s + uT * 2.), cos(vUv.x * (31. - 7. * float(i)) + s * 1.3 - uT * 1.6)) * amp;
    col += (uCamCol > .5 ? min(camL(vUv, lod) * 1.6, 1.) : pal(.55 + .4 * float(i))) * fio(vUv + w, lod, .55, gain);
  }
  o = vec4(min(col * flashBeat(), 1.), 1);
}` },

{ name: 'Fine Hatch', fs: `
float stroke(vec2 p, float a, float sp){ float v = dot(p, vec2(cos(a), sin(a))) / sp; return smoothstep(1.2, .2, abs(fract(v) - .5) * sp); }
void main(){
  float lod = mix(1.5, .3, uD), gain = (1.5 + uK * 3.) * (1. + uPulse * .8);
  float l = expo(luma(camL(vUv, 1.5)), meanL()), sp = mix(15., 7., uD), fr = floor(uT * 8.);
  vec2 p = vUv * uRes * 1280. / uRes.x;                                              // pixels na escala de 1280: igual na prévia e no projetor
  p += vec2(sin(p.y * .045 + fr * 2.1), cos(p.x * .05 + fr * 1.7)) * (1.2 + 3. * uK * exp(-uBeatAge * 5.));   // mão tremida
  float h = stroke(p, .78, sp) * smoothstep(.18, .3, l);                              // quanto mais claro, mais camadas de hachura
  h = max(h, stroke(p, 2.36, sp) * smoothstep(.45, .58, l));
  h = max(h, stroke(p, 1.57, sp * .8) * smoothstep(.72, .85, l));
  vec3 tint = uCamCol > .5 ? min(camL(vUv, lod) * 1.6, 1.) : pal(.35 + .65 * l);
  o = vec4(min(tint * max(fio(vUv, lod, .6, gain), h * .7) * flashBeat(), 1.), 1);
}` },

{ name: 'Fine Contour', fs: `
float soft(vec2 uv, float lod){                                                    // imagem bem suavizada: cada forma vira um "morro"
  vec2 px = exp2(lod) / vec2(textureSize(uCam, 0)) * .8; float s = 0.;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) s += (3. - abs(float(x))) * (3. - abs(float(y))) * luma(textureLod(uCam, uv + vec2(x, y) * px, lod).rgb);
  return s / 81.;
}
void main(){
  float n = mix(5., 13., uD);
  float l = expo(soft(vUv, mix(4.2, 2.8, uD)), meanL()), v = l * n - uFlow * .12, w = fwidth(v);   // curvas de nível em volta das formas, escorrendo
  float px = abs(fract(v) - .5) / max(w, 1e-4), hw = 1.1 * uRes.x / 1280.;
  float line = smoothstep(hw + .6, hw - .5, px) * smoothstep(.0008, .004, w) * step(w, .5) * smoothstep(.015, .06, l);
  vec3 tint = uCamCol > .5 ? min(camL(vUv, 3.) * 2.2, 1.) : pal(.3 + .7 * tri(floor(v) / n + uFlow * .003));
  o = vec4(min(tint * line * flashBeat() * 1.15, 1.), 1);
}` },

{ name: 'Fine Pencil', fs: `
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
void main(){
  float lod = mix(1.5, .3, uD), gain = (1.5 + uK * 3.) * (1. + uPulse * .8);
  float fr = mod(floor(uT * 7.), 97.), amp = .006 + .018 * uK * exp(-uBeatAge * 4.);   // o desenho é "refeito" 7 vezes por segundo
  vec2 q = vUv * vec2(uRes.x / uRes.y, 1.) * 14.;
  vec2 w1 = vec2(vn(q + fr * 3.1), vn(q + fr * 5.7 + 9.)) - .5, w2 = vec2(vn(q * 2.3 + fr * 7.3), vn(q * 2.3 + fr * 2.9 + 4.)) - .5;
  float main_ = fio(vUv + w1 * amp, lod, .6, gain), ghost = fio(vUv + w2 * amp * 2.5, lod + .7, .5, gain);
  vec3 tint = uCamCol > .5 ? min(camL(vUv, lod) * 1.6, 1.) : pal(.9);
  float grain = .7 + .3 * h21(gl_FragCoord.xy + fr);                                  // grão do grafite
  o = vec4(min(tint * max(main_, ghost * .45) * grain * flashBeat() * 1.15, 1.), 1);
}` },

{ name: 'Fine Stitch', fs: `
void main(){
  float lod = mix(1.5, .3, uD), gain = (1.5 + uK * 3.) * (1. + uPulse * .8);
  float line = fio(vUv, lod, .9, gain);
  vec2 g = sobel(vUv, lod);
  float a = floor(atan(g.y, g.x) / 6.2832 * 8. + .5) / 8. * 6.2832;                  // direção do traço em 8 passos: os pontos ficam alinhados
  vec2 p = vUv * uRes * 1280. / uRes.x;
  float t = dot(p, vec2(-sin(a), cos(a))) / mix(24., 11., uD) - uFlow * .35;          // costura andando pelo contorno
  float dash = smoothstep(.62, .5, abs(fract(t) - .5) * 2.);
  vec3 tint = uCamCol > .5 ? min(camL(vUv, lod) * 1.6, 1.) : pal(.35 + .65 * tri(a / 6.2832 + uFlow * .004));
  o = vec4(min(tint * line * mix(.12, 1., dash) * flashBeat() * 1.2, 1.), 1);
}` },

{ name: 'Fine Engrave', fs: `
void main(){
  float lod = mix(1.5, .3, uD), gain = (1.5 + uK * 3.) * (1. + uPulse * .8);
  float l = expo(luma(camL(vUv, 2.5)), meanL()), sp = mix(16., 8., uD);
  vec2 p = vUv * uRes * 1280. / uRes.x;
  float v = (p.y - l * (18. + 34. * uK * (.4 + uBass + exp(-uBeatAge * 5.)))) / sp;  // linhas de gravura que sobem onde há luz
  float h = smoothstep(1.2, .2, abs(fract(v) - .5) * sp) * smoothstep(.1, .3, l);
  vec3 tint = uCamCol > .5 ? min(camL(vUv, lod) * 1.6, 1.) : pal(.3 + .7 * l);
  o = vec4(min(tint * max(h * .85, fio(vUv, lod, .5, gain) * .6) * flashBeat(), 1.), 1);
}` },

{ name: 'Fine Depth', fs: `
void main(){
  float lod = mix(1.5, .3, uD), gain = (1.5 + uK * 3.) * (1. + uPulse * .8);
  float a = uT * .5, sp = .004 + .009 * uK * (uBass + exp(-uBeatAge * 5.));
  vec2 dir = vec2(cos(a), sin(a)) * sp;
  vec3 col = vec3(0);
  for (int i = 0; i < 5; i++) {                                                       // cópias do desenho em profundidade
    float k = float(i);
    vec3 tint = uCamCol > .5 ? min(camL(vUv - dir * k, lod) * 1.6, 1.) : pal(.95 - .14 * k);
    col = max(col, tint * fio(vUv - dir * k, lod, .5, gain) * (1. - .17 * k));
  }
  o = vec4(min(col * flashBeat(), 1.), 1);
}` },

/* --- telas: LCD, pixel e pixel com brilho (o preto continua preto) --- */
{ name: 'Pixel Glow', fs: PIX_GLSL + `
void main(){
  float px = uRes.x / floor(44. + uD * 100.);
  vec2 g = gl_FragCoord.xy / px, cell = floor(g), f = g - cell - .5;
  float l = tone(cell, px, 4.), d = max(abs(f.x), abs(f.y));
  vec3 col = ink(cell, px, l) * l * smoothstep(.44, .36, d) * (1. + .5 * smoothstep(.3, 0., d));   // pixel com miolo mais claro
  o = vec4(min(col + halo(g, px, 3.2 - 1.4 * uPulse * uK) * (.4 + 1.1 * uK) * (1. + uPulse), 1.), 1);
}` },

{ name: 'Pixel Neon', fs: PIX_GLSL + `
float edge(vec2 cell, float px){                                                            // 1 nos pixels do contorno do objeto
  vec2 uv = (cell + .5) * px / uRes, e = px / uRes; float n = cellLod(px);
  float c = step(.5, obj(camL(uv, n))), s = 0.;
  if (c < .5) return 0.;
  for (int i = 0; i < 4; i++) { vec2 q = i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1); s += step(.5, obj(camL(uv + q * e, n))); }
  if (s < 3.5) return 1.;
  return step(1.1 - .45 * uK, length(sobel(uv, n)));                                       // e os contornos fortes de dentro
}
void main(){
  float px = uRes.x / floor(70. + uD * 130.);
  vec2 g = gl_FragCoord.xy / px, cell = floor(g), f = g - cell - .5;
  vec3 col = vec3(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 q = cell + vec2(x, y), r = g - q - .5; float e = edge(q, px); if (e < .5) continue;
    vec3 tint = uCamCol > .5 ? min(camL((q + .5) * px / uRes, 2.) * 1.7, 1.) : pal(.3 + .7 * tri((q.x + q.y) * .012 + uFlow * .004));
    float core = x == 0 && y == 0 ? step(max(abs(f.x), abs(f.y)), .42) : 0.;
    col += tint * (core + exp(-dot(r, r) * .9) * max(0., 1. - dot(r, r) / 2.25) * (.2 + .5 * uK) * (.6 + uPulse));
  }
  o = vec4(min(col * (.85 + .5 * uPulse), 1.), 1);
}` },

{ name: 'Pixel Trails', fb: true, fs: PIX_GLSL + `
void main(){
  float px = uRes.x / floor(60. + uD * 120.);
  vec2 g = gl_FragCoord.xy / px, cell = floor(g), f = g - cell - .5;
  float l = tone(cell, px, 4.), m = step(max(abs(f.x), abs(f.y)), .42);
  vec2 up = vec2(floor(sin(uT * .7) * 1.5 + .5), 1.) * step(h21(cell + floor(uT * 24.)), .35 + .4 * uK);   // o rastro anda de pixel em pixel
  vec3 prev = texture(uPrev, (gl_FragCoord.xy - up * px) / uRes).rgb;
  prev = max(prev * (.8 + .15 * uK) - 3. / 255., 0.);
  vec3 cur = min(ink(cell, px, l) * l * (1. + uPulse * .4 * uK), 1.) * m;
  o = vec4(max(cur, l > 0. ? prev * .3 : prev * m), 1);
}` },

{ name: 'Pixel Burst', fs: PIX_GLSL + `
void main(){
  float px = uRes.x / floor(60. + uD * 110.);
  vec2 g = gl_FragCoord.xy / px, mid = uRes / px * .5;
  float hit = exp(-uBeatAge * 3.5) * uK;
  vec3 col = vec3(0);
  for (int i = 0; i < 5; i++) {                                                             // camadas de pixels que se soltam do centro a cada batida
    float k = float(i), z = 1. + hit * k * .16;
    vec2 p = (g - mid) / z + mid, cell = floor(p), f = p - cell - .5;
    float keep = i == 0 ? 1. : step(h21(cell + floor(uSeed) + k * 17.), .42 - k * .06) * step(.02, hit);
    float l = tone(cell, px, 4.) * keep, s = .44 - .06 * k * min(1., hit * 2.);
    col = max(col, ink(cell, px, l) * l * step(max(abs(f.x), abs(f.y)), s) * (1. - k * .14));
  }
  o = vec4(min(col * (1. + uPulse * .4) + halo(g, px, 2.4) * (.12 + .25 * uK), 1.), 1);
}` },

{ name: 'Dot Glow', fs: PIX_GLSL + `
void main(){
  float px = uRes.x / floor(50. + uD * 100.);
  vec2 g = gl_FragCoord.xy / px, cell = floor(g), f = g - cell - .5;
  float l = tone(cell, px, 5.), r = length(f), aa = 1.2 / px;
  float dotm = smoothstep(.42 + aa, .42 - aa, r), hot = smoothstep(.34, 0., r);
  vec3 c = ink(cell, px, l);
  vec3 col = mix(c, vec3(1), hot * .45 * l) * l * dotm;                                     // LED redondo, quase branco no meio
  float ghost = dotm * .07 * smoothstep(.02, .2, obj(camL(vUv, 5.)));                       // LEDs apagados perto do objeto
  o = vec4(min(col + pal(.5) * ghost + halo(g, px, 2.6 - uPulse * uK) * (.2 + .55 * uK) * (1. + uPulse * .8), 1.), 1);
}` },

{ name: 'LCD Macro', fs: PIX_GLSL + `
void main(){
  float px = uRes.x / floor(26. + uD * 60.);                                                // tela vista de muito perto
  vec2 g = gl_FragCoord.xy / px, cell = floor(g), f = g - cell;
  vec3 c = camL((cell + .5) * px / uRes, cellLod(px)); float m = obj(c), l = tone(cell, px, 8.);
  vec3 v = (uCamCol > .5 ? min(c * uExp * 1.4, 1.) : pal(.2 + .75 * l) * (.35 + .65 * l)) * m;
  float bend = (abs(f.y - .5) - .25) * .32 * (mod(cell.y, 2.) < .5 ? 1. : -1.);             // subpixels em "V", como nas telas IPS
  float x = fract(f.x + bend) * 3., si = floor(x), sx = fract(x) - .5;
  vec3 sub = si < .5 ? vec3(1, .06, .04) : si < 1.5 ? vec3(.05, 1, .12) : vec3(.08, .16, 1);
  float lit = dot(v, si < .5 ? vec3(1, 0, 0) : si < 1.5 ? vec3(0, 1, 0) : vec3(0, 0, 1));
  float bar = smoothstep(.42, .3, abs(sx)) * smoothstep(.47, .4, abs(f.y - .5));
  vec3 col = sub * lit * bar * (1.8 + uPulse * .7 * uK);
  o = vec4(min(col + v * (.08 + .22 * uK), 1.), 1);                                         // luz de fundo vazando
}` },

{ name: 'LCD Ghost', fb: true, fs: PIX_GLSL + `
void main(){
  float px = uRes.x / floor(100. + uD * 170.);
  vec2 g = gl_FragCoord.xy / px, cell = floor(g), f = g - cell;
  float l = tone(cell, px, 3.), grid = step(.14, f.x) * step(.14, f.y);
  vec3 cur = ink(cell, px, l) * l * (1. + uPulse * .35 * uK);
  vec3 prev = texture(uPrev, (cell + .57) * px / uRes).rgb;                                 // cristal lento: acende e apaga aos poucos
  float rise = .5 - .3 * uK, fall = .22 - .17 * uK;
  vec3 v = mix(prev, cur, vec3(rise) * step(prev, cur) + vec3(fall) * step(cur, prev) * (1. - step(prev, cur)));
  v = max(v - 1.5 / 255. * step(l, 0.), 0.);
  o = vec4(min(v, 1.) * grid, 1);
}` },

{ name: 'LCD Segments', fs: PIX_GLSL + `
float seg(vec2 p, vec2 a, vec2 b){ return smoothstep(.11, .075, sdSeg(p, a, b)); }
void main(){
  float cw = uRes.x / floor(40. + uD * 80.);
  vec2 sz = vec2(cw, cw * 1.7), g = gl_FragCoord.xy / sz, cell = floor(g), f = g - cell;
  vec3 c = camL((cell + .5) * sz / uRes, cellLod(cw)); float m = obj(c);
  if (m < .1) { o = vec4(0, 0, 0, 1); return; }
  float l = clamp(pow(luma(c) * uExp, .8) * 1.15 * (1. + uPulse * .4 * uK), 0., 1.);
  float n = floor(clamp(l * 7.5 + (h21(cell + floor(uT * 6.)) - .5) * 2.5 * uK, 0., 7.));   // quanto mais claro, mais segmentos
  int on = n < 1. ? 64 : n < 2. ? 6 : n < 3. ? 7 : n < 4. ? 102 : n < 5. ? 91 : n < 6. ? 109 : n < 7. ? 111 : 127;
  vec2 p = vec2((f.x - .5) * 1.25 - (f.y - .5) * .12, (f.y - .5) * 1.7 * 1.12);             // levemente inclinado
  float a = .3, h = .36, s = .07, lit = 0., all = 0.;
  for (int i = 0; i < 7; i++) {
    float d = i == 0 ? seg(p, vec2(-a + s, 2. * h), vec2(a - s, 2. * h)) : i == 1 ? seg(p, vec2(a, 2. * h - s), vec2(a, s)) : i == 2 ? seg(p, vec2(a, -s), vec2(a, -2. * h + s))
      : i == 3 ? seg(p, vec2(-a + s, -2. * h), vec2(a - s, -2. * h)) : i == 4 ? seg(p, vec2(-a, -s), vec2(-a, -2. * h + s)) : i == 5 ? seg(p, vec2(-a, 2. * h - s), vec2(-a, s)) : seg(p, vec2(-a + s, 0), vec2(a - s, 0));
    all = max(all, d); if ((on >> i & 1) == 1) lit = max(lit, d);
  }
  vec3 tint = uCamCol > .5 ? min(c * uExp * 1.5, 1.) : pal(.35 + .6 * l);
  o = vec4(min(tint * (lit * (.45 + .55 * l) * (1. + uPulse * .5) + all * .09) * m, 1.), 1);   // segmento apagado fica como fantasma
}` },

{ name: 'Virtual Depth', fs: PIX_GLSL + `
void main(){
  float px = uRes.x / floor(130. + uD * 200.);
  vec2 g = gl_FragCoord.xy / px, cell = floor(g), f = g - cell;
  float sway = sin(uT * .8) * (3. + 8. * uK) + uPulse * uK * 6.;
  vec3 col = vec3(0);
  for (int i = 4; i >= 0; i--) {                                                            // cinco planos do visor, balançando em profundidade
    float k = float(i), l = tone(cell + vec2(floor(sway * k * .5 + .5), floor(k * uK * 1.5)), px, 3.);
    if (l > 0.) col = (uCamCol > .5 ? vec3(1, .07, .04) : pal(.95 - .16 * k)) * l * pow(.55, k);
  }
  o = vec4(min(col * step(.22, f.y) * (1. + uPulse * .3), 1.), 1);
}` },

{ name: 'Arcade Glow', fs: PIX_GLSL + `
void main(){
  vec2 q = vUv - .5; float r2 = dot(q, q);
  vec2 uv = .5 + q * (1. + r2 * .16), in2 = step(vec2(0), uv) * step(uv, vec2(1));          // tubo levemente curvo
  float px = uRes.x / floor(110. + uD * 150.);
  vec2 g = uv * uRes / px, cell = floor(g), f = g - cell - .5;
  float l = tone(cell, px, 5.), w = .2 + .22 * l;                                           // a linha engrossa onde há mais luz
  vec3 v = ink(cell, px, l) * l * exp(-f.y * f.y / (w * w) * .9);
  float t = mod(floor(gl_FragCoord.x * 1280. / uRes.x), 3.);
  v *= mix(vec3(1), (t < .5 ? vec3(1.5, .6, .6) : t < 1.5 ? vec3(.6, 1.5, .6) : vec3(.6, .6, 1.5)), .35 + .4 * uK);   // máscara RGB
  v += halo(g, px, 3.4) * (.2 + .5 * uK) * (1. + uPulse);
  o = vec4(min(v * in2.x * in2.y * (1. - r2 * .7) * (1. + uPulse * .25), 1.), 1);
}` },

{ name: 'Bayer 2x2', fs: DTH_GLSL + `
void main(){
  float px = dpx(90., 170.); vec2 cell = floor(gl_FragCoord.xy / px);
  vec3 c = dsrc(cell, px); float l = dlum(c), v = dth(l, 3., bay(cell, 2.));
  o = vec4(v > 0. ? dcol(c, .2 + .75 * v) * (uCamCol > .5 ? .35 + .65 * v : 1.) : vec3(0), 1);
}
` },

{ name: 'Bayer 4x4', fs: DTH_GLSL + `
void main(){
  float px = dpx(130., 260.); vec2 cell = floor(gl_FragCoord.xy / px);
  vec3 c = dsrc(cell, px); float l = dlum(c), v = dth(l, 2., bay(cell, 4.));
  o = vec4(v > 0. ? dcol(c, .2 + .75 * v) * (uCamCol > .5 ? .35 + .65 * v : 1.) : vec3(0), 1);
}
` },

{ name: 'Bayer 8x8', fs: DTH_GLSL + `
void main(){
  float px = dpx(160., 320.); vec2 cell = floor(gl_FragCoord.xy / px);
  vec3 c = dsrc(cell, px); float l = dlum(c), v = dth(l, 1., bay(cell, 8.));
  o = vec4(v > 0. ? dcol(c, .62) * (uCamCol > .5 ? .35 + .65 * v : 1.) : vec3(0), 1);
}
` },

{ name: 'Bayer RGB', fs: DTH_GLSL + `
void main(){
  float px = dpx(120., 240.); vec2 cell = floor(gl_FragCoord.xy / px);
  vec3 c = dsrc(cell, px); float l = dlum(c), k = floor(uPulse * uK * 3.);                   // na batida os canais se separam
  vec3 a = dsrc(cell + vec2(k, 0), px), b = dsrc(cell - vec2(k, 0), px);
  vec3 v = uCamCol > .5 ? vec3(a.r * obj(a), c.g * obj(c), b.b * obj(b)) * uExp * 1.25 : vec3(pal(dlum(a)).r * min(1., dlum(a) * 2.), pal(l).g * min(1., l * 2.), pal(dlum(b)).b * min(1., dlum(b) * 2.));
  o = vec4(step(vec3(bay(cell, 4.), bay(cell + vec2(1, 2), 4.), bay(cell + vec2(2, 1), 4.)), v), 1);   // 8 cores, um bit por canal
}
` },

{ name: 'Bayer Shuffle', fs: DTH_GLSL + `
void main(){
  float big = dpx(110., 150.), beat = floor(uSeed * 7.);
  vec2 blk = floor(gl_FragCoord.xy / (big * 16.)); float r = h21(blk + beat);
  float n = r < .33 ? 2. : r < .66 ? 4. : 8., px = max(1., floor(big * (n < 3. ? 2. : n < 5. ? 1. : .5) + .5));   // cada bloco usa uma matriz, sorteada na batida
  vec2 cell = floor(gl_FragCoord.xy / px); vec3 c = dsrc(cell, px); float l = dlum(c), v = dth(l, 1., bay(cell, n));
  float hot = step(1. - .35 * uK, h21(blk * 1.7 + beat)) * exp(-uBeatAge * 5.);
  if (hot > .5) v = obj(c) > .4 ? 1. - v : 0.;                                             // alguns blocos invertem, só dentro do objeto
  o = vec4(v > 0. ? dcol(c, .3 + .25 * n / 4. + .15 * l) : vec3(0), 1);
}
` },

{ name: 'Noise Dither', fs: DTH_GLSL + `
void main(){
  float px = dpx(200., 420.); vec2 cell = floor(gl_FragCoord.xy / px), q = cell + 5.588 * floor(uT * (2. + 10. * uK));
  float th = fract(52.9829189 * fract(dot(q, vec2(.06711056, .00583715))));                 // ruído de gradiente: grão fino, sem trama
  vec3 c = dsrc(cell, px); float l = dlum(c);
  o = vec4(l > th * .98 + .01 ? dcol(c, .3 + .65 * l) : vec3(0), 1);
}
` },

{ name: 'Cluster Dither', fs: DTH_GLSL + `
void main(){
  float px = dpx(200., 380.); vec2 cell = floor(gl_FragCoord.xy / px);
  vec2 q = vec2(cell.x + cell.y, cell.x - cell.y) / 8., w = cos(6.28318 * (q + .5 / 8.));    // pontos agrupados a 45°, como em jornal
  float th = .5 - .25 * (w.x + w.y) * .96; vec3 c = dsrc(cell, px); float l = dlum(c);
  o = vec4(l > th + .015 ? dcol(c, .3 + .65 * l) : vec3(0), 1);
}
` },

{ name: 'Line Dither', fs: DTH_GLSL + `
void main(){
  float px = dpx(190., 330.); vec2 cell = floor(gl_FragCoord.xy / px);
  vec3 c = dsrc(cell, px); float l = dlum(c), mv = floor(uT * 6. * uK);
  float a = (mod(cell.x + cell.y + mv, 4.) + .5) / 4., b = (mod(cell.x - cell.y + mv, 4.) + .5) / 4.;   // diagonais; nos claros, cruzam
  float v = max(step(a, l * 1.05), step(b, l * 1.5 - .75));
  o = vec4(v * step(.06, l) * dcol(c, .3 + .65 * l), 1);
}
` },

{ name: 'Dither Glow', fs: DTH_GLSL + `
void main(){
  float px = dpx(100., 150.); vec2 g = gl_FragCoord.xy / px, c0 = floor(g); vec3 sum = vec3(0), core = vec3(0);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    vec2 c = c0 + vec2(x, y); vec3 s = dsrc(c, px); float v = dth(dlum(s), 1., bay(c, 4.));
    if (v <= 0.) continue;
    vec3 k = dcol(s, .35 + .55 * min(dlum(s), 1.)); vec2 d = abs(g - c - .5), r = (g - c - .5) / 2.5;
    if (x == 0 && y == 0) core = k * smoothstep(.5, .4, max(d.x, d.y));
    sum += k * exp(-dot(r, r) * 3.2) * max(0., 1. - dot(r, r));
  }
  o = vec4(min(core * (.8 + .3 * uPulse) + sum * .13 * (.4 + 1.1 * uK) * (1. + uPulse), 1.), 1);
}
` },

{ name: 'Dither Trails', fs: DTH_GLSL + `
void main(){
  float px = dpx(130., 220.); vec2 cell = floor(gl_FragCoord.xy / px), at = (cell + .5) * px;
  vec3 c = dsrc(cell, px); float l = dlum(c), v = dth(l, 2., bay(cell, 4.));
  vec3 was = texture(uPrev, (at - vec2(0, px * step(.5, uPulse))) / uRes).rgb * (.86 + .1 * uK);
  float m = max(was.r, max(was.g, was.b));
  if (m < .1 + .3 * bay(cell + floor(uT * 12.), 8.) * (1.2 - uK)) was = vec3(0);              // o rastro some ponto a ponto, na mesma trama
  o = vec4(v > 0. ? dcol(c, .35 + .6 * v) : was, 1);
}
`, fb: true },
];
