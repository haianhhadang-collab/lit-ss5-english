// E/CA LIT Season 5 · cau-hinh.js (chép từ Season 4, sửa phần riêng: tên, khóa lưu, nền mở đầu, các phần)
// Phần riêng của Season 4 (Vương Quốc Trên Lề): tên, phiên bản, khóa lưu, logo, ghi công, các trang của lưới chọn chương, hình vật phẩm và phép thuật.
// Nạp TRƯỚC core.js. Tệp nằm trong danh sách "rieng" của tools/ghi-de.json nên lệnh đồng bộ engine không chép đè.
// Cú pháp chạy được trên Chrome 83 như mọi tệp engine.
"use strict";
var CTP = window.CTP = window.CTP || {};

CTP.CAU_HINH = {
  ten: "English&Adventures: Is Anybody There?",
  ten_ngan: "Is Anybody There?",
  phu_de: { vi: "Ai ở đó không?", en: "" },
  ten_trung: "",   // tên Season 4 bản tiếng Trung (người dùng chọn 10/12)
  ghi_cong: "For B&B",
  phien_ban: "1.3.1",
  // Season 1 dùng "ctp.", Season 2 "ctp2.", Season 3 "ctp3.", Season 4 "ctp4.". Không đổi chuỗi này sau khi phát hành, kẻo mất bản lưu.
  khoa_luu: "ecalit5.",
  // Nền màn mở đầu. Không khai thì engine lấy bìa của chương đang chơi.
  nen_mo_dau: { anh: "img/canh/s5-0-s2.webp", troi: ["#e8c88a", "#7a5a3a"] },
  nv_chinh: ["leo"],
  phan: [
    { id: 1, ten: { vi: "Mở đầu, màn 1 tới màn 6", en: "Prologue, chapters 1 to 6" }, so: [0, 1, 2, 3, 4, 5, 6] },
    { id: 2, ten: { vi: "Màn 7 tới màn 11, lời kết", en: "Chapters 7 to 11, epilogue" }, so: [7, 8, 9, 10, 11, 12] }
  ],
  // Xếp khay trang phép thuật sát góc trái, khay vật phẩm ngay bên cạnh, cùng nằm ở đáy màn. Thiếu chỗ thì khay vật phẩm hẹp lại và cuộn bằng mũi tên.
  // Người chơi đã tự kéo một trong hai khay đi chỗ khác thì giữ nguyên ý người chơi.
  xepKhay: function (phep, tui, trong, cum, choi) {
    var cd = CTP.hoSo().cai_dat.khay || {}, c = choi.getBoundingClientRect();
    if ((cd.tui && cd.tui.x !== undefined) || (cd.phep && cd.phep.x !== undefined) || !tui || !phep || !c.width) return;
    if (/dang-keo-khay/.test(tui.className + phep.className)) return;
    var u = cum.getBoundingClientRect(), duoi = u.top > c.top + c.height / 2, giua = u.left + u.width / 2 < c.left + c.width / 2;
    var trai = duoi && giua ? u.right - c.left + 8 : 4, phai = duoi && !giua ? u.left - c.left - 8 : c.width - 4, r;
    function dat(k, x) { k.style.left = x + "px"; k.style.top = (c.height - k.offsetHeight / 2 - 4) + "px"; }
    if (phep.offsetWidth) { dat(phep, trai + phep.offsetWidth / 2); trai += phep.offsetWidth + 8; }
    if (!tui.offsetWidth) return;
    for (var i = 0; i < 3; i++) {                  // lần đầu thu hẹp, lần sau trừ thêm bề ngang hai mũi tên vừa hiện
      r = tui.offsetWidth - (phai - trai);
      if (r <= 0) break;
      trong.style.maxWidth = Math.max(60, trong.offsetWidth - r) + "px";
      if (tui._kep) tui._kep();
    }
    r = tui.offsetWidth / 2;
    dat(tui, Math.max(trai + r, Math.min(phai - r, c.width / 2)));
  },
  // Câu chỉ chỗ kéo vật phẩm: bản tiếng Việt gọi tên tiếng Việt, kèm tên tiếng Anh để bé quen từ. Tên tiếng Anh đã có mạo từ hoặc tên chủ thì không thêm "the".
  cauThuVat: function (vp) {
    var en = vp.en.replace(/^(a|an|the) /i, "the ");
    if (!/^the /.test(en) && !/^([A-Z]\S* )*[A-Z]\S*['’]s |^half |^"/.test(en)) en = "the " + en;
    return { vi: "Kéo " + vp.vi + " (" + vp.en.replace(/^(a|an|the) /i, "") + ") vào đây thử xem.", en: "Try " + en + " here." };
  },
  thay_co_x: true,    // chơi lại một chương: lựa chọn mới thay lựa chọn cũ, chương sau chỉ nhắc lần chơi gần nhất
  deChan: 0.2,        // khay được che tối đa 20% thân nhân vật (phần bàn chân)
  // Nhân vật nào chạm vào thì truyện đi tiếp: engine vẽ chùm sáng trên đầu. Nhân vật chỉ nói chuyện cho vui thì không có dấu.
  dauNhanVat: function (L, data, st, h) {
    var d = h.d, k, d2 = {};
    if (d.can_vat && !h.da_dung) return [].concat(d.can_vat).some(function (ma) { return st.tui[ma] > 0; });
    if (d.thu_thach) return !h.tt_xong;
    if (h.lan && d.mot_lan) return false;
    for (k in d) d2[k] = d[k];
    d2.mot_lan = false;
    return L.conViec(data, st, { d: d2, lan: 1, da_dung: true, tt_xong: true });
  },
  // Logo: biểu tượng vẽ (ảnh "logo" trong bộ icon Season 4, nền trong, không chữ; chưa có thì ẩn) và phần chữ dựng bằng HTML/CSS (css/season3.css, dùng lại khung chữ Season 3)
  veLogo: function (logo, U) {
    var el = CTP.el, esc = CTP.esc;
    logo.className += " logo-s3";
    logo.setAttribute("aria-label", CTP.CAU_HINH.ten);
    var bt = el("img", "s3-bieu-tuong");
    bt.alt = ""; bt.setAttribute("aria-hidden", "true");
    bt.onerror = function () { bt.style.display = "none"; };
    bt.src = (CTP.ICON_S4 && CTP.ICON_S4.ui && CTP.ICON_S4.ui.logo) || "img/s4-ui/logo.png";   // biểu tượng logo vẽ trong bộ icon Season 4
    logo.appendChild(bt);
    logo.appendChild(el("div", "s3-tren", esc("English&Adventures:")));
    logo.appendChild(el("div", "s3-duoi", " " + esc(CTP.CAU_HINH.ten_ngan || "Is Anybody There?")));
    var pd = U.tt(CTP.CAU_HINH.phu_de.vi, CTP.CAU_HINH.phu_de.en);
    if (pd) logo.appendChild(el("span", "chu-logo3", esc(pd)));
  }
};

// Hình riêng của Season 4, 256 px nền trong (www/img/s4-vat|s4-phep|s4-ui/<id>.png). Bảng lấy từ js/icon-s4-bang.js do tools/icon-s4.py sinh,
// chỉ gồm icon đã có ảnh; icon chưa vẽ thì engine dùng biểu tượng tạm. Danh sách đầy đủ và lời vẽ: kich-ban/s4-icon.json.
// Sổ Phép Thuật, Từ Điển, chiếc còi mang từ mùa trước KHÔNG có trong bảng: giữ hình cũ.
(function (C) {
  var B = CTP.ICON_S4 || {};
  C.hinh_vat = B.vat || {};
  C.hinh_phep = B.phep || {};
  C.vat_cu = ["BOOK", "DICTIONARY", "WHISTLE"];   // món mang từ mùa trước: ô giấy ngà, hình cũ (js/vat-cu.js)
})(CTP.CAU_HINH);
