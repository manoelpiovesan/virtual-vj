// Testes do js/isf.js (leitura do cabeçalho, tradução do GLSL, expressões). Rodam com: node --test tests/isf.test.jsisf.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// objetos criados dentro do vm vêm de outro "realm": o deepStrictEqual compara protótipos e reprova. Passando por JSON eles viram comuns.
const eq = (a, b) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b);
const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'js', 'isf.js'), 'utf8');
const ctx = vm.createContext({ EFFECTS: [{ name: 'A' }, { name: 'B' }, { name: 'C' }], DecompressionStream, TextDecoder });   // três efeitos "de fábrica"
const I = vm.runInContext(code + '\n;({ isfParse, isfGlsl, isfExpr, isfSize, isfDefaults, isfSanitize, isfPoint, isShadertoy, isfSetList, isfIndex, isfOf, isfUnzip, ISF_ZIP, ISF_BASE, EFFECTS })', ctx);

const FILTER = `/*{
  "DESCRIPTION": "A filter",
  "CREDIT": "me",
  "INPUTS": [
    { "NAME": "inputImage", "TYPE": "image" },
    { "NAME": "amount", "TYPE": "float", "MIN": 0.0, "MAX": 2.0, "DEFAULT": 0.5 },
    { "NAME": "mode", "TYPE": "long", "VALUES": [0, 1, 2], "LABELS": ["a", "b", "c"], "DEFAULT": 1 },
    { "NAME": "flip", "TYPE": "bool", "DEFAULT": true },
    { "NAME": "go", "TYPE": "event" },
    { "NAME": "center", "TYPE": "point2D", "DEFAULT": [100, 50], "MIN": [0, 0], "MAX": [200, 100] },
    { "NAME": "tint", "TYPE": "color", "DEFAULT": [1, 0.5, 0, 1] }
  ]
}*/
void main() { vec4 c = IMG_THIS_NORM_PIXEL(inputImage); gl_FragColor = c * amount; }
`;

test('reads every input type with defaults', () => {
  const r = I.isfParse(FILTER, 'My-Filter_v2.fs');
  assert.ok(r.ok, r.error);
  assert.strictEqual(r.def.name, 'My Filter v2');
  assert.strictEqual(r.def.description, 'A filter');
  const by = n => r.def.inputs.find(i => i.name === n);
  eq([by('amount').min, by('amount').max, by('amount').def], [0, 2, 0.5]);
  eq(by('mode').values, [0, 1, 2]);
  assert.strictEqual(by('mode').def, 1);
  assert.strictEqual(by('flip').def, true);
  eq(by('center').def, [0.5, 0.5]);          // 100 de 200 e 50 de 100: guardado de 0 a 1
  eq(by('tint').def, [1, 0.5, 0, 1]);
  assert.strictEqual(r.def.passes.length, 1);                    // sem PASSES: um passe só
  assert.strictEqual(r.def.usesImage, true);
  assert.strictEqual(r.def.usesAudio, false);
});

test('rejects files that are not ISF, with a clear reason', () => {
  assert.match(I.isfParse('', 'x').error, /empty/);
  assert.match(I.isfParse('void main(){}', 'x').error, /header/);
  assert.match(I.isfParse('/*{ "INPUTS": [ }*/ void main(){}', 'x').error, /JSON/);
  assert.match(I.isfParse('/*{ "INPUTS": [{ "NAME": "a", "TYPE": "nope" }] }*/', 'x').error, /unknown TYPE/);
  assert.match(I.isfParse('/*{ "INPUTS": [{ "NAME": "a b", "TYPE": "float" }] }*/', 'x').error, /invalid NAME/);
  assert.match(I.isfParse('/*{ "INPUTS": [{ "NAME": "TIME", "TYPE": "float" }] }*/', 'x').error, /invalid NAME/);
  assert.match(I.isfParse('/*{ "INPUTS": [{ "NAME": "a", "TYPE": "float" }, { "NAME": "a", "TYPE": "bool" }] }*/', 'x').error, /twice/);
  assert.ok(I.isfParse('/*{ "PASSES": [{ "TARGET": "a" }, { "TARGET": "a" }] }*/', 'x').ok);   // vários passes podem escrever no mesmo alvo
  assert.match(I.isfParse('x'.repeat(600 * 1024), 'x').error, /too big/);
});

test('tolerates a trailing comma in the header', () => {
  const r = I.isfParse('/*{ "INPUTS": [ { "NAME": "a", "TYPE": "float", }, ], }*/ void main(){}', 'x');
  assert.ok(r.ok, r.error);
});

test('reads passes, targets and persistent buffers', () => {
  const r = I.isfParse(`/*{ "PASSES": [ { "TARGET": "blur", "WIDTH": "$WIDTH/4.0", "HEIGHT": "$HEIGHT/4.0" }, { "TARGET": "buf", "PERSISTENT": true, "FLOAT": true }, {} ] }*/ void main(){}`, 'x');
  assert.ok(r.ok, r.error);
  eq(r.def.passes.map(p => p.target), ['blur', 'buf', '']);
  assert.strictEqual(r.def.passes[1].persistent, true);
  assert.strictEqual(r.def.passes[1].float, true);
  assert.strictEqual(r.def.passes[0].width, '$WIDTH/4.0');
  assert.strictEqual(I.isfParse('/*{ "PASSES": [{ "TARGET": "inputImage" }], "INPUTS": [{ "NAME": "inputImage", "TYPE": "image" }] }*/', 'x').ok, false);   // alvo com nome de entrada
});

test('flags audio inputs and imported images', () => {
  const r = I.isfParse('/*{ "INPUTS": [ { "NAME": "spec", "TYPE": "audioFFT" } ], "IMPORTED": { "tex": { "PATH": "a.png" } } }*/ void main(){}', 'x');
  assert.ok(r.ok, r.error);
  assert.strictEqual(r.def.usesAudio, true);
  eq(r.def.imported, ['tex']);
  assert.ok(r.warnings.some(w => /Imported/.test(w)));
});

test('translates the shader to GLSL ES 3.00 and keeps the original line numbers', () => {
  const r = I.isfParse(FILTER, 'f');
  const g = I.isfGlsl(r.def, FILTER);
  assert.ok(g.startsWith('#version 300 es\n'));
  assert.match(g, /uniform float amount;/);
  assert.match(g, /uniform int mode;/);
  assert.match(g, /uniform bool flip;/);
  assert.match(g, /uniform bool go;/);                           // evento = bool
  assert.match(g, /uniform vec2 center;/);
  assert.match(g, /uniform vec4 tint;/);
  assert.match(g, /uniform sampler2D inputImage;/);
  assert.match(g, /#define gl_FragColor isf_Out/);
  assert.match(g, /#define IMG_THIS_NORM_PIXEL/);
  const lines = g.split('\n'), at = lines.indexOf('#line 1');
  assert.ok(at > 0);
  assert.strictEqual(lines.slice(at + 1).join('\n'), FILTER);     // o código original entra intacto depois do #line 1
});

test('removes a #version line from the original code but keeps the line count', () => {
  const src = '/*{}*/\n#version 120\nvoid main(){ gl_FragColor = vec4(1.); }\n';
  const g = I.isfGlsl(I.isfParse(src, 'x').def, src);
  assert.strictEqual((g.match(/#version/g) || []).length, 1);
  assert.strictEqual(g.split('\n').length - g.split('\n').indexOf('#line 1') - 1, src.split('\n').length);   // linhas depois do #line 1 = linhas do arquivo
});

test('declares a sampler for every target and imported image', () => {
  const src = '/*{ "PASSES": [{ "TARGET": "pass1" }, {}], "IMPORTED": { "tex": {} } }*/ void main(){}';
  const g = I.isfGlsl(I.isfParse(src, 'x').def, src);
  assert.match(g, /uniform sampler2D pass1; uniform vec4 _pass1_imgRect;/);
  assert.match(g, /uniform sampler2D tex;/);
});

test('evaluates WIDTH and HEIGHT expressions without eval', () => {
  const v = { WIDTH: 1280, HEIGHT: 720, size: 16 };
  const e = s => I.isfExpr(s, v);
  assert.strictEqual(e('$WIDTH/4.0'), 320);
  assert.strictEqual(e('floor($WIDTH/$size)'), 80);
  assert.strictEqual(e('2*(3+4)'), 14);
  assert.strictEqual(e('-3^2'), -9);
  assert.strictEqual(e('2^3^2'), 512);
  assert.strictEqual(e('max($WIDTH, 2000) - 1'), 1999);
  assert.strictEqual(e('10 % 4'), 2);
  assert.strictEqual(e(64), 64);
  for (const bad of ['1+', 'foo(1)', '$missing', '1/0', '(1', 'process', '1 2', 'alert(1)', '']) assert.ok(Number.isNaN(e(bad)), 'should reject: ' + bad);
  assert.strictEqual(I.isfSize('$WIDTH/4.0', 100, v), 320);
  assert.strictEqual(I.isfSize(null, 100, v), 100);                // sem expressão: o tamanho de referência (largura para WIDTH, altura para HEIGHT)
  assert.strictEqual(I.isfSize('garbage(', 100, v), 100);          // expressão inválida: cai no tamanho de referência
  assert.strictEqual(I.isfSize('999999', 100, v), 4096);           // limite
  assert.strictEqual(I.isfSize('0', 100, v), 1);
});

test('defaults and sanitizing of saved values', () => {
  const def = I.isfParse(FILTER, 'f').def;
  const d = I.isfDefaults(def);
  eq(d, { amount: 0.5, mode: 1, flip: true, center: [0.5, 0.5], tint: [1, 0.5, 0, 1] });
  const s = I.isfSanitize(def, { amount: 99, mode: 7, flip: 'yes', center: [2, -1], tint: [0, 0], extra: 1 });
  assert.strictEqual(s.amount, 2);                                // dentro de MIN e MAX
  assert.strictEqual(s.mode, 1);                                  // valor que não existe: volta ao padrão
  assert.strictEqual(s.flip, true);
  eq(s.center, [1, 0]);
  eq(s.tint, [1, 0.5, 0, 1]);                 // cor incompleta: padrão
  assert.ok(!('extra' in s));
  assert.strictEqual(JSON.stringify(I.isfSanitize(def, null)), JSON.stringify(d));
  const i = def.inputs.find(x => x.name === 'center');
  eq(I.isfPoint(i, [0.5, 0.5], 1280, 720), [100, 50]);
  const free = I.isfParse('/*{ "INPUTS": [{ "NAME": "p", "TYPE": "point2D" }] }*/', 'x').def.inputs[0];
  eq(I.isfPoint(free, [0.5, 1], 1280, 720), [640, 720]);   // sem MAX: até o tamanho da tela
});

test('registers ISF effects after the built-in ones, in order, and reports the bad ones', () => {
  const bad = I.isfSetList([
    { id: 'a1', name: 'One', src: FILTER },
    { id: 'b2', name: 'Broken', src: 'no header here' },
    { id: 'c3', name: 'Three', src: '/*{}*/ void main(){}' },
  ]);
  assert.strictEqual(I.ISF_BASE, 3);
  eq(I.EFFECTS.map(e => e.name), ['A', 'B', 'C', 'One', 'Three']);
  assert.strictEqual(bad.length, 1);
  assert.strictEqual(bad[0].id, 'b2');
  assert.strictEqual(I.isfIndex('c3'), 4);
  assert.strictEqual(I.isfIndex('b2'), -1);
  assert.strictEqual(I.isfIndex(''), -1);
  assert.strictEqual(I.isfOf(3).id, 'a1');
  assert.strictEqual(I.isfOf(0), null);
  I.isfSetList([]);                                               // a lista é substituída por inteiro
  assert.strictEqual(I.EFFECTS.length, 3);
});

test('the example shaders in examples/isf all load', () => {
  const dir = path.join(root, 'examples', 'isf');
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir).filter(f => /\.fs$/.test(f));
  assert.ok(files.length > 0);
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8'), r = I.isfParse(src, f);
    assert.ok(r.ok, f + ': ' + r.error);
    assert.ok(I.isfGlsl(r.def, src).includes('void main'), f);
  }
});

// ---------- .zip ----------
const zlib = require('node:zlib');
const crc = b => { let c, x = ~0; for (const v of b) { c = (x ^ v) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; x = (x >>> 8) ^ c; } return ~x >>> 0; };
// monta um zip: files = [[nome, Buffer, método (0 guardado, 8 deflate)]]
function makeZip(files, o = {}) {
  const loc = [], cen = []; let off = 0;
  for (const [name, data, method = 8, flag = 0, usize] of files) {
    const nb = Buffer.from(name), body = method === 8 ? zlib.deflateRawSync(data) : data, h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(flag, 6); h.writeUInt16LE(method, 8); h.writeUInt32LE(crc(data), 14);
    h.writeUInt32LE(body.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nb.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(flag, 8); c.writeUInt16LE(method, 10);
    c.writeUInt32LE(crc(data), 16); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(usize ?? data.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(off, 42);
    loc.push(h, nb, body); cen.push(c, nb); off += 30 + nb.length + body.length;
  }
  const cd = Buffer.concat(cen), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(o.count ?? files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...loc, cd, e]);
}
const SH = Buffer.from(FILTER);
test('zip: reads the shaders, skips the rest of the pack', async () => {
  const z = makeZip([['pack/', Buffer.alloc(0), 0], ['pack/A one.fs', SH], ['pack/b.isf', SH, 0], ['pack/c.frag', SH], ['pack/readme.txt', Buffer.from('hi')],
    ['pack/tex.png', Buffer.from([1, 2, 3])], ['__MACOSX/pack/._A one.fs', Buffer.from('x')], ['pack/.hidden.fs', SH], ['pack\\win.fs', SH]]);
  const r = await I.isfUnzip(z);
  eq(r.map(x => x.name), ['A one.fs', 'b.isf', 'c.frag', 'win.fs']);
  assert.ok(r.every(x => x.text === FILTER));
  assert.ok(I.isfParse(r[0].text, r[0].name).ok);
});
test('zip: refuses what it cannot or should not read', async () => {
  await assert.rejects(() => I.isfUnzip(Buffer.from('not a zip at all, just text')), /not a valid zip/);
  await assert.rejects(() => I.isfUnzip(Buffer.alloc(0)), /not a valid zip/);
  const z64 = makeZip([['a.fs', SH]], { count: 0xffff });
  await assert.rejects(() => I.isfUnzip(z64), /Zip64/);
  const pw = await I.isfUnzip(makeZip([['a.fs', SH, 8, 1]]));
  assert.match(pw[0].error, /password/);
  const lie = await I.isfUnzip(makeZip([['a.fs', Buffer.alloc(600 * 1024, 65), 8, 0, 100]]));         // declara 100 bytes e traz 600 KB
  assert.match(lie[0].error, /too big/);
  const big = await I.isfUnzip(makeZip([['b.fs', Buffer.alloc(600 * 1024, 65)]]));
  assert.match(big[0].error, /too big/);
  const odd = await I.isfUnzip(makeZip([['c.fs', SH, 9]]));
  assert.match(odd[0].error, /not supported/);
  eq(await I.isfUnzip(makeZip([['only.txt', SH]])), []);
});

test('reads Shadertoy code and keeps the original line numbers', () => {
  const src = '// plasma\nvoid mainImage(out vec4 c, in vec2 p) {\n  c = texture(iChannel1, p / iResolution.xy) * iMouse.x;\n}\n';
  assert.ok(I.isShadertoy(src));
  const r = I.isfParse(src, 'Plasma.glsl');
  assert.ok(r.ok, r.error);
  eq([r.def.name, r.def.channels, r.def.inputs.map(i => i.name)], ['Plasma', [1], ['stSpeed', 'stColors', 'stChan1', 'stMouse']]);
  const g = I.isfGlsl(r.def, src);
  assert.ok(g.includes('#line 1\n// plasma\n'));
  assert.ok(g.includes('mainImage(c, gl_FragCoord.xy)'));
});

test('an ISF shader that has mainImage is still ISF', () => {
  assert.ok(!I.isShadertoy('/*{ "INPUTS": [] }*/\nvoid mainImage(out vec4 c, in vec2 p) {}\nvoid main() {}'));
  assert.ok(!I.isShadertoy('void main() { } // void mainImage('));
});
