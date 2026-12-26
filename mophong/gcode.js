// Đọc và kiểm G-code theo cách hiểu của GRBL 1.1.
// Nguồn đối chiếu: github.com/gnea/grbl — grbl/gcode.c (từ, nhóm lệnh, lỗi), grbl/protocol.c (chú thích, độ dài dòng),
// grbl/motion_control.c (góc cung), grbl/system.c (giới hạn mềm), doc/csv/error_codes_en_US.csv (mã lỗi).
// GCODE.doc(text, trangThai, cauHinh) → {doan, loi, canhBao, cuoi, tongGiay}. Không đụng tới giao diện hay 3D.
(function (g) {
  const TRUC = ['X', 'Y', 'Z'], INCH = 25.4, EPS = 5e-4;
  const LOI = {
    1: 'Thiếu chữ cái lệnh (mỗi lệnh gồm một chữ cái và một số).', 2: 'Sai dạng số sau chữ cái.', 4: 'Giá trị không được âm.',
    11: 'Dòng quá dài: GRBL nhận tối đa 79 ký tự, không tính dấu cách và chú thích.', 20: 'Lệnh GRBL 1.1 không hỗ trợ.',
    21: 'Hai lệnh cùng nhóm trên một dòng.', 22: 'Chưa có tốc độ ăn dao F.', 23: 'Lệnh này phải là số nguyên.',
    24: 'Hai lệnh cùng dùng X Y Z trên một dòng.', 25: 'Một chữ cái bị lặp lại trên dòng.', 26: 'Lệnh này cần có X, Y hoặc Z.',
    27: 'Số dòng N quá lớn (tối đa 10000000).', 28: 'Thiếu giá trị bắt buộc.', 30: 'G53 chỉ đi cùng G0 hoặc G1.',
    31: 'Có X Y Z nhưng G80 đang tắt chuyển động.', 32: 'Cung tròn cần có X hoặc Y.', 33: 'Điểm cuối của cung không hợp lệ (không nằm trên đường tròn).',
    34: 'Bán kính R quá nhỏ so với khoảng cách hai điểm.', 35: 'Cung tròn cần I hoặc J (hoặc R).', 36: 'Có chữ cái không dùng tới trên dòng.', 38: 'Số dao T quá lớn (tối đa 255).'
  };
  // GRBL 1.1 có, nhưng trang này không mô phỏng: báo rõ, không bỏ qua im lặng
  const KHONG_MP = { 'G10': 'ghi gốc phôi bằng lệnh', 'G18': 'mặt phẳng ZX', 'G19': 'mặt phẳng YZ', 'G30': 'điểm nhớ thứ hai', 'G30.1': 'điểm nhớ thứ hai', 'G38.2': 'dò phôi', 'G38.3': 'dò phôi', 'G38.4': 'dò phôi', 'G38.5': 'dò phôi', 'G43.1': 'bù chiều dài dao', 'G93': 'tốc độ theo thời gian nghịch đảo', 'G55': 'gốc phôi thứ 2', 'G56': 'gốc phôi thứ 3', 'G57': 'gốc phôi thứ 4', 'G58': 'gốc phôi thứ 5', 'G59': 'gốc phôi thứ 6' };
  const NHOM = { 0: 1, 1: 1, 2: 1, 3: 1, 80: 1, 4: 0, 53: 0, 28: 0, 28.1: 0, 92: 0, 92.1: 0, 17: 2, 90: 3, 91: 3, 91.1: 4, 94: 5, 20: 6, 21: 6, 40: 7, 49: 8, 54: 12, 61: 13 };
  const NHOM_M = { 0: 'm4', 1: 'm4', 2: 'm4', 30: 'm4', 3: 'm7', 4: 'm7', 5: 'm7', 8: 'm8', 9: 'm8' };

  // Trạng thái lúc bật máy / sau reset (gc_init): G0 G54 G17 G21 G90 G94, F0, xoá G92. G54 và G28 nằm trong bộ nhớ nên giữ.
  function macDinh(viTri, g54, g28) {
    return { viTri: viTri.slice(), g54: g54.slice(), g28: (g28 || [0, 0, 0]).slice(), g92: [0, 0, 0], kieu: 0, tuongDoi: false, inch: false, f: 0, s: 0, spindle: 5 };
  }

  function locDong(raw) {                 // như protocol.c: bỏ khoảng trắng, chú thích ( ) và ;, bỏ dấu /, viết hoa
    let ra = '', ngoac = false, gach = false;
    for (const c of raw) {
      if (ngoac) { if (c === ')') ngoac = false; continue; }
      if (c <= ' ') continue;
      if (c === '/') { gach = true; continue; }
      if (c === '(') { ngoac = true; continue; }
      if (c === ';') break;
      ra += c.toUpperCase();
    }
    return { ra, gach };
  }

  function cung(p, q, ij, chieu) {        // góc bắt đầu, góc quay (mc_arc)
    const r0 = -ij[0], r1 = -ij[1], cx = p[0] + ij[0], cy = p[1] + ij[1], t0 = q[0] - cx, t1 = q[1] - cy;
    let a = Math.atan2(r0 * t1 - r1 * t0, r0 * t0 + r1 * t1);
    if (chieu === 2) { if (a >= -5e-7) a -= 2 * Math.PI; } else if (a <= 5e-7) a += 2 * Math.PI;
    return { cx, cy, r: Math.hypot(r0, r1), a0: Math.atan2(r1, r0), da: a };
  }
  function diem(d, k) {                   // vị trí máy tại tỉ lệ k (0..1) của một đoạn
    if (k >= 1) return d.den.slice();
    const z = d.tu[2] + (d.den[2] - d.tu[2]) * k;
    if (d.c) { const a = d.c.a0 + d.c.da * k; return [d.c.cx + d.c.r * Math.cos(a), d.c.cy + d.c.r * Math.sin(a), z]; }
    return [d.tu[0] + (d.den[0] - d.tu[0]) * k, d.tu[1] + (d.den[1] - d.tu[1]) * k, z];
  }
  function bien(d) {                      // vùng chiếm chỗ của đoạn, cung tính cả 4 đỉnh
    const lo = d.tu.map((x, i) => Math.min(x, d.den[i])), hi = d.tu.map((x, i) => Math.max(x, d.den[i]));
    if (d.c) for (let k = -8; k <= 8; k++) {
      const a = k * Math.PI / 2, u = (a - d.c.a0) / d.c.da;
      if (u > 0 && u < 1) { const x = d.c.cx + d.c.r * Math.round(Math.cos(a)), y = d.c.cy + d.c.r * Math.round(Math.sin(a)); lo[0] = Math.min(lo[0], x); hi[0] = Math.max(hi[0], x); lo[1] = Math.min(lo[1], y); hi[1] = Math.max(hi[1], y); }
    }
    return { lo, hi };
  }
  const so = x => (Math.round(x * 100) / 100).toFixed(2).replace('-0.00', '0.00').replace('.', ',').replace('-', '−');

  function kiemDoan(d, C, bao) {          // hành trình CAD và bàn: lỗi. Giới hạn mềm dự kiến: cảnh báo
    const { lo, hi } = bien(d); let hong = false;   // chỉ báo dòng làm trục ra ngoài thêm; đoạn đi tiếp ở ngoài vẫn là đoạn hỏng (tô đỏ)
    TRUC.forEach((t, i) => {
      if (hi[i] > EPS) { hong = true; if (hi[i] > d.tu[i] + EPS) bao.loi(d.dong, 'hanhtrinh', `Quá hành trình ${t}+: tới ${so(hi[i])} (toạ độ máy), đầu trục là 0, vượt ${so(hi[i])} mm.`); }
      if (lo[i] < -C.hanhTrinh[i] - EPS) { hong = true; if (lo[i] < d.tu[i] - EPS) bao.loi(d.dong, 'hanhtrinh', `Quá hành trình ${t}−: tới ${so(lo[i])} (toạ độ máy), đầu trục là ${so(-C.hanhTrinh[i])}, vượt ${so(-C.hanhTrinh[i] - lo[i])} mm.`); }
      else if (i < 2 && lo[i] < -C.gioiHanMem[i] - EPS) bao.canh(d.dong, 'mem' + t, `${t} tới ${so(lo[i])}, quá giới hạn mềm dự kiến $13${i} = ${C.gioiHanMem[i]}. GRBL thật sẽ dừng (ALARM 2).`);
    });
    if (lo[2] < C.chamBan - EPS) { hong = true; if (lo[2] < d.tu[2] - EPS) bao.loi(d.dong, 'cham', `Dao chạm bàn: Z tới ${so(lo[2])} (toạ độ máy), mặt bàn ở ${so(C.chamBan)}, lún ${so(C.chamBan - lo[2])} mm.`); }
    else if (lo[2] < -C.gioiHanMem[2] - EPS) bao.canh(d.dong, 'memZ', `Z tới ${so(lo[2])}, quá giới hạn mềm dự kiến $132 = ${C.gioiHanMem[2]}. GRBL thật sẽ dừng (ALARM 2).`);
    d.hong = hong;
  }

  function doc(text, tt, C) {
    const st = JSON.parse(JSON.stringify(tt)), doan = [], loi = [], canhBao = [], daCanh = new Set();
    const bao = {
      loi: (dong, loai, tb, ma) => loi.push({ dong, loai, tb, ma }),
      canh: (dong, loai, tb) => { if (!daCanh.has(loai)) { daCanh.add(loai); canhBao.push({ dong, loai, tb }); } }
    };
    const dong = text.split(/\r\n|\r|\n/); let ketThuc = 0;

    const them = (n, loai, den, F, c) => {
      const d = { dong: n, loai, tu: st.viTri.slice(), den: den.slice(), c, g92: st.g92, sp: st.spindle !== 5 }; let dai, u;
      const dz = den[2] - d.tu[2];
      if (c) { dai = Math.hypot(c.r * c.da, dz); u = [1, 1, Math.abs(dz) / dai].map((x, i) => i < 2 ? c.r * Math.abs(c.da) / dai : x); }
      else { const v = den.map((x, i) => x - d.tu[i]); dai = Math.hypot(...v); if (dai < 1e-9) return; u = v.map(x => Math.abs(x) / dai); }
      const tran = Math.min(...u.map((x, i) => x > 1e-9 ? C.tocDoToiDa[i] / x : Infinity));   // như limit_value_by_axis_maximum
      d.dai = dai; d.f = loai === 'nhanh' ? tran : Math.min(F, tran); d.giay = dai / d.f * 60;
      if (loai === 'an') { if (st.spindle === 5) bao.canh(n, 'nhospindle', 'Ăn dao khi spindle chưa quay. Theo mạch, phải có lệnh M3 trước dòng này.'); if (F > tran + 1) bao.canh(n, 'nhanhqua', `F${so(F)} cao hơn tốc độ tối đa ước lượng. Máy tự giảm còn ${so(tran)} mm/phút.`); }
      kiemDoan(d, C, bao); doan.push(d); st.viTri = den.slice();
    };

    for (let i = 0; i < dong.length; i++) {
      const n = i + 1, { ra, gach } = locDong(dong[i]);
      if (!ra) continue;
      if (ketThuc) { bao.canh(n, 'sauM30', `Còn lệnh sau M2/M30 ở dòng ${ketThuc}. Trang dừng ở M2/M30; phần sau không chạy.`); break; }
      if (gach) bao.canh(n, 'gach', 'GRBL không hỗ trợ dấu / để bỏ qua dòng. Dòng này vẫn được chạy.');
      const L = (ma, them) => bao.loi(n, 'lenh', LOI[ma] + (them ? ' ' + them : ''), ma);
      if (ra[0] === '%') { L(1, 'Hãy xoá dòng %.'); continue; }
      if (ra[0] === '$') { bao.loi(n, 'lenh', 'Lệnh $ của GRBL không dùng trong chương trình ở trang này.', 3); continue; }
      if (ra.length > 79) { L(11); continue; }

      // Bước 2 của gc_execute_line: tách từ, kiểm nhóm và trùng
      const G = [], M = [], w = {}, nhom = new Set(); let hong = false, trucLenh = '', p = 0;
      const re = /([A-Z])([+-]?(?:\d+\.?\d*|\.\d+))/y;
      while (p < ra.length && !hong) {
        re.lastIndex = p; const m = re.exec(ra);
        if (!m) { L(/[A-Z]/.test(ra[p]) ? 2 : 1, `Chỗ sai: “${ra.slice(p, p + 8)}”.`); hong = true; break; }
        p = re.lastIndex; const ch = m[1], v = parseFloat(m[2]), ten = ch + (+v.toFixed(2));
        if (ch === 'G') {
          if (KHONG_MP[ten]) { bao.loi(n, 'lenh', `${ten} (${KHONG_MP[ten]}): GRBL 1.1 có lệnh này nhưng trang chưa mô phỏng.`); hong = true; break; }
          const k = NHOM[+v.toFixed(2)];
          if (k === undefined) { L(20, `Lệnh: ${ten}.`); hong = true; break; }
          if ([28, 92].includes(v) || [0, 1, 2, 3].includes(v) || v === 49) { if (trucLenh) { L(24); hong = true; break; } trucLenh = v === 28 || v === 92 ? 'dacbiet' : v === 49 ? 'dai' : 'chay'; }
          if (nhom.has(k)) { L(21, `Lệnh: ${ten}.`); hong = true; break; }
          nhom.add(k); G.push(+v.toFixed(2));
        } else if (ch === 'M') {
          if (v % 1) { L(23, `Lệnh: ${ten}.`); hong = true; break; }
          const k = NHOM_M[v];
          if (!k) { L(20, `Lệnh: ${ten}.` + (v === 6 ? ' Máy không tự thay dao: dùng M0 rồi thay tay.' : v === 7 ? ' M7 chỉ có khi biên dịch GRBL với tuỳ chọn riêng.' : '')); hong = true; break; }
          if (nhom.has(k)) { L(21, `Lệnh: ${ten}.`); hong = true; break; }
          nhom.add(k); M.push(v);
        } else if ('FIJKLNPRSTXYZ'.includes(ch)) {
          if (ch in w) { L(25, `Chữ cái: ${ch}.`); hong = true; break; }
          if ('FNPTS'.includes(ch) && v < 0) { L(4, `Chữ cái: ${ch}.`); hong = true; break; }
          if (ch === 'T' && v > 255) { L(38); hong = true; break; }
          w[ch] = v;
        } else { L(20, `Chữ cái: ${ch}.`); hong = true; }
      }
      if (hong) continue;

      // Bước 3: kiểm cả dòng rồi mới áp dụng
      const co = x => G.includes(x), xyz = TRUC.map(t => t in w), coTruc = xyz.some(Boolean);
      const kieu = [0, 1, 2, 3, 80].find(co) ?? st.kieu, inch = co(20) ? true : co(21) ? false : st.inch, tuongDoi = co(91) ? true : co(90) ? false : st.tuongDoi;
      const mm = inch ? INCH : 1, f = 'F' in w ? w.F * mm : st.f;
      if (coTruc && !trucLenh) trucLenh = 'chay';
      if ((w.N || 0) > 1e7) { L(27); continue; }
      if (co(4)) { if (!('P' in w)) { L(28, 'G4 cần P là số giây.'); continue; } }
      let dich = st.viTri.slice(), g92 = null, ijkr = [];
      if (co(92)) {
        if (!coTruc) { L(26, 'Lệnh: G92.'); continue; }
        g92 = st.g92.map((x, k) => xyz[k] ? st.viTri[k] - st.g54[k] - w[TRUC[k]] * mm : x);
      } else if (coTruc) dich = dich.map((x, k) => !xyz[k] ? x : co(53) ? w[TRUC[k]] * mm : tuongDoi ? x + w[TRUC[k]] * mm : w[TRUC[k]] * mm + st.g54[k] + st.g92[k]);
      if (co(53) && kieu > 1) { L(30); continue; }
      if (kieu === 80 && coTruc) { L(31); continue; }
      let c = null;
      if (trucLenh === 'chay' && kieu !== 80 && kieu !== 0) {
        if (!f) { L(22, 'Thêm F, ví dụ F300.'); continue; }
        if (kieu > 1) {
          if (!coTruc) { L(26, `Lệnh: G${kieu}.`); continue; }
          if (!xyz[0] && !xyz[1]) { L(32); continue; }
          const x = dich[0] - st.viTri[0], y = dich[1] - st.viTri[1]; let ij;
          if ('R' in w) {
            ijkr = ['R']; const R = w.R * mm;
            if (dich.every((q, k) => q === st.viTri[k])) { L(33); continue; }
            let h = 4 * R * R - x * x - y * y; if (h < 0) { L(34); continue; }
            h = -Math.sqrt(h) / Math.hypot(x, y); if (kieu === 3) h = -h; if (R < 0) h = -h;
            ij = [0.5 * (x - y * h), 0.5 * (y + x * h)];
            if (!ij.every(Number.isFinite)) { L(33); continue; }
          } else {
            if (!('I' in w) && !('J' in w)) { L(35); continue; }
            ijkr = ['I', 'J', 'K']; ij = [(w.I || 0) * mm, (w.J || 0) * mm];
            const r = Math.hypot(...ij), dr = Math.abs(Math.hypot(x - ij[0], y - ij[1]) - r);
            if (dr > 0.005 && (dr > 0.5 || dr > 0.001 * r)) { L(33, `Bán kính lệch ${so(dr)} mm.`); continue; }
          }
          c = cung(st.viTri, dich, ij, kieu);
        }
      }
      const thua = ['I', 'J', 'K', 'L', 'P', 'R'].filter(k => k in w && !ijkr.includes(k) && !(k === 'P' && co(4)));
      if (thua.length) { L(36, `Chữ cái: ${thua.join(', ')}.`); continue; }

      // Bước 4: thực hiện theo đúng thứ tự của GRBL
      st.f = f; if ('S' in w) st.s = w.S;
      for (const m of M) if (m >= 3 && m <= 5) st.spindle = m;   // rơ-le KA1: M3, M4 bật; M5, M2, M30 tắt
      if ('S' in w) bao.canh(n, 'tocdo', 'Số S không đổi được tốc độ: tốc độ spindle chỉnh bằng núm.');
      if ('T' in w) bao.canh(n, 'dao', 'T chỉ được GRBL ghi nhớ. Máy không tự thay dao.');
      if (M.includes(8)) bao.canh(n, 'nuoc', 'M8 (tưới nguội): mạch của máy không có bơm nên không có tác dụng.');
      if (co(4) && w.P > 0) doan.push({ dong: n, loai: 'cho', tu: st.viTri.slice(), den: st.viTri.slice(), giay: w.P, dai: 0, f: 0, sp: st.spindle !== 5 });
      st.inch = inch; st.tuongDoi = tuongDoi;
      if (co(28)) {
        if (st.g28.every(x => x === 0)) bao.canh(n, 'g28', 'G28 chưa được đặt nên đi tới 0, 0, 0 của máy, sát công tắc hành trình; máy thật có thể báo động. Dùng G53 G0 Z-1 an toàn hơn.');
        if (coTruc) them(n, 'nhanh', dich, 0);
        them(n, 'nhanh', st.g28.map((x, k) => !coTruc || xyz[k] ? x : st.viTri[k]), 0);
      }
      if (co(28.1)) st.g28 = st.viTri.slice();
      if (g92) st.g92 = g92;
      if (co(92.1)) st.g92 = [0, 0, 0];
      st.kieu = kieu;
      if (trucLenh === 'chay' && coTruc && kieu !== 80) them(n, kieu === 0 ? 'nhanh' : 'an', dich, f, c);
      if (M.includes(0)) doan.push({ dong: n, loai: 'tam', tu: st.viTri.slice(), den: st.viTri.slice(), giay: 0, dai: 0, f: 0, sp: st.spindle !== 5 });
      if (M.includes(2) || M.includes(30)) { ketThuc = n; st.kieu = 1; st.tuongDoi = false; st.spindle = 5; }
    }
    return { doan, loi, canhBao, cuoi: st, tongGiay: doan.reduce((s, d) => s + d.giay, 0) };
  }
  const API = { doc, diem, bien, macDinh, kiemDoan, so };
  if (typeof module !== 'undefined') module.exports = API; else g.GCODE = API;
})(typeof window !== 'undefined' ? window : globalThis);
