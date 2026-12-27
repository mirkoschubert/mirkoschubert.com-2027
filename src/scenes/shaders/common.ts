/** Helpers that every shader starts with */
export const common = `
float hash(vec2 p){
  p = fract(p*vec2(123.34, 456.21));
  p += dot(p, p+45.32);
  return fract(p.x*p.y);
}

float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1., 0.)), f.x), mix(hash(i+vec2(0., 1.)), hash(i+vec2(1.,
    1.)), f.x), f.y);
}

float fbm(vec2 p){
  float s = 0., a = .5;
  for (int i=0;i<4;i++){
    s += a*noise(p);
    p = p*2.03+17.1;
    a *= .5;
  }
  return s;
}

vec3 lin(vec3 c){
  return c*c*(.3*c+.7);
}

vec3 gam(vec3 c){
  c = max(c, 0.);
  return pow(c, vec3(1./2.2));
}

vec3 film(vec3 x){
  return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.);
}

/* The other way round: what film() turns into y, for pictures that keep their colours */
vec3 unfilm(vec3 y){
  vec3 a = 2.51-2.43*y, b = .03-.59*y;
  return (sqrt(b*b+.56*a*y)-b)/(2.*a);
}
`

/**
 * Post processing: glow from the smaller mip levels, tone mapping, grain, fades
 * into the page. The alpha channel says how much a place takes part in the glow.
 */
export const post = `
uniform sampler2D uScene;
uniform vec2 uSize;
uniform float uGlow, uGrain, uTime, uExposure, uBottom, uTop, uDay;
uniform vec3 uPage;
vec3 source(vec2 u, float l){
  vec4 c = textureLod(uScene, u, l);
  return c.rgb*c.a;
}

vec3 halo(vec2 u, float l){
  vec2 e = exp2(l)*.5/uSize;
  return (source(u+e*vec2(1., .4), l) + source(u+e*vec2(-.4, 1.), l)
    + source(u+e*vec2(-1., -.4), l) + source(u+e*vec2(.4, -1.), l))*.25;
}

void main(){
  vec2 u = gl_FragCoord.xy/uSize;
  vec3 c = textureLod(uScene, u, 0.).rgb;
  vec3 g = halo(u, 2.)*.30 + halo(u, 3.)*.26 + halo(u, 4.)*.20 + halo(u, 5.)*.14 + halo(u,
    6.)*.10;
  c += g*uGlow;
  c = mix(gam(film(c*uExposure)), gam(clamp(c, 0., 1.)), uDay);
  float y = 1.-u.y;
  c = mix(c, uPage, smoothstep(uBottom, 1., y)*step(uBottom, .999));
  c = mix(c, uPage, uTop*smoothstep(.20, .015, y));
  c += (hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)*uGrain;
  o = vec4(c, 1.);
}
`
