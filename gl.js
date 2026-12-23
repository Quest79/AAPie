/* =====================================================================
   AI Model Strengths — canvases & WebGL 2 shader pipeline
   ===================================================================== */
'use strict';

const stage = $('stage'), glc = $('gl'), ui = $('ui'), u = ui.getContext('2d');
const cc = document.createElement('canvas'), ctx = cc.getContext('2d');
// small animated layer (sparks, sweep flares): redrawn every frame instead of the full-size chart canvas
const fxc = document.createElement('canvas'), fx = fxc.getContext('2d');
let softGL = false, gl = null, P = {}, FB = {}, chartTex = null, fxTex = null, vao = null;
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const FS_DOWN = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float thr;
void main(){ vec3 c = texture(t,uv+px*vec2(-1.,-1.)).rgb + texture(t,uv+px*vec2(1.,-1.)).rgb + texture(t,uv+px*vec2(-1.,1.)).rgb + texture(t,uv+px*vec2(1.,1.)).rgb;
  c *= .25; float l = max(c.r, max(c.g, c.b)); c *= max(l - thr, 0.) / max(l, 1e-4) / (1. - thr); // only bright parts glow
  o = vec4(c,1.); }`;
const FS_BLUR = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 dir;
void main(){ vec3 c = texture(t,uv).rgb*.227027;
  c += (texture(t,uv+dir*1.3846).rgb + texture(t,uv-dir*1.3846).rgb)*.3162162;
  c += (texture(t,uv+dir*3.2308).rgb + texture(t,uv-dir*3.2308).rgb)*.0702703;
  o = vec4(c,1.); }`;
const FS_NEB = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform vec2 uRes, uPar; uniform vec3 uTint; uniform float uTime, uNeb;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x), mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
void main(){
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 np = (fc + uPar*.35)/uRes.y*2.2;
  float n = fbm(np + vec2(uTime*.012, -uTime*.008));
  float n2 = fbm(np*1.7 - vec2(uTime*.01, uTime*.006) + 4.);
  vec3 col = (mix(vec3(.10,.05,.22), uTint, .55)*smoothstep(.45,.95,n) + vec3(.02,.08,.13)*smoothstep(.5,1.,n2)) * uNeb * .6;
  o = vec4(col, 1.);
}`;
const FS_COMP = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D uChart, uB1, uB2, uNebTex, uFx;
uniform vec2 uRes, uPar, uMotion;
uniform vec3 uOrigin, uTint;
uniform vec4 uSweep;
uniform float uTime, uN, uBloom, uCA, uGrain, uScan, uVig, uNeb, uGrid, uStars, uSweepAmt, uPolar, uKick, uFxAmt;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
vec3 background(vec2 fc){
  vec2 q = fc/uRes.y;
  vec3 col = mix(vec3(.014,.016,.03), vec3(.028,.032,.056), q.y);
  if(uNeb > 0.) col += texture(uNebTex, uv).rgb;
  float dc = length(fc - uOrigin.xy)/(uOrigin.z*200.);
  col += uTint*.09*exp(-dc*dc*1.4)*uPolar;
  for(int L=0; L<2; L++){
    float cs = L==0 ? 70. : 130.;
    vec2 g = (fc + uPar*(L==0 ? .18 : .08))/cs, id = floor(g), f = fract(g)-.5;
    float r = h21(id + float(L)*17.);
    vec2 off = vec2(h21(id+3.1), h21(id+7.7)) - .5;
    float d = length(f - off*.8)*cs;
    float tw = .55 + .45*sin(uTime*(1.+r*3.) + r*40.);
    col += vec3(.75,.85,1.) * smoothstep(1.7,0.,d) * step(.55,r) * tw * (L==0 ? .9 : .5) * uStars;
  }
  vec2 w = (fc - uOrigin.xy)/uOrigin.z; float rr = length(w), pw = 1./uOrigin.z;
  float ring = abs(fract(rr/100.+.5)-.5)*100.;
  float a = atan(w.y,w.x) + 1.5707963, st = 6.2831853/uN;
  float da = abs(fract(a/st+.5)-.5)*st;
  float lines = (1.-smoothstep(0.,pw*1.3,ring))*.5 + (1.-smoothstep(0.,pw*1.3,da*rr))*.35;
  col += vec3(.35,.55,.95) * lines * smoothstep(232.,270.,rr) * exp(-rr/1500.) * uGrid * uPolar * .55;
  vec2 gg = abs(fract(w/50.+.5)-.5)*50.;
  col += vec3(.4,.6,1.) * (1.-smoothstep(0.,pw*1.7,length(gg))) * uGrid * (1.-uPolar) * .3;
  if(uSweepAmt > 0.){
    vec2 sv = fc - uSweep.xy; float sr = length(sv);
    float d2 = mod(uSweep.w - atan(sv.y,sv.x), 6.2831853);
    float mask = smoothstep(uSweep.z*1.01, uSweep.z*.93, sr) * smoothstep(0., uSweep.z*.08, sr);
    col += vec3(.3,.7,1.) * (exp(-d2*3.2)*.13 + smoothstep(.025,0.,d2)*.22) * mask * uSweepAmt;
  }
  return col;
}
void main(){
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 c = uv - .5;
  vec2 off = c*dot(c,c)*2.*uCA*.02 + uMotion/uRes;
  vec4 cr = texture(uChart, uv+off), cg = texture(uChart, uv), cb = texture(uChart, uv-off);
  vec3 bg = background(fc);
  vec3 col = vec3(bg.r*(1.-cr.a)+cr.r, bg.g*(1.-cg.a)+cg.g, bg.b*(1.-cb.a)+cb.b);
  vec3 bl = vec3(texture(uB1,uv+off*1.5).r*.7 + texture(uB2,uv+off*2.).r*1.1,
                 texture(uB1,uv).g*.7 + texture(uB2,uv).g*1.1,
                 texture(uB1,uv-off*1.5).b*.7 + texture(uB2,uv-off*2.).b*1.1);
  col += bl * uBloom * (1. + uKick*.5);
  if(uFxAmt > 0.){ vec2 g = 3./uRes; vec3 fg = texture(uFx,uv+vec2(g.x,0.)).rgb + texture(uFx,uv-vec2(g.x,0.)).rgb + texture(uFx,uv+vec2(0.,g.y)).rgb + texture(uFx,uv-vec2(0.,g.y)).rgb;
    col += (texture(uFx,uv).rgb + fg*.25*uBloom) * uFxAmt; }
  col *= 1. - uScan*.45*(.5+.5*sin(fc.y*2.0944));
  float v = smoothstep(1.3, .3, length(c*vec2(uRes.x/uRes.y,1.)));
  col *= mix(1., v, uVig);
  col += (h21(fc + fract(uTime*7.31)*317.) - .5) * uGrain * .2;
  o = vec4(clamp(col,0.,1.), 1.);
}`;
// copies a premultiplied texture onto the bound target (3D mode: lays the legend onto the 3D chart texture before bloom)
const FS_BLIT = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; void main(){ o = texture(t, uv); }`;

function initGL() {
  gl = glc.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  // CPU-only WebGL (e.g. Microsoft Basic Render Driver, SwiftShader): every full-res pixel costs CPU time, so render at a lower resolution
  { const e = gl.getExtension('WEBGL_debug_renderer_info'); softGL = !!e && /basic render|swiftshader|llvmpipe|softpipe|software/i.test(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)); }
  document.body.classList.toggle('softgl', softGL);
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = fs => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const un = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); un[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u: un }; };
  P = { down: prog(FS_DOWN), blur: prog(FS_BLUR), neb: prog(FS_NEB), comp: prog(FS_COMP), blit: prog(FS_BLIT) };
  vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  chartTex = mkTex(1, 1); fxTex = mkTex(1, 1); legTex = mkTex(1, 1);
}
// 3D mode: the 2D chart canvas is free, so the legend is drawn there, uploaded only when it changes,
// and laid onto the 3D chart texture (called by GL3D.render with its framebuffer bound)
let legTex = null, legTexKey = '';
function legendOnto3D() {
  const k = legendKey(); if (!k) return;
  if (k !== legTexKey) {
    legTexKey = k;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cc.width, cc.height); ctx.setTransform(q, 0, 0, q, 0, 0);
    drawLegend(ctx);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, legTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cc);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(P.blit.p); gl.bindVertexArray(vao);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, legTex); gl.uniform1i(P.blit.u.t, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function mkTex(w, h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
function mkFb(w, h) { w = Math.max(1, w); h = Math.max(1, h); const t = mkTex(w, h), f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
if (DATA_OK) {
  try { initGL(); } catch (e) { gl = null; console.warn('Shader effects off:', e.message); glc.replaceWith(cc); cc.id = 'gl'; $('nogl').hidden = false; }
}

let W = 0, H = 0, dpr = 1, q = 1, fq = .75;
function resize() {
  W = innerWidth; H = innerHeight; dpr = devicePixelRatio || 1; q = Math.min(Math.max(dpr, 1), LOOK.quality, softGL ? .75 : Infinity);
  const cw = Math.round(W * q), ch = Math.round(H * q);
  cc.width = cw; cc.height = ch;
  fq = Math.min(q, .75); fxc.width = Math.max(1, Math.round(W * fq)); fxc.height = Math.max(1, Math.round(H * fq));
  ui.width = Math.round(W * dpr); ui.height = Math.round(H * dpr);
  if (gl) {
    glc.width = cw; glc.height = ch;
    for (const k in FB) { gl.deleteFramebuffer(FB[k].f); gl.deleteTexture(FB[k].t); }
    FB = { A: mkFb(cw >> 2, ch >> 2), B: mkFb(cw >> 2, ch >> 2), C: mkFb(cw >> 3, ch >> 3), D: mkFb(cw >> 3, ch >> 3), N: mkFb(cw >> 2, ch >> 2) };
  }
  galCache = null;
  if (view === 'gallery' || view === 'cost') retarget(false);
  if (!userMoved) fitView(false);
  if (typeof markDirty === 'function') markDirty(true);
}

/* ---------------- WebGL composite ---------------- */
let tint = [.2, .3, .5], tintSettled = false;
function renderGL(uploadChart = true, srcTex = null, fxOn = false) {
  const cw = cc.width, ch = cc.height; if (!cw || !ch) return;
  const { A, B, C, D: E, N: NEB } = FB;
  const activeTex = srcTex || chartTex;
  gl.bindVertexArray(vao);
  if (uploadChart) {
    if (!srcTex) {
      gl.bindTexture(gl.TEXTURE_2D, chartTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cc);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }
    const pass = (pr, dst, src, name, val, thr = 0) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h); gl.useProgram(pr.p); if (pr.u.thr) gl.uniform1f(pr.u.thr, thr);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(pr.u.t, 0); gl.uniform2fv(pr.u[name], val); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    pass(P.down, A, activeTex, 'px', [1.5 / cw, 1.5 / ch], .12);
    pass(P.blur, B, A.t, 'dir', [1.2 / A.w, 0]); pass(P.blur, A, B.t, 'dir', [0, 1.2 / A.h]);
    pass(P.down, C, A.t, 'px', [1 / A.w, 1 / A.h]);
    pass(P.blur, E, C.t, 'dir', [1.5 / C.w, 0]); pass(P.blur, C, E.t, 'dir', [0, 1.5 / C.h]);
    pass(P.blur, E, C.t, 'dir', [2.6 / C.w, 0]); pass(P.blur, C, E.t, 'dir', [0, 2.6 / C.h]);
  }
  const in3d = is3D();
  if (LOOK.nebula > 0) {
    const np = P.neb, nu = np.u;
    gl.bindFramebuffer(gl.FRAMEBUFFER, NEB.f); gl.viewport(0, 0, NEB.w, NEB.h); gl.useProgram(np.p);
    gl.uniform2f(nu.uRes, NEB.w, NEB.h);
    gl.uniform2f(nu.uPar, (in3d ? GL3D.cam.yaw * 180 : cam.x * .8) * q * .25, (in3d ? GL3D.cam.pitch * 180 : cam.y * .8) * q * .25);
    gl.uniform3f(nu.uTint, tint[0] * .6, tint[1] * .6, tint[2] * .6);
    gl.uniform1f(nu.uTime, time); gl.uniform1f(nu.uNeb, LOOK.nebula);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  if (fxOn) {
    gl.bindTexture(gl.TEXTURE_2D, fxTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fxc);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch);
  const pr = P.comp, U = pr.u; gl.useProgram(pr.p);
  [[activeTex, 'uChart'], [A.t, 'uB1'], [C.t, 'uB2'], [NEB.t, 'uNebTex'], [fxTex, 'uFx']].forEach(([t, n], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U[n], i); });
  const pool = view === 'radar' || view === 'table' ? M.filter(m => sel.has(m.key)) : M, tg = [0, 0, 0];
  pool.forEach(m => m.rgb.forEach((c, i) => { tg[i] += c / 255 / pool.length; }));
  if (!pool.length) tg.splice(0, 3, .2, .3, .5);
  let tDiff = 0;
  tint = tint.map((c, i) => { const n = lerp(c, tg[i], .03); tDiff += Math.abs(n - tg[i]); return n; });
  tintSettled = tDiff < 1e-3;
  const [ox, oy] = S(0, 0);
  gl.uniform2f(U.uRes, cw, ch); gl.uniform1f(U.uTime, time); gl.uniform1f(U.uN, N);
  gl.uniform3f(U.uOrigin, ox * q, oy * q, cam.z * q); gl.uniform2f(U.uPar, (in3d ? GL3D.cam.yaw * 180 : cam.x * .8) * q, (in3d ? GL3D.cam.pitch * 180 : cam.y * .8) * q);
  gl.uniform4f(U.uSweep, ox * q, oy * q, R * cam.z * q * introE, sweepAng()); gl.uniform1f(U.uSweepAmt, in3d ? 0 : LOOK.sweep * vw.radar);
  gl.uniform3f(U.uTint, tint[0] * .6, tint[1] * .6, tint[2] * .6);
  gl.uniform1f(U.uBloom, LOOK.bloom); gl.uniform1f(U.uCA, LOOK.aberration * (1 + kick * 1.5)); gl.uniform1f(U.uKick, kick); gl.uniform1f(U.uFxAmt, fxOn ? 1 : 0);
  // a non-finite value here would make the colour-fringe shader drop red and blue (everything turns green), so never pass one
  if (!Number.isFinite(mot)) mot = 0; if (!Number.isFinite(mdx) || !Number.isFinite(mdy)) mdx = mdy = 0; if (!Number.isFinite(kick)) kick = 0;
  const mk = (mot * 6 + kick * 1.5) * LOOK.motionKick * q;
  gl.uniform2f(U.uMotion, -mdx * mk, mdy * mk);
  gl.uniform1f(U.uGrain, LOOK.grain); gl.uniform1f(U.uScan, LOOK.scanlines); gl.uniform1f(U.uVig, LOOK.vignette);
  gl.uniform1f(U.uNeb, LOOK.nebula); gl.uniform1f(U.uGrid, in3d ? 0 : LOOK.grid); gl.uniform1f(U.uStars, LOOK.stars); gl.uniform1f(U.uPolar, in3d ? 0 : vw.radar);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ---------------- "End portal" overlap: where two or more radar shapes cover the same spot ---------------- */
// Every shape is added into a mask canvas, so the shader only has to read how many cover a pixel (any number of models).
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
let portal = null;
function initPortal() {
  const cv = document.createElement('canvas'), mask = document.createElement('canvas');
  const g = cv.getContext('webgl2', { premultipliedAlpha: true }), mx = mask.getContext('2d');
  const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s; };
  const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS_PORTAL));
  g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
  g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.bindTexture(g.TEXTURE_2D, g.createTexture());
  [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER].forEach(k => g.texParameteri(g.TEXTURE_2D, k, g.LINEAR));
  [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(k => g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE));
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
  const u = n => g.getUniformLocation(p, n);
  return { cv, mask, g, mx, res: u('uRes'), t: u('uT'), q: u('uQ'), fade: u('uFade') };
}
// shapes: each a list of [x, y] in page pixels
function drawPortal(shapes, fade) {
  if (shapes.length < 2) return;
  if (!portal) portal = initPortal();
  const { cv, mask, g, mx } = portal, w = cc.width, h = cc.height;
  if (cv.width !== w || cv.height !== h) { cv.width = mask.width = w; cv.height = mask.height = h; }
  mx.setTransform(1, 0, 0, 1, 0, 0); mx.globalCompositeOperation = 'source-over'; mx.fillStyle = '#000'; mx.fillRect(0, 0, w, h);
  mx.setTransform(q, 0, 0, q, 0, 0); mx.globalCompositeOperation = 'lighter'; mx.fillStyle = 'rgb(8,0,0)';
  for (const pts of shapes) { mx.beginPath(); pts.forEach((p, j) => j ? mx.lineTo(p[0], p[1]) : mx.moveTo(p[0], p[1])); mx.closePath(); mx.fill(); }
  g.viewport(0, 0, w, h);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, mask);
  g.uniform2f(portal.res, w, h); g.uniform1f(portal.t, performance.now() / 1000 % 3600); g.uniform1f(portal.q, q); g.uniform1f(portal.fade, fade);
  g.drawArrays(g.TRIANGLES, 0, 3);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(cv, 0, 0); ctx.restore();
}
const portalOn = () => LOOK.overlap === 'end' && !!gl && view === 'radar' && !is3D() && sel.size > 1;
