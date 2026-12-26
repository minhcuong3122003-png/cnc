// Máy 3D: dựng lưới từ mohinh.js, đặt 4 nhóm chuyển động theo toạ độ máy, vẽ đường dao.
// Hệ CAD: x sang phải, y lên trên, z ra trước. Toạ độ máy: X = x, Y = −z, Z = y.
(function () {
  const T = THREE, C = CAU_HINH, M = MO_HINH, TU = 'K7_ControlCabinet-1';   // tủ ẩn lúc mở trang để nhìn máy cho gần
  const CUM = {
    'K1_Frame-1': 'Khung và bàn', 'K2a_YBallScrew-1': 'Vít me Y', 'K2b_YMotor-1': 'Motor Y', 'K3_Gantry-1': 'Gantry (cổng, chạy theo Y)',
    'K4a_XBallScrew-1': 'Vít me X', 'K2b_YMotor-2': 'Motor X', 'K4c_XCarriage-1': 'Xe X', 'K5a_ZBallScrew-1': 'Vít me Z', 'K5b_ZMotor-1': 'Motor Z',
    'K5c_ZCarriage-1': 'Xe Z', 'K5d_Spindle-1': 'Spindle và dao', 'K6c_LimitRail_Z-1': 'Công tắc trục Z', [TU]: 'Tủ điều khiển', 'NOI': 'Vít nối các cụm'
  };
  // màu theo loại chi tiết, chỉ để dễ nhìn: [tên, màu, kim loại, nhám]
  const MAU = [[/Control cabinet .* (body|door)/, 0xd4d1c4, .15, .6], [/mounting panel/, 0xd9ad5b, .3, .55], [/TB6600/, 0x34393d, .3, .5], [/Power supply/, 0xb4b9bc, .7, .4], [/RCBO|Contactor|Fuse holder/, 0xe9e8e2, .05, .5], [/arduino nano|Nano IO|Relay module/i, 0x1e63b0, .1, .5],
    [/Signal filter/, 0x2c7a48, .1, .5], [/Earth bar/, 0xc79a3c, .8, .4], [/DIN rail/, 0xb9bfc4, .8, .4], [/gland|Fan|CCM6DS|latch/i, 0x2c2f31, .1, .6], [/Rocker switch|E-stop/, 0xc8242b, .1, .5], [/Leveling foot/, 0x35393b, .3, .6], [/Button box/, 0xe3b21c, .1, .55], [/Push button/, 0x1f8a3b, .1, .5], [/Limit switch V-156/, 0x2b62b8, .1, .5], [/Cable tie/, 0x2c2f31, .1, .65],
    [/_sfu1204x|EIXO_|_m10-sfu|_sfu1204 nut/, 0xb9bfc4, .85, .3], [/HGR15R/, 0xa9afb4, .8, .35], [/HGH15CA/, 0x5d676e, .6, .45], [/Stepper/, 0x24272a, .3, .55],
    [/_bk10|_bf10|Pé de|COOLER/, 0x2c2f31, .2, .65], [/CORPO_|BASE_ER11/, 0x3a4147, .5, .45], [/COLLET|PORCA/, 0x8d8f86, .8, .4], [/Фреза/, 0xe0a21b, .7, .35],
    [/Coupling|dsg/, 0xd2d4d3, .6, .4], [/screw|nut|washer|ring|circlip|T-Nut/i, 0x4a4f52, .7, .45], [/Perfil|Profile Anttek/, 0xc6cac9, .45, .5], [/./, 0xdadcd9, .4, .5]];

  const canvas = document.getElementById('khung3d'), goc = canvas.parentElement, cham = matchMedia('(pointer: coarse)').matches;
  const ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
  ren.debug.checkShaderErrors = false; ren.shadowMap.enabled = !cham; ren.shadowMap.type = T.PCFShadowMap;
  const canh = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 20, 8000), xoay = new T.OrbitControls(cam, canvas);
  const pm = new T.PMREMGenerator(ren); canh.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; canh.environmentIntensity = .55; pm.dispose();
  const den = new T.DirectionalLight(0xffffff, 2.2); den.position.set(-500, 900, 700); den.target.position.set(-70, 80, 0);
  den.castShadow = true; den.shadow.mapSize.set(2048, 2048); den.shadow.bias = -.0006; den.shadow.normalBias = 1.2;
  Object.assign(den.shadow.camera, { left: -520, right: 520, top: 520, bottom: -520, near: 200, far: 2200 });
  canh.add(den, den.target, new T.HemisphereLight(0xffffff, 0x8c8f88, .7));
  const san = new T.Mesh(new T.PlaneGeometry(4000, 4000), new T.ShadowMaterial({ opacity: .22 })); san.rotation.x = -Math.PI / 2; san.position.y = -106.8; san.receiveShadow = true; canh.add(san);

  // nhóm chuyển động lồng nhau: đứng yên > Y > X > Z
  const N = { 0: new T.Group(), Y: new T.Group(), X: new T.Group(), Z: new T.Group() };
  canh.add(N[0]); N[0].add(N.Y); N.Y.add(N.X); N.X.add(N.Z);
  const trucQuay = { y: 'z', x: 'x', z: 'y', s: 'y' }, rotor = { x: [], y: [], z: [], s: [], c: [] };

  // giải nén và gộp theo (cụm, nhóm, trục quay, màu)
  const b64 = atob(M.bin), bin = new Uint8Array(b64.length); for (let i = 0; i < b64.length; i++) bin[i] = b64.charCodeAt(i);
  const luoi = M.luoi.map(l => {
    const q = new Uint16Array(bin.buffer, l.v[0], l.v[1]), p = new Float32Array(l.v[1]); for (let i = 0; i < p.length; i++) p[i] = l.goc[i % 3] + q[i] * l.buoc[i % 3];
    let g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin.buffer, l.i[0], l.i[1]), 1));
    g = T.toCreasedNormals(g, .6); return { p: g.attributes.position.array, n: g.attributes.normal.array };
  });
  const ro = new Map(), khoi = [];
  M.chitiet.forEach((c, i) => {
    const mau = MAU.findIndex(m => m[0].test(M.luoi[c.l].ten)), k = [c.cum, c.nhom, c.quay, mau].join('|');
    if (!ro.has(k)) ro.set(k, { cum: c.cum, nhom: c.nhom, quay: c.quay, mau, ds: [], n: 0 });
    const r = ro.get(k); r.ds.push(i); r.n += luoi[c.l].p.length;
  });
  for (const r of ro.values()) {
    const P = new Float32Array(r.n), Q = new Float32Array(r.n), tam = r.quay ? M.truc[r.quay] : [0, 0, 0], khoang = []; let o = 0;
    for (const i of r.ds) {
      const c = M.chitiet[i], t = c.T, { p, n } = luoi[c.l];
      for (let k = 0; k < p.length; k += 3) for (let q = 0; q < 3; q++) { P[o + k + q] = p[k] * t[q] + p[k + 1] * t[3 + q] + p[k + 2] * t[6 + q] + t[9 + q] - tam[q]; Q[o + k + q] = n[k] * t[q] + n[k + 1] * t[3 + q] + n[k + 2] * t[6 + q]; }
      o += p.length; khoang.push([o / 9, i]);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3));
    const [, mau, metalness, roughness] = MAU[r.mau], m = new T.Mesh(g, new T.MeshStandardMaterial({ color: mau, metalness, roughness }));
    m.castShadow = m.receiveShadow = true; m.userData = { cum: r.cum, khoang }; m.visible = r.cum !== TU; khoi.push(m);
    if (r.quay) { m.position.set(...tam); rotor[r.quay].push(m); }
    N[r.nhom].add(m);
  }
  luoi.length = 0;

  let ban = true, vt = [0, 0, 0], quaySp = 0;
  const veLai = () => { ban = true; };
  const doi = v => [v[0] + C.cadToiDauCong[0], v[1] + C.cadToiDauCong[1], v[2] + C.cadToiDauCong[2]];   // lệch so với vị trí vẽ trong CAD
  const cad = v => { const d = doi(v); return [C.muiDaoCad[0] + d[0], C.muiDaoCad[1] + d[2], C.muiDaoCad[2] - d[1]]; };   // toạ độ máy của mũi dao → hệ CAD
  function dat(v) {
    const d = doi(v), w = 2 * Math.PI / C.buocVitMe; vt = v.slice();
    N.Y.position.z = -d[1]; N.X.position.x = d[0]; N.Z.position.y = d[2];
    // ren phải: đai ốc đi +s dọc trục thì vít quay −2π·s/bước quanh trục đó
    rotor.y.forEach(m => m.rotation.z = d[1] * w); rotor.x.forEach(m => m.rotation.x = -d[0] * w); rotor.z.forEach(m => m.rotation.y = -d[2] * w);
    veLai();
  }

  // gốc phôi G54: 3 mũi tên X đỏ, Y xanh lá, Z xanh dương
  const gocPhoi = new T.Group(); [[1, 0, 0, 0xd3121a], [0, 0, -1, 0x1f8a3b], [0, 1, 0, 0x1557d6]].forEach(([x, y, z, m]) => gocPhoi.add(new T.ArrowHelper(new T.Vector3(x, y, z), new T.Vector3(), 32, m, 9, 5))); canh.add(gocPhoi);

  // đường dao: chạy nhanh nét đứt, ăn dao nét liền, đoạn lỗi đỏ. Mỗi loại có bản mờ (cả chương trình) và bản đậm (đã chạy)
  const LOAI = { nhanh: [0xe06a00, 1.6, 1], an: [0x0a4dff, 2.6, 0], hong: [0xe00016, 4, 0] }, duong = {}; let demDoan = [];
  for (const k in LOAI) { const [color, linewidth, dashed] = LOAI[k]; duong[k] = [.38, 1].map(opacity => new T.LineMaterial({ color, linewidth: linewidth * (opacity < 1 ? 1 : 1.5), dashed: !!dashed, dashSize: 5, gapSize: 4, transparent: true, opacity: k === 'hong' ? 1 : opacity })); }
  let vatDuong = [];
  function veDuong(doan) {
    vatDuong.forEach(v => { canh.remove(v.m); v.m.geometry.dispose(); }); vatDuong = [];
    const P = { nhanh: [], an: [], hong: [] }; demDoan = [];
    doan.forEach(d => {
      if (d.dai) {
        const n = d.c ? Math.max(4, Math.ceil(Math.abs(d.c.da) / Math.max(.02, Math.min(.12, Math.sqrt(.4 / Math.max(d.c.r, .1)))))) : 1, a = P[d.hong ? 'hong' : d.loai]; let q = cad(d.tu);
        for (let i = 1; i <= n; i++) { const r = cad(GCODE.diem(d, i / n)); a.push(...q, ...r); q = r; }
        d.nv = n;
      }
      demDoan.push([P.nhanh.length / 6, P.an.length / 6]);
    });
    for (const k in P) if (P[k].length) [0, 1].forEach(j => {
      if (k === 'hong' && j) return;
      const g = new T.LineSegmentsGeometry(); g.setPositions(P[k]); const m = new T.LineSegments2(g, duong[k][j]); if (LOAI[k][2]) m.computeLineDistances();
      m.frustumCulled = false; m.renderOrder = 2 + j; if (j) g.instanceCount = 0; canh.add(m); vatDuong.push({ m, k, dam: j });
    });
    veLai();
  }
  function tienDo(i, tile) {                                   // đã chạy tới đoạn i, phần tile của đoạn đó
    const tr = i ? demDoan[i - 1] : [0, 0], nay = demDoan[i] || tr;
    vatDuong.forEach(v => { if (v.dam) { const j = v.k === 'an' ? 1 : 0; v.m.geometry.instanceCount = tr[j] + Math.floor((nay[j] - tr[j]) * tile); } }); veLai();
  }

  // góc nhìn
  const HUONG = { chung: [-.75, .62, 1.15], truoc: [0, .12, 1], phai: [1, .12, .001], tren: [0, 1, .001] }, hopMay = new T.Box3(new T.Vector3(-350, -107, -300), new T.Vector3(180, 400, 260)), hopTu = new T.Box3();
  khoi.forEach(m => { if (m.userData.cum === TU) hopTu.expandByObject(m); }); const coTu = () => khoi.some(m => m.userData.cum === TU && m.visible);
  let dich = null, bam = false;
  function nhin(k, ngay) {
    bam = k === 'dao'; let tam, huong, xa;
    if (bam) { tam = new T.Vector3(...cad(vt)); huong = new T.Vector3(-.55, .5, 1).normalize(); xa = 330; }
    else {
      const hop = coTu() ? hopMay.clone().union(hopTu) : hopMay; hop.getCenter(tam = new T.Vector3()); huong = new T.Vector3(...HUONG[k]).normalize(); xa = 0;
      const ph = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), huong).normalize(), tr = new T.Vector3().crossVectors(huong, ph), v = Math.tan(cam.fov * Math.PI / 360) * .92, h = v * cam.aspect;
      for (const x of [hop.min.x, hop.max.x]) for (const y of [hop.min.y, hop.max.y]) for (const z of [hop.min.z, hop.max.z]) { const p = new T.Vector3(x, y, z).sub(tam), s = p.dot(huong); xa = Math.max(xa, Math.abs(p.dot(ph)) / h + s, Math.abs(p.dot(tr)) / v + s); }
    }
    dich = { tam, mat: tam.clone().addScaledVector(huong, xa) };
    if (ngay || matchMedia('(prefers-reduced-motion: reduce)').matches) { xoay.target.copy(dich.tam); cam.position.copy(dich.mat); dich = null; }
    veLai();
  }
  xoay.enableDamping = true; xoay.dampingFactor = .12; xoay.maxDistance = 3500; xoay.minDistance = 60; xoay.addEventListener('change', veLai); xoay.addEventListener('start', () => { dich = null; });
  function coGian() { const w = goc.clientWidth, h = goc.clientHeight; if (!w || !h) return; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); veLai(); }
  let lanDau = true; new ResizeObserver(() => { coGian(); if (lanDau) { nhin('chung', true); lanDau = false; } }).observe(goc);
  const nen = () => { canh.background = new T.Color(getComputedStyle(goc).backgroundColor); veLai(); };
  nen(); new MutationObserver(nen).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', nen);

  // chọn chi tiết bằng cách bấm vào máy
  const tia = new T.Raycaster(); let an = null;
  canvas.addEventListener('pointerdown', e => { an = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!an || Math.hypot(e.clientX - an[0], e.clientY - an[1]) > 5) return;
    const r = canvas.getBoundingClientRect(); tia.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
    const g = tia.intersectObjects(khoi.filter(m => m.visible), false)[0]; if (!g) return API.khiChon(null);
    const i = g.object.userData.khoang.find(k => g.faceIndex < k[0])[1]; API.khiChon(M.chitiet[i].cum, M.luoi[M.chitiet[i].l].ten);
  });
  const sang = cum => { khoi.forEach(m => { const c = m.userData.cum === cum; m.material.emissive.setHex(c ? 0xffb000 : 0); m.material.emissiveIntensity = c ? .32 : 0; }); veLai(); };
  const hien = (cum, co) => {
    khoi.forEach(m => { if (m.userData.cum === cum) m.visible = co; });
    if (cum === TU) { den.shadow.camera.right = co ? 1000 : 520; den.shadow.camera.updateProjectionMatrix(); nhin('chung'); }   // thấy cả máy lẫn tủ
    veLai();
  };

  function ve(dt, spQuay) {
    if (spQuay) { quaySp += dt * C.spindleVong * 2 * Math.PI / 60; rotor.s.forEach(m => m.rotation.y = -quaySp); veLai(); }
    if (dich) { const a = 1 - Math.exp(-dt * 7); xoay.target.lerp(dich.tam, a); cam.position.lerp(dich.mat, a); if (cam.position.distanceTo(dich.mat) < .5) dich = null; veLai(); }
    else if (bam) { const d = new T.Vector3(...cad(vt)).sub(xoay.target); if (d.lengthSq() > 1e-4) { xoay.target.add(d); cam.position.add(d); } }
    xoay.update(); if (!ban) return; ban = false; ren.render(canh, cam); API.soLanVe++;
  }
  // toạ độ CAD thật của một chi tiết đang vẽ: hộp bao các đỉnh, dùng cho bộ kiểm
  function hopChiTiet(ten, cum) {
    canh.updateMatrixWorld(true);
    for (const m of khoi) { let dau = 0; for (const [cuoi, i] of m.userData.khoang) { if (M.luoi[M.chitiet[i].l].ten === ten && (!cum || M.chitiet[i].cum === cum)) { const b = new T.Box3(), p = m.geometry.attributes.position, v = new T.Vector3(); for (let k = dau * 3; k < cuoi * 3; k++) b.expandByPoint(v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld)); return [...b.min.toArray(), ...b.max.toArray()]; } dau = cuoi; } }
  }
  const API = window.MAY = { dat, veDuong, tienDo, nhin, sang, hien, ve, cad, hopChiTiet, CUM, TU, khoi, rotor, soLanVe: 0, khiChon() {}, datGoc(v) { gocPhoi.position.set(...cad(v)); veLai(); }, thongTin: () => ren.info.render, nhom: N, ren };
})();
