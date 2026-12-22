// Journey of the Dreams · main.js
// Khởi động: đọc data/danh-sach.json (danh sách chuẩn) rồi nạp từng truyện trong đó, mở màn chính. Nối nút quay lại, tạm dừng của vỏ Android.
"use strict";
(function () {
  var M = CTP.main = {};
  var ds = [], bo = {};
  CTP.dev = false;

  M.danhSach = function () { return ds.filter(function (m) { return CTP.dev || CTP.tester() || !m.an; }); };
  M.truyen = function (ma) { return bo[ma] || null; };

  M.choiMoi = function (ma) {
    var d = bo[ma]; if (!d) return;
    if (!CTP.hoSo().da_huong_dan) { CTP.ui.huongDan(function () { M.choiMoi(ma); }); return; }
    CTP.store.del("luu." + ma);
    CTP.dangChoi = "choi";
    var xuyen = CTP.xuyen();
    if (CTP.tester()) xuyen.nho_tat_ca = true;          // kiểm thử: coi như đã chơi kỹ mọi truyện cũ (vật thật)
    var kq = CTP.L.batDau(d, xuyen, { bac: CTP.hoSo().cai_dat.bac || d.bac || "de" });
    if (CTP.tester()) CTP.L.moiVat(d, kq.st);
    var hs = CTP.hoSo(); hs.cuoi = ma; CTP.luuHoSo();
    CTP.choi.bat(d, kq.st, kq.ev);
  };
  M.choiTiep = function (ma) {
    var d = bo[ma], luu = CTP.store.get("luu." + ma, null);
    if (!d) { CTP.ui.manChinh(); return; }
    if (!luu || !luu.st || luu.st.ma !== ma) { M.choiMoi(ma); return; }
    CTP.dangChoi = "choi";
    CTP.choi.bat(d, luu.st, null);
  };

  function batDau() {
    var cd = CTP.hoSo().cai_dat;
    CTP.audio.dat({ nhac: cd.nhac, hieu_ung: cd.hieu_ung, giong: cd.giong });
    var man = document.getElementById("man");
    man.innerHTML = '<div class="loi-nap">' + CTP.esc(CTP.ui.tt("Đang mở truyện…", "Opening the stories…")) + '</div>';
    CTP.loadJSON("img/nv/khung.json", function (k) { CTP.khungNV = k; }, function () {});   // D56: khung hình chân dung
    CTP.audio.napThuAm();
    if (CTP.audio.napGiongNV) CTP.audio.napGiongNV();   // 6/12: giọng máy nam/nữ theo người nói
    CTP.audio.napTep();                                                                      // 3/12: nhạc nền, hiệu ứng bằng tệp
    CTP.hu.nap();                                                                            // 30/11: hiệu ứng động của tranh nền                                                                    // D57: danh sách thoại đã thu âm
    CTP.loadJSON("data/danh-sach.json", function (dsach) {
      // danh-sach.json là nguồn chuẩn duy nhất: chỉ nạp truyện ghi ở đây (không dò thêm truyen-N.json)
      ds = (dsach.truyen || []).slice();
      var con = ds.length;
      if (!con) { CTP.ui.manChinh(); return; }
      ds.forEach(function (m) {
        CTP.loadJSON(m.tep, function (d) { bo[m.ma] = apDanhSach(d, m); if (--con === 0) xong(); },
          function (loi) { console.error(loi); if (--con === 0) xong(); });
      });
    }, function (loi) {
      man.innerHTML = '<div class="loi-nap">' + CTP.esc(CTP.ui.tt("Không đọc được dữ liệu truyện.", "Could not load the stories.")) + '<br><small>' + CTP.esc(loi) +
        '</small><br><small>' + CTP.ui.tt("Chạy bằng <b>node serve.js</b> rồi mở http://localhost:5231", "Run <b>node serve.js</b>, then open http://localhost:5231") + '</small></div>';
    });
  }

  // Bìa ở lưới chọn truyện: "bia" của danh sách là tranh thật; để trống thì bỏ "anh" để engine vẽ bìa tạm theo lop
  function apDanhSach(d, m) {
    if (m.bia !== undefined) {
      var b = {};
      for (var k in (d.bia || {})) b[k] = d.bia[k];
      if (m.bia) b.anh = m.bia; else delete b.anh;
      d.bia = b;
    }
    if (m.phan !== undefined) d.phan = m.phan;
    return d;
  }
  // bỏ mục không nạp được; xếp theo "thu_tu" của danh sách (thiếu thì theo số truyện, truyện thử đứng cuối)
  function xong() {
    ds = ds.filter(function (m) { return bo[m.ma]; });
    function thuTu(m) { return m.thu_tu !== undefined ? m.thu_tu : (bo[m.ma].so >= 1 ? bo[m.ma].so : 99); }
    ds.sort(function (a, b) { return thuTu(a) - thuTu(b); });
    doiEmojiCu();
    ds.forEach(function (m) { goc[m.ma] = JSON.stringify(bo[m.ma]); });
    M.apTen();
    CTP.ui.manChinh();
  }

  // ---------- 4/12: Góc Ba mẹ — đặt lại tên ba nhân vật (tên ở nhà, tên thật) ----------
  // Dữ liệu truyện gốc giữ dạng chuỗi (goc); mỗi lần đổi tên dựng lại bo từ goc rồi thay tên trong mọi chuỗi "vi", "en", "goi_y".
  // Tiếng Anh dùng tên bỏ dấu (Ngọc Hà → Ngoc Ha). Câu tiếng Anh có tên mới bỏ mã băm thu âm (h) để đọc bằng giọng máy.
  var goc = {};
  CTP.TEN_NV_GOC = {
    bong: { nha: "Bông", that: "Ngọc Hà" },
    bich: { nha: "Bịch", that: "Hải Đăng" },
    han: { nha: "Hân", that: "Hân" }
  };
  // "Bông" còn là chữ thường trong câu: bông hoa, bông lúa, bông tuyết ("Bông trắng mềm…"), không phải tên
  var KHONG_PHAI_TEN = { "Bông": "(?:hoa|lúa|tuyết|gòn|trắng mềm|xốp)" };
  CTP.boDau = function (s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D"); };
  CTP.tenNV = function () {
    var cd = CTP.hoSo().cai_dat || {}, dat = cd.ten_nv || {}, o = {};
    for (var id in CTP.TEN_NV_GOC) {
      var g = CTP.TEN_NV_GOC[id], x = dat[id] || {};
      o[id] = { nha: (x.nha || "").trim() || g.nha, that: (x.that || "").trim() || g.that };
    }
    return o;
  };
  function regTen(ten, sau) {
    var e = ten.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(^|[^\\p{L}\\p{N}])" + e + "(?![\\p{L}\\p{N}])" + (sau ? "(?! " + sau + ")" : ""), "gu");
  }
  function boThay(moi, en) {
    // mọi tên gốc (tên dài trước) đổi sang dấu tạm, rồi dấu tạm sang tên mới
    var cap = [];
    for (var id in CTP.TEN_NV_GOC) {
      var g = CTP.TEN_NV_GOC[id], m = moi[id];
      cap.push([g.that, m.that]); cap.push([g.nha, m.nha]);
    }
    cap.sort(function (a, b) { return b[0].length - a[0].length; });
    return cap.map(function (c, i) {
      var tu = en ? CTP.boDau(c[0]) : c[0], den = en ? CTP.boDau(c[1]) : c[1];
      return { re: regTen(tu, en ? "" : KHONG_PHAI_TEN[tu]), dau: "\u0001" + i + "\u0002", den: den, giu: tu === den };
    });
  }
  function thay(s, bo2) {
    var t = s;
    bo2.forEach(function (b) { if (!b.giu) t = t.replace(b.re, function (_, truoc) { return truoc + b.dau; }); });
    bo2.forEach(function (b) { if (!b.giu) t = t.split(b.dau).join(b.den); });
    return t;
  }
  function doiTen(o, vi, en) {
    if (Array.isArray(o)) { o.forEach(function (x) { doiTen(x, vi, en); }); return; }
    if (!o || typeof o !== "object") return;
    for (var k in o) {
      var v = o[k];
      if (typeof v === "string") {
        if (k === "vi" || k === "goi_y") o[k] = thay(v, vi);
        else if (k === "en") { var n = thay(v, en); if (n !== v) { o[k] = n; if (o.h) delete o.h; } }
      } else if (v && typeof v === "object") doiTen(v, vi, en);
    }
  }
  M.apTen = function () {
    var moi = CTP.tenNV(), khac = false;
    for (var id in moi) if (moi[id].nha !== CTP.TEN_NV_GOC[id].nha || moi[id].that !== CTP.TEN_NV_GOC[id].that) khac = true;
    var vi = boThay(moi, false), en = boThay(moi, true);
    for (var ma in goc) {
      var d = JSON.parse(goc[ma]);
      if (khac) doiTen(d, vi, en);
      bo[ma] = d;
    }
  };

  // D55: emoji mới hơn Unicode 10 có thể hiện thành ô trống trên Android cũ. Thử vẽ từng emoji trong bảng CTP.EMOJI_CU;
  // emoji nào máy không vẽ được (trống, hoặc giống hệt ô vuông của ký tự không tồn tại) thì đổi sang emoji cũ trong dữ liệu.
  function doiEmojiCu() {
    var bang = CTP.EMOJI_CU;
    if (!bang) return;
    var cv = document.createElement("canvas"); cv.width = cv.height = 28;
    var g = cv.getContext("2d");
    if (!g) return;
    g.textBaseline = "top";
    g.font = "24px 'Segoe UI Emoji','Noto Color Emoji','Apple Color Emoji',sans-serif";
    function hinh(ch) {
      g.clearRect(0, 0, 28, 28); g.fillText(ch, 0, 0);
      var d = g.getImageData(0, 0, 28, 28).data, out = [], co = 0;
      for (var i = 3; i < d.length; i += 4) { var x = d[i] > 40 ? 1 : 0; out.push(x); co += x; }
      return { s: out.join(""), co: co };
    }
    var tofu = hinh(String.fromCharCode(0xDBFF, 0xDFFD)).s;      // U+10FFFD: ký tự không có hình
    var hong = [];
    for (var ch in bang) {
      if (CTP.coAnhEmoji && CTP.coAnhEmoji(ch)) continue; // ảnh PNG không cần đổi mã Unicode trong dữ liệu
      var h = hinh(ch);
      if (h.co === 0 || h.s === tofu) hong.push(ch);
    }
    CTP.emojiDaDoi = hong;
    if (!hong.length) return;
    ds.forEach(function (m) {
      var s = JSON.stringify(bo[m.ma]);
      hong.forEach(function (c) { s = s.split(c).join(bang[c]); });
      bo[m.ma] = JSON.parse(s);
    });
  }

  // Nút quay lại của Android: đóng lớp phủ trên cùng; đang chơi thì mở bảng tạm dừng; ở màn chính thì để app thoát
  window.__back = function () {
    if (CTP.ui.coPhu()) { CTP.ui.dongTren(); return true; }
    if (CTP.dangChoi === "choi") { CTP.choi.menuDung(); return true; }
    if (document.querySelector(".man-tim, .sanh")) { CTP.ui.manChinh(); return true; }
    return false;
  };
  window.__pause = function () { if (CTP.dangChoi === "choi") CTP.choi.luu(); CTP.audio.dung(); };
  window.addEventListener("pagehide", function () { if (CTP.dangChoi === "choi") CTP.choi.luu(); });
  window.addEventListener("error", function (e) { console.error("Lỗi JS:", e.message, e.filename, e.lineno); });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", batDau);
  else batDau();
})();
