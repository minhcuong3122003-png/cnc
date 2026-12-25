// Cảnh 3D của trang báo cáo: dựng máy từ mohinh.js, tách cụm, tô cụm hoặc nhóm chi phí, chạy 3 trục.
// Hệ CAD: x sang phải, y lên trên, z ra trước. Độ dời trục d = [x, y máy (ra sau), z máy (lên)] tính từ vị trí vẽ trong CAD.
window.taoCanh = function (canvas, khiChon) {
  const T = THREE, M = MO_HINH, khung = canvas.parentElement, giam = matchMedia('(prefers-reduced-motion: reduce)');

  // màu theo loại chi tiết, chỉ để dễ nhìn: [tên, màu, kim loại, nhám]
  const MAU = [[/_sfu1204x|EIXO_|_m10-sfu|_sfu1204 nut/, 0xb9bfc4, .85, .3], [/HGR15R/, 0xa9afb4, .8, .35], [/HGH15CA/, 0x5d676e, .6, .45], [/Stepper/, 0x24272a, .3, .55],
    [/_bk10|_bf10|Pé de|COOLER/, 0x2c2f31, .2, .65], [/CORPO_|BASE_ER11/, 0x3a4147, .5, .45], [/COLLET|PORCA/, 0x8d8f86, .8, .4], [/Фреза/, 0xd9a13a, .7, .35],
    [/Coupling|dsg/, 0xd2d4d3, .6, .4], [/screw|nut|washer|ring|circlip|T-Nut/i, 0x4a4f52, .7, .45], [/Perfil|Profile Anttek/, 0xc6cac9, .45, .5], [/./, 0xdadcd9, .4, .5]];
  // nhóm chi phí theo BOM M2: dòng đầu khớp thì lấy
  const GIA = [['F', /CORPO_|COOLER|EIXO_|PORCA|BASE_ER11|COLLET|Фреза|circlip/], ['C', /HGR15R|HGH15CA/], ['E', /Stepper/], ['D', /_sfu|_m10-sfu|_bk10|_bf10|dsg|Coupling|c-ring|set screw/],
    ['B', /Perfil 2040/], ['G', /Pé de/], ['H', /screw|washer|T-Nut|torque nut/i], ['A', /./]];
  const THEM = /Gantry (top|bottom) flat bar|Lateral (Direita|Esquerda)/;                     // phần gia cứng cổng máy
  // hướng tách của từng cụm khi kéo hết thanh "Tách rời", mm
  const TACH = { 'K1_Frame-1': [0, -40, 0], 'K2a_YBallScrew-1': [0, -190, 0], 'K2b_YMotor-1': [0, -190, -130], 'K3_Gantry-1': [0, 90, -60], 'K4a_XBallScrew-1': [0, 300, -90], 'K2b_YMotor-2': [-150, 300, -90],
    'K4c_XCarriage-1': [0, 110, 150], 'K5a_ZBallScrew-1': [0, 190, 270], 'K5b_ZMotor-1': [0, 330, 270], 'K5c_ZCarriage-1': [0, 110, 370], 'K5d_Spindle-1': [0, 60, 520], NOI: [0, 0, 0] };

  const ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05; ren.setClearColor(0, 0);
  ren.debug.checkShaderErrors = false; ren.shadowMap.enabled = !matchMedia('(pointer: coarse)').matches; ren.shadowMap.type = T.PCFShadowMap;
  const canh = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 20, 9000), xoay = new T.OrbitControls(cam, canvas);
  const pm = new T.PMREMGenerator(ren); canh.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; canh.environmentIntensity = .55; pm.dispose();
  const den = new T.DirectionalLight(0xffffff, 2.2); den.position.set(-500, 900, 700); den.target.position.set(-70, 80, 0);
  den.castShadow = true; den.shadow.mapSize.set(2048, 2048); den.shadow.bias = -.0006; den.shadow.normalBias = 1.2;
  Object.assign(den.shadow.camera, { left: -620, right: 620, top: 620, bottom: -620, near: 200, far: 2400 });
  canh.add(den, den.target, new T.HemisphereLight(0xffffff, 0x8c8f88, .7));
  const san = new T.Mesh(new T.PlaneGeometry(4000, 4000), new T.ShadowMaterial({ opacity: .22 })); san.rotation.x = -Math.PI / 2; san.position.y = -90.7; san.receiveShadow = true; canh.add(san);

  const N = { 0: new T.Group(), Y: new T.Group(), X: new T.Group(), Z: new T.Group() }; canh.add(N[0]); N[0].add(N.Y); N.Y.add(N.X); N.X.add(N.Z);
  const rotor = { x: [], y: [], z: [], s: [] };

  const b64 = atob(M.bin), bin = new Uint8Array(b64.length); for (let i = 0; i < b64.length; i++) bin[i] = b64.charCodeAt(i);
  const luoi = M.luoi.map(l => {
    const q = new Uint16Array(bin.buffer, l.v[0], l.v[1]), p = new Float32Array(l.v[1]); for (let i = 0; i < p.length; i++) p[i] = l.goc[i % 3] + q[i] * l.buoc[i % 3];
    let g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin.buffer, l.i[0], l.i[1]), 1));
    g = T.toCreasedNormals(g, .6); return { p: g.attributes.position.array, n: g.attributes.normal.array };
  });
  // gộp chi tiết cùng cụm, nhóm chuyển động, trục quay, màu, nhóm giá
  const ro = new Map(), khoi = [], dem = {};
  for (const c of M.chitiet) {
    const ten = M.luoi[c.l].ten, mau = MAU.findIndex(m => m[0].test(ten)), gia = GIA.find(g => g[1].test(ten))[0], them = THEM.test(ten), k = [c.cum, c.nhom, c.quay, mau, gia, them].join('|');
    dem[gia] = (dem[gia] || 0) + 1;
    if (!ro.has(k)) ro.set(k, { cum: c.cum, nhom: c.nhom, quay: c.quay, mau, gia, them, ds: [], n: 0 });
    const r = ro.get(k); r.ds.push(c); r.n += luoi[c.l].p.length;
  }
  for (const r of ro.values()) {
    const P = new Float32Array(r.n), Q = new Float32Array(r.n), tam = r.quay ? M.truc[r.quay] : [0, 0, 0]; let o = 0;
    for (const c of r.ds) {
      const t = c.T, { p, n } = luoi[c.l];
      for (let k = 0; k < p.length; k += 3) for (let q = 0; q < 3; q++) { P[o + k + q] = p[k] * t[q] + p[k + 1] * t[3 + q] + p[k + 2] * t[6 + q] + t[9 + q] - tam[q]; Q[o + k + q] = n[k] * t[q] + n[k + 1] * t[3 + q] + n[k + 2] * t[6 + q]; }
      o += p.length;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3));
    const [, color, metalness, roughness] = MAU[r.mau], m = new T.Mesh(g, new T.MeshStandardMaterial({ color, metalness, roughness }));
    m.castShadow = m.receiveShadow = true; m.userData = { cum: r.cum, gia: r.gia, them: r.them, tam, goc: new T.Color(color) }; khoi.push(m);
    if (r.quay) rotor[r.quay].push(m);
    m.position.set(...tam); N[r.nhom].add(m);
  }
  luoi.length = 0;

  // trạng thái đang có và đích đến; mỗi khung hình tiến dần tới đích
  const nay = { d: [0, 0, 0], tach: 0 }, dich = { d: [0, 0, 0], tach: 0 }; let camDich = null, ban = true, lanVe = 0;
  const RONG = [[166.961 - 300.278, 166.961], [23.8 - 299.5, 23.8], [-30.906, 37.768]];           // hai đầu độ dời; Z dừng ở mặt bàn
  function dat() {
    const [x, y, z] = nay.d, w = 2 * Math.PI / 4, k = nay.tach;                                    // vít me bước 4 mm
    N.Y.position.z = -y; N.X.position.x = x; N.Z.position.y = z;
    rotor.y.forEach(m => m.rotation.z = y * w); rotor.x.forEach(m => m.rotation.x = -x * w); rotor.z.forEach(m => m.rotation.y = -z * w);
    khoi.forEach(m => { const t = TACH[m.userData.cum], g = m.userData.tam; m.position.set(g[0] + t[0] * k, g[1] + t[1] * k, g[2] + t[2] * k); if (m.userData.cum === 'NOI') m.visible = k < .02; });
    san.visible = k < .02; ban = true;
  }

  const DONG = new T.Color(0xb0572f), XAM = new T.Color();
  function to(loc) {                                                                                // loc(userData) → tô màu đồng, còn lại nhạt đi; null → màu thường
    const toi = getComputedStyle(document.documentElement).getPropertyValue('--toi').trim() === '1'; XAM.set(toi ? 0x3b4247 : 0xd3d7d9);
    khoi.forEach(m => { const u = m.userData, c = loc && loc(u); m.material.color.copy(c ? DONG : u.goc); if (loc && !c) m.material.color.lerp(XAM, .72); m.material.emissive.setHex(c ? 0x2e0f03 : 0); });
    ban = true;
  }

  // góc các hộp bao của từng khối, dùng để canh vừa khung: máy đứng yên, máy tách hết, máy với cổng ở hai đầu trục Y
  const diem = (k, ds) => khoi.flatMap(m => { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, u = m.userData, t = TACH[u.cum], y = N[0] !== m.parent; if (k && u.cum === 'NOI') return [];
    return ds.flatMap(d => [0, 1, 2, 3, 4, 5, 6, 7].map(i => new T.Vector3((i & 1 ? b.max : b.min).x + u.tam[0] + t[0] * k, (i & 2 ? b.max : b.min).y + u.tam[1] + t[1] * k, (i & 4 ? b.max : b.min).z + u.tam[2] + t[2] * k + (y ? d : 0)))); });
  const HOP = { may: diem(0, [0]), tach: diem(1, [0]), chay: diem(0, [0, 275.7]) };
  function nhin(huong, hop, ngay) {
    const h = new T.Vector3(...huong).normalize(), ph = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), h).normalize(), tr = new T.Vector3().crossVectors(h, ph), v = Math.tan(cam.fov * Math.PI / 360) * .84, r = v * cam.aspect, D = HOP[hop];
    const giua = t => { let a = 1e9, b = -1e9; for (const p of D) { const s = p.dot(t); a = Math.min(a, s); b = Math.max(b, s); } return (a + b) / 2; }; let xa = 0;
    const tam = new T.Vector3().addScaledVector(h, giua(h)).addScaledVector(ph, giua(ph)).addScaledVector(tr, giua(tr));
    for (const d of D) { const p = d.clone().sub(tam), s = p.dot(h); xa = Math.max(xa, Math.abs(p.dot(ph)) / r + s, Math.abs(p.dot(tr)) / v + s); }
    camDich = { tam, mat: tam.clone().addScaledVector(h, xa) };
    if (ngay || giam.matches) { xoay.target.copy(tam); cam.position.copy(camDich.mat); camDich = null; }
    ban = true;
  }
  const phong = he => { const v = cam.position.clone().sub(xoay.target).multiplyScalar(he); if (v.length() > 250 && v.length() < 5000) { camDich = null; cam.position.copy(xoay.target).add(v); ban = true; } };

  // lăn chuột và vuốt dọc dành cho cuộn trang, nên chỉ xoay bằng kéo ngang; phóng to bằng nút
  xoay.enableZoom = xoay.enablePan = false; xoay.enableDamping = true; xoay.dampingFactor = .12; xoay.addEventListener('change', () => ban = true); xoay.addEventListener('start', () => camDich = null);
  canvas.style.touchAction = 'pan-y';

  const tia = new T.Raycaster(); let an = null;
  canvas.addEventListener('pointerdown', e => an = [e.clientX, e.clientY]);
  canvas.addEventListener('pointerup', e => {
    if (!an || Math.hypot(e.clientX - an[0], e.clientY - an[1]) > 6) return;
    const r = canvas.getBoundingClientRect(); tia.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
    const g = tia.intersectObjects(khoi.filter(m => m.visible), false)[0]; khiChon(g ? g.object.userData.cum : null);
  });

  let khiDoiCo = () => {};
  function coGian() { const w = khung.clientWidth, h = khung.clientHeight; if (!w || !h) return; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); ban = true; khiDoiCo(); }
  new ResizeObserver(coGian).observe(khung); coGian();

  let truoc = performance.now();
  (function khungHinh(t) {
    requestAnimationFrame(khungHinh); const dt = Math.min(.05, Math.max(0, (t - truoc) / 1000)) || 0; truoc = t;
    const a = giam.matches ? 1 : 1 - Math.exp(-dt * 6); let doi = false;
    const toi = (x, y) => { if (x === y) return x; doi = true; const z = x + (y - x) * a; return Math.abs(z - y) < .0005 ? y : z; };
    nay.d = nay.d.map((x, i) => toi(x, dich.d[i])); nay.tach = toi(nay.tach, dich.tach); if (doi) dat();
    if (camDich) { xoay.target.lerp(camDich.tam, a); cam.position.lerp(camDich.mat, a); if (cam.position.distanceTo(camDich.mat) < .5) camDich = null; ban = true; }
    xoay.update(); if (ban) { ban = false; ren.render(canh, cam); lanVe++; }
  })(truoc);
  dat();

  return { to, nhin, phong, RONG, dem, tach(k) { dich.tach = k; }, truc(d) { dich.d = d.slice(); }, set khiDoiCo(f) { khiDoiCo = f; }, trangThai: () => ({ d: nay.d, tach: nay.tach, lanVe, yen: !camDich && nay.tach === dich.tach && nay.d.every((x, i) => x === dich.d[i]) }) };
};
