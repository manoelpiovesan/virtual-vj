/*{
  "DESCRIPTION": "A moving plasma tunnel. The Flash button lights up one frame. It does not use the image.",
  "CREDIT": "Virtual VJ examples",
  "CATEGORIES": ["Generator"],
  "INPUTS": [
    { "NAME": "speed", "LABEL": "Speed", "TYPE": "float", "MIN": 0.0, "MAX": 3.0, "DEFAULT": 1.0 },
    { "NAME": "density", "LABEL": "Density", "TYPE": "float", "MIN": 1.0, "MAX": 12.0, "DEFAULT": 5.0 },
    { "NAME": "tintA", "LABEL": "Color A", "TYPE": "color", "DEFAULT": [1.0, 0.1, 0.6, 1.0] },
    { "NAME": "tintB", "LABEL": "Color B", "TYPE": "color", "DEFAULT": [0.1, 0.5, 1.0, 1.0] },
    { "NAME": "flash", "LABEL": "Flash", "TYPE": "event" }
  ]
}*/

void main() {
  vec2 p = (isf_FragNormCoord - 0.5) * vec2(RENDERSIZE.x / RENDERSIZE.y, 1.0);
  float r = length(p);
  float a = atan(p.y, p.x);
  float t = TIME * speed;
  float v = sin(density * a + t * 2.0) + sin(10.0 * r - t * 4.0) + sin(density * 0.5 * (p.x + p.y) + t);
  vec3 c = mix(tintA.rgb, tintB.rgb, 0.5 + 0.5 * sin(v * 1.5 + t));
  c *= smoothstep(0.0, 0.6, r) * (0.6 + 0.4 * sin(v * 3.0));
  if (flash) c += vec3(0.6);
  gl_FragColor = vec4(c, 1.0);
}
