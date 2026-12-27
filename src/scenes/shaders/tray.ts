/** Surface of the developer: height, speed and progress of the development */
export const waterFragment = `
uniform sampler2D uState;
uniform vec2 uSize;
uniform vec4 uTouch;
uniform float uForce, uTilt, uDelta, uStiffness;
void main(){
  ivec2 c = ivec2(gl_FragCoord.xy), m = ivec2(uSize)-1;
  vec4 s = texelFetch(uState, c, 0);
  float l = texelFetch(uState, clamp(c+ivec2(-1, 0), ivec2(0), m), 0).r, r = texelFetch(uState,
    clamp(c+ivec2(1, 0), ivec2(0), m), 0).r, d = texelFetch(uState, clamp(c+ivec2(0, -1),
    ivec2(0), m), 0).r, u = texelFetch(uState, clamp(c+ivec2(0, 1), ivec2(0), m), 0).r;
  float vl = texelFetch(uState, clamp(c+ivec2(-1, 0), ivec2(0), m), 0).g, vr =
    texelFetch(uState, clamp(c+ivec2(1, 0), ivec2(0), m), 0).g, vd = texelFetch(uState,
    clamp(c+ivec2(0, -1), ivec2(0), m), 0).g, vu = texelFetch(uState, clamp(c+ivec2(0, 1),
    ivec2(0), m), 0).g;
  float v = s.g + ((l+r+d+u)*.25 - s.r)*uStiffness;
  v = mix(v, (vl+vr+vd+vu)*.25, .075);
  v *= .9925;
  vec2 q = (gl_FragCoord.xy)/uSize;
  v += uTilt*(cos(9.42478*q.x)*.00026 + cos(6.28319*q.y)*.00015*cos(3.14159*q.x));
  vec2 e = gl_FragCoord.xy - uTouch.xy;
  float w = exp(-dot(e, e)/(uTouch.z*uTouch.z));
  v += uForce*w;
  float h = (s.r + v)*.9992;
  float dev = s.b + uDelta*(uTouch.w + min(abs(v)*16., 1.6)*uTouch.w*1.5 +
    w*abs(uForce)*uTouch.w*30.);
  o = vec4(clamp(h, -16., 16.), clamp(v, -2., 2.), clamp(dev, 0., 1.), 0.);
}
`

/** The tray from above: refraction, caustics, print and safelight */
export const trayFragment = `
uniform sampler2D uState, uPrintA, uPrintB, uText;
uniform vec2 uSize, uRes;
uniform float uDpr, uLight, uFlash, uMix, uTime, uScale;
uniform vec4 uRectA; /* centre, half size */
uniform vec4 uRectB;
uniform vec2 uTurnA, uTurnB;
uniform vec4 uLamp;
uniform vec3 uPage;
uniform float uBottom, uTop;
float H(vec2 u){
  return texture(uState, u).r;
}

float box(vec2 q, vec2 h){
  vec2 d = abs(q)-h;
  return length(max(d, 0.))+min(max(d.x, d.y), 0.);
}

vec3 ramp(float l){
  l = max(l, 0.);
  vec3 c = mix(vec3(.018, .002, .002), vec3(.150, .010, .006), smoothstep(0., .16, l));
  c = mix(c, vec3(.560, .040, .020), smoothstep(.10, .46, l));
  c = mix(c, vec3(.930, .150, .075), smoothstep(.36, .78, l));
  c = mix(c, vec3(1., .430, .300), smoothstep(.70, 1.12, l));
  return mix(c, vec3(1., .86, .79), smoothstep(1.10, 2.3, l));
}

/* Paper: returns brightness and colour. exposed: whether the point lies within the picture */
float exposed = 0.;
void paper(sampler2D im, vec2 p, vec4 R, vec2 rot, float dev, inout float L, inout vec3 C, inout
  float cov, float op){
  vec2 d = p-R.xy, q = vec2(rot.x*d.x+rot.y*d.y, -rot.y*d.x+rot.x*d.y);
  float sd = box(q, R.zw), a = smoothstep(.7, -.7, sd)*op;
  if (sd>190.) return;
  float sh = exp(-max(sd, 0.)/(16.*uScale))*.62*op*(1.-a);
  L *= 1.-sh;
  C *= 1.-sh*.7;
  float m = min(R.z, R.w)*.085;
  vec2 uv = q/(R.zw-m)*.5+.5;
  vec3 t = texture(im, clamp(uv, 0., 1.)).rgb;
  float in_ = smoothstep(.8, -.8, box(q, R.zw-m));
  float y = dot(t, vec3(.26, .62, .12));
  y = pow(y, 1.12);
  float D = 1.-y;
  float g = clamp(dev*1.75 - (1.-D)*.72, 0., 1.);
  g = g*g*(3.-2.*g);
  float r = mix(.97, mix(.035, .97, y), g*in_);
  L = mix(L, r, a);
  C = mix(C, mix(vec3(.955, .955, .945), t, in_), a);
  cov = max(cov, a);
  exposed = mix(exposed, in_, a);
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y*uDpr-gl_FragCoord.y)/uDpr, u = vec2(px.x/uRes.x,
    1.-px.y/uRes.y);
  vec2 e = 1.25/uSize;
  float h = H(u), hl = H(u-vec2(e.x, 0.)), hr = H(u+vec2(e.x, 0.)), hd = H(u-vec2(0., e.y)), hu
    = H(u+vec2(0., e.y));
  vec2 g = vec2(hr-hl, hd-hu)*.5;
  float lap = (hl+hr+hd+hu-4.*h);
  vec2 w = px/uScale;
  float tt = uTime;
  g += .0105*vec2(sin(w.y*.034+tt*1.1+1.7*sin(w.x*.013+tt*.5)),
    cos(w.x*.029-tt*.9+1.6*sin(w.y*.016-tt*.4))) + .0045*vec2(sin(w.y*.093-tt*1.9+w.x*.031),
    cos(w.x*.084+tt*1.7+w.y*.027));
  g /= 1.+length(g)*.95;
  vec2 p = px + g*58.*uScale;
  float s = p.x/uRes.x;
  vec2 lp = uLamp.xy;
  float fall = 1./(1.+pow(length((p-lp)/vec2(uRes.x*.86, uRes.y*1.0)), 2.)*1.55);
  /* Bottom of the tray with its ribs */
  float rib = p.x*.0 + p.y;
  float per = 44.*uScale;
  float ph = fract(rib/per), rr = smoothstep(.0, .09, ph)*smoothstep(.30, .20, ph);
  float bot = .175 + .080*rr + .030*smoothstep(.30, .36, ph)*smoothstep(.5, .4, ph);
  vec3 cb = vec3(.905, .912, .915) + .035*rr - .03*smoothstep(.28, .32, ph)*smoothstep(.42, .36,
    ph);
  float dev = texture(uState, u).b;
  float L = bot;
  vec3 C = cb;
  float cov = 0.;
  if (uMix<1.) paper(uPrintA, p, uRectA, uTurnA, 1., L, C, cov, 1.-uMix);
  paper(uPrintB, p, uRectB, uTurnB, dev, L, C, cov, smoothstep(0., .35, uMix));
  /* Name as paper letters on the bottom of the tray */
  vec2 tu = p/uRes;
  float tm = texture(uText, tu).r, ts = textureLod(uText, tu - vec2(-7., 9.)*uScale/uRes,
    3.2).r;
  L *= 1.-.55*ts*(1.-tm);
  L = mix(L, .93, tm);
  C *= 1.-.28*ts*(1.-tm);
  /* With the lights on: white like a photogram on the photo, dark elsewhere */
  C *= 1.-.45*smoothstep(0., .5, ts)*exposed*(1.-tm);
  C = mix(C, mix(vec3(.10, .095, .10), vec3(.97, .965, .95), exposed), tm);
  float ca = clamp(1. - lap*3.4, .45, 2.4);
  float lit = fall*ca;
  vec3 n = normalize(vec3(-g*.62, 1.));
  vec3 r = vec3(2.*n.z*n.xy, 2.*n.z*n.z-1.);
  vec2 hit = px + r.xy/max(r.z, .2)*uRes.y*.60;
  float ld = box(hit-lp, uLamp.zw)-uLamp.w*1.4;
  float sp = smoothstep(11.*uScale, -7.*uScale, ld) + .20*exp(-max(ld, 0.)/(34.*uScale)) +
    .07*exp(-max(ld, 0.)/(120.*uScale));
  /* The lamp must not outshine the letters */
  sp *= 1.-.9*tm;
  float fr = .030 + .97*pow(1.-n.z, 5.)*4.;
  float sheen = clamp((-g.y*.9-g.x*.5), 0., 1.)*.10;
  float R = L*lit*1.34 + sp*1.55 + sheen*fall + fr*.05;
  vec3 red = ramp(R);
  vec3 day = C*(.80+.24*fall)*mix(1., ca, .42) + sp*.62 + sheen*.5;
  day = mix(day, day*vec3(.985, .995, 1.), .6);
  day = pow(clamp(day, 0., 1.), vec3(1.02));
  vec3 c = mix(red, day, uLight);
  c = mix(c, vec3(1., .97, .95), uFlash);
  c = mix(c, uPage, smoothstep(uBottom, 1., px.y/uRes.y)*step(uBottom, .999));
  c = mix(c, uPage, uTop*smoothstep(.17, .01, px.y/uRes.y)*(1.-uLight));
  c += (hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)*mix(.030, .010, uLight)*(.4+R);
  o = vec4(c, 1.);
}
`
