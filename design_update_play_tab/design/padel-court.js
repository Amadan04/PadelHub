(function () {
  if (customElements.get('padel-court')) return;
  const SRC = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
  const load = () => window.__ph3 || (window.__ph3 = import((window.__resources && window.__resources.three) || SRC));
  const TH = {
    friendly: { bg: 0xF6EFE4, ground: 0xEADCC6, apron: 0x3C7C66, turf: 0x2F6B5A, line: 0xFFFBF5, glass: 0xCFE8E0, frame: 0x2A2118, mesh: 0x2A2118, ball: 0xE4EC3C, net: 0x2A2118, a: 0xC8553D, b: 0xE9B949, c: 0x2F6B5A, booked: 0xC8553D, night: false, labelBg: '#FFFBF5', labelInk: '#2A2118', bookedInk: '#C8553D', freeInk: '#2F6B5A', selInk: '#C8553D', font: "'Bricolage Grotesque', sans-serif" },
    padel: { real: true, bg: 0xF4F6F9, ground: 0xE3E8EE, apron: 0x1B437D, turf: 0x2459A8, line: 0xFFFFFF, glass: 0xDCE8F5, frame: 0x0D1B2E, mesh: 0x0D1B2E, ball: 0xD7F23C, net: 0x0D1B2E, a: 0xD7F23C, b: 0xD7F23C, c: 0xFFFFFF, booked: 0x0D1B2E, night: false, clean: true, sky: 0xFFFFFF, gnd: 0xC9D3DE, sun: 0xFFFFFF, labelBg: '#FFFFFF', labelInk: '#0D1B2E', bookedInk: '#6A7686', freeInk: '#1F5FB8', selInk: '#1F5FB8', font: "'Geist', sans-serif" },
    padelpro: { real: true, bg: 0xF4F6F9, ground: 0xE3E8EE, apron: 0x1B437D, turf: 0x2459A8, line: 0xFFFFFF, glass: 0xDCE8F5, frame: 0x0D1B2E, mesh: 0x0D1B2E, ball: 0xD7F23C, net: 0xFFFFFF, a: 0xD7F23C, b: 0xD7F23C, c: 0xFFFFFF, booked: 0x0D1B2E, night: false, clean: true, caps: true, sky: 0xFFFFFF, gnd: 0xC9D3DE, sun: 0xFFFFFF, labelBg: '#0D1B2E', labelInk: '#FFFFFF', bookedInk: '#8FA0B5', freeInk: '#D7F23C', selInk: '#D7F23C', font: "'Archivo', sans-serif" },
    club: { bg: 0xF5F5F2, ground: 0xE6E8E3, apron: 0x234F8C, turf: 0x2A5C9E, line: 0xFFFFFF, glass: 0xDCE6EE, frame: 0x1A1D1B, mesh: 0x1A1D1B, ball: 0xE6F04A, net: 0x1A1D1B, a: 0x0B6E4F, b: 0x111412, c: 0xFFFFFF, booked: 0x111412, night: false, clean: true, sky: 0xFFFFFF, gnd: 0xD5D9D3, sun: 0xFFF8EE, labelBg: '#FFFFFF', labelInk: '#111412', bookedInk: '#5F6661', freeInk: '#0B6E4F', selInk: '#0B6E4F', font: "'Geist', sans-serif" },
    pro: { bg: 0xF1F1EE, ground: 0xE2E2DD, apron: 0x1E2123, turf: 0x34383B, line: 0xFFFFFF, glass: 0xE4E8EA, frame: 0x0A0A0A, mesh: 0x0A0A0A, ball: 0xE6F04A, net: 0xFFFFFF, a: 0xE5470E, b: 0x0A0A0A, c: 0xFFFFFF, booked: 0xE5470E, night: false, clean: true, caps: true, sky: 0xFFFFFF, gnd: 0xCFCFCA, sun: 0xFFFFFF, labelBg: '#0A0A0A', labelInk: '#FFFFFF', bookedInk: '#FF7A45', freeInk: '#9BE8B4', selInk: '#FF7A45', font: "'Archivo', sans-serif" },
    energetic: { bg: 0x0B0C09, ground: 0x121410, apron: 0x1A221C, turf: 0x22302A, line: 0xF2F4EA, glass: 0x8FA394, frame: 0x050505, mesh: 0x6A7262, ball: 0xD4F53C, net: 0xF2F4EA, a: 0xD4F53C, b: 0xFF5A36, c: 0xF2F4EA, booked: 0xFF5A36, night: true, labelBg: '#0E0F0C', labelInk: '#F2F4EA', bookedInk: '#FF5A36', freeInk: '#D4F53C', selInk: '#D4F53C', font: "'Archivo', sans-serif" }
  };
  const VIEWS = [{ theta: .8, phi: 1.0, r: 34 }, { theta: 0.001, phi: .22, r: 38 }, { theta: Math.PI / 2 - .15, phi: 1.34, r: 17 }, { theta: 2.5, phi: .82, r: 27 }];
  const lerp = (a, b, t) => a + (b - a) * t;

  function dispose(o) { o.traverse(n => { n.geometry && n.geometry.dispose(); const m = n.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { ['map', 'bumpMap', 'alphaMap', 'roughnessMap'].forEach(k => x[k] && x[k].dispose()); x.dispose(); }); }); }
  function grid(T, w, h, dx, dy, color, op) {
    const p = [];
    for (let x = 0; x <= w + 1e-6; x += dx) p.push(x - w / 2, 0, 0, x - w / 2, h, 0);
    for (let y = 0; y <= h + 1e-6; y += dy) p.push(-w / 2, y, 0, w / 2, y, 0);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    return new T.LineSegments(g, new T.LineBasicMaterial({ color, transparent: true, opacity: op }));
  }
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  function texs(T, th) {
    const tx = (c, rx, ry, srgb) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
    const col = new T.Color(th.turf);
    const turfC = cv(512, 512, (x, w, h) => {
      x.fillStyle = hex(th.turf); x.fillRect(0, 0, w, h);
      for (let i = 0; i < 26000; i++) { const v = (Math.random() - .5) * .22, c2 = col.clone().offsetHSL(0, v * .2, v); x.strokeStyle = '#' + c2.getHexString(); x.globalAlpha = .55; const px = Math.random() * w, py = Math.random() * h, a = Math.random() * 6.28; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 3, py + Math.sin(a) * 3); x.stroke(); }
      x.globalAlpha = .18; for (let i = 0; i < 2600; i++) { x.fillStyle = Math.random() < .5 ? '#d9c9a6' : '#9a8a6c'; x.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4); }
    });
    const bumpC = cv(256, 256, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const g = 90 + Math.random() * 120 | 0; x.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } });
    const concC = cv(256, 256, (x, w, h) => { x.fillStyle = hex(th.ground); x.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { x.globalAlpha = .06 + Math.random() * .06; x.fillStyle = Math.random() < .5 ? '#ffffff' : '#7d8794'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
    const meshC = cv(128, 128, (x, w, h) => { x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h); x.moveTo(w, 0); x.lineTo(0, h); x.stroke(); });
    const netC = cv(64, 64, (x, w, h) => { x.strokeStyle = '#fff'; x.lineWidth = 14; x.strokeRect(0, 0, w, h); });
    const ballC = cv(512, 256, (x, w, h) => {
      x.fillStyle = hex(th.ball); x.fillRect(0, 0, w, h);
      for (let i = 0; i < 14000; i++) { x.globalAlpha = .08; x.fillStyle = Math.random() < .5 ? '#ffffff' : '#6f7d00'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      x.globalAlpha = 1; x.strokeStyle = '#f4f6ee'; x.lineWidth = 9; x.beginPath(); for (let i = 0; i <= w; i += 4) { const y = h / 2 + Math.sin(i / w * Math.PI * 4) * h * .26; i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke();
    });
    const turf = tx(turfC, 5, 10, true), bump = tx(bumpC, 18, 36), conc = tx(concC, 40, 40, true), mesh = tx(meshC, 1, 1), net = tx(netC, 1, 1), ball = tx(ballC, 1, 1, true);
    ball.wrapS = ball.wrapT = T.ClampToEdgeWrapping;
    return { turf, bump, conc, mesh, net, ball };
  }
  function makeEnv(T, r) {
    const pm = new T.PMREMGenerator(r), s = new T.Scene();
    const room = new T.Mesh(new T.BoxGeometry(60, 30, 60), new T.MeshBasicMaterial({ color: 0xB9C2CC, side: T.BackSide })); room.position.y = 12; s.add(room);
    const fl = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshBasicMaterial({ color: 0x8C949C })); fl.rotation.x = -Math.PI / 2; fl.position.y = -2.9; s.add(fl);
    const lamp = (w, d, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ color: new T.Color(1, 1, 1).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    lamp(22, 8, 0, 26, 0, 4); lamp(10, 10, 24, 12, 10, 3.2); lamp(10, 10, -24, 10, -14, 2.2); lamp(14, 6, 6, 8, -28, 1.8);
    const t = pm.fromScene(s, .035).texture; pm.dispose(); s.traverse(o => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); }); return t;
  }
  function courtReal(T, th, X) {
    const g = new T.Group(), W = 10, L = 20;
    const slab = new T.Mesh(new T.BoxGeometry(W + 1.2, .14, L + 1.2), new T.MeshStandardMaterial({ color: 0xA9B1BA, roughness: .92 })); slab.position.y = .07; slab.receiveShadow = true; slab.castShadow = true; g.add(slab);
    const turfMat = new T.MeshStandardMaterial({ map: X.turf, bumpMap: X.bump, bumpScale: 1.4, roughness: .96, emissive: th.a, emissiveIntensity: 0 });
    const turf = new T.Mesh(new T.BoxGeometry(W, .03, L), turfMat); turf.position.y = .155; turf.receiveShadow = true; g.add(turf);
    const apron = new T.Mesh(new T.BoxGeometry(W + 1.2, .3, L + 1.2), new T.MeshBasicMaterial({ visible: false })); apron.position.y = .15; g.add(apron);
    const lm = new T.MeshStandardMaterial({ color: 0xF6F8FA, roughness: .7 });
    const ln = (w, l, x, z) => { const m = new T.Mesh(new T.BoxGeometry(w, .006, l), lm); m.position.set(x, .173, z); m.receiveShadow = true; g.add(m); };
    ln(W, .05, 0, L / 2 - .025); ln(W, .05, 0, -L / 2 + .025); ln(.05, L, W / 2 - .025, 0); ln(.05, L, -W / 2 + .025, 0);
    ln(W, .05, 0, 6.95); ln(W, .05, 0, -6.95); ln(.05, 13.9, 0, 0);
    const steel = new T.MeshStandardMaterial({ color: th.frame, roughness: .38, metalness: .85 });
    const glassM = new T.MeshPhysicalMaterial({ color: 0xFFFFFF, transmission: 1, thickness: .012, ior: 1.52, roughness: .04, metalness: 0, attenuationColor: new T.Color(0xCFE6E2), attenuationDistance: .25, specularIntensity: 1, envMapIntensity: 1.2 });
    const glass = (w, h, x, z, ry) => { const m = new T.Mesh(new T.BoxGeometry(w - .04, h, .012), glassM); m.position.set(x, .17 + h / 2, z); m.rotation.y = ry || 0; m.receiveShadow = true; g.add(m); };
    for (let i = 0; i < 4; i++) { const x = -W / 2 + 1.25 + i * 2.5; glass(2.5, 3, x, L / 2); glass(2.5, 3, x, -L / 2); }
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => { glass(2, 3, sx * W / 2, sz * (L / 2 - 1), Math.PI / 2); glass(2, 2, sx * W / 2, sz * (L / 2 - 3), Math.PI / 2); }));
    const post = (x, z, h) => { const m = new T.Mesh(new T.BoxGeometry(.08, h, .08), steel); m.position.set(x, .17 + h / 2, z); m.castShadow = true; g.add(m); };
    for (let x = -W / 2; x <= W / 2 + .01; x += 2.5) { post(x, L / 2 + .05, 4); post(x, -L / 2 - .05, 4); }
    for (let z = -L / 2 + 2; z <= L / 2 - 1.99; z += 2) { post(W / 2 + .05, z, 3); post(-W / 2 - .05, z, 3); }
    const rail = (w, x, y, z, ry) => { const m = new T.Mesh(new T.BoxGeometry(w, .05, .05), steel); m.position.set(x, y, z); m.rotation.y = ry || 0; m.castShadow = true; g.add(m); };
    [L / 2 + .05, -L / 2 - .05].forEach(z => { rail(W, 0, 4.17, z); rail(W, 0, 3.17, z); });
    [W / 2 + .05, -W / 2 - .05].forEach(x => { rail(L - 4, x, 3.17, 0, Math.PI / 2); rail(L - 4, x, .2, 0, Math.PI / 2); });
    const meshMat = (rx, ry) => { const t = X.mesh.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new T.MeshStandardMaterial({ color: th.frame, metalness: .7, roughness: .45, alphaMap: t, transparent: true, opacity: .95, depthWrite: false, side: T.DoubleSide }); };
    [L / 2 + .05, -L / 2 - .05].forEach(z => { const m = new T.Mesh(new T.PlaneGeometry(W, 1), meshMat(W / .1, 1 / .1)); m.position.set(0, 3.67, z); m.castShadow = true; g.add(m); });
    [W / 2 + .05, -W / 2 - .05].forEach(x => { const m = new T.Mesh(new T.PlaneGeometry(L - 8, 3), meshMat((L - 8) / .1, 3 / .1)); m.position.set(x, 1.67, 0); m.rotation.y = Math.PI / 2; m.castShadow = true; g.add(m); });
    [-1, 1].forEach(s => { const p = new T.Mesh(new T.CylinderGeometry(.045, .045, 1.02, 16), steel); p.position.set(s * (W / 2 + .1), .68, 0); p.castShadow = true; g.add(p); });
    const nt = X.net.clone(); nt.needsUpdate = true; nt.repeat.set((W + .2) / .06, .84 / .06);
    const netMesh = new T.Mesh(new T.PlaneGeometry(W + .2, .84), new T.MeshStandardMaterial({ color: 0x15202E, roughness: .9, alphaMap: nt, transparent: true, opacity: 1, depthWrite: false, side: T.DoubleSide })); netMesh.position.set(0, .66, 0); netMesh.castShadow = true; g.add(netMesh);
    const tape = new T.Mesh(new T.BoxGeometry(W + .2, .05, .015), new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: .6 })); tape.position.set(0, 1.07, 0); tape.castShadow = true; g.add(tape);
    return { g, turfMat, apron };
  }
  function player(T, shirt) {
    const skin = new T.MeshStandardMaterial({ color: 0xB98762, roughness: .6 }), sh = new T.MeshStandardMaterial({ color: shirt, roughness: .75 }), dk = new T.MeshStandardMaterial({ color: 0x14202E, roughness: .8 }), shoe = new T.MeshStandardMaterial({ color: 0xF2F2F2, roughness: .5 });
    const cap = (r, l, m) => { const x = new T.Mesh(new T.CapsuleGeometry(r, l, 4, 12), m); x.castShadow = true; return x; };
    const g = new T.Group(), body = new T.Group(); g.add(body);
    const legs = [-1, 1].map(s => { const p = new T.Group(); p.position.set(s * .11, .92, 0); const th = cap(.085, .34, skin); th.position.y = -.25; const knee = new T.Group(); knee.position.y = -.47; const sn = cap(.065, .34, skin); sn.position.y = -.2; const so = new T.Mesh(new T.BoxGeometry(.11, .08, .27), shoe); so.position.set(0, -.41, .05); so.castShadow = true; knee.add(sn, so); p.add(th, knee); body.add(p); p.userData.knee = knee; return p; });
    const shorts = new T.Mesh(new T.CylinderGeometry(.2, .23, .3, 16), dk); shorts.position.y = .86; shorts.castShadow = true; body.add(shorts);
    const torso = cap(.18, .4, sh); torso.position.y = 1.3; torso.scale.set(1.12, 1, .72); body.add(torso);
    const head = new T.Mesh(new T.SphereGeometry(.115, 20, 16), skin); head.position.y = 1.83; head.castShadow = true; body.add(head);
    const cap2 = new T.Mesh(new T.SphereGeometry(.12, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.1), dk); cap2.position.y = 1.85; body.add(cap2);
    const arm = (s) => { const p = new T.Group(); p.position.set(s * .27, 1.56, 0); const a = cap(.048, .5, skin); a.position.y = -.3; p.add(a); body.add(p); return p; };
    const armR = arm(1), armL = arm(-1);
    const rk = new T.Group(); rk.position.y = -.58; armR.add(rk);
    const handle = new T.Mesh(new T.CylinderGeometry(.018, .02, .16, 10), dk); handle.position.y = -.06; rk.add(handle);
    const face = new T.Mesh(new T.CylinderGeometry(.13, .13, .036, 32), new T.MeshStandardMaterial({ color: 0x1A2533, roughness: .35, metalness: .2 })); face.scale.set(1, 1, 1.12); face.rotation.x = Math.PI / 2; face.position.y = -.31; face.castShadow = true; rk.add(face);
    const rim = new T.Mesh(new T.TorusGeometry(.135, .012, 8, 40), new T.MeshStandardMaterial({ color: shirt, roughness: .4 })); rim.scale.set(1, 1.12, 1); rim.position.y = -.31; rk.add(rim);
    armL.rotation.set(-.5, 0, -.25); armR.rotation.x = -.5;
    return { g, body, armR, armL, legs };
  }
  function court(T, th, X) {
    if (th.real) return courtReal(T, th, X);
    const g = new T.Group(), W = 10, L = 20;
    const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .9, metalness: 0 }, o || {}));
    const apron = new T.Mesh(new T.BoxGeometry(W + 1.6, .12, L + 1.6), std(th.apron)); apron.position.y = .06; apron.receiveShadow = true; g.add(apron);
    const turfMat = std(th.turf, { emissive: th.night ? th.a : th.b, emissiveIntensity: 0 });
    const turf = new T.Mesh(new T.BoxGeometry(W, .04, L), turfMat); turf.position.y = .14; turf.receiveShadow = true; g.add(turf);
    const lm = new T.MeshBasicMaterial({ color: th.line });
    const ln = (w, l, x, z) => { const m = new T.Mesh(new T.BoxGeometry(w, .012, l), lm); m.position.set(x, .166, z); g.add(m); };
    ln(W, .07, 0, L / 2 - .035); ln(W, .07, 0, -L / 2 + .035); ln(.07, L, W / 2 - .035, 0); ln(.07, L, -W / 2 + .035, 0);
    ln(W, .06, 0, 6.95); ln(W, .06, 0, -6.95); ln(.06, 13.9, 0, 0);
    const pm = std(th.frame, { roughness: .4, metalness: .6 });
    [-1, 1].forEach(s => { const p = new T.Mesh(new T.CylinderGeometry(.06, .06, 1, 10), pm); p.position.set(s * (W / 2 + .15), .66, 0); p.castShadow = true; g.add(p); });
    const net = grid(T, W + .3, .86, .12, .12, th.net, .5); net.position.set(0, .2, 0); g.add(net);
    const band = new T.Mesh(new T.BoxGeometry(W + .3, .06, .04), lm); band.position.set(0, 1.08, 0); g.add(band);
    const gm = new T.MeshStandardMaterial({ color: th.glass, transparent: true, opacity: th.night ? .1 : .22, roughness: .05, metalness: .2, side: T.DoubleSide, depthWrite: false });
    const glass = (w, h, x, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), gm); m.position.set(x, .14 + h / 2, z); m.rotation.y = ry || 0; g.add(m); };
    glass(W, 3, 0, L / 2); glass(W, 3, 0, -L / 2);
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => glass(2, 3, sx * W / 2, sz * (L / 2 - 1), Math.PI / 2)));
    const post = (x, z, h) => { const m = new T.Mesh(new T.BoxGeometry(.1, h, .1), pm); m.position.set(x, .14 + h / 2, z); m.castShadow = true; g.add(m); };
    for (let x = -W / 2; x <= W / 2 + .01; x += 2.5) { post(x, L / 2, 4); post(x, -L / 2, 4); }
    for (let z = -L / 2 + 2; z <= L / 2 - 1.99; z += 2) { post(W / 2, z, 3); post(-W / 2, z, 3); }
    [L / 2, -L / 2].forEach(z => { const m = grid(T, W, 1, .25, .25, th.mesh, .3); m.position.set(0, 3.14, z); g.add(m); });
    [W / 2, -W / 2].forEach(x => { const m = grid(T, L - 4, 3, .25, .25, th.mesh, .22); m.position.set(x, .14, 0); m.rotation.y = Math.PI / 2; g.add(m); });
    return { g, turfMat, apron };
  }
  function palm(T, x, z, s) {
    const g = new T.Group();
    const tr = new T.Mesh(new T.CylinderGeometry(.14, .26, 5, 7), new T.MeshStandardMaterial({ color: 0x8A6A48, roughness: 1 }));
    tr.position.y = 2.5; tr.castShadow = true; g.add(tr);
    const lm = new T.MeshStandardMaterial({ color: 0x4F8A5E, roughness: .9, flatShading: true });
    for (let i = 0; i < 8; i++) {
      const pv = new T.Group(); pv.position.y = 5; pv.rotation.y = i / 8 * Math.PI * 2 + s;
      const l = new T.Mesh(new T.ConeGeometry(.5, 3.4, 4), lm); l.scale.set(1, 1, .22); l.rotation.z = -(Math.PI / 2 + .45); l.position.x = 1.5; l.position.y = -.4; l.castShadow = true;
      pv.add(l); g.add(pv);
    }
    g.position.set(x, 0, z); g.rotation.z = (s - .5) * .12; g.scale.setScalar(.55 + s * .25); return g;
  }
  function glowTex(T) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(.25, 'rgba(240,255,200,.5)'); gr.addColorStop(1, 'rgba(240,255,200,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
  }
  function label(T, th, title, sub, subInk) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 200; const x = c.getContext('2d');
    const r = th.night || th.caps ? 10 : (th.clean ? 36 : 70); x.fillStyle = th.labelBg; x.beginPath(); x.roundRect ? x.roundRect(8, 8, 496, 184, r) : x.rect(8, 8, 496, 184); x.fill();
    if (th.night) { x.strokeStyle = subInk; x.lineWidth = 6; x.stroke(); }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = th.labelInk; const up = th.night || th.caps; x.font = `${th.night ? 'italic 800' : (th.caps ? '800' : '600')} 74px ${th.font}`; x.fillText(up ? title.toUpperCase() : title, 256, 80);
    x.fillStyle = subInk; x.font = `700 44px ${th.font}`; x.fillText(up ? sub.toUpperCase() : sub, 256, 148);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); sp.scale.set(6.4, 2.5, 1); sp.renderOrder = 10; return sp;
  }

  class PadelCourt extends HTMLElement {
    static get observedAttributes() { return ['theme', 'mode', 'courts', 'booked', 'selected', 'view', 'bookedtext']; }
    connectedCallback() {
      if (this._init) return; this._init = true;
      Object.assign(this.style, { display: 'block', width: '100%', height: '100%', position: 'relative', touchAction: 'none', cursor: 'grab', overflow: 'hidden' });
      load().then(T => { if (!this.isConnected || this.renderer) return; this.T = T; this.setup(); }).catch(e => console.warn('three load failed', e));
    }
    disconnectedCallback() {
      cancelAnimationFrame(this._raf); window.__phLive && window.__phLive.delete(this); this._ro && this._ro.disconnect(); this._io && this._io.disconnect();
      if (this.scene) dispose(this.scene); if (this.env) { this.env.dispose(); this.env = null; }
      if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss && this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
      this.renderer = null; this.scene = null; this._init = false;
    }
    attributeChangedCallback(n, o, v) {
      if (!this.renderer || o === v) return;
      if (n === 'theme' || n === 'mode' || n === 'courts') this.build(); else this.apply();
    }
    setup() {
      const T = this.T;
      const r = new T.WebGLRenderer({ antialias: true });
      r.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = T.SRGBColorSpace;
      Object.assign(r.domElement.style, { width: '100%', height: '100%', display: 'block' });
      this.appendChild(r.domElement); this.renderer = r;
      this.camera = new T.PerspectiveCamera(40, 1, .1, 500);
      this.ray = new T.Raycaster(); this.dummy = new T.Object3D();
      this.cam = { theta: .8, phi: 1, r: 34, tx: 0 }; this.camT = { ...this.cam };
      this.hover = -1;
      this.addEventListener('pointerdown', e => { e.stopPropagation(); this.drag = { x: e.clientX, y: e.clientY, m: 0 }; this.setPointerCapture && this.setPointerCapture(e.pointerId); this.style.cursor = 'grabbing'; this.lastI = performance.now(); });
      this.addEventListener('pointermove', e => {
        if (this.drag) {
          e.stopPropagation();
          const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y; this.drag.x = e.clientX; this.drag.y = e.clientY; this.drag.m += Math.abs(dx) + Math.abs(dy);
          this.camT.theta -= dx * .008; this.camT.phi = Math.max(.18, Math.min(1.42, this.camT.phi - dy * .006)); this.lastI = performance.now();
        } else if (this.mode === 'picker') {
          const h = this.pick(e); if (h !== this.hover) { this.hover = h; this.style.cursor = h >= 0 ? 'pointer' : 'grab'; }
        }
      });
      const up = e => { if (!this.drag) return; const m = this.drag.m; this.drag = null; this.style.cursor = 'grab'; if (m < 6) this.click(e); };
      this.addEventListener('pointerup', up); this.addEventListener('pointercancel', () => { this.drag = null; });
      this.addEventListener('pointerleave', () => { this.hover = -1; });
      this._ro = new ResizeObserver(() => this.resize()); this._ro.observe(this);
      this._vis = true; this._io = new IntersectionObserver(es => { this._vis = es[0].isIntersecting; }); this._io.observe(this);
      this.clock = new T.Clock();
      this.build(); this.resize();
      const loop = () => { this._raf = requestAnimationFrame(loop); if (!this._vis || document.hidden) { this.clock.getDelta(); return; } const n = (window.__phLive = (window.__phLive || new Set())).add(this).size; this._f = (this._f || 0) + 1; if (n > 3 && this._f % 2) return; this.tick(); };
      loop();
      document.fonts && document.fonts.ready.then(() => { if (this.courts) { this.courts.forEach(c => c.lk = null); this.apply(); } });
    }
    resize() { if (!this.renderer) return; const w = this.clientWidth || 1, h = this.clientHeight || 1; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
    pick(e) {
      if (!this.hits) return -1;
      const b = this.getBoundingClientRect();
      const m = new this.T.Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1);
      this.ray.setFromCamera(m, this.camera); const h = this.ray.intersectObjects(this.hits, false);
      return h.length ? h[0].object.userData.idx : -1;
    }
    click(e) {
      if (this.mode === 'picker') {
        const i = this.pick(e); if (i < 0) return;
        this.dispatchEvent(new CustomEvent('courtpick', { bubbles: true, composed: true, detail: { index: i, booked: !!this.courts[i].booked, theme: this.getAttribute('theme'), group: this.getAttribute('group') } }));
      } else if (this.mode === 'celebrate') this.burst();
      else if (this.rally) this.rally.dur = .7;
    }
    build() {
      const T = this.T, th = TH[this.getAttribute('theme')] || TH.friendly; this.th = th;
      if (this.scene) dispose(this.scene);
      const sc = new T.Scene(); this.scene = sc; sc.background = new T.Color(th.bg); sc.fog = new T.Fog(th.bg, th.night ? 40 : 70, th.night ? 150 : 220);
      const X = th.real ? texs(T, th) : null; this.renderer.toneMappingExposure = th.real ? .95 : 1.05;
      if (th.real) { if (!this.env) this.env = makeEnv(T, this.renderer); sc.environment = this.env; sc.fog = new T.Fog(th.bg, 60, 160); }
      const mode = this.getAttribute('mode') || 'hero'; this.mode = mode;
      const n = mode === 'picker' ? Math.max(1, +this.getAttribute('courts') || 3) : 1; this.n = n;
      const span = n * 13;
      const ground = new T.Mesh(new T.CircleGeometry(200, 48), th.real ? new T.MeshStandardMaterial({ map: X.conc, roughness: .95, envMapIntensity: .4 }) : new T.MeshStandardMaterial({ color: th.ground, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
      if (!th.night) {
        sc.add(new T.HemisphereLight(th.sky || 0xFFF3E0, th.gnd || 0xC9A57E, th.real ? .35 : 1.15));
        const d = new T.DirectionalLight(th.sun || 0xFFE6C2, th.real ? 2.6 : 2.3); d.position.set(14, 26, 10); d.castShadow = true; d.shadow.mapSize.set(th.real ? 2048 : 1024, th.real ? 2048 : 1024); if (th.real) { d.shadow.radius = 3; d.shadow.normalBias = .02; }
        const b = Math.max(20, span / 2 + 10); Object.assign(d.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: 1, far: 90 }); d.shadow.bias = -.0006; sc.add(d);
        if (!th.clean) [[-span / 2 - 9, -10, .2], [span / 2 + 9, 6, .7], [-span / 2 - 8, 14, .9], [span / 2 + 11, -15, .4], [-span / 2 - 14, 2, .55]].forEach(p => sc.add(palm(T, p[0], p[1], p[2])));
      } else {
        sc.add(new T.HemisphereLight(0x9AA6A0, 0x0B0C09, .35));
        const gt = glowTex(T), hx = span / 2 + 2.5;
        [[-hx, -11.5], [hx, -11.5], [-hx, 11.5], [hx, 11.5]].forEach((p, i) => {
          const pole = new T.Mesh(new T.CylinderGeometry(.12, .16, 9, 8), new T.MeshStandardMaterial({ color: 0x1A1C17, roughness: .6, metalness: .5 })); pole.position.set(p[0], 4.5, p[1]); sc.add(pole);
          const head = new T.Mesh(new T.BoxGeometry(1.6, .35, .5), new T.MeshBasicMaterial({ color: 0xF6FFE6 })); head.position.set(p[0], 9.1, p[1]); head.lookAt(0, 0, 0); sc.add(head);
          const sp = new T.SpotLight(0xF4FFE0, 3.4, 0, .7, .6, 0); sp.position.set(p[0], 9.1, p[1]); sp.target.position.set(p[0] * .35, 0, p[1] * .3);
          sp.castShadow = i < 2; if (sp.castShadow) sp.shadow.mapSize.set(1024, 1024); sc.add(sp, sp.target);
          const gl = new T.Sprite(new T.SpriteMaterial({ map: gt, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); gl.scale.set(3, 3, 1); gl.material.opacity = .7; gl.position.copy(head.position); sc.add(gl);
        });
      }
      this.courts = []; this.hits = [];
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 13, c = court(T, th, X); c.g.position.x = x; c.x = x; sc.add(c.g);
        c.apron.userData.idx = i; this.hits.push(c.apron);
        if (mode === 'picker') {
          c.ov = new T.Mesh(new T.PlaneGeometry(10, 20), new T.MeshBasicMaterial({ color: th.booked, transparent: true, opacity: 0, depthWrite: false })); c.ov.rotation.x = -Math.PI / 2; c.ov.position.set(x, .2, 0); sc.add(c.ov);
          c.ring = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(11.4, .5, 21.4)), new T.LineBasicMaterial({ color: th.a, transparent: true })); c.ring.position.set(x, .3, 0); c.ring.visible = false; sc.add(c.ring);
        }
        this.courts.push(c);
      }
      const ball = new T.Mesh(new T.SphereGeometry(th.real ? .17 : .24, 32, 20), th.real ? new T.MeshPhysicalMaterial({ map: X.ball, roughness: .95, sheen: 1, sheenRoughness: .6, sheenColor: new T.Color(0xF6FFC8), envMapIntensity: .6 }) : new T.MeshStandardMaterial({ color: th.ball, emissive: th.ball, emissiveIntensity: th.night ? .6 : .2, roughness: .5 }));
      this.br = th.real ? .17 : .24;
      ball.castShadow = true; sc.add(ball); this.ball = ball;
      const blob = new T.Mesh(new T.CircleGeometry(.4, 24), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .25, depthWrite: false })); blob.rotation.x = -Math.PI / 2; sc.add(blob); this.blob = blob;
      this.trail = []; this.hist = [];
      if (mode === 'hero') {
        const tn = th.real ? 0 : 8; for (let i = 0; i < tn; i++) { const m = new T.Mesh(new T.SphereGeometry((th.real ? .13 : .2) - i * (th.real ? .016 : .018), 12, 8), new T.MeshBasicMaterial({ color: th.ball, transparent: true, opacity: (th.real ? .22 : .45) - i * (th.real ? .03 : .05), depthWrite: false })); sc.add(m); this.trail.push(m); }
        this.rally = { from: { x: -2, z: -7 }, to: { x: 2, z: 7.5 }, t: 0, dur: 1.3 };
        this.players = [[-2.6, -7.6, th.a], [2.6, -7.6, th.a], [-2.6, 7.6, th.real ? 0xFFFFFF : th.b], [2.6, 7.6, th.real ? 0xFFFFFF : th.b]].map(p => {
          let P;
          if (th.real) { P = player(T, p[2]); P.g.rotation.y = p[1] < 0 ? 0 : Math.PI; P.g.position.set(p[0], .17, p[1]); }
          else { const m = new T.Mesh(new T.CapsuleGeometry(.36, 1.05, 6, 14), new T.MeshStandardMaterial({ color: p[2], roughness: .5, emissive: th.night ? p[2] : 0x000000, emissiveIntensity: th.night ? .25 : 0 })); m.castShadow = true; m.position.set(p[0], .9, p[1]); P = { g: m }; }
          Object.assign(P, { home: p[0], side: Math.sign(p[1]), vx: 0, sw: 0 }); sc.add(P.g); return P;
        });
      } else { this.rally = null; this.players = []; }
      this.conf = null; this.waves = [];
      if (mode === 'celebrate') {
        const N = 340, im = new T.InstancedMesh(new T.PlaneGeometry(.34, .17), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .6 }), N);
        const cols = [th.a, th.b, th.c, th.ball, th.line];
        const P = []; for (let i = 0; i < N; i++) { im.setColorAt(i, new T.Color(cols[i % cols.length])); P.push({ x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0 }); }
        sc.add(im); this.conf = { im, P }; this.cam = { theta: -.8, phi: .22, r: 75, tx: 0 };
        setTimeout(() => this.burst(), 450); this.phase = 0;
      }
      this.apply(true);
    }
    burst() {
      if (!this.conf) return;
      this.conf.P.forEach(p => { const a = Math.random() * Math.PI * 2, s = Math.random() * 7; Object.assign(p, { x: (Math.random() - .5) * 2, y: 1.2, z: (Math.random() - .5) * 2, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 9 + Math.random() * 10, rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, wx: (Math.random() - .5) * 14, wy: (Math.random() - .5) * 14, wz: (Math.random() - .5) * 14 }); });
    }
    apply(first) {
      if (!this.scene) return;
      const T = this.T, th = this.th, mode = this.mode;
      const sel = parseInt(this.getAttribute('selected')); this.sel = isNaN(sel) ? -1 : sel;
      const booked = new Set((this.getAttribute('booked') || '').split(',').filter(s => s !== '').map(Number));
      const near = (v) => v + Math.PI * 2 * Math.round((this.cam.theta - v) / (Math.PI * 2));
      if (mode === 'picker') {
        const bt = this.getAttribute('bookedtext') || 'Booked';
        this.courts.forEach((c, i) => {
          c.booked = booked.has(i); c.ov.material.opacity = c.booked ? .62 : 0; c.ring.visible = i === this.sel;
          const sub = c.booked ? bt : (i === this.sel ? 'Selected' : 'Free'), ink = c.booked ? th.bookedInk : (i === this.sel ? th.selInk : th.freeInk);
          if (c.lk !== sub) { if (c.label) { this.scene.remove(c.label); c.label.material.map.dispose(); c.label.material.dispose(); } c.label = label(T, th, 'Court ' + (i + 1), sub, ink); c.label.position.set(c.x, 5.4, -10.4); this.scene.add(c.label); c.lk = sub; }
        });
        const ov = { theta: near(.42), phi: .92, r: 14 + this.n * 8.5, tx: 0 };
        if (this.sel >= 0 && this.n > 1) Object.assign(ov, { tx: this.courts[this.sel].x, r: 26 });
        if (first) { this.cam = { ...ov, r: ov.r * 1.6, phi: .5 }; }
        Object.assign(this.camT, ov); this.auto = false;
      } else if (mode === 'hero') {
        const vi = +this.getAttribute('view') || 0, v = VIEWS[vi] || VIEWS[0];
        Object.assign(this.camT, v, { theta: near(v.theta), tx: 0 }); this.auto = vi === 0;
        if (first) this.cam = { ...this.camT, r: this.camT.r * 1.8, phi: .35 };
      } else { Object.assign(this.camT, { theta: near(.6), phi: 1.02, r: 22, tx: 0 }); this.auto = true; }
    }
    tick() {
      const dt = Math.min(this.clock.getDelta(), .05), t = this.clock.elapsedTime, T = this.T;
      const idle = performance.now() - (this.lastI || 0) > 2500;
      if (this.auto && idle && !this.drag) this.camT.theta += dt * (this.mode === 'celebrate' ? .22 : .09);
      const c = this.cam, k = 1 - Math.pow(.0015, dt);
      ['theta', 'phi', 'r', 'tx'].forEach(key => { c[key] += (this.camT[key] - c[key]) * k; });
      const asp = this.camera.aspect, f = asp < 1.2 ? Math.min(1.55, 1.1 / asp) : 1, rr = c.r * f;
      this.camera.position.set(c.tx + rr * Math.sin(c.phi) * Math.sin(c.theta), rr * Math.cos(c.phi) + .5, rr * Math.sin(c.phi) * Math.cos(c.theta));
      this.camera.lookAt(c.tx, .5, 0);
      const ball = this.ball, blob = this.blob;
      if (this.rally) {
        const R = this.rally; R.t += dt / R.dur;
        if (R.t >= 1) { R.from = R.to; R.to = { x: (Math.random() * 2 - 1) * 3.6, z: -Math.sign(R.from.z) * (6.2 + Math.random() * 2.6) }; R.t = 0; R.dur = 1.1 + Math.random() * .5; }
        const u = R.t, x = lerp(R.from.x, R.to.x, u), z = lerp(R.from.z, R.to.z, u);
        const br = this.br + .17; let y; if (u < .72) { const v = u / .72; y = 1.1 + (br - 1.1) * v + 4 * 2.4 * v * (1 - v); } else { const v = (u - .72) / .28; y = br + (1.1 - br) * v + 4 * .9 * v * (1 - v); }
        ball.position.set(x, y, z); ball.rotation.x += dt * 14 * Math.sign(R.to.z - R.from.z); ball.rotation.z += dt * 3;
        const sq = this.th.real ? Math.max(0, 1 - Math.abs(u - .72) * 30) : 0; ball.scale.set(1 + sq * .12, 1 - sq * .18, 1 + sq * .12);
        this.hist.unshift(ball.position.clone()); if (this.hist.length > 20) this.hist.pop();
        this.trail.forEach((m, i) => { const p = this.hist[Math.min(this.hist.length - 1, (i + 1) * 2)]; if (p) m.position.copy(p); });
        const side = Math.sign(R.to.z);
        [0, 1].forEach(pair => {
          const ps = this.players.filter(p => p.side === (pair ? 1 : -1));
          const recv = ps[0].side === side; let ci = Math.abs(ps[0].g.position.x - R.to.x) < Math.abs(ps[1].g.position.x - R.to.x) ? 0 : 1;
          ps.forEach((p, i) => {
            const hitter = recv && i === ci, tx = hitter ? R.to.x - (this.th.real ? .32 * (p.side < 0 ? 1 : -1) : 0) : p.home, px = p.g.position.x;
            const nx = px + (tx - px) * Math.min(1, dt * 2.4); p.vx = (nx - px) / Math.max(dt, 1e-4); p.g.position.x = nx;
            if (!p.armR) { p.g.position.y = .9 + Math.abs(Math.sin(t * 6 + i)) * .08; return; }
            const spd = Math.min(1, Math.abs(p.vx) / 3), ph = t * 13 + i;
            p.body.position.y = Math.abs(Math.sin(t * 5 + i * 2)) * .03 * (1 - spd) - spd * .05;
            p.legs.forEach((l, k) => { const a = Math.sin(ph + k * Math.PI) * .7 * spd; l.rotation.z = a * .6 * (p.side < 0 ? 1 : -1); l.rotation.x = -.15; l.userData.knee.rotation.x = .25 + Math.max(0, -Math.sin(ph + k * Math.PI)) * .6 * spd; });
            p.body.rotation.z = -p.vx * .025 * (p.side < 0 ? 1 : -1);
            const target = hitter && R.t > .62 ? Math.min(1, (R.t - .62) / .38) : 0; p.sw += (target - p.sw) * Math.min(1, dt * 14);
            const e = p.sw, back = Math.min(1, e / .6), fwd = Math.max(0, (e - .6) / .4);
            p.armR.rotation.x = -.5 + back * 1.3 - fwd * 2.6; p.armR.rotation.z = -.2 - back * .5 + fwd * .3; p.body.rotation.y = back * .5 - fwd * .9;
          });
        });
      } else if (this.mode === 'picker') {
        if (this.sel >= 0) { ball.visible = true; ball.position.set(this.courts[this.sel].x, .24 + Math.abs(Math.sin(t * 3.2)) * 2.6, 3); } else { ball.visible = false; }
        this.courts.forEach((cc, i) => { const tgt = i === this.sel ? .3 + Math.sin(t * 4) * .08 : i === this.hover ? .16 : 0; cc.turfMat.emissiveIntensity += (tgt - cc.turfMat.emissiveIntensity) * .15; if (cc.ring.visible) cc.ring.material.opacity = .55 + .45 * Math.sin(t * 5); if (cc.label) { const s = i === this.hover || i === this.sel ? 1.12 : 1; cc.label.scale.x += (6.4 * s - cc.label.scale.x) * .2; cc.label.scale.y += (2.5 * s - cc.label.scale.y) * .2; } });
      } else {
        const ph = t * 2.6, bounce = Math.floor(ph / Math.PI);
        ball.position.set(0, .24 + Math.abs(Math.sin(ph)) * 4.4, 0);
        if (bounce !== this.phase) { this.phase = bounce; const w = new T.Mesh(new T.RingGeometry(.5, .7, 48), new T.MeshBasicMaterial({ color: this.th.a, transparent: true, opacity: .9, side: T.DoubleSide, depthWrite: false })); w.rotation.x = -Math.PI / 2; w.position.y = .2; this.scene.add(w); this.waves.push({ m: w, a: 0 }); }
        this.waves = this.waves.filter(w => { w.a += dt; const s = 1 + w.a * 9; w.m.scale.set(s, s, s); w.m.material.opacity = Math.max(0, .9 - w.a * 1.1); if (w.a > .85) { this.scene.remove(w.m); w.m.geometry.dispose(); w.m.material.dispose(); return false; } return true; });
        const C = this.conf;
        if (C) {
          C.P.forEach((p, i) => {
            if (p.y > -10) {
              p.vy -= 15 * dt; const dr = 1 - dt * .7; p.vx *= dr; p.vz *= dr; p.vy *= (p.vy < 0 ? 1 - dt * 1.6 : 1);
              p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
              if (p.y < .18) { p.y = .18; p.vx *= .4; p.vz *= .4; p.vy = 0; p.wx *= .85; p.wy *= .85; p.wz *= .85; p.rx = Math.PI / 2; }
              p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt;
            }
            this.dummy.position.set(p.x, p.y, p.z); this.dummy.rotation.set(p.rx, p.ry, p.rz); this.dummy.updateMatrix(); C.im.setMatrixAt(i, this.dummy.matrix);
          });
          C.im.instanceMatrix.needsUpdate = true;
        }
      }
      if (ball.visible && !this.th.real) { blob.visible = true; blob.position.set(ball.position.x, .175, ball.position.z); const s = Math.max(.35, 1.2 - ball.position.y * .18); blob.scale.set(s, s, s); blob.material.opacity = .28 * s; } else blob.visible = false;
      this.renderer.render(this.scene, this.camera);
    }
  }
  customElements.define('padel-court', PadelCourt);
})();
