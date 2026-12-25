// Nối nội dung bên phải với cảnh 3D bên trái: mỗi phần đặt một góc nhìn, một kiểu tô màu.
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], giam = matchMedia('(prefers-reduced-motion: reduce)');
  const so = (x, n) => x.toFixed(n).replace('.', ','), tien = x => String(x).replace(/\B(?=(\d{3})+$)/g, '.') + ' đ';

  const CUM = [
    ['Khung và bàn', 'Đỡ cả máy. Mặt bàn có rãnh để kẹp vật cần phay.', ['K1_Frame-1']],
    ['Cổng máy', 'Khung đứng chạy trước sau, mang trục X và trục Z.', ['K3_Gantry-1']],
    ['Xe X', 'Tấm nhôm chạy ngang trên cổng máy.', ['K4c_XCarriage-1']],
    ['Xe Z', 'Tấm nhôm chạy lên xuống, giữ động cơ quay dao.', ['K5c_ZCarriage-1']],
    ['Động cơ quay dao và dao', 'Còn gọi là spindle, 500 W, 48 V.', ['K5d_Spindle-1']],
    ['Vít me và động cơ trục X', 'Kéo xe X sang trái, sang phải.', ['K4a_XBallScrew-1', 'K2b_YMotor-2']],
    ['Vít me và động cơ trục Y', 'Kéo cổng máy ra trước, ra sau.', ['K2a_YBallScrew-1', 'K2b_YMotor-1']],
    ['Vít me và động cơ trục Z', 'Nâng hạ xe Z.', ['K5a_ZBallScrew-1', 'K5b_ZMotor-1']]
  ];
  const GIA = [
    ['D', 'Truyền động', 2842920, 'Ba bộ vít me SFU1204, gối đỡ hai đầu, gá đai ốc và khớp nối với động cơ.'],
    ['C', 'Dẫn hướng', 1999935, 'Ray HGR15 và 12 con trượt HGH15CA, giữ cho các trục chạy thẳng.'],
    ['I', 'Điện và điều khiển', 1706932, 'Bộ điều khiển, ba mạch công suất, hai bộ nguồn, nút dừng khẩn cấp, công tắc hành trình. Bản 3D chưa vẽ các thiết bị này nên không có gì để tô màu.'],
    ['E', 'Động cơ ba trục', 1466000, 'Hai động cơ 2,3 N·m cho trục X, Y và một động cơ 1,2 N·m cho trục Z.'],
    ['F', 'Động cơ quay dao và dao', 984000, 'Spindle 500 W, đầu kẹp dao ER11 cỡ 6 mm và một dao phay.'],
    ['B', 'Nhôm định hình', 405000, 'Sáu đoạn nhôm V-slot 2040 làm khung.'],
    ['H', 'Bulông, đai ốc', 372260, 'Còn thiếu giá một loại long đền M4.'],
    ['G', 'Chân cao su', 5016, 'Bốn chân máy.'],
    ['A', 'Chi tiết tự gia công', null, '16 loại, gồm các tấm nhôm, trụ cách, miếng đệm và năm thanh mặt bàn. Đây là phần chưa có giá.']
  ];
  const lon = Math.max(...GIA.map(g => g[2] || 0));
  $('#ds-cum').innerHTML = CUM.map(([ten, mo], i) => `<li><button type="button" aria-pressed="false" data-i="${i}"><b>${ten}</b><span>${mo}</span></button></li>`).join('');
  $('#ds-gia').innerHTML = GIA.map(([, ten, g], i) => `<li><button type="button" aria-pressed="false" data-i="${i}"><b>${ten}</b><span>${g ? tien(g) : 'Chưa có giá'}</span><i aria-hidden="true"${g ? ` style="width:${Math.max(.6, g / lon * 100).toFixed(1)}%"` : ' class="trong"'}></i></button></li>`).join('');

  let canh = null, phan = '', chonCum = -1, chonGia = -1, gocMoi = null;
  const GOC = [0, 0, 0], nhan = t => { $('#nhan').textContent = t; };
  const loc = (nhom, dk) => u => nhom === 'gia' ? u.gia === dk : dk.includes(u.cum);

  // mỗi phần: [nhãn, hướng nhìn, hộp cần thấy, bộ lọc tô màu]
  const THUONG = [-.75, .62, 1.15];
  const CANH = {
    'tong-quan': ['Toàn máy', THUONG, 'may'],
    'y-tuong': ['Bản dự án dựng lại', [.75, .62, 1.15], 'may'],
    'cach-chay': ['Kéo thanh trượt để chạy trục', [-.45, .5, 1.25], 'chay'],
    'cau-tao': ['Máy tách rời theo cụm', [-1, .35, 1], 'tach'],
    'gia-cung': ['Màu đồng: phần gia cứng cổng máy', [-.75, .5, -1.1], 'may', u => u.them],
    'dien': ['Màu đồng: ba động cơ và động cơ quay dao', [-.9, .45, 1], 'may', u => u.gia === 'E' || (u.cum === 'K5d_Spindle-1' && u.gia === 'F')],
    'tien-do': ['Bản 3D đã duyệt ngày 22/12/2026', [.2, .45, 1.2], 'may'],
    'chi-phi': ['Màu đồng: chi tiết chưa có giá', [-.75, .5, 1.15], 'may', loc('gia', 'A')],
    'rui-ro': ['Màu đồng: chi tiết chưa có giá', [.75, .5, 1.15], 'may', loc('gia', 'A')]
  };
  function hien(ngay) {
    const [ten, huong, hop, tomau] = CANH[phan]; nhan(ten); if (!canh) return;
    let l = tomau || null;
    if (phan === 'cau-tao' && chonCum >= 0) { l = loc('cum', CUM[chonCum][2]); nhan('Màu đồng: ' + CUM[chonCum][0]); }
    if (phan === 'chi-phi' && chonGia >= 0) { const [k, t] = GIA[chonGia]; l = k === 'I' ? null : loc('gia', k); nhan(k === 'I' ? 'Thiết bị điện chưa có trong bản 3D' : 'Màu đồng: ' + t); }
    canh.to(l); canh.tach(phan === 'cau-tao' ? $('#tach').value / 100 : 0);
    if (phan === 'cach-chay') docTruc(); else canh.truc(GOC);
    gocMoi = [huong, hop]; canh.nhin(huong, hop, ngay);
  }

  const bam = (ds, i, lay) => { const m = lay() === i ? -1 : i; $$(ds + ' button').forEach((b, k) => b.setAttribute('aria-pressed', k === m)); return m; };
  $('#ds-cum').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; chonCum = bam('#ds-cum', +b.dataset.i, () => chonCum); toi('cau-tao'); });
  $('#ds-gia').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; chonGia = bam('#ds-gia', +b.dataset.i, () => chonGia); $('#gom').textContent = chonGia >= 0 ? GIA[chonGia][1] + ': ' + GIA[chonGia][3] : ''; toi('chi-phi'); });
  $('#tach').addEventListener('input', e => { $('#otach').textContent = e.target.value + '%'; toi('cau-tao'); if (canh) canh.tach(e.target.value / 100); });

  // ba thanh trục: X tính từ mép trái, Y từ mép trước, Z từ mặt bàn
  const TRUC = [['#tx', '#ox'], ['#ty', '#oy'], ['#tz', '#oz']], DAU = [133.317, 275.7, 30.906];    // vị trí vẽ trong CAD
  function docTruc() { const v = TRUC.map(([t, o]) => { const x = +$(t).value; $(o).textContent = so(x, 1) + ' mm'; return x; }); if (canh) canh.truc(v.map((x, i) => x - DAU[i])); }
  TRUC.forEach(([t]) => $(t).addEventListener('input', () => { dungChay(); toi('cach-chay'); docTruc(); }));
  let chay = 0; const bChay = $('#chay-thu');
  function dungChay() { cancelAnimationFrame(chay); chay = 0; bChay.setAttribute('aria-pressed', false); bChay.textContent = 'Chạy thử cả ba trục'; }
  function chayThu() {
    toi('cach-chay'); bChay.setAttribute('aria-pressed', true); bChay.textContent = 'Dừng'; const t0 = performance.now(), MAX = TRUC.map(([t]) => +$(t).max);
    // mỗi trục 4 giây: về đầu này, sang đầu kia, trở lại chỗ cũ
    const buoc = t => { const s = (t - t0) / 1000, i = Math.floor(s / 4); if (i > 2) { TRUC.forEach(([q], k) => $(q).value = DAU[k]); docTruc(); return dungChay(); }
      const f = Math.max(0, s / 4 - i), c = DAU[i] / MAX[i], x = c + (f < .25 ? -c * f * 4 : f < .75 ? -c + (f - .25) * 2 : (1 - c) * (1 - f) * 4); TRUC.forEach(([q], k) => $(q).value = k === i ? x * MAX[i] : DAU[k]); docTruc(); chay = requestAnimationFrame(buoc); };
    chay = requestAnimationFrame(buoc);
  }
  bChay.addEventListener('click', () => chay ? dungChay() : chayThu());

  // phần đang đọc: phần cuối cùng đã vượt qua vạch đọc
  const cacPhan = $$('.chuyen > section'), hep = () => matchMedia('(max-width: 899px)').matches && $('.canh').offsetWidth === innerWidth;
  const vach = () => { const d = hep() ? $('.canh').getBoundingClientRect().bottom : 56; return d + (innerHeight - d) * .35; };
  function toi(id) { if (phan === id) { hien(); return; } phan = id; $$('#muc-luc a').forEach(a => a.getAttribute('href') === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); if (id !== 'cach-chay' && chay) dungChay(); hien(); }
  let cho = 0; function theoCuon() { cho = 0; const v = vach(); let id = cacPhan[0].id; for (const p of cacPhan) if (p.getBoundingClientRect().top <= v) id = p.id; if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) id = cacPhan.at(-1).id; if (id !== phan) toi(id); }
  addEventListener('scroll', () => { if (!cho) cho = requestAnimationFrame(theoCuon); }, { passive: true });

  // mục lục trên màn hình hẹp
  const bMuc = $('#mo-muc-luc'), dongMuc = () => bMuc.setAttribute('aria-expanded', false);
  bMuc.addEventListener('click', () => bMuc.setAttribute('aria-expanded', bMuc.getAttribute('aria-expanded') !== 'true'));
  $('#muc-luc').addEventListener('click', e => { if (e.target.closest('a')) { dongMuc(); dungTrinh(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && bMuc.getAttribute('aria-expanded') === 'true') { dongMuc(); bMuc.focus(); } });

  // tự trình bày: 14 giây một phần, người xem chạm vào là dừng
  const bTrinh = $('#tu-trinh-bay'); let hen = 0, stt = 0;
  function dungTrinh() { if (!hen) return; clearInterval(hen); hen = 0; bTrinh.setAttribute('aria-pressed', false); bTrinh.textContent = 'Tự trình bày'; }
  function sang() { cacPhan[stt].scrollIntoView({ behavior: giam.matches ? 'auto' : 'smooth' }); if (cacPhan[stt].id === 'cach-chay' && !giam.matches) setTimeout(() => { if (hen && !chay) chayThu(); }, 1500); }
  bTrinh.addEventListener('click', () => { if (hen) return dungTrinh(); stt = Math.max(0, cacPhan.findIndex(p => p.id === phan)); bTrinh.setAttribute('aria-pressed', true); bTrinh.textContent = 'Dừng trình bày'; hen = setInterval(() => { stt++; if (stt >= cacPhan.length) return dungTrinh(); sang(); }, 14000); sang(); });
  ['wheel', 'touchstart'].forEach(k => addEventListener(k, dungTrinh, { passive: true }));
  addEventListener('keydown', e => { if (e.target !== bTrinh && e.key !== 'Tab') dungTrinh(); });
  $('.chuyen').addEventListener('pointerdown', dungTrinh);

  // ảnh lớn
  const hop = $('#hop-anh'); let nutMo = null;
  $$('.phong-anh').forEach(b => b.addEventListener('click', () => { const i = b.querySelector('img'), l = $('#anh-lon'); l.width = i.getAttribute('width'); l.height = i.getAttribute('height'); l.src = b.dataset.anh; l.alt = i.alt; nutMo = b; hop.showModal(); }));
  $('#dong-anh').addEventListener('click', () => hop.close()); hop.addEventListener('click', e => { if (e.target === hop) hop.close(); }); hop.addEventListener('close', () => nutMo && nutMo.focus());

  $('#phong-to').addEventListener('click', () => canh.phong(.8)); $('#thu-nho').addEventListener('click', () => canh.phong(1.25)); $('#goc-dau').addEventListener('click', () => hien());

  theoCuon();

  // tải mô hình sau khi chữ đã hiện
  const nap = src => new Promise((ok, hong) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => hong(new Error('không tải được ' + src)); document.body.append(s); });
  (async () => {
    try {
      nhan('Đang tải mô hình 3D, khoảng 2,6 MB: phần 1 trên 2'); await nap('lib/three.js');
      nhan('Đang tải mô hình 3D, khoảng 2,6 MB: phần 2 trên 2'); await nap('mohinh.js'); await nap('canh3d.js');
      nhan('Đang dựng mô hình 3D'); await new Promise(r => setTimeout(r, 30));
      const c = $('#khung3d'); c.hidden = false;
      canh = taoCanh(c, cum => { const i = CUM.findIndex(x => x[2].includes(cum)); if (cum) nhan(i >= 0 ? CUM[i][0] : 'Ốc vít nối giữa các cụm'); else nhan(CANH[phan][0]); });
      canh.khiDoiCo = () => { if (gocMoi) canh.nhin(...gocMoi, true); }; $('#anh-cho').hidden = true; $('#nut-canh').hidden = false; hien(true);
      const doiNen = () => hien(true); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', doiNen); new MutationObserver(doiNen).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      window.CANH = canh;
    } catch (e) { $('#khung3d').hidden = true; $('#anh-cho').hidden = false; $('.canh').classList.add('hong'); $('#nhan').textContent = 'Trình duyệt này không mở được mô hình 3D. Đây là ảnh chụp mô hình.'; console.warn(e); }
  })();
})();
