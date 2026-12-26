// SỐ LIỆU CỦA MÁY. Muốn đổi hành trình, tốc độ, gốc phôi thì sửa ở đây rồi tải lại trang.
// Đơn vị mm và mm/phút. Toạ độ máy theo cách của GRBL: đầu + của mỗi trục là 0, còn lại là số âm.
(function (g) {
  const C = {
    // Hành trình cơ khí, đo trong CAD
    hanhTrinh: [300.278, 299.5, 82.0],
    // Khoảng chạy giữa hai công tắc hành trình khi công tắc ở vị trí ngoài cùng, đo trong CAD
    giuaCongTac: [297.3, 297.3, 79.41],
    // Từ vị trí vẽ trong CAD tới đầu + của trục: X sang phải, Y ra sau, Z lên trên
    cadToiDauCong: [166.961, 23.8, 37.768],
    // Mũi dao cao hơn mặt bàn bao nhiêu ở vị trí vẽ trong CAD
    daoTrenBanCad: 56.906,
    // Mũi dao trong hệ toạ độ CAD (x phải, y lên, z ra trước) ở vị trí vẽ
    muiDaoCad: [-86.914, 66.916, -120.7],
    buocVitMe: 4,                        // SFU1204, mm mỗi vòng
    // Tốc độ còn đủ lực, ƯỚC LƯỢNG cho X, Y. Z lấy bằng X, Y: GIẢ ĐỊNH
    tocDoToiDa: [1330, 1330, 1330],
    // Giới hạn mềm GRBL $130, $131, $132 dự kiến. GIẢ ĐỊNH, chốt khi cài đặt máy. Phải nhỏ hơn hành trình
    gioiHanMem: [295, 295, 77],
    // Về gốc: giá trị mặc định của GRBL 1.1 ($25 và $27, grbl/defaults.h). Máy thật chốt khi cài đặt
    veGoc: { tocDo: 500, luiRa: 1, tuaNhanh: 10 },
    chayTay: { tocDo: 1000 },            // GIẢ ĐỊNH
    // Gốc phôi G54 lúc mở trang, toạ độ máy. GIẢ ĐỊNH: góc trái trước của phôi, mặt phôi cao 29 mm trên bàn (tấm lót 9 mm, phôi 20 mm)
    gocPhoi: [-220, -230, -65.674],
    spindleVong: 60                      // vòng/phút, chỉ để nhìn thấy dao quay. GIẢ ĐỊNH
  };
  C.chamBan = -(C.cadToiDauCong[2] + C.daoTrenBanCad);   // Z máy khi mũi dao chạm mặt bàn
  if (typeof module !== 'undefined') module.exports = C; else g.CAU_HINH = C;
})(typeof window !== 'undefined' ? window : globalThis);
