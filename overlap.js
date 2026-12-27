/* =====================================================================
   AI Model Strengths — how the shared area of the radar shapes looks (Settings, Overlap)
   Drawn by its own small WebGL canvas and laid onto the chart under the outlines.
   ===================================================================== */
'use strict';

const OVERLAPS = [['plain', 'Standard'], ['end', 'End portal'], ['burst', 'Light burst'], ['boxes', 'Stacked boxes'], ['leaves', 'Leaf window'], ['rippled', 'Rippled'], ['panes', 'Rippled panes']];
const GLASS = { burst: 1, boxes: 2, leaves: 3, rippled: 4, panes: 5 };

// Layers of drifting specks. Every shape is added into a mask canvas, so the shader only reads how many cover a pixel.
const FS_PORTAL = `#version 300 es
precision highp float;
uniform sampler2D uMask; uniform vec2 uRes; uniform float uT, uQ, uFade; out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ return .55*noise(p)+.3*noise(p*2.1)+.15*noise(p*4.3); }
const vec3 END[16] = vec3[](vec3(.022,.098,.111), vec3(.012,.096,.089), vec3(.028,.102,.100), vec3(.047,.110,.115), vec3(.065,.118,.097), vec3(.064,.087,.124),
  vec3(.085,.112,.166), vec3(.097,.154,.091), vec3(.106,.131,.195), vec3(.098,.110,.187), vec3(.134,.138,.149), vec3(.070,.243,.236), vec3(.197,.143,.215),
  vec3(.047,.315,.322), vec3(.205,.390,.302), vec3(.081,.315,.661));
// 15 layers of square specks, each turned, scaled and drifting differently, fixed to the screen
vec3 sky(vec2 s){
  vec3 sum = END[0]*(.22 + .2*fbm(s/260. + uT*.02));
  for(int i=1;i<16;i++){
    float L=float(i), a=radians((L*L*4321. + L*9.)*2.);
    vec2 uv = mat2(cos(a),sin(a),-sin(a),cos(a)) * (s/2000.) * max(4.5-L/4., 1.9)*2.;
    uv += vec2(17./L, (2.+L/1.5)*uT*.0028);
    vec2 cell = mod(floor(uv*128.),256.), big = mod(floor(uv*64.),256.);
    float v = step(.962, hash(cell+L*19.)) * (.3+.7*hash(cell*1.7+L));
    v = max(v, step(.988, hash(big+L*7.)) * .9);
    sum += v*END[i]*2.1;
  }
  return sum;
}
float cover(vec2 px){ return smoothstep(1.2, 1.8, texture(uMask, px/uRes).r*255./8.); }
void main(){
  float c = cover(gl_FragCoord.xy); if(c<=0.){ o=vec4(0); return; }
  float near = 0.; // share of the surroundings that is also overlap; less than 1 means the border is close
  for(int i=0;i<8;i++){ float a=float(i)*.7854; vec2 d=vec2(cos(a),sin(a))*uQ; near += cover(gl_FragCoord.xy+d*3.) + cover(gl_FragCoord.xy+d*8.); }
  float rim = clamp((1.-near/16.)*2., 0., 1.);
  vec3 col = sky(vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y)/uQ) + vec3(.25,.75,.65)*rim*.45;
  float al = c*.94*uFade;
  o = vec4(min(col*.68, 1.)*al, al);
}`;

// Glass. Each number of layers has its own cut: the more shapes overlap, the finer the pattern and the deeper the colour.
// Shapes are looked up by angle: uEdge holds, per shape (row) and spoke sector (column), the outline edge crossing that sector.
const fsGlass = fx => `#version 300 es
#define FX ${fx}
precision highp float; precision highp sampler2D;
uniform sampler2D uBg, uEdge, uCol; uniform int uM, uN; uniform float uT, uQ, uS, uFade; uniform vec2 uO, uRes;
out vec4 o;
float gH[8]; int gN = 0; // hues of the models covering this pixel
float gSc = 1.; vec2 gOff = vec2(0);
vec2 home(vec2 v){ return (v-gOff)/gSc; } // pattern space back to chart space, for the lights and the chart behind
float h1(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
vec2 h2(vec2 p){ vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.xx+a.yz)*a.zy); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
const mat2 M2 = mat2(.8,.6,-.6,.8);
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*ns(p); p=M2*p*2.03+7.7; a*=.5; } return v/.9375; }
vec3 hsv(float h, float s, float v){ vec3 k=clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.); return v*mix(vec3(1), k, s); }
float hueOf(vec3 c){ float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b)), d=max(mx-mn,1e-4);
  float h = mx==c.r ? (c.g-c.b)/d : mx==c.g ? 2.+(c.b-c.r)/d : 4.+(c.r-c.g)/d; return fract(h/6.); }
// walks round the hues of the models that overlap here, through the colours between them
float modelHue(float x){ x=fract(x)*float(gN); int i=min(int(x),gN-1); float a=gH[i], b=gH[(i+1)%gN]; return a + (fract(b-a+.5)-.5)*smoothstep(.1,.9,fract(x)); }
vec3 film(vec3 c){ return 1.-exp(-c); }
vec3 chartAt(vec2 v){ return texture(uBg, (home(v)*uS*uQ+uO)/uRes).rgb; }
// x: distance to the pane border, y: random per pane; id: cell
vec2 panes(vec2 x, out vec2 id){
  vec2 n=floor(x), f=fract(x), mg, mr; float md=8.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 c=vec2(i,j), r=c+.12+.76*h2(n+c)-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=c; } }
  float bd=8.;
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 c=mg+vec2(i,j), r=c+.12+.76*h2(n+c)-f; if(dot(mr-r,mr-r)>1e-4) bd=min(bd, dot(.5*(mr+r), normalize(r-mr))); }
  id=n+mg; return vec2(bd, h1(id+3.1));
}
float bump(vec2 v){ vec2 w=v+13.*(vec2(ns(v*.03),ns(v*.03+8.))-.5); return .62*fbm(w*vec2(.034,.022)) + .30*ns(w*vec2(.085,.06)+3.) + .08*ns(w*.2); }

#if FX == 1
// dichroic panels with light bursting through
vec3 burst(vec2 v){
  float w=58., pan=floor(v.x/w), px=fract(v.x/w)*w, pr=h1(vec2(pan,4.));
  vec2 s = v + vec2((pr-.5)*26., (h1(vec2(pan,9.))-.5)*34.);
  vec2 L = vec2(70.+18.*sin(uT*.13), 10.+14.*sin(uT*.17)), d = home(s)-L; float r=length(d), a=atan(d.y,d.x);
  vec2 warp = vec2(fbm(s*.011+uT*.03), fbm(s*.011+9.-uT*.025))-.5;
  float rays = fbm(vec2(a*9., r*.006-uT*.04)) ; rays = pow(smoothstep(.35,.85,rays),1.4);
  float fleck = fbm(vec2(s.x*.022, s.y*.075)+warp*3.5+pr*20.);
  float fine = fbm(vec2(s.x*.055, s.y*.30)+warp*5.+pr*7.);
  float patch_ = fbm(s*.017+warp*2.6+pr*3.);
  float hue = .155 - max(r-55.,0.)*.00150 - (fleck-.5)*.42 - (patch_-.5)*.50 + (pr-.5)*.10 + uT*.004;
  float glow = exp(-r/150.);
  float I = .05 + .85*glow*(.45+rays) + 1.25*pow(smoothstep(.42,.80,fleck),1.5)*(.35+smoothstep(.3,.7,patch_)) + .75*pow(smoothstep(.5,.82,fine),2.)*smoothstep(.32,.62,patch_) + .32*rays*exp(-r/260.);
  I *= .55 + .75*smoothstep(.22,.6,patch_);
  vec3 c = hsv(hue, .92, 1.)*I*1.25;
  c += hsv(hue+.42, .85, 1.)*pow(smoothstep(.55,.86,fbm(vec2(s.x*.03,s.y*.05)-warp*4.+40.)),1.6)*1.1;
  c += vec3(1.,.93,.75)*glow*glow*glow*.55;
  c += chartAt(v+warp*26.)*1.6;
  float seam = min(px, w-px);
  c *= .78+.22*smoothstep(0.,5.,seam);
  c += (hsv(hue+.1,.35,1.)*.5+.12)*smoothstep(1.1,.2,abs(seam-.7))*(.35+glow);
  return film(c*.62)*.80;
}
#define GLASS burst
#endif
#if FX == 2
// stacked acrylic boxes
float segd(vec2 p, vec2 a, vec2 b){ vec2 e=b-a, w=p-a; return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.)); }
vec3 boxes(vec2 v){
  vec3 col = vec3(.030,.034,.048) + chartAt(v)*1.2;
  float px = gSc/uS;
  for(int k=0;k<min(2+gN,8);k++){
    float K=float(k), sz = 178.-K*13.; vec2 off = h2(vec2(K,71.))*sz + vec2(sin(uT*.10+K*1.7), cos(uT*.08+K*2.3))*(2.+K*.7);
    vec2 g2=(v+off)/sz, id=floor(g2), f=(fract(g2)-.5)*sz; vec2 r=h2(id+K*17.), r2=h2(id+K*31.+5.);
    if(r2.x<.10) continue;
    vec2 dp = vec2(.11,-.085)*sz, hs = sz*(vec2(.21)+.18*r), c = (r2-.5)*(sz*.86-2.*hs-abs(dp))*.9 - dp*.5;
    vec2 q=f-c, q3=q-dp;
    vec2 A=abs(q)-hs, B=abs(q3)-hs; float fa=max(A.x,A.y), fb=max(B.x,B.y);
    vec2 ctr=id*sz-off; float x = ctr.x*.00125+ctr.y*.0005+.25+(r.x-.5)*.30;
    float hue = modelHue(x)+(r.y-.5)*.13; vec3 t = hsv(hue, .90, 1.);
    // hull of front and back face: the sides
    float side=0.; for(int i=1;i<4;i++){ vec2 C=abs(q-dp*float(i)*.25)-hs; if(max(C.x,C.y)<0.) side=1.; }
    float aa=.8*px;
    float F=smoothstep(aa,-aa,fa), G=smoothstep(aa,-aa,fb); side=max(side, max(F,G));
    float lit = .55+.45*smoothstep(hs.y,-hs.y,q.y) ;
    col = mix(col, col*(t*.92+.10), side*.60) + t*side*.10*lit;
    col = mix(col, col*(t*.9+.12), F*.50) + t*F*.24*lit;
    col += t*G*.06;
    float sh = pow(max(0., 1.-abs(dot(q/hs, normalize(vec2(1.,.8)))+.35-.5*r.x)*3.2), 2.); col += (t*.5+.5)*F*sh*.11;
    float ef=abs(fa), eb=abs(fb); float w=.75*max(px,.8);
    float e = smoothstep(w+aa,w-aa*.4,ef)*.85 + smoothstep(w+aa,w-aa*.4,eb)*.42;
    e += exp(-max(-fa,0.)/2.6)*F*.30;
    vec2 h=hs; float cd=min(min(segd(q,h,h+dp),segd(q,-h,-h+dp)),min(segd(q,vec2(h.x,-h.y),vec2(h.x,-h.y)+dp),segd(q,vec2(-h.x,h.y),vec2(-h.x,h.y)+dp)));
    e += smoothstep(w+aa,w-aa*.4,cd)*.5;
    col += (t*.72+.28)*e*.62;
  }
  vec2 L=home(v)-vec2(60.,-120.); col *= .85+.75*exp(-dot(L,L)/52000.);
  return film(col*.80)*.74;
}
#define GLASS boxes
#endif
#if FX == 3
// leaded glass with leaves
vec3 paneGlass(vec2 v, float hue, float sat, float h, float lead){
  float a=h*6.283; vec2 u = vec2(dot(v,vec2(cos(a),sin(a))), dot(v,vec2(-sin(a),cos(a))));
  float wv = fbm(v*.02+h*31.);
  float st = fbm(vec2(u.x*.014, u.y*.075+wv*2.2)+h*50.), cl = fbm(v*.016+h*9.);
  vec2 S = home(v)-vec2(60.*sin(uT*.07), -30.+40.*cos(uT*.09));
  float back = .50 + .85*exp(-dot(S,S)/42000.) + .45*(fbm(v*.0085+uT*.018)-.4);
  float V = .16 + 1.25*smoothstep(.24,.78,.55*st+.45*cl);
  float H = hue + (st-.5)*.12 + (h-.5)*.075;
  vec3 c = hsv(H, sat*(1.-.45*smoothstep(.6,.86,st)), 1.)*V;
  c += hsv(H-.02,.45,1.)*pow(smoothstep(.45,.9,.5*st+.5*wv),2.5)*.9;
  c *= back*(.72+.5*h);
  c *= .38+.62*smoothstep(0.,11.,lead);
  return c;
}
float leafR(float th, out float vd, out float vl, out float sid){
  float r=.24; vd=9.; vl=1.; sid=0.;
  for(int i=0;i<5;i++){
    float A = i==0?0.:i==1?.92:i==2?-.92:i==3?1.95:-1.95, L = i==0?1.:i<3?.88:.58, W = i==0?.60:i<3?.62:.66;
    float x = th-A, ax=abs(x);
    float t = max(0.,1.-ax/W); float rr = L*(.40+.60*pow(t,1.55)) + L*.055*(1.-abs(fract(ax*4.6)*2.-1.))*step(.04,ax)*step(ax,W);
    if(ax<W && rr>r) r=rr;
    if(ax<vd){ vd=ax; vl=L; sid=float(i)*2.+step(0.,x); }
  }
  return r;
}
vec3 leaves(vec2 v){
  float px=gSc/uS, lead=99., hue, sat=.92, h; float best=-1.; vec3 c;
  vec2 id; vec2 w = v + (vec2(fbm(v*.02),fbm(v*.02+5.))-.5)*16.; vec2 pn=panes(w/40., id); lead=pn.x*40.; h=pn.y;
  hue = modelHue(h1(id+8.)*.999)+.07*(h-.5)+.06; sat=.80; float dim=.62;
  const float CELL=108.; vec2 n=floor(v/CELL);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 ci=n+vec2(i,j), r=h2(ci+21.), r2=h2(ci+57.); float pr=r2.x; if(pr<best) continue;
    float S=82.+26.*r2.y; vec2 q=v-(ci+.5+(r-.5)*.62)*CELL; if(dot(q,q)>S*S*1.08) continue;
    float a=(r.x*3.+r.y)*6.283+.05*sin(uT*.2+pr*9.); q=mat2(cos(a),sin(a),-sin(a),cos(a))*q/S;
    float R=length(q), th=atan(q.x,q.y), vd,vl,sid,d1,d2,d3; float rr=leafR(th,vd,vl,sid); if(R>rr) continue;
    float dr=(leafR(th+.012,d1,d2,d3)-rr)/.012; float fd=(rr-R)/sqrt(1.+min(dr*dr/max(R*R,.02),14.))*S;
    best=pr;
    float vein = R<vl ? sin(min(vd,1.5))*R*S : 99.; float along=R*cos(vd);
    float c1=vl*(.36+.16*h1(ci+sid)), c2=vl*(.66+.10*h1(ci+sid+4.)); float slant=R*sin(min(vd,1.5))*.55;
    float cut=min(abs(along-slant-c1),abs(along-slant-c2))*S*.88;
    float ring=step(c1,along-slant)+step(c2,along-slant);
    lead=min(min(fd,vein),cut); h=h1(ci*3.+sid*1.7+ring*5.3);
    int mi=int(h1(ci+91.)*float(gN))%gN; float mix_=h1(ci+13.);
    hue=gH[mi] + (mix_-.5)*.13 - .035*ring + .04; sat=.97; dim=1.12;
  }
  c = paneGlass(v, hue, sat, h, lead)*dim;
  c += chartAt(v)*.5;
  c = film(c*1.45)*.88;
  float lw=max(1.0, .9*px);
  return mix(vec3(.012,.010,.014), c, smoothstep(lw*.75, lw*.75+1.1*px, lead));
}
#define GLASS leaves
#endif
#if FX == 4
// rippled glass with coloured light behind
vec3 scene(vec2 v){
  vec2 w = v + 46.*(vec2(fbm(v*.007+uT*.02), fbm(v*.007+4.-uT*.02))-.5);
  float f=fbm(w*.0062+2.), f2=fbm(w*.013+30.);
  float hue = modelHue(f*2.3+.1) + (f2-.5)*.26;
  float r=length(home(v)-vec2(-40.,-50.)), r2=length(home(v)-vec2(120.,110.));
  float I=.20+.42*exp(-r*r/21000.)+.42*exp(-r2*r2/15000.)+.75*smoothstep(.45,.78,f2);
  vec3 c=hsv(hue,.93,1.)*I;
  vec2 G=w/64., gi=floor(G); float hh=h1(gi+3.); float dd=length(fract(G)-.5-(h2(gi)-.5)*.4);
  c += hsv(hue+(hh-.5)*.4,.55,1.)*smoothstep(.30,.02,dd)*step(.45,hh)*1.5;
  return c + chartAt(v)*2.2;
}
float wave(vec2 v){ vec2 w=v+30.*(vec2(ns(v*.012+uT*.03),ns(v*.012+8.-uT*.025))-.5); return .60*ns(w*vec2(.040,.022)) + .30*ns(M2*w*vec2(.062,.040)+3.) + .10*ns(w*.11+9.); }
vec3 rippled(vec2 v){
  const float e=1.1; float b=wave(v); vec2 N=vec2(wave(v+vec2(e,0.))-b, wave(v+vec2(0.,e))-b)/e;
  vec2 k=N*1900.; vec3 c=vec3(scene(v+k*.84).r, scene(v+k).g, scene(v+k*1.16).b);
  vec3 n=normalize(vec3(-N*34.,1.));
  float s1=pow(max(dot(n,normalize(vec3(-.42,-.62,.72))),0.),42.), s2=pow(max(dot(n,normalize(vec3(.55,.40,.75))),0.),26.);
  float focus=clamp(1.+(b-.5)*2.1,.25,1.9);
  c*=focus*(.62+.55*n.z);
  c+=vec3(1.,.97,.9)*s1*.95+hsv(modelHue(.6),.5,1.)*s2*.32;
  return film(c*.70)*.80;
}
#define GLASS rippled
#endif
#if FX == 5
// rippled panes: each a different glass, in thin lead
vec3 cathedral(vec2 v){
  vec2 id; vec2 w=v+(vec2(fbm(v*.013),fbm(v*.013+5.))-.5)*30.; vec2 pn=panes(w/66.,id); float lead=pn.x*66., h=pn.y, px=gSc/uS;
  vec2 s=v+h*900.; const float e=1.1; float b=bump(s); vec2 N=vec2(bump(s+vec2(e,0.))-b,bump(s+vec2(0.,e))-b)/e;
  N += normalize(v-(id+.5)*66.+1e-3)*.010*smoothstep(12.,0.,lead);
  vec2 x=v+N*900.; float a=h*6.283; float st=fbm(vec2(dot(x,vec2(cos(a),sin(a)))*.016, dot(x,vec2(-sin(a),cos(a)))*.06)+h*40.);
  float hue=modelHue(h1(id+8.)*.999)+(st-.5)*.16+(h-.5)*.10;
  vec2 S=home(x)-vec2(60.*sin(uT*.07),-20.+40.*cos(uT*.09)); float back=.42+1.15*exp(-dot(S,S)/36000.)+.5*(fbm(x*.01+uT*.02)-.4);
  vec3 c=hsv(hue,.96-.45*smoothstep(.62,.9,st),1.)*(.25+1.25*smoothstep(.25,.8,st))*back;
  vec3 n=normalize(vec3(-N*34.,1.)); float s1=pow(max(dot(n,normalize(vec3(-.42,-.62,.72))),0.),44.);
  c*=clamp(1.+(b-.5)*1.9,.3,1.8); c+=(hsv(hue,.35,1.))*s1*.8*(.5+back*.5);
  c*=.40+.60*smoothstep(0.,11.,lead); c+=chartAt(x)*.9; c=film(c*.80)*.82;
  float lw=max(1.3,1.*px); vec3 came=vec3(.014,.013,.017)+.10*smoothstep(.8*px+.5,0.,abs(lead-lw*.35));
  return mix(came,c,smoothstep(lw,lw+1.1*px,lead));
}
#define GLASS cathedral
#endif

float toEdge(vec2 p, vec4 s){ vec2 e=s.zw-s.xy, w=p-s.xy; return length(w-e*clamp(dot(w,e)/max(dot(e,e),1e-4),0.,1.)); }
float side(vec2 e, vec2 w){ return e.x*w.y-e.y*w.x; }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y), d = p-uO;
  int sec = int(mod(atan(d.y,d.x)+1.5707963, 6.2831853)/6.2831853*float(uN)); sec = min(sec, uN-1);
  int count = 0; float edge = 1e9;
  for(int m=0;m<uM;m++){
    vec4 s = texelFetch(uEdge, ivec2(sec,m), 0), col = texelFetch(uCol, ivec2(0,m), 0); bool inside = false;
    if(col.a<.5){ // outline that leaves out the centre (few scores): test every edge
      for(int j=0;j<uN;j++){ s = texelFetch(uEdge, ivec2(j,m), 0); edge = min(edge, toEdge(p,s));
        if((s.y>p.y)!=(s.w>p.y) && p.x < (s.z-s.x)*(p.y-s.y)/(s.w-s.y)+s.x) inside = !inside; }
      if(inside){ count++; if(gN<8) gH[gN++] = hueOf(col.rgb); }
      continue;
    }
    edge = min(edge, min(toEdge(p,s), min(toEdge(p,texelFetch(uEdge,ivec2((sec+1)%uN,m),0)), toEdge(p,texelFetch(uEdge,ivec2((sec+uN-1)%uN,m),0)))));
    vec2 e = s.zw-s.xy;
    if(side(e,p-s.xy)*side(e,uO-s.xy) > 0.){ count++; if(gN<8) gH[gN++] = hueOf(col.rgb); }
  }
  if(count<2){ o=vec4(0); return; }
  int n = min(count,6)-2; float t = min(float(n)/3.,1.);
  gSc = n==0 ? .74 : n==1 ? 1.08 : n==2 ? 1.46 : n==3 ? 1.9 : 2.4; gOff = vec2(137.,-91.)*float(n);
  vec2 v = d/(uQ*uS)*gSc + gOff; edge /= uQ;
  vec3 c = GLASS(v);
  // two sheets are pale and see-through, five are deep and dark
  float l = dot(c, vec3(.3,.55,.15));
  c = max(mix(vec3(l), c, mix(.86,1.18,t)), 0.);
  c = pow(c, vec3(mix(.86,1.34,t)))*mix(1.02,.92,t) + vec3(.03,.034,.04)*(1.-t);
  c *= .55+.45*smoothstep(0.,7.,edge);
  c += (c*.8+.10)*smoothstep(3.2,1.4,edge)*.8; // cut edge
  float al = mix(.84,.98,t)*uFade; o = vec4(clamp(c,0.,1.)*al, al);
}`;

let ovl = null, ovlBroken = false;
function initOverlap() {
  const cv = document.createElement('canvas'), mask = document.createElement('canvas');
  const g = cv.getContext('webgl2', { premultipliedAlpha: true }); if (!g) throw new Error('no webgl2');
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const tex = filter => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
    [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER].forEach(k => g.texParameteri(g.TEXTURE_2D, k, filter));
    [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(k => g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE)); return t; };
  return { cv, mask, g, mx: mask.getContext('2d'), progs: {}, par: g.getExtension('KHR_parallel_shader_compile'),
    img: tex(g.LINEAR), edge: tex(g.NEAREST), col: tex(g.NEAREST) };
}
// Only the chosen style is compiled, in the background where the browser can; until it is ready the standard look shows.
function overlapProg(key) {
  const { g, progs, par } = ovl; let e = progs[key];
  if (!e) {
    const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); return s; };
    const p = g.createProgram(), fs = sh(g.FRAGMENT_SHADER, key === 'end' ? FS_PORTAL : fsGlass(GLASS[key]));
    g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, fs); g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p);
    e = progs[key] = { p, fs, u: null };
  }
  if (!e.u) {
    if (par && !g.getProgramParameter(e.p, par.COMPLETION_STATUS_KHR)) return null;
    if (!g.getProgramParameter(e.p, g.LINK_STATUS)) throw new Error(g.getShaderInfoLog(e.fs) || g.getProgramInfoLog(e.p));
    const loc = {}; e.u = n => n in loc ? loc[n] : (loc[n] = g.getUniformLocation(e.p, n));
  }
  return e;
}
const SPOKE = []; ORD.forEach((ti, j) => { SPOKE[ti] = j; });
// does the outline go all the way round the centre? Not if it skips half the spokes or more
const goesRound = m => m.pts.every((p, i) => ((SPOKE[m.pts[(i + 1) % m.pts.length][2]] - SPOKE[p[2]] + N) % N) * 2 < N);
// for every sector between two spokes: the ends of the outline edge that crosses it (edges skip spokes without a score)
function sectorEdges(ms) {
  const out = new Float32Array(ms.length * N * 4);
  ms.forEach((m, row) => {
    const pts = m.pts, n = pts.length, round = goesRound(m); let k = n - 1;
    for (let j = 0; j < N; j++) {
      if (!round) k = Math.min(j, n - 1); // just the edges, one per column
      else if (SPOKE[pts[(k + 1) % n][2]] === j) k = (k + 1) % n;
      const a = pts[k], b = !round && j >= n ? a : pts[(k + 1) % n];
      out.set([a[0] * q, a[1] * q, b[0] * q, b[1] * q], (row * N + j) * 4);
    }
  });
  return out;
}
const overlapOn = () => LOOK.overlap !== 'plain' && (LOOK.overlap === 'end' || LOOK.overlap in GLASS) && !!gl && !softGL && !ovlBroken && view === 'radar' && !is3D() && (pies.length > 1 ? pies.some(s => s.size > 1) : sel.size > 1);
// ms: the models on the chart, with their outline points in page pixels
function drawOverlap(ms, fade, cx = 0, cy = 0) {
  ms = ms.filter(m => m.pts.length > 2); if (ms.length < 2) return;
  try {
    if (!ovl) ovl = initOverlap();
    const pr = overlapProg(LOOK.overlap); if (!pr) return;
    const { cv, mask, g, mx } = ovl, U = pr.u, w = cc.width, h = cc.height;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.viewport(0, 0, w, h); g.useProgram(pr.p);
    g.uniform2f(U('uRes'), w, h); g.uniform1f(U('uT'), performance.now() / 1000 % 3600); g.uniform1f(U('uQ'), q); g.uniform1f(U('uFade'), fade);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, ovl.img);
    if (LOOK.overlap === 'end') {
      if (mask.width !== w || mask.height !== h) { mask.width = w; mask.height = h; }
      mx.setTransform(1, 0, 0, 1, 0, 0); mx.globalCompositeOperation = 'source-over'; mx.fillStyle = '#000'; mx.fillRect(0, 0, w, h);
      mx.setTransform(q, 0, 0, q, 0, 0); mx.globalCompositeOperation = 'lighter'; mx.fillStyle = 'rgb(8,0,0)';
      ms.forEach(m => { mx.beginPath(); m.pts.forEach((p, j) => j ? mx.lineTo(p[0], p[1]) : mx.moveTo(p[0], p[1])); mx.closePath(); mx.fill(); });
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, mask); g.uniform1i(U('uMask'), 0);
    } else {
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, cc); g.uniform1i(U('uBg'), 0);
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, ovl.edge); g.uniform1i(U('uEdge'), 1);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, N, ms.length, 0, g.RGBA, g.FLOAT, sectorEdges(ms));
      g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, ovl.col); g.uniform1i(U('uCol'), 2);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 1, ms.length, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(ms.flatMap(m => [...m.rgb.map(Math.round), goesRound(m) ? 255 : 0])));
      const [ox, oy] = S(cx, cy);
      g.uniform1i(U('uM'), ms.length); g.uniform1i(U('uN'), N); g.uniform2f(U('uO'), ox * q, oy * q);
      g.uniform1f(U('uS'), Math.max(.05, R * cam.z * introE / 330)); // the glass scales and moves with the chart
    }
    g.drawArrays(g.TRIANGLES, 0, 3);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(cv, 0, 0); ctx.restore();
  } catch (e) { ovlBroken = true; console.warn('Overlap effect off:', e.message); }
}
