/** A website, taken apart into five layers */
export const layersFragment = `
uniform sampler2DArray uPages;
uniform sampler2D uCode;
uniform vec2 uRes, uTarget;
uniform float uDpr, uTime, uDay, uOpen, uMix;
uniform vec4 uOrbit; /* azimuth, elevation, distance, focal length */
uniform vec2 uPair, uCalm; /* both pages while fading, and how much they are held back */
uniform float uDetail; /* mip levels the pages have on top of 1024 pixels */
uniform float uLight[5];
const float ASPECT = 1.7778;
vec3 page(vec2 uv, float l){
  vec3 a = lin(textureLod(uPages, vec3(uv, uPair.x), l+uDetail).rgb);
  return uMix<=0. ? a : mix(a, lin(textureLod(uPages, vec3(uv, uPair.y), l+uDetail).rgb), uMix);
}

/* The finished page: filtered along both directions, so that it stays sharp at an angle */
vec3 sharpPage(vec2 uv, vec2 dx, vec2 dy){
  vec3 a = lin(textureGrad(uPages, vec3(uv, uPair.x), dx, dy).rgb);
  return uMix<=0. ? a : mix(a, lin(textureGrad(uPages, vec3(uv, uPair.y), dx, dy).rgb), uMix);
}

/* Where a ray meets the layer at height y */
vec2 meet(vec3 ro, vec3 rd, float y){
  vec3 h = ro+rd*(y-ro.y)/rd.y;
  return vec2(h.x/ASPECT+.5, h.z+.5);
}

float lum(vec2 uv, float l){
  return dot(sqrt(page(uv, l)), vec3(.3, .59, .11));
}

float edge(vec2 uv, float l){
  vec2 e = vec2(1., ASPECT)*exp2(l)/1024.*.9;
  return smoothstep(.055, .26, length(vec2(lum(uv+vec2(e.x, 0.), l)-lum(uv-vec2(e.x, 0.), l),
    lum(uv+vec2(0., e.y), l)-lum(uv-vec2(0., e.y), l))));
}

float line(float d, float w){
  return smoothstep(w*1.5, w*.5, abs(d));
}

/* Blocks: even areas stay large, detail falls apart into small fields */
vec4 blocks(vec2 uv, float w){
  vec2 g = vec2(8., 4.5);
  for (int i=0;i<4;i++){
    vec2 c = (floor(uv*g)+.5)/g;
    vec2 q = .25/g;
    float L = log2(1024./g.x)-1.;
    float a = lum(c+q*vec2(-1., -1.), L), b = lum(c+q*vec2(1., -1.), L), d = lum(c+q*vec2(-1.,
      1.), L), e = lum(c+q, L);
    if (max(max(a, b), max(d, e))-min(min(a, b), min(d, e))<.105) break;
    g *= 2.;
  }
  vec2 z = floor(uv*g), f = (uv*g-z);
  vec2 r = min(f, 1.-f)/g*vec2(ASPECT, 1.);
  float k = smoothstep(.0035, .0035+w*1.4, min(r.x, r.y));
  vec3 c = page((z+.5)/g, log2(1024./g.x)-.6);
  return vec4(c*1.35+.012, k);
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y*uDpr-gl_FragCoord.y)/uDpr;
  vec2 p = (px-uTarget)/uRes.y;
  float ca = cos(uOrbit.x), sa = sin(uOrbit.x), ce = cos(uOrbit.y), se = sin(uOrbit.y);
  vec3 forward = -vec3(sa*ce, se, ca*ce), right = vec3(ca, 0., -sa), up = cross(right, forward);
  up = -cross(forward, right);
  vec3 ro = -forward*uOrbit.z;
  up = normalize(cross(right, forward));
  vec3 rd = normalize(forward*uOrbit.w + right*p.x - up*p.y);
  vec3 right_ = rd+right/(uRes.y*uDpr*uOrbit.w), down = rd-up/(uRes.y*uDpr*uOrbit.w);
  float calm = mix(uCalm.x, uCalm.y, uMix), glow = 1.;
  float gap = mix(.004, .285, uOpen);
  vec3 c = vec3(0.);
  float A = 0.;
  for (int i=4;i>=0;i--){
    float y = (float(i)-2.)*gap;
    float t = (y-ro.y)/rd.y;
    if (t<=0.) continue;
    vec3 h = ro+rd*t;
    vec2 uv = vec2(h.x/ASPECT+.5, h.z+.5);
    vec2 d = min(uv, 1.-uv)*vec2(ASPECT, 1.);
    float in_ = min(d.x, d.y);
    float w = t/(uOrbit.w*uRes.y*uDpr)/max(-rd.y, .2);
    if (in_<-w*2.) continue;
    float mask = smoothstep(-w, w, in_);
    float l = clamp(log2(w*1024./ASPECT)+.35, 0., 8.);
    vec3 k = vec3(0.);
    float a = 0.;
    float L = uLight[i];
    vec3 u2 = i<4 && uOpen>.05 ? page(clamp(uv, 0., 1.), 6.5)*.020*uOpen : vec3(0.);
    if (i==4){
      vec3 p = sharpPage(uv, (meet(ro, right_, y)-uv)*.8, (meet(ro, down, y)-uv)*.8);
      k = mix(unfilm(p*.80), p, uDay);
      a = mix(1., .985, uOpen);
      glow = mix(1., .12, mask);
    }  else if (i==3){
      float e = edge(uv, max(l-.35, 0.));
      vec3 f = page(uv, 3.);
      f = f/max(max(f.r, max(f.g, f.b)), .10);
      k = mix(mix(vec3(.86, .92, 1.), f*f, .70)*e*.72, vec3(.05, .055, .07), uDay);
      a = e*mix(.80, .95, uDay);
    }  else if (i==2){
      vec4 b = blocks(uv, w);
      k = b.rgb*.50*calm;
      a = b.a*mix(.94, .93, uDay);
      k = mix(k, b.rgb*1.1, uDay);
    }  else if (i==1){
      float s = uv.x*12.;
      float f = fract(s);
      float br = smoothstep(.09, .09+w*8., f)*smoothstep(.91, .91-w*8., f);
      float z = uv.y*18.;
      float h2 = line(fract(z+.5)-.5, w*18.*.7);
      float r = line(f-.09, w*7.)+line(f-.91, w*7.);
      vec3 tint = mix(vec3(.55, .62, .72), vec3(.20, .22, .28), uDay);
      k = tint*(br*.030+r*.42+h2*.10*br);
      a = clamp(br*mix(.16, .05, uDay)+r*.6+h2*.18*br, 0., 1.);
      if (uDay>.5) k = tint*a;
    }  else {
      float m = textureLod(uCode, uv, l).r;
      k = mix(vec3(.80, .86, .92)*m*.60, vec3(.10, .11, .14)*m, uDay);
      a = m*.95;
      a = max(a, mix(.80, .0, uDay)*uOpen);
    }
    k = k*L + u2*(1.-uDay);
    float glass = i<4 ? .035 : 0.;
    float border = smoothstep(w*2.6, w*.8, abs(in_-w*.6));
    vec3 rf = mix(vec3(.62, .68, .76), vec3(.16, .17, .2), uDay);
    if (i<4){
      a = max(a, glass*uOpen);
    }
    k = mix(k, rf*mix(i==4?.34:.24, 1., uDay)*L, border*.8*uOpen);
    a = max(a, border*.8*uOpen);
    a *= mask;
    c += (1.-A)*k*(i==3||i==0||i==1 ? mask : a);
    A += (1.-A)*a;
    if (A>.995) break;
  }
  /* Pool of light below the stack */
  {
    float y = -2.*gap-.42;
    float t = (y-ro.y)/rd.y;
    if (t>0.){
      vec3 h = ro+rd*t;
      vec2 uv = vec2(h.x/ASPECT+.5, h.z+.5);
      vec2 d = max(abs(uv-.5)-.34, 0.)*vec2(ASPECT, 1.);
      float f = exp(-dot(d, d)*7.);
      vec3 g = page(clamp(uv, .05, .95), 7.2);
      vec3 night = g*calm*f*.17*(.75+.35*fbm(h.xz*4.));
      vec3 day = vec3(.90)*(1.-f*.16);
      c += (1.-A)*mix(night, day, uDay);
      A = mix(A, 1., uDay);
    }  else c += (1.-A)*vec3(.90)*uDay;
  }
  o = vec4(c, glow);
}
`
