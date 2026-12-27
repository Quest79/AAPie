/* =====================================================================
   AI Model Strengths — plain WebGL 2 3D renderer (Cost scatter + Stacked Radar)
   Renders into an offscreen FBO that feeds the existing bloom & composite pass.
   ===================================================================== */
'use strict';

const GL3D = (() => {
  /* ---------------- minimal 4x4 matrix math (column-major) ---------------- */
  const m4 = () => new Float32Array(16);
  function perspective(out, fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    out.fill(0);
    out[0] = f / aspect; out[5] = f;
    out[10] = (far + near) * nf; out[11] = -1;
    out[14] = 2 * far * near * nf;
    return out;
  }
  function lookAt(out, eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1;
    return out;
  }
  function mul(out, a, b) {
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      out[c * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  /* ---------------- 3D orbit camera ---------------- */
  const cam = {
    yaw: .55, pitch: .48, dist: 720, px: 0, py: 0, pz: 0,
    tyaw: .55, tpitch: .48, tdist: 720, tpx: 0, tpy: 0, tpz: 0,
    vyaw: 0, vpitch: 0,
    eye: [0, 0, 720],
    vpMat: m4(), projMat: m4(), viewMat: m4()
  };

  function reset(v, instant = false) {
    const freeW = Math.max(360, (vp.ok ? vp.r - vp.l : W) || 900);
    const fitScale = Math.max(1, 920 / freeW);
    if (v === 'cost') {
      cam.tyaw = -.62; cam.tpitch = .34; cam.tdist = 760 * fitScale;
      cam.tpx = 0; cam.tpy = 10; cam.tpz = 0;
    } else {
      cam.tyaw = .42; cam.tpitch = .54; cam.tdist = 700 * fitScale;
      cam.tpx = 0; cam.tpy = 0; cam.tpz = 0;
    }
    cam.vyaw = cam.vpitch = 0;
    if (instant) {
      cam.yaw = cam.tyaw; cam.pitch = cam.tpitch; cam.dist = cam.tdist;
      cam.px = cam.tpx; cam.py = cam.tpy; cam.pz = cam.tpz;
    }
  }

  function updateCam(dt, dragging) {
    if (!dragging) {
      cam.tyaw += cam.vyaw * dt;
      cam.tpitch = clamp(cam.tpitch + cam.vpitch * dt, -1.42, 1.42);
      const damp = Math.exp(-dt * 5.2);
      cam.vyaw *= damp; cam.vpitch *= damp;
      if (Math.abs(cam.vyaw) < 1e-4) cam.vyaw = 0;
      if (Math.abs(cam.vpitch) < 1e-4) cam.vpitch = 0;
    }
    const k = 1 - Math.exp(-dt * 14);
    const py = cam.yaw, pp = cam.pitch, pd = cam.dist, opx = cam.px, opy = cam.py, opz = cam.pz;
    cam.yaw += (cam.tyaw - cam.yaw) * k;
    cam.pitch += (cam.tpitch - cam.pitch) * k;
    cam.dist = Math.exp(lerp(Math.log(cam.dist), Math.log(cam.tdist), k));
    cam.px += (cam.tpx - cam.px) * k;
    cam.py += (cam.tpy - cam.py) * k;
    cam.pz += (cam.tpz - cam.pz) * k;

    // Build view-projection matrix centered in the free viewport (between sidebars)
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    cam.eye[0] = cam.px + cam.dist * cp * sy;
    cam.eye[1] = cam.py + cam.dist * sp;
    cam.eye[2] = cam.pz + cam.dist * cp * cy;
    lookAt(cam.viewMat, cam.eye, [cam.px, cam.py, cam.pz], [0, 1, 0]);
    perspective(cam.projMat, 42 * Math.PI / 180, Math.max(1, W) / Math.max(1, H), 10, 5000);
    // Shift NDC origin so the 3D center sits in the middle of the free viewport (vp.l..vp.r, vp.t..vp.b)
    if (W > 0 && H > 0) {
      const fcx = (vp.l + vp.r) * .5, fcy = (vp.t + vp.b) * .5;
      cam.projMat[8] = -(fcx / W * 2 - 1);
      cam.projMat[9] = (fcy / H * 2 - 1);
    }
    mul(cam.vpMat, cam.projMat, cam.viewMat);

    const moved = Math.abs(cam.yaw - py) > 1e-5 || Math.abs(cam.pitch - pp) > 1e-5 ||
      Math.abs(cam.dist - pd) > .05 || Math.abs(cam.px - opx) > .05 ||
      Math.abs(cam.py - opy) > .05 || Math.abs(cam.pz - opz) > .05 ||
      Math.abs(cam.vyaw) > 1e-4 || Math.abs(cam.vpitch) > 1e-4;
    return moved;
  }

  function pan(dx, dy) {
    const scale = cam.dist * .0013;
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    const sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
    // Right vector in world space: (cy, 0, -sy)
    // Up-on-screen vector in world space: (-sy*sp, cp, -cy*sp)
    cam.tpx += (-dx * cy + dy * (-sy * sp)) * scale;
    cam.tpy += (dy * cp) * scale;
    cam.tpz += (dx * sy + dy * (-cy * sp)) * scale;
  }

  function project(x, y, z) {
    const m = cam.vpMat;
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
    const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
    const cz = m[2] * x + m[6] * y + m[10] * z + m[14];
    const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 1e-3) return [0, 0, -1, false];
    const ndcX = cx / cw, ndcY = cy / cw, ndcZ = cz / cw;
    return [(ndcX * .5 + .5) * W, (.5 - ndcY * .5) * H, cw, ndcZ >= -1 && ndcZ <= 1];
  }

  /* ---------------- WebGL 2 3D program & offscreen FBO ---------------- */
  let prog = null, vao3d = null, vbo = null, fbo = null, depthRb = null, fboW = 0, fboH = 0;
  let verts = new Float32Array(65536 * 7), vCount = 0; // x,y,z, r,g,b,a

  const VS3D = `#version 300 es
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec4 aCol;
  uniform mat4 uVP;
  uniform float uPt;
  out vec4 vCol;
  void main() {
    gl_Position = uVP * vec4(aPos, 1.0);
    gl_PointSize = uPt;
    vCol = aCol;
  }`;
  const FS3D = `#version 300 es
  precision highp float;
  in vec4 vCol;
  out vec4 o;
  void main() {
    // Premultiplied alpha to match chartTex expectations in FS_COMP
    o = vec4(vCol.rgb * vCol.a, vCol.a);
  }`;

  function ensureGL() {
    if (!gl || prog) return !!prog;
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS3D));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS3D));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    prog = { p, uVP: gl.getUniformLocation(p, 'uVP'), uPt: gl.getUniformLocation(p, 'uPt') };
    vao3d = gl.createVertexArray(); gl.bindVertexArray(vao3d);
    vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
    gl.bindVertexArray(null);
    return true;
  }

  function ensureFBO(w, h) {
    if (!gl || (fbo && fboW === w && fboH === h)) return;
    if (fbo) { gl.deleteFramebuffer(fbo.f); gl.deleteTexture(fbo.t); gl.deleteRenderbuffer(depthRb); }
    const t = mkTex(w, h);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    depthRb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depthRb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    fbo = { f, t, w, h }; fboW = w; fboH = h;
  }

  function pushV(x, y, z, r, g, b, a) {
    if ((vCount + 1) * 7 > verts.length) {
      const next = new Float32Array(verts.length * 2);
      next.set(verts); verts = next;
    }
    const o = vCount * 7;
    verts[o] = x; verts[o + 1] = y; verts[o + 2] = z;
    verts[o + 3] = r; verts[o + 4] = g; verts[o + 5] = b; verts[o + 6] = a;
    vCount++;
  }
  function pushLine(x0, y0, z0, x1, y1, z1, r, g, b, a) {
    pushV(x0, y0, z0, r, g, b, a); pushV(x1, y1, z1, r, g, b, a);
  }
  function flush(mode, ptSize = 1) {
    if (!vCount) return;
    gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, vCount * 7), gl.DYNAMIC_DRAW);
    gl.uniform1f(prog.uPt, ptSize);
    gl.drawArrays(mode, 0, vCount);
    vCount = 0;
  }

  /* ---------------- 3D Cost Scatter geometry & coordinates ---------------- */
  const BOX = 210, FLOOR = -150, CEIL = 160;
  function cost3DPos(m) {
    const lo = Math.log10(.1), hi = Math.log10(30);
    const x = m.cost == null ? -BOX - 45 : -BOX + (Math.log10(clamp(m.cost, .1, 30)) - lo) / (hi - lo) * (BOX * 2);
    const z = m.minutes == null ? -BOX - 45 : -BOX + clamp(m.minutes / xMax, 0, 1) * (BOX * 2);
    const y = lerp(FLOOR, CEIL, clamp((m.avg - yMin) / Math.max(1, 100 - yMin), 0, 1));
    return [x, y, z];
  }

  function drawOcta(cx, cy, cz, rad, r, g, b, a) {
    const pts = [
      [cx, cy + rad, cz], [cx, cy - rad, cz],
      [cx + rad, cy, cz], [cx - rad, cy, cz],
      [cx, cy, cz + rad], [cx, cy, cz - rad]
    ];
    const tris = [
      [0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2],
      [1, 4, 2], [1, 3, 4], [1, 5, 3], [1, 2, 5]
    ];
    for (const [i0, i1, i2] of tris) {
      const shade = i0 === 0 ? 1.0 : .72;
      pushV(pts[i0][0], pts[i0][1], pts[i0][2], r * shade, g * shade, b * shade, a);
      pushV(pts[i1][0], pts[i1][1], pts[i1][2], r * shade, g * shade, b * shade, a);
      pushV(pts[i2][0], pts[i2][1], pts[i2][2], r * shade, g * shade, b * shade, a);
    }
  }

  function renderCost3D() {
    // 1. Floor grid + axes lines
    const lo = Math.log10(.1), hi = Math.log10(30);
    const costTicks = [.1, .3, 1, 3, 10, 30];
    for (const cv of costTicks) {
      const x = -BOX + (Math.log10(cv) - lo) / (hi - lo) * (BOX * 2);
      pushLine(x, FLOOR, -BOX, x, FLOOR, BOX, .55, .67, .9, .18);
      pushLine(x, FLOOR, -BOX, x, CEIL, -BOX, .55, .67, .9, .09);
    }
    for (let mv = 0; mv <= xMax; mv += 10) {
      const z = -BOX + (mv / xMax) * (BOX * 2);
      pushLine(-BOX, FLOOR, z, BOX, FLOOR, z, .55, .67, .9, .18);
      pushLine(-BOX, FLOOR, z, -BOX, CEIL, z, .55, .67, .9, .09);
    }
    for (let yv = yMin; yv <= 100; yv += 10) {
      const y = lerp(FLOOR, CEIL, (yv - yMin) / Math.max(1, 100 - yMin));
      const a = yv === 100 ? .35 : .10;
      pushLine(-BOX, y, -BOX, BOX, y, -BOX, .55, .67, .9, a);
      pushLine(-BOX, y, -BOX, -BOX, y, BOX, .55, .67, .9, a);
    }
    // Primary glowing axes
    pushLine(-BOX, FLOOR, -BOX, BOX, FLOOR, -BOX, .65, .82, 1, .65);
    pushLine(-BOX, FLOOR, -BOX, -BOX, FLOOR, BOX, .65, .82, 1, .65);
    pushLine(-BOX, FLOOR, -BOX, -BOX, CEIL, -BOX, .65, .82, 1, .65);
    // Drop-lines from every model down to the floor
    M.forEach(m => {
      const [x, y, z] = cost3DPos(m);
      const [r, g, b] = m.rgb.map(c => c / 255);
      const al = (.28 + m.hl * .6) * m.dim;
      pushLine(x, FLOOR, z, x, y, z, r, g, b, al);
    });
    flush(gl.LINES);

    // 2. Model 3D octahedra (opaque with depth test)
    M.forEach(m => {
      const [x, y, z] = cost3DPos(m);
      const [r, g, b] = m.rgb.map(c => c / 255);
      const rad = (7 + m.hl * 4.5) * (m.lead ? 1.15 : 1);
      drawOcta(x, y, z, rad, r, g, b, Math.max(.25, m.dim));
    });
    flush(gl.TRIANGLES);
  }

  /* ---------------- 3D Stacked Radar geometry & coordinates ---------------- */
  const RAD_BASE = -115, RAD_TOP = 125;
  function radarLayerY(m, list) {
    if (list.length <= 1) return 0;
    const idx = list.indexOf(m);
    const t = idx / (list.length - 1);
    return lerp(RAD_BASE + 22, RAD_TOP, t);
  }

  // Smooth per-model Y state so Z-order changes animate without jumping
  const layerY = new Map();
  function getSortedRadarModels() {
    return M.filter(m => m.a.al > .01 && (pies.length < 2 || sel.has(m.key))).sort((a, b) => a.avg - b.avg); // 3D shows the active chart
  }
  function stepLayerHeights(dt) {
    const list = getSortedRadarModels();
    let moved = false;
    const k = 1 - Math.exp(-dt * 10);
    list.forEach(m => {
      const target = radarLayerY(m, list);
      const cur = layerY.has(m.key) ? layerY.get(m.key) : target;
      const next = cur + (target - cur) * k;
      if (Math.abs(target - next) > .08) moved = true;
      layerY.set(m.key, Math.abs(target - next) > .08 ? next : target);
    });
    return moved;
  }

  function renderRadar3D() {
    const y0 = RAD_BASE;
    const Rs = R * introE;

    // 1. Base radar rings, spokes, and group dividers
    [50, 75, 90, 100].forEach(v => {
      const r = Z(v) * Rs, segs = 64;
      const al = v === 100 ? .5 : .16;
      for (let i = 0; i < segs; i++) {
        const a0 = i / segs * TAU, a1 = (i + 1) / segs * TAU;
        pushLine(Math.cos(a0) * r, y0, Math.sin(a0) * r, Math.cos(a1) * r, y0, Math.sin(a1) * r, .58, .75, 1, al);
      }
    });
    // Outer band rim
    SEC.forEach((sec, j) => {
      const a0 = sec[0] + .02, a1 = sec[1] - .02, hot = focusTest != null && D.groups[j].tests.includes(focusTest);
      const segs = 12, al = hot ? .7 : .28;
      for (let i = 0; i < segs; i++) {
        const t0 = lerp(a0, a1, i / segs), t1 = lerp(a0, a1, (i + 1) / segs);
        pushLine(Math.cos(t0) * B2 * introE, y0, Math.sin(t0) * B2 * introE, Math.cos(t1) * B2 * introE, y0, Math.sin(t1) * B2 * introE, .62, .8, 1, al);
      }
      pushLine(0, y0, 0, Math.cos(sec[0]) * B1 * introE, y0, Math.sin(sec[0]) * B1 * introE, .75, .8, .95, .32);
    });
    for (const ti of ORD) {
      const a = ANG[ti], f = focusTest === ti, len = Rs * (f ? B2 / R : 1);
      pushLine(0, y0, 0, Math.cos(a) * len, y0, Math.sin(a) * len, f ? .56 : .58, f ? .83 : .67, f ? 1 : .85, f ? .85 : .14);
    }
    // Center vertical mast
    pushLine(0, y0, 0, 0, RAD_TOP + 12, 0, .55, .75, 1, .28);
    flush(gl.LINES);

    // 2. Stacked flat model layers (depth-write OFF, sorted back-to-front by distance to camera)
    const vis = getSortedRadarModels();
    const layers = vis.map(m => {
      const ly = layerY.get(m.key) ?? 0;
      const pts = [];
      for (const ti of ORD) {
        if (!m.a.has[ti]) continue;
        const r = Math.max(0, m.a.r[ti]) * Rs;
        pts.push([Math.cos(ANG[ti]) * r, ly, Math.sin(ANG[ti]) * r, ti]);
      }
      const dx = -cam.eye[0], dy = ly - cam.eye[1], dz = -cam.eye[2];
      return { m, ly, pts, dist2: dx * dx + dy * dy + dz * dz };
    }).sort((a, b) => b.dist2 - a.dist2);

    // Translucent fills (depth write off so layers blend cleanly)
    gl.depthMask(false);
    const nSel = sel.size;
    const baseFill = nSel === 1 ? .24 : nSel <= 4 ? .14 : .085;
    for (const { m, ly, pts } of layers) {
      if (pts.length < 3) continue;
      const [r, g, b] = m.rgb.map(c => c / 255);
      const al = baseFill * m.a.al * m.dim * (1 + m.hl * 1.1);
      for (let i = 0; i < pts.length; i++) {
        const p0 = pts[i], p1 = pts[(i + 1) % pts.length];
        pushV(0, ly, 0, r, g, b, al * .7);
        pushV(p0[0], p0[1], p0[2], r, g, b, al);
        pushV(p1[0], p1[1], p1[2], r, g, b, al);
      }
    }
    flush(gl.TRIANGLES);
    gl.depthMask(true);

    // Glowing outlines + thin drop-lines down to the base plane
    for (const { m, ly, pts } of layers) {
      if (pts.length < 2) continue;
      const [r, g, b] = m.rgb.map(c => c / 255);
      const al = m.a.al * m.dim;
      for (let i = 0; i < pts.length; i++) {
        const p0 = pts[i], p1 = pts[(i + 1) % pts.length];
        pushLine(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], r, g, b, al);
        if (m.hl > .08 || vis.length <= 3) {
          pushLine(p0[0], y0, p0[2], p0[0], p0[1], p0[2], r, g, b, al * (.18 + m.hl * .35));
        }
      }
      // Subtle center stem ring tick
      pushLine(-4, ly, 0, 4, ly, 0, r, g, b, al * .7);
      pushLine(0, ly, -4, 0, ly, 4, r, g, b, al * .7);
    }
    flush(gl.LINES);
  }

  function render(cw, ch) {
    if (!ensureGL()) return null;
    ensureFBO(cw, ch);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.f);
    gl.viewport(0, 0, cw, ch);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // premultiplied alpha

    gl.useProgram(prog.p);
    gl.uniformMatrix4fv(prog.uVP, false, cam.vpMat);
    gl.bindVertexArray(vao3d);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    vCount = 0;

    if (view === 'cost') renderCost3D();
    else renderRadar3D();
    legendOnto3D(); // fixed-on-screen legend, so bloom, fringing and the rest apply to it too

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return fbo.t;
  }

  /* ---------------- Projected 2D UI labels & hit testing ---------------- */
  function drawUI3D() {
    u.setTransform(dpr, 0, 0, dpr, 0, 0); u.clearRect(0, 0, W, H);
    hitV = []; hitAx = []; hitMini = []; hitOrb = [];
    split = clamp((mot * 4 + kick * 2) * LOOK.motionKick, 0, 6);
    uiAnimating = split > .35;

    if (view === 'cost') {
      const F = `500 ${fpx(11)} ${FONT}`, FT = `600 ${fpx(12)} ${FONT}`, FN = `500 ${fpx(11.5)} ${FONT}`;
      const lo = Math.log10(.1), hi = Math.log10(30);
      // Axis labels
      const [axX, ayX, , okX] = project(0, FLOOR - 24, -BOX - 22);
      if (okX) say('Cost per task (log) →', axX, ayX, FT, '#c9c8bf', .92, 'center');
      const [axZ, ayZ, , okZ] = project(-BOX - 26, FLOOR - 24, 0);
      if (okZ) say('Minutes per task →', axZ, ayZ, FT, '#c9c8bf', .92, 'center');
      const [axY, ayY, , okY] = project(-BOX - 18, CEIL + 18, -BOX);
      if (okY) say('Average score ↑', axY, ayY, FT, '#c9c8bf', .92, 'center');
      // Tick labels
      [[.1, '$0.10'], [1, '$1'], [10, '$10'], [30, '$30']].forEach(([v, s]) => {
        const x = -BOX + (Math.log10(v) - lo) / (hi - lo) * (BOX * 2);
        const [sx, sy, , ok] = project(x, FLOOR - 8, -BOX - 8);
        if (ok) say(s, sx, sy, F, '#8e95aa', .85, 'center');
      });
      for (let mv = 0; mv <= xMax; mv += 20) {
        const z = -BOX + (mv / xMax) * (BOX * 2);
        const [sx, sy, , ok] = project(-BOX - 12, FLOOR - 8, z);
        if (ok) say(mv + 'm', sx, sy, F, '#8e95aa', .85, 'center');
      }
      for (let yv = yMin; yv <= 100; yv += 20) {
        const y = lerp(FLOOR, CEIL, (yv - yMin) / Math.max(1, 100 - yMin));
        const [sx, sy, , ok] = project(-BOX - 14, y, -BOX);
        if (ok) say(String(yv), sx, sy + 3, F, '#8e95aa', .85, 'right');
      }
      // Project models, sort front-to-back for label collision & markers
      const items = M.map(m => {
        const [x, y, z] = cost3DPos(m);
        const [sx, sy, depth, ok] = project(x, y, z);
        return { m, sx, sy, depth, ok };
      }).filter(o => o.ok).sort((a, b) => (b.m.key === hoverK) - (a.m.key === hoverK) || a.depth - b.depth);

      const placed = [];
      items.forEach(({ m, sx, sy }) => {
        drawMark(u, m.shape, sx, sy, 1.2 + m.hl * .35, m.color, Math.max(.3, m.dim));
        hitOrb.push({ x: sx, y: sy, r: 16, m });
        const name = nm(m), w = tw(FN, name);
        const rx = sx + 10, ry = sy - 7, rw = w, rh = 15;
        if (!placed.some(p => rx < p[0] + p[2] && rx + rw > p[0] && ry < p[1] + p[3] && ry + rh > p[1])) {
          placed.push([rx - 2, ry, rw + 4, rh]);
          say(name, sx + 10, sy + 4, FN, '#ecebe6', Math.max(.3, m.dim), 'left');
        }
      });
      return;
    }

    // Stacked 3D Radar UI: base spoke labels + vertex markers + hover/focused score labels
    const y0 = RAD_BASE, Rs = R * introE;
    const F1 = `500 ${fpx(12)} ${FONT}`, F2 = `400 ${fpx(10.5)} ${FONT}`;
    for (const ti of ORD) {
      const a = ANG[ti], rr = (B2 + 22) * introE;
      const [sx, sy, , ok] = project(Math.cos(a) * rr, y0, Math.sin(a) * rr);
      if (!ok || sx < -80 || sx > W + 80 || sy < -40 || sy > H + 40) continue;
      const hot = (hover && hover.type === 'axis' && hover.ti === ti) || focusTest === ti;
      say(T[ti].name, sx, sy, F1, hot ? '#ffffff' : '#c9c8bf', introE, 'center');
      say(T[ti].bench, sx, sy + 13 * LOOK.size, F2, hot ? '#8fd3ff' : '#a3a29c', introE, 'center');
      const w = Math.max(tw(F1, T[ti].name), tw(F2, T[ti].bench));
      hitAx.push({ x0: sx - w / 2 - 4, y0: sy - 13, x1: sx + w / 2 + 4, y1: sy + 17, ti });
    }
    const vis = getSortedRadarModels();
    const Fnum = `600 ${fpx(10.5)} ${FONT}`;
    vis.forEach(m => {
      const ly = layerY.get(m.key) ?? 0;
      const al = m.a.al * m.dim;
      for (const ti of ORD) {
        if (!m.a.has[ti]) continue;
        const r = Math.max(0, m.a.r[ti]) * Rs;
        const [sx, sy, , ok] = project(Math.cos(ANG[ti]) * r, ly, Math.sin(ANG[ti]) * r);
        if (!ok) continue;
        drawMark(u, m.shape, sx, sy, .95 + m.hl * .35, m.color, al);
        if (m.a.al > .5) hitV.push({ x: sx, y: sy, m, ti });
        if (showNums && (m.hl > .2 || vis.length <= 2)) {
          say(fmt(ti, m.cur[ti]), sx, sy - 8, Fnum, m.color, al, 'center');
        }
      }
      // Model name badge near the center mast at its layer height
      const [mx, my, , mok] = project(0, ly, 0);
      if (mok && (m.hl > .1 || vis.length <= 6)) {
        say(nm(m), mx + 8, my + 3, F2, m.hl > .1 ? '#fff' : '#d8d7d0', al * .9, 'left');
      }
    });
  }

  return {
    cam, reset, updateCam, pan, project, stepLayerHeights, render, drawUI3D
  };
})();
