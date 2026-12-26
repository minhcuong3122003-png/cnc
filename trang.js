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
    ['Vít me và động cơ trục Z', 'Nâng hạ xe Z.', ['K5a_ZBallScrew-1', 'K5b_ZMotor-1']],
    ['Nút bấm và công tắc hành trình', 'Dừng khẩn cấp, cho máy chạy, báo khi trục gần tới đầu mút.', ['K6c_LimitRail_Z-1'], u => u.dien],
    ['Tủ điều khiển', 'Đứng cạnh máy, chứa hai nguồn điện, bộ điều khiển và ba mạch công suất.', ['K7_ControlCabinet-1']]
  ];
  const GIA = [
    ['D', 'Truyền động', 2842920, 'Ba bộ vít me SFU1204, gối đỡ hai đầu, gá đai ốc và khớp nối với động cơ.'],
    ['I', 'Điện và điều khiển', 2238494, 'Vỏ tủ, bộ điều khiển, ba mạch công suất, hai bộ nguồn, rơ-le tắt dao, quạt tủ, nút dừng khẩn cấp và công tắc hành trình. Chưa có giá phích cắm, dây điện và đầu cốt.'],
    ['C', 'Dẫn hướng', 1999935, 'Ray HGR15 và 12 con trượt HGH15CA, giữ cho các trục chạy thẳng.'],
    ['E', 'Động cơ ba trục', 1466000, 'Hai động cơ 2,3 N·m cho trục X, Y và một động cơ 1,2 N·m cho trục Z.'],
    ['F', 'Động cơ quay dao và dao', 1164000, 'Spindle 500 W, đầu kẹp dao ER11 cỡ 6 mm, một dao phay và gá kẹp động cơ. Giá gá kẹp là giá tham khảo, phải gọi hỏi lại.'],
    ['B', 'Nhôm định hình', 675000, 'Chín đoạn nhôm V-slot 2040: sáu đoạn làm khung, ba đoạn đỡ mặt bàn.'],
    ['H', 'Bulông, đai ốc', 622609, 'Gồm cả tám cọc đỡ động cơ. Còn thiếu giá một loại long đền M4.'],
    ['G', 'Chân tăng chỉnh', 24000, 'Bốn chân dưới máy và bốn chân dưới tủ, vặn ren để chỉnh cho cân.'],
    ['A', 'Chi tiết tự gia công', null, '19 loại, gồm các tấm nhôm, miếng đệm, tấm gá công tắc, một thanh đỡ và năm thanh mặt bàn. Đây là phần chưa có giá.']
  ];
  const lon = Math.max(...GIA.map(g => g[2] || 0));
  $('#ds-cum').innerHTML = CUM.map(([ten, mo], i) => `<li><button type="button" aria-pressed="false" data-i="${i}"><b>${ten}</b><span>${mo}</span></button></li>`).join('');
  $('#ds-gia').innerHTML = GIA.map(([, ten, g], i) => `<li><button type="button" aria-pressed="false" data-i="${i}"><b>${ten}</b><span>${g ? tien(g) : 'Chưa có giá'}</span><i aria-hidden="true"${g ? ` style="width:${Math.max(.6, g / lon * 100).toFixed(1)}%"` : ' class="trong"'}></i></button></li>`).join('');

  // danh sách vật tư: mỗi nhóm giá là một khối mở ra được, dữ liệu ở vattu.js
  const oTien = g => g === null ? 'Chưa có giá' : g ? tien(g) : 'Đi kèm';
  $('#ds-vt').innerHTML = GIA.map(([k, ten, g], i) => `<details data-i="${i}"><summary><b>${ten}</b><span>${VAT_TU[k].length} dòng</span><span class="tien">${oTien(g)}</span></summary><table><thead><tr><th scope="col">Món</th><th scope="col">Số lượng</th><th scope="col">Thành tiền</th></tr></thead><tbody>${VAT_TU[k].map(([t, qc, sl, ma, gia, tt, noi, link, chu]) =>
    `<tr><th scope="row">${t}${qc ? `<span>${qc}</span>` : ''}${ma ? `<span>Mã: ${ma}</span>` : ''}${tt && gia ? `<span>Đơn giá: ${gia}</span>` : tt === 0 && gia !== 'đi kèm' ? `<span>${gia}</span>` : ''}${chu ? `<span class="luu-y">${chu}</span>` : ''}${link ? `<a href="${link}" target="_blank" rel="noopener">Xem tại ${noi}</a>` : ''}</th><td>${sl}</td><td>${oTien(tt)}</td></tr>`).join('')}</tbody></table></details>`).join('');

  let canh = null, phan = '', chonCum = -1, chonGia = -1, chonVt = -1, gocMoi = null;
  const GOC = [0, 0, 0], nhan = t => { $('#nhan').textContent = t; };
  const loc = (nhom, dk) => u => nhom === 'gia' ? u.gia === dk : dk.includes(u.cum);

  // mỗi phần: [nhãn, hướng nhìn, hộp cần thấy, bộ lọc tô màu]. Hộp 'ca' gồm cả tủ điều khiển, 'mo' là tủ mở cửa, 'tu' chỉ nhìn tủ, các hộp khác ẩn tủ
  const THUONG = [-.75, .62, 1.15], MO_TU = [.42, .34, 1.2];
  const CANH = {
    'tong-quan': ['Máy và tủ điều khiển', THUONG, 'ca'],
    'y-tuong': ['Bản dự án dựng lại', [.75, .62, 1.15], 'may'],
    'cach-chay': ['Kéo thanh trượt để chạy trục', [-.45, .5, 1.25], 'chay'],
    'mo-phong': ['Toàn máy', [-.4, .75, 1.15], 'may'],
    'cau-tao': ['Máy tách rời theo cụm', [-1, .35, 1], 'tach'],
    'gia-cung': ['Màu đồng: phần gia cứng cổng máy', [-.75, .5, -1.1], 'may', u => u.them],
    'dien': ['Màu đồng: bộ điều khiển, mạch công suất, động cơ, nút bấm', MO_TU, 'mo', u => u.mach || u.dien || u.gia === 'E' || (u.cum === 'K5d_Spindle-1' && u.gia === 'F')],
    'ban-ve': ['Góc nhìn của hình phối cảnh trên bản vẽ', [1, 1, 1], 'may'],
    'tien-do': ['Bản 3D duyệt ngày 26/12/2026', [.2, .45, 1.2], 'ca'],
    'chi-phi': ['Màu đồng: chi tiết chưa có giá', [-.75, .5, 1.15], 'ca', loc('gia', 'A')],
    'vat-tu': ['Mở một nhóm để tô màu nhóm đó', [-.75, .5, 1.15], 'ca'],
    'rui-ro': ['Màu đồng: chi tiết chưa có giá', [.75, .5, 1.15], 'may', loc('gia', 'A')]
  };
  function hien(ngay) {
    let [ten, huong, hop, l = null] = CANH[phan]; nhan(ten); if (!canh) return;
    if (phan === 'cau-tao' && chonCum === CUM.length - 1) { [huong, hop] = [MO_TU, 'tu']; nhan('Tủ điều khiển, cửa đang mở'); }
    else if (phan === 'cau-tao' && chonCum >= 0) { l = CUM[chonCum][3] || loc('cum', CUM[chonCum][2]); nhan('Màu đồng: ' + CUM[chonCum][0]); }
    const nhom = GIA[{ 'chi-phi': chonGia, 'vat-tu': chonVt }[phan]]; if (nhom) { l = loc('gia', nhom[0]); nhan('Màu đồng: ' + nhom[1]); if (nhom[0] === 'I') [huong, hop] = [MO_TU, 'mo']; }
    canh.to(l); canh.tu(['ca', 'mo', 'tu'].includes(hop), hop === 'mo' || hop === 'tu'); canh.tach(phan === 'cau-tao' ? $('#tach').value / 100 : 0);
    if (phan === 'cach-chay') docTruc(); else canh.truc(GOC);
    gocMoi = [huong, hop]; canh.nhin(huong, hop, ngay);
  }

  const bam = (ds, i, lay) => { const m = lay() === i ? -1 : i; $$(ds + ' button').forEach((b, k) => b.setAttribute('aria-pressed', k === m)); return m; };
  $('#ds-cum').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; chonCum = bam('#ds-cum', +b.dataset.i, () => chonCum); toi('cau-tao'); });
  $('#ds-gia').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; chonGia = bam('#ds-gia', +b.dataset.i, () => chonGia); $('#gom').textContent = chonGia >= 0 ? GIA[chonGia][1] + ': ' + GIA[chonGia][3] : ''; toi('chi-phi'); });
  $('#ds-vt').addEventListener('toggle', e => { const i = +e.target.dataset.i; if (e.target.open) chonVt = i; else if (chonVt === i) chonVt = -1; else return; toi('vat-tu'); }, true);
  $('#tach').addEventListener('input', e => { $('#otach').textContent = e.target.value + '%'; toi('cau-tao'); if (canh) canh.tach(e.target.value / 100); });

  // ba thanh trục: X tính từ mép trái, Y từ mép trước, Z từ mặt bàn
  const TRUC = [['#tx', '#ox'], ['#ty', '#oy'], ['#tz', '#oz']], DAU = [133.317, 275.7, 56.906];    // vị trí vẽ trong CAD
  function docTruc() { const v = TRUC.map(([t, o]) => { const x = +$(t).value; $(o).textContent = so(x, 1) + ' mm'; return x; }); if (canh) canh.truc(v.map((x, i) => x - DAU[i])); }
  TRUC.forEach(([t]) => $(t).addEventListener('input', () => { dungChay(); toi('cach-chay'); docTruc(); }));
  let chay = 0; const bChay = $('#chay-thu');
  function dungChay() { cancelAnimationFrame(chay); chay = 0; bChay.setAttribute('aria-pressed', false); bChay.textContent = 'Chạy thử cả ba trục'; }
  function chayThu() {
    toi('cach-chay'); bChay.setAttribute('aria-pressed', true); bChay.textContent = 'Dừng'; const t0 = performance.now(), MIN = TRUC.map(([t]) => +$(t).min), DAI = TRUC.map(([t], k) => $(t).max - MIN[k]);
    // mỗi trục 4 giây: về đầu này, sang đầu kia, trở lại chỗ cũ
    const buoc = t => { const s = (t - t0) / 1000, i = Math.floor(s / 4); if (i > 2) { TRUC.forEach(([q], k) => $(q).value = DAU[k]); docTruc(); return dungChay(); }
      const f = Math.max(0, s / 4 - i), c = (DAU[i] - MIN[i]) / DAI[i], x = c + (f < .25 ? -c * f * 4 : f < .75 ? -c + (f - .25) * 2 : (1 - c) * (1 - f) * 4); TRUC.forEach(([q], k) => $(q).value = k === i ? MIN[i] + x * DAI[i] : DAU[k]); docTruc(); chay = requestAnimationFrame(buoc); };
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
  const xemAnh = b => { const i = b.querySelector('img'), l = $('#anh-lon'); l.width = i.getAttribute('width'); l.height = i.getAttribute('height'); l.src = b.dataset.anh; l.alt = i.alt || b.querySelector('b').textContent; l.style.width = ''; nutMo = b; hop.showModal(); $('.cuon').scrollTo(0, 0); doCo(1); };
  // phóng ảnh quanh chỗ đang xem: nhỏ nhất là vừa khung, lớn nhất gấp rưỡi cỡ thật
  function doCo(k) {
    const c = $('.cuon'), l = $('#anh-lon'), cu = l.getBoundingClientRect().width, min = c.clientWidth, max = Math.max(l.getAttribute('width') * 1.5, min), moi = Math.min(max, Math.max(min, cu * k)), f = moi / cu;
    if (k !== 1) { const x = (c.scrollLeft + c.clientWidth / 2) * f - c.clientWidth / 2, y = (c.scrollTop + c.clientHeight / 2) * f - c.clientHeight / 2; l.style.width = moi + 'px'; c.scrollTo(x, y); }
    $('#anh-nho').disabled = moi <= min + 1; $('#anh-to').disabled = moi >= max - 1;
  }
  $('#anh-nho').addEventListener('click', () => doCo(1 / 1.4)); $('#anh-to').addEventListener('click', () => doCo(1.4));
  $$('[data-anh]').forEach(b => b.addEventListener('click', () => xemAnh(b)));
  $('#dong-anh').addEventListener('click', () => hop.close()); hop.addEventListener('click', e => { if (e.target === hop) hop.close(); }); hop.addEventListener('close', () => nutMo && nutMo.focus());

  // trang mô phỏng: nạp khi mở, bỏ khi đóng để máy yếu không phải vẽ hai cảnh 3D. Chương trình người xem dán vào do trang đó tự nhớ
  const bMp = $('#mo-mp'), hopMp = $('#hop-mp');
  bMp.addEventListener('click', () => {
    if (bMp.dataset.anh) return;                                    // máy không mở được 3D: nút này chỉ xem ảnh lớn
    const f = document.createElement('iframe'); f.title = 'Trang mô phỏng máy Mini CNC Aluminio'; f.src = 'mophong/index.html?v=edb9eab8#' + (getComputedStyle(document.documentElement).getPropertyValue('--toi').trim() === '1' ? 'dark' : 'light'); $('#khung-mp').append(f); hopMp.showModal();
  });
  $('#dong-mp').addEventListener('click', () => hopMp.close()); hopMp.addEventListener('close', () => { $('#khung-mp').replaceChildren(); bMp.focus(); });

  $('#phong-to').addEventListener('click', () => canh.phong(.8)); $('#thu-nho').addEventListener('click', () => canh.phong(1.25)); $('#goc-dau').addEventListener('click', () => hien());

  theoCuon();

  // tải mô hình sau khi chữ đã hiện
  const nap = src => new Promise((ok, hong) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => hong(Object.assign(new Error('không tải được ' + src), { taiHong: true })); document.body.append(s); });
  (async () => {
    try {
      nhan('Đang tải mô hình 3D, khoảng 3,9 MB: phần 1 trên 2'); await nap('lib/three.js?v=edb9eab8');
      nhan('Đang tải mô hình 3D, khoảng 3,9 MB: phần 2 trên 2'); await nap('mohinh.js?v=edb9eab8'); await nap('canh3d.js?v=edb9eab8');
      nhan('Đang dựng mô hình 3D'); await new Promise(r => setTimeout(r, 30));
      const c = $('#khung3d'); c.hidden = false;
      canh = taoCanh(c, cum => { const i = CUM.findIndex(x => x[2].includes(cum)); if (cum) nhan(i >= 0 ? CUM[i][0] : 'Ốc vít nối giữa các cụm'); else nhan(CANH[phan][0]); });
      canh.khiDoiCo = () => { if (gocMoi) canh.nhin(...gocMoi, true); }; $('#anh-cho').hidden = true; $('#nut-canh').hidden = false; hien(true);
      const doiNen = () => hien(true); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', doiNen); new MutationObserver(doiNen).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      window.CANH = canh;
    } catch (e) { $('#khung3d').hidden = true; $('#anh-cho').hidden = false; $('.canh').classList.add('hong'); bMp.dataset.anh = 'img/mo_phong.jpg?v=edb9eab8'; bMp.querySelector('span').textContent = 'Xem ảnh lớn'; bMp.addEventListener('click', () => xemAnh(bMp)); 
      const coDoHoa = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
      $('#nhan').textContent = (e.taiHong ? 'Chưa tải được mô hình 3D. Hãy kiểm tra mạng rồi tải lại trang.' : !coDoHoa ? 'Trình duyệt này đang tắt đồ họa 3D. Hãy bật tăng tốc đồ họa hoặc mở bằng trình duyệt khác.' : 'Mô hình 3D bị lỗi. Hãy tải lại trang, trên máy tính bấm Ctrl + F5.') + ' Đây là ảnh chụp mô hình.'; console.warn(e);
    }
  })();
})();
