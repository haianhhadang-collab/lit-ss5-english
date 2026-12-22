// Journey of the Dreams · maica.js: báo sự kiện cho robot Mai Ca khi game chạy trong app "Bạn Robot".
// App robot gắn cầu nối window.MaiCa.suKien(loại, từ). Chạy riêng (web, APK riêng) không có cầu nối thì tệp này không làm gì.
// Loại sự kiện (cùng bộ với các game trước, app robot đã hiểu): bat_dau, dung (kèm từ), sai (kèm từ), thang,
// nhat (nhặt mảnh chữ: robot chỉ đổi mắt), buoc (dùng phép, qua một chặng truyện: khen ngắn nếu rảnh),
// hoat_dong (bé đang chạm, nhặt đồ: để Mai Ca khỏi rủ "chơi tiếp nào").
"use strict";
(function () {
  if (!window.CTP || !CTP.bus) return;
  function maiCa(k, tu) { try { if (window.MaiCa && window.MaiCa.suKien) window.MaiCa.suKien(k, tu || ""); } catch (e) { } }
  function thoTu(d) { return d && d.tu ? String(d.tu).toLowerCase() : ""; }
  var lanCuoi = {};
  function thua(k, ms) { var b = Date.now(); if (lanCuoi[k] && b - lanCuoi[k] < ms) return; lanCuoi[k] = b; maiCa(k); }

  CTP.bus.on("bat_dau", function () { maiCa("bat_dau"); });
  CTP.bus.on("tu_dung", function (d) {                     // ghép xong và chọn đúng nghĩa
    var w = CTP.data && CTP.data.tu[d.tu];
    maiCa("dung", w ? w.en.toLowerCase() : thoTu(d));
  });
  CTP.bus.on("sai", function (d) { maiCa("sai", thoTu(d)); });     // ghép sai thứ tự, chọn sai nghĩa, phép chưa hợp
  CTP.bus.on("phep", function () { maiCa("buoc"); });
  CTP.bus.on("xong_nut", function () { thua("buoc", 6000); });
  CTP.bus.on("ket", function () { maiCa("thang"); });
  CTP.bus.on("nhat_manh", function () { thua("nhat", 1200); });
  CTP.bus.on("cham", function () { thua("hoat_dong", 4000); });
  CTP.bus.on("nhan_vat", function () { thua("hoat_dong", 4000); });
})();
