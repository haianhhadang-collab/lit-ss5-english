// English & Adventures 4 · vat-cu.js (chép từ Season 3, đã bỏ ảnh Season 3)
// Món mang từ Season 1, 2 giữ hình cũ; trong ô đồ chúng nằm trên một mảnh giấy ngà để phân biệt với đồ của mùa này.
// Nạp SAU vatpham-hinhanh.js. Season 4 kê rõ món cũ ở CAU_HINH.vat_cu; không kê thì như Season 3: món không có hình riêng (CAU_HINH.hinh_vat) là món cũ.
"use strict";
(function () {
  var goc = CTP.hinhVat;
  if (!goc) return;
  var dsCu = CTP.CAU_HINH && CTP.CAU_HINH.vat_cu;
  function laCu(ma) { return dsCu ? dsCu.indexOf(ma) >= 0 : !CTP.coHinhRieng(ma); }
  CTP.laVatCu = laCu;
  CTP.hinhVat = function (d, ma) {
    var h = goc(d, ma);
    return h && laCu(ma) ? '<span class="giay-cu"></span><span class="hinh-cu">' + h + "</span>" : h;
  };
  // Season 4: bỏ hai bảng ảnh Season 3 (theoIcon, chiTrongCanh trỏ vào img/s3-vat). Icon điểm chạm của mùa này do js/icon-s4.js lo,
  // theo bảng biểu tượng → ảnh trong js/icon-s4-bang.js.
})();
