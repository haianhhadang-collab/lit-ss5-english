// Journey of the Dreams · choi.js
// Màn chơi: cảnh có điểm chạm, bản đồ vùng, khung thoại, mảnh chữ, ổ phép, túi đồ, thẻ lựa chọn, màn kết.
// Mọi luật nằm ở logic.js (CTP.L); tệp này chỉ vẽ và xếp hàng các sự kiện "ev" để chiếu lần lượt.
"use strict";
(function () {
  var C = CTP.choi = {};
  var L = CTP.L, U = CTP.ui, el = CTP.el, esc = CTP.esc;
  var data = null, st = null;
  var choi, san, cv, lopVat, tenCanh, nutSo, nutBd, thanhPhep, tui, vienManh, vienTu;
  var cheDo = "canh", nenKhoa = "", hang = [], ban = false, sanW = 0, sanH = 0, vaoNgay = false, phien = 0, viTriManh = {};

  C.data = function () { return data; };
  C.ban = function () { return ban || hang.length > 0; };
  // Tên tiếng Anh của vật phẩm; trùng một từ chưa ghép thì hiện ô chữ trống (D35)
  function tenVat(v) {
    var w = data.tu[String(v.en).toUpperCase()];
    if (w && !st.tu[String(v.en).toUpperCase()]) return v.en.replace(/[A-Za-z]/g, "_ ").trim();
    return v.en;
  }
  function anTen(v) { var w = data.tu[String(v.en).toUpperCase()]; return !!(w && !st.tu[String(v.en).toUpperCase()]); }
  C.tenVat = function (v) { return tenVat(v); };
  // Chân dung nhân vật theo trạng thái: bien_the [{ khi, tranh?, icon?, loc? }] – lấy biến thể đầu tiên có điều kiện đúng.
  // loc: chuỗi filter CSS (hue-rotate, saturate, brightness, sepia, grayscale, contrast) – an toàn với Chrome 83.
  function anhNV(id) {
    var nv = data.nhan_vat[id];
    if (!nv) return null;
    var o = { tranh: nv.tranh, icon: nv.icon, loc: nv.loc || "" };
    (nv.bien_the || []).some(function (b) {
      if (!L.dung(data, st, b.khi)) return false;
      if (b.tranh) o.tranh = b.tranh;
      if (b.icon) o.icon = b.icon;
      if (b.loc !== undefined) o.loc = b.loc;
      return true;
    });
    return o;
  }
  C.anhNV = function (id) { return anhNV(id); };
  function nvTheoTranh(tr) { for (var k in data.nhan_vat) if (data.nhan_vat[k].tranh === tr) return k; return null; }
  function taoAnhNV(o, khungThoai) {
    var im = el("img"); im.src = "img/nv/" + o.tranh + ".png"; im.alt = "";
    if (o.loc) { im.style.filter = o.loc; im.style.webkitFilter = o.loc; }
    if (khungThoai) datKhungNV(im, o.tranh);      // chỉ khung thoại; điểm chạm trong cảnh giữ cách co vừa ô
    return im;
  }
  // D56: đặt chân dung vừa khung thoại theo khung hình thật (img/nv/khung.json).
  // Nhân vật cao lấy nửa người trên; dáng ngang, thấp (bạch tuộc, ốc sên, cua, thảm bay…) thu cho trọn hình, chạm đáy khung.
  function datKhungNV(im, id) {
    var k = CTP.khungNV && CTP.khungNV[id];
    if (!k) return;
    var H = 1.24;                                    // khung chân dung 250×310 (máy nhỏ 190×230): cao = 1,24 lần rộng
    var fw = Math.max(0.05, k[2] - k[0]), fh = Math.max(0.05, k[3] - k[1]), asp = fh / fw;
    var heSo = Math.min(1.4, Math.max(1.0, 0.62 * asp));
    var D = Math.min(1.0 / fw, H * heSo / fh);       // bề rộng ảnh hiện ra, tính theo bề rộng khung
    var trai = 0.5 - (k[0] + fw / 2) * D;
    var tren = fh * D > H * 1.02 ? 0.03 * H - k[1] * D : H * 0.97 - k[3] * D;
    im.style.width = (D * 100).toFixed(2) + "%";
    im.style.marginLeft = "0";
    im.style.left = (trai * 100).toFixed(2) + "%";
    im.style.top = (tren / H * 100).toFixed(2) + "%";
  }
  C.st = function () { return st; };

  // Hướng dẫn nằm ngoài #man: gỡ khi rời ván để không chặn chạm ở truyện tiếp theo.
  C.dong = function () {
    phien++; hang = []; ban = false;
    viTriManh = {};
    tatSoi(); tatHdVat(); choSoiO = null; oCanSoi = null; daSoiO = {};
    var cu = document.querySelectorAll(".bay-giua, .hc-phep, .giay-bay, .tay-chi");
    for (var i = 0; i < cu.length; i++) if (cu[i].parentNode) cu[i].parentNode.removeChild(cu[i]);
  };

  // ---------- Khởi động ----------
  C.bat = function (d, s, ev) {
    C.dong();
    data = d; st = s; CTP.data = d;
    hang = []; ban = false; nenKhoa = "";
    dungKhung();
    CTP.audio.nhac(CTP.audio.chuDe ? CTP.audio.chuDe(d) : (d.nhac || "dong"));
    CTP.bus.emit("bat_dau", { ma: d.ma });
    cheDo = st.canh ? "canh" : "ban_do";
    // bậc đang chọn (Tùy chọn hoặc mặc định của truyện): luật từ bắt buộc của trang phép đọc st.bac
    var evBac = L.datBac(d, st, U.bac());
    ve();
    if (ev && ev.length) xuLy(ev.concat(evBac));
    else { tiepTuc(); if (evBac.length) xuLy(evBac); }
  };
  // Nạp từ bản lưu: hiện lại đúng chỗ đang dừng
  function tiepTuc() {
    if (st.ket) { hienKet(st.ket); return; }
    if (st.cho_chon) { hienLuaChon(); return; }
    if (st.canh) { cheDo = "canh"; ve(); return; }
    cheDo = "ban_do"; ve();
  }

  var khayTui = null, khayPhep = null;
  function taoKhay(ten, noi, bieuTuong, macDinh) {
    var cd = CTP.hoSo().cai_dat;
    cd.khay = cd.khay || {};
    var k = el("div", "khay-noi khay-" + ten), cam = el("div", "khay-cam", "<span class='nam'>⠿</span><span class='gon-bt emoji'>" + (CTP.laDauSang(bieuTuong) ? CTP.hinhGoiY(bieuTuong) : esc(bieuTuong)) + "</span><span class='gon-so'></span>");
    cam.title = U.t({ vi: "Kéo để dời thanh, chạm để gập/mở", en: "Drag to move, tap to fold" });
    k.appendChild(cam);
    var luiCuon = null, toiCuon = null;
    if (ten === "tui") {
      function nutCuon(chu, huong, nhan) {
        var b = el("button", "cuon-tui", chu); b.setAttribute("aria-label", U.t(nhan)); b.title = U.t(nhan); b.style.display = "none";
        b.onclick = function () { noi.scrollLeft += huong * Math.max(68, noi.clientWidth * 0.7); };
        return b;
      }
      luiCuon = nutCuon("‹", -1, { vi: "Vật phẩm phía trước", en: "Previous items" });
      toiCuon = nutCuon("›", 1, { vi: "Vật phẩm phía sau", en: "Next items" });
      k.appendChild(luiCuon);
    }
    k.appendChild(noi);
    if (toiCuon) {
      k.appendChild(toiCuon);
      function capNhatCuon() { luiCuon.disabled = noi.scrollLeft <= 1; toiCuon.disabled = noi.scrollLeft + noi.clientWidth >= noi.scrollWidth - 1; }
      noi.addEventListener("scroll", capNhatCuon);
      k._cuon = function () { var co = noi.scrollWidth > noi.clientWidth + 2; luiCuon.style.display = toiCuon.style.display = co ? "flex" : "none"; capNhatCuon(); };
    }
    var vt = cd.khay[ten] || {};
    if (vt.gon) k.classList.add("gon");
    function datCho(x, y) {               // x, y: tâm khay theo tỉ lệ màn chơi
      k.style.left = (Math.max(0, Math.min(1, x)) * 100) + "%"; k.style.top = (Math.max(0, Math.min(1, y)) * 100) + "%";
      setTimeout(function () { kep(); }, 0);
    }
    function kep() {                       // giữ khay trong màn
      if (!choi || !k.parentNode) return;
      if (k._cuon) k._cuon();
      var r = k.getBoundingClientRect(), c = choi.getBoundingClientRect();
      if (!r.width) return;
      var dx = 0, dy = 0;
      if (r.left < c.left + 4) dx = c.left + 4 - r.left; else if (r.right > c.right - 4) dx = c.right - 4 - r.right;
      if (r.top < c.top + 60) dy = c.top + 60 - r.top; else if (r.bottom > c.bottom - 4) dy = c.bottom - 4 - r.bottom;
      if (dx || dy) { k.style.left = (r.left + r.width / 2 + dx - c.left) + "px"; k.style.top = (r.top + r.height / 2 + dy - c.top) + "px"; }
    }
    datCho(vt.x !== undefined ? vt.x : macDinh.x, vt.y !== undefined ? vt.y : macDinh.y);
    var bd = null;
    cam.addEventListener("pointerdown", function (e) {
      e.stopPropagation(); e.preventDefault();
      var r = k.getBoundingClientRect();
      bd = { x: e.clientX, y: e.clientY, cx: r.left + r.width / 2, cy: r.top + r.height / 2, keo: false };
      try { cam.setPointerCapture(e.pointerId); } catch (x) { }
    });
    cam.addEventListener("pointermove", function (e) {
      if (!bd) return;
      var dx = e.clientX - bd.x, dy = e.clientY - bd.y;
      if (!bd.keo && Math.abs(dx) + Math.abs(dy) < 8) return;
      bd.keo = true; k.classList.add("dang-keo-khay");
      var c = choi.getBoundingClientRect();
      k.style.left = (bd.cx + dx - c.left) + "px"; k.style.top = (bd.cy + dy - c.top) + "px";
    });
    function tha(e) {
      if (!bd) return;
      var c = choi.getBoundingClientRect(), r = k.getBoundingClientRect(), keo = bd.keo;
      bd = null; k.classList.remove("dang-keo-khay");
      var o = cd.khay[ten] || (cd.khay[ten] = {});
      if (!keo && k.classList.contains("tu-ne")) { k.classList.remove("tu-ne"); k.classList.remove("gon"); o.gon = false; CTP.audio.sfx("nut"); setTimeout(kep, 0); }
      else if (keo) { kep(); r = k.getBoundingClientRect(); o.x = (r.left + r.width / 2 - c.left) / c.width; o.y = (r.top + r.height / 2 - c.top) / c.height; datCho(o.x, o.y); }
      else if (choi && choi.classList.contains("hud-an")) { hienCongCu(); o.gon = false; k.classList.remove("gon"); CTP.audio.sfx("nut"); setTimeout(kep, 0); }   // đang ẩn: chạm nắm thì hiện lại
      else { o.gon = !o.gon; k.classList.toggle("gon", !!o.gon); CTP.audio.sfx("nut"); setTimeout(kep, 0); }
      CTP.luuHoSo();
    }
    cam.addEventListener("pointerup", tha);
    cam.addEventListener("pointercancel", tha);
    k._kep = kep;
    return k;
  }

  // 30/11: công cụ (nút góc, cụm nút, khay, thanh trên) mờ đi khi không dùng để thấy rõ cảnh; chạm vào thì rõ lại vài giây
  var CONG_CU = ".goc-nut, .choi > .cum-nut, .khay-noi, .hud-tren";
  document.addEventListener("pointerdown", function (e) {
    var t = e.target && e.target.closest ? e.target.closest(CONG_CU) : null;
    if (!t) return;
    t.classList.add("dang-dung");
    clearTimeout(t._mo);
    t._mo = setTimeout(function () { t.classList.remove("dang-dung"); }, 4000);
  }, true);
  // gợi ý, hướng dẫn đang chỉ vào một công cụ: làm rõ công cụ đó vài giây
  function moRo(e) {
    var t = e && e.closest ? e.closest(CONG_CU) : null;
    if (!t) return;
    t.classList.add("dang-dung"); clearTimeout(t._mo);
    t._mo = setTimeout(function () { t.classList.remove("dang-dung"); }, 6000);
  }

  function dungKhung() {
    U.dongHet();
    var man = document.getElementById("man");
    man.innerHTML = "";
    choi = el("div", "choi");
    san = el("div", "san");
    san.setAttribute("data-tha", "san");
    cv = el("canvas", "nen");
    san.appendChild(cv);
    lopVat = el("div", "vat-canh");
    lopVat.style.left = "0"; lopVat.style.top = "0"; lopVat.style.right = "0"; lopVat.style.bottom = "0";
    san.appendChild(lopVat);
    choi.appendChild(san);
    // thanh trên mảnh: ◀ tạm dừng, ⌂ về sảnh, tên cảnh, viên tài nguyên
    var tren = el("div", "hud-tren");
    var nl = el("button", "nut-hud nut-dung", CTP.svg("lui", 30)); nl.title = U.t({ vi: "Tạm dừng", en: "Pause" }); nl.setAttribute("aria-label", nl.title); nl.onclick = function () { CTP.audio.sfx("nut"); menuDung(); };
    var nh = U.nutVuong("nha", U.t({ vi: "Về sảnh", en: "Home" }), function () { if (ban) return; luu(); U.sanh(data.ma); }, null, true);
    tenCanh = el("div", "ten-canh", "");
    tren.appendChild(tenCanh);
    tren.appendChild(el("div", "day"));
    vienManh = U.vien("manh", 0); vienTu = U.vien("so", 0);
    tren.appendChild(vienManh); tren.appendChild(vienTu);
    choi.appendChild(tren);
    // thanh dưới: phép đã sáng (trái), đồ trong túi kéo được (giữa), cụm nút vuông (phải)
    var duoi = el("div", "hud-duoi");
    thanhPhep = el("div", "thanh-phep");
    tui = el("div", "tui");
    var cum = el("div", "cum-nut");
    nutBd = U.nutVuong("bando", U.t({ vi: "Bản đồ", en: "Map" }), function () { if (ban) return; cheDo = "ban_do"; ve(); }, null, true);
    var ng = U.nutVuong("den", U.t({ vi: "Gợi ý", en: "Hint" }), function () { goiY(); }, null, true);
    var nt = U.nutVuong("tui", U.t({ vi: "Túi đồ", en: "Bag" }), function () { if (ban) return; moTui(null); }, null, true);
    // 30/11: Từ Điển dùng nhiều nhất: nút tròn riêng ở góc, luôn hiện (kể cả khi cụm nút gập), chấm đỏ báo số từ chờ ghép
    nutSo = el("button", "nut-goc nut-tu-dien", CTP.svg("so", 40));
    nutSo.title = U.t({ vi: "Từ Điển", en: "Dictionary" });
    nutSo.onclick = function () { CTP.audio.sfx("nut"); if (ban) return; CTP.soChu.mo(); };
    // 30/11: mọi nút cố định gom vào một góc (dưới phải). Nút ☰ mở/gập cụm nút; nút con mắt ẩn/hiện các thanh còn lại
    var hs0 = CTP.hoSo(), cd0 = hs0.cai_dat;
    var goc = el("div", "goc-nut");
    var nAn = el("button", "nut-goc nut-an", CTP.svg("mat", 28));
    nAn.title = U.t({ vi: "Ẩn/hiện thanh công cụ", en: "Show/hide toolbars" });
    nAn.onclick = function () { CTP.audio.sfx("nut"); cd0.an_hud = !cd0.an_hud; CTP.luuHoSo(); choi.classList.toggle("hud-an", !!cd0.an_hud); };
    var nMenu = el("button", "nut-goc nut-menu", "<span>☰</span>");
    nMenu.title = U.t({ vi: "Menu", en: "Menu" });
    nMenu.onclick = function () { CTP.audio.sfx("nut"); cd0.hud_mo = !cd0.hud_mo; CTP.luuHoSo(); cum.classList.toggle("gon", !cd0.hud_mo); neGoc(); };
    goc.appendChild(nutSo); goc.appendChild(nAn); goc.appendChild(nMenu);
    nl.classList.add("nut-vuong-nho");
    cum.appendChild(goc); cum.appendChild(nt); cum.appendChild(ng); cum.appendChild(nutBd); cum.appendChild(nh); cum.appendChild(nl);
    cum.classList.toggle("gon", !cd0.hud_mo);
    choi.classList.toggle("hud-an", !!cd0.an_hud);
    // 30/11: thanh vật phẩm và thanh trang phép thuật thành "khay" kéo đi được (nắm ⠿), chạm nắm để gập/mở
    khayPhep = taoKhay("phep", thanhPhep, "✨", { x: 0.07, y: 0.93 });
    khayTui = taoKhay("tui", tui, "🎒", { x: 0.5, y: 0.93 });
    choi.appendChild(duoi);
    choi.appendChild(khayPhep); choi.appendChild(khayTui);
    cum.classList.add("g-br");
    choi.appendChild(cum);            // cụm nút nằm thẳng trong màn chơi để đổi được góc (neGoc)
    // 11/12: Chrome 83 không hiểu :has(): gắn lớp lên .choi cho biết cụm nút đang mở ở góc dưới nào, để s4.css cho thanh trên né cột nút
    var danhDauCum = function () {
      var mo = !cum.classList.contains("gon");
      choi.classList.toggle("cum-mo-br", mo && cum.classList.contains("g-br"));
      choi.classList.toggle("cum-mo-bl", mo && cum.classList.contains("g-bl"));
    };
    if (window.MutationObserver) new MutationObserver(danhDauCum).observe(cum, { attributes: true, attributeFilter: ["class"] });
    danhDauCum();
    // chạm vào cảnh khi cụm nút đang mở thì cụm tự gập lại, không chặn cú chạm
    san.addEventListener("pointerdown", function () {
      if (!cum.classList.contains("gon")) { cd0.hud_mo = false; CTP.luuHoSo(); cum.classList.add("gon"); setTimeout(neGoc, 0); }
    }, true);
    man.appendChild(choi);
    coKhung();
  }

  function coKhung() {
    if (!san) return;
    var W = window.innerWidth, H = window.innerHeight;
    var w = Math.min(W, H * 16 / 9), h = w * 9 / 16;
    sanW = w; sanH = h;
    san.style.width = w + "px"; san.style.height = h + "px";
    san.style.left = ((W - w) / 2) + "px"; san.style.top = ((H - h) / 2) + "px";
    var dpr = Math.min(1.5, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    nenKhoa = "";
  }
  window.addEventListener("resize", function () { if (CTP.dangChoi === "choi") { coKhung(); ve(); } });

  // ---------- Vẽ ----------
  function ve() {
    if (!data || !san || !document.body.contains(san)) return;
    if (tui) tui.style.maxWidth = "";
    veThanh();
    if (cheDo === "ban_do" || !st.canh) veBanDo(false);
    else veCanh();
    setTimeout(kiemHdVat, 350);      // 30/11: Truyện 1, lần đầu dùng vật phẩm phép thuật
  }
  C.ve = ve;
  // 30/11: cụm nút tự né. Nếu cụm (đang gập hay đang mở) che điểm chạm, mảnh chữ, ổ phép hay điểm bản đồ
  // thì chuyển sang góc khác còn trống theo thứ tự: dưới phải, dưới trái, trên phải, trên trái.
  var GOC = ["g-br", "g-bl", "g-tr", "g-tl"];
  // 10/12: gợi ý "… ghép FAN …" viết sẵn trong truyện, nếu bé đã ghép xong mọi từ nó nhắc thì không hiện nữa (nhắc lại việc đã làm gây rối)
  function goiYDaXong(t) {
    var s = String((t && (t.vi || t.en)) || t || ""), m = s.match(/ghép\s+([A-Z][A-Z ]*[A-Z])/g);
    if (!m || !data || !data.tu) return false;
    for (var i = 0; i < m.length; i++) {
      var w = m[i].replace(/^ghép\s+/, ""), tu = null;
      while (w && !(tu = data.tu[w])) w = w.replace(/\s*\S+$/, "");   // bỏ dần chữ hoa thừa phía sau ("FAN TRONG")
      if (!tu || !st.tu[w]) return false;
    }
    return true;
  }

  function neGoc() {
    var cum = choi && choi.querySelector(".cum-nut");
    if (!cum || !lopVat) return;
    var vat = lopVat.querySelectorAll(".hs, .hs .nhan, .hs .icon, .hs img.nv-tho, .hs-lap, .hs .diem-sang, .manh > *, .sang-manh, .o-phep, .o-chum-sang, .diem-bd, .map-chum-sang"), hop = [];
    for (var i = 0; i < vat.length; i++) {
      var laNV = vat[i].tagName === "IMG", r = laNV ? thanNV(vat[i]) : vat[i].getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && getComputedStyle(vat[i]).visibility !== "hidden") {
        r.diemSang = !!vat[i].closest(".manh, .hs-lap, .diem-sang, .o-chum-sang, .map-chum-sang");
        r.nv = laNV;
        r.nhan = laNV || vat[i].classList.contains("nhan") || vat[i].classList.contains("icon");
        r.che = r.diemSang ? 0.02 : r.nhan && !laNV ? 0.3 : 0;      // che quá mức này mà hết chỗ né thì khay tự gập
        hop.push(r);
      }
    }
    function dem() {
      var c = cum.getBoundingClientRect(), n = 0;
      hop.forEach(function (r) { if (r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top) n += r.diemSang ? 1000 : 1; });
      return n;
    }
    var tot = null, it = 1e9;
    for (var g = 0; g < GOC.length; g++) {
      GOC.forEach(function (x) { cum.classList.remove(x); });
      cum.classList.add(GOC[g]);
      var n = dem();
      if (n === 0) { tot = GOC[g]; break; }
      if (n < it) { it = n; tot = GOC[g]; }
    }
    GOC.forEach(function (x) { cum.classList.remove(x); });
    cum.classList.add(tot || "g-br");
    if (CTP.CAU_HINH && CTP.CAU_HINH.xepKhay && choi) CTP.CAU_HINH.xepKhay(khayPhep, khayTui, tui, cum, choi);
    neKhay(khayPhep, khayTui, cum, hop);
    neKhay(khayTui, khayPhep, cum, hop);
    neKhay(khayPhep, khayTui, cum, hop);             // 7/12: lượt hai, khi khay kia đã nhường chỗ
    neKhay(khayTui, khayPhep, cum, hop);
  }
  // Khay kéo được vẫn phải chừa vùng bấm cho mảnh chữ và vật trong cảnh.
  function neKhay(k, khac, cum, hop) {
    if (!k || !choi || !k.offsetWidth || k.classList.contains("dang-keo-khay")) return;
    var r = k.getBoundingClientRect(), c = choi.getBoundingClientRect();
    var canh = [cum.getBoundingClientRect()];
    if (khac && khac.offsetWidth) canh.push(khac.getBoundingClientRect());
    function diem(a) {
      var n = 0;
      hop.forEach(function (b) {
        var w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        var h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        var ti = w * h / (b.width * b.height);
        if (ti > (b.diemSang ? 0.02 : b.nv && CTP.CAU_HINH && CTP.CAU_HINH.deChan ? CTP.CAU_HINH.deChan : b.nhan ? 0.05 : 0.4)) n += ti * (b.diemSang ? 100 : b.nhan ? 6 : 1);
      });
      canh.forEach(function (b) { if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) n += 10000; });
      return n;
    }
    var it = diem(r), tot = null, rongCu = tui && tui.style.maxWidth;
    if (!it) return;
    for (var muc = 0; muc < (k === khayTui ? 4 : 1); muc++) {
      if (muc) { tui.style.maxWidth = (c.width * [1, 0.5, 0.35, 0.25][muc]) + "px"; if (k._kep) k._kep(); r = k.getBoundingClientRect(); }
      var trai = c.left + r.width / 2 + 4, phai = c.right - r.width / 2 - 4;
      var tren = c.top + 64 + r.height / 2, duoi = c.bottom - r.height / 2 - 4;
      for (var y = 0; y <= 12; y++) for (var x = 0; x <= 16; x++) {
        var px = trai + (phai - trai) * x / 16, py = duoi - (duoi - tren) * y / 12;
        var a = { left: px - r.width / 2, right: px + r.width / 2, top: py - r.height / 2, bottom: py + r.height / 2 };
        var n = diem(a);
        if (n < it) { it = n; tot = { x: px, y: py, rong: tui && tui.style.maxWidth }; }
      }
      if (!it) break;
    }
    if (k === khayTui) { tui.style.maxWidth = tot ? tot.rong : rongCu; if (k._kep) k._kep(); }
    // 11/12 (báo cáo tester, 640×360): màn thấp mà chỗ trống duy nhất nằm giữa tranh thì khay nổi lên che mặt nhân vật;
    // khi đó gập khay lại thành nút nhỏ ở mép dưới (chạm nắm là mở), không đẩy khay lên giữa cảnh.
    if (tot && c.height < 520 && tot.y - c.top < c.height * 0.7 && !k.classList.contains("tu-ne") && !k.classList.contains("gon")) {
      if (k === khayTui) { tui.style.maxWidth = rongCu; if (k._kep) k._kep(); }
      k.classList.add("tu-ne"); neKhay(k, khac, cum, hop); return;
    }
    if (tot) { k.style.left = (tot.x - c.left) + "px"; k.style.top = (tot.y - c.top) + "px"; }
    var kr = k.getBoundingClientRect(), che = hop.some(function (b) {
      if (!b.che) return false;
      var w = Math.max(0, Math.min(kr.right, b.right) - Math.max(kr.left, b.left)), h = Math.max(0, Math.min(kr.bottom, b.bottom) - Math.max(kr.top, b.top));
      return w * h > b.width * b.height * b.che;
    });
    if (che && !k.classList.contains("tu-ne") && !k.classList.contains("gon")) { k.classList.add("tu-ne"); neKhay(k, khac, cum, hop); }
  }
  C.neGoc = neGoc;
  // Nạp ván để xem Từ Điển, túi đồ từ sảnh (không dựng màn chơi)
  C.nap = function (d, s) { data = d; st = s; CTP.data = d; };
  function moTui(ma) { U.tuiDo({ d: data, st: st, trongCanh: !!st.canh && cheDo === "canh", chon: ma, sau: function () { veThanh(); } }); }

  // 11/12: tranh nền tải xong mới vẽ; trong lúc đó thoại của cảnh mới chạy trước, máy chậm thấy lệch (chữ, giọng cảnh sau, tranh còn trống).
  // Sự kiện "di" chờ tranh vẽ xong rồi mới đi tiếp (tối đa 1,2 giây), và tranh các cảnh trong truyện được tải trước dần.
  var nenSan = true, choNenDs = [], daTaiNen = null;
  function nenXong() { nenSan = true; var ds = choNenDs; choNenDs = []; for (var i = 0; i < ds.length; i++) ds[i](); }
  function choNen(fn) {
    if (nenSan) { fn(); return; }
    var da = false, mot = function () { if (da) return; da = true; fn(); };
    choNenDs.push(mot); setTimeout(mot, 1200);
  }
  function taiTruocNen() {
    if (!CTP.ve.taiTruoc || daTaiNen === data) return;
    daTaiNen = data;
    var ds = [], id, c;
    for (id in data.canh) {
      c = data.canh[id];
      if (c.nen && c.nen.anh) ds.push(c.nen.anh);
      (c.nen_khac || []).forEach(function (n) { if (n.nen && n.nen.anh) ds.push(n.nen.anh); });
    }
    var i = 0, dt = data;
    (function mot() { if (i >= ds.length || daTaiNen !== dt) return; CTP.ve.taiTruoc(ds[i++]); setTimeout(mot, 400); })();
  }
  function veNen(moTa, xong) {
    var k = JSON.stringify(moTa) + cv.width;
    if (k === nenKhoa) return;
    nenKhoa = k; nenSan = false;
    CTP.ve.nen(cv, moTa, cv.width, cv.height, function () { if (xong) xong(); nenXong(); });
    taiTruocNen();
  }
  function pct(v) { return (v * 100) + "%"; }
  var chumSang = CTP.chumSang;
  function laIconGoiY(d, v) {
    if (!CTP.laDauSang(v.icon)) return false;
    // Hình sao trong đáp án STAR và chiếc kẹp tóc là vật thể của câu chuyện.
    return !(d.nhan && d.nhan.en === "STAR") && !(data.ma === "truyen-2" && st.canh === "vuon-ngoai" && d.id === "kep-toc");
  }

  function veCanh() {
    var c = data.canh[st.canh], x = L.xemCanh(data, st);
    tenCanh.textContent = U.t(c.ten);
    // Season 4: cảnh có "nhac" riêng (màn hành động dồn dập: s4-N-nhanh) thì đổi chủ đề nhạc; cảnh khác về nhạc của chương. Cùng chủ đề thì audio.js bỏ qua.
    if (c.nhac || data._nhacCanh) { data._nhacCanh = !!c.nhac; CTP.audio.nhac(c.nhac || (CTP.audio.chuDe ? CTP.audio.chuDe(data) : (data.nhac || "dong"))); }
    nutBd.style.display = "inline-block";
    veNen(x.nen);
    CTP.hu.dat(san, x.nen && x.nen.anh);              // 30/11: mưa, lửa, mặt nước… chồng lên tranh
    lopVat.innerHTML = "";
    x.toi.forEach(function (v) {
      var t = el("div", "toi");
      t.style.left = pct(v.x); t.style.top = pct(v.y); t.style.width = pct(v.w); t.style.height = pct(v.h);
      lopVat.appendChild(t);
    });
    // Điểm chưa khám phá nằm trên điểm đã chạm; ô nhỏ nằm trên ô lớn bao quanh nó.
    var con = L.viecCon(data, st);
    loiCon = L.loiDi(data, st); loiGan = con.length ? null : L.loiGan(loiCon);
    loiQua = con.length && con[0].k === "cham" && (L.tim(c.diem_cham, con[0].hs) || {}).di_toi === "*" ? con[0].hs : null;   // 7/12: màn đã hết việc thì mũi tên dẫn tới chỗ còn việc có chùm sáng, mũi tên khác mờ đi
    x.hs.slice().sort(function (a, b) { return (a.lan ? 0 : 1) - (b.lan ? 0 : 1) || b.d.w * b.d.h - a.d.w * a.d.h; }).forEach(function (h) { lopVat.appendChild(taoHs(h)); });
    x.o.forEach(function (o) {
      if (o.xong) return;
      var d = o.d, e = el("div", "o-phep");
      e.style.left = pct(d.x); e.style.top = pct(d.y); e.style.width = pct(d.w); e.style.height = pct(d.h);
      e.setAttribute("data-tha", "o:" + d.id);
      e.id = "o-" + d.id;
      // vòng sáng trung tính: không lộ phép đúng, bé tự chọn trang phép (VIEC-ENGINE 9)
      e.appendChild(el("div", "o-chum-sang", chumSang()));
      for (var hi = 0; hi < 6; hi++) {                 // hạt sáng bay lên
        var hat = el("div", "hat"); hat.style.left = (18 + hi * 13) + "%"; hat.style.animationDelay = (hi * 0.47) + "s"; e.appendChild(hat);
      }
      e.onclick = function () { if (ban) return; CTP.audio.sfx("cham"); chonPhepChoO(d); };
      lopVat.appendChild(e);
      if (!daSoiO[st.canh + "|" + d.id] && hdBatBuoc("soi_o")) { daSoiO[st.canh + "|" + d.id] = 1; daXongHd("soi_o"); oCanSoi = e.id; }
    });
    if (oCanSoi) { var oS = oCanSoi; oCanSoi = null; setTimeout(function () { choSoiO = oS; soiOCho(); }, 700); }
    x.manh.forEach(function (m) { lopVat.appendChild(taoManh(m)); });
    neManh();
    neNhan();
  }

  // Ảnh nhân vật vuông, cao bằng ô, hai lề trong suốt: chỉ tính phần thân ở giữa. Đo theo ô vì lúc mới vẽ ảnh có thể chưa tải xong.
  function thanNV(e) { var q = e.parentNode.getBoundingClientRect(), w = q.height * 0.42, x = q.left + q.width / 2 - w / 2; return { left: x, right: x + w, top: q.top + q.height * 0.04, bottom: q.bottom, width: w, height: q.height * 0.96 }; }

  // Giữ các mảnh chữ và chùm sáng tách nhau trên màn hẹp; tọa độ kịch bản không đổi.
  function neManh() {
    var sr = san.getBoundingClientRect(), daDat = [], le = 8;
    function giao(a, b) { return a.left < b.right + le && a.right > b.left - le && a.top < b.bottom + le && a.bottom > b.top - le; }
    function trong(a) { return a.left >= sr.left + 2 && a.right <= sr.right - 2 && a.top >= sr.top + 2 && a.bottom <= sr.bottom - 2; }
    var nhe = [], boNhe = false;                       // nhẹ: biểu tượng, mũi tên, nhân vật (chật quá thì chịu đè)
    function rong(a) {
      if (!trong(a)) return false;
      for (var i = 0; i < daDat.length; i++) if (giao(a, daDat[i])) return false;
      if (!boNhe) for (var k = 0; k < nhe.length; k++) if (a.left < nhe[k].right && a.right > nhe[k].left && a.top < nhe[k].bottom && a.bottom > nhe[k].top) return false;
      return true;
    }
    var coDinh = choi.querySelectorAll(".hs-lap, .hs-con, .hs .diem-sang, .o-chum-sang, .hud-tren .ten-canh, .hud-tren .vien-tn, .cum-nut .goc-nut");
    for (var i = 0; i < coDinh.length; i++) { var cr = coDinh[i].getBoundingClientRect(); if (cr.width && cr.height) daDat.push(cr); }
    var vn = lopVat.querySelectorAll(".hs .icon, .hs img.nv-tho");
    for (var n = 0; n < vn.length; n++) { var nr = vn[n].tagName === "IMG" ? thanNV(vn[n]) : vn[n].getBoundingClientRect(); if (nr.width && nr.height) nhe.push(nr); }
    var ms = lopVat.querySelectorAll(".manh");
    for (var j = 0; j < ms.length; j++) {
      var m = ms[j], noi = m.firstElementChild;
      if (!noi) continue;
      var goc = m.getBoundingClientRect(), r = noi.getBoundingClientRect(), badge = noi.querySelector(".sang-manh");
      var a = { left: r.left, right: r.right, top: r.top - 6, bottom: r.bottom + 6 };
      if (badge) { var br = badge.getBoundingClientRect(); a.left = Math.min(a.left, br.left); a.right = Math.max(a.right, br.right); a.top = Math.min(a.top, br.top - 6); a.bottom = Math.max(a.bottom, br.bottom + 6); }
      var key = data.ma + "/" + st.canh + "/" + sanW + "/" + sanH + "/" + m.id, cu = viTriManh[key], tot = null;
      function thu(dx, dy) { var b = { left: a.left + dx, right: a.right + dx, top: a.top + dy, bottom: a.bottom + dy }; if (!rong(b)) return false; tot = { dx: dx, dy: dy, box: b }; return true; }
      for (var lan = 0; !tot && lan < 2; lan++) {
        boNhe = lan === 1;
        if (cu) thu(sr.left + cu.x - goc.left, sr.top + cu.y - goc.top);
        if (!tot) thu(0, 0);
        for (var vong = 1; !tot && vong <= 14; vong++) {
          var khoang = vong * 16;
          for (var huong = 0; !tot && huong < 16; huong++) { var g = huong * Math.PI / 8; thu(Math.cos(g) * khoang, Math.sin(g) * khoang); }
        }
      }
      if (!tot) for (var y = sr.top + 10; !tot && y + a.bottom - a.top < sr.bottom - 2; y += 16) for (var x = sr.left + 10; !tot && x + a.right - a.left < sr.right - 2; x += 16) thu(x - a.left, y - a.top);
      if (tot) {
        var px = goc.left - sr.left + tot.dx, py = goc.top - sr.top + tot.dy;
        m.style.left = px + "px"; m.style.top = py + "px";
        viTriManh[key] = { x: px, y: py }; daDat.push(tot.box);
      } else daDat.push(a);
    }
  }

  // 7/12: nhãn tự lùi vào trong tranh và tránh nhãn khác, chùm sáng, mũi tên, mảnh chữ, tên cảnh, ô đếm.
  // Nhãn đang thoáng thì đứng yên; chỉ dời quanh điểm của nó (ngang, lên xuống một dòng, hoặc sang phía bên kia điểm).
  function neNhan() {
    var ds = lopVat.querySelectorAll(".hs .nhan");
    if (!ds.length) return;
    var sr = san.getBoundingClientRect(), cr = choi.getBoundingClientRect(), vat = [], nh = [];
    var bien = { l: Math.max(sr.left, cr.left) + 4, r: Math.min(sr.right, cr.right) - 4, t: Math.max(sr.top, cr.top) + 4, b: Math.min(sr.bottom, cr.bottom) - 4 };
    function hop(e) { var q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom }; }
    function them(chon, nang) {
      var q = choi.querySelectorAll(chon);
      for (var i = 0; i < q.length; i++) { var a = hop(q[i]); if (a.r > a.l && a.b > a.t) { a.nang = nang; a.dt = (a.r - a.l) * (a.b - a.t); vat.push(a); } }
    }
    them(".hud-tren .ten-canh, .hud-tren .vien-tn", 3);
    them(".hs-lap, .hs-con, .hs .icon, .o-chum-sang, .manh > *", 2);
    var nv = lopVat.querySelectorAll(".hs img.nv-tho");
    for (var k = 0; k < nv.length; k++) { var th = thanNV(nv[k]); if (th.width) vat.push({ l: th.left, r: th.right, t: th.top, b: th.bottom, nang: 1.2, dt: th.width * th.height }); }
    function giao(a, b) { return Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t)); }
    function doi(a, x, y) { return { l: a.l + x, r: a.r + x, t: a.t + y, b: a.b + y }; }
    function vao(a) {                                   // kéo hộp vào trong tranh
      var x = a.l < bien.l ? bien.l - a.l : a.r > bien.r ? Math.max(bien.l - a.l, bien.r - a.r) : 0;
      var y = a.t < bien.t ? bien.t - a.t : a.b > bien.b ? bien.b - a.b : 0;
      return { x: x, y: y };
    }
    function phat(n, a) {
      var dt = (a.r - a.l) * (a.b - a.t), p = 0;
      vat.forEach(function (v) { p += v.nang * giao(a, v) / Math.min(dt, v.dt); });
      nh.forEach(function (m) { if (m !== n) p += 3 * giao({ l: a.l - 3, r: a.r + 3, t: a.t - 3, b: a.b + 3 }, m.a) / dt; });
      return p;
    }
    for (var i = 0; i < ds.length; i++) {
      var g = hop(ds[i]), c = ds[i].parentNode.getBoundingClientRect(), d = vao(g);
      if (g.r > g.l) nh.push({ e: ds[i], goc: g, cha: c, x: d.x, y: d.y, a: doi(g, d.x, d.y) });
    }
    for (var vong = 0; vong < 4; vong++) {
      var co = false;
      nh.forEach(function (n) {
        var hien = phat(n, n.a);
        if (hien < 0.05) return;
        var cao = n.goc.b - n.goc.t, rong = n.goc.r - n.goc.l, duoi = n.goc.t > n.cha.top + n.cha.height / 2;
        var kia = duoi ? n.cha.top - 6 - n.goc.b : n.cha.bottom + 6 - n.goc.t, het = duoi ? 1 : -1;
        var tot = null, it = hien + 0.0001;
        [0, het * (cao + 5) / 2, het * (cao + 5), -het * (cao + 5) / 2, kia].forEach(function (y) {
          for (var b = -10; b <= 10; b++) {
            var a = doi(n.goc, b * rong / 16, y), v = vao(a), x = b * rong / 16 + v.x, yy = y + v.y;
            a = doi(n.goc, x, yy);
            var f = phat(n, a) + 0.15 * Math.abs(x) / rong + (y === kia ? 0.08 : 0.05 * Math.abs(yy) / cao);
            if (f < it) { it = f; tot = { x: x, y: yy, a: a }; }
          }
        });
        if (tot && (Math.abs(tot.x - n.x) > 0.5 || Math.abs(tot.y - n.y) > 0.5)) { n.x = tot.x; n.y = tot.y; n.a = tot.a; co = true; }
      });
      if (!co) break;
    }
    nh.forEach(function (n) { if (n.x || n.y) n.e.style.transform = "translate(-50%, " + (n.e.classList.contains("duoi") ? "100%" : "-100%") + ") translate(" + Math.round(n.x) + "px, " + Math.round(n.y) + "px)"; });
  }

  var loiCon = {}, loiGan = null, loiQua = null;
  function taoHs(h) {
    var d = h.d, e = el("div", "hs" + (d.di_toi ? " di" : "") + (d.can_vat && !h.da_dung ? " cho-vat" : ""));
    e.style.left = pct(d.x); e.style.top = pct(d.y); e.style.width = pct(d.w); e.style.height = pct(d.h);
    e.id = "hs-" + d.id;
    e.setAttribute("data-tha", "hs:" + d.id);
    var v = d.ve || {};
    var nvId = v.nv || (v.tranh ? nvTheoTranh(v.tranh) : null), a = nvId ? anhNV(nvId) : null;
    if (a && !v.giu_dang && (a.tranh || !v.icon)) v = { tranh: a.tranh || v.tranh, icon: a.icon, loc: a.loc, co: v.co, hien_nhan: v.hien_nhan };
    if (v.tranh) {
      var anhHs = taoAnhNV(v); anhHs.className = "nv-tho";
      if (nvId) { e.setAttribute("data-nv", nvId); anhHs.setAttribute("data-goc", v.tranh); }   // 11/12: để đổi tư thế theo câu thoại anhHs.style.animationDelay = (-Math.random() * 4).toFixed(2) + "s";   // 30/11: NPC thở, nhún nhẹ
      if (v.hi) {
        // 22/12 khuya: ô chạm bám theo thân hình; ảnh vuông đặt trong một khung bọc, lệch dx, dy so với ô; lật gương, xoay ở khung bọc để không đè nhịp thở của ảnh
        var boc = el("span", "nv-boc");
        boc.style.height = (v.hi * 100).toFixed(2) + "%"; boc.style.left = ((v.dx || 0) * 100).toFixed(2) + "%"; boc.style.top = ((v.dy || 0) * 100).toFixed(2) + "%";
        var bien = (v.xoay ? "rotate(" + v.xoay + "deg) " : "") + (v.lat ? "scaleX(-1)" : "");
        if (bien) boc.style.transform = bien;
        boc.appendChild(anhHs); e.appendChild(boc);
      } else e.appendChild(anhHs);
    } else if (v.icon || d.di_toi) {
      var coIc = Math.round((v.co || Math.min(d.w * 16 / 9, d.h) * 0.8) * sanH);
      var laChu = v.icon && /^[A-Z][A-Z _]*$/.test(v.icon);   // 3/12: điểm chạm chỉ là chữ cái → mảnh chữ cổ
      var ic = v.icon ? (!nvId && laIconGoiY(d, v) ? el("div", "icon diem-sang", chumSang()) : laChu ? el("div", "icon chu-cai-hs", esc(v.icon)) : el("div", "icon emoji", CTP.hinhVatDiemCham(data, d, v, st.canh) || esc(v.icon))) : el("div", "icon", CTP.svg("muiten", Math.min(96, coIc)));
      ic.style.fontSize = (laChu ? Math.max(18, Math.min(coIc * 0.55, 44)) : coIc) + "px";
      e.appendChild(ic);
    }
    if (!v.tranh && !v.icon && !d.di_toi && L.conViec(data, st, h)) e.appendChild(el("div", "hs-lap", chumSang()));   // vật đã vẽ sẵn trong tranh: chùm sáng tới khi hết việc ở đó (6/12: trước đây tắt sau lần chạm đầu, và điểm ve.an không bao giờ có)
    // 6/12: nhân vật, đồ vật đã chạm một lần mà còn chờ người chơi (thử thách chưa qua, hoặc cần một vật đang có trong túi): chùm sáng nhỏ phía trên
    else if ((v.tranh || v.icon) && !d.di_toi && h.lan && !e.querySelector(".chum-sang") &&
      ((d.thu_thach && !h.tt_xong) || (!h.da_dung && [].concat(d.can_vat || []).some(function (ma) { return st.tui[ma] > 0; })))) e.appendChild(el("div", "hs-con" + (v.tranh && !v.hien_nhan ? "" : " canh-vat"), chumSang()));
    else if (v.tranh && !d.di_toi && (CTP.CAU_HINH && CTP.CAU_HINH.dauNhanVat ? CTP.CAU_HINH.dauNhanVat(L, data, st, h) : L.nhanVatCho(data, st, h))) e.appendChild(el("div", "hs-con", chumSang()));
    if (d.di_toi && !v.tranh) {
      if (!v.icon && d.x + d.w / 2 < 0.3) e.className += " trai";            // lối ra bên trái: mũi tên quay sang trái
      if (d.di_toi === "*" ? loiQua === d.id : loiGan === d.id) e.appendChild(el("div", "hs-con loi-di", chumSang()));
      else if (d.di_toi !== "*" && !loiCon[d.id]) e.className += " het-viec";
    }
    if (d.nhan && (d.di_toi || v.hien_nhan)) e.appendChild(el("div", "nhan" + (v.nhan_duoi ? " duoi" : ""), esc(U.t(d.nhan))));
    e.onclick = function () {
      if (ban) return;
      CTP.audio.sfx("cham");
      e.className += " lac";
      CTP.bus.emit("cham", { hs: d.id });
      xuLy(L.cham(data, st, d.id));
    };
    return e;
  }

  function taoManh(m) {
    var d = m.d, e = el("div", "manh");
    e.style.left = pct(d.x); e.style.top = pct(d.y);
    e.id = "m-" + d.id;
    var o;
    if (m.tt === "hien") o = el("div", "giay", esc(d.chu) + '<span class="sang-manh">' + chumSang() + '</span>');
    else if (m.tt === "cham") o = el("div", "lap-lanh chum-chi-diem", chumSang());
    else if (m.tt === "lat") o = el("div", "vo-manh" + (CTP.laDauSang(d.lo.icon) ? " chum-che" : " emoji"), CTP.laDauSang(d.lo.icon) ? chumSang() : esc(d.lo.icon || "🍂"));
    else if (m.tt === "vat") o = el("div", "lap-lanh", "?");
    else return e;
    o.onclick = function (ev) {
      ev.stopPropagation();
      if (ban) return;
      if (m.tt === "lat") { var lan = phien, canh = st.canh; CTP.audio.sfx("lat"); o.className += " lat-di"; setTimeout(function () { if (lan === phien && st.canh === canh) xuLy(L.chamManh(data, st, d.id)); }, 380); return; }
      xuLy(L.chamManh(data, st, d.id));
    };
    e.appendChild(o);
    return e;
  }

  // Bản đồ vùng. chonNut: mảng id nút đang chờ chọn (lựa chọn trên bản đồ)
  function veBanDo(chonNut) {
    var bd = data.ban_do || {};
    cheDo = "ban_do";
    tenCanh.textContent = U.t(bd.ten) || U.tt("Bản đồ", "Map");
    nutBd.style.display = "none";
    nenKhoa = "";
    veNen(bd.nen, function () { CTP.ve.duong(cv, bd.diem || [], bd.duong || [], cv.width, cv.height); });
    CTP.hu.dat(san, bd.nen && bd.nen.anh);
    nenKhoa = "bd";   // đã vẽ thêm đường lên nền
    lopVat.innerHTML = "";
    if (tayEl && tayEl.parentNode) tayEl.parentNode.removeChild(tayEl);   // 5/12: bàn tay gợi ý của cảnh không được nằm lại trên bản đồ
    var mo = L.canhMo(data, st);
    var dichChon = {}, coDiemMo = false, coTrenBd = {};
    if (chonNut) chonNut.forEach(function (n) { var cs = data.nut[n].canh || []; if (cs.length) dichChon[cs[0]] = n; });
    veTienDo(bd);
    (bd.diem || []).forEach(function (p) {
      if (p.khi && !L.dung(data, st, p.khi)) return;
      var c = data.canh[p.canh], nut = c ? c.nut : null;
      var lop = "khoa";
      if (chonNut) { if (dichChon[p.canh]) lop = "lua"; else if (nut && st.nut_xong[nut]) lop = "xong"; }
      else if (mo.indexOf(p.canh) >= 0) lop = "mo";
      else if (nut && st.nut_xong[nut]) lop = "xong";
      var e = el("div", "diem-bd " + lop);
      e.setAttribute("data-canh", p.canh);
      e.style.zIndex = String(lop === "lua" ? 4 : lop === "mo" ? (CTP.laDauSang(p.icon) ? 3 : 2) : lop === "xong" ? 1 : 0);
      e.style.left = pct(p.x); e.style.top = pct(p.y);
      e.appendChild(el("div", "tron emoji", CTP.laDauSang(p.icon) ? '<span class="map-chum-sang">' + chumSang() + '</span>' : esc(p.icon || "📍")));
      e.appendChild(el("div", "ten", esc(U.t(p.ten || (c && c.ten)))));
      e.onclick = function () {
        if (ban) return;
        if (lop === "lua") { CTP.audio.sfx("chon"); vaoNgay = true; xuLy(L.chon(data, st, dichChon[p.canh])); return; }
        if (lop === "mo") { CTP.audio.sfx("mo"); cheDo = "canh"; xuLy(L.vaoCanh(data, st, p.canh)); return; }
        CTP.audio.sfx("sai");
        U.bao(lop === "xong" ? { vi: "Chỗ này xong rồi!", en: "All done here!" } : { vi: "Chưa tới được chỗ này.", en: "You can’t go here yet." });
      };
      lopVat.appendChild(e);
      if (lop === "mo") coDiemMo = true;
      coTrenBd[p.canh] = 1;
    });
    // 5/12 (sửa kẹt): cảnh của chặng đang đi không có điểm trên bản đồ (nhánh lựa chọn, cảnh phụ…) mà bé lỡ bấm nút Bản đồ
    // thì bản đồ không còn chỗ nào sáng. Hiện nút sáng "Quay lại" đưa về cảnh đang chơi (hoặc cảnh đầu của chặng).
    var dangO = st.canh && mo.indexOf(st.canh) >= 0 && !coTrenBd[st.canh];
    if (!chonNut && mo.length && (!coDiemMo || dangO)) {
      var canhVe = st.canh && mo.indexOf(st.canh) >= 0 ? st.canh : mo[0], cv2 = data.canh[canhVe] || {};
      var nv = el("button", "nut-ve-canh", "<span class='emoji'>↩</span> " + esc(U.t({ vi: "Quay lại", en: "Back to" })) + ": " + esc(U.t(cv2.ten) || canhVe));
      nv.onclick = function () { if (ban) return; CTP.audio.sfx("mo"); cheDo = "canh"; xuLy(L.vaoCanh(data, st, canhVe)); };
      lopVat.appendChild(nv);
    }
  }

  // Chấm tiến độ trên bản đồ: mỗi vùng (chặng) một chấm, đổi màu khi xong. ban_do.vung khai thì dùng,
  // không thì tự chia theo tiền tố mã nút (th1, th1-o-lai → "th1").
  var MAU_VUNG = ["#7fb7e6", "#e89b4f", "#f2c94c", "#ef8fb1", "#8bc48a", "#b39ddb", "#4fc3c8"];
  C.cacVung = function () {
    var bd = data.ban_do || {};
    if (bd.vung && bd.vung.length) return bd.vung;
    var ds = [], tim = {};
    data.so_do.nut.forEach(function (n) {
      var t = n.id.split("-")[0];
      if (!tim[t]) { tim[t] = { id: t, nut: [] }; ds.push(tim[t]); }
      tim[t].nut.push(n.id);
    });
    return ds;
  };
  function ttVung(v) {
    var nuts = v.nut || [];
    if (v.xong_khi) return L.dung(data, st, v.xong_khi) ? "xong" : nuts.indexOf(st.nut) >= 0 ? "dang" : "chua";
    if (nuts.indexOf(st.nut) >= 0 && !st.nut_xong[st.nut]) return "dang";
    var vao = nuts.filter(function (n) { return st.lich_su.indexOf(n) >= 0; });
    if (!vao.length) return "chua";
    for (var i = 0; i < vao.length; i++) if (!st.nut_xong[vao[i]]) return "dang";
    return "xong";
  }
  function veTienDo(bd) {
    var vs = C.cacVung(), hang5 = el("div", "tien-do");
    vs.forEach(function (v, i) {
      var tt = ttVung(v), mau = v.mau || MAU_VUNG[i % MAU_VUNG.length];
      var c = el("div", "cham-td " + tt + " emoji", tt === "xong" ? "✓" : esc(v.icon && !CTP.laDauSang(v.icon) ? v.icon : String(i + 1)));
      c.style.borderColor = mau;
      if (tt === "xong") c.style.background = mau;
      if (v.ten) c.title = U.t(v.ten);
      hang5.appendChild(c);
      if (v.x !== undefined && tt === "xong") {     // vùng khai tọa độ: tô một vệt màu lên bản đồ
        var vet = el("div", "vet-vung");
        vet.style.left = pct(v.x); vet.style.top = pct(v.y); vet.style.background = mau;
        lopVat.appendChild(vet);
      }
    });
    lopVat.appendChild(hang5);
  }

  function veThanh() {
    // phép đã sáng
    thanhPhep.innerHTML = "";
    for (var p in data.phep) {
      if (!st.phep[p]) continue;
      (function (p) {
        var ph = data.phep[p], icPhep = CTP.iconPhep && CTP.iconPhep(p, 50);
        var o = el("div", "o-vat phep" + (icPhep ? "" : " emoji"), icPhep || esc(ph.icon));   // 30/11: icon minh họa tám hệ phép
        o.title = ph.en;
        U.keo(o, {
          ghost: (CTP.iconPhep && CTP.iconPhep(p, 44)) || esc(ph.icon), du_lieu: p,
          khiCham: function () { CTP.audio.sfx("trang"); CTP.soChu.mo("phep"); },
          khiTha: function (dich) {
            var t = dich ? dich.getAttribute("data-tha") : "";
            if (t && t.indexOf("o:") === 0) xuLy(L.dungPhep(data, st, t.slice(2), p));
            else U.bao({ vi: "Kéo trang phép thuật vào vầng sáng trong cảnh nhé.", en: "Drag the magic page to the glowing ring." });
          }
        });
        thanhPhep.appendChild(o);
      })(p);
    }
    // túi đồ
    tui.innerHTML = "";
    for (var ma in data.vat_pham) {
      if (!(st.tui[ma] > 0)) continue;
      (function (ma) {
        var v = data.vat_pham[ma], o = el("div", "o-vat emoji " + v.loai, CTP.hinhVat(data, ma));
        o.id = "vat-" + ma;
        if (v.loai === "TIEU-HAO") o.appendChild(el("div", "so", String(st.tui[ma])));
        U.keo(o, {
          ghost: CTP.hinhVat(data, ma), du_lieu: ma,
          khiCham: function () { CTP.audio.sfx("nut"); moTui(ma); },
          khiTha: function (dich) {
            var t = dich ? dich.getAttribute("data-tha") : "";
            if (hdVat && hdVat.ma === ma && hdVat.gioiThieu) { hdVat.daTha = true; goHdVat(); setTimeout(kiemHdVat, 600); }   // hướng dẫn dùng vật: thả là gỡ lớp tối
            if (!st.canh || cheDo !== "canh") { U.bao({ vi: "Vào cảnh rồi mới dùng được.", en: "Go into a place to use it." }); return; }
            if (t.indexOf("o:") === 0) xuLy(L.dungVat(data, st, ma, { o: t.slice(2) }));
            else if (t.indexOf("hs:") === 0) xuLy(L.dungVat(data, st, ma, { hs: t.slice(3) }));
            else xuLy(L.dungVat(data, st, ma, null));
          }
        });
        tui.appendChild(o);
      })(ma);
    }
    [[khayTui, tui], [khayPhep, thanhPhep]].forEach(function (x) {
      if (!x[0]) return;
      var n = x[1].children.length;
      x[0].classList.toggle("rong", !n);
      x[0].querySelector(".gon-so").textContent = n ? String(n) : "";
      setTimeout(x[0]._kep, 0);
    });
    var cho = L.tuChoGhep(data, st).length, cd = nutSo.querySelector(".cham-do");
    if (cd) cd.parentNode.removeChild(cd);
    if (cho) nutSo.appendChild(el("span", "cham-do", String(cho)));
    nutSo.classList.toggle("nhay", !!cho); nutSo.classList.remove("sang-vang");
    if (nutSo.parentNode) nutSo.parentNode.classList.toggle("co-viec", !!cho);   // có chữ chờ ghép: nút góc rõ hẳn
    var mn = choi && choi.querySelector(".nut-menu"); if (mn) mn.classList.remove("co-bao");   // Từ Điển đã ra nút riêng, tự báo số chữ chờ ghép
    vienManh.querySelector(".so").textContent = Object.keys(st.manh).length;
    vienTu.querySelector(".so").textContent = Object.keys(st.tu).length;
    setTimeout(neGoc, 0);
  }

  var TEN_LOAI = { "DUNG-CU": { vi: "Dụng cụ", en: "Tool" }, "CHIA": { vi: "Vật quan trọng", en: "Key item" }, "TIEU-HAO": { vi: "Dùng một lần", en: "One use" }, "KY-VAT": { vi: "Kỷ vật", en: "Keepsake" }, "LIEN-TRUYEN": { vi: "Báu vật", en: "Treasure" } };
  function theVat(ma) {
    var v = data.vat_pham[ma], td = L.tacDung(data, st, v);
    var h = "<div class='icon-to emoji'>" + CTP.hinhVat(data, ma) + "</div><div class='dong-to'>" + esc(tenVat(v)) +
      (anTen(v) ? "" : " <button class='nut-tron emoji' id='doc-vat'>🔊</button>") + "</div>";
    if (anTen(v)) h += "<div class='dong'><small>" + esc(U.t({ vi: "Ghép xong từ trong Từ Điển để biết tên món đồ này nhé!", en: "Spell this word to learn its name!" })) + "</small></div>";
    if (CTP.coViet()) h += "<div class='dong'><b>" + esc(v.vi) + "</b></div>";
    h += "<div class='dong'><small>" + esc(U.t(TEN_LOAI[v.loai])) + (v.loai === "TIEU-HAO" ? U.tt(" · còn ", " · left: ") + st.tui[ma] : "") + "</small></div>";
    if (v.mo_ta) h += "<div class='dong'>" + esc(U.t(v.mo_ta)) + "</div>";
    var nut = [];
    var dungDuoc = ["soi", "chi_duong", "loe", "doc_lai", "mo_tranh", "hanh_dong", "so_chu"].indexOf(td.loai) >= 0;
    if (dungDuoc) nut.push({ chu: U.tt("Dùng", "Use"), kieu: "chinh", fn: function () {
      if (td.loai === "so_chu") { CTP.soChu.mo(); return; }
      if (!st.canh && td.loai !== "doc_lai" && td.loai !== "mo_tranh") { U.bao({ vi: "Vào cảnh rồi mới dùng được.", en: "Go into a place to use it." }); return; }
      xuLy(L.dungVat(data, st, ma, null));
    } });
    nut.push({ chu: U.tt("Đóng", "Close") });
    U.hop("", h, nut, { bamNgoai: true });
    var b = document.getElementById("doc-vat");
    if (b) b.onclick = function () { CTP.audio.doc(v.en); };
    if (!anTen(v)) CTP.audio.doc(v.en);
  }

  function chonPhepChoO(o) {
    var ds = [], p;
    for (p in data.phep) if (st.phep[p]) ds.push({ k: "phep", id: p, icon: data.phep[p].icon, ten: data.phep[p].en });
    Object.keys(st.tui).filter(function (ma) { return [].concat(o.vat || []).indexOf(ma) >= 0; }).forEach(function (ma) { if (st.tui[ma] > 0) ds.push({ k: "vat", id: ma, icon: data.vat_pham[ma].icon, ten: data.vat_pham[ma].en }); });
    // Ô phép có thể phủ kín một nhân vật/đồ vật: vẫn cho khám phá qua cùng bảng chọn.
    var biPhu = L.xemCanh(data, st).hs.filter(function (h) {
      var d = h.d;
      return (!h.lan || d.lan_sau || !d.mot_lan) && d.x >= o.x && d.y >= o.y && d.x + d.w <= o.x + o.w + 0.001 && d.y + d.h <= o.y + o.h + 0.001;
    });
    if (!ds.length && biPhu.length === 1) { xuLy(L.cham(data, st, biPhu[0].d.id)); return; }
    biPhu.forEach(function (h) {
      var d = h.d, v = d.ve || {}, nv = data.nhan_vat[v.nv || nvTheoTranh(v.tranh)] || {};
      ds.push({ k: "cham", id: d.id, icon: v.icon || nv.icon || "🔍", ten: U.t(d.nhan || nv.ten || { vi: "Khám phá", en: "Explore" }), tranh: v.tranh || nv.tranh });
    });
    if (!ds.length) { xuLy([{ k: "goi_y", text: o.goi_y || { vi: "Chỗ này cần phép thuật. Tìm đủ từ để trang phép thuật sáng lên nhé!", en: "This needs magic. Find all the words to light up the magic page!" } }]); return; }
    var w = el("div", "hop");
    w.appendChild(el("h3", "", esc(U.tt("Dùng phép thuật nào?", "Which magic will you use?"))));
    var hang2 = el("div", "hang-the"), dong;
    ds.forEach(function (x) {
      var t = el("div", "the-chon");
      if (x.k === "cham") t.setAttribute("data-hs", x.id);
      t.appendChild(el("div", "icon emoji", x.tranh ? '<img src="img/nv/' + esc(x.tranh) + '.png" alt="" width="86" height="86" style="object-fit:contain">' : x.k === "vat" ? CTP.hinhVat(data, x.id) : (CTP.iconPhep && CTP.iconPhep(x.id, 86)) || esc(x.icon)));
      t.appendChild(el("div", "t1", esc(x.ten)));
      t.onclick = function () {
        dong();
        if (x.k === "cham") xuLy(L.cham(data, st, x.id));
        else if (x.k === "phep") xuLy(L.dungPhep(data, st, o.id, x.id));
        else xuLy(L.dungVat(data, st, x.id, { o: o.id }));
      };
      hang2.appendChild(t);
    });
    w.appendChild(hang2);
    dong = U.phu(w, { bamNgoai: true });
  }

  // ---------- Hàng sự kiện ----------
  function xuLy(ev) {
    if (!ev || !ev.length) { ve(); return; }
    for (var i = 0; i < ev.length; i++) hang.push(ev[i]);
    if (!ban) chay();
  }
  C.xuLy = xuLy;

  function chay() {
    if (!hang.length) {
      ban = false; luu(); ve();
      // còn lựa chọn đang chờ mà chưa hiện thẻ (ví dụ sự kiện đến lệch thứ tự) thì hiện ngay, bé không bị kẹt
      if (st && st.cho_chon && !st.ket && !document.querySelector(".the-chon, .diem-bd.lua")) hienLuaChon();
      return;
    }
    ban = true;
    var e = hang.shift();
    var lan = phien;
    var tiep = function () { setTimeout(function () { if (lan === phien) chay(); }, 0); };
    switch (e.k) {
      case "thoai": thoai(e.dong, tiep); return;
      case "nhan": nhanVat(e, tiep); return;
      case "mat": veThanh(); tiep(); return;
      case "lo_manh": if (cheDo === "canh" && st.canh) veCanh(); CTP.audio.sfx("lat"); tiep(); return;
      case "nhat_manh": bayManh(e, tiep); return;
      case "du_manh":
        if (hdBatBuoc("bb_ghep")) { veThanh(); CTP.audio.sfx("sang"); bayTuDien(e.tu, tiep); return; }   // 30/11: Truyện 1, từ đầu tiên
        veThanh(); CTP.audio.sfx("sang"); lanDau("du_manh", function () { soiEl(nutSo, "📖"); });
        U.bao({ vi: "Đủ mảnh chữ " + data.tu[e.tu].en.toUpperCase() + " rồi! Mở Từ Điển 📖 để ghép nhé.", en: "You have all the pieces of " + data.tu[e.tu].en.toUpperCase() + "! Open the Dictionary." }, 3200);
        tiep(); return;
      case "am": CTP.audio.sfx(e.ten); tiep(); return;
      case "hieu_ung": hieuUng(e.hu); setTimeout(tiep, 500); return;
      case "goi_y": if (goiYDaXong(e.text)) { tiep(); return; } U.bao(e.text, 3200); if (e.can) chiVat(e.can); tiep(); return;
      case "doc": CTP.audio.doc(e.text); tiep(); return;
      case "tranh": U.xemTranh(e.tranh, null, tiep, data, e.ma); return;
      case "di": cheDo = "canh"; nenKhoa = ""; ve(); choNen(tiep); return;
      case "ban_do": cheDo = "ban_do"; ve(); tiep(); return;
      case "nut": tiep(); return;
      case "vao_nut": {
        var bd = data.ban_do || {}, coDiem = false;
        (bd.diem || []).forEach(function (p) { if (p.canh === e.canh) coDiem = true; });
        var ngay = vaoNgay; vaoNgay = false;
        if (e.thang || !coDiem || ngay) { cheDo = "canh"; hang.unshift.apply(hang, L.vaoCanh(data, st, e.canh)); tiep(); return; }
        cheDo = "ban_do"; ve();
        U.bao({ vi: "Chạm vào chỗ đang sáng trên bản đồ để đi tiếp.", en: "Tap the glowing place on the map." });
        tiep(); return;
      }
      case "xong_nut": CTP.bus.emit("xong_nut", { id: e.id }); luu(); tiep(); return;
      case "lua_chon": if (!st.cho_chon || document.querySelector(".the-chon")) { tiep(); return; } hienLuaChon(); return;
      case "da_chon": CTP.audio.sfx("chon"); tiep(); return;
      case "ket": ghiXuyen(e); hienKet(e.id); return;
      case "phep": phepBay(e, tiep); return;
      case "phep_sai": CTP.audio.sfx("sai"); var oe = document.getElementById("o-" + e.o); if (oe) oe.className += " lac"; CTP.bus.emit("sai", { tu: e.phep }); tiep(); return;
      case "dung_vat": CTP.audio.sfxHoac("vat_" + e.ma, "nhan"); veThanh(); tiep(); return;
      case "tra": veThanh(); U.bao({ vi: "Đã trả " + data.vat_pham[e.ma].en + " về đúng chủ.", en: "You gave the " + data.vat_pham[e.ma].en + " back." }); tiep(); return;
      case "chua_qua": tiep(); return;
      case "chi": chiTay(e.x, e.y); tiep(); return;
      case "loe": loe(e.ds); setTimeout(tiep, 600); return;
      case "thu_thach": CTP.thuThach.mo(data, st, e.canh || st.canh, e.hs, function (xong) {
          if (xong) hang = L.thuThachXong(data, st, e.hs, e.canh || st.canh).concat(hang);
          tiep();
        }); return;
      case "thu_thach_xong": CTP.audio.sfx("sang"); CTP.bus.emit("phep", { phep: "" }); tiep(); return;
      case "doc_lai": docLai(e.tu, tiep); return;
      case "mo_so_chu": CTP.soChu.mo(); tiep(); return;
      case "tu_sang": CTP.bus.emit("tu_dung", { tu: e.tu }); var hs = CTP.hoSo(); var en = data.tu[e.tu].en; hs.tu[en] = (hs.tu[en] || 0) + 1; CTP.luuHoSo(); luu(); tiep(); return;
      case "phep_sang": phepSang(e.phep, tiep); return;
      case "hop_san": {                                   // Season 3: chồng các trang gốc thành trang mới (hop-thanh.js)
        var xongHop = function () { hang = L.hopThanh(data, st, e.phep, data.phep[e.phep].hop).ev.concat(hang); tiep(); };
        if (!st.cho_hop || !st.cho_hop[e.phep]) tiep();
        else if (CTP.hopThanh) CTP.hopThanh.mo(data, st, e.phep, xongHop);
        else xongHop();
        return;
      }
      case "ghep_sai": case "nghia_sai": CTP.bus.emit("sai", { tu: data.tu[e.tu] ? data.tu[e.tu].en : "" }); tiep(); return;
      case "thieu": console.warn("Thiếu vật phẩm bắt buộc ở nút", e.nut, e.ma); tiep(); return;
      case "loi": console.error(e.text); if (CTP.dev) U.bao("Lỗi dữ liệu: " + e.text); tiep(); return;
      default: tiep();
    }
  }

  // ---------- Khung thoại ----------
  function hienThi(dong) {
    var b = U.bac(), o = dong[b] || {};
    var vi = o.vi || dong.vi || "", en = o.en || dong.en || "";
    if (vi && en && vi.trim() === en.trim()) vi = "";          // câu thần chú, tiếng kêu: hai thứ tiếng như nhau thì hiện một dòng
    // 5/12: kiểu hiện thoại theo mục Ngôn ngữ của người chơi (song ngữ: tiếng Anh trước, tiếng Việt sau); dữ liệu ép "en"/"vi" thì giữ
    var kieu = o.hien && o.hien !== "ca_hai" ? o.hien : { song_ngu: "ca_hai", en: "en", vi: "vi" }[CTP.nn().thoai];
    if (kieu === "vi" && !vi) kieu = "en";
    if (kieu === "en" && !en) kieu = "vi";
    if (kieu === "ca_hai" && !en) kieu = "vi";
    if (kieu === "ca_hai" && !vi) kieu = "en";
    if (kieu === "ca_hai") return { c1: en, c2: vi, kieu: kieu, en: en };
    return { c1: kieu === "vi" ? vi : en, c2: "", kieu: kieu, en: en };
  }
  // 11/12 (người dùng: "sử dụng các tư thế của nhân vật thật sinh động và đa dạng"): câu thoại có tt (dung, noi, chi, vui, lo, ngoi, viet)
  // thì chân dung trong khung thoại và chính nhân vật đó trong cảnh đổi sang tư thế ấy khi đang nói; hết thoại thì trở lại dáng cũ.
  var TT_DUOI = /-(dung|noi|chi|vui|lo|ngoi|viet)$/;
  function tranhTuThe(d) {
    if (!d || !d.tt || !d.ai) return null;
    var nv = data.nhan_vat[d.ai], a = anhNV(d.ai);
    if (!nv || !nv.tranh || !a || a.tranh !== nv.tranh) return null;       // đang ở dạng biến thể riêng (ví dụ hoá phép): giữ nguyên
    var id = nv.tranh + "-" + d.tt;
    return CTP.khungNV && CTP.khungNV[id] ? id : null;
  }
  function traDangCanh() {
    var ds = san ? san.querySelectorAll("img[data-doi]") : [];
    for (var j = 0; j < ds.length; j++) { ds[j].src = "img/nv/" + ds[j].getAttribute("data-goc") + ".png"; ds[j].removeAttribute("data-doi"); }
  }
  function doiDangCanh(ai, id) {
    traDangCanh();
    if (!id || !san) return;
    var nv = data.nhan_vat[ai], ds = san.querySelectorAll('.hs[data-nv="' + ai + '"] img.nv-tho');
    for (var j = 0; j < ds.length; j++) {
      var goc = ds[j].getAttribute("data-goc") || "";
      // chỉ đổi khi nhân vật đang ở một tư thế cùng bộ (cùng tỉ lệ); đang ngồi thì ngồi yên, không bật dậy giữa câu
      if (!nv || goc.indexOf(nv.tranh + "-") !== 0 || !TT_DUOI.test(goc) || /-ngoi$/.test(goc) || goc === id) continue;
      ds[j].src = "img/nv/" + id + ".png"; ds[j].setAttribute("data-doi", "1");
    }
  }
  C.tranhTuThe = tranhTuThe;
  function thoai(ds, xong) {
    if (!ds || !ds.length) { xong(); return; }
    var i = 0, w = el("div", "thoai"), dong;
    function hien() {
      var d = ds[i], nv = data.nhan_vat[d.ai] || data.nhan_vat.ke || {}, laKe = !d.ai || d.ai === "ke";
      var anh = anhNV(d.ai) || {}, ttAnh = tranhTuThe(d);
      if (ttAnh) anh = { tranh: ttAnh, icon: anh.icon, loc: anh.loc };
      doiDangCanh(d.ai, ttAnh);
      var t = hienThi(d), hs = CTP.hoSo(), o2 = d[U.bac()];
      w.innerHTML = "";
      var k = el("div", "khung" + (laKe || (!anh.tranh && !anh.icon) ? " khong-anh" : ""));
      if (!laKe && (anh.tranh || anh.icon)) {
        var cd = el("div", "chan-dung");
        if (anh.tranh) cd.appendChild(taoAnhNV(anh, true));
        else cd.appendChild(el("div", "icon emoji", esc(anh.icon)));
        w._cd = cd;
      }
      if (!laKe) {
        var tn = el("div", "ten-nv", esc(U.t(nv.ten) || d.ai));
        if (nv.mau) tn.style.background = nv.mau;
        k.appendChild(tn);
      }
      var c1 = el("div", "chu1" + (laKe ? " ke" : ""), U.toTu(t.c1));
      k.appendChild(c1);
      if (t.c2) k.appendChild(el("div", "chu2", U.toTu(t.c2)));
      var nt = el("div", "nut-thoai");
      var docText = d.doc || t.en;
      var dongGiong = (d[U.bac()] && d[U.bac()].g) ? d[U.bac()] : d;      // D57: bản theo bậc có mã giọng riêng
      var coThu = CTP.audio.coThuAm(dongGiong);
      if (docText) {
        var bl = el("button", "nut-tron emoji", "🔊");
        bl.onclick = function (e) { e.stopPropagation(); if (coThu) CTP.audio.docThoai(dongGiong, t.en, d.ai); else CTP.audio.doc(docText, d.ai || "ke"); };
        nt.appendChild(bl);
      } else if (t.c1 && CTP.audio.coGiongVi()) {
        var bv = el("button", "nut-tron emoji", "🔊");
        bv.onclick = function (e) { e.stopPropagation(); CTP.audio.docVi(t.c1); };
        nt.appendChild(bv);
      }
      if ((d.vi || (o2 && o2.vi)) && (d.en || (o2 && o2.en))) {   // 5/12: một nút đổi vòng ngôn ngữ thoại: Anh + Việt → Anh → Việt
        var nnT = CTP.nn().thoai, bd = el("button", "nut-tron nut-dich" + (nnT !== "en" ? " dang" : ""), { song_ngu: "EN·VI", en: "EN", vi: "VI" }[nnT]);
        bd.title = U.t({ vi: "Đổi ngôn ngữ lời thoại", en: "Change dialogue language" });
        bd.setAttribute("aria-label", bd.title);
        bd.onclick = function (e) { e.stopPropagation(); U.vongThoai(); hien(); };
        nt.appendChild(bd);
      }
      k.appendChild(nt);
      k.appendChild(el("div", "tiep", "▼"));
      w.appendChild(k);
      if (w._cd) { w.appendChild(w._cd); w._cd = null; }   // chân dung đè lên mép trái khung thoại
      var tu = w.querySelectorAll(".tu-en");
      for (var j = 0; j < tu.length; j++) (function (x) { x.onclick = function (e) { e.stopPropagation(); CTP.audio.doc(x.getAttribute("data-doc").toLowerCase()); }; })(tu[j]);
      if (coThu && hs.cai_dat.tu_doc !== false) CTP.audio.docThoai(dongGiong, t.en, d.ai);   // thoại đã thu âm: tự đọc
      else if (d.doc) CTP.audio.doc(d.doc, d.ai || "ke");
    }
    w.onclick = function () {
      CTP.audio.sfx("nut");
      i++;
      if (i >= ds.length) { traDangCanh(); dong(); xong(); setTimeout(soiOCho, 450); return; }
      hien();
    };
    dong = U.phu(w, { trong: true, khongDong: true });
    w.parentNode.style.background = "rgba(30,24,18,.18)";
    w.parentNode.onclick = function (e) { if (e.target === w.parentNode) w.onclick(); };
    hien();
  }
  C.thoai = thoai;

  // ---------- Hiệu ứng ----------
  function toaDoSan(x, y) {
    var r = san.getBoundingClientRect();
    return { x: r.left + x * r.width, y: r.top + y * r.height };
  }
  function no(px, py, mau, n) {
    var app = document.getElementById("app");
    for (var i = 0; i < (n || 14); i++) {
      var d = el("div", "no");
      d.style.left = px + "px"; d.style.top = py + "px";
      d.style.background = mau || ["#ffd54a", "#ff8a3d", "#7fd3ff", "#ffffff"][i % 4];
      d.style.transition = "transform .8s ease-out, opacity .8s";
      d.style.animation = "none";
      app.appendChild(d);
      (function (d, i) {
        var a = i / (n || 14) * Math.PI * 2, r = 50 + Math.random() * 70;
        setTimeout(function () { d.style.transform = "translate(" + Math.cos(a) * r + "px," + Math.sin(a) * r + "px)"; d.style.opacity = "0"; }, 20);
        setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 900);
      })(d, i);
    }
  }
  C.no = no;
  function hieuUng(hu) {
    var r = san.getBoundingClientRect();
    var x = hu && hu.x !== undefined ? hu.x : 0.5, y = hu && hu.y !== undefined ? hu.y : 0.5;
    no(r.left + x * r.width, r.top + y * r.height, hu && hu.mau, 22);
    CTP.audio.sfx("sang");
  }
  function bayManh(e, xong) {
    var lan = phien;
    CTP.audio.sfx("nhat");
    CTP.bus.emit("nhat_manh", { tu: e.tu });
    var m = document.getElementById("m-" + e.id), b = nutSo.getBoundingClientRect();
    if (!m) { xong(); return; }
    var r = m.getBoundingClientRect();
    var f = el("div", "giay-bay", esc(e.chu));
    f.style.cssText = "position:fixed;z-index:60;left:" + r.left + "px;top:" + r.top + "px;transform:translate(-50%,-50%);font-size:34px;font-weight:900;color:#b0451a;background:#fffdf4;border:2px solid #c9a46a;border-radius:8px;padding:0 10px;transition:left .55s ease-in, top .55s ease-in, opacity .55s;";
    document.getElementById("app").appendChild(f);
    no(r.left, r.top, "#ffd54a", 8);
    if (m.parentNode) m.parentNode.removeChild(m);
    setTimeout(function () { f.style.left = (b.left + b.width / 2) + "px"; f.style.top = (b.top + b.height / 2) + "px"; f.style.opacity = ".2"; }, 20);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); if (lan === phien) { veThanh(); xong(); } }, 600);
  }
  // ---------- Hoạt cảnh dùng phép thuật (30/11) ----------
  // Màn tối dần; nhân vật chính của truyện (Bông/Bịch/Hân) trồi lên giơ Từ Điển; sách mở, rực màu phép;
  // câu thần chú hiện lớn; hạt phép (biểu tượng của phép + đốm sáng) bay từ sách tới vầng sáng; nhân vật, sách mờ dần.
  var HAT_PHEP = { FIRE: ["🔥", "#ff7a1a"], ICE: ["❄️", "#9fe3ff"], WATER: ["💧", "#4fb3ff"], WIND: ["🍃", "#bfefc8"], LIGHT: ["✨", "#fff2a0"],
    PLANT: ["🌿", "#7fd36b"], THUNDER: ["⚡", "#ffe14a"], EARTH: ["⛰️", "#c9a26b"], STAR: ["⭐", "#fff2a0"], SNOW: ["❄️", "#e8f6ff"] };
  var nvChinh = null;
  function timNvChinh() {
    if (nvChinh && nvChinh.ma === data.ma) return nvChinh.id;
    var s = JSON.stringify(data.canh), tot = null, max = -1;
    ((CTP.CAU_HINH && CTP.CAU_HINH.nv_chinh) || ["bong", "bich", "han"]).forEach(function (id) {
      if (!data.nhan_vat || !data.nhan_vat[id]) return;
      var n = s.split('"ai":"' + id + '"').length - 1;
      if (n > max) { max = n; tot = id; }
    });
    nvChinh = { ma: data.ma, id: tot };
    return tot;
  }
  function hoatCanhPhep(maPhep, ph, dich, xong) {
    var app = document.getElementById("app"), ar = app.getBoundingClientRect();
    var hp = HAT_PHEP[maPhep] || [ph.icon || "✨", ph.mau || "#fff2a0"], mau = ph.mau || hp[1];
    var man = el("div", "hc-phep");
    man.style.setProperty("--mau", mau);
    // nhân vật chính giơ sách
    var id = timNvChinh(), a = id ? anhNV(id) : null;
    if (a && a.tranh) {
      var nv = el("img", "hc-nv"); nv.src = "img/nv/" + a.tranh + ".png"; nv.alt = "";
      man.appendChild(nv);
    }
    var sach = el("div", "hc-sach", CTP.svg("so", 150));
    man.appendChild(sach);
    var vang = el("div", "hc-vang");
    man.appendChild(vang);
    var lenh = ph.lenh || { en: ph.en.toUpperCase() + "!", vi: ph.vi };
    var chu = el("div", "hc-lenh", "<div class='en'>" + esc(lenh.en) + "</div>" + (CTP.nn().thoai !== "en" && lenh.vi ? "<div class='vi'>" + esc(lenh.vi) + "</div>" : ""));
    man.appendChild(chu);
    app.appendChild(man);
    setTimeout(function () { man.className += " hien"; }, 20);
    setTimeout(function () { sach.className += " mo"; CTP.audio.sfx("trang"); }, 450);
    setTimeout(function () { if (lenh.g && CTP.audio.docThoai) CTP.audio.docThoai(lenh, lenh.en, lenh.ai || "leo"); else CTP.audio.doc(lenh.en); }, 600);   // 22/12 Session 5: câu kích hoạt có giọng Leo thu sẵn
    // 30/11: tám hệ phép dùng bộ hiệu ứng cổ tích (dream-ui/js/spells.js): dải phép bay từ sách tới vầng sáng, hình đáp riêng từng hệ
    if (CTP.coHieuUngPhep && CTP.coHieuUngPhep(maPhep)) {
      setTimeout(function () {
        var mr = man.getBoundingClientRect(), sr = sach.getBoundingClientRect();
        var tu = { x: (sr.left + sr.width / 2 - mr.left) / mr.width, y: (sr.top + sr.height * 0.3 - mr.top) / mr.height }, den = { x: 0.5, y: 0.3 };
        if (dich) { var r = dich.getBoundingClientRect(); den = { x: (r.left + r.width / 2 - mr.left) / mr.width, y: (r.top + r.height / 2 - mr.top) / mr.height }; }
        den.x = Math.max(0.02, Math.min(0.98, den.x)); den.y = Math.max(0.02, Math.min(0.98, den.y));
        var lop = el("div", "hc-fx"); man.appendChild(lop);
        var fx = window.DreamUI.createSpellRenderer(lop, { maxDPR: 2 });
        var xongFx = false;
        function ket() { if (xongFx) return; xongFx = true; try { fx.destroy(); } catch (x) { } man.className += " tat"; setTimeout(function () { if (man.parentNode) man.parentNode.removeChild(man); xong(); }, 500); }
        fx.cast(maPhep, { from: tu, to: den, duration: 2100, onImpact: function () { CTP.audio.sfx("sang"); } }).then(ket, ket);
        setTimeout(ket, 4200);               // phòng khi hiệu ứng không gọi lại
      }, 700);
      return;
    }
    // hệ phép khác: hạt phép bay từ sách tới đích
    setTimeout(function () {
      var sr = sach.getBoundingClientRect();
      var sx = sr.left + sr.width / 2 - ar.left, sy = sr.top + sr.height * 0.35 - ar.top;
      var dx = ar.width / 2, dy = ar.height * 0.3;
      if (dich) { var r = dich.getBoundingClientRect(); dx = r.left + r.width / 2 - ar.left; dy = r.top + r.height / 2 - ar.top; }
      for (var i = 0; i < 18; i++) (function (i) {
        var laIcon = i % 3 === 0;
        var p = el("div", "hc-hat" + (laIcon ? " emoji" : ""), laIcon ? esc(hp[0]) : "");
        if (!laIcon) { p.style.background = mau; p.style.boxShadow = "0 0 10px 4px " + mau; }
        p.style.left = sx + "px"; p.style.top = sy + "px";
        man.appendChild(p);
        var cx = (sx + dx) / 2 + (Math.random() - 0.5) * ar.width * 0.35, cy = Math.min(sy, dy) - 40 - Math.random() * ar.height * 0.25;
        var dl = 60 * i;
        if (p.animate) {
          var an = p.animate([
            { left: sx + "px", top: sy + "px", opacity: 0, transform: "translate(-50%,-50%) scale(.4)" },
            { left: cx + "px", top: cy + "px", opacity: 1, transform: "translate(-50%,-50%) scale(1.1)", offset: 0.5 },
            { left: dx + "px", top: dy + "px", opacity: 0, transform: "translate(-50%,-50%) scale(.6)" }],
            { duration: 900 + Math.random() * 300, delay: dl, easing: "ease-in-out", fill: "forwards" });
          an.onfinish = function () { if (p.parentNode) p.parentNode.removeChild(p); };
        } else setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 1200 + dl);
      })(i);
    }, 800);
    // nhân vật và sách mờ dần
    setTimeout(function () { man.className += " tat"; }, 2100);
    setTimeout(function () { if (man.parentNode) man.parentNode.removeChild(man); xong(); }, 2600);
  }

  function phepBay(e, xong) {
    var ph = data.phep[e.phep], o = document.getElementById("o-" + e.o);
    CTP.audio.sfxHoac("phep_" + e.phep, "phep");          // Season 2: tiếng riêng của phép (tên lửa, khiên…) nếu nhac-s2.js có
    CTP.bus.emit("phep", { phep: e.phep });
    if (!ph) { setTimeout(xong, 600); return; }
    hoatCanhPhep(e.phep, ph, o, function () {
      if (o) {
        var r = o.getBoundingClientRect();
        o.innerHTML = CTP.htmlEmoji("<div class='icon emoji' style='opacity:1;font-size:64px'>" + (CTP.iconPhepDu && CTP.iconPhepDu(e.phep, 72) || esc(ph.icon || "✨")) + "</div>");
        no(r.left + r.width / 2, r.top + r.height / 2, ph.mau || null, 30);
        setTimeout(function () { no(r.left + r.width / 2, r.top + r.height / 2, "#ffffff", 18); }, 300);
        CTP.audio.sfx("sang");
      }
      setTimeout(xong, 700);
    });
  }
  function phepSang(p, xong0) {
    var ph = data.phep[p];
    var xong = function () { xong0(); lanDau("phep_sang", function () { setTimeout(function () { soiEl(thanhPhep.firstChild, "✨"); }, 400); }); };
    CTP.audio.sfxHoac("phep_sang", "sang");               // Season 2: tiếng trang phép sáng riêng nếu có
    CTP.bus.emit("phep_sang", { phep: p });
    var h = "<div class='icon-to" + (CTP.iconPhep && CTP.iconPhep(p) ? "'>" + CTP.iconPhep(p, 110) : " emoji'>" + esc(ph.icon)) + "</div><div class='dong-to'>" + esc(ph.en.toUpperCase()) + "</div>" +
      "<div class='dong'>" + esc(U.t({ vi: (/^Phép thuật/.test(ph.vi) ? "Trang p" + ph.vi.slice(1) : "Trang phép thuật " + ph.vi) + " đã sáng! Kéo trang phép thuật ở góc dưới vào vầng sáng trong cảnh.", en: "The " + ph.en + " page is shining! Drag it to the glowing ring." })) + "</div>";
    U.hop(U.t({ vi: "Trang phép thuật mới", en: "A new magic page" }), h, [{ chu: U.tt("Tuyệt!", "Great!"), kieu: "chinh", fn: xong }], { khongDong: true });   // 13/12: nút Quay lại (Android) đóng mất hộp thì hàng sự kiện đứng luôn
    CTP.audio.doc(ph.en);
  }
  function nhanVat(e, xong) {
    var v = data.vat_pham[e.ma];
    veThanh();
    if (!v) { xong(); return; }
    CTP.audio.sfx("nhan");
    CTP.bus.emit("nhan_vat", { ma: e.ma });
    if (v.loai === "KY-VAT") {
      var hs = CTP.hoSo(); hs.ky_vat[data.ma] = hs.ky_vat[data.ma] || {}; hs.ky_vat[data.ma][e.ma] = true; CTP.luuHoSo();
    }
    var h = "<div class='icon-to emoji'>" + CTP.hinhVat(data, e.ma) + "</div><div class='dong-to'>" + esc(tenVat(v)) + (e.so > 1 ? " ×" + e.so : "") + "</div>";
    if (CTP.coViet()) h += "<div class='dong'><b>" + esc(v.vi) + "</b></div>";
    if (v.mo_ta) h += "<div class='dong'>" + esc(U.t(v.mo_ta)) + "</div>";
    U.hop(U.t({ vi: "Bạn nhận được", en: "You got:" }), h, [{ chu: U.t({ vi: "Cất vào túi", en: "Put in bag" }), kieu: "chinh", fn: xong }], { khongDong: true });   // như trên: chỉ đóng bằng nút trong hộp
    if (!anTen(v)) CTP.audio.doc(v.en);
  }
  function docLai(ds, xong) {
    var i = 0;
    (function mot() {
      if (i >= ds.length) { xong(); return; }
      var w = data.tu[ds[i]] ? data.tu[ds[i]].en : ds[i];
      U.bao(w.toUpperCase(), 1300);
      CTP.audio.doc(w);
      i++;
      setTimeout(mot, 1500);
    })();
  }
  var tayEl = null;
  function chiTay(x, y) {
    if (tayEl && tayEl.parentNode) tayEl.parentNode.removeChild(tayEl);
    tayEl = el("div", "tay-chi emoji", "👆");
    tayEl.style.left = pct(x); tayEl.style.top = pct(y);
    san.appendChild(tayEl);
    var t = tayEl;
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3500);
  }
  function chiVat(ma) {
    var o = document.getElementById("vat-" + ma);
    if (o) { moRo(o); o.className += " sang-vang nhay"; setTimeout(function () { o.className = o.className.replace(/ sang-vang| nhay/g, ""); }, 3000); }
  }

  function loe(ds) {
    var lan = phien;
    if (cheDo === "canh" && st.canh) veCanh();
    var r = san.getBoundingClientRect();
    CTP.audio.sfx("sang");
    ds.forEach(function (m, i) {
      setTimeout(function () {
        if (lan !== phien) return;
        var me = document.getElementById("m-" + m.id), mr = me && me.firstElementChild && me.firstElementChild.getBoundingClientRect();
        var x = mr ? (mr.left + mr.width / 2 - r.left) / r.width : m.x, y = mr ? (mr.top + mr.height / 2 - r.top) / r.height : m.y;
        no(r.left + x * r.width, r.top + y * r.height, "#ffe066", 12);
        var s2 = el("div", "loe-sao", chumSang());
        s2.style.left = pct(x); s2.style.top = pct(y);
        san.appendChild(s2);
        setTimeout(function () { if (s2.parentNode) s2.parentNode.removeChild(s2); }, 3200);
      }, i * 120);
    });
  }

  // ---------- Đèn soi hướng dẫn: làm tối màn, chừa sáng đích, mũi tên hồng nảy trên đích (kiểu Letterhold) ----------
  var soiHt = null, soiGiu = false, daSoiO = {}, oCanSoi = null, choSoiO = null;
  function tatSoi() { soiGiu = false; if (soiHt) { soiHt.forEach(function (x) { if (x.parentNode) x.parentNode.removeChild(x); }); soiHt = null; } }
  // 30/11: lỗ sáng hình elip mềm (rx, ry), nền tối hẳn; giu = true thì để tới khi người chơi chạm (không tự tắt)
  function soiDiem(px, py, r, kyHieu, ry, giu, khongMuiTen) {
    tatSoi();
    var app = document.getElementById("app");
    ry = ry || r;
    var toi = el("div", "man-soi");
    toi.style.background = "radial-gradient(ellipse " + Math.round(r * 1.25) + "px " + Math.round(ry * 1.25) + "px at " + Math.round(px) + "px " + Math.round(py) + "px, " +
      "rgba(8,6,14,0) 0%, rgba(8,6,14,0) 76%, rgba(8,6,14," + (giu ? ".74" : ".62") + ") 100%)";
    var lo = el("div", "den-soi");
    lo.style.left = (px - r) + "px"; lo.style.top = (py - ry) + "px"; lo.style.width = (2 * r) + "px"; lo.style.height = (2 * ry) + "px";
    app.appendChild(toi); app.appendChild(lo);
    soiHt = [toi, lo];
    if (!khongMuiTen) {
      var mt = el("div", "mui-ten-soi", '<svg width="40" height="52" viewBox="0 0 40 52" aria-hidden="true"><path d="M20 3L36 20 20 48 4 20Z" fill="currentColor" stroke="#fff9f3" stroke-width="4" stroke-linejoin="round"/><path d="M20 10L29 20 20 36 11 20Z" fill="#aa2875"/><path d="M20 13L26 20 20 23 14 20Z" fill="#ffe1f4"/></svg>');
      mt.style.left = px + "px"; mt.style.top = (py - ry - 8) + "px";
      app.appendChild(mt); soiHt.push(mt);
    }
    if (kyHieu) CTP.audio.sfx("mo");
    soiGiu = !!giu;
    if (!giu) { var ht = soiHt; setTimeout(function () { if (soiHt === ht) tatSoi(); }, 4000); }
  }
  function soiEl(e, kh) {
    if (!e || !e.getBoundingClientRect) return;
    moRo(e);
    var r = e.getBoundingClientRect();
    soiDiem(r.left + r.width / 2, r.top + r.height / 2, Math.max(r.width, r.height) * 0.75 + 10, kh);
  }
  // ổ phép đã hiện trong lúc đang có lời thoại: soi sau khi thoại xong
  function soiOCho() {
    if (!choSoiO) return;
    if (U.coPhu() || document.querySelector(".thoai")) return;
    var e = document.getElementById(choSoiO); choSoiO = null;
    if (e) soiO(e);
  }
  // ổ phép thuật vừa hiện: tối cả màn, chừa vầng sáng hình elip đúng khung ổ, giữ tới khi người chơi chạm
  function soiO(e) {
    if (!e || !e.getBoundingClientRect) return;
    var r = e.getBoundingClientRect();
    if (!r.width) return;
    soiDiem(r.left + r.width / 2, r.top + r.height / 2, r.width / 2 + 8, true, r.height / 2 + 8, true, true);
  }
  function soiSan(x, y, r) { var p = toaDoSan(x, y); soiDiem(p.x, p.y, r || 60, true); }
  C.soiEl = soiEl;
  C.soiO = function () { soiO(document.querySelector('.o-phep')); };   // kiểm thử
  C.tatSoi = tatSoi;
  document.addEventListener("pointerdown", function () { C._chamLuc = Date.now(); tatSoi(); }, true);
  C._chamLuc = Date.now();
  // Hướng dẫn lần đầu (bậc Dễ, Vừa): mỗi loại chỉ một lần cho cả hồ sơ
  function lanDau(ten, fn) {
    var hs = CTP.hoSo();
    if (U.bac() === "kho") return;
    if (!data || data.ma !== "truyen-1") return;          // 30/11: hướng dẫn chỉ ở Truyện 1 (Thung Lũng Bốn Mùa)
    hs.da_thay = hs.da_thay || {};
    if (hs.da_thay[ten]) return;
    hs.da_thay[ten] = 1; CTP.luuHoSo();
    fn();
  }
  // Bé đứng yên lâu thì soi việc tiếp theo (Dễ 8 giây, Vừa 14, Khó 25; tắt được trong Tùy chọn)
  setInterval(function () {
    if (CTP.dangChoi !== "choi" || !data || ban || U.coPhu() || st.ket) return;
    if (CTP.hoSo().cai_dat.mui_ten === false) return;
    if (soiHt && soiGiu) return;                          // đang soi ổ phép (chờ người chơi chạm): không chen gợi ý
    var ng = { de: 8000, vua: 14000, kho: 25000 }[U.bac()] || 10000;
    if (Date.now() - C._chamLuc < ng) return;
    C._chamLuc = Date.now();
    goiY(true);
  }, 1000);

  // Tắt chế độ ẩn thanh công cụ (nút 👁) khi game cần người chơi dùng công cụ: hướng dẫn, Từ Điển bay ra…
  function hienCongCu() {
    var cd = CTP.hoSo().cai_dat;
    if (choi && choi.classList.contains("hud-an")) { cd.an_hud = false; CTP.luuHoSo(); choi.classList.remove("hud-an"); }
  }
  // ---------- Hướng dẫn bắt buộc ở truyện đầu tiên (30/11) ----------
  // Lần đầu đủ mảnh một từ: Từ Điển bay ra giữa màn, bé chạm để mở, phải ghép xong mới chơi tiếp.
  // Lần đầu cần dùng một vật phẩm phép thuật (nến…): vật bay ra giới thiệu, rồi màn tối, chỉ sáng vật trong túi và chỗ cần dùng,
  // bé phải kéo vật vào đúng chỗ mới chơi tiếp. Mỗi hồ sơ một lần (hs.da_thay), chỉ ở Truyện 1.
  // 30/11 (sửa): chỉ ở Truyện 1 (Thung Lũng Bốn Mùa), mỗi loại hướng dẫn lặp tối đa SO_LAN_HD lần cho mỗi hồ sơ
  var SO_LAN_HD = 10;
  function hdBatBuoc(ten) {
    if (!data || data.ma !== "truyen-1") return false;
    var hs = CTP.hoSo(); hs.da_thay = hs.da_thay || {};
    return (hs.da_thay[ten] || 0) < SO_LAN_HD;
  }
  function daXongHd(ten) { var hs = CTP.hoSo(); hs.da_thay = hs.da_thay || {}; hs.da_thay[ten] = (hs.da_thay[ten] || 0) + 1; CTP.luuHoSo(); }
  // vật thể bay từ phần tử nguon ra giữa màn, phóng to; chạm vào thì gọi khiCham
  function bayRaGiua(nguon, noiDung, loi, khiCham) {
    tatSoi();
    var lan = phien;
    var app = document.getElementById("app"), ar = app.getBoundingClientRect();
    var r = nguon && nguon.getBoundingClientRect ? nguon.getBoundingClientRect() : { left: ar.left + ar.width / 2, top: ar.top + ar.height, width: 40, height: 40 };
    var man = el("div", "bay-giua");
    var vat = el("div", "bay-vat", noiDung);
    vat.style.left = (r.left - ar.left + r.width / 2) + "px"; vat.style.top = (r.top - ar.top + r.height / 2) + "px";
    var cap = el("div", "bay-loi", loi);
    man.appendChild(vat); man.appendChild(cap);
    app.appendChild(man);
    CTP.audio.sfx("mo");
    setTimeout(function () {
      man.className += " hien";
      vat.style.left = (ar.width / 2) + "px"; vat.style.top = (ar.height * 0.42) + "px";
      vat.className += " to";
    }, 30);
    var da = false;
    man.onclick = function (ev) {
      ev.stopPropagation();
      if (da) return; da = true;
      CTP.audio.sfx("trang");
      vat.className += " mo";
      man.className += " tat";
      setTimeout(function () { if (man.parentNode) man.parentNode.removeChild(man); if (lan === phien) khiCham(); }, 560);
    };
  }
  function bayTuDien(tu, tiep) {
    hienCongCu();
    var w = data.tu[tu];
    bayRaGiua(nutSo, CTP.svg("so", 120) + "<div class='lap-lanh-so'>" + chumSang() + "</div>",
      "<b>" + esc(U.t({ vi: "Đủ mảnh chữ " + w.en.toUpperCase() + " rồi!", en: "All pieces of " + w.en.toUpperCase() + "!" })) + "</b><br>" +
      esc(U.t({ vi: "Từ Điển bay ra rồi kìa. Chạm vào sổ để mở và ghép chữ nhé!", en: "Tap the Dictionary to open it and spell the word!" })),
      function () { CTP.soChu.batBuoc(tu, function () { daXongHd("bb_ghep"); tiep(); }); });
  }
  // Dùng vật lần đầu: tìm việc "kéo vật vào chỗ" đang chờ trong cảnh
  var hdVat = null;
  function viecVatDau() {
    if (cheDo !== "canh" || !st.canh || U.coPhu()) return null;
    var ds = L.viecCo(data, st);
    for (var i = 0; i < ds.length; i++) {
      var v = ds[i];
      if ((v.k === "vat_hs" || v.k === "vat_o" || v.k === "soi") && data.vat_pham[v.ma] && (L.tacDung(data, st, data.vat_pham[v.ma]) || {}).loai === "keo") return v;
    }
    return null;
  }
  function dichCuaViec(v) {
    if (v.k === "vat_hs") return document.getElementById("hs-" + v.hs);
    if (v.k === "vat_o") return document.getElementById("o-" + v.o);
    return lopVat.querySelector(".toi");
  }
  function kiemHdVat() {
    if (!data || data.ma !== "truyen-1" || ban) return;
    var v = viecVatDau();
    if (hdVat) {
      if (!hdVat.gioiThieu) return;
      if (hdVat.daTha && v && v.ma === hdVat.ma) { hdVat.daTha = false; veHdVat(v); return; }   // thả trượt: hướng dẫn lại
      if (!v || v.ma !== hdVat.ma) { tatHdVat(); daXongHd("bb_vat"); U.bao({ vi: "Giỏi lắm! Vật phẩm phép thuật dùng như thế đó.", en: "Well done!" }, 2600); }
      else veHdVat(v);
      return;
    }
    if (!v || !hdBatBuoc("bb_vat")) return;
    hdVat = { ma: v.ma, gioiThieu: false };
    var vp = data.vat_pham[v.ma], hs0 = CTP.hoSo();
    if (hs0.da_thay && hs0.da_thay["gt_" + v.ma]) { hdVat.gioiThieu = true; veHdVat(v); return; }   // vật đã giới thiệu: vào thẳng phần kéo
    hs0.da_thay = hs0.da_thay || {}; hs0.da_thay["gt_" + v.ma] = 1; CTP.luuHoSo();
    bayRaGiua(document.getElementById("vat-" + v.ma), "<div class='emoji vat-to'>" + CTP.hinhVat(data, v.ma) + "</div>",
      "<b>" + esc(U.t({ vi: "Vật phẩm phép thuật: " + vp.en.toUpperCase(), en: "Magic item: " + vp.en.toUpperCase() })) + "</b><br>" +
      esc(U.t({ vi: "Kéo " + vp.en.toUpperCase() + " từ túi tới chỗ đang sáng để dùng phép thuật của nó.", en: "Drag it from your bag to the glowing place." })),
      function () { hdVat.gioiThieu = true; var v2 = viecVatDau(); if (v2) veHdVat(v2); else tatHdVat(); });
  }
  function goHdVat() { var o = document.querySelectorAll(".hd-vat"); for (var i = 0; i < o.length; i++) o[i].parentNode.removeChild(o[i]); }
  function tatHdVat() { hdVat = null; goHdVat(); if (khayTui) khayTui.classList.remove("dang-dung"); }
  function veHdVat(v) {
    if (!hdVat || !hdVat.gioiThieu) return;
    if (khayTui) { khayTui.classList.add("dang-dung"); clearTimeout(khayTui._mo); }   // đang hướng dẫn kéo vật: khay rõ hẳn
    if (khayTui && khayTui.classList.contains("gon")) khayTui.classList.remove("gon");   // khay đang gập thì mở ra cho thấy vật
    hienCongCu();
    var nguon = document.getElementById("vat-" + v.ma), dich = dichCuaViec(v);
    var cu = document.querySelectorAll(".hd-vat"); for (var i = 0; i < cu.length; i++) cu[i].parentNode.removeChild(cu[i]);
    if (!nguon || !dich) return;
    var app = document.getElementById("app"), ar = app.getBoundingClientRect();
    // 30/11 (sửa lỗi APK): màn hẹp thì khay phải cuộn ngang, vật có thể nằm ngoài phần đang thấy → cuộn vật vào giữa khay,
    // và kéo khay về trong màn nếu nó đang ra ngoài
    if (khayTui) {
      var kr = khayTui.getBoundingClientRect();
      if (kr.right > ar.right || kr.left < ar.left || kr.bottom > ar.bottom || kr.top < ar.top) { khayTui.style.left = "50%"; khayTui.style.top = "88%"; if (khayTui._kep) khayTui._kep(); }
      var tr = nguon.parentNode;
      if (tr && tr.scrollWidth > tr.clientWidth) tr.scrollLeft = Math.max(0, nguon.offsetLeft - (tr.clientWidth - nguon.offsetWidth) / 2);
    }
    var a = nguon.getBoundingClientRect(), b = dich.getBoundingClientRect();
    var ax = a.left + a.width / 2 - ar.left, ay = a.top + a.height / 2 - ar.top, bx = b.left + b.width / 2 - ar.left, by = b.top + b.height / 2 - ar.top;
    var rb = Math.max(46, Math.min(b.width, 260) / 2 + 14), rby = Math.max(46, Math.min(b.height, 220) / 2 + 14);
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "hd-vat hd-toi");
    svg.setAttribute("width", ar.width); svg.setAttribute("height", ar.height);
    svg.innerHTML = "<defs><filter id='hdMo'><feGaussianBlur stdDeviation='10'/></filter><mask id='hdLo'><rect width='100%' height='100%' fill='white'/>" +
      "<ellipse cx='" + ax + "' cy='" + ay + "' rx='" + (a.width / 2 + 22) + "' ry='" + (a.height / 2 + 22) + "' fill='black' filter='url(#hdMo)'/>" +
      "<ellipse cx='" + bx + "' cy='" + by + "' rx='" + rb + "' ry='" + rby + "' fill='black' filter='url(#hdMo)'/></mask></defs>" +
      "<rect width='100%' height='100%' fill='rgba(8,6,14,.74)' mask='url(#hdLo)'/>";
    app.appendChild(svg);
    [[ax, ay, a.width / 2 + 16, a.height / 2 + 16], [bx, by, rb, rby]].forEach(function (q) {
      var h = el("div", "hd-vat den-soi hd-quang");
      h.style.left = (q[0] - q[2]) + "px"; h.style.top = (q[1] - q[3]) + "px"; h.style.width = (2 * q[2]) + "px"; h.style.height = (2 * q[3]) + "px";
      app.appendChild(h);
    });
    var bong = el("div", "hd-vat hd-bong emoji", CTP.hinhVat(data, v.ma));
    bong.style.left = ax + "px"; bong.style.top = ay + "px";
    app.appendChild(bong);
    if (bong.animate) bong.animate([
      { left: ax + "px", top: ay + "px", opacity: 0 }, { left: ax + "px", top: ay + "px", opacity: 1, offset: 0.15 },
      { left: bx + "px", top: by + "px", opacity: 1, offset: 0.8 }, { left: bx + "px", top: by + "px", opacity: 0 }], { duration: 1900, iterations: Infinity });
    var cap = el("div", "hd-vat hd-loi", esc(U.t({ vi: "Kéo " + data.vat_pham[v.ma].en.toUpperCase() + " tới chỗ đang sáng (hoặc chạm vào chỗ sáng)", en: "Drag the " + data.vat_pham[v.ma].en.toUpperCase() + " to the glowing place, or tap it" })));
    app.appendChild(cap);
    // chạm thẳng vào chỗ đang sáng cũng dùng được vật (trẻ nhỏ khó kéo, hoặc vật bị khuất)
    var cham = el("div", "hd-vat hd-cham");
    cham.style.left = (bx - rb) + "px"; cham.style.top = (by - rby) + "px"; cham.style.width = (2 * rb) + "px"; cham.style.height = (2 * rby) + "px";
    cham.onclick = function (e) {
      e.stopPropagation();
      if (!hdVat) return;
      var ma = hdVat.ma; hdVat.daTha = true; goHdVat();
      CTP.audio.sfx("dat");
      if (v.k === "vat_hs") xuLy(L.dungVat(data, st, ma, { hs: v.hs }));
      else if (v.k === "vat_o") xuLy(L.dungVat(data, st, ma, { o: v.o }));
      else xuLy(L.dungVat(data, st, ma, null));
      setTimeout(kiemHdVat, 600);
    };
    app.appendChild(cham);
    // không bao giờ khóa cứng: sau 8 giây có nút Bỏ qua
    var boQua = el("button", "hd-vat hd-bo-qua", U.t({ vi: "Bỏ qua", en: "Skip" }));
    boQua.onclick = function (e) { e.stopPropagation(); tatHdVat(); daXongHd("bb_vat"); };
    setTimeout(function () { if (boQua.parentNode) boQua.classList.add("hien"); }, 8000);
    app.appendChild(boQua);
    hdVat.nguon = nguon;
  }
  // trong lúc hướng dẫn dùng vật: chỉ cho chạm vào vật đang hướng dẫn (và kéo nó đi)
  document.addEventListener("pointerdown", function (e) {
    if (!hdVat || !hdVat.gioiThieu || !hdVat.nguon || hdVat.daTha) return;
    if (hdVat.nguon.contains(e.target)) return;
    if (e.target.closest && e.target.closest(".phu, .bay-giua, .thoai, .hd-cham, .hd-bo-qua, .khay-noi")) return;
    e.stopPropagation(); e.preventDefault();
    U.bao({ vi: "Kéo " + data.vat_pham[hdVat.ma].en.toUpperCase() + " từ túi tới chỗ đang sáng nhé!", en: "Drag it to the glowing place!" }, 2200);
  }, true);
  document.addEventListener("click", function (e) {
    if (!hdVat || !hdVat.gioiThieu || !hdVat.nguon || hdVat.daTha) return;
    if (hdVat.nguon.contains(e.target) || (e.target.closest && e.target.closest(".phu, .bay-giua, .thoai, .hd-cham, .hd-bo-qua, .khay-noi"))) return;
    e.stopPropagation(); e.preventDefault();
  }, true);

  // ---------- Gợi ý 💡 ----------
  // Tâm điểm chạm, ổ phép của một việc (7/12: trước đây soi vào góc trên trái của ô)
  function tamViec(v) {
    var x = L.xemCanh(data, st), d = v.hs ? x.hs.filter(function (h) { return h.d.id === v.hs; })[0] : v.o ? x.o.filter(function (o) { return o.d.id === v.o; })[0] : null;
    return d ? { x: d.d.x + d.d.w / 2, y: d.d.y + d.d.h / 2 } : { x: v.x, y: v.y };
  }
  // Tên vật trong câu tiếng Việt: tên tiếng Việt (bỏ phần chú trong ngoặc) kèm từ tiếng Anh
  function tenVatVi(vp) { var t = String(vp.vi || "").replace(/\s*\(.*$/, ""); return t ? t + " (" + vp.en + ")" : vp.en; }
  function goiY(im) {
    if (ban) return;
    var v = L.nenLam(data, st);
    if (v && v.k === "hop") { xuLy([{ k: "hop_san", phep: v.phep }]); return; }
    if (cheDo === "ban_do") {
      // 5/12: đang ở bản đồ thì chỉ vào chỗ sáng (hoặc nút Quay lại), không chỉ theo tọa độ của cảnh (bàn tay rơi lạc lên bản đồ)
      var conBd = L.canhConViec(data, st)[0];
      var dm = lopVat.querySelector(".nut-ve-canh") || (conBd && lopVat.querySelector('.diem-bd.mo[data-canh="' + conBd + '"]')) || lopVat.querySelector(".diem-bd.lua, .diem-bd.mo");
      if (dm) {
        if (dm.classList.contains("nut-ve-canh")) { var rv = dm.getBoundingClientRect(); moRo(dm); soiDiem(rv.left + rv.width / 2, rv.top + rv.height / 2, rv.width / 2 + 14, "🗺️", rv.height / 2 + 14); }
        else soiEl(dm.firstChild, "🗺️");
        if (!im) U.bao(dm.classList.contains("nut-ve-canh") ? { vi: "Chạm nút Quay lại để vào cảnh đang chơi.", en: "Tap Back to return to the scene." } : { vi: "Chạm vào chỗ đang sáng trên bản đồ.", en: "Tap the glowing place." });
        return;
      }
      if (v && v.k !== "ghep" && v.k !== "chon") { if (!im) U.bao({ vi: "Thử chạm vào chỗ đang sáng trên bản đồ nhé!", en: "Try tapping the glowing place on the map!" }); return; }
    }
    var diemManh = v && v.k === "manh" && document.getElementById("m-" + v.id);
    var dauManh = diemManh && (diemManh.querySelector(".chum-sang") || diemManh.firstElementChild);
    if (dauManh) soiEl(dauManh, true);
    else if (v && v.x !== undefined && cheDo === "canh") { var tv = tamViec(v); soiSan(tv.x, tv.y, sanH * 0.11); }
    if (v && v.k === "ghep") soiEl(nutSo, "📖");
    if (v && v.k === "soi") soiEl(document.getElementById("vat-" + v.ma), "🎒");
    if (v && v.k === "thu_thach") { U.bao({ vi: "Chạm vào đây để thử nhé!", en: "Tap here to try!" }); return; }
    if (!v) { U.bao({ vi: "Thử chạm vào mọi thứ trong tranh xem!", en: "Try tapping things in the picture!" }); return; }
    if (v.k === "ghep") { moRo(nutSo); nutSo.className += " sang-vang"; U.bao({ vi: "Đủ mảnh chữ rồi! Mở Từ Điển 📖 để ghép nhé.", en: "Open the Dictionary to spell!" }); return; }
    if (v.k === "chon") { hienLuaChon(); return; }
    if (v.k === "di") {
      if (cheDo !== "ban_do") {
        // trong cảnh: tìm điểm chạm dẫn sang cảnh đó, không có thì mở bản đồ
        var hs = L.xemCanh(data, st).hs.filter(function (h) { return h.d.di_toi === v.canh; })[0];
        if (hs) { chiTay(hs.d.x + hs.d.w / 2, hs.d.y + hs.d.h / 2); return; }
        moRo(nutBd); nutBd.className += " sang-vang nhay";
      }
      U.bao({ vi: "Chạm vào chỗ đang sáng trên bản đồ.", en: "Tap the glowing place on the map." });
      return;
    }
    if (v.k === "manh") {
      if (dauManh) { var dr = dauManh.getBoundingClientRect(), sr = san.getBoundingClientRect(); chiTay((dr.left + dr.width / 2 - sr.left) / sr.width, (dr.top + dr.height / 2 - sr.top) / sr.height); }
      else chiTay(v.x, v.y);
      U.bao({ vi: "Hình như có mảnh chữ ở đây!", en: "A letter is here!" }); return;
    }
    if (v.k === "phep") {
      var pe = thanhPhep.firstChild; if (pe) { moRo(pe); pe.className += " sang-vang nhay"; }
      var tp = tamViec(v); chiTay(tp.x, tp.y);
      U.bao({ vi: "Kéo trang phép thuật vào vầng sáng.", en: "Drag the magic page to the glowing ring." });
      return;
    }
    if (v.k === "vat_o" || v.k === "vat_hs") { var to = tamViec(v), vp = data.vat_pham[v.ma]; chiVat(v.ma); chiTay(to.x, to.y); U.bao(CTP.CAU_HINH && CTP.CAU_HINH.cauThuVat ? CTP.CAU_HINH.cauThuVat(vp) : { vi: "Kéo " + tenVatVi(vp) + " vào đây thử xem.", en: "Try the " + data.vat_pham[v.ma].en + " here." }); return; }
    if (v.k === "soi") { chiVat(v.ma); U.bao({ vi: "Chỗ tối có mảnh chữ. Dùng " + tenVatVi(data.vat_pham[v.ma]) + " để soi!", en: "Use the " + data.vat_pham[v.ma].en + " to light it up!" }); return; }
    if (v.k === "cham") {
      var h2 = L.xemCanh(data, st).hs.filter(function (x) { return x.d.id === v.hs; })[0];
      if (h2) chiTay(h2.d.x + h2.d.w / 2, h2.d.y + h2.d.h / 2);
      if (v.loi_di) U.bao({ vi: "Ở đây xong rồi. Đi theo mũi tên này nhé!", en: "All done here. Follow this arrow!" });
      return;
    }
    U.bao({ vi: "Thử chạm vào mọi thứ trong tranh xem!", en: "Try tapping things in the picture!" });
  }

  // ---------- Lựa chọn nhánh ----------
  function hienLuaChon() {
    // bản lưu cũ có thể trỏ tới nút đã đổi tên sau khi dữ liệu truyện được dựng lại: bỏ qua thay vì treo game
    if (!data.nut[st.cho_chon] || !data.nut[st.cho_chon].lua_chon) { st.cho_chon = null; ban = false; return; }
    ban = true;
    var lc = data.nut[st.cho_chon].lua_chon, the = L.theChon(data, st);
    // 5/12: chọn trên bản đồ chỉ khi mọi thẻ có điểm đích trên bản đồ; thiếu thì hiện thẻ chọn để khỏi kẹt
    var diemBd = {}; ((data.ban_do || {}).diem || []).forEach(function (p) { if (!p.khi || L.dung(data, st, p.khi)) diemBd[p.canh] = 1; });
    var duDiem = the.every(function (t) { var cs = (data.nut[t.den] || {}).canh || []; return cs.length && diemBd[cs[0]]; });
    if (lc.tren_ban_do && duDiem) {
      ban = false; cheDo = "ban_do";
      veThanh();
      veBanDo(the.map(function (t) { return t.den; }));
      U.bao(lc.hoi || { vi: "Chọn đường đi trên bản đồ.", en: "Choose your way on the map." }, 4000);
      return;
    }
    var w = el("div", "chon");
    w.appendChild(el("h3", "", esc(U.t(lc.hoi) || U.tt("Bạn chọn gì?", "What will you choose?"))));
    var hg = el("div", "hang-the"), dong;
    the.forEach(function (t) {
      var c = el("div", "the-chon");
      if (t.tranh) {
        // D56: ô ảnh thẻ chọn: thu trọn hình nhân vật theo khung hình thật, đặt giữa, chạm đáy ô
        var o = el("div", "anh-the"), im = el("img"); im.src = "img/nv/" + t.tranh + ".png";
        var k = CTP.khungNV && CTP.khungNV[t.tranh];
        if (k) {
          var R = 0.85, fw = Math.max(0.05, k[2] - k[0]), fh = Math.max(0.05, k[3] - k[1]);
          var D = Math.min(0.96 / fw, R * 0.96 / fh);
          im.style.width = (D * 100).toFixed(2) + "%";
          im.style.left = ((0.5 - (k[0] + fw / 2) * D) * 100).toFixed(2) + "%";
          im.style.top = (((R * 0.98 - k[3] * D) / R) * 100).toFixed(2) + "%";
        }
        o.appendChild(im); c.appendChild(o);
      }
      else c.appendChild(el("div", "icon emoji", esc(t.icon || "⭐")));
      c.appendChild(el("div", "t1", esc(U.t(t.nhan))));
      if (t.mo_ta) c.appendChild(el("div", "t2", esc(U.t(t.mo_ta))));
      c.appendChild(el("button", "nut chinh nut-the", esc(U.t({ vi: "Chọn", en: "Choose" }))));
      c.onclick = function () {
        dong();
        ban = false;
        xuLy(L.chon(data, st, t.den));
      };
      hg.appendChild(c);
    });
    w.appendChild(hg);
    dong = U.phu(w, { khongDong: true });
    CTP.audio.sfx("mo");
  }

  // ---------- Trạng thái xuyên truyện (D33–D37): cờ "qua" của kết, vật đã trả về chủ ----------
  function ghiXuyen(e) {
    var hs = CTP.hoSo();
    hs.xuyen = hs.xuyen || { co: {}, tra: {} };
    hs.xuyen.co = hs.xuyen.co || {}; hs.xuyen.tra = hs.xuyen.tra || {};
    (e.qua || []).forEach(function (f) { hs.xuyen.co[f] = data.ma + ":" + e.id; });
    // Season 2: cờ liên chương x.* đặt trong ván, lưu cùng chỗ với "qua" để chương sau đọc bằng qua:x.<tên>
    // Season 3 (CAU_HINH.thay_co_x): chơi lại chương thì lựa chọn mới thay lựa chọn cũ của chính chương ấy
    if (CTP.CAU_HINH && CTP.CAU_HINH.thay_co_x) for (var fx in hs.xuyen.co) if (fx.indexOf("x.") === 0 && String(hs.xuyen.co[fx]).indexOf(data.ma + ":") === 0) delete hs.xuyen.co[fx];
    (e.x || []).forEach(function (f) { hs.xuyen.co[f] = data.ma + ":" + e.id; });
    // D49: nhớ mọi vật đã từng có ở truyện này (cờ nho:T<n>.<MÃ> của Truyện 10), cộng dồn qua các lần chơi
    hs.xuyen.nho = hs.xuyen.nho || {};
    hs.xuyen.nho[data.ma] = hs.xuyen.nho[data.ma] || {};
    for (var m in st.da_co) hs.xuyen.nho[data.ma][m] = true;
    // D49: chương của Phần 3 lưu ảnh chụp để chương sau mang theo
    if (data.mang_luu) { hs.xuyen.mang = hs.xuyen.mang || {}; hs.xuyen.mang[data.ma] = CTP.L.anhChup(data, st); }
    if (e.tra && e.tra.length) {
      hs.xuyen.tra[data.ma] = hs.xuyen.tra[data.ma] || {};
      e.tra.forEach(function (ma) { hs.xuyen.tra[data.ma][ma] = true; });
    }
    CTP.luuHoSo();
  }

  // ---------- Kết cục ----------
  // ---------- Hoạt cảnh màn kết (3/12) ----------
  // Hai lớp ảnh chồng nhau thay phiên: mỗi trang lời kể là một "cảnh quay" — trượt và phóng chậm (Ken Burns) vào một vùng
  // của tranh, nối cảnh bằng mờ chéo. Cảnh mở: bản phong cảnh chưa có nhân vật (<tranh>-nen.webp) lùi dần rồi hòa sang
  // tranh có nhân vật. Trang cuối: tranh lùi về toàn cảnh, tối đi để đọc Album. Có hạt sáng lấp lánh bay lên.
  // 6/12: kết nhiều khung — đoạn lời kể có "khung" (ảnh đã biên dịch) thì từ đoạn đó chiếu tranh khung ấy; đoạn không có
  // "khung" giữ tranh trước đó. Ảnh khung hỏng hoặc chưa vẽ thì lùi về tranh kết chính. Trang cuối luôn về tranh kết chính.
  var DIEM_QUAY = [[50, 50], [32, 58], [68, 55], [50, 38], [38, 42], [62, 64], [45, 62], [58, 40]];
  function taoPhimKet(w, src) {
    var nen = src.replace(/\.webp$/, "-nen.webp"), coNen = true;
    var thu = new Image(); thu.onerror = function () { coNen = false; }; thu.src = nen;
    var san = el("div", "ket-san"), lop = [el("img", "ket-lop"), el("img", "ket-lop")], dang = 0, hen = null, hong = {}, daTai = {};
    lop.forEach(function (x) { x.alt = ""; san.appendChild(x); });
    for (var h = 0; h < 16; h++) {
      var hat = el("span", "ket-hat");
      hat.style.left = (4 + Math.random() * 92).toFixed(1) + "%"; hat.style.animationDelay = (-Math.random() * 9).toFixed(2) + "s";
      hat.style.animationDuration = (7 + Math.random() * 6).toFixed(1) + "s";
      san.appendChild(hat);
    }
    w.appendChild(san);
    // 11/12: lớp mới chỉ hiện khi ảnh đã tải và giải mã xong (tối đa 1,5 giây), trước đó giữ tranh đang chiếu;
    // xong(): gọi khi tranh mới đã hiện, để lời kể và giọng của trang chạy cùng tranh của nó.
    var luotChieu = 0;
    function chieu(anh, goc, tu, den, ms, xong) {
      var moi = lop[1 - dang], luot = ++luotChieu, da = false;
      moi.onerror = anh === src ? null : function () { hong[anh] = true; moi.onerror = null; moi.src = src; };   // ảnh khung/nền hỏng: về tranh chính
      moi.src = hong[anh] ? src : anh;
      function hien() {
        if (da || luot !== luotChieu) return;
        da = true;
        var cu = lop[dang];
        dang = 1 - dang;
        moi.style.transformOrigin = goc[0] + "% " + goc[1] + "%";
        if (moi._an && moi._an.cancel) moi._an.cancel();
        moi.style.transform = "scale(" + tu + ")";
        if (moi.animate) moi._an = moi.animate([{ transform: "scale(" + tu + ")" }, { transform: "scale(" + den + ")" }], { duration: ms, fill: "forwards", easing: "ease-in-out" });
        else moi.style.transform = "scale(" + den + ")";
        moi.classList.add("hien"); cu.classList.remove("hien");
        if (xong) xong();
      }
      if (moi.complete && moi.naturalWidth) { hien(); return; }
      moi.onload = function () { if (moi.decode) moi.decode().then(hien, hien); else hien(); };   // chờ ảnh tải (ảnh hỏng thì onerror đổi về tranh chính, onload của tranh đó gọi tiếp); decode trên ảnh lỗi bị từ chối ngay nên không dùng một mình
      setTimeout(hien, 1500);
    }
    return {
      san: san,
      // i: số trang (âm = trang cuối); khung: ảnh khung của trang (trống = tranh kết chính)
      canh: function (i, khung, xong) {
        var anh = khung || src;
        clearTimeout(hen);
        if (i === 0 && coNen) {
          chieu(nen, [50, 50], 1.14, 1.0, 5200, xong);
          hen = setTimeout(function () { chieu(anh, [50, 55], 1.0, 1.08, 11000); }, 2600);
        } else if (i < 0) {
          chieu(src, [50, 50], 1.08, 1.0, 6000, xong);
        } else {
          var d = DIEM_QUAY[i % DIEM_QUAY.length];
          chieu(anh, d, i % 2 ? 1.22 : 1.06, i % 2 ? 1.08 : 1.24, 12000, xong);
        }
      },
      // tải trước ảnh khung sắp chiếu để mờ chéo không bị giật
      taiTruoc: function (khung) {
        if (!khung || khung === src || daTai[khung]) return;
        daTai[khung] = true;
        var t = new Image(); t.onerror = function () { hong[khung] = true; }; t.src = khung;
      }
    };
  }

  function hienKet(id) {
    var k = null;
    data.ket.forEach(function (x) { if (x.id === id) k = x; });
    if (!k) { CTP.ui.manChinh(); return; }
    ban = true;
    var hs = CTP.hoSo();
    hs.ket[data.ma] = hs.ket[data.ma] || {};
    var d = new Date();
    if (!hs.ket[data.ma][id]) hs.ket[data.ma][id] = d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear();
    if (hs.cuoi === data.ma) hs.cuoi = null;
    CTP.luuHoSo();
    CTP.store.del("luu." + data.ma);
    CTP.bus.emit("ket", { id: id });
    CTP.audio.nhac(data.nhac_ket || "ket");          // Season 2: nhac_ket của chương (ví dụ hậu kết Hồ Gươm)
    CTP.audio.sfx("ket");
    // đoạn lời kể có "khi" chỉ hiện khi điều kiện đúng lúc tới kết (VIEC-ENGINE 2); ghi lại để Album kỷ niệm đọc lại đúng bản đã gặp
    var chiSo = [], doan = (k.loi_ke || []).filter(function (p, j) { var ok = !p.khi || L.dung(data, st, p.khi); if (ok) chiSo.push(j); return ok; });
    hs.ket_doan = hs.ket_doan || {}; hs.ket_doan[data.ma] = hs.ket_doan[data.ma] || {}; hs.ket_doan[data.ma][id] = chiSo; CTP.luuHoSo();
    C.phimKet(data, k, doan, {});
  }
  // 9/12: chiếu phim kết, dùng chung cho màn kết trong game và Album kỷ niệm.
  // dt: dữ liệu truyện; doan: các đoạn lời kể sẽ chiếu; o.album: xem lại từ Album (luôn tự chạy, có nút ✕, hết phim thì Xem lại / Đóng)
  C.phimKet = function (dt, k, doan, o) {
    o = o || {};
    var hs = CTP.hoSo(), nhacTruoc = null;
    if (o.album) { nhacTruoc = CTP.audio.dangNhac ? CTP.audio.dangNhac() : null; CTP.audio.nhac(dt.nhac_ket || "ket"); }
    // 30/11: màn kết xem được trọn tranh. Tranh hiện một mình trước, rồi lời kể mờ dần vào ở dải dưới;
    // nút "Xem tranh" (hoặc chạm vào tranh khi chữ đang ẩn) cho chữ mờ đi để ngắm trọn tranh.
    var anhKet = k.nen && k.nen.anh;
    var tuChay = !!o.album || hs.cai_dat.ket_tu_chay !== false;     // Album: luôn tự chạy như phim
    var w = el("div", "ket" + (anhKet ? " co-anh" : "") + (o.album ? " album" : "")), c2 = el("canvas");
    w.appendChild(c2);
    if (anhKet) {
      var mo = el("img", "ket-mo"); mo.src = anhKet; mo.alt = ""; w.appendChild(mo);       // bản mờ phủ kín nền
      var phim = taoPhimKet(w, anhKet), anh = phim.san;                                    // 3/12: hoạt cảnh (Ken Burns, mờ chéo)
    }
    var tieuDe = el("div", "ket-tieu-de", "<span class='emoji'>" + esc(k.icon || "🌟") + "</span> " + esc(U.tenKet(k)));
    w.appendChild(tieuDe);
    var chu = el("div", "ket-chu"), noi = el("div", "noi");
    w.appendChild(chu); w.appendChild(noi);
    var nutTranh = el("button", "nut-xem-tranh", "🖼️ " + esc(U.t({ vi: "Xem tranh", en: "View picture" })));
    nutTranh.onclick = function (e) { e.stopPropagation(); CTP.audio.sfx("nut"); w.classList.toggle("xem-tranh"); nutTranh.innerHTML = CTP.htmlEmoji(w.classList.contains("xem-tranh") ? "📖 " + esc(U.t({ vi: "Đọc tiếp", en: "Read on" })) : "🖼️ " + esc(U.t({ vi: "Xem tranh", en: "View picture" }))); };
    if (anhKet) {
      w.appendChild(nutTranh);
      w.addEventListener("click", function (e) { if (w.classList.contains("xem-tranh") && (anh.contains(e.target) || e.target === mo || e.target === w)) nutTranh.onclick(e); });
      // tự chạy như video: mỗi trang tự sang sau một lúc (theo độ dài câu); nút tạm dừng / chạy tiếp
      var cdK = hs.cai_dat, nutChay = el("button", "nut-xem-tranh nut-tu-chay", "");
      function veNutChay() { nutChay.innerHTML = !tuChay ? "▶ " + esc(U.t({ vi: "Tự chạy", en: "Auto-play" })) : "⏸ " + esc(U.t({ vi: "Dừng", en: "Pause" })); }
      nutChay.onclick = function (e) { e.stopPropagation(); CTP.audio.sfx("nut"); tuChay = !tuChay; if (!o.album) { cdK.ket_tu_chay = tuChay; CTP.luuHoSo(); } veNutChay(); henTuChay(); };
      veNutChay(); w.appendChild(nutChay);
    }
    var henChay = null, doDaiTrang = 0;
    function henTuChay() {
      clearTimeout(henChay);
      if ((!anhKet && !o.album) || !tuChay || i >= doan.length) return;
      henChay = setTimeout(function () { if (!w.parentNode) return; if (w.classList.contains("xem-tranh")) { henTuChay(); return; } i++; trang(); }, doDaiTrang);
    }
    var dongPhu = U.phu(w, o.album ? { dong: dongAlbum } : { khongDong: true });
    // Album: nút ✕ (và phím lùi) đóng phim, trả lại nhạc đang phát trước đó
    function dongAlbum() {
      clearTimeout(henChay);
      if (CTP.audio.ngungDoc) CTP.audio.ngungDoc();
      dongPhu();
      if (nhacTruoc) CTP.audio.nhac(nhacTruoc);
    }
    if (o.album) {
      var nutDong = el("button", "nut-xem-tranh nut-dong-ket", "✕");
      nutDong.title = U.t({ vi: "Đóng", en: "Close" });
      nutDong.onclick = function (e) { e.stopPropagation(); CTP.audio.sfx("nut"); dongAlbum(); };
      w.appendChild(nutDong);
    }
    setTimeout(function () {
      c2.width = Math.min(1600, window.innerWidth); c2.height = Math.round(c2.width * window.innerHeight / window.innerWidth);
      if (!anhKet) CTP.ve.nen(c2, k.nen || (dt.ban_do && dt.ban_do.nen), c2.width, c2.height);
    }, 0);
    // tranh hiện một mình ~2 giây rồi chữ mới mờ dần vào
    if (anhKet) { w.classList.add("ngam"); setTimeout(function () { w.classList.remove("ngam"); }, 2200); }
    var khungTai = U.khungKet(doan);                                                   // 6/12: tranh khung của từng trang
    if (phim) khungTai.forEach(function (x) { phim.taiTruoc(x); });               // 11/12: tải trước mọi khung ngay từ đầu phim
    var i = 0, b = U.bac(), soTrang = 0;
    function trang() {
      chu.innerHTML = ""; noi.innerHTML = "";
      w.classList.remove("xem-tranh");
      // 11/12: chữ và giọng của trang chờ tranh của trang hiện ra (phim.canh gọi lại), không chạy trước tranh
      if (phim) chu.classList.remove("hien");
      var lanTrang = ++soTrang, tranhSan = !phim, choTranh = null;
      if (phim) phim.canh(i < doan.length ? i : -1, khungTai[i], function () {
        if (lanTrang !== soTrang) return;
        tranhSan = true; if (choTranh) { var f = choTranh; choTranh = null; f(); }
      });
      if (i < doan.length) { var dai = String((doan[i] || {}).en || "").length + String((doan[i] || {}).vi || "").length; doDaiTrang = Math.max(5500, Math.min(16000, 2200 + dai * 45)) + (i === 0 ? 2200 : 0); }
      henTuChay();
      nutTranh.innerHTML = CTP.htmlEmoji("🖼️ " + esc(U.t({ vi: "Xem tranh", en: "View picture" })));
      if (i < doan.length) {
        w.classList.remove("trang-cuoi");
        var p = doan[i], dd = el("div", "doan");
        var nnT = CTP.nn().thoai;                                                     // 5/12: theo mục Ngôn ngữ (thoại)
        var chinh = nnT === "vi" ? (p.vi || p.en) : (p.en || p.vi);
        dd.appendChild(el("div", "", U.toTu(chinh)));
        if (nnT === "song_ngu" && p.en && p.vi) dd.appendChild(el("div", "en", esc(p.vi)));
        chu.appendChild(dd);
        var hang3 = el("div", "dong-nut");
        if (p.en) hang3.appendChild(U.nut("🔊", "nho", function () { CTP.audio.docThoai(p, p.en, p.ai || "ke"); }));
        else if (CTP.audio.coGiongVi()) hang3.appendChild(U.nut("🔊", "nho", function () { CTP.audio.docVi(chinh); }));
        if (p.en && p.vi) hang3.appendChild(U.nut({ song_ngu: "EN·VI", en: "EN", vi: "VI" }[nnT], "nho", function () { U.vongThoai(); trang(); }));
        hang3.appendChild(U.nut((i + 1) + "/" + doan.length + "  " + U.t({ vi: "Tiếp ▶", en: "Next ▶" }), "chinh", function () { i++; trang(); }));
        chu.appendChild(hang3);
        var batDauTrang = function () {
          chu.classList.remove("hien"); void chu.offsetWidth; chu.classList.add("hien");     // mờ dần vào mỗi trang
          if (CTP.audio.coThuAm(p) && hs.cai_dat.tu_doc !== false) CTP.audio.docThoai(p, p.en, p.ai || "ke");   // D57
        };
        if (tranhSan) batDauTrang(); else choTranh = batDauTrang;
      } else {
        w.classList.add("trang-cuoi");
        noi.appendChild(el("div", "dong", "<b>" + esc(U.t({ vi: "Album kỷ niệm", en: "Memory Album" })) + "</b>"));
        noi.appendChild(U.noiSoKet(dt));
        if (o.album) {                                                                // Album: xem lại hoặc đóng
          var hA = el("div", "dong-nut");
          hA.appendChild(U.nut(U.t({ vi: "Xem lại ↺", en: "Watch again ↺" }), "chinh", function () { i = 0; trang(); }));
          hA.appendChild(U.nut(U.t({ vi: "Đóng", en: "Close" }), "xanh-duong", dongAlbum));
          noi.insertBefore(hA, noi.children[1] || null);   // nút ngay dưới tiêu đề, khỏi phải cuộn
          return;
        }
        var con = dt.ket.length - Object.keys(hs.ket[dt.ma]).length;
        if (con > 0) noi.appendChild(el("div", "dong", esc(U.t({ vi: "Còn " + con + " kết cục chưa gặp. Thử chọn đường khác xem, biết đâu lại ra kết mới!", en: con + (con > 1 ? " endings" : " ending") + " still to find. Try a different path, and you may find a new one!" }))));
        var hang4 = el("div", "dong-nut");
        // Phần 3 (D49): hết một chương thì mời sang chương sau
        var mc = /^(.*-)(\d+)$/.exec(dt.mang_luu ? dt.ma : "");
        var sau = mc && CTP.main.truyen(mc[1] + (Number(mc[2]) + 1));
        if (sau) hang4.appendChild(U.nut(U.t({ vi: "Sang chương sau ▶", en: "Next chapter ▶" }), "chinh", function () { CTP.main.choiMoi(sau.ma); }));
        hang4.appendChild(U.nut(U.t({ vi: "Chơi lại", en: "Play again" }), sau ? "" : "chinh", function () { CTP.main.choiMoi(dt.ma); }));
        hang4.appendChild(U.nut(U.t({ vi: "Về sảnh", en: "Home" }), "xanh-duong", function () { U.sanh(dt.ma); }));
        noi.appendChild(hang4);
      }
    }
    trang();
  };

  // ---------- Dừng, lưu ----------
  function luu() {
    if (!data || !st || st.ket) return;
    CTP.store.set("luu." + data.ma, { st: st, luc: Date.now() });
    var hs = CTP.hoSo();
    if (hs.cuoi !== data.ma) { hs.cuoi = data.ma; CTP.luuHoSo(); }
  }
  C.luu = luu;
  function menuDung() {
    luu();
    var nut = [
      { chu: U.t({ vi: "Chơi tiếp", en: "Continue" }), kieu: "chinh" },
      { chu: U.t({ vi: "Về sảnh", en: "Home" }), kieu: "xanh-duong", fn: function () { U.sanh(data.ma); } },
      { chu: U.t({ vi: "Bản đồ", en: "Map" }), kieu: "xanh-duong", fn: function () { U.chonTruyen(); } },
      { chu: U.t({ vi: "Tùy chọn", en: "Options" }), kieu: "xanh-duong", fn: function () { CTP.dangChoi = "tuy-chon"; U.tuyChon(function () { CTP.main.choiTiep(data.ma); }); } },
      { chu: U.t({ vi: "Lưu và thoát", en: "Save & quit" }), kieu: "", fn: luuVaThoat }
    ];
    if (CTP.tester()) nut.splice(1, 0, { chu: "🛠 Kiểm thử", kieu: "xanh-duong", fn: bangKiemThu });
    U.hop(U.t({ vi: "Tạm dừng", en: "Paused" }), "<div class='dong'>" + esc(U.t({ vi: "Đã lưu ván chơi.", en: "Your game is saved." })) + "</div>", nut, { bamNgoai: true });
  }
  // Lưu và thoát: lưu ván; trong app Android thì đóng app, trên web thì về màn mở đầu
  function luuVaThoat() {
    luu();
    if (window.AndroidApp && AndroidApp.exit) { AndroidApp.exit(); return; }
    U.manChinh();
    U.bao({ vi: "Đã lưu ván. Lần sau bấm Chơi tiếp để chơi tiếp nhé.", en: "Saved. Tap Continue next time." });
  }
  C.luuVaThoat = luuVaThoat;
  // Bảng công cụ kiểm thử (D54)
  function bangKiemThu() {
    var w = el("div", "hop bang-kiem-thu"), dong;
    w.appendChild(el("div", "ruy-bang", "Kiểm thử"));
    var hang = el("div", "dong-nut");
    hang.appendChild(U.nut("Mọi vật phẩm", "nho", function () { L.moiVat(data, st); luu(); veThanh(); U.bao("Đã có mọi vật phẩm."); }));
    hang.appendChild(U.nut("Sáng mọi phép thuật", "nho", function () { L.moiPhep(data, st); luu(); veThanh(); U.bao("Mọi trang phép thuật đã sáng."); }));
    hang.appendChild(U.nut("Học mọi từ", "nho", function () { L.moiTu(data, st); luu(); veThanh(); U.bao("Đã học mọi từ của truyện."); }));
    w.appendChild(hang);
    w.appendChild(el("div", "dong", "<b>Nhảy tới nút</b> (đang ở: " + esc(st.nut || "?") + ")"));
    var ds = el("div", "ds-nut-kt");
    Object.keys(data.nut).forEach(function (id) {
      ds.appendChild(U.nut(id, "nho" + (id === st.nut ? " dang" : ""), function () { dong(); cheDo = "ban_do"; xuLy(L.nhayNut(data, st, id)); }));
    });
    w.appendChild(ds);
    var cuoi = el("div", "dong-nut");
    cuoi.appendChild(U.nut("Đóng", "chinh", function () { dong(); }));
    w.appendChild(cuoi);
    dong = U.phu(w, { bamNgoai: true });
  }
  C.menuDung = menuDung;
})();
