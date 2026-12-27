/** Keyboard of a grand piano, path traced and averaged over many frames */
export const pianoFragment = `
uniform sampler2D uPrevious, uName;
uniform vec2 uRes, uTarget;
uniform float uDpr, uGathered, uBoardMemory, uDay, uLens, uFocus;
uniform int uFrame;
uniform vec3 uEye, uForward, uRight, uUp;
uniform float uFocal;
uniform vec4 uKeys[22];
/* Frames that still count around every key */
uniform vec4 uMemory[22];
uniform vec3 uColorA, uColorB, uLightA, uLightB, uSpotA, uSpotB;
uniform vec4 uField;
const float LENGTH = 6.38, BLACK_HEIGHT = .50, BASE_WIDTH = .29, TOP_WIDTH = .205, FRONT_LOW =
  -2.26, FRONT_HIGH = -2.50, PIVOT = 9.4, TRAVEL = .42;
uvec3 pcg(uvec3 v){
  v = v*1664525u+1013904223u;
  v.x += v.y*v.z;
  v.y += v.z*v.x;
  v.z += v.x*v.y;
  v ^= v>>16u;
  v.x += v.y*v.z;
  v.y += v.z*v.x;
  v.z += v.x*v.y;
  return v;
}

/* Steps for eleven draws, broken parts of square roots of primes. Every pixel starts somewhere
   else and then walks evenly through all directions, which calms down far sooner than chance. */
const vec3 STEPS[11] = vec3[11](vec3(.41421356, .73205081, .23606798), vec3(.64575131, .31662479,
  .60555128), vec3(.12310563, .35889894, .79583152), vec3(.38516481, .56776436, .08276253),
  vec3(.40312424, .55743852, .85565460), vec3(.28010989, .68114575, .81024968), vec3(.18535277,
  .42614977, .54400375), vec3(.88819442, .11043358, .43398113), vec3(.84885780, .04987562,
  .14889157), vec3(.34408043, .44030651, .63014581), vec3(.26942767, .44552314, .70469991));
int draws = 0;
vec3 random3(){
  int k = min(draws++, 10);
  vec3 start = vec3(pcg(uvec3(uvec2(gl_FragCoord.xy), uint(k))))/4294967295.;
  return fract(start+float(uFrame&4095)*STEPS[k]);
}

float pressed(int k){
  return k<0||k>87 ? 0. : uKeys[k>>2][k&3];
}

int whiteKey(int w){
  int X = w+5, o = X/7, d = X-7*o;
  int s = d<3 ? d*2 : d*2-1;
  return 12*o+s-9;
}

float blackX(int j){
  int o = j/5, b = j-5*o;
  return float(7*o-5) + (b==0?.903:b==1?2.097:b==2?3.854:b==3?5.:6.146);
}

int blackKey(int j){
  int o = j/5, b = j-5*o;
  return 12*o+(b==0?1:b==1?3:b==2?6:b==3?8:10)-9;
}

int blackBefore(float x){
  float X = x+5.;
  int o = int(floor(X/7.));
  float f = X-7.*float(o);
  return 5*o + int(step(.903, f)+step(2.097, f)+step(3.854, f)+step(5., f)+step(6.146, f));
}

/* Black keys: bevelled boxes */
float blackKeys(vec3 ro, vec3 rd, float tm, bool anyHit, out vec3 n){
  n = vec3(0.);
  float iy = 1./(abs(rd.y)<1e-5?1e-5:rd.y), t0 = (BLACK_HEIGHT-ro.y)*iy, t1 = (-.4-ro.y)*iy;
  if (t0>t1){
    float h = t0;
    t0 = t1;
    t1 = h;
  }
  float iz = 1./(abs(rd.z)<1e-5?1e-5:rd.z), z0 = (FRONT_LOW-ro.z)*iz, z1 = (-LENGTH-ro.z)*iz;
  if (z0>z1){
    float h = z0;
    z0 = z1;
    z1 = h;
  }
  t0 = max(max(t0, z0), 0.);
  t1 = min(min(t1, z1), tm);
  if (t0>=t1) return 1e9;
  float xa = ro.x+rd.x*t0, xb = ro.x+rd.x*t1, xl = min(xa, xb)-BASE_WIDTH, xr = max(xa,
    xb)+BASE_WIDTH;
  int j0 = blackBefore(xl);
  float best = 1e9;
  const float sl = .5071903;
  /* length of the slanted normals */
  for (int i=0;i<5;i++){
    int j = j0+i;
    if (j<4) continue;
    if (j>39) break;
    float cx = blackX(j);
    if (cx>xr) break;
    float sh = .36*pressed(blackKey(j));
    vec3 o2 = vec3(ro.x-cx, ro.y+sh, ro.z);
    float a = 0., b = t1;
    vec3 na = vec3(0.);
    bool valid = true;
    for (int e=0;e<4;e++){
      vec3 pn = e==0 ? vec3(0., 1., 0.) : e==1 ? vec3(BLACK_HEIGHT, BASE_WIDTH-TOP_WIDTH, 0.)/sl
        : e==2 ? vec3(-BLACK_HEIGHT, BASE_WIDTH-TOP_WIDTH, 0.)/sl : vec3(0., .4327, .9015);
      float pd = e==0 ? BLACK_HEIGHT : e<3 ? BLACK_HEIGHT*BASE_WIDTH/sl : .9015*FRONT_LOW;
      float dn = dot(rd, pn), di = pd-dot(o2, pn);
      if (abs(dn)<1e-6){
        if (di<0.) valid = false;
        continue;
      }
      float t = di/dn;
      if (dn<0.){
        if (t>a){
          a = t;
          na = pn;
        }
      }  else b = min(b, t);
    }
    if (valid && a<b && a>1e-4 && a<best){
      best = a;
      if (anyHit) return a;
      vec3 q = o2+rd*a, m2 = vec3(0.);
      float w = 0.;
      for (int e=0;e<4;e++){
        vec3 pn = e==0 ? vec3(0., 1., 0.) : e==1 ? vec3(BLACK_HEIGHT, BASE_WIDTH-TOP_WIDTH,
          0.)/sl : e==2 ? vec3(-BLACK_HEIGHT, BASE_WIDTH-TOP_WIDTH, 0.)/sl : vec3(0., .4327,
          .9015);
        if (dot(pn, na)>.999) continue;
        float pd = e==0 ? BLACK_HEIGHT : e<3 ? BLACK_HEIGHT*BASE_WIDTH/sl : .9015*FRONT_LOW;
        float r = 1.-clamp((pd-dot(q, pn))/.060, 0., 1.);
        m2 += pn*r*r*.9;
      }
      n = normalize(na+m2);
    }
  }
  return best;
}

/* White keys: kind 1 surface, 2 front, 3 side, 4 gap */
float whiteKeys(vec3 ro, vec3 rd, out vec3 n, out int kind){
  n = vec3(0., 1., 0.);
  kind = 0;
  if (ro.z>0. && rd.z<0.){
    float t = -ro.z/rd.z;
    vec3 q = ro+rd*t;
    if (q.x>0. && q.x<52.){
      float h = -TRAVEL*pressed(whiteKey(int(q.x)));
      if (q.y<=h && q.y>-.98){
        float f = fract(q.x), d = min(f, 1.-f);
        kind = d<.018 ? 4 : 2;
        float o = h-q.y;
        n = normalize(vec3((f<.5?-1.:1.)*pow(1.-clamp((d-.018)/.05, 0., 1.), 2.)*.7,
          pow(1.-clamp(o/.06, 0., 1.), 2.)*1.1, 1.));
        return t;
      }
    }
  }
  if (rd.y>=0.) return 1e9;
  float t = -ro.y/rd.y;
  if (t<=0.) return 1e9;
  if (ro.z>0. && rd.z<0.) t = max(t, -ro.z/rd.z);
  vec3 q = ro+rd*t;
  if (q.x<0.||q.x>=52.) return 1e9;
  int i = int(floor(q.x));
  int sg = rd.x>0. ? 1 : -1;
  for (int k=0;k<3;k++){
    if (i<0||i>51) return 1e9;
    float s = TRAVEL*pressed(whiteKey(i));
    float tt = -(ro.y+s*(ro.z+PIVOT)/PIVOT)/(rd.y+s*rd.z/PIVOT);
    q = ro+rd*tt;
    if (int(floor(q.x))==i){
      if (q.z>0.||q.z<-LENGTH) return 1e9;
      float f = fract(q.x), d = min(f, 1.-f);
      kind = d<.018 ? 4 : 1;
      n = normalize(vec3((f<.5?-1.:1.)*pow(1.-clamp((d-.018)/.055, 0., 1.), 2.)*.75, 1.,
        pow(1.-clamp(-q.z/.07, 0., 1.), 2.)*1.1));
      return tt;
    }
    float xb = float(rd.x>0. ? i+1 : i), tb = (xb-ro.x)/rd.x;
    vec3 r = ro+rd*tb;
    float sn = TRAVEL*pressed(whiteKey(i+sg));
    if (r.y < -sn*(r.z+PIVOT)/PIVOT){
      if (r.z>0.||r.z<-LENGTH) return 1e9;
      kind = 3;
      n = vec3(float(-sg), 0., 0.);
      return tb;
    }
    i += sg;
  }
  return 1e9;
}

/* Kinds: 1 to 4 white, 5 black, 6 lacquered fallboard, 7 felt, 8 lacquered rail */
float trace(vec3 ro, vec3 rd, bool board, out vec3 n, out int kind){
  kind = 0;
  n = vec3(0.);
  vec3 m;
  int a;
  float t = 1e9, u = whiteKeys(ro, rd, m, a);
  if (u>1e-3 && u<t){
    t = u;
    n = m;
    kind = a;
  }
  u = blackKeys(ro, rd, t, false, m);
  if (u<t){
    t = u;
    n = m;
    kind = 5;
  }
  if (board && rd.z<0.){
    u = (-LENGTH-ro.z)/rd.z;
    if (u>1e-3 && u<t){
      float y = ro.y+rd.y*u;
      if (y>-.6){
        t = u;
        kind = y<.13 ? 7 : 6;
        n = normalize(vec3(0., .045, 1.));
      }
    }
  }
  if (rd.y<0.){
    u = (-.66-ro.y)/rd.y;
    vec3 q = ro+rd*u;
    if (u>1e-3 && u<t && q.z>.10 && q.z<1.15){
      t = u;
      kind = 8;
      n = normalize(vec3(0., 1., pow(clamp((q.z-1.03)/.12, 0., 1.), 2.)*1.4 -
        pow(1.-clamp((q.z-.10)/.05, 0., 1.), 2.)));
    }
  }
  if (rd.z<0. && ro.z>1.15){
    u = (1.15-ro.z)/rd.z;
    float y = ro.y+rd.y*u;
    if (u>1e-3 && u<t && y<-.66){
      t = u;
      kind = 8;
      n = normalize(vec3(0., pow(1.-clamp((-.66-y)/.12, 0., 1.), 2.)*1.2, 1.));
    }
  }
  return t;
}

bool blocked(vec3 p, vec3 d, float tm){
  vec3 m;
  if (blackKeys(p, d, tm, true, m)<tm) return true;
  if (d.z<0.){
    float t = (-LENGTH-p.z)/d.z;
    if (t<tm) return true;
  }
  return false;
}

vec3 scatter(vec3 n, vec3 z){
  float a = 6.2831853*z.x, r = sqrt(z.y);
  vec3 t = normalize(abs(n.y)<.9 ? cross(n, vec3(0., 1., 0.)) : cross(n, vec3(1., 0., 0.))), b =
    cross(n, t);
  return normalize(t*cos(a)*r + b*sin(a)*r + n*sqrt(max(0., 1.-z.y)));
}

/* Direct light from one of the two softboxes */
vec3 softbox(bool a, vec3 z, vec3 p, vec3 n){
  vec3 m = a ? uLightA : uLightB, l = m+vec3((z.y-.5)*(a?11.:9.), 0., (z.z-.5)*2.6)-p;
  float d2 = dot(l, l), d = sqrt(d2);
  l /= d;
  float c = max(dot(n, l), 0.);
  if (c<=0. || l.y<=0.) return vec3(0.);
  if (blocked(p+n*.004, l, d)) return vec3(0.);
  return (a?uColorA:uColorB)*mix(1., .42, uDay)*c*l.y*260./d2;
}

/* One of them picked at random, good enough for reflections */
vec3 directLight(vec3 p, vec3 n){
  vec3 z = random3();
  return softbox(z.x<.5, z, p, n)*2.;
}

/* Both, for everything seen directly */
vec3 bothLights(vec3 p, vec3 n){
  vec3 z = random3();
  return softbox(true, z, p, n)+softbox(false, z.yzx, p, n);
}

/* What shines from outside. The lamps can be left out, so that none of them is seen behind text. */
vec3 surroundings(vec3 p, vec3 r, bool lamps){
  vec3 c = mix(vec3(.010, .0095, .0095)*(1.+.8*r.y), vec3(.82, .83, .84)+.22*max(r.y, 0.),
    uDay);
  if (lamps && r.y>.02){
    vec3 q = p+r*((uLightA.y-p.y)/r.y)-uLightA;
    c += uColorA*7.*smoothstep(6.6, 4.6, abs(q.x))*smoothstep(2.1, .9, abs(q.z));
    q = p+r*((uLightB.y-p.y)/r.y)-uLightB;
    c += uColorB*7.*smoothstep(5.6, 3.8, abs(q.x))*smoothstep(2.1, .9, abs(q.z));
  }
  return c;
}

vec3 material(int kind, vec3 p){
  if (kind==1) return vec3(.78, .745, .68);
  if (kind==2) return vec3(.70, .665, .60)*(p.y<-.17 ? .80 : 1.);
  if (kind==3) return vec3(.55, .42, .28);
  if (kind==5) return vec3(.013, .012, .012);
  if (kind==7) return vec3(.30, .012, .018);
  return vec3(.006);
}

float lettering(vec2 q, float w){
  vec2 u = (q-uField.xy)/uField.zw;
  if (u.x<=0.||u.x>=1.||u.y<=0.||u.y>=1.) return 0.;
  return smoothstep(.35, .65, textureLod(uName, vec2(u.x, 1.-u.y), w).r);
}

/* Band of light above the fallboard, only visible as gloss on the keys */
vec3 glossBand(vec3 q, vec3 r){
  if (r.z>-.02) return vec3(0.);
  float k = (-LENGTH-q.z)/r.z, y = q.y+r.y*k, x = q.x+r.x*k;
  vec3 f = mix(uColorA, uColorB, smoothstep(12., 34., x));
  vec3 c = f*3.4*smoothstep(7.2, 8.2, y)*smoothstep(11.6, 9.8, y);
  c += vec3(.95, .66, .30)*.42*lettering(vec2(x, y), 2.5)*step(0., y);
  return c*(1.-uDay);
}

/* Simple lighting for reflected points */
vec3 simpleLight(int kind, vec3 p, vec3 n){
  if (kind==0) return vec3(0.);
  if (kind==4) return vec3(.002);
  vec3 a = material(kind, p);
  if (kind==6||kind==8) a = mix(a, vec3(.80, .795, .78), uDay);
  vec3 e = directLight(p, n);
  vec3 d = scatter(n, random3());
  float o = blocked(p+n*.004, d, 5.) ? 0. : 1.;
  e += mix(vec3(.018, .017, .017), vec3(.86, .865, .87), uDay)*o;
  return a*e;
}

float memory(int k){
  return k<0||k>87 ? 1e3 : uMemory[k>>2][k&3];
}

/* Only pixels near a key that has just moved have to forget quickly */
float memoryAt(float x){
  int w = int(floor(x)), j = blackBefore(x-1.);
  float m = 1e3;
  for (int i=-1;i<2;i++) if (w+i>=0 && w+i<52) m = min(m, memory(whiteKey(w+i)));
  for (int i=0;i<3;i++) if (j+i>=4 && j+i<40) m = min(m, memory(blackKey(j+i)));
  return m;
}

void main(){
  vec3 z = random3();
  vec2 px = vec2(gl_FragCoord.x+z.x-.5, uRes.y*uDpr-gl_FragCoord.y+z.y-.5)/uDpr, p =
    (px-uTarget)/uRes.y;
  vec3 rd = normalize(uForward*uFocal+uRight*p.x-uUp*p.y);
  vec3 ro = uEye;
  {
    vec3 y = random3();
    float a = 6.2831853*y.x, r = sqrt(y.y)*uLens;
    vec3 f = ro+rd*(uFocus/dot(rd, uForward));
    ro += (uRight*cos(a)+uUp*sin(a))*r;
    rd = normalize(f-ro);
  }
  vec3 n;
  int kind;
  float t = trace(ro, rd, true, n, kind);
  vec3 c = vec3(0.);
  if (t<1e8){
    vec3 q = ro+rd*t;
    float cs = clamp(-dot(rd, n), 0., 1.);
    float F = pow(1.-cs, 5.);
    if (kind==4) c = vec3(.0015);
    else if (kind==7){
      c = simpleLight(7, q, n)*(.55+.45*noise(q.xy*vec2(38., 60.)));
    }  else {
      float brass = 0.;
      vec3 nn = n;
      if (kind==6){
        vec2 u = (q.xy-uField.xy)/uField.zw;
        if (u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){
          u.y = 1.-u.y;
          float w = t/(uFocal*uRes.y*uDpr)/uField.z*2048.;
          float l = max(log2(w), 0.);
          brass = smoothstep(.35, .65, textureLod(uName, u, l).r);
          vec2 e = vec2(1.6)/vec2(textureSize(uName, 0));
          vec2 g = vec2(textureLod(uName, u+vec2(e.x, 0.), 1.).r-textureLod(uName, u-vec2(e.x,
            0.), 1.).r, textureLod(uName, u-vec2(0., e.y), 1.).r-textureLod(uName, u+vec2(0.,
            e.y), 1.).r);
          nn = normalize(n-vec3(g*.42, 0.));
        }
      }
      float ra = kind==6||kind==8 ? .006 : kind==5 ? .16 : .11;
      if (brass>.5) ra = .12;
      vec3 r = reflect(rd, nn);
      r = normalize(r+(random3()-.5)*2.*ra*(.4+cs));
      if (dot(r, n)<=0.) r = reflect(rd, n);
      vec3 n2;
      int a2;
      float t2 = trace(q+n*.004, r, kind!=6, n2, a2);
      vec3 sp = t2<1e8 ? simpleLight(a2, q+r*t2, n2) + (a2==5||a2==6||a2==8 ? surroundings(q,
        reflect(r, n2), true)*.05 : vec3(0.)) : surroundings(q, r, kind!=6||brass>.5);
      if (kind!=6 && kind!=8 && (a2==6||t2>1e8)) sp += glossBand(q, r);
      if (brass>.5){
        vec3 F0 = mix(vec3(.95, .66, .30), vec3(.007), uDay);
        vec3 v = -rd;
        vec3 h1 = normalize(normalize(uSpotA-q)+v), h2 = normalize(normalize(uSpotB-q)+v);
        float brushed = .80+.40*noise(vec2(q.x*3., q.y*150.));
        float s1 = pow(max(dot(nn, h1), 0.), 46.), s2 = pow(max(dot(nn, h2), 0.), 46.);
        vec3 fl = mix(vec3(1., .93, .82), uColorA, .25)*s1*1.5+mix(vec3(1., .95, .88), uColorB,
          .25)*s2*1.2;
        c = F0*(sp*2.2+fl*brushed*(1.-uDay)+.035);
        c += mix(vec3(0.), sp*.022, uDay);
      }  else {
        vec3 a = material(kind, q);
        float f0 = .045;
        if (kind==6||kind==8){
          a = mix(a, vec3(.80, .795, .78), uDay);
          f0 = .085;
        }
        vec3 e = bothLights(q, n);
        vec3 d = scatter(n, random3());
        float o = blocked(q+n*.004, d, 5.) ? 0. : 1.;
        e += mix(vec3(.018, .017, .017), vec3(.80, .805, .81), uDay)*o;
        float fr = f0+(1.-f0)*F*(kind==6||kind==8?1.:.55);
        c = a*e*(1.-fr)+sp*fr;
      }
    }
  }
  c = min(c, vec3(12.));
  /* Tells the filter what belongs together: the kind of surface, which way it faces, which key */
  float surface = t<1e8 ? float(kind)+n.y*.45+(kind<5 ? .3*mod(floor(ro.x+rd.x*t), 2.) : 0.) : 0.;
  vec4 previous = texelFetch(uPrevious, ivec2(gl_FragCoord.xy), 0);
  float frames = min(uGathered, t<1e8 && kind<6 ? memoryAt(ro.x+rd.x*t) : uBoardMemory);
  o = mix(previous, vec4(c, surface), 1./frames);
}
`

/**
 * Takes the grain out of a picture that has only gathered a few frames. Averages
 * neighbours that lie on the same surface and are about as bright.
 */
export const calmFragment = `
uniform sampler2D uSource;
uniform float uStep, uStrength, uLast;
float tone(vec3 c){
  float l = dot(c, vec3(.3, .59, .11));
  return sqrt(l/(1.+l));
}

void main(){
  ivec2 p = ivec2(gl_FragCoord.xy), last = textureSize(uSource, 0)-1;
  vec4 middle = texelFetch(uSource, p, 0);
  float own = tone(middle.rgb);
  vec3 sum = middle.rgb;
  float weights = 1.;
  for (int y=-2;y<=2;y++) for (int x=-2;x<=2;x++){
    if (x==0 && y==0) continue;
    vec4 c = texelFetch(uSource, clamp(p+ivec2(x, y)*int(uStep), ivec2(0), last), 0);
    float surface = abs(c.a-middle.a)*9., light = (tone(c.rgb)-own)/uStrength;
    float w = exp(-float(x*x+y*y)*.28-surface*surface-light*light);
    sum += c.rgb*w;
    weights += w;
  }
  /* Post processing reads the alpha channel as the share in the glow */
  o = vec4(sum/weights, uLast>.5 ? 1. : middle.a);
}
`
