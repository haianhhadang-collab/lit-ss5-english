// Journey of the Dreams · manhinh.js
// Các màn ngoài trận theo bộ giao diện "bảng đá tím than": màn mở đầu, sảnh, chọn truyện (lưới chương),
// túi đồ (kho), bộ sưu tập và sổ kết cục (thẻ dọc), tùy chọn, hướng dẫn. Thành phần dựng sẵn: thanh tiêu đề,
// viên tài nguyên, nút vuông đá, nút CHƠI vàng. Biểu tượng: CTP.svg (bieutuong.js).
"use strict";
(function () {
  var U = CTP.ui, L = CTP.L, el = CTP.el, esc = CTP.esc, svg = function (t, c) { return CTP.svg(t, c); };
  function man() { return document.getElementById("man"); }
  function xoaMan() { if (CTP.choi && CTP.choi.dong) CTP.choi.dong(); U.dongHet(); var m = man(); m.innerHTML = ""; return m; }

  // ---------- Thành phần ----------
  // Thanh tiêu đề: ◀ + tiêu đề trắng, bên phải viên tài nguyên và nút ⌂
  U.thanhTD = function (tieuDe, o) {
    o = o || {};
    var t = el("div", "thanh-td");
    if (o.lui) { var b = el("button", "td-lui", svg("lui", 44)); b.onclick = function () { CTP.audio.sfx("nut"); o.lui(); }; t.appendChild(b); }
    t.appendChild(el("div", "td-ten", esc(tieuDe)));
    t.appendChild(el("div", "day"));
    (o.phai || []).forEach(function (x) { t.appendChild(x); });
    if (o.nha) { var n = el("button", "td-nha", svg("nha", 40)); n.onclick = function () { CTP.audio.sfx("nut"); o.nha(); }; t.appendChild(n); }
    return t;
  };
  // Viên tài nguyên: biểu tượng màu + số (+ nút cộng nhỏ chỉ để trang trí khi có fn)
  U.vien = function (bt, so, fn) {
    var v = el("div", "vien-tn", svg(bt, 38) + '<span class="so">' + esc(so) + "</span>" + (fn ? '<span class="cong">+</span>' : ""));
    if (fn) { v.style.cursor = "pointer"; v.onclick = function () { CTP.audio.sfx("nut"); fn(); }; }
    return v;
  };
  // Nút vuông đá: biểu tượng giữa, nhãn in hoa dưới, chấm đỏ báo số ở góc
  U.nutVuong = function (bt, nhan, fn, bao, nho) {
    var b = el("button", "nut-vuong" + (nho ? " nho" : ""), svg(bt, 50) + '<span class="nhan-vuong">' + esc(nhan) + "</span>");
    if (bao) b.appendChild(el("span", "cham-do" + (bao === true ? " cham" : ""), bao === true ? "" : String(bao)));
    b.onclick = function () { CTP.audio.sfx("nut"); fn(); };
    return b;
  };
  U.nutChoi = function (chu, fn) {
    var b = el("button", "nut-choi", esc(chu));
    b.onclick = function () { CTP.audio.sfx("mo"); fn(); };
    return b;
  };
  function nutBt(bt, chu, kieu, fn) {
    var b = el("button", "nut " + (kieu || ""), svg(bt, 34) + esc(chu));
    b.onclick = function () { CTP.audio.sfx("nut"); fn(); };
    return b;
  }
  function veNenCanvas(cv, moTa) {
    var dpr = Math.min(1.5, window.devicePixelRatio || 1);
    cv.width = Math.round(window.innerWidth * dpr); cv.height = Math.round(window.innerHeight * dpr);
    CTP.ve.nen(cv, moTa, cv.width, cv.height);
  }
  function truyenDau() {
    var hs = CTP.hoSo(), ds = CTP.main.danhSach();
    if (hs.cuoi && CTP.main.truyen(hs.cuoi)) return CTP.main.truyen(hs.cuoi);
    for (var i = 0; i < ds.length; i++) if (CTP.main.truyen(ds[i].ma)) return CTP.main.truyen(ds[i].ma);
    return null;
  }
  function daXem(ma) { var hs = CTP.hoSo(); hs.da_xem = hs.da_xem || {}; hs.da_xem[ma] = hs.da_xem[ma] || {}; return hs.da_xem[ma]; }
  function nguoiDan(d) {
    var thu = (CTP.CAU_HINH && CTP.CAU_HINH.nv_chinh) || ["bong", "han", "bich"];
    for (var i = 0; i < thu.length; i++) if (d.nhan_vat[thu[i]] && d.nhan_vat[thu[i]].tranh) return d.nhan_vat[thu[i]];
    for (var k in d.nhan_vat) if (d.nhan_vat[k].tranh) return d.nhan_vat[k];
    return { ten: { vi: "Bạn", en: "Me" }, tranh: "na" };
  }

  // ---------- Màn mở đầu ----------
  U.manChinh = function () {
    CTP.dangChoi = null;
    document.body.classList.toggle("tester", CTP.tester()); document.body.classList.toggle("tat-hu", CTP.hoSo().cai_dat.hieu_ung_canh === false);
    var m = xoaMan(), hs = CTP.hoSo(), d = truyenDau();
    var w = el("div", "mo-dau"), cv = el("canvas");
    w.appendChild(cv);
    w.appendChild(el("div", "mo-toi"));
    var logo = el("div", "logo");
    if (CTP.CAU_HINH && CTP.CAU_HINH.veLogo) CTP.CAU_HINH.veLogo(logo, U); else {
    logo.appendChild(el("div", "ruy-bang", "English & Adventures"));
    logo.appendChild(el("span", "chu-logo1", "THE JOURNEY OF"));
    logo.appendChild(el("span", "chu-logo2", "DREAMS"));
    logo.appendChild(el("span", "chu-logo3", esc(U.tt("Hành trình của những giấc mơ", "Where words become magic"))));
    }
    w.appendChild(logo);
    var cot = el("div", "cot-mo");
    var coLuu = hs.cuoi && CTP.store.get("luu." + hs.cuoi, null);
    if (coLuu) cot.appendChild(nutBt("choi", U.tt("Chơi tiếp", "Continue"), "trang", function () { U.sanh(hs.cuoi); }));
    cot.appendChild(nutBt("bando", U.tt("Bản đồ", "Map"), "trang", U.chonTruyen));
    cot.appendChild(nutBt("rang", U.tt("Tùy chọn", "Options"), "trang", function () { U.tuyChon(U.manChinh); }));
    w.appendChild(cot);
    var gp = el("div", "goc-phai");
    gp.appendChild(U.nut(esc(U.tt("Hướng dẫn", "How to play")), "xanh-duong", function () { U.huongDan(); }));
    if (window.AndroidApp && AndroidApp.exit) gp.appendChild(U.nut(esc(U.tt("Thoát", "Exit")), "", function () { AndroidApp.exit(); }));
    w.appendChild(gp);
    w.appendChild(el("div", "phien-ban", U.tt("bản ", "version ") + CTP.PHIEN_BAN + " · <span class='de-tang'>" + CTP.esc((CTP.CAU_HINH && CTP.CAU_HINH.ghi_cong) || "“for Bông and Bịch with love” – Dad") + "</span>" + (CTP.GHI_CONG_ICON ? " · " + CTP.GHI_CONG_ICON : "")));
    m.appendChild(w);
    setTimeout(function () { veNenCanvas(cv, (CTP.CAU_HINH && CTP.CAU_HINH.nen_mo_dau) || (d && (d.bia || (d.ban_do && d.ban_do.nen))) || { anh: "img/canh/t1-bia.webp" }); }, 0);
    CTP.audio.nhac("menu");
  };

  // ---------- Sảnh của một truyện ----------
  // Việc tiếp theo trong ván (thẻ nhiệm vụ)
  function nhiemVu(d, st) {
    if (!st) return { bt: "choi", t1: U.t({ vi: "Bắt đầu phiêu lưu!", en: "Start the adventure!" }), t2: U.t(d.ten) };
    var v = L.nenLam(d, st), canh = st.canh && d.canh[st.canh];
    var noi = canh ? U.t(canh.ten) : U.t((d.ban_do && d.ban_do.ten) || { vi: "bản đồ", en: "the map" });
    if (!v) return { bt: "manh", t1: U.t({ vi: "Khám phá " + noi, en: "Explore " + noi }), t2: "" };
    if (v.k === "ghep") return { bt: "so", t1: U.t({ vi: "Ghép từ " + d.tu[v.tu].en.toUpperCase(), en: "Spell " + d.tu[v.tu].en.toUpperCase() }), t2: U.t({ vi: "Mở Từ Điển để ghép", en: "Open the Dictionary" }) };
    if (v.k === "chon") return { bt: "bando", t1: U.t({ vi: "Chọn đường đi tiếp", en: "Choose your way" }), t2: noi };
    if (v.k === "di") { var c2 = d.canh[v.canh]; return { bt: "bando", t1: U.t({ vi: "Đi tới " + U.t(c2 && c2.ten), en: "Go to " + U.t(c2 && c2.ten) }), t2: U.t({ vi: "Chạm chỗ sáng trên bản đồ", en: "Tap the glowing place" }) }; }
    if (v.k === "manh") return { bt: "manh", t1: U.t({ vi: "Tìm mảnh chữ", en: "Find letters" }), t2: noi };
    if (v.k === "phep") return { bt: "phep", t1: U.t({ vi: "Dùng phép thuật " + (d.phep[v.phep] ? d.phep[v.phep].vi.replace(/^Phép thuật /, "") : ""), en: "Use the spell " + (d.phep[v.phep] ? (d.phep[v.phep].en || v.phep) : v.phep) }), t2: noi };
    return { bt: "manh", t1: U.t({ vi: "Khám phá " + noi, en: "Explore " + noi }), t2: U.t({ vi: "Chạm vào mọi thứ trong tranh", en: "Tap everything" }) };
  }
  U.sanh = function (ma) {
    var d = CTP.main.truyen(ma);
    if (!d) { U.chonTruyen(); return; }
    CTP.dangChoi = "sanh"; CTP.data = d;
    var m = xoaMan(), hs = CTP.hoSo(), luu = CTP.store.get("luu." + ma, null), st = luu && luu.st && luu.st.ma === ma ? luu.st : null;
    var xem = daXem(ma);
    var w = el("div", "sanh"), cv = el("canvas", "nen-sanh");
    w.appendChild(cv); w.appendChild(el("div", "sanh-toi"));
    // huy hiệu cấp = số từ đã học (mọi truyện), thanh tới mốc kế (bội số 10)
    var soTu = Object.keys(hs.tu || {}).length, moc = (Math.floor(soTu / 10) + 1) * 10, nd = nguoiDan(d);
    var hh = el("div", "huy-hieu");
    hh.appendChild(el("div", "khien", svg("khien", 70) + '<div class="so-cap">' + soTu + "</div>"));
    hh.appendChild(el("div", "ten-cap", esc(U.t(nd.ten))));
    var kn = el("div", "thanh-kn", '<div class="day-kn" style="width:' + Math.round((soTu % 10) * 10) + '%"></div><div class="chu-kn">' + soTu + " / " + moc + " " + esc(U.t({ vi: "từ", en: "words" })) + "</div>");
    hh.appendChild(kn);
    w.appendChild(hh);
    var nv = nhiemVu(d, st), tnv = el("div", "the-nv bang");
    tnv.appendChild(el("div", "icon-nv", svg(nv.bt, 40)));
    tnv.appendChild(el("div", "t1", esc(nv.t1)));
    if (nv.t2) tnv.appendChild(el("div", "t2", esc(nv.t2)));
    tnv.onclick = function () { CTP.audio.sfx("nut"); choi(); };
    w.appendChild(tnv);
    // viên tài nguyên: từ đã học trong truyện, mảnh chữ đã nhặt, kỷ vật
    var tuTruyen = 0, tongTu = 0, kv = 0, tongKv = 0, k;
    for (k in d.tu) { tongTu++; if ((st && st.tu[k]) || hs.tu[d.tu[k].en]) tuTruyen++; }
    for (k in d.vat_pham) if (d.vat_pham[k].loai === "KY-VAT") { tongKv++; if ((hs.ky_vat[ma] || {})[k]) kv++; }
    var vp = el("div", "vien-phai");
    vp.appendChild(U.vien("so", tuTruyen + "/" + tongTu));
    vp.appendChild(U.vien("manh", st ? Object.keys(st.manh).length : 0));
    vp.appendChild(U.vien("ruong", kv + "/" + tongKv));
    var nha = el("button", "td-nha", svg("nha", 40));
    nha.style.cssText = "width:56px;height:56px;border:0;background:transparent;vertical-align:middle;margin-left:8px;cursor:pointer";
    nha.onclick = function () { CTP.audio.sfx("nut"); U.manChinh(); };
    vp.appendChild(nha);
    w.appendChild(vp);
    w.appendChild(el("div", "ten-truyen", esc(U.t(d.ten)) + "<br><small>" + esc(U.t({ vi: "mức ", en: "level " }) + U.t(CTP.TEN_BAC[U.bac()])) + "</small>"));
    // hàng nút vuông
    var hv = el("div", "hang-vuong");
    var cho = st ? L.tuChoGhep(d, st).length : 0;
    // 30/11: ở mọi sảnh đều có nút về Bản đồ (chọn sách khác)
    hv.appendChild(U.nutVuong("bando", U.tt("Bản đồ", "Map"), function () { U.chonTruyen(); }));
    hv.appendChild(U.nutVuong("so", U.tt("Từ Điển", "Dictionary"), function () {
      if (!st) { U.bao({ vi: "Bấm nút Chơi để vào truyện trước nhé.", en: "Press PLAY first." }); return; }
      CTP.choi.nap(d, st); CTP.soChu.mo(null, { xem: true });
    }, cho || null));
    var soDo = st ? Object.keys(st.tui).filter(function (x) { return st.tui[x] > 0; }).length : 0;
    hv.appendChild(U.nutVuong("tui", U.tt("Túi đồ", "Bag"), function () {
      if (!st) { U.bao({ vi: "Túi còn trống. Bấm nút Chơi để bắt đầu nhé.", en: "Your bag is empty. Press PLAY to start." }); return; }
      xem.tui = soDo; CTP.luuHoSo();
      U.tuiDo({ d: d, st: st, sau: function () { U.sanh(ma); } });
    }, soDo > (xem.tui || 0) ? true : null));
    hv.appendChild(U.nutVuong("ruong", U.tt("Bộ sưu tập", "Collection"), function () { U.boSuuTap(ma, function () { U.sanh(ma); }); }, kv > (xem.ky || 0) ? kv - (xem.ky || 0) : null));
    var soKet = Object.keys(hs.ket[ma] || {}).length;
    hv.appendChild(U.nutVuong("cup", U.tt("Album kỷ niệm", "Memory Album"), function () { U.soKetCuc(ma, function () { U.sanh(ma); }); }, soKet > (xem.ket || 0) ? soKet - (xem.ket || 0) : null));
    hv.appendChild(U.nutVuong("rang", U.tt("Tùy chọn", "Options"), function () { U.tuyChon(function () { U.sanh(ma); }); }));
    w.appendChild(hv);
    // góc phải: CHƠI!
    var gc = el("div", "goc-choi");
    if (st) gc.appendChild(U.nut(esc(U.tt("Chơi lại từ đầu", "Start over")), "xanh-duong nho", function () {
      U.hop(U.tt("Chơi lại từ đầu?", "Start over?"), "<div class='dong'>" + esc(U.t({ vi: "Ván đang chơi dở sẽ bị xóa. Kết cục và kỷ vật đã có vẫn còn nguyên.", en: "Your current game will be erased. Endings and keepsakes you found stay safe." })) + "</div>", [
        { chu: U.tt("Chơi lại", "Start over"), kieu: "chinh", fn: function () { CTP.main.choiMoi(ma); } }, { chu: U.tt("Thôi", "Cancel") }]);
    }));
    function choi() { if (st) CTP.main.choiTiep(ma); else CTP.main.choiMoi(ma); }
    gc.appendChild(U.nutChoi(U.t({ vi: "CHƠI!", en: "PLAY!" }), choi));
    w.appendChild(gc);
    m.appendChild(w);
    setTimeout(function () { veNenCanvas(cv, (d.ban_do && d.ban_do.nen) || d.bia); }, 0);
    CTP.audio.nhac(CTP.audio.chuDe ? CTP.audio.chuDe(d, "menu") : (d.nhac || "menu"));   // Season 2: chủ đề theo số chương (nhac-s2.js)
  };

  // ---------- Chọn truyện: lưới chương ----------
  var PHAN = (CTP.CAU_HINH && CTP.CAU_HINH.phan) || [
    { id: 1, ten: { vi: "Phần 1 · Thung lũng và biển hồ", en: "Part 1 · The Valley and the Lake" }, so: [1, 2, 3] },
    { id: 2, ten: { vi: "Phần 2 · Thư viện truyện cổ", en: "Part 2 · The Library of Old Tales" }, so: [4, 5, 6, 7, 8, 9] },
    { id: 3, ten: { vi: "Phần 3 · Hành trình của những giấc mơ", en: "Part 3 · The Journey of Dreams" }, so: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21] }
  ];
  // Phần 3 (D49): Truyện 10 chia 12 chương, mã truyen-10-0 … truyen-10-11, số 10…21, hiện "0"…"11"
  function soHien(x) { return x.d && x.d.so_hien !== undefined ? x.d.so_hien : (x.so >= 10 ? x.so - 10 : x.so); }
  var trangDang = -1;
  function saoTruyen(d) {
    var gap = Object.keys(CTP.hoSo().ket[d.ma] || {}).length, tong = d.ket.length || 3;
    return tong <= 3 ? Math.min(3, gap) : Math.round(gap / tong * 3);
  }
  U.chonTruyen = function () {
    CTP.dangChoi = "chon";
    var m = xoaMan(), hs = CTP.hoSo();
    // gom truyện theo "phan" của danh-sach.json (1, 2; 0 = truyện thử), giữ thứ tự danh sách; ô khóa cho số truyện chưa có
    var theoSo = {}, khac = [], theoPhan = {};
    CTP.main.danhSach().forEach(function (mt) {
      var d = CTP.main.truyen(mt.ma);
      if (!d) return;
      var ph = mt.phan !== undefined ? mt.phan : (d.so >= 1 && d.so <= 3 ? 1 : d.so >= 4 && d.so <= 9 ? 2 : d.so >= 10 && d.so <= 21 ? 3 : 0);
      if (ph >= 1 && d.so >= 0) { theoSo[d.so] = d; (theoPhan[ph] = theoPhan[ph] || []).push(d.so); } else khac.push(d);
    });
    var trang = PHAN.map(function (p) {
      var so = p.so.slice();
      (theoPhan[p.id] || []).forEach(function (s) { if (so.indexOf(s) < 0) so.push(s); });
      return { ten: p.ten, o: so.map(function (s) { return { so: s, d: theoSo[s] || null }; }) };
    });
    if (khac.length) trang.push({ ten: { vi: "Truyện thử", en: "Test stories" }, o: khac.map(function (d, i) { return { so: i + 1, d: d }; }) });
    if (trangDang < 0 || trangDang >= trang.length) {
      trangDang = 0;
      trang.forEach(function (t, i) { t.o.forEach(function (x) { if (x.d && x.d.ma === hs.cuoi) trangDang = i; }); });
    }
    var tongSao = 0, toiDa = 0;
    trang.forEach(function (t) { t.o.forEach(function (x) { toiDa += 3; if (x.d) tongSao += saoTruyen(x.d); }); });
    var w = el("div", "man-tim");
    var p = trang[trangDang];
    var ts = el("div", "tong-sao", svg("sao", 34) + tongSao + "<small>/ " + toiDa + "</small>");
    w.appendChild(U.thanhTD(U.t(p.ten), { lui: U.manChinh, phai: [ts] }));
    w.appendChild(el("div", "vien-tren"));
    var luoi = el("div", "luoi-chuong"), hang = el("div", "hang-o");
    p.o.forEach(function (x) {
      var o;
      var chuaMo = x.d && x.d.can_truoc && !CTP.tester() && !Object.keys(hs.ket[x.d.can_truoc] || {}).length;
      if (!x.d || chuaMo) {
        o = el("div", "o-man khoa", CTP.svg("khoa", 64).replace('class="svg-bt"', 'class="svg-bt khoa-to"') + '<div class="so-o">' + soHien(x) + "</div>");
        if (chuaMo) o.onclick = function () { CTP.audio.sfx("sai"); U.bao({ vi: "Xong chương trước thì chương này mới mở nhé.", en: "Finish the previous chapter first." }); };
        else o.onclick = function () { CTP.audio.sfx("sai"); U.bao({ vi: "Truyện " + soHien(x) + " đang được viết. Sắp có rồi!", en: "Story " + soHien(x) + " is still being written. Coming soon!" }); };
      } else {
        var d = x.d, sao = saoTruyen(d), cv = el("canvas");
        o = el("div", "o-man" + (d.ma === hs.cuoi ? " dang" : ""));
        o.appendChild(cv);
        o.appendChild(el("div", "ten-o", esc(U.t(d.ten))));
        o.appendChild(el("div", "so-o", String(soHien(x))));
        o.appendChild(el("div", "sao-o", svg(sao > 0 ? "sao" : "sao0", 30) + svg(sao > 1 ? "sao" : "sao0", 30) + svg(sao > 2 ? "sao" : "sao0", 30)));
        o.onclick = function () { CTP.audio.sfx("mo"); U.sanh(d.ma); };
        (function (cv, d) { setTimeout(function () { cv.width = 200; cv.height = 200; CTP.ve.nen(cv, d.bia || (d.ban_do && d.ban_do.nen), 200, 200); }, 0); })(cv, d);
      }
      hang.appendChild(o);
    });
    luoi.appendChild(hang);
    w.appendChild(luoi);
    var muiSvg = function (huong) {
      var pts = huong < 0 ? "38,4 8,40 38,76 30,40" : "10,4 40,40 10,76 18,40";
      return '<svg viewBox="0 0 48 80"><polygon points="' + pts + '" fill="#c9ccd6" stroke="#2a1f2e" stroke-width="3" stroke-linejoin="round"/></svg>';
    };
    var tr = el("button", "mui-trang trai", muiSvg(-1)), ph = el("button", "mui-trang phai", muiSvg(1));
    if (trangDang === 0) tr.disabled = true;
    if (trangDang === trang.length - 1) ph.disabled = true;
    tr.onclick = function () { if (trangDang > 0) { trangDang--; CTP.audio.sfx("trang"); U.chonTruyen(); } };
    ph.onclick = function () { if (trangDang < trang.length - 1) { trangDang++; CTP.audio.sfx("trang"); U.chonTruyen(); } };
    w.appendChild(tr); w.appendChild(ph);
    var ct = el("div", "cham-trang");
    trang.forEach(function (t, i) { ct.appendChild(el("span", i === trangDang ? "co" : "")); });
    w.appendChild(ct);
    m.appendChild(w);
    CTP.audio.nhac("menu");
  };

  // ---------- Thẻ dọc: bộ sưu tập, sổ kết cục ----------
  function manThe(tieuDe, maDang, ve, sau) {
    var m = xoaMan(), w = el("div", "man-tim");
    var ve2 = function (ma) {
      w.innerHTML = "";
      w.appendChild(U.thanhTD(tieuDe, { lui: sau || U.manChinh, nha: U.manChinh }));
      var tabs = el("div", "tab-tren tab-loc");
      CTP.main.danhSach().forEach(function (mt) {
        var d = CTP.main.truyen(mt.ma);
        if (!d) return;
        var t = el("span", "tab" + (mt.ma === ma ? " dang" : ""), esc(U.t(d.ten)));
        t.onclick = function () { CTP.audio.sfx("trang"); ve2(mt.ma); };
        tabs.appendChild(t);
      });
      w.appendChild(tabs);
      var ke = el("div", "ke-the");
      ve(CTP.main.truyen(ma), ke);
      w.appendChild(ke);
    };
    var dau = maDang || (truyenDau() && truyenDau().ma);
    m.appendChild(w);
    if (dau) ve2(dau);
  }
  function theDoc(o) {
    var c = el("div", "the-doc" + (o.mo ? " mo" : "") + (o.mau ? " " + o.mau : ""));
    if (o.ruy) c.appendChild(el("div", "ruy-bang" + (o.mau === "xanh" ? " xanh" : ""), esc(o.ruy)));
    c.appendChild(el("div", "td-the", esc(o.ten)));
    c.appendChild(el("div", "hinh emoji" + (o.vang ? " vang" : ""), o.hinh));
    c.appendChild(el("div", "phu-de", esc(o.phu || "")));
    var b = el("button", "nut " + (o.mo ? "" : "chinh"), esc(o.nut));
    if (o.mo) b.disabled = true;
    else b.onclick = function () { CTP.audio.sfx("nut"); o.fn(); };
    c.appendChild(b);
    return c;
  }
  U.boSuuTap = function (ma, sau) {
    manThe(U.t({ vi: "Bộ sưu tập", en: "Collection" }), ma, function (d, ke) {
      var hs = CTP.hoSo(), co = hs.ky_vat[d.ma] || {}, n = 0;
      daXem(d.ma).ky = Object.keys(co).length; CTP.luuHoSo();
      for (var k in d.vat_pham) {
        var v = d.vat_pham[k];
        if (v.loai !== "KY-VAT") continue;
        n++;
        (function (v, ma) {
          ke.appendChild(theDoc({ ruy: U.tt("Hiếm", "Rare"), mau: "do", mo: !co[k], ten: co[k] ? v.en : "???", hinh: co[k] ? CTP.hinhVat(d, ma) : svg("hoi", 96),
            phu: co[k] ? v.vi : U.t({ vi: "chưa tìm thấy", en: "not found yet" }), nut: co[k] ? U.t({ vi: "Ngắm kỷ vật", en: "Take a look" }) : U.t({ vi: "Chưa có", en: "Not yet" }),
            fn: function () { U.xemTranh(v.tranh || { icon: v.icon, ten: { vi: v.vi, en: v.en } }, v, null, d, ma); } }));
        })(v, k);
      }
      if (!n) ke.appendChild(el("div", "dong", esc(U.t({ vi: "Truyện này chưa có kỷ vật.", en: "No keepsakes in this story." }))));
    }, sau);
  };
  U.soKetCuc = function (ma, sau) {
    manThe(U.t({ vi: "Album kỷ niệm", en: "Memory Album" }), ma, function (d, ke) {
      var hs = CTP.hoSo(), gap = U.ketDaGap(d);
      daXem(d.ma).ket = Object.keys(gap).length; CTP.luuHoSo();
      d.ket.forEach(function (k) {
        var bi = k.id === "bi-mat", hiem = k.id === "tron-ven";
        ke.appendChild(theDoc({ ruy: bi ? U.tt("Bí mật", "Secret") : hiem ? U.tt("Hiếm", "Rare") : "", mau: bi ? "xanh" : hiem ? "do" : "", mo: !gap[k.id], vang: true,
          ten: gap[k.id] ? U.tenKet(k) : U.t({ vi: "Chưa gặp", en: "Not found" }),
          hinh: gap[k.id] ? (k.nen && k.nen.anh ? "<img class='anh-album' src='" + esc(k.nen.anh) + "' alt=''>" : esc(k.icon || "🌟")) : svg("hoi", 96),   // 30/11: ảnh minh họa kết
          phu: gap[k.id] === "kiểm thử" ? U.tt("Mở bằng chế độ kiểm thử", "Unlocked in test mode") : gap[k.id] ? U.t({ vi: "gặp ngày ", en: "found " }) + gap[k.id] : U.t(k.goi_y || ""),
          nut: gap[k.id] ? U.t({ vi: "Đọc lại", en: "Read again" }) : "?", fn: function () { U.docKet(d, k); } }));
      });
    }, sau);
  };
  // Kết đã gặp của truyện; chế độ kiểm thử: mở mọi kết (30/11)
  U.ketDaGap = function (d) {
    var g = CTP.hoSo().ket[d.ma] || {}, o = {};
    for (var k in g) o[k] = g[k];
    if (CTP.tester()) (d.ket || []).forEach(function (k) { if (!o[k.id]) o[k.id] = "kiểm thử"; });
    return o;
  };
  // Kết nhiều khung (6/12): ảnh khung của từng đoạn lời kể đang hiện; đoạn không có "khung" giữ khung trước đó (null = tranh kết chính)
  U.khungKet = function (ds) {
    var dang = null;
    return (ds || []).map(function (p) { if (p && p.khung) dang = p.khung; return dang; });
  };
  // Đọc lại lời kể một kết đã gặp
  U.docKet = function (d, k) {
    var hs0 = CTP.hoSo(), daGap = hs0.ket_doan && hs0.ket_doan[d.ma] && hs0.ket_doan[d.ma][k.id];
    var ds = (k.loi_ke || []).filter(function (p, j) { return daGap ? daGap.indexOf(j) >= 0 : !p.khi; });
    // 9/12: chiếu lại đúng phim kết như trong game (tự chạy, hoạt cảnh tranh, hạt sáng); bảng đọc từng trang dưới đây chỉ còn là đường lùi
    if (CTP.choi && CTP.choi.phimKet) { CTP.choi.phimKet(d, k, ds, { album: true }); return; }
    var h = el("div", "hop huong-dan"), i = 0, dong, khungDoc = U.khungKet(ds);
    function trang() {
      var p = ds[i] || {}, ct = U.chuThoai(p);
      h.innerHTML = "";
      h.appendChild(el("div", "ruy-bang vang", esc(U.tenKet(k))));
      if (k.nen && k.nen.anh && khungDoc[i]) {                                          // 6/12: tranh khung của đoạn; ảnh hỏng thì về tranh kết chính
        var hk = el("div", ""), ak = el("img", "anh-doc-ket");
        ak.alt = ""; ak.onerror = function () { ak.onerror = null; ak.src = k.nen.anh; }; ak.src = khungDoc[i];
        hk.appendChild(ak); h.appendChild(hk);
      } else if (k.nen && k.nen.anh) h.appendChild(el("div", "", "<img class='anh-doc-ket' src='" + esc(k.nen.anh) + "' alt=''>"));   // 30/11: tranh kết
      else h.appendChild(el("div", "icon-to emoji", esc(k.icon || "🌟")));
      h.appendChild(el("div", "hd-chu", U.toTu(ct.c1) + (ct.c2 ? "<div class='hd-dich'>" + esc(ct.c2) + "</div>" : "")));
      var dn = el("div", "dong-nut");
      if (p.en) dn.appendChild(U.nut("🔊", "nho", function () { CTP.audio.doc(p.en, p.ai || "ke"); }));
      dn.appendChild(U.nut(i < ds.length - 1 ? (i + 1) + "/" + ds.length + "  " + esc(U.tt("Tiếp ▶", "Next ▶")) : esc(U.tt("Đóng", "Close")), "chinh", function () { i++; if (i < ds.length) trang(); else dong(); }));
      h.appendChild(dn);
    }
    dong = U.phu(h, { bamNgoai: true });
    trang();
  };
  // Bản nhỏ trong Từ Điển và màn kết
  U.noiSoKet = function (d) {
    var hs = CTP.hoSo(), gap = U.ketDaGap(d), w = el("div", "so-ket");
    d.ket.forEach(function (k) {
      var mm = el("div", "muc" + (gap[k.id] ? " gap" : ""));
      mm.appendChild(el("div", "icon emoji", gap[k.id] ? esc(k.icon || "🌟") : "❔"));
      mm.appendChild(el("div", "t", gap[k.id] ? esc(U.tenKet(k)) : esc(U.t({ vi: "Chưa gặp", en: "Not found" }))));
      if (!gap[k.id] && k.goi_y) mm.appendChild(el("div", "g", esc(U.t(k.goi_y))));
      if (gap[k.id]) { mm.appendChild(el("div", "g", gap[k.id] === "kiểm thử" ? esc(U.tt("Mở bằng chế độ kiểm thử", "Unlocked in test mode")) : esc(U.tt("gặp ngày ", "found ")) + esc(gap[k.id]))); mm.onclick = function () { U.docKet(d, k); }; }
      w.appendChild(mm);
    });
    return w;
  };
  U.noiSuuTap = function (d) {
    var hs = CTP.hoSo(), co = hs.ky_vat[d.ma] || {}, w = el("div", "so-ket"), n = 0;
    for (var ma in d.vat_pham) {
      var v = d.vat_pham[ma];
      if (v.loai !== "KY-VAT") continue;
      n++;
      var mm = el("div", "muc" + (co[ma] ? " gap" : ""));
      mm.appendChild(el("div", "icon emoji", co[ma] ? CTP.hinhVat(d, ma) : "❔"));
      mm.appendChild(el("div", "t", co[ma] ? esc(v.en) : "???"));
      mm.appendChild(el("div", "g", co[ma] ? esc(v.vi) : esc(U.tt("chưa tìm thấy", "not found yet"))));
      if (co[ma]) (function (v, ma) { mm.onclick = function () { U.xemTranh(v.tranh || { icon: v.icon, ten: { vi: v.vi, en: v.en } }, v, null, d, ma); }; })(v, ma);
      w.appendChild(mm);
    }
    if (!n) w.appendChild(el("div", "dong", esc(U.tt("Truyện này chưa có kỷ vật.", "No keepsakes in this story."))));
    return w;
  };
  U.xemTranh = function (tr, v, sau, d, ma) {
    var h = "<div class='quang'><div class='icon-to emoji'>" + (d && ma && ((v && !v.tranh) || CTP.coHinhRieng(ma)) ? CTP.hinhVat(d, ma) : esc(tr.icon || (v && v.icon) || "🖼️")) + "</div></div>";
    if (v) h += "<div class='dong-to'>" + esc(v.en) + "</div>";
    h += "<div class='dong'><b>" + esc(U.t(tr.ten)) + "</b></div>";
    if (tr.mo_ta) h += "<div class='dong'>" + esc(U.t(tr.mo_ta)) + "</div>";
    var x = U.hop("", h, [{ chu: U.t({ vi: "Đẹp quá!", en: "Lovely!" }), kieu: "chinh", fn: sau }], sau ? { khongDong: true } : {});
    if (v) CTP.audio.doc(v.en);
    return x;
  };

  // ---------- Túi đồ (kho) ----------
  // o: { d, st, trongCanh: true khi mở trong màn chơi, chon: MA chọn sẵn, sau: fn khi đóng }
  var LOC = [["", "Tất cả", "All"], ["DUNG-CU", "Dụng cụ", "Tools"], ["CHIA", "Đồ quý", "Keys"], ["TIEU-HAO", "Một lần", "One-use"], ["KY-VAT", "Kỷ vật", "Keepsakes"]];
  var MOTA_LOAI = { "DUNG-CU": { vi: "Dụng cụ", en: "Tool" }, "CHIA": { vi: "Vật quan trọng", en: "Key item" }, "TIEU-HAO": { vi: "Dùng một lần", en: "One-use" }, "KY-VAT": { vi: "Kỷ vật", en: "Keepsake" }, "LIEN-TRUYEN": { vi: "Báu vật", en: "Treasure" } };
  U.tuiDo = function (o) {
    var d = o.d, st = o.st, loc = "", chon = o.chon || null, dong;
    var w = el("div", "man-tim");
    function veLai() {
      w.innerHTML = "";
      var tuSang = Object.keys(st.tu).length;
      w.appendChild(U.thanhTD(U.t({ vi: "Túi đồ", en: "Bag" }), { lui: function () { dong(); }, phai: [U.vien("so", tuSang), U.vien("manh", Object.keys(st.manh).length)] }));
      w.appendChild(el("div", "vien-tren"));
      // trái: bé dẫn truyện + trang sức mạnh như "chỉ số"
      var tr = el("div", "kho-trai bang"), nd = nguoiDan(d);
      var be = el("div", "be");
      be.appendChild(el("div", "be-de"));
      var im = el("img"); im.src = "img/nv/" + nd.tranh + ".png"; im.alt = ""; be.appendChild(im);
      tr.appendChild(be);
      tr.appendChild(el("div", "ten-be", esc(U.t(nd.ten))));
      tr.appendChild(el("div", "vach"));
      var coPhep = false;
      for (var p in d.phep) {
        coPhep = true;
        var ph = d.phep[p], can = CTP.L.tuBatBuoc(d, st, p), co = can.filter(function (t) { return st.tu[t]; }).length;   // Season 2: bậc Dễ chỉ đếm từ bắt buộc
        tr.appendChild(el("div", "chi-so", '<span class="emoji">' + (CTP.iconPhepDu && CTP.iconPhepDu(p, 30) || esc(ph.icon)) + '</span>&nbsp;<span class="ten-cs" style="color:' + esc(ph.mau || "#ffd76a") + '">' + esc(U.t({ vi: ph.vi, en: ph.en })) +
          '</span><span class="thanh-cs"><i style="width:' + Math.round(co / Math.max(1, can.length) * 100) + "%;background:" + esc(ph.mau || "#ffc43a") + '"></i></span><span class="so-cs">' +
          (st.phep[p] ? "✓" : co + "/" + can.length) + "</span>"));
      }
      if (!coPhep) tr.appendChild(el("div", "dong", esc(U.tt("Chưa có trang phép thuật.", "No spell pages yet."))));
      w.appendChild(tr);
      // phải: tab lọc + lưới ô
      var ph2 = el("div", "kho-phai");
      var tabs = el("div", "tab-loc");
      LOC.forEach(function (l) {
        var t = el("span", "tab" + (loc === l[0] ? " dang" : ""), esc(U.tt(l[1], l[2])));
        t.onclick = function () { CTP.audio.sfx("trang"); loc = l[0]; veLai(); };
        tabs.appendChild(t);
      });
      ph2.appendChild(tabs);
      var luoi = el("div", "luoi-do"), n = 0;
      for (var ma in d.vat_pham) {
        var v = d.vat_pham[ma];
        var coVat = st.tui[ma] > 0 || (v.loai === "KY-VAT" && st.da_co[ma]);
        if (!coVat) continue;
        var nhom = v.loai === "LIEN-TRUYEN" ? "CHIA" : v.loai;
        if (loc && nhom !== loc) continue;
        n++;
        (function (ma, v) {
          var c = el("div", "o-do emoji " + v.loai + (chon === ma ? " chon" : ""), CTP.hinhVat(d, ma));
          if (v.loai === "TIEU-HAO" && st.tui[ma] > 0) c.appendChild(el("span", "sl", String(st.tui[ma])));
          if (chon === ma) c.appendChild(el("span", "tich", "✓"));
          c.onclick = function () { CTP.audio.sfx("nut"); chon = ma; veLai(); if (!anTen(v)) CTP.audio.doc(v.en); };
          luoi.appendChild(c);
        })(ma, v);
      }
      for (var i = n; i < 18; i++) luoi.appendChild(el("div", "o-do trong"));
      ph2.appendChild(luoi);
      if (chon && d.vat_pham[chon]) ph2.appendChild(theTT(chon));
      w.appendChild(ph2);
    }
    function anTen(v) { var k = String(v.en).toUpperCase(); return !!(d.tu[k] && !st.tu[k]); }
    function theTT(ma) {
      var v = d.vat_pham[ma], td = L.tacDung(d, st, v), c = el("div", "the-tt bang");
      c.appendChild(el("div", "o-do emoji icon-tt " + v.loai, CTP.hinhVat(d, ma)));
      var ten = anTen(v) ? v.en.replace(/[A-Za-z]/g, "_ ").trim() : v.en;
      c.appendChild(el("div", "ten-tt", esc(ten) + (anTen(v) ? "" : ' <button class="nut-tron" id="doc-tt">' + svg("loa", 30) + "</button>")));
      if (CTP.coViet()) c.appendChild(el("div", "nghia-tt", esc(v.vi) + " · <small>" + esc(U.t(MOTA_LOAI[v.loai])) + (v.loai === "TIEU-HAO" ? U.tt(" · còn " + (st.tui[ma] || 0), " · " + (st.tui[ma] || 0) + " left") : "") + "</small>"));
      c.appendChild(el("div", "td-tt", esc(U.t(v.mo_ta || { vi: "" }))));
      var dungTrongCanh = ["soi", "chi_duong", "loe", "doc_lai", "mo_tranh", "hanh_dong", "so_chu"], dungNgoai = ["doc_lai", "mo_tranh", "so_chu"];
      var dungDuoc = (o.trongCanh ? dungTrongCanh : dungNgoai).indexOf(td.loai) >= 0 && (st.tui[ma] > 0 || v.loai === "KY-VAT");
      if (dungDuoc) c.appendChild(U.nut(U.t({ vi: "Dùng", en: "Use" }), "chinh", function () { dung(ma, v, td); }));
      setTimeout(function () { var b = document.getElementById("doc-tt"); if (b) b.onclick = function () { CTP.audio.doc(v.en); }; }, 0);
      return c;
    }
    function dung(ma, v, td) {
      if (o.trongCanh) { dong(); CTP.choi.xuLy(L.dungVat(d, st, ma, null)); return; }
      if (td.loai === "doc_lai") {
        var ds = td.tu || [], i = 0;
        (function mot() { if (i >= ds.length) return; var w2 = d.tu[ds[i]] ? d.tu[ds[i]].en : ds[i]; U.bao(w2.toUpperCase(), 1300); CTP.audio.doc(w2); i++; setTimeout(mot, 1500); })();
      } else if (td.loai === "mo_tranh") U.xemTranh(v.tranh || { icon: v.icon, ten: { vi: v.vi, en: v.en } }, v, null, d, ma);
      else if (td.loai === "so_chu") { CTP.choi.nap(d, st); CTP.soChu.mo(null, { xem: true }); }
    }
    dong = U.phu(w, { sau: o.sau });
    w.parentNode.style.background = "#1d1823";
    veLai();
  };

  // ---------- Tùy chọn ----------
  U.tuyChon = function (sau) {
    var quayVe = typeof sau === "function" ? sau : U.manChinh;
    var m = xoaMan(), hs = CTP.hoSo(), cd = hs.cai_dat, T = U.tt;
    var w = el("div", "man-tim");
    w.appendChild(U.thanhTD(T("Tùy chọn", "Options"), { lui: function () { CTP.luuHoSo(); quayVe(); } }));
    w.appendChild(el("div", "vien-tren"));
    var t = el("div", "bang-tc bang");
    function batTat(nut, bat) { nut.textContent = bat ? T("Bật", "On") : T("Tắt", "Off"); nut.className = "nut nho" + (bat ? " dang" : ""); }
    // nhóm nút chọn một: ds = [[giá trị, nhãn]], dang = giá trị đang chọn, chon(giá trị)
    function nhomChon(ds, dang, chon) {
      var g = el("div", "chon-bac");
      ds.forEach(function (b) {
        var x = el("button", "nut nho" + (dang === b[0] ? " dang" : ""), esc(b[1]));
        x.onclick = function () { CTP.audio.sfx("nut"); chon(b[0]); };
        g.appendChild(x);
      });
      return g;
    }
    function dong(ten, noi, ghiChu) {
      var d = el("div", "dong-chon"); d.appendChild(el("div", "ten", esc(ten)));
      if (noi) d.appendChild(noi);
      if (ghiChu) d.appendChild(el("small", "", "&nbsp; " + esc(ghiChu)));
      t.appendChild(d); return d;
    }
    function veLai() { CTP.luuHoSo(); U.tuyChon(sau); }
    // 5/12: Ngôn ngữ — Toàn bộ (cả game một thứ tiếng) hoặc Kết hợp (menu, thoại chọn riêng). Tên thứ tiếng luôn viết bằng chính thứ tiếng đó.
    var nn = CTP.nn();
    dong(T("Ngôn ngữ", "Language"), nhomChon([["toan_bo", T("Toàn bộ", "All")], ["ket_hop", T("Kết hợp", "Mixed")]], nn.che_do, function (v) {
      if (v === "toan_bo") CTP.datNn({ che_do: "toan_bo", toan_bo: nn.menu }); else CTP.datNn({ che_do: "ket_hop", menu: nn.menu, thoai: "song_ngu" });
      veLai();
    }));
    if (nn.che_do === "toan_bo") {
      dong("", nhomChon([["vi", "Tiếng Việt"], ["en", "English"]], nn.menu, function (v) { CTP.datNn({ toan_bo: v }); veLai(); }),
        T("Menu, hướng dẫn, thông báo và lời thoại đều bằng một thứ tiếng.", "Menus, guides, messages and dialogue all in one language."));
    } else {
      dong(T("Menu, hướng dẫn", "Menus, guides"), nhomChon([["vi", "Tiếng Việt"], ["en", "English"]], nn.menu, function (v) { CTP.datNn({ menu: v }); veLai(); }));
      dong(T("Lời thoại", "Dialogue"), nhomChon([["song_ngu", T("Anh + Việt", "English + Vietnamese")], ["en", T("Chỉ tiếng Anh", "English only")], ["vi", T("Chỉ tiếng Việt", "Vietnamese only")]], nn.thoai,
        function (v) { CTP.datNn({ thoai: v }); veLai(); }),
        T("Song ngữ: câu tiếng Anh ở trên, tiếng Việt ở dưới. Trong khung thoại, nút EN·VI đổi nhanh.", "Both: English first, Vietnamese below. Tap EN·VI in a dialogue box to switch quickly."));
    }
    // Độ khó: chỉ còn quyết định độ khó của từ, câu đố và lượng hướng dẫn (ngôn ngữ đã tách riêng ở trên)
    dong(T("Cài đặt độ khó thử thách", "Challenge difficulty"), nhomChon([["", T("Theo truyện", "Story default")], ["de", T("Dễ", "Easy")], ["vua", T("Vừa", "Medium")], ["kho", T("Khó", "Hard")]], cd.bac || "",
      function (v) { cd.bac = v; veLai(); }),
      T("Vừa có câu đố khó hơn Dễ; Khó bỏ bớt hướng dẫn và gợi ý.", "Medium has harder riddles; Hard gives fewer hints and guides."));
    [["nhac", T("Nhạc nền", "Music")], ["hieu_ung", T("Hiệu ứng", "Sound effects")], ["giong", T("Giọng đọc", "Voice")]].forEach(function (k) {
      var r = el("input"); r.type = "range"; r.min = 0; r.max = 100; r.value = Math.round(cd[k[0]] * 100);
      r.style.touchAction = "pan-x";
      r.oninput = function () { cd[k[0]] = r.value / 100; var o = {}; o[k[0]] = cd[k[0]]; CTP.audio.dat(o); };
      r.onchange = function () { CTP.luuHoSo(); if (k[0] === "hieu_ung") CTP.audio.sfx("dung"); if (k[0] === "giong") CTP.audio.doc("hello"); };
      dong(k[1], r);
    });
    var bt = el("button"); batTat(bt, cd.mui_ten !== false);
    bt.onclick = function () { cd.mui_ten = cd.mui_ten === false; batTat(bt, cd.mui_ten); CTP.luuHoSo(); CTP.audio.sfx("nut"); };
    dong(T("Mũi tên gợi ý", "Hint arrow"), bt, T("Lâu không chạm thì màn hình tối đi, chỉ để sáng chỗ cần chạm.", "If you don't tap for a while, the screen dims and lights up the place to tap."));
    // 3/12: ghi công nhạc nền, âm thanh (CC BY 4.0 bắt buộc ghi công; CC0 ghi để cảm ơn)
    dong(T("Ghi công âm thanh", "Sound credits"), U.nut(T("Xem", "View"), "nho", function () {
      CTP.loadJSON("am-thanh/ds.json", function (ds) {
        U.hop(T("Ghi công âm thanh", "Sound credits"), "<div class='ghi-cong'>" + ((ds && ds.ghi_cong) || []).map(function (g) { return "<div>" + CTP.esc(g) + "</div>"; }).join("") + "</div>", [{ chu: T("Đóng", "Close") }]);
      }, function () { U.bao(T("Chưa có tệp âm thanh.", "No sound files yet.")); });
    }));
    // 30/11: hiệu ứng động trên tranh (mưa, lửa, mặt nước, NPC cử động) — tắt cho máy yếu
    var bh = el("button"); batTat(bh, cd.hieu_ung_canh !== false);
    bh.onclick = function () { cd.hieu_ung_canh = cd.hieu_ung_canh === false; batTat(bh, cd.hieu_ung_canh); CTP.luuHoSo(); CTP.audio.sfx("nut"); document.body.classList.toggle("tat-hu", !cd.hieu_ung_canh); };
    dong(T("Hiệu ứng cảnh", "Scene effects"), bh, T("Mưa, tuyết, lá rơi, lửa bập bùng, mặt nước lấp lánh và nhân vật cử động nhẹ. Máy chạy chậm thì tắt đi.", "Rain, snow, falling leaves, flickering fire, sparkling water and gently moving characters. Turn off on slow devices."));
    // D57: tự đọc thoại đã thu âm khi câu hiện ra
    var bd = el("button"); batTat(bd, cd.tu_doc !== false);
    bd.onclick = function () { cd.tu_doc = cd.tu_doc === false; batTat(bd, cd.tu_doc); CTP.luuHoSo(); CTP.audio.sfx("nut"); };
    dong(T("Tự đọc thoại", "Read dialogue aloud"), bd, T("Câu thoại đã có giọng thu âm thì tự đọc khi hiện ra; câu chưa thu âm vẫn bấm 🔊 để nghe giọng máy.", "Recorded lines play by themselves; for other lines, tap 🔊 to hear the computer voice."));
    // 4/12: Góc Ba mẹ — đặt lại tên nhân vật; trả lời một phép nhân để trẻ không vô tình mở
    dong(T("Góc Ba mẹ", "Parents' Corner"), U.nut(T("Mở", "Open"), "nho", function () { CTP.audio.sfx("nut"); U.gocBaMe(); }),
      T("Đặt tên ở nhà và tên thật cho Bông, Bịch theo tên các con trong nhà.", "Give Bông and Bịch the home names and real names of your own children."));
    dong(T("Dữ liệu", "Data"), U.nut(T("Xóa hết dữ liệu chơi", "Erase all play data"), "nho", function () {
      U.hop(T("Xóa hết?", "Erase everything?"), "<div class='dong'>" + esc(T("Mọi ván đang chơi, kết cục đã gặp và bộ sưu tập sẽ mất hết, không lấy lại được.", "All games in progress, endings found and collections will be lost for good.")) + "</div>", [
        { chu: T("Xóa", "Erase"), kieu: "chinh", fn: function () {
          CTP.main.danhSach().forEach(function (mm) { CTP.store.del("luu." + mm.ma); });
          var c = hs.cai_dat; CTP._hoSo = CTP.copy(CTP.HO_SO_MAC_DINH); CTP._hoSo.cai_dat = c; CTP.luuHoSo();
          U.bao(T("Đã xóa.", "Erased."));
        } },
        { chu: T("Thôi", "Keep") }
      ]);
    }));
    w.appendChild(t);
    m.appendChild(w);
  };

  // ---------- Góc Ba mẹ (4/12) ----------
  var VAI_NV = {
    bong: { vi: "Chị cả, 13 tuổi (mặc định: Bông · Ngọc Hà)", en: "Big sister, 13 (default: Bông · Ngọc Hà)" },
    bich: { vi: "Em trai út, 7 tuổi (mặc định: Bịch · Hải Đăng)", en: "Little brother, 7 (default: Bịch · Hải Đăng)" }
  };
  function sachTen(s) { return String(s || "").replace(/[<>&"'\\\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, 20); }
  U.gocBaMe = function () {
    var a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
    var o = el("input"); o.setAttribute("inputmode", "numeric"); o.setAttribute("autocomplete", "off"); o.className = "o-mat-khau"; o.maxLength = 3;
    var w = el("div", "");
    w.appendChild(el("div", "dong", esc(U.tt("Dành cho Ba mẹ. Nhập kết quả: ", "For parents. Enter the answer: ")) + "<b>" + a + " × " + b + "</b>"));
    w.appendChild(o);
    var hh = U.hop(U.tt("Góc Ba mẹ", "Parents' Corner"), "", [{ chu: U.tt("Hủy", "Cancel") }, { chu: U.tt("Vào", "Enter"), kieu: "chinh", fn: function () { kiem(); } }]);
    hh.hop.insertBefore(w, hh.hop.querySelector(".dong-nut"));
    setTimeout(function () { try { o.focus(); } catch (x) { } }, 50);
    o.onkeydown = function (e) { if (e.key === "Enter") { hh.dong(); kiem(); } };
    function kiem() { if (Number(o.value) === a * b) bangTen(); else U.bao(U.tt("Chưa đúng rồi.", "Not quite right.")); }
  };
  function bangTen() {
    var hs = CTP.hoSo(), cd = hs.cai_dat, hien = CTP.tenNV(), goc = CTP.TEN_NV_GOC, o = {};
    var w = el("div", "bang-ten-nv");
    w.appendChild(el("div", "dong", esc(U.tt("Đổi tên hai nhân vật cho trùng tên các con. Tên mới hiện trong lời kể và lời thoại của mọi truyện; phần tiếng Anh dùng tên bỏ dấu (Ngọc Hà → Ngoc Ha). Để trống ô nào thì ô đó dùng tên mặc định.", "Rename the two characters after your children. New names appear in the narration and dialogue of every story; English lines use the name without accents (Ngọc Hà → Ngoc Ha). Leave a box empty to keep the default name."))));
    ["bong", "bich"].forEach(function (id) {
      var k = el("div", "nv-ten");
      k.appendChild(el("div", "vai", esc(U.t(VAI_NV[id]))));
      var hang = el("div", "hang");
      o[id] = {};
      [["nha", U.tt("Tên ở nhà", "Home name")], ["that", U.tt("Tên thật", "Real name")]].forEach(function (f) {
        var lb = el("label", "", "<span>" + esc(f[1]) + "</span>");
        var i = el("input"); i.type = "text"; i.maxLength = 20; i.setAttribute("autocomplete", "off");
        i.placeholder = goc[id][f[0]];
        i.value = hien[id][f[0]] !== goc[id][f[0]] ? hien[id][f[0]] : "";
        lb.appendChild(i); hang.appendChild(lb); o[id][f[0]] = i;
      });
      k.appendChild(hang); w.appendChild(k);
    });
    w.appendChild(el("div", "dong", "<small>" + esc(U.tt("Câu tiếng Anh có tên mới được đọc bằng giọng máy (giọng thu âm sẵn đọc tên mặc định). Cách xưng hô (chị, em, cậu, cô bé) giữ như truyện gốc.", "English lines with a new name are read by the computer voice (recorded voices say the default names). Vietnamese forms of address (chị, em, cậu, cô bé) stay as in the original story.")) + "</small>"));
    var hh = U.hop(U.tt("Góc Ba mẹ · Tên nhân vật", "Parents' Corner · Character names"), "", [
      { chu: U.tt("Về tên mặc định", "Use default names"), fn: function () { luu(true); } },
      { chu: U.tt("Hủy", "Cancel") },
      { chu: U.tt("Lưu", "Save"), kieu: "chinh", fn: function () { luu(false); } }]);
    hh.hop.insertBefore(w, hh.hop.querySelector(".dong-nut"));
    function luu(macDinh) {
      var t = {};
      if (!macDinh) for (var id in o) {
        var nha = sachTen(o[id].nha.value), that = sachTen(o[id].that.value);
        if (nha || that) t[id] = { nha: nha, that: that };
      }
      if (Object.keys(t).length) cd.ten_nv = t; else delete cd.ten_nv;
      CTP.luuHoSo();
      CTP.main.apTen();
      var m = CTP.tenNV();
      U.bao(macDinh ? U.tt("Đã về tên mặc định.", "Default names are back.") : U.tt("Đã lưu: ", "Saved: ") + m.bong.nha + ", " + m.bich.nha + ".");
    }
  }

  // ---------- Hướng dẫn lần chơi đầu ----------
  var TRANG_HD = [
    { bt: "manh", vi: "Chạm vào mọi thứ trong tranh: bạn bè sẽ kể chuyện, đồ vật sẽ lộ bí mật. Thấy mảnh chữ thì chạm để nhặt.", en: "Tap everything in the picture. Tap letter pieces to pick them up." },
    { bt: "sang", vi: "Chùm sáng nhiều màu, chú bướm, chiếc lá… có thể giấu mảnh chữ. Chạm vào để khám phá.", en: "Colourful sparkles, butterflies and leaves can hide letters. Tap to explore." },
    { bt: "so", vi: "Nhặt đủ mảnh của một từ, Từ Điển sẽ hiện chấm đỏ. Mở sổ ra, xếp mảnh cho đúng thứ tự, nghe đọc rồi chọn tranh đúng nghĩa.", en: "Open the Dictionary, put the pieces in order, listen, pick the right picture." },
    { bt: "phep", vi: "Đủ từ thì trang phép thuật sáng lên. Kéo trang phép thuật ở góc dưới bên trái vào vầng sáng trong cảnh.", en: "Drag the shining power into the glowing ring." },
    { bt: "tui", vi: "Đồ nhặt được nằm giữa thanh dưới cùng màn hình. Chạm vào để xem, kéo tới chỗ cần dùng, hoặc mở Túi đồ rồi bấm Dùng.", en: "Your things are at the bottom. Drag them where they are needed." },
    { bt: "den", vi: "Bí thì bấm bóng đèn. Để yên một lúc, mũi tên hồng sẽ chỉ chỗ cần chạm. Làm sai cũng không sao, cứ thử lại!", en: "Stuck? Tap the light bulb. Mistakes are fine!" }
  ];
  U.huongDan = function (sau) {
    var i = 0, h = el("div", "hop huong-dan"), dong;
    function trang() {
      var p = TRANG_HD[i];
      h.innerHTML = "";
      h.appendChild(el("div", "ruy-bang", esc(U.tt("Hướng dẫn", "How to play"))));
      h.appendChild(el("div", "quang" + (p.bt === "sang" ? " quang-chum" : ""), p.bt === "sang" ? CTP.chumSang() : svg(p.bt, 96)));
      h.appendChild(el("div", "dong hd-chu", U.toTu(U.t(p))));
      var cham = el("div", "hd-cham");
      for (var j = 0; j < TRANG_HD.length; j++) cham.appendChild(el("span", j === i ? "co" : "", "◆"));
      h.appendChild(cham);
      var dn = el("div", "dong-nut");
      if (CTP.audio.coGiongVi() && CTP.nn().menu === "vi") dn.appendChild(U.nut("🔊", "nho", function () { CTP.audio.docVi(p.vi); }));
      else if (CTP.nn().menu === "en") dn.appendChild(U.nut("🔊", "nho", function () { CTP.audio.doc(p.en); }));
      dn.appendChild(U.nut(esc(i < TRANG_HD.length - 1 ? U.tt("Tiếp ▶", "Next ▶") : U.tt("Chơi thôi!", "Let's play!")), "chinh", function () {
        i++;
        if (i < TRANG_HD.length) { CTP.audio.sfx("trang"); trang(); return; }
        dong();
      }));
      h.appendChild(dn);
    }
    dong = U.phu(h, { sau: function () { var hs = CTP.hoSo(); hs.da_huong_dan = true; CTP.luuHoSo(); if (sau) sau(); } });
    trang();
  };
})();
