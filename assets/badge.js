/* Interactive 3D badge. Needs three.js (global THREE).
   new Badge({ root, canvas, portrait, onFirstDrag }) */
class Badge {
  constructor(o) {
    this.o = o; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const R = this.R = new THREE.WebGLRenderer({ canvas: o.canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NoToneMapping;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(24, 1, 1, 80);
    this.W = 3.2; this.H = 4.5; this.CLIP = .74; this.N = 12;
    this.ray = new THREE.Raycaster(); this.mouse = new THREE.Vector2(9, 9); this.off = [];
    this.lights(); this.build(); this.layout(); this.reset(); this.events();
  }

  /* ---------- light: white key, red and teal from the sides, like the portrait ---------- */
  lights() {
    const s = this.scene, env = new THREE.Scene(), box = (w, h, x, y, z, c, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    };
    env.background = new THREE.Color(0x0b0c0d);
    box(5, 9, -9, 6, 7, 0xffffff, 5); box(2, 10, 4, 5, 11, 0xffffff, 3.2); box(4, 10, 11, 0, 1, 0xff3a22, 5); box(4, 10, -11, -1, -2, 0x2aa39a, 3); box(1.3, 12, -4.6, 5, 12, 0xffffff, 8); box(14, 2, 0, 11, 1, 0xffffff, 3); box(12, 3, 0, -10, 4, 0x777777, 1);
    const p = new THREE.PMREMGenerator(this.R); s.environment = p.fromScene(env, .025).texture; p.dispose();
    const k = this.key = new THREE.DirectionalLight(0xffffff, 1.95); k.position.set(-4.5, 7, 11); k.castShadow = true;
    k.shadow.mapSize.set(1024, 1024); k.shadow.radius = 9; k.shadow.bias = -.0006; k.shadow.normalBias = .02;
    Object.assign(k.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 32 }); s.add(k, k.target);
    s.add(new THREE.AmbientLight(0xffffff, .5));
    const r = new THREE.DirectionalLight(0xff4128, 1.1); r.position.set(9, 1, 2); s.add(r);
    const t = new THREE.DirectionalLight(0x3fc0b4, .7); t.position.set(-9, 0, -1); s.add(t);
    const wall = this.wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ opacity: .62 }));
    wall.position.z = -1.9; wall.receiveShadow = true; s.add(wall);
  }

  tex(w, h, draw, srgb = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.R.capabilities.getMaxAnisotropy(); return t;
  }

  front() {
    const { silk, photo } = this.o.art;
    return this.tex(1024, 1440, (g, w, h) => {
      const L = 78, R = w - 78, mono = (px) => { g.font = '400 ' + px + 'px "Geist Mono", monospace'; g.letterSpacing = px * .05 + 'px'; };
      g.drawImage(silk, 0, 0, w, h); g.textBaseline = 'alphabetic';
      /* top row, either side of the eyelet */
      g.fillStyle = '#fff'; g.font = '400 44px Geist, Arial'; g.letterSpacing = '-1px'; g.fillText('Burian Portfolio', L, 112);
      g.textAlign = 'right'; g.fillStyle = '#e4e7e6'; mono(30); g.fillText('2026', R + 2, 110); g.textAlign = 'left';
      /* portrait window */
      const y = 176, W = R - L, H = W * .751; g.save(); g.beginPath(); g.roundRect(L, y, W, H, 26); g.clip(); g.drawImage(photo, L, y, W, H); g.restore();
      /* status */
      const b = y + H + 66; mono(29); const t = 'OPEN FOR PROJECTS', tw = g.measureText(t).width; g.fillStyle = '#e5352b'; g.beginPath(); g.roundRect(L, b, tw + 42, 56, 28); g.fill(); g.fillStyle = '#fff'; g.fillText(t, L + 23, b + 38);
      g.font = '400 138px Geist, Arial'; g.letterSpacing = '-6px'; g.fillText('Vladyslav', L - 8, b + 196);
      mono(31); g.fillStyle = '#f3e9e2'; g.fillText('UX/UI DESIGNER', L, b + 266); g.fillText('& NO-CODE DEVELOPER', L, b + 312);
      /* tear line, link, barcode */
      const f = h - 150; g.strokeStyle = '#ffffff80'; g.lineWidth = 2; g.setLineDash([9, 9]); g.beginPath(); g.moveTo(L, f); g.lineTo(R, f); g.stroke(); g.setLineDash([]);
      mono(27); g.fillStyle = '#fff'; g.fillText('BE/8F5EDBE0', L, f + 72);
      const C = { '*': 'nwnnwnwnn', V: 'wwnnnnnnw', B: 'nnwnnwnnw' }; let x = R; const bars = [...'*VB*'].map((c) => C[c]).join('n'), u = 3.1; let full = 0; for (const k of bars) full += k === 'w' ? u * 2.6 : u; x = R - full;
      [...bars].forEach((k, n) => { const q = k === 'w' ? u * 2.6 : u; if (n % 2 === 0) g.fillRect(x, f + 34, q, 52); x += q; });
    });
  }
  back() {
    const rows = Badge.QR.split('|');
    return this.tex(1024, 1440, (g, w, h) => {
      g.fillStyle = '#f2f3f4'; g.fillRect(0, 0, w, h);
      const n = rows.length, S = 696, u = S / n, x0 = (w - S) / 2, y0 = 250; g.fillStyle = '#08090a';
      rows.forEach((r, y) => [...r].forEach((v, x) => { if (v === '1') g.fillRect(x0 + x * u - .4, y0 + y * u - .4, u + .8, u + .8); }));
      g.textAlign = 'center'; g.font = '190px "League Gothic", Impact, sans-serif'; g.fillStyle = '#e42a1b'; g.fillText('SCAN ME', w / 2, 1170);
      g.font = '400 48px Geist, Arial'; g.fillStyle = '#17191b'; g.fillText('My work on Behance', w / 2, 1262);
    });
  }

  build() {
    const s = this.scene, W = this.W, H = this.H, rr = (p, x, y, w, h, r) => {
      p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); p.lineTo(x + w, y + h - r); p.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
      p.lineTo(x + r, y + h); p.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); p.lineTo(x, y + r); p.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return p; };
    const shape = () => { const a = rr(new THREE.Shape(), -W / 2, -H / 2, W, H, .24); const o = new THREE.Path(); o.absarc(0, H / 2 - .31, .135, 0, Math.PI * 2, true); a.holes.push(o); return a; };
    const card = this.card = new THREE.Group();
    /* the plastic body */
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape(), { depth: .05, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 4, curveSegments: 20 }).translate(0, 0, -.025),
      new THREE.MeshPhysicalMaterial({ color: 0x3b4645, roughness: .3, clearcoat: 1, clearcoatRoughness: .1 }));
    body.castShadow = true; card.add(body);
    const face = (map, back) => {
      const g = new THREE.ShapeGeometry(shape(), 20), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + .5, p.getY(i) / H + .5);
        const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map, roughness: .5, clearcoat: .75, clearcoatRoughness: .07, specularIntensity: .2, envMapIntensity: .6 }));
      m.position.z = back ? -.0395 : .0395; if (back) m.rotation.y = Math.PI; m.receiveShadow = true; card.add(m); return m;
    };
    face(this.front()); face(this.back(), true); s.add(card);
    const eye = new THREE.MeshStandardMaterial({ color: 0x1b1d20, metalness: 1, roughness: .24 });
    for (const z of [.045, -.045]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.155, .032, 16, 48), eye); r.position.set(0, H / 2 - .31, z); r.scale.z = .6; r.castShadow = r.receiveShadow = true; card.add(r); }
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(.134, .134, .09, 40, 1, true), eye); eye.side = THREE.DoubleSide; bore.rotation.x = Math.PI / 2; bore.position.y = H / 2 - .31; card.add(bore);

    /* metal: crimp, swivel, carabiner */
    const steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: .2 }), black = new THREE.MeshPhysicalMaterial({ color: 0x0d0e10, metalness: .55, roughness: .34, clearcoat: .6, clearcoatRoughness: .25 });
    const clip = this.clip = new THREE.Group(), add = (g, m, x = 0, y = 0, z = 0) => { const a = new THREE.Mesh(g, m); a.position.set(x, y, z); a.castShadow = a.receiveShadow = true; clip.add(a); return a; };
    const cr = rr(new THREE.Shape(), -.26, -.02, .52, .36, .045); add(new THREE.ExtrudeGeometry(cr, { depth: .1, bevelEnabled: true, bevelSize: .016, bevelThickness: .02, bevelSegments: 4 }).translate(0, 0, -.05), black);
    for (const y of [.07, .25]) add(new THREE.BoxGeometry(.5, .014, .15), steel, 0, y);
    add(new THREE.CylinderGeometry(.062, .075, .1, 28), steel, 0, -.075); add(new THREE.SphereGeometry(.07, 24, 18), steel, 0, -.14);
    const hook = this.hook = new THREE.Group(); hook.position.y = -.14; clip.add(hook);
    const pts = []; const hw = .115, top = -.03, bot = -.62; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; pts.push(new THREE.Vector3(Math.cos(a) * hw, top - hw + Math.sin(a) * hw, 0)); } for (let i = 0; i <= 16; i++) { const a = Math.PI + Math.PI * i / 16; pts.push(new THREE.Vector3(Math.cos(a) * hw, bot + hw + Math.sin(a) * hw, 0)); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), 120, .034, 14, true), steel); tube.castShadow = true; hook.add(tube);
    const gate = new THREE.Mesh(new THREE.CylinderGeometry(.046, .046, .2, 20), steel); gate.position.set(hw, -.3, 0); gate.castShadow = true; hook.add(gate);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, .13), steel); pin.position.set(hw + .02, -.24, 0); hook.add(pin); this.hookTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1.4); s.add(clip);

    /* woven strap */
    const weave = this.tex(256, 1536, (g, w, h) => {
      g.fillStyle = '#e23b2d'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) { const r = g.createLinearGradient(x, 0, x + 16, 0); r.addColorStop(0, '#5a0a0466'); r.addColorStop(.28, '#ff8a7a30'); r.addColorStop(.6, '#ff6a5810'); r.addColorStop(1, '#5a0a0466'); g.fillStyle = r; g.fillRect(x, 0, 16, h); }
      g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '400 104px "Geist Mono", monospace'; g.letterSpacing = '8px';
      g.fillText('VLADYSLAV', -h * .25, 4); g.fillText('BURIAN', h * .27, 4); g.restore();
      for (let y = 0; y < h; y += 4) { g.fillStyle = y % 8 ? '#00000014' : '#ffffff0c'; g.fillRect(0, y, w, 2); }
    }), bump = this.tex(64, 64, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const r = g.createRadialGradient(x * 8 + 4, y * 8 + 4, 0, x * 8 + 4, y * 8 + 4, 5.5), hi = (x + y) % 2; r.addColorStop(0, hi ? '#fff' : '#888'); r.addColorStop(1, '#222'); g.fillStyle = r; g.fillRect(x * 8, y * 8, 8, 8); } }, false);
    weave.wrapT = bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    const SEG = this.SEG = 72; this.straps = [0, 1].map((i) => {
      const g = new THREE.BufferGeometry(), n = (SEG + 1) * 2, ix = [];
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage));
      for (let k = 0; k < SEG; k++) { const a = k * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
      const bm = bump.clone(); bm.needsUpdate = true; bm.repeat.set(3, 18);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: weave, bumpMap: bm, bumpScale: 1.1, roughness: .82, side: THREE.DoubleSide, envMapIntensity: .55 })); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; s.add(m); return m;
    });
  }

  layout() {
    const c = this.o.canvas, w = c.clientWidth || 1, h = c.clientHeight || 1, a = w / h, phone = w <= 700;
    this.R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.R.setSize(w, h, false);
    const vh = this.vh = Math.max(phone ? 10.6 : 9.9, this.W / (phone ? .52 : .3) / a); this.vw = vh * a;
    this.cam.aspect = a; this.cam.position.set(0, 0, vh / 2 / Math.tan(12 * Math.PI / 180)); this.cam.updateProjectionMatrix();
    this.wall.material.opacity = phone ? .3 : .62; if (phone) this.key.position.set(-3.6, 5.6, 11.5); else this.key.position.set(-4.5, 7, 11);
    this.anchor = new THREE.Vector3(0, vh / 2 + 1.5, 0);
    const slotY = vh / 2 - vh * (phone ? .215 : .255); this.rest = (this.anchor.y - slotY - this.CLIP) / (this.N - 1);
    this.slotY = slotY;
  }

  /* ---------- verlet bodies: rope nodes, the slot point, four card corners ---------- */
  reset() {
    const P = this.P = [], N = this.N, a = this.anchor, add = (x, y, z, w) => { const p = new THREE.Vector3(x, y, z); P.push({ p, o: p.clone(), w }); };
    const lift = this.calm ? 0 : (this.N - 1) * this.rest * .8 + .4;
    for (let i = 0; i < N; i++) add(a.x + (this.calm ? 0 : i * .05), a.y - i * this.rest * (this.calm ? 1 : .18), 0, i ? 1 : 0);
    const y = this.slotY + lift, w = .2, hx = this.W / 2, d = this.H - .3, sx = this.calm ? 0 : .35;
    add(sx, y, 0, w); add(sx - hx, y + .3, 0, w); add(sx + hx, y + .3, 0, w); add(sx - hx, y - d, 0, w); add(sx + hx, y - d, 0, w);
    const L = this.L = []; const link = (i, j, r, rope) => L.push({ i, j, r: r ?? P[i].p.distanceTo(P[j].p), rope });
    for (let i = 0; i < N - 1; i++) link(i, i + 1, this.rest, true);
    link(N - 1, N, this.CLIP); for (let i = N; i < N + 5; i++) for (let j = i + 1; j < N + 5; j++) link(i, j);
    if (!this.calm) { for (let i = N; i < N + 5; i++) { P[i].o.x -= .012; } P[N + 3].o.x += .03; P[N + 4].o.x += .03; P[N + 2].o.z += .02; }
    this.reel = this.calm ? 1 : .2; this.face = 0; this.phi = null; this.acc = 0; this.time = 0;
  }

  basis() {
    const P = this.P, N = this.N, x = new THREE.Vector3().subVectors(P[N + 2].p, P[N + 1].p).add(P[N + 4].p).sub(P[N + 3].p).normalize(), y = new THREE.Vector3().subVectors(P[N + 1].p, P[N + 3].p).add(P[N + 2].p).sub(P[N + 4].p).normalize(), z = new THREE.Vector3().crossVectors(x, y).normalize();
    y.crossVectors(z, x); return { x, y, z };
  }

  step(dt) {
    const P = this.P, N = this.N, g = -26 * dt * dt, D = this.drag; this.time += dt;
    const want = D ? Math.min(2.1, Math.max(1, (this.anchor.distanceTo(D.to) - this.CLIP) / (this.rest * (N - 1)))) : 1;
    this.reel += (want - this.reel) * (D ? .12 : this.time < 2.2 ? .011 : .035);
    const wind = this.calm ? 0 : dt * dt, t = this.time, wx = (Math.sin(t * .9) + Math.sin(t * 1.7 + 1)) * .16 * wind, wz = Math.sin(t * .6 + 2) * .28 * wind;
    const v = this._v ||= new THREE.Vector3();
    P.forEach((q, i) => { if (!q.w) { q.p.copy(this.anchor); return; } const rope = i < N, k = rope ? .985 : (D ? .99 : .9945); v.subVectors(q.p, q.o).multiplyScalar(k); const m = v.length(); if (m > .55) v.multiplyScalar(.55 / m); q.o.copy(q.p); q.p.add(v); q.p.y += g; q.p.x += wx; q.p.z += wz - q.p.z * .9 * dt * dt; });
    /* the strap untwists, so the badge turns back to the side it should show */
    const b = this.basis(), phi = Math.atan2(-b.x.z, b.x.x), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), om = this.phi === null ? 0 : wrap(phi - this.phi); this.phi = phi;
    if (Math.abs(b.y.y) > .25) {
      const err = wrap(this.face - phi), tw = (err * (D ? 10 : 17) * dt * dt - om * 1.9 * dt) * (this.W / 2);
      for (const [i, s] of [[1, -1], [2, 1], [3, -1], [4, 1]]) P[N + i].p.addScaledVector(b.z, -s * tw);
    }
    for (let it = 0; it < 22; it++) {
      for (const l of this.L) {
        const a = P[l.i], c = P[l.j]; v.subVectors(c.p, a.p); const d = v.length() || 1e-6, r = l.rope ? l.r * this.reel : l.r; if (l.rope && d < r * .55 || !l.rope || d > r) { const tgt = l.rope && d < r ? r * .55 : r; v.multiplyScalar((d - tgt) / d / (a.w + c.w)); a.p.addScaledVector(v, a.w); c.p.addScaledVector(v, -c.w); }
      }
      /* the clip is stiff: it can lean in the slot but not fold down over the card */
      const c = P[N - 1], ly = v.subVectors(c.p, P[N].p).dot(b.y); if (ly < .45) { const f = (.45 - ly) * .3; c.p.addScaledVector(b.y, f); P[N].p.addScaledVector(b.y, -f * .2); }
      if (D && it % 2 === 0) { v.set(0, 0, 0); D.b.forEach((w, i) => v.addScaledVector(P[N + 1 + i].p, w)); v.subVectors(D.to, v).multiplyScalar(.16 / D.b.reduce((s, w) => s + w * w, 0)); D.b.forEach((w, i) => P[N + 1 + i].p.addScaledVector(v, w)); }
    }
    for (let i = N + 1; i < N + 5; i++) if (P[i].p.z < -1.8) P[i].p.z = -1.8;
  }

  pose() {
    const P = this.P, N = this.N, b = this.basis(), m = new THREE.Matrix4().makeBasis(b.x, b.y, b.z);
    this.card.quaternion.setFromRotationMatrix(m); this.card.position.set(0, 0, 0); for (let i = 1; i < 5; i++) this.card.position.addScaledVector(P[N + i].p, .25);
    /* the carabiner hangs from the hole in the card and stays threaded through it: its axis may swing freely
       within the card's plane but barely out of it, so the plastic never cuts into the metal. The crimp at the end
       of the strap meets the carabiner's swivel wherever that ends up. */
    const hole = this.card.position.clone().addScaledVector(b.y, this.H / 2 - .31), A0 = P[N - 1].p;
    const toA = new THREE.Vector3().subVectors(A0, hole).normalize(), uz = toA.dot(b.z);
    const hy = toA.clone().addScaledVector(b.z, Math.sign(uz) * Math.min(.09, Math.abs(uz)) - uz).normalize();
    const SW = hole.clone().addScaledVector(hy, .6), up = new THREE.Vector3().subVectors(A0, SW); if (up.lengthSq() < 1e-6) up.copy(hy); up.normalize();
    const A = this.clipAt = SW.clone().addScaledVector(up, .14), side = b.x.clone().lerp(new THREE.Vector3(b.x.x < 0 ? -1 : 1, 0, 0), .35); side.addScaledVector(up, -side.dot(up)).normalize(); const fz = new THREE.Vector3().crossVectors(side, up);
    this.clip.quaternion.setFromRotationMatrix(m.makeBasis(side, up, fz)); this.clip.position.copy(A); this.clip.updateMatrixWorld();
    { const hx = b.x.clone().addScaledVector(hy, -b.x.dot(hy)).normalize(), hz = new THREE.Vector3().crossVectors(hx, hy);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hx, hy, hz));
      this.hook.quaternion.copy(this.clip.quaternion).invert().multiply(q).multiply(this.hookTurn);
      this.hook.position.copy(SW); this.clip.worldToLocal(this.hook.position); }
    /* straps: two bands from the neck that meet in the crimp */
    const ends = P.slice(0, N).map((q) => q.p); ends[N - 1] = A; const curve = new THREE.CatmullRomCurve3(ends.reverse(), false, 'centripetal'), S = this.SEG, c = new THREE.Vector3(), T = new THREE.Vector3(), e = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), half = .205;
    let len = 0; const last = new THREE.Vector3(), R = new THREE.Vector3(), C = new THREE.Vector3(), V = new THREE.Vector3();
    for (let k = 0; k <= S; k++) {
      const u = k / S; curve.getPoint(u, c); curve.getTangent(u, T); if (k) len += c.distanceTo(last); last.copy(c);
      e.copy(side).lerp(X.set(side.x < 0 ? -1 : 1, 0, 0), Math.min(1, u * 1.6)).addScaledVector(T, -e.dot(T)).normalize(); const nrm = new THREE.Vector3().crossVectors(e, T);
      /* the end of the strap is clamped inside the crimp: it runs straight along the crimp, leaves it through the top
         and only then bends into the free strap, so the band never cuts through the crimp's walls */
      { const w = len < .27 ? 0 : len > .8 ? 1 : ((t) => t * t * (3 - 2 * t))((len - .27) / .53);
        if (w < 1) { c.lerp(R.copy(A).addScaledVector(up, .1 + len), 1 - w); e.lerp(side, 1 - w).normalize(); nrm.lerp(fz, 1 - w).normalize(); } }
      /* a slack strap folding back down slides over the crimp instead of passing through it */
      if (len > .45) { C.subVectors(c, A); const ly = C.dot(up), lz = C.dot(fz), lx = C.dot(side), m = .12;
        if (ly < .4 && ly > -.08 && Math.abs(lx) < .5 && Math.abs(lz) < m) c.addScaledVector(fz, (lz < 0 ? -m : m) - lz); }
      this.straps.forEach((s, i) => {
        const sg = i ? 1 : -1, sp = Math.min(len, 6) * .085 * sg, z = sg * .022 + (k < 2 ? 0 : sg * .01), p = s.geometry.attributes.position, uv = s.geometry.attributes.uv, lift = 0;
        for (const [j, h] of [[0, -half], [1, half]]) { const q = k * 2 + j; V.copy(c).addScaledVector(e, h + sp).addScaledVector(nrm, z).addScaledVector(T, lift);
          if (len > .45) { C.subVectors(V, A); const ly = C.dot(up), lz = C.dot(fz), lx = C.dot(side), m = .085, sd = Math.sign(c.clone().sub(A).dot(fz)) || 1;
            if (ly > -.06 && ly < .38 && Math.abs(lx) < .3 && Math.abs(lz) < m || ly > -.06 && ly < .38 && Math.abs(lx) < .3 && lz * sd < m) V.addScaledVector(fz, sd * m - lz); }
          p.setXYZ(q, V.x, V.y, V.z); uv.setXY(q, j, len / 2.46 - .1 + (i ? .5 : 0)); }
      });
    }
    this.straps.forEach((s) => { s.geometry.attributes.position.needsUpdate = s.geometry.attributes.uv.needsUpdate = true; s.geometry.computeVertexNormals(); });
  }

  /* ---------- pointer ---------- */
  aim(e) { const r = this.o.canvas.getBoundingClientRect(); this.mouse.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); this.ray.setFromCamera(this.mouse, this.cam); }
  at(z, out) { const o = this.ray.ray.origin, d = this.ray.ray.direction; return out.copy(o).addScaledVector(d, (z - o.z) / d.z); }
  hit() { this.card.updateMatrixWorld(); return this.ray.intersectObject(this.card, true)[0]; }
  events() {
    const root = this.o.root, on = (t, n, f, o) => { t.addEventListener(n, f, o); this.off.push(() => t.removeEventListener(n, f, o)); };
    on(root, 'pointerdown', (e) => {
      if (e.button || e.target.closest('a,button,input,dialog')) return; this.aim(e); const h = this.hit(); if (!h) return; e.preventDefault();
      const l = this.card.worldToLocal(h.point.clone()), u = Math.min(1, Math.max(0, l.x / this.W + .5)), v = Math.min(1, Math.max(0, .5 - l.y / this.H));
      this.drag = { id: e.pointerId, z: h.point.z, b: [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v], to: h.point.clone(), x: e.clientX, y: e.clientY, t: performance.now(), far: 0 };
      try { root.setPointerCapture(e.pointerId); } catch (_) {} root.style.cursor = 'grabbing'; this.wake();
    });
    on(root, 'pointermove', (e) => {
      const D = this.drag; this.aim(e);
      if (D && D.id === e.pointerId) { D.far = Math.max(D.far, Math.hypot(e.clientX - D.x, e.clientY - D.y)); this.at(D.z + Math.min(.6, D.far / 120), D.to); if (D.far > 24 && !this.used) { this.used = true; this.o.onFirstDrag?.(); } }
      else if (e.pointerType === 'mouse') root.style.cursor = this.hit() && !e.target.closest('a,button') ? 'grab' : '';
      this.wake();
    });
    const up = (e) => { const D = this.drag; if (!D || D.id !== e.pointerId) return; this.drag = null; root.style.cursor = ''; if (e.type === 'pointerup' && D.far < 7 && performance.now() - D.t < 350) this.flip(); };
    on(root, 'pointerup', up); on(root, 'pointercancel', up);
    on(root, 'touchstart', (e) => { if (this.drag || (e.touches[0] && (this.aim(e.touches[0]), !e.target.closest('a,button') && this.hit()))) e.preventDefault(); }, { passive: false });
    on(window, 'resize', () => { this.layout(); this.L.forEach((l) => { if (l.rope) l.r = this.rest; }); this.wake(); });
    const io = new IntersectionObserver((x) => { this.seen = x[0].isIntersecting; this.seen ? this.wake() : 0; }); io.observe(this.o.canvas); this.off.push(() => io.disconnect()); this.seen = true;
  }
  flip() { this.face = this.face ? 0 : Math.PI; const P = this.P, N = this.N, b = this.basis(); for (const [i, s] of [[1, -1], [2, 1], [3, -1], [4, 1]]) P[N + i].o.addScaledVector(b.z, s * .045); for (let i = 1; i < 5; i++) P[N + i].o.y -= .03; this.wake(); }

  advance(dt) { const h = 1 / 120; this.acc = Math.min(this.acc + dt, .1); while (this.acc >= h) { this.step(h); this.acc -= h; } }
  render() { this.pose(); this.R.render(this.scene, this.cam); }
  wake() { if (this.raf || this.dead) return; this.prev = performance.now(); const f = (n) => { this.raf = 0; if (this.dead || !this.seen) return; this.advance(Math.min(.1, (n - this.prev) / 1000)); this.prev = n; this.render(); this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f); }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.off.forEach((f) => f()); this.R.dispose(); }
}
Badge.QR = '11111110101010011100001111111|10000010110100001001001000001|10111010111010011011101011101|10111010011000001110101011101|10111010110100111011001011101|10000010011100011000001000001|11111110101010101010101111111|00000000000001011000000000000|10011111111001000110010010111|00010001110001001101000110110|10100011100101011110110100100|10111101011101001111100001001|11111110000011011000101100001|11110000001001101010101011111|01011110110101001101101100101|01011000110010010010011110101|00110010110110100010100001000|11001000011011101101100010110|11101011100000011101010001001|11011000001100100000100111100|11110110100011110101111111110|00000000101010111010100011000|11111110110000111101101011000|10000010111100100101100010001|10111010100001111001111111011|10111010111000011011010100001|10111010011000011000110110111|10000010010111111010001101101|11111110101101010001100011000';
window.Badge = Badge;
