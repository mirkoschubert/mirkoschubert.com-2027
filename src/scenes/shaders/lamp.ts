/** Blur in one direction */
export const blurFragment = `
uniform sampler2D uSource;
uniform vec2 uDirection;
uniform vec2 uSize;
void main(){
  vec2 u = gl_FragCoord.xy/uSize;
  vec4 s = vec4(0.);
  float w = 0.;
  for (int i=-6;i<=6;i++){
    float g = exp(-float(i*i)/14.);
    s += texture(uSource, u+uDirection*float(i))*g;
    w += g;
  }
  o = s/w;
}
`

/** Letters embossed in paper, grazing light with real shadows */
export const lampFragment = `
uniform sampler2D uText, uHeight;
uniform vec2 uRes;
uniform vec4 uLamp; /* x, y, height, radius */
uniform float uDpr, uScale, uDay, uPower, uTime, uTop;
uniform vec2 uOffset, uShift, uShape;
uniform float uBottom, uFixed;
uniform vec3 uColor, uPage;
float H(vec2 px){
  vec2 u = (px+uOffset)/uRes;
  u.y = 1.-u.y;
  if (u.x<0.||u.x>1.||u.y<0.||u.y>1.) return 0.;
  return texture(uHeight, u).r*.62 + texture(uText, u).r*.38;
}

float fibre(vec2 p){
  float a = fbm(p*.10*vec2(1., 2.1)+3.);
  float b = noise(p*.62);
  float c = noise(p*1.9+9.);
  return a*.42 + b*.30 + c*.28;
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y*uDpr-gl_FragCoord.y)/uDpr;
  vec2 q = px/uScale;
  float h = H(px);
  float e = 1.1*uScale;
  vec2 dh = vec2(H(px+vec2(e, 0.))-H(px-vec2(e, 0.)), H(px+vec2(0., e))-H(px-vec2(0., e)));
  vec2 df = vec2(fibre(q+vec2(1., 0.))-fibre(q-vec2(1., 0.)), fibre(q+vec2(0.,
    1.))-fibre(q-vec2(0., 1.)));
  vec3 n = normalize(vec3(-dh*1.75 - df*.34, 1.));
  vec2 d = mix(uLamp.xy+uShift-px, uShift, uFixed);
  float r = length(d);
  vec3 l = normalize(vec3(d, uLamp.z));
  float rl = length((uLamp.xy-px)*uShape);
  float dif = max(dot(n, l), 0.);
  float facing = l.z;
  /* Shadow: walk towards the lamp and see whether paper is in the way */
  float sh = 1.;
  vec2 dir = d/max(r, 1.);
  float st = uLamp.z/max(r, 1.);
  float jit = hash(gl_FragCoord.xy);
  for (int i=0;i<16;i++){
    float s = (float(i)+.4+jit*.8)*1.15*uScale;
    float ray = h*7.5*uScale + s*st;
    float hh = H(px+dir*s)*7.5*uScale;
    sh = min(sh, 1.-smoothstep(.0, 2.2*uScale, hh-ray)*.92);
  }
  float R = uLamp.w;
  r = rl;
  float pool = 1./(1.+pow(r/(R*.62), 2.4)) * smoothstep(R*2.4, R*.35, r);
  float ring = .06*smoothstep(R*.16, R*.0, abs(r-R*.93));
  vec3 paper = mix(vec3(.60, .545, .475), vec3(.935, .930, .920), uDay);
  paper *= .94+.12*fibre(q*.7+40.);
  {
    vec2 u = (px+uOffset)/uRes;
    u.y = 1.-u.y;
    float bm = texture(uText, u).r, bb = texture(uHeight, u).r;
    paper *= 1.-.42*clamp(bb-bm*1.0, 0., 1.)*step(u.x, 1.);
    paper *= mix(.94, 1.09, bm);
  }
  vec3 warm = mix(uColor, uColor*vec3(1.02, .90, .72), smoothstep(R*.2, R*1.3, r));
  float relief = mix(dif/max(facing, .08), 1., .12);
  relief = mix(1., relief, .92);
  vec3 c = paper*warm*pool*uPower*relief*mix(.20, 1., sh);
  c += paper*uColor*.012*(1.-uDay)*relief;
  c += warm*ring*pool*.10;
  /* Daylight: evenly from the top left, the embossing stays visible */
  vec3 sun = normalize(vec3(-.55, -.62, .56));
  float dt = max(dot(n, sun), 0.)/sun.z;
  float sunShadow = 1.;
  for (int i=1;i<9;i++){
    float s = float(i)*1.3*uScale;
    sunShadow = min(sunShadow, 1.-smoothstep(0., 2.6*uScale,
      H(px+sun.xy*s)*7.5*uScale-h*7.5*uScale-s*.75)*.5);
  }
  vec3 day = paper*mix(1., dt, .72)*sunShadow*.93;
  c = mix(film(c*1.05), film(day*1.02), uDay);
  c = gam(c);
  c = mix(c, uPage, smoothstep(uBottom, 1., px.y/uRes.y));
  c = mix(c, uPage, uTop*smoothstep(230., 20., px.y)*mix(.94, .0, uDay));
  c += (hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.014;
  o = vec4(c, 1.);
}
`
