/** LED tickers around the corner of a building at night */
export const tickerFragment = `
uniform sampler2D uAtlas;
uniform vec2 uRes, uAtlasSize;
uniform float uDpr, uTime, uDay;
uniform vec4 uRow[10]; /* bottom, height, row in the atlas, offset */
uniform vec4 uRowLook[10]; /* length, brightness, diodes high */
uniform int uCount;
uniform vec4 uCamera; /* x, y, z, focal length */
uniform vec2 uBend, uTarget;
uniform vec3 uColor;
/* The atlas holds 4 by 4 pixels for every diode, in rows of 1024 diodes */
vec2 at(int k, float x, float y){
  vec4 b = uRow[k];
  x = mod(x+b.w, uRowLook[k].x);
  float line = b.z+floor(x/1024.);
  return vec2(mod(x, 1024.)*4., line*128.+clamp(y, .5, uRowLook[k].z-.5)*4.)/uAtlasSize;
}

/* Smooth letters behind a fine grid. px is the size of a diode in pixels. */
float led(int k, vec2 q, float px){
  float a = textureLod(uAtlas, at(k, q.x, q.y), clamp(log2(4./max(px, .02))-.25, 0., 7.)).r;
  float bulb = smoothstep(.62, .30, length(fract(q)-.5));
  /* Squared, because the light is linear here: otherwise every soft edge turns white */
  return a*a*mix(1., .45+.75*bulb, smoothstep(4., 9., px)*.8);
}

float density(int k, float x, float l){
  return textureLod(uAtlas, at(k, x, uRowLook[k].z*.5), l+2.).r;
}

float wall(vec3 ro, vec3 rd, out float s, out vec3 n){
  vec3 nl = normalize(vec3(-uBend.x, 0., 1.)), nr = normalize(vec3(uBend.y, 0., 1.));
  float tl = -dot(ro, nl)/dot(rd, nl), tr = -dot(ro, nr)/dot(rd, nr), t = 1e9;
  vec3 a = ro+rd*tl, b = ro+rd*tr;
  if (tl>0. && a.x<=0.){
    t = tl;
    s = -length(a.xz);
    n = nl;
  }
  if (tr>0. && b.x>0. && tr<t){
    t = tr;
    s = length(b.xz);
    n = nr;
  }
  return t;
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y*uDpr-gl_FragCoord.y)/uDpr, p = (px-uTarget)/uRes.y;
  p.y = -p.y;
  vec3 ro = uCamera.xyz, rd = normalize(vec3(p, -uCamera.w));
  vec3 c = vec3(0.);
  float s;
  vec3 n;
  float t = wall(ro, rd, s, n);
  float tb = rd.y<0. ? -ro.y/rd.y : 1e9;
  if (t<tb){
    vec3 h = ro+rd*t;
    float y = h.y, pxw = uRes.y*uDpr*uCamera.w/t, cw = abs(dot(rd, n));
    bool inside = false;
    float gr = 0.;
    for (int k=0;k<uCount;k++){
      vec4 b = uRow[k];
      float e = b.y/uRowLook[k].z;
      float dy = max(b.x-y, y-b.x-b.y);
      if (dy<=0.){
        vec2 q = vec2(s/e, (b.x+b.y-y)/e);
        float pe = e*pxw*mix(cw, 1., .35);
        float a = led(k, q, pe);
        float bulb = smoothstep(.44, .34, length(fract(q)-.5));
        c += uColor*uRowLook[k].y*a*1.6;
        c += vec3(.0105, .0110, .0125)*mix(.6, .25+bulb, smoothstep(2.2, 4.5, pe));
        c += uColor*uRowLook[k].y*density(k, q.x, 3.4)*.05;
        inside = true;
        float r = min(y-b.x, b.x+b.y-y);
        c *= smoothstep(0., .010, r)*.96+.04;
      }  else gr += density(k, s/e,
        4.4)*uRowLook[k].y*(exp(-dy*9.)*.8+exp(-dy*2.6)*.22)*smoothstep(0., .04, b.y);
    }
    if (!inside){
      vec2 f = vec2(s/.34, y/.36), z = floor(f), g = abs(fract(f)-.5);
      float window = smoothstep(.425, .405, g.x)*smoothstep(.40, .375, g.y);
      for (int k=0;k<uCount;k++){
        vec4 b = uRow[k];
        if ((z.y+.93)*.36>b.x && (z.y+.07)*.36<b.x+b.y) window = 0.;
      }
      float st = .55+.45*noise(vec2(s, y)*26.)*noise(vec2(s, y)*5.+3.);
      c += uColor*gr*mix(.115*st, .030, window);
      c += uColor*gr*.12*smoothstep(.018, .0, abs(g.y-.392))*(1.-window);
      float z1 = hash(z+sign(s)*3.7);
      float an = step(.955, z1)*window;
      c += mix(vec3(1., .70, .38), vec3(.95, .92, .80),
        hash(z+9.))*an*(.10+.10*hash(z+5.))*(.55+.45*smoothstep(-.4, .4,
        fract(f.y)-.5))*(.7+.3*smoothstep(.10, .14, abs(fract(f.x*1.)-.5)));
    }
    c *= exp(-t*.045);
  }  else if (tb<1e8){
    vec3 F = ro+rd*tb;
    float nk = fbm(F.xz*1.35+vec2(4., 1.));
    float puddle = smoothstep(.40, .56, nk);
    float grain = noise(F.xz*58.), ripple = noise(F.xz*vec2(13., 7.)+vec2(uTime*.25, 0.));
    float sig = mix(.30, .045, puddle);
    vec3 nn = normalize(vec3((noise(F.xz*7.+2.)-.5)*mix(.10, .018, puddle) + (ripple-.5)*.016,
      1., 0.));
    vec3 r = reflect(rd, nn);
    float s2;
    vec3 n2;
    float t2 = wall(F, r, s2, n2);
    float fres = .10+.90*pow(1.-max(-rd.y, 0.), 4.);
    if (t2<1e8){
      float y = F.y+r.y*t2;
      float sp = 0.;
      for (int k=0;k<uCount;k++){
        vec4 b = uRow[k];
        float e = b.y/uRowLook[k].z, m = b.x+b.y*.5, br = b.y*.5;
        float sg = sig*(.35+t2*.30);
        float prof = smoothstep(-sg, sg, y-m+br)*(1.-smoothstep(-sg, sg, y-m-br));
        float d = mix(density(k, s2/e, 3.8), textureLod(uAtlas, at(k, s2/e, (b.x+b.y-y)/e),
          3.5+sig*5.).r, puddle*.85);
        sp += d*prof*uRowLook[k].y;
      }
      c += uColor*sp*fres*mix(.42, 1.35, puddle)*(.75+.5*grain*(1.-puddle));
    }
    float df = 0.;
    for (int k=0;k<uCount;k++){
      vec4 b = uRow[k];
      df += density(k, F.x/(b.y/uRowLook[k].z), 5.)*uRowLook[k].y*b.y/(1.+pow(length(vec2(F.z,
        b.x)), 2.)*1.4);
    }
    c += uColor*df*.085*(.55+.45*grain)*(1.-puddle*.6);
    c *= exp(-tb*.03);
  }
  c += uColor*.0016;
  if (uDay>.001){
    vec3 g = mix(vec3(.90, .905, .91), vec3(.97), smoothstep(-.1, .7, rd.y));
    if (t<tb){
      vec3 h = ro+rd*t;
      float y = h.y, pxw = uRes.y*uDpr*uCamera.w/t, cw = abs(dot(rd, n));
      float so = n.x<0. ? .92 : .74;
      vec3 w = vec3(.62, .62, .615)*so*(.93+.08*noise(vec2(s, y)*24.));
      vec2 f = vec2(s/.34, y/.36), z = floor(f), a2 = abs(fract(f)-.5);
      float window = smoothstep(.425, .405, a2.x)*smoothstep(.40, .375, a2.y);
      w = mix(w, vec3(.30, .32, .34)*(.75+.5*hash(z)), window*.9);
      for (int k=0;k<uCount;k++){
        vec4 b = uRow[k];
        float e = b.y/uRowLook[k].z, dy = max(b.x-y, y-b.x-b.y);
        if (dy<=0.){
          vec2 q = vec2(s/e, (b.x+b.y-y)/e);
          float a = led(k, q, min(e*pxw*mix(cw, 1., .35), 2.2));
          w = mix(vec3(.955, .955, .95)*mix(1., so, .25), vec3(.020, .020, .024), sqrt(a));
        }  else w *= 1.-.16*exp(-dy*60.)*step(y, b.x);
      }
      g = mix(w, g, 1.-exp(-t*.012));
    }  else if (tb<1e8){
      vec3 F = ro+rd*tb;
      float nk = fbm(F.xz*1.35+vec2(4., 1.));
      g = vec3(.70, .70, .69)*(.90+.14*noise(F.xz*40.))*(.93+.10*nk);
      g *= 1.-.34*exp(-max(abs(F.x)*-uBend.x*0.-F.z, 0.)*1.4)*step(F.z, 0.)*0.;
    }
    c = mix(c, g, uDay);
  }
  o = vec4(c, 1.);
}
`
