/** Lies in front of the wall, in units of the scene. The camera is 7 away. */
export const FIGURE_DEPTH = 1
export const TITLE_DEPTH = 0.075
export const MAX_LIGHTS = 6

/** Plaster: slope in two directions, brightness */
export const plasterFragment = `
uniform vec2 uSize;
float h(vec2 p){
  float a = fbm(p*vec2(.55,.8));
  float k = noise(p*43.)*.5+noise(p*91.)*.5;
  float z = fbm(p*vec2(3.2,5.)+11.);
  return a*.060 + k*.0040 + z*.024;
}
void main(){
  vec2 p = gl_FragCoord.xy/uSize*vec2(12.,7.5);
  float e = .010, m = h(p);
  vec2 g = vec2(h(p+vec2(e,0.))-m, h(p+vec2(0.,e))-m)/e;
  o = vec4(g, .90+.16*(fbm(p*2.3+5.)-.5)+.05*(noise(p*90.)-.5), 1.);
}
`

/**
 * A cut out figure in front of a wall. Each light throws it onto the wall in its
 * colour, where all of them meet it gets white. Area lights with soft edges,
 * averaged over many frames.
 */
export const lightsFragment = `
uniform sampler2D uBefore, uFigure, uTitle, uPlaster;
uniform vec2 uRes, uCenter;
uniform float uDpr, uAlpha, uDay, uFocal, uLens, uTitleShade;
uniform int uFrame, uCount;
uniform vec3 uCamera, uAim, uBalance, uTone;
uniform vec4 uFigureArea, uTitleArea; /* left, bottom, width, height */
uniform vec3 uLight[${MAX_LIGHTS}], uTitleLight[${MAX_LIGHTS}], uColor[${MAX_LIGHTS}], uTint[${MAX_LIGHTS}];
uniform float uOn[${MAX_LIGHTS}];
const float FIGURE = ${FIGURE_DEPTH.toFixed(3)}, TITLE = ${TITLE_DEPTH.toFixed(3)};

uvec3 pcg(uvec3 v){
  v = v*1664525u+1013904223u;
  v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y;
  v ^= v>>16u;
  v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y;
  return v;
}
int drawn = 0;
vec3 chance(){
  drawn++;
  return vec3(pcg(uvec3(uvec2(gl_FragCoord.xy), uint(uFrame*29+drawn))))/4294967295.;
}

/* Below its lower edge the figure goes on */
vec4 figure(vec2 q, float l){
  vec2 u = vec2((q.x-uFigureArea.x)/uFigureArea.z, 1.-(q.y-uFigureArea.y)/uFigureArea.w);
  if (u.x<=0.||u.x>=1.||u.y<=0.) return vec4(0.);
  u.y = min(u.y, .995);
  return textureLod(uFigure, u, l);
}
float title(vec2 q, float l){
  vec2 u = (q-uTitleArea.xy)/uTitleArea.zw;
  if (u.x<=0.||u.x>=1.||u.y<=0.||u.y>=1.) return 0.;
  return smoothstep(.3, .7, textureLod(uTitle, vec2(u.x,1.-u.y), l).r);
}
vec3 disc(float r){
  vec3 z = chance();
  float a = 6.2831853*z.x;
  r *= sqrt(z.y);
  return vec3(cos(a)*r, sin(a)*r, 0.);
}
float cone(vec3 w, int i){
  float k = smoothstep(.66, .985, dot(w, normalize(uLight[i]-uAim)));
  return k*(.35+.65*k);
}
/* Light on the figure itself, balanced to white */
vec3 front(vec3 p, vec3 n){
  vec3 e = vec3(0.);
  for (int i=0;i<uCount;i++){
    vec3 l = uLight[i]-p;
    float d2 = dot(l,l);
    vec3 w = l/sqrt(d2);
    e += uColor[i]*uBalance*max(dot(n,w),0.)*cone(w,i)*30./d2;
  }
  return e;
}

void main(){
  vec3 z = chance();
  vec2 px = vec2(gl_FragCoord.x+z.x-.5, uRes.y*uDpr-gl_FragCoord.y+z.y-.5)/uDpr;
  vec2 p = (px-uCenter)/uRes.y;
  vec3 rd = vec3(p.x,-p.y,-uFocal), ro = uCamera;
  {
    vec3 y = disc(uLens);
    float f = (ro.z-FIGURE)/uFocal;
    vec3 q = ro+rd*f;
    ro.xy += y.xy;
    rd = (q-ro)/f;
  }
  vec3 c;
  float w = chance().x;
  bool hit = false;

  /* Front of the figure, behind it the edge where it is cut */
  vec3 q = ro+rd*((ro.z-FIGURE)/uFocal);
  vec4 b = figure(q.xy, 0.);
  if (w<b.a){
    vec3 a = pow(b.rgb, vec3(2.2));
    c = a*mix(front(q,vec3(0.,0.,1.))*1.16, vec3(1.)*(.80+.20*uTone), uDay);
    hit = true;
  } else for (int i=1;i<4;i++){
    float zz = FIGURE-.020*float(i);
    vec3 k = ro+rd*((ro.z-zz)/uFocal);
    if (w<figure(k.xy,0.).a){
      vec2 g = vec2(
        figure(k.xy+vec2(.02,0.),2.).a-figure(k.xy-vec2(.02,0.),2.).a,
        figure(k.xy+vec2(0.,.02),2.).a-figure(k.xy-vec2(0.,.02),2.).a);
      vec3 n = normalize(vec3(-g*2.,.35));
      c = vec3(.80,.77,.72)*mix(front(k,n)*1.2, vec3(.62), uDay);
      hit = true;
      break;
    }
  }

  if (!hit){
    vec3 k = ro+rd*((ro.z-TITLE)/uFocal);
    w = chance().x;
    if (w<title(k.xy,0.)){
      c = mix(uTone*(.92+.10*smoothstep(-1.,2.,k.y)), vec3(.010), uDay);
      hit = true;
    } else {
      k = ro+rd*((ro.z-TITLE+.024)/uFocal);
      if (w<title(k.xy,0.)){
        c = mix(uTone*.26, vec3(.05), uDay);
        hit = true;
      }
    }
  }

  if (!hit){
    vec3 k = ro+rd*(ro.z/uFocal);
    vec3 h = textureLod(uPlaster, (k.xy+vec2(6.,3.75))/vec2(12.,7.5), 0.).xyz;
    vec3 n = normalize(vec3(-h.xy*.60,1.)), e = vec3(0.), f = vec3(1.);
    for (int i=0;i<uCount;i++){
      if (uOn[i]<.002) continue;
      vec3 r = disc(.105), s = uLight[i]+r, l = s-k;
      float d2 = dot(l,l);
      vec3 v = l/sqrt(d2);
      float ke = cone(v,i), m = figure(mix(s,k,(s.z-FIGURE)/s.z).xy,1.).a;
      vec3 s2 = uTitleLight[i]+r;
      float m2 = title(mix(s2,k,(s2.z-TITLE)/s2.z).xy,1.);
      vec3 v2 = normalize(s2-k);
      e += uColor[i]*(max(dot(n,v),0.)*ke*30./d2*(m+.045) + max(dot(n,v2),0.)*m2*uTitleShade);
      f *= mix(vec3(1.), uTint[i], clamp(m*(.55+.45*ke)+m2,0.,1.)*uOn[i]*.72);
    }
    vec3 am = chance();
    float r = 1.1*sqrt(am.x), a = 6.2831853*am.y;
    float ao = 1.-.30*figure(k.xy+vec2(cos(a),sin(a))*r-vec2(0.,.12),3.).a;
    vec3 day = h.z*(.955-.45*(n.x*.5+n.y*-.8))*f*ao*vec3(.90,.895,.885);
    c = mix(h.z*(e*.50+.0030), day, uDay);
  }

  c = min(c, vec3(8.));
  vec3 before = texelFetch(uBefore, ivec2(gl_FragCoord.xy), 0).rgb;
  o = vec4(mix(before,c,uAlpha),1.);
}
`
