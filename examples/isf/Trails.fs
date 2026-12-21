/*{
  "DESCRIPTION": "Leaves a fading trail behind moving things. The first pass keeps its result between frames (a persistent buffer).",
  "CREDIT": "Virtual VJ examples",
  "CATEGORIES": ["Stylize"],
  "INPUTS": [
    { "NAME": "inputImage", "TYPE": "image" },
    { "NAME": "fade", "LABEL": "Trail length", "TYPE": "float", "MIN": 0.0, "MAX": 0.99, "DEFAULT": 0.88 },
    { "NAME": "boost", "LABEL": "Brightness", "TYPE": "float", "MIN": 0.5, "MAX": 3.0, "DEFAULT": 1.4 }
  ],
  "PASSES": [
    { "TARGET": "trail", "PERSISTENT": true, "FLOAT": true },
    { }
  ]
}*/

void main() {
  if (PASSINDEX == 0) {
    vec4 now = IMG_THIS_NORM_PIXEL(inputImage);
    vec4 old = IMG_THIS_NORM_PIXEL(trail);
    gl_FragColor = max(now, old * fade);
  } else {
    gl_FragColor = vec4(IMG_THIS_NORM_PIXEL(trail).rgb * boost, 1.0);
  }
}
