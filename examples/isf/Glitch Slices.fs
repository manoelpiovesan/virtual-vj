/*{
  "DESCRIPTION": "Shifts random horizontal slices and splits the colors. The Hit button forces a strong glitch for one frame.",
  "CREDIT": "Virtual VJ examples",
  "CATEGORIES": ["Glitch"],
  "INPUTS": [
    { "NAME": "inputImage", "TYPE": "image" },
    { "NAME": "amount", "LABEL": "Shift", "TYPE": "float", "MIN": 0.0, "MAX": 0.5, "DEFAULT": 0.12 },
    { "NAME": "rows", "LABEL": "Slices", "TYPE": "float", "MIN": 4.0, "MAX": 80.0, "DEFAULT": 24.0 },
    { "NAME": "split", "LABEL": "Color split", "TYPE": "float", "MIN": 0.0, "MAX": 0.05, "DEFAULT": 0.008 },
    { "NAME": "hit", "LABEL": "Hit", "TYPE": "event" }
  ]
}*/

float rnd(float x) {
  return fract(sin(x * 91.3458) * 47453.5453);
}

void main() {
  vec2 uv = isf_FragNormCoord;
  float row = floor(uv.y * rows);
  float t = floor(TIME * 12.0);
  float on = hit ? 1.0 : step(0.7, rnd(row * 3.1 + t * 1.7));
  float k = hit ? 2.5 : 1.0;
  float shift = (rnd(row + t) - 0.5) * amount * k * on;
  float s = split * k;
  float r = IMG_NORM_PIXEL(inputImage, uv + vec2(shift + s, 0.0)).r;
  float g = IMG_NORM_PIXEL(inputImage, uv + vec2(shift, 0.0)).g;
  float b = IMG_NORM_PIXEL(inputImage, uv + vec2(shift - s, 0.0)).b;
  gl_FragColor = vec4(r, g, b, 1.0);
}
