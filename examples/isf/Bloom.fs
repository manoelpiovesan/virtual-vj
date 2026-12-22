/*{
  "DESCRIPTION": "Makes bright areas glow. Four passes: pick the bright parts, blur them sideways, blur them up and down, then add them back.",
  "CREDIT": "Virtual VJ examples",
  "CATEGORIES": ["Stylize"],
  "INPUTS": [
    { "NAME": "inputImage", "TYPE": "image" },
    { "NAME": "threshold", "LABEL": "Threshold", "TYPE": "float", "MIN": 0.0, "MAX": 1.0, "DEFAULT": 0.45 },
    { "NAME": "spread", "LABEL": "Spread", "TYPE": "float", "MIN": 0.5, "MAX": 4.0, "DEFAULT": 1.5 },
    { "NAME": "amount", "LABEL": "Glow", "TYPE": "float", "MIN": 0.0, "MAX": 4.0, "DEFAULT": 1.6 }
  ],
  "PASSES": [
    { "TARGET": "bright", "WIDTH": "$WIDTH/4.0", "HEIGHT": "$HEIGHT/4.0" },
    { "TARGET": "blurH", "WIDTH": "$WIDTH/4.0", "HEIGHT": "$HEIGHT/4.0" },
    { "TARGET": "blurV", "WIDTH": "$WIDTH/4.0", "HEIGHT": "$HEIGHT/4.0" },
    { }
  ]
}*/

void main() {
  vec2 uv = isf_FragNormCoord;
  if (PASSINDEX == 0) {
    vec3 c = IMG_THIS_NORM_PIXEL(inputImage).rgb;
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    gl_FragColor = vec4(c * smoothstep(threshold, threshold + 0.2, l), 1.0);
  } else if (PASSINDEX == 1 || PASSINDEX == 2) {
    bool horizontal = PASSINDEX == 1;
    vec2 px = horizontal ? vec2(spread / RENDERSIZE.x, 0.0) : vec2(0.0, spread / RENDERSIZE.y);
    vec3 sum = vec3(0.0);
    float wsum = 0.0;
    for (int i = -6; i <= 6; i++) {
      float w = exp(-float(i * i) / 18.0);
      vec2 p = uv + px * float(i);
      sum += (horizontal ? IMG_NORM_PIXEL(bright, p).rgb : IMG_NORM_PIXEL(blurH, p).rgb) * w;
      wsum += w;
    }
    gl_FragColor = vec4(sum / wsum, 1.0);
  } else {
    vec3 base = IMG_THIS_NORM_PIXEL(inputImage).rgb;
    vec3 glow = IMG_THIS_NORM_PIXEL(blurV).rgb;
    gl_FragColor = vec4(base + glow * amount, 1.0);
  }
}
