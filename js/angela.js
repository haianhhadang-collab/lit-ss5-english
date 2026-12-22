// E/CA LIT · angela.js
// Angela, người dẫn của LIT Education: cảnh mở đầu (lần đầu vào game, và khi bấm Hướng dẫn) và cảnh tạm biệt sau kết chương cuối.
// Lời và mã giọng ở js/angela-loi.js (sinh từ nguon/angela.json). Tệp này chỉ bọc thêm quanh CTP.ui, không sửa mã game gốc.
// Bản chung cho S1 Trung, S2 Anh, S2 Trung (chung/angela.js); phần riêng từng bản nằm ở CTP.ANGELA_CH.
"use strict";
(function () {
  var U = CTP.ui, el = CTP.el, esc = CTP.esc, svg = CTP.svg, CH = CTP.ANGELA_CH || {}, ZH = !!CTP.ZH, CUOI = CH.cuoi || "truyen-10-11", WEB_LIT = "https://liteducation.vn/gioi-thieu/";
  var MUC = [["lit", "LIT là gì?", "About LIT"], ["truyen", "Câu chuyện", "The story"], ["choi", "Cách chơi", "How to play"], ["do", "Đồ vật", "Items"], ["tinh", "Mẹo", "Tips"], ["tieng", "Ngôn ngữ", "Languages"]].filter(function (m) { return !CH.muc || CH.muc.indexOf(m[0]) >= 0; });
  if (ZH && CTP.UI_ZH) { var CHU = CH.chu || {}; for (var c0 in CHU) CTP.UI_ZH[c0] = CHU[c0]; }
  // câu ngoại ngữ: bản Trung vẽ chữ Hán kèm pinyin
  function ngoai(x) { return ZH ? U.han(x.en, x.py, { mau: true }) : esc(x.en); }

  // ---------- Bảng minh họa phía trên lời nói ----------
  function o(hinh, chu, lop) { return "<div class='lit-o " + (lop || "") + "'>" + hinh + (chu ? "<b>" + esc(chu) + "</b>" : "") + "</div>"; }
  function bt(ten) { return "<i class='lit-bt'>" + svg(ten, 72) + "</i>"; }
  function nv(tep) { return "<img class='lit-nv' src='img/nv/" + tep + ".png' alt=''>"; }
  function vat(ma, truyen) { var d = CTP.main.truyen(truyen || "truyen-1"); return "<i class='lit-vat'>" + (d && d.vat_pham[ma] ? CTP.hinhVat(d, ma) : "") + "</i>"; }
  // Mùa nào muốn thay hình minh họa (Từ Điển, đèn gợi ý, Bông Bịch…) bằng tranh thật thì khai CH.hinh[mã] = [[ảnh, chữ Việt, chữ Anh], …];
  // ảnh nền trong suốt đứng thẳng trên nền sân khấu, không đóng khung ô trắng. Chuỗi không phải mảng thì in như chữ (vd "& LIT").
  function anhRieng(ds) { return ds.map(function (x) { return typeof x === "string" ? "<div class='lit-hieu nho'><b>" + esc(x) + "</b></div>" :
    o("<img class='lit-anh' src='" + esc(x[0]) + "' alt=''>", x[1] ? U.tt(x[1], x[2]) : ""); }).join(""); }
  var BANG = {
    ten: function () { return "<div class='lit-hieu'><b>E/CA LIT</b><small>LIT Education</small></div>"; },
    lit: function () { return [["L", "Learning", "Học tập"], ["I", "Interest", "Yêu thích"], ["T", "Technology", "Công nghệ"]].map(function (x) { return "<div class='lit-chu'><i>" + x[0] + "</i><b>" + x[1] + "</b><small>" + x[2] + "</small></div>"; }).join(""); },
    nv: function () { return (CH.nv || [["na", "Bông", "Bong"], ["minh", "Bịch", "Bich"], ["leo", "Leo", "Leo"]]).map(function (x) { return o(nv(x[0]), U.tt(x[1], x[2])); }).join(""); },
    manh: function () { return "<div class='lit-manh'>" + (CH.manh || "FIRE").split("").map(function (c) { return "<i>" + c + "</i>"; }).join("") + "</div>"; },
    so: function () { return o(bt("so"), CH.so ? U.tt(CH.so[0], CH.so[1]) : U.tt("Từ Điển", "Dictionary")); },
    phep: function () { return o(bt("phep"), U.tt("Trang phép thuật", "Magic page")); },
    tui: function () { return o(bt("tui"), U.tt("Túi đồ", "Bag")); },
    vat: function () { return o(vat("CANDLE"), U.tt("Dùng một lần", "One use")) + o(vat("UMBRELLA"), U.tt("Dụng cụ", "Tool")); },
    ky: function () { return o(vat("FEATHER"), U.tt("Kỷ vật", "Keepsake")) + o(vat("DROP"), U.tt("Kỷ vật", "Keepsake")); },
    den: function () { return o(bt("den"), U.tt("Gợi ý", "Hint")); },
    ket: function () { return o(bt("cup"), U.tt("Album kỷ niệm", "Memory Album")); },
    nn: function () { return "<div class='lit-nn'>" + ["song_ngu", "en", "vi"].map(function (x) { return "<b>" + esc(U.nhanThoai(x)) + "</b>"; }).join("") + "</div>" + o(bt("rang"), U.tt("Tùy chọn", "Options")); },
    bo: function () { return o(nv("na"), "") + o(nv("minh"), "") + "<div class='lit-hieu nho'><b>&amp; LIT</b></div>"; },
    bame: function () { return ""; },
    sao: function () { return "<div class='lit-sao'><i class='mat-troi'></i><i class='quy-dao'><i class='hanh-tinh'></i></i></div>"; }
  };

  // ---------- Sân khấu ----------
  // nhom: "mo" hoặc "ket"; tu: mã mục bắt đầu (chỉ cho "mo"); xong(): gọi khi hết hoặc bỏ qua
  function dien(nhom, tu, xong) {
    var ds = CTP.ANGELA[nhom], i = 0, dong, het = false, w = el("div", "lit-san lit-" + nhom);
    if (tu) for (var k = 0; k < ds.length; k++) if (ds[k].m === tu) { i = k; break; }
    var anh = el("img", "lit-angela"); anh.alt = "Angela";
    var bang = el("div", "lit-bang"), hop = el("div", "lit-hop"), muc = el("div", "lit-muc"), cot = el("div", "lit-cot");
    if (nhom === "mo") { cot.appendChild(muc); MUC.forEach(function (m) {
      var b = el("button", "", esc(U.tt(m[1], m[2]))); b.setAttribute("data-m", m[0]);
      b.onclick = function () { for (var j = 0; j < ds.length; j++) if (ds[j].m === m[0]) { i = j; break; } CTP.audio.sfx("trang"); hien(); };
      muc.appendChild(b);
    }); }
    cot.appendChild(bang); cot.appendChild(hop); w.appendChild(anh); w.appendChild(cot);
    var bo = el("button", "lit-bo", esc(U.tt("Bỏ qua ✕", "Skip ✕"))); bo.onclick = function () { CTP.audio.sfx("nut"); thoat(); }; w.appendChild(bo);
    ds.forEach(function (x) { var t = new Image(); t.src = "img/lit/angela-" + x.t + ".webp"; });   // nạp trước để đổi tư thế không chớp
    function thoat() { if (het) return; het = true; document.body.classList.remove("lit-dang"); CTP.audio.ngungDoc(); dong(); if (xong) xong(); }
    function doc() { if (CTP.nn().thoai !== "vi") CTP.audio.docThoai(ds[i], ds[i].en, "me"); }
    function hien() {
      var x = ds[i], th = CTP.nn().thoai, cuoi = i === ds.length - 1;
      anh.src = "img/lit/angela-" + x.t + ".webp";
      [].forEach.call(muc.children, function (b) { b.className = b.getAttribute("data-m") === x.m ? "dang" : ""; });
      bang.innerHTML = "<div class='lit-vua'>" + (CH.hinh && CH.hinh[x.b] ? anhRieng(CH.hinh[x.b]) : BANG[x.b] ? BANG[x.b]() : "") + "</div>"; var vua = bang.firstChild;
      if (x.b === "bame") {
        var a = el("a", "nut xanh-duong lit-web", esc(U.tt("Dành cho ba mẹ: tìm hiểu LIT Education", "For parents: about LIT Education")));
        a.href = WEB_LIT; a.target = "_blank"; a.rel = "noopener"; vua.appendChild(a);
      }
      hop.innerHTML = "";
      hop.appendChild(el("div", "lit-ten", "Angela <small>LIT Education</small>"));
      if (th !== "vi") hop.appendChild(el("div", "lit-en", ngoai(x)));
      if (th !== "en") hop.appendChild(el("div", "lit-vi" + (th === "vi" ? " to" : ""), esc(x.vi)));
      var n = el("div", "lit-nut");
      if (i > 0) n.appendChild(U.nut("◀", "nho", function () { i--; hien(); doc(); }));
      if (th !== "vi") n.appendChild(U.nut("<span class='emoji'>🔊</span>", "nho", doc));
      n.appendChild(U.nut(U.nhanThoai(th), "nho", function () { U.vongThoai(); hien(); if (CTP.nn().thoai === "vi") CTP.audio.ngungDoc(); }));
      n.appendChild(U.nut(esc(cuoi ? (nhom === "mo" ? U.tt("Chơi thôi!", "Let's play!") : U.tt("Tạm biệt chị!", "Goodbye!")) : U.tt("Tiếp ▶", "Next ▶")), "chinh", function () {
        if (cuoi) { thoat(); return; }
        i++; CTP.audio.sfx("trang"); hien(); doc();
      }));
      hop.appendChild(n);
      // lời dài trên màn thấp: bảng hình co theo chỗ còn lại; còn quá ít chỗ thì ẩn, nhường cho chữ
      var tyLe = Math.min(1, (bang.clientHeight - 20) / (vua.offsetHeight || 1));
      vua.style.transform = tyLe < 1 ? "scale(" + tyLe.toFixed(3) + ")" : ""; vua.style.display = tyLe < .62 && x.b !== "bame" ? "none" : "";
    }
    dong = U.phu(w, { trong: true, dong: thoat });
    w.parentNode.classList.add("lit-phu"); document.body.classList.add("lit-dang");
    hien(); doc();
  }

  function ghi(co) { CTP.hoSo()[co] = true; CTP.luuHoSo(); }
  U.angela = function (tu, sau) { dien("mo", tu, function () { ghi("lit_chao"); ghi("da_huong_dan"); if (sau) sau(); }); };
  U.angelaKet = function (sau) { ghi("lit_tam_biet"); dien("ket", null, sau); };
  // Bảng "Hướng dẫn" cũ nhường chỗ cho Angela; bỏ qua cũng tính là đã xem
  if (!CH.giu_huong_dan) U.huongDan = function (sau) { U.angela("choi", sau); };

  function moi(chu, fn) {
    var b = el("button", "lit-moi", "<img src='img/lit/angela-chao.webp' alt='Angela'><span>" + esc(chu) + "</span>");
    b.onclick = function () { CTP.audio.sfx("nut"); fn(); }; return b;
  }
  // Lần đầu: một tấm thiệp mời. Trình duyệt chỉ cho phát tiếng sau khi người chơi đã chạm, nên phải có cú chạm này trước câu đầu tiên.
  function thiep() {
    var h = el("div", "lit-thiep", "<img src='img/lit/angela-chao.webp' alt='Angela'>"), p = el("div", "lit-loi"), dong;
    p.appendChild(el("div", "lit-en", CH.thiep ? ngoai(CH.thiep) : "Hello! I'm Angela."));
    p.appendChild(el("div", "lit-vi", CH.thiep ? esc(CH.thiep.vi) : "Chào các bạn! Chị là Angela."));
    p.appendChild(U.nut(esc(U.tt("Gặp chị Angela ▶", "Meet Angela ▶")), "chinh", function () { CTP.audio.sfx("nut"); dong(); U.angela(); }));
    p.appendChild(U.nut(esc(U.tt("Vào game luôn", "Go to the game")), "nho", function () { CTP.audio.sfx("nut"); ghi("lit_chao"); dong(); }));
    h.appendChild(p);
    dong = U.phu(h, { dong: function () { ghi("lit_chao"); dong(); } });
  }
  function daXong() { return Object.keys(CTP.hoSo().ket[CUOI] || {}).length > 0; }
  // Chơi xong chương cuối, về tới màn nào trước thì Angela ra tạm biệt ở màn đó, một lần
  function boc(ten) {
    var cu = U[ten];
    U[ten] = function () {
      var kq = cu.apply(this, arguments);
      if (daXong() && !CTP.hoSo().lit_tam_biet) U.angelaKet();
      return kq;
    };
  }
  boc("sanh"); boc("chonTruyen");
  var manCu = U.manChinh;
  U.manChinh = function () {
    manCu.apply(this, arguments);
    var m = document.querySelector(".mo-dau"), hs = CTP.hoSo();
    if (m) m.appendChild(moi(daXong() ? U.tt("Chào bạn, nhà thám hiểm!", "Welcome back, explorer!") : U.tt("Nhấn vào đoạn hội thoại này để chị hướng dẫn nhé", "Tap this speech bubble, and I'll show you how to play!"), function () { if (daXong()) U.angelaKet(); else U.angela(); }));
    if (daXong() && !hs.lit_tam_biet) U.angelaKet(); else if (!hs.lit_chao && !daXong()) thiep();
  };
})();
