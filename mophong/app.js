// Điều khiển trang: trạng thái máy, chạy tay, chạy chương trình, dừng khẩn cấp.
{
  const C = CAU_HINH, $ = id => document.getElementById(id), TR = ['X', 'Y', 'Z'], el = (t, tx, cl) => { const e = document.createElement(t); if (tx != null) e.textContent = tx; if (cl) e.className = cl; return e; };
  const so3 = x => (Math.round(x * 1000) / 1000 || 0).toFixed(3).replace('.', ',').replace('-', '−');
  const gio = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  // các trạng thái: san (sẵn sàng), chay, tam, tay, goc (đang về gốc), khoa (cần về gốc), khan (nút đỏ đang ấn), matdien (đã nhả, chờ ấn nút chạy)
  const lui = -C.veGoc.luiRa;
  let tt = GCODE.macDinh([lui, lui, lui], C.gocPhoi), vt = tt.viTri.slice(), tr = 'san', kq = null, hang = [], iD = 0, daGiay = 0, tongDa = 0, lyDo = '', buoc = 10, g92 = tt.g92;

  const KHO = 'mophong3', KHO_CU = 'mophong2';   // bản cũ giữ gốc phôi của mô hình cũ: chỉ lấy lại chương trình tự viết, bỏ gốc phôi và mẫu cũ
  const luu = { doc() { try { const moi = localStorage.getItem(KHO); if (moi) return JSON.parse(moi); const { ma } = JSON.parse(localStorage.getItem(KHO_CU) || '{}'); return ma && !CHUONG_TRINH.some(s => s.t.split('\n')[0] === ma.split('\n')[0]) ? { ma } : {}; } catch { return {}; } }, ghi() { const d = { ma: $('ma').value, g54: tt.g54, boi: $('boi').value }; try { localStorage.setItem(KHO, JSON.stringify(d)); } catch {} return d; } };

  function bao(s, canh) { $('bao').textContent = s || ''; $('bao').className = canh === true ? 'canh' : canh || ''; }
  const chuaBiet = () => tr === 'khan' || tr === 'matdien' || tr === 'khoa' || tr === 'goc';
  TR.forEach((t, i) => { const r = el('tr'), b = el('button', 'Đặt 0'); b.setAttribute('aria-label', `Đặt gốc phôi trục ${t} tại vị trí này`); b.onclick = () => datGoc([i]); r.append(el('td', t), el('td'), el('td'), el('td')); r.lastChild.append(b); $('dro').tBodies[0].append(r); });

  function veSo() {
    [...$('dro').tBodies[0].rows].forEach((r, i) => { r.cells[1].textContent = chuaBiet() ? '?' : so3(vt[i] - tt.g54[i] - g92[i]); r.cells[2].textContent = chuaBiet() ? '?' : so3(vt[i]); });
  }
  const TEN = { san: 'Sẵn sàng', chay: 'Đang chạy', tam: 'Tạm dừng', tay: 'Đang chạy tay', goc: 'Đang về gốc', khoa: 'Có điện, chưa biết vị trí', khan: 'Đã dừng khẩn cấp', matdien: 'Mất điện động cơ' };
  const KHAN = {
    khan: ['Đã dừng khẩn cấp', 'Động cơ và spindle mất điện. Xử lý xong sự cố thì xoay nút đỏ để nhả ra.', 'Xoay nhả nút đỏ'],
    matdien: ['Nút đỏ đã nhả, máy vẫn chưa có điện', 'Máy không tự chạy lại. Vặn núm spindle về 0 rồi ấn nút xanh để đóng điện.', 'Ấn nút xanh (chạy)'],
    khoa: ['Đã có điện, cần về gốc', 'Động cơ mất điện nên máy không còn biết đang ở đâu. Cho máy về gốc trước khi làm việc khác.', 'Về gốc máy']
  };
  function veTrangThai() {
    const nghi = tr === 'san', b = $('tt'); b.replaceChildren(el('b', TEN[tr]));
    if (tr === 'chay' || (tr === 'tam' && hang[iD])) b.append(`, dòng ${hang[Math.min(iD, hang.length - 1)].dong}`); if (tr === 'tam' && lyDo) b.append(` (${lyDo})`);
    $('bChay').textContent = tr === 'tam' ? 'Chạy tiếp' : 'Chạy'; $('bChay').disabled = !(nghi || tr === 'tam') || (nghi && (!kq || !!kq.loi.length || !kq.doan.length));
    $('bTam').disabled = tr !== 'chay'; $('bDung').disabled = !['chay', 'tam', 'tay'].includes(tr);
    $('ma').readOnly = tr === 'chay' || tr === 'tam'; $('mauCT').disabled = $('file').disabled = $('ma').readOnly;
    document.querySelectorAll('#jog button').forEach(x => x.disabled = !(nghi || tr === 'tay')); $('bGoc').disabled = !(nghi || tr === 'khoa'); $('bDat0').disabled = !nghi; document.querySelectorAll('#dro button').forEach(x => x.disabled = !nghi);
    const k = KHAN[tr]; $('khan').hidden = !k; if (k) { $('khanTen').textContent = k[0]; $('khanMo').textContent = k[1]; $('bKhanTiep').textContent = k[2]; $('bKhanTiep').classList.toggle('xanh', tr === 'matdien'); }
    $('bKhan').classList.toggle('nhan', tr === 'khan'); $('sp').disabled = tr !== 'san' && tr !== 'tay'; veSo();
  }
  const sang = t => { tr = t; veTrangThai(); }, spindle = co => { $('sp').checked = co; };

  // ---- chương trình ----
  const cao = 24;
  function kiem() {
    clearTimeout(kiem.h); if (tr === 'chay' || tr === 'tam' || chuaBiet()) return;
    kq = GCODE.doc($('ma').value, tt, C); MAY.veDuong(kq.doan); $('thanh').value = 0; $('vach').hidden = true; $('gio').textContent = kq.doan.length ? `Dự tính ${gio(kq.tongGiay)}, chưa tính tăng giảm tốc` : '';
    const lo = new Map(); kq.canhBao.forEach(c => lo.set(c.dong, 'c')); kq.loi.forEach(l => lo.set(l.dong, ''));
    const n = $('ma').value.split('\n').length, dem = []; let chu = ''; for (let i = 1; i <= n; i++) if (lo.has(i)) { if (chu) dem.push(chu.slice(0, -1)); const b = el('b', i, lo.get(i)); dem.push(b); chu = ''; } else chu += i + '\n'; if (chu) dem.push(chu); $('le').replaceChildren(...dem);
    const ra = $('kq'); ra.replaceChildren();
    if (kq.loi.length) ra.append(el('p', `${kq.loi.length} lỗi. Sửa hết lỗi thì mới chạy được.`, 'sai'));
    else ra.append(el('p', kq.doan.length ? 'Không có lỗi. Chạy được.' : 'Chưa có lệnh chuyển động. Dán G-code vào khung trên hoặc chọn chương trình mẫu.', 'ok'));
    const u = el('ul'); [...kq.loi.map(l => [l, '']), ...kq.canhBao.map(l => [l, 'c'])].slice(0, 200).forEach(([l, c]) => { const li = el('li', null, c), b = el('button'); b.append(el('b', l.dong ? `Dòng ${l.dong}` : 'Lưu ý'), el('span', l.tb + (l.ma ? ` (GRBL error:${l.ma})` : ''))); b.onclick = () => toiDong(l.dong, true); li.append(b); u.append(li); });
    if (kq.loi.length + kq.canhBao.length > 200) u.append(el('li', 'Chỉ hiện 200 mục đầu.')); if (u.children.length) ra.append(u); veTrangThai();
  }
  function toiDong(n, chon) {
    if (!n) return; const m = $('ma'), y = (n - 1) * cao; if (y < m.scrollTop + cao || y > m.scrollTop + m.clientHeight - 3 * cao) m.scrollTop = Math.max(0, y - m.clientHeight / 3);
    if (chon) { const d = m.value.split('\n'), a = d.slice(0, n - 1).reduce((s, x) => s + x.length + 1, 0); m.focus({ preventScroll: true }); m.setSelectionRange(a, a + d[n - 1].length); }
    cuon();
  }
  let dongNay = 0;
  function cuon() { const y = $('ma').scrollTop; $('le').style.transform = `translateY(${-y}px)`; $('vach').style.transform = `translateY(${8 + (dongNay - 1) * cao - y}px)`; }
  function toDong(n) { if (n === dongNay && !$('vach').hidden) return; dongNay = n; $('vach').hidden = false; toiDong(n); cuon(); veTrangThai(); }

  function chay() {
    if (tr === 'tam') { lyDo = ''; return sang('chay'); }
    if (tr !== 'san') return; kiem(); if (kq.loi.length || !kq.doan.length) return;
    bao(''); hang = kq.doan; iD = daGiay = tongDa = 0; sang('chay');
  }
  function dung() {                                            // hãm dừng rồi reset: giữ vị trí, xoá G92 và các lệnh nhớ
    if (!['chay', 'tam', 'tay'].includes(tr)) return; const ct = tr !== 'tay'; hang = []; tt = GCODE.macDinh(vt, tt.g54, tt.g28); g92 = tt.g92; lyDo = ''; if (ct) spindle(false); else tt.spindle = $('sp').checked ? 3 : 5; sang('san'); if (ct) bao('Đã dừng chương trình. Bấm Chạy sẽ chạy lại từ đầu.', true); else kiem();
  }
  function khan() {
    if (tr === 'khan' || tr === 'matdien') { if (tr === 'matdien') sang('khan'); return; }
    hang = []; lyDo = ''; spindle(false); tt = GCODE.macDinh(vt, tt.g54, tt.g28); g92 = tt.g92; bao(''); sang('khan');
  }

  // ---- chạy tay, về gốc, gốc phôi ----
  const doanTay = (a, b, f) => { const dai = Math.hypot(...b.map((x, i) => x - a[i])); return { dong: 0, loai: 'nhanh', tu: a, den: b, dai, f, giay: dai / f * 60 }; };
  function chayTay(i, dau) {
    if (tr !== 'san' && tr !== 'tay') return; const tu = hang.length && tr === 'tay' ? hang.at(-1).den : vt, den = tu.slice(); den[i] = Math.round((den[i] + dau * buoc) * 1e6) / 1e6;
    const d = doanTay(tu.slice(), den, C.chayTay.tocDo); let loi = '', canh = ''; GCODE.kiemDoan(d, C, { loi: (_, __, s) => loi = loi || s, canh: (_, __, s) => canh = s });
    if (loi) return bao(`${loi} Lệnh chạy tay bị bỏ qua (GRBL error:15). Chọn bước nhỏ hơn.`);
    bao(canh, true); if (tr === 'tay') hang.push(d); else { hang = [d]; iD = daGiay = 0; sang('tay'); }
  }
  function veGoc() {                                           // GRBL: Z lên trước, rồi X và Y cùng chạy, chạm công tắc thì lùi ra
    if (tr !== 'san' && tr !== 'khoa') return; bao(''); const f = C.veGoc.tocDo, p = [vt.slice()], them = q => p.push(q), z = [vt[0], vt[1], 0]; them(z);
    const m = Math.min(-vt[0], -vt[1]); them([vt[0] + m, vt[1] + m, 0]); them([0, 0, 0]); them([lui, lui, lui]);
    hang = p.slice(1).map((q, i) => doanTay(p[i], q, f)).filter(d => d.dai > 1e-9); iD = daGiay = 0; sang('goc');
  }
  function datGoc(truc) { if (tr !== 'san') return; truc.forEach(i => tt.g54[i] = vt[i] - g92[i]); MAY.datGoc(tt.g54.map((x, i) => x + g92[i])); luu.ghi(); kiem(); }

  // ---- nhịp chạy ----
  function buocChay(dt) {
    if (!['chay', 'tay', 'goc'].includes(tr)) return; const ct = tr === 'chay';
    let t = dt * (ct ? +$('boi').value : tr === 'goc' ? C.veGoc.tuaNhanh : 1);
    while (iD < hang.length) {
      const d = hang[iD]; if (d.g92) g92 = d.g92; if (ct) { toDong(d.dong); spindle(d.sp); }
      if (d.loai === 'tam') { iD++; vt = d.den.slice(); lyDo = 'M0, bấm Chạy tiếp'; if (iD >= hang.length) break; dat(); sang('tam'); return; }
      const con = d.giay - daGiay; if (t < con) { daGiay += t; if (ct) tongDa += t; vt = d.dai ? GCODE.diem(d, daGiay / d.giay) : d.den.slice(); break; }
      t -= con; if (ct) tongDa += con; vt = d.den.slice(); iD++; daGiay = 0;
    }
    dat(); if (ct) { MAY.tienDo(Math.min(iD, hang.length), hang[iD] ? daGiay / (hang[iD].giay || 1) : 0); $('thanh').value = tongDa / (kq.tongGiay || 1); $('gio').textContent = `${gio(tongDa)} / ${gio(kq.tongGiay)}, chưa tính tăng giảm tốc`; }
    if (iD < hang.length) return;
    hang = []; daGiay = 0; if (ct) { tt = kq.cuoi; g92 = tt.g92; spindle(tt.spindle !== 5); vt = tt.viTri.slice(); dat(); $('thanh').value = 1; sang('san'); bao('Chạy xong chương trình.', 'xong'); }
    else { tt.viTri = vt.slice(); sang('san'); kiem(); }
  }
  function dat() { MAY.dat(vt); veSo(); }

  // ---- gắn nút ----
  $('bChay').onclick = chay; $('bTam').onclick = () => { if (tr === 'chay') sang('tam'); }; $('bDung').onclick = dung; $('bKhan').onclick = khan; $('bGoc').onclick = veGoc; $('bDat0').onclick = () => datGoc([0, 1, 2]); $('sp').onchange = () => { tt.spindle = $('sp').checked ? 3 : 5; kiem(); };
  $('bKhanTiep').onclick = () => { if (tr === 'khan') sang('matdien'); else if (tr === 'matdien') sang('khoa'); else if (tr === 'khoa') veGoc(); };
  document.querySelectorAll('#jog button').forEach(b => b.onclick = () => chayTay(+b.dataset.j[0], b.dataset.j[1] === '+' ? 1 : -1));
  [0.1, 1, 10, 50].forEach(x => { const l = el('label'), i = el('input'); i.type = 'radio'; i.name = 'b'; i.id = 'b' + String(x).replace('.', '_'); i.checked = x === buoc; i.onchange = () => buoc = x; l.append(i, `${String(x).replace('.', ',')} mm`); $('buoc').append(l); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); return khan(); }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.getAttribute?.('role') === 'tab' || e.ctrlKey || e.altKey || e.metaKey) return;
    const j = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [1, 1], ArrowDown: [1, -1], PageUp: [2, 1], PageDown: [2, -1] }[e.key]; if (j) { e.preventDefault(); if (!e.repeat) chayTay(...j); }
  });
  const tab = [...document.querySelectorAll('#tab button')], moTab = t => tab.forEach(b => { const c = b.dataset.t === t; b.setAttribute('aria-selected', c); b.setAttribute('aria-controls', 'p-' + b.dataset.t); b.tabIndex = c ? 0 : -1; $('p-' + b.dataset.t).hidden = !c; });
  tab.forEach((b, i) => { b.onclick = () => moTab(b.dataset.t); b.onkeydown = e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { const n = tab[(i + k + 4) % 4]; moTab(n.dataset.t); n.focus(); } }; });
  const goc = [...document.querySelectorAll('#goc button')]; goc.forEach(b => b.onclick = () => { MAY.nhin(b.dataset.v); goc.forEach(x => x.setAttribute('aria-pressed', x === b)); }); goc[0].setAttribute('aria-pressed', true);

  $('mauCT').append(el('option', 'Chương trình của bạn')); $('mauCT').options[0].value = ''; CHUONG_TRINH.forEach((s, i) => { const o = el('option', `Mẫu: ${s.ten} (${s.mo})`); o.value = i; $('mauCT').append(o); });
  const nap = (t, mau) => { $('ma').value = t; $('ma').scrollTop = 0; $('mauCT').value = mau ?? ''; bao(''); luu.ghi(); kiem(); cuon(); };
  $('mauCT').onchange = e => { if (e.target.value !== '') nap(CHUONG_TRINH[e.target.value].t, e.target.value); };
  $('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 5e6) return bao('File lớn hơn 5 MB, trang không mở để tránh treo trình duyệt.'); nap((await f.text()).replace(/\r\n?/g, '\n')); };
  $('ma').oninput = () => { $('mauCT').value = ''; clearTimeout(kiem.h); kiem.h = setTimeout(() => { luu.ghi(); kiem(); }, 250); }; $('ma').onscroll = cuon; $('boi').onchange = () => luu.ghi();

  // ---- cụm máy ----
  const demCum = {}; MO_HINH.chitiet.forEach(c => demCum[c.cum] = (demCum[c.cum] || 0) + 1);
  const dongCum = {}; for (const [k, ten] of Object.entries(MAY.CUM)) { const li = el('li'), l = el('label'), i = el('input'), s = el('span', ten); i.type = 'checkbox'; i.checked = k !== MAY.TU; i.id = 'c-' + k; i.onchange = () => MAY.hien(k, i.checked); l.append(i, s, el('small', `${demCum[k]} chi tiết`)); l.onmouseenter = () => MAY.sang(k); l.onmouseleave = () => MAY.sang(null); li.append(l); $('cum').append(li); dongCum[k] = li; }
  $('bHien').onclick = () => Object.keys(MAY.CUM).forEach(k => { $('c-' + k).checked = true; MAY.hien(k, true); });
  MAY.khiChon = (k, ten) => { $('chon').hidden = !k; $('chon').textContent = k ? `${MAY.CUM[k]}: ${ten}` : ''; MAY.sang(k); for (const c in dongCum) dongCum[c].className = c === k ? 'chon' : ''; };

  // ---- bảng số liệu ----
  const h = C.hanhTrinh.map(so3), GD = 'GIẢ ĐỊNH', UL = 'ƯỚC LƯỢNG';
  [['Hành trình X', h[0] + ' mm', 'Đo trên bản 3D'], ['Hành trình Y', h[1] + ' mm', 'Đo trên bản 3D'], ['Hành trình Z (cơ khí)', h[2] + ' mm', 'Đo trên bản 3D'],
    ['Mũi dao cao nhất trên bàn', so3(-C.chamBan) + ' mm', 'Đo trên bản 3D'], ['Mũi dao thấp nhất trên bàn', so3(-C.chamBan - C.hanhTrinh[2]) + ' mm', 'Hết hành trình Z dao vẫn chưa tới bàn, nên phôi mỏng phải kê thêm. Dao thò dài hơn thì xuống thấp hơn'],
    ['Bước vít me', C.buocVitMe + ' mm mỗi vòng', 'SFU1204, cả 3 trục'], ['Tốc độ tối đa X, Y', C.tocDoToiDa[0] + ' mm/phút', 'Tính từ động cơ và nguồn điện đã chọn', UL], ['Tốc độ tối đa Z', C.tocDoToiDa[2] + ' mm/phút', 'Lấy bằng X, Y', GD],
    ['Giới hạn mềm $130, $131, $132', C.gioiHanMem.join(', ') + ' mm', 'Chốt khi cài đặt máy', GD], ['Khoảng chạy giữa hai công tắc', C.giuaCongTac.map(so3).join(' / ') + ' mm', 'X, Y, Z, đo trên bản 3D. Trang đặt gốc máy ở chặn cứng, máy thật dừng sớm hơn 1,1 đến 1,5 mm ở mỗi đầu'], ['Về gốc', `${C.veGoc.tocDo} mm/phút, lùi ${C.veGoc.luiRa} mm`, `Mặc định GRBL. Trang tua nhanh ${C.veGoc.tuaNhanh} lần`], ['Tốc độ chạy tay', C.chayTay.tocDo + ' mm/phút', '', GD],
    ['Gốc phôi lúc mở trang', C.gocPhoi.map(x => so3(x)).join(' / '), 'Mặt phôi cao 29 mm trên bàn: tấm lót 9 mm, phôi dày 20 mm', GD], ['Spindle', C.spindleVong + ' vòng/phút', 'Chỉ để nhìn thấy dao quay, không phải tốc độ thật', GD], ['Mô hình', `${MO_HINH.chitiet.length} chi tiết`, 'Lấy từ bản 3D ngày 26/12/2026, đã giảm độ mịn cho nhẹ. Tủ điều khiển đang ẩn, bật ở thẻ Cụm máy']
  ].forEach(([a, b, c, m]) => { const r = el('tr'), d = el('td', a), s = el('small'); if (m) s.append(el('mark', m), ' '); s.append(c); d.append(s); r.append(d, el('td', b)); $('so').tBodies[0].append(r); });

  // ---- khởi động ----
  function khoiDong(cu) {
    const d = cu && cu.ma ? cu : luu.doc(); if (Array.isArray(d.g54) && d.g54.length === 3 && d.g54.every(Number.isFinite)) tt.g54 = d.g54; $('boi').value = d.boi || '5'; if (!$('boi').value) $('boi').value = '5';
    moTab('ct'); MAY.datGoc(tt.g54); dat(); const i = CHUONG_TRINH.findIndex(s => s.t === d.ma); nap(d.ma || CHUONG_TRINH[0].t, d.ma ? (i < 0 ? '' : i) : 0); $('nap').hidden = true;
    let truoc = performance.now(); const nhip = t => { const dt = Math.min(.1, (t - truoc) / 1000); truoc = t; buocChay(dt); MAY.ve(dt, $('sp').checked); requestAnimationFrame(nhip); }; requestAnimationFrame(nhip);
  }
  const hot = window.claude?.hot; hot?.snapshot?.(() => luu.ghi()); if (hot?.ready) hot.ready(khoiDong); else khoiDong();
  window.THU = { trangThai: () => tr, viTri: () => vt.slice(), dat(v) { vt = v.slice(); tt.viTri = vt.slice(); dat(); }, buocChay, kq: () => kq };   // cho bộ kiểm
}
