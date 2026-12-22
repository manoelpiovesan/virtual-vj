/*{
  "DESCRIPTION": "Mirrors the image around a point, in 3 to 12 slices.",
  "CREDIT": "Virtual VJ examples",
  "CATEGORIES": ["Geometry Adjustment"],
  "INPUTS": [
    { "NAME": "inputImage", "TYPE": "image" },
    { "NAME": "slices", "LABEL": "Slices", "TYPE": "long", "VALUES": [3, 4, 6, 8, 12], "LABELS": ["3", "4", "6", "8", "12"], "DEFAULT": 6 },
    { "NAME": "center", "LABEL": "Center", "TYPE": "point2D", "DEFAULT": [0.5, 0.5], "MIN": [0.0, 0.0], "MAX": [1.0, 1.0] },
    { "NAME": "spin", "LABEL": "Spin", "TYPE": "float", "MIN": -2.0, "MAX": 2.0, "DEFAULT": 0.2 },
    { "NAME": "zoom", "LABEL": "Zoom", "TYPE": "float", "MIN": 0.3, "MAX": 3.0, "DEFAULT": 1.0 }
  ]
}*/

const float TAU = 6.2831853;

void main() {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 uv = isf_FragNormCoord - center;
  uv.x *= aspect;
  float a = atan(uv.y, uv.x) + TIME * spin;
  float r = length(uv) / zoom;
  float seg = TAU / float(slices);
  a = mod(a, seg);
  a = abs(a - seg * 0.5);
  vec2 p = vec2(cos(a), sin(a)) * r;
  p.x /= aspect;
  gl_FragColor = IMG_NORM_PIXEL(inputImage, p + center);
}
