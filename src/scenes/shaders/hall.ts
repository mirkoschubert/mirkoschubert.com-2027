/** The dark hall: doors, wall and the wet floor */
export const hallFragment = `
uniform sampler2D uRoom0, uRoom1, uRoom2, uRoom3, uRoom4, uRoom5, uRoom6, uRoom7;
uniform vec4 uDoor[8]; /* left, right, top, brightness */
flat in vec3 vAverage[8];
uniform int uCount;
uniform vec2 uRes, uRoomSize;
uniform float uDpr, uFloor, uTime, uDay, uSway;
uniform vec3 uEye, uZoom; /* the eye: x, height, distance */
vec3 room(int i, vec2 uv, float l){
  uv = clamp(uv, vec2(.002), vec2(.998));
  vec3 c;
  if (i==0) c = textureLod(uRoom0, uv, l).rgb;
  else if (i==1) c = textureLod(uRoom1, uv, l).rgb;
  else if (i==2) c = textureLod(uRoom2, uv, l).rgb;
  else if (i==3) c = textureLod(uRoom3, uv, l).rgb;
  else if (i==4) c = textureLod(uRoom4, uv, l).rgb;
  else if (i==5) c = textureLod(uRoom5, uv, l).rgb;
  else if (i==6) c = textureLod(uRoom6, uv, l).rgb;
  else c = textureLod(uRoom7, uv, l).rgb;
  return lin(c);
}

/* Looking through the opening: x in pixels, y is the height above the floor. The room fills it to the edge. */
vec3 door(int i, vec2 q, float l, out float inside){
  vec4 d = uDoor[i];
  inside = 0.;
  float h = uFloor-d.z;
  if (q.x<d.x||q.x>d.y||q.y<0.||q.y>h) return vec3(0.);
  inside = 1.;
  float middle = (d.x+d.y)*.5;
  return room(i, vec2(.5+(q.x-middle-uSway)/uRoomSize.x, q.y/uRoomSize.y), l)*d.w;
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y*uDpr-gl_FragCoord.y)/uDpr;
  px = (px-uZoom.xy)/uZoom.z+uZoom.xy;
  vec3 c = vec3(0.);
  float Y = uFloor-px.y;
  if (Y>=0.){
    bool in_ = false;
    for (int i=0;i<uCount;i++){
      float d;
      vec3 t = door(i, vec2(px.x, Y), 0., d);
      if (d>.5){
        c = t;
        in_ = true;
      }
    }
    if (!in_){
      float plaster = .75+.5*fbm(px*.012)*(.8+.4*noise(px*.6));
      for (int i=0;i<uCount;i++){
        vec4 d = uDoor[i];
        vec2 e = max(vec2(max(d.x-px.x, px.x-d.y), d.z-px.y), 0.);
        float r = length(e);
        float br = clamp((d.y-d.x)/120., 0., 1.);
        vec3 a = vAverage[i]*d.w*br;
        c += a*plaster*(.030*exp(-r/26.)+.020*exp(-r/120.));
      }
    }
  }  else {
    float y = -Y;
    float t = uEye.y/(uEye.y+y);
    vec2 F = vec2(uEye.x+(px.x-uEye.x)*t, uEye.z*(1.-t));
    vec2 w = F*.011;
    float k1 = fbm(w*1.4+3.), k2 = noise(w*vec2(22., 34.)), k3 = fbm(w*vec2(5., 7.));
    float rough = mix(.55, 1.35, smoothstep(.35, .62, k1));
    float near = F.y;
    vec3 sp = vec3(0.);
    for (int j=0;j<7;j++){
      float f = (float(j)+hash(gl_FragCoord.xy+float(j)*3.1))/7.-.5;
      float yy = y*(1.+f*(.10+.55*rough*min(1., y/160.))) + f*6.;
      float xx = px.x + (k2-.5)*(1.5+y*.030) +
        (hash(gl_FragCoord.yx+float(j))-.5)*(1.+y*.055*rough);
      for (int i=0;i<uCount;i++){
        float d;
        vec3 a = door(i, vec2(xx, yy), 1.2+min(4.2, y*.016*rough), d);
        sp += a;
      }
    }
    sp /= 7.;
    float fresnel = .20+.55*pow(1.-uEye.y/length(vec3(uEye.y, uEye.z-F.y, px.x-uEye.x)), 3.);
    c = sp*fresnel*(1.18-.45*k3)*exp(-y/520.);
    for (int i=0;i<uCount;i++){
      vec4 d = uDoor[i];
      float z = near+14.;
      float h = uFloor-d.z;
      float th = atan((d.y-F.x)/z)-atan((d.x-F.x)/z);
      float v = 1.-z/sqrt(z*z+h*h);
      c += vAverage[i]*d.w*th*.3183*v*.23*(.62+.55*k1)*(.85+.3*k2);
    }
  }
  if (uDay>.001){
    vec3 g = vec3(0.);
    if (Y>=0.){
      bool in_ = false;
      for (int i=0;i<uCount;i++){
        float d;
        vec3 t = door(i, vec2(px.x, Y), 0., d);
        if (d>.5){
          g = film(t*1.12);
          in_ = true;
        }
      }
      if (!in_){
        g = vec3(.86, .857, .85)*(.96+.05*fbm(px*.012));
        g *= .90+.10*smoothstep(0., 260., Y);
        for (int i=0;i<uCount;i++){
          vec4 d = uDoor[i];
          vec2 e = max(vec2(max(d.x-px.x, px.x-d.y), d.z-px.y), 0.);
          g += vAverage[i]*.05*exp(-length(e)/60.);
        }
      }
    }  else {
      float y = -Y;
      float t = uEye.y/(uEye.y+y);
      vec2 F = vec2(uEye.x+(px.x-uEye.x)*t, uEye.z*(1.-t));
      float k = fbm(F*vec2(.05, .06));
      vec3 sp = vec3(0.);
      float da = 0.;
      for (int j=0;j<5;j++){
        float f = (float(j)+hash(gl_FragCoord.xy+float(j)))/5.-.5;
        for (int i=0;i<uCount;i++){
          float d;
          vec3 a = door(i, vec2(px.x+(hash(gl_FragCoord.yx+float(j))-.5)*y*.05, y*(1.+f*.5)),
            1.6+min(4., y*.018), d);
          sp += a;
          da += d;
        }
      }
      g = mix(vec3(.72, .718, .71)*(.95+.10*k), film(sp/max(da, 1.)*1.1),
        .30*da/5.*exp(-y/260.));
    }
    c = mix(c, g, uDay);
  }
  o = vec4(c, 1.);
}
`

/**
 * Averages the light of every room once per frame. Takes points on a grid, because
 * the smallest mip level of a texture is no true average: unless its sides are powers
 * of two, drivers may drop rows on the way down.
 */
export const hallVertex = `
uniform sampler2D uRoom0, uRoom1, uRoom2, uRoom3, uRoom4, uRoom5, uRoom6, uRoom7;
flat out vec3 vAverage[8];
vec3 average(sampler2D room){
  float level = log2(max(float(textureSize(room, 0).x)/8., 1.));
  vec3 sum = vec3(0.);
  for (int i=0;i<64;i++) sum += textureLod(room, (vec2(i%8, i/8)+.5)/8., level).rgb;
  return lin(sum/64.)*6.;
}

void main(){
  vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
  gl_Position = vec4(p*2.-1., 0., 1.);
  vAverage[0] = average(uRoom0);
  vAverage[1] = average(uRoom1);
  vAverage[2] = average(uRoom2);
  vAverage[3] = average(uRoom3);
  vAverage[4] = average(uRoom4);
  vAverage[5] = average(uRoom5);
  vAverage[6] = average(uRoom6);
  vAverage[7] = average(uRoom7);
}
`

/** A room without a scene of its own: just light */
export const blankFragment = `
uniform vec2 uSize;
uniform float uTime;
void main(){
  vec2 u = gl_FragCoord.xy/uSize;
  float a = .80+.20*fbm(u*vec2(5., 7.)+uTime*.02);
  float w = .55+.45*smoothstep(.0, .9, u.y);
  o = vec4(vec3(.93, .91, .88)*a*w*mix(.75, 1., smoothstep(.0, .5, 1.-abs(u.x-.5))), 1.);
}
`
