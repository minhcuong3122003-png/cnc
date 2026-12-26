// Chương trình mẫu. Toạ độ tính từ gốc phôi G54, mặt phôi là Z0.
(function (g) {
  const nl = a => a.join('\n');
  const S = [
    { ten: 'Khung bo góc và vòng tròn', mo: 'G1, G2, G3', t: nl(['(Khung 80 x 50 bo goc R10, vong tron D30)', 'G21 G90 G17 G54', 'G53 G0 Z-1', 'M3 (bat spindle)', 'G0 X10 Y0', 'G0 Z5', '(Khung, xuong 1 mm moi luot)',
      ...[-1, -2].flatMap(z => [`G1 Z${z} F120`, 'G1 X70 F400', 'G3 X80 Y10 I0 J10', 'G1 Y40', 'G3 X70 Y50 I-10 J0', 'G1 X10', 'G3 X0 Y40 I0 J-10', 'G1 Y10', 'G3 X10 Y0 I10 J0']),
      'G0 Z5', '(Vong tron giua khung)', 'G0 X25 Y25', 'G1 Z-1.5 F120', 'G2 X25 I15 J0 F400', 'G0 Z5', 'G53 G0 Z-1', 'M30']) },
    { ten: 'Khoan 6 lỗ, có dừng chờ', mo: 'G91, G4, M0', t: nl(['(6 lo, 3 cot x 2 hang, cach nhau 25)', 'G21 G90 G54', 'G53 G0 Z-1', 'M3 (bat spindle)', 'G0 X15 Y12.5', 'G0 Z5',
      ...[0, 1, 2, 3, 4, 5].flatMap(k => ['G91 G1 Z-9 F100', 'G4 P0.3', 'G0 Z9', ...(k === 2 ? ['G0 Y25', '(Dung lai de lau phoi, bam Chay tiep)', 'M0'] : k === 5 ? [] : [`G0 X${k < 2 ? 25 : -25}`])]),
      'G90', 'G53 G0 Z-1', 'M30']) },
    { ten: 'Hốc tròn đi xoắn xuống', mo: 'G3 có Z, G92, G20', t: nl(['(Hoc tron D40, sau 3 mm, dao D6)', 'G21 G90 G54', 'G53 G0 Z-1', 'M3 (bat spindle)', 'G0 X40 Y30', 'G92 X0 Y0 (tam hoc la 0,0)', 'G0 Z2', 'G0 X5', 'G1 Z0 F150',
      ...[-1, -2, -3].map(z => `G3 X5 Y0 Z${z} I-5 J0 F250`), '(Mo rong bang nua vong tron)', 'G3 X-8 Y0 R6.5 F350', 'G3 X11 Y0 R9.5', 'G3 X-14 Y0 R12.5', 'G3 X17 Y0 R15.5', 'G3 X17 Y0 I-17 J0',
      'G20 (doi sang inch)', 'G0 Z0.2', 'G21', 'G92.1', 'G53 G0 Z-1', 'M30']) },
    { ten: 'Ví dụ có lỗi', mo: 'để xem trang báo lỗi', loi: true, t: nl(['(Chuong trinh nay sai co chu y)', 'G21 G90 G54', 'G53 G0 Z-1', 'M3 (bat spindle)', 'G0 X20 Y20', 'G0 Z2', 'G1 Z-2 F200', 'G1 X250 (qua hanh trinh X)', 'G1 X20', 'G1 Z-25 (qua hanh trinh Z)', 'G0 Z5', 'G41 D1 (GRBL khong co lenh nay)', 'G18 (co trong GRBL, trang chua mo phong)', 'G2 X40 Y20 I3 J0 (cung sai ban kinh)', 'M6 T2', 'M30']) }
  ];
  if (typeof module !== 'undefined') module.exports = S; else g.CHUONG_TRINH = S;
})(typeof window !== 'undefined' ? window : globalThis);
