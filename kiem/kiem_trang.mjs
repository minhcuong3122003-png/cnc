// Kiểm trang báo cáo trên Chrome thật: tràn ngang, ảnh, lỗi console, tương phản chữ, bấm từng nút.
// Chạy: node baocao/kiem/kiem_trang.mjs <thư mục node_modules có playwright> [url]
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(path.join(path.resolve(process.argv[2]), 'x.js'))('playwright');
const goc = path.resolve(path.dirname(process.argv[1]), '..'), url = process.argv[3] || pathToFileURL(path.join(goc, 'index.html')).href;
const kq = [], ghi = (ten, dat, so) => { kq.push({ ten, dat: !!dat, so }); console.log(dat ? 'ĐẠT ' : 'HỎNG', ten, so ?? ''); };
const br = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
async function mo(w, h, cham, them = {}, truoc) {
  const c = await br.newContext({ viewport: { width: w, height: h }, hasTouch: !!cham, isMobile: !!cham, colorScheme: 'light', ...them }), p = await c.newPage(); p.loi = [];
  p.on('console', m => m.type() === 'error' && p.loi.push(m.text())); p.on('pageerror', e => p.loi.push(e.message)); p.on('requestfailed', r => p.loi.push('hỏng ' + r.url()));
  if (truoc) await p.addInitScript(truoc); await p.goto(url); return p;
}
const san = p => p.waitForFunction(() => window.CANH, null, { timeout: 60000 }), yen = p => p.waitForFunction(() => CANH.trangThai().yen, null, { timeout: 20000 });

async function co([w, h, cham]) {
  const p = await mo(w, h, cham); await san(p);
  const r = await p.evaluate(async () => {
    const tran = []; let ngang = 0;
    for (const s of document.querySelectorAll('.chuyen > section, footer')) { s.scrollIntoView({ behavior: 'instant' }); await new Promise(r => setTimeout(r, 90)); ngang = Math.max(ngang, document.documentElement.scrollWidth - innerWidth); }
    document.querySelectorAll('.chuyen *, header *').forEach(e => { const b = e.getBoundingClientRect(); if (b.width && (b.right > innerWidth + .5 || b.left < -.5) && !e.closest('.bo-qua')) tran.push(e.tagName + '.' + e.className); });
    const anh = [...document.querySelectorAll('.chuyen img')].filter(i => !(i.complete && i.naturalWidth)).map(i => i.src);
    const nho = [...document.querySelectorAll('button, input, nav a')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.height < 43.5; }).map(e => e.id || e.textContent);
    const chu = Math.min(...[...document.querySelectorAll('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())).map(e => parseFloat(getComputedStyle(e).fontSize)));
    return { ngang, tran, anh, nho, chu, c: document.querySelector('.canh').offsetHeight };
  });
  ghi(`cỡ ${w}×${h}`, !r.ngang && !r.tran.length && !r.anh.length && !r.nho.length && r.chu >= 13 && !p.loi.length, JSON.stringify({ ...r, loi: p.loi })); await p.context().close();
}

// tương phản chữ thường ≥ 4,5 trong bốn cách đặt nền
async function tuongPhan([he, gan]) {
  const p = await mo(1280, 800, 0, { colorScheme: he }); await san(p); if (gan) await p.evaluate(g => document.documentElement.dataset.theme = g, gan);
  await p.click('#ds-gia button'); await p.waitForTimeout(100);
  const r = await p.evaluate(() => {
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), mau = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const L = c => { const f = c.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }; let min = 99, ai = '';
    document.querySelectorAll('body *').forEach(e => { if (!e.getClientRects().length || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) return; let b = e, n; while (b && (n = mau(getComputedStyle(b).backgroundColor))[3] < 255) b = b.parentElement; const x = L(mau(getComputedStyle(e).color)), y = L(b ? n : [255, 255, 255]), t = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (t < min) { min = t; ai = e.textContent.trim().slice(0, 40); } });
    return [min, ai, getComputedStyle(document.body).backgroundColor, getComputedStyle(document.documentElement).getPropertyValue('--toi').trim()];
  });
  const toi = (gan || he) === 'dark'; ghi(`tương phản, máy ${he}, trang ${gan || 'không đặt'}`, r[0] >= 4.5 && (r[3] === '1') === toi && !p.loi.length, `${r[0].toFixed(2)} tại “${r[1]}”, nền ${r[2]}`); await p.context().close();
}

async function bamNut() {
  const p = await mo(1440, 900, 0, {}, () => { const f = window.setInterval; window.setInterval = (h, t, ...a) => f(h, t === 14000 ? 1300 : t, ...a); }); await san(p); await yen(p);
  const nhan = () => p.textContent('#nhan'), hien = () => p.textContent('#muc-luc [aria-current]');
  for (const a of await p.$$eval('#muc-luc a', x => x.map(y => [y.getAttribute('href'), y.textContent]))) { await p.click(`#muc-luc a[href="${a[0]}"]`); await p.waitForTimeout(120); const y = await p.evaluate(h => document.querySelector(h).querySelector('h1,h2').getBoundingClientRect().top, a[0]); ghi(`mục lục ${a[1]}`, await hien() === a[1] && y > 56 && y < 900 && await p.evaluate(h => location.hash === h, a[0]), `tiêu đề ở ${Math.round(y)} px, nhãn “${await nhan()}”`); }
  for (const [t, max, i] of [['tx', 300.278, 0], ['ty', 299.5, 1], ['tz', 68.674, 2]]) { await p.fill('#' + t, String(max)); await yen(p); const d = await p.evaluate(() => [CANH.trangThai().d, CANH.RONG]); ghi(`thanh ${t} kéo hết`, Math.abs(d[0][i] - d[1][i][1]) < .1, `${d[0][i].toFixed(2)} so với ${d[1][i][1]}`); await p.fill('#' + t, '0'); await yen(p); const e = await p.evaluate(() => [CANH.trangThai().d, CANH.RONG]); ghi(`thanh ${t} về 0`, Math.abs(e[0][i] - e[1][i][0]) < .1, `${e[0][i].toFixed(2)} so với ${e[1][i][0].toFixed(2)}`); }
  await p.click('#chay-thu'); await p.waitForTimeout(700); const a = await p.inputValue('#tx'); await p.waitForTimeout(500); const b = await p.inputValue('#tx'); await p.waitForFunction(() => document.getElementById('chay-thu').getAttribute('aria-pressed') === 'false', null, { timeout: 16000 }); ghi('chạy thử: trục đi rồi tự dừng', a !== b && (await p.evaluate(() => ['tx', 'ty', 'tz'].map(i => +document.getElementById(i).value).join())) === '133.317,275.7,30.906', `${a} → ${b}`);
  await p.click('#chay-thu'); await p.waitForTimeout(300); await p.click('#chay-thu'); const c1 = await p.inputValue('#tx'); await p.waitForTimeout(300); ghi('bấm Dừng thì trục đứng', c1 === await p.inputValue('#tx'));
  await p.fill('#tach', '0'); await yen(p); ghi('thanh Tách rời về 0', await p.evaluate(() => CANH.trangThai().tach) === 0 && await p.textContent('#otach') === '0%'); await p.fill('#tach', '100'); await yen(p);
  for (const ds of ['#ds-cum', '#ds-gia']) for (let i = 0; i < await p.locator(ds + ' button').count(); i++) { const n = p.locator(ds + ' button').nth(i); await n.click(); const ten = await n.locator('b').textContent(); const t = await nhan(); ghi(`tô “${ten}”`, await n.getAttribute('aria-pressed') === 'true' && (t.includes(ten) || /chưa có trong bản 3D/.test(t)) && await p.locator(ds + ' [aria-pressed=true]').count() === 1, t); }
  const cuoi = p.locator('#ds-gia button').last(); await cuoi.click(); ghi('bấm lại thì bỏ tô', await cuoi.getAttribute('aria-pressed') === 'false' && (await p.textContent('#gom')) === '');
  await yen(p); const ve = () => p.evaluate(() => CANH.trangThai().lanVe); for (const id of ['phong-to', 'thu-nho', 'goc-dau']) { const v = await ve(); await p.click('#' + id); await p.waitForTimeout(250); ghi(`nút ${id} vẽ lại cảnh`, await ve() > v); }
  await yen(p); const h = await p.locator('#khung3d').boundingBox(); let v = await ve(); await p.mouse.move(h.x + 300, h.y + 400); await p.mouse.down(); await p.mouse.move(h.x + 420, h.y + 400, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(200); ghi('kéo để xoay', await ve() > v);
  await p.click('#goc-dau'); await yen(p); await p.mouse.click(h.x + h.width * .55, h.y + h.height * .68); ghi('bấm vào máy hiện tên cụm', /Khung|Cổng|Xe|Vít|Động/.test(await nhan()), await nhan());
  const y0 = await p.evaluate(() => scrollY); await p.mouse.move(h.x + 300, h.y + 300); await p.mouse.wheel(0, -400); await p.waitForTimeout(200); ghi('lăn chuột trên mô hình thì trang cuộn', await p.evaluate(() => scrollY) < y0);
  for (let i = 0; i < 2; i++) { const n = p.locator('.phong-anh').nth(i); await n.click(); await p.waitForFunction(() => { const l = document.getElementById('anh-lon'); return l.complete && l.naturalWidth; }); const mo = await p.evaluate(() => document.getElementById('hop-anh').open); i ? await p.click('#dong-anh') : await p.keyboard.press('Escape'); ghi(`ảnh lớn ${i + 1} mở, đóng, trả chỗ bấm`, mo && !(await p.evaluate(() => document.getElementById('hop-anh').open)) && await n.evaluate(e => document.activeElement === e)); }
  await p.click('#muc-luc a'); await p.waitForTimeout(100); await p.click('#tu-trinh-bay'); const t1 = await hien(); await p.waitForTimeout(3600); const t2 = await hien(); await p.mouse.wheel(0, 10); await p.waitForTimeout(900); const t3 = await hien(); await p.waitForTimeout(1800); ghi('tự trình bày: sang phần, lăn chuột thì dừng', t1 !== t2 && t3 === await hien() && await p.getAttribute('#tu-trinh-bay', 'aria-pressed') === 'false', `${t1} → ${t2}`);
  await p.reload(); await san(p); await p.keyboard.press('Tab'); const bq = await p.evaluate(() => document.activeElement.className); ghi('phím Tab đầu tiên tới “Tới nội dung”', bq === 'bo-qua'); let khongVien = []; for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); const e = await p.evaluate(() => { const a = document.activeElement, s = getComputedStyle(a); return a === document.body ? null : [a.id || a.textContent.slice(0, 20), s.outlineStyle, parseFloat(s.outlineWidth)]; }); if (e && (e[1] === 'none' || e[2] < 2)) khongVien.push(e[0]); } ghi('40 lần Tab đều thấy viền chọn', !khongVien.length, khongVien.join());
  ghi('không lỗi console khi bấm', !p.loi.length, p.loi.join(' | ')); await p.context().close();
}
async function dienThoai() {
  const p = await mo(390, 844, 1); await san(p); await p.tap('#mo-muc-luc'); const m = await p.isVisible('#muc-luc'); await p.keyboard.press('Escape'); const d = !(await p.isVisible('#muc-luc')); await p.tap('#mo-muc-luc'); await p.tap('#muc-luc a[href="#chi-phi"]'); await p.waitForTimeout(300);
  const r = await p.evaluate(() => [document.querySelector('#chi-phi h2').getBoundingClientRect().top, document.querySelector('.canh').getBoundingClientRect().bottom, document.querySelector('[aria-current]').textContent]); ghi('điện thoại: mục lục mở, đóng, nhảy tới Chi phí', m && d && !(await p.isVisible('#muc-luc')) && r[0] > r[1] && r[2] === 'Chi phí', r.join(' | '));
  await p.locator('#ds-gia button').nth(1).tap(); ghi('điện thoại: tô nhóm giá', /Dẫn hướng/.test(await p.textContent('#nhan'))); ghi('điện thoại: không lỗi', !p.loi.length, p.loi.join()); await p.context().close();
}
async function khac() {
  let p = await mo(1280, 800, 0, { reducedMotion: 'reduce' }); await san(p); await p.click('#muc-luc a[href="#cau-tao"]'); await p.waitForTimeout(120); ghi('giảm chuyển động: máy tách ngay', await p.evaluate(() => CANH.trangThai().yen && CANH.trangThai().tach === 1)); await p.context().close();
  p = await mo(1280, 800, 0, {}, () => { HTMLCanvasElement.prototype.getContext = () => null; }); await p.waitForFunction(() => /không mở được/.test(document.getElementById('nhan').textContent), null, { timeout: 30000 }); ghi('không có WebGL: còn ảnh và chữ', await p.isVisible('#anh-cho') && await p.isVisible('h1') && !(await p.isVisible('#khung3d'))); await p.context().close();
  const c = await br.newContext({ javaScriptEnabled: false }); p = await c.newPage(); await p.goto(url); ghi('tắt JavaScript: vẫn đọc được chữ', (await p.innerText('main')).includes('Chưa biết tổng chi phí')); await c.close();
}
const CO = [[320, 640, 1], [360, 740, 1], [390, 844, 1], [844, 390, 1], [768, 1024, 1], [900, 700, 0], [1024, 768, 0], [1180, 800, 0], [1440, 900, 0], [1920, 1080, 0]];
const viec = [bamNut, dienThoai, khac, ...CO.map(x => () => co(x)), ...[['light'], ['dark'], ['light', 'dark'], ['dark', 'light']].map(x => () => tuongPhan(x))];
await Promise.all([0, 1, 2, 3].map(async () => { while (viec.length) { const f = viec.shift(); try { await f(); } catch (e) { ghi('chạy phép kiểm', false, e.message.split('\n')[0]); } } }));
await br.close(); fs.writeFileSync(path.join(goc, 'kiem/ket_qua.json'), JSON.stringify(kq, null, 1)); console.log(`\n${kq.filter(k => k.dat).length}/${kq.length} đạt`);
