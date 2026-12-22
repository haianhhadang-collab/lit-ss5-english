// English & Adventures 4 · am-thanh-s4.js (10/12/2026)
// Phần âm thanh riêng của Season 4, nạp SAU audio.js và nhac-s4.js, TRƯỚC main.js. Không sửa audio.js (engine dùng chung).
//  1. Thoại, lời kể đã đọc sẵn (tools/giong-thoai-s4.py, edge-tts, mỗi nhân vật một giọng) dạng Opus:
//     voice/thoai/<mã truyện>/<g>.ogg, voice/thoai/ds.json {g: h}. Chỉ phát khi h khớp chữ hiện tại; không khớp hay thiếu tệp thì đọc giọng máy như cũ.
//  2. Hạ nhạc nền khi đang đọc (thoại, lời kể, từ vựng) rồi trả lại êm khi đọc xong, để giọng nghe rõ trên loa điện thoại.
//  3. Mỗi lần mở khung thoại có một tiếng "bụp" giấy rất nhỏ (đã có sẵn: "nut"), không thêm gì ở đây.
// Cú pháp chạy được trên Chrome 83 (không ?., ??).
"use strict";
(function () {
  var A = window.CTP && CTP.audio;
  if (!A || !A.dat) return;
  var goc = { dat: A.dat, doc: A.doc, docVi: A.docVi, ngung: A.ngungDoc, dung: A.dung, tiep: A.tiep };
  var DUOI = "ogg", HA_NHAC = 0.4, GIU_TOI_DA = 40;

  // ---------- Âm lượng người dùng đặt, hệ số hạ nhạc ----------
  var vol = { nhac: 0.5, giong: 1 }, heSo = 1, hsDich = 1, henHs = null, henTra = null;
  A.dat = function (o) {
    o = o || {};
    var o2 = {}, k;
    for (k in o) o2[k] = o[k];
    if (o.nhac !== undefined) { vol.nhac = CTP.clamp(Number(o.nhac) || 0, 0, 1); o2.nhac = vol.nhac * heSo; }
    if (o.giong !== undefined) { vol.giong = CTP.clamp(Number(o.giong) || 0, 0, 1); if (dang) { try { dang.volume = vol.giong; } catch (e) { } } }
    goc.dat(o2);
  };
  // Đổi dần hệ số nhạc (mỗi 40 ms một nấc) tới đích trong khoảng ms
  function doiHeSo(dich, ms) {
    hsDich = dich;
    if (henHs) { clearInterval(henHs); henHs = null; }
    var tu = heSo, t0 = Date.now();
    henHs = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / ms);
      heSo = tu + (dich - tu) * k;
      goc.dat({ nhac: vol.nhac * heSo });
      if (k >= 1) { clearInterval(henHs); henHs = null; }
    }, 40);
  }
  function haNhac() { if (henTra) { clearTimeout(henTra); henTra = null; } if (hsDich !== HA_NHAC) doiHeSo(HA_NHAC, 250); }
  // trả nhạc sau một nhịp ngắn: người chơi chạm sang câu kế tiếp ngay thì nhạc không nhấp nhô
  function traNhac(cho) {
    if (henTra) clearTimeout(henTra);
    henTra = setTimeout(function () { henTra = null; if (!dang) doiHeSo(1, 700); }, cho === undefined ? 450 : cho);
  }

  // ---------- Thoại đọc sẵn ----------
  var dsThu = {}, bo = {}, thuTu = [], dang = null, luot = 0, tamDung = false;
  A.napThuAm = function () { CTP.loadJSON("voice/thoai/ds.json", function (d) { dsThu = d || {}; }, function () { }); };
  A.coThuAm = function (dong) { return !!(dong && dong.g && dsThu[dong.g] && dsThu[dong.g] === dong.h); };
  function tepCua(g) {
    var a = bo[g];
    if (a) return a;
    a = new Audio("voice/thoai/" + g.split("_")[0] + "/" + g + "." + DUOI);
    a.preload = "auto";
    bo[g] = a; thuTu.push(g);
    while (thuTu.length > GIU_TOI_DA) { var cu = thuTu.shift(); if (bo[cu] && bo[cu] !== dang) delete bo[cu]; }
    return a;
  }
  function dungRieng() {
    if (dang) { var a = dang; dang = null; try { a.pause(); } catch (e) { } }
  }
  A.docThoai = function (dong, text, ai) {
    ai = ai || (dong && dong.ai);
    if (!A.coThuAm(dong)) { A.doc(text, ai); return; }
    if (vol.giong <= 0 || tamDung) return;
    dungRieng(); goc.ngung();
    var l = ++luot, g = dong.g, a = tepCua(g), hong = false;
    function loi() {
      if (hong) return; hong = true;
      delete dsThu[g]; delete bo[g];
      if (dang === a) dang = null;
      if (l === luot) A.doc(text, ai); else traNhac();
    }
    a.onerror = loi;
    a.onended = function () { if (dang === a) { dang = null; traNhac(); } };
    try {
      a.volume = vol.giong; a.currentTime = 0; dang = a; haNhac();
      var p = a.play();
      if (p && p.then) p.then(null, function (e) { if (e && e.name === "NotAllowedError") { if (dang === a) dang = null; traNhac(0); } else loi(); });
    } catch (e) { loi(); }
  };
  // Từ vựng, giọng máy: hạ nhạc một lúc ngắn theo độ dài chữ
  A.doc = function (text, ai) {
    dungRieng();
    if (text && vol.giong > 0 && !tamDung) { haNhac(); traNhac(Math.min(6000, 900 + String(text).length * 70)); }
    goc.doc(text, ai);
  };
  A.docVi = function (text) {
    dungRieng();
    if (text && vol.giong > 0 && !tamDung) { haNhac(); traNhac(Math.min(6000, 900 + String(text).length * 60)); }
    goc.docVi(text);
  };
  A.ngungDoc = function () { dungRieng(); goc.ngung(); traNhac(); };
  A.dung = function () { tamDung = true; dungRieng(); goc.dung(); };
  A.tiep = function () { tamDung = false; goc.tiep(); traNhac(0); };
  A.dangDocThoai = function () { return !!dang; };   // để kiểm thử
  A.heSoNhac = function () { return heSo; };          // để kiểm thử
})();
