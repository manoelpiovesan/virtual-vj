/*{
  "DESCRIPTION": "Bars that follow the sound spectrum (microphone, or the BPM when there is no microphone). It does not use the image.",
  "CREDIT": "Virtual VJ examples",
  "CATEGORIES": ["Generator", "Audio Visualizer"],
  "INPUTS": [
    { "NAME": "spectrum", "TYPE": "audioFFT" },
    { "NAME": "bars", "LABEL": "Bars", "TYPE": "float", "MIN": 8.0, "MAX": 64.0, "DEFAULT": 32.0 },
    { "NAME": "color", "LABEL": "Color", "TYPE": "color", "DEFAULT": [0.1, 0.9, 1.0, 1.0] },
    { "NAME": "mirror", "LABEL": "Mirror", "TYPE": "bool", "DEFAULT": true }
  ]
}*/

void main() {
  vec2 uv = isf_FragNormCoord;
  float n = floor(bars);
  float i = floor(uv.x * n);
  float x = (i + 0.5) / n;
  float level = IMG_NORM_PIXEL(spectrum, vec2(x * 0.75, 0.5)).r;
  float y = mirror ? abs(uv.y - 0.5) * 2.0 : uv.y;
  float cell = fract(uv.x * n);
  float on = step(y, level) * step(0.12, cell) * step(cell, 0.88);
  vec3 c = mix(color.rgb, vec3(1.0, 0.3, 0.6), y);
  gl_FragColor = vec4(c * on, 1.0);
}
