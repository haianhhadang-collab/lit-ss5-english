// Journey of the Dreams · thuthach.js
// Thử thách gắn vào điểm chạm (diem_cham.thu_thach), chơi trên lớp phủ, không có thua:
//   "vong"        – chạm đúng lúc: vòng sáng thu nhỏ dần về đích, chạm khi vòng trùng đích (so_lan lần)
//   "cho_thoi_co" – chờ thời cơ: vật nguy hiểm hiện theo nhịp (nhip lần), tới quãng nghỉ thì chạm
//   "nghe_chon"   – nghe từ rồi chọn tranh (hoặc chọn trang phép) cho cả danh sách từ, liên tiếp
// Sai, sớm, muộn: không mất gì, cửa sổ chạm nới rộng dần. Làm xong → choi.js gọi CTP.L.thuThachXong.
// API: CTP.thuThach.mo(data, st, canh, hs, xong(boolDaXong))
//
// 6/12: bảy minigame mới (game2/kich-ban/_nguon/MINIGAME-S2.md, DINH-DANG-KICH-BAN.md §4.6):
//   ghep_hinh, lat_the, nho_chuoi, noi_sao, sap_xep, phan_loai, me_cung.
// Mỗi minigame tách hai phần: MÔ HÌNH thuần (phần 1, không đụng DOM: xáo, sinh mê cung, luật đúng sai, bước gợi ý)
// và GIAO DIỆN (phần 2, cuối tệp). Bot kiểm (tools/test-cac-duong.js, test-ngau-nhien.js) gọi đúng phần mô hình
// bằng require("www/js/thuthach.js"), nên ván bot giải được cũng là ván bé chơi được.
"use strict";

// ==================== Phần 1: mô hình minigame thuần (CTP.minigame; trong node: module.exports) ====================
(function (root) {
  var M = {};
  M.KIEU = ["ghep_hinh", "lat_the", "nho_chuoi", "noi_sao", "sap_xep", "phan_loai", "me_cung"];

  // ---------- Tiện ích ----------
  // Trường theo bậc: {de, vua, kho} thì lấy theo bậc (thiếu bậc nào thì lấy vua, rồi de, rồi kho); số, chuỗi thì dùng chung
  function laTheoBac(v) { return !!v && typeof v === "object" && !(v instanceof Array) && ("de" in v || "vua" in v || "kho" in v); }
  function theoBac(v, bac, md) {
    if (v === undefined || v === null) v = md;
    if (!laTheoBac(v)) return v;
    var x = v[bac];
    if (x === undefined) x = v.vua;
    if (x === undefined) x = v.de;
    if (x === undefined) x = v.kho;
    if (x === undefined && md !== undefined && md !== v) return theoBac(md, bac);
    return x;
  }
  M.theoBac = theoBac; M.laTheoBac = laTheoBac;
  // Băm chuỗi (FNV-1a) → hạt ngẫu nhiên cố định, ví dụ theo mã điểm chạm
  function bam(s) {
    s = String(s); var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  // Bộ sinh số ngẫu nhiên có hạt (mulberry32, giống CTP.rng)
  function taoRng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  M.bam = bam; M.rng = taoRng;
  function tron(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function chonR(a, r) { return a[Math.floor(r() * a.length)]; }
  function kep(v, a, b) { v = Number(v); if (!(v === v)) v = a; return v < a ? a : v > b ? b : v; }
  function giongNhau(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
  function tatCa(a, f) { for (var i = 0; i < a.length; i++) if (!f(a[i], i)) return false; return true; }
  // Chuỗi chữ Latinh (một hay nhiều từ) là từ tiếng Anh; còn lại (emoji…) là hình
  function laChu(s) { return typeof s === "string" && /^[A-Za-z][A-Za-z'\-]*( [A-Za-z][A-Za-z'\-]*)*$/.test(s); }
  M.laChu = laChu;
  // Mặt thẻ: { loai: "chu" | "icon" | "tranh" | "nghia", chu, icon, tranh }
  function mat(v) {
    if (v && typeof v === "object") {
      if (v.tranh) return { loai: "tranh", tranh: v.tranh };
      if (v.chu) return { loai: "chu", chu: String(v.chu).toUpperCase() };
      if (v.icon) return { loai: "icon", icon: v.icon };
    }
    var s = String(v === undefined || v === null ? "" : v);
    return laChu(s) ? { loai: "chu", chu: s.toUpperCase() } : { loai: "icon", icon: s };
  }
  // Nghĩa tiếng Việt của một cặp thẻ: cap.nghia (chuỗi hoặc {vi}) → nghĩa đúng của từ trong truyện
  function nghiaViet(data, tu, p) {
    if (p && p.nghia) return typeof p.nghia === "string" ? p.nghia : (p.nghia.vi || "");
    var w = data && data.tu && data.tu[tu];
    if (w && w.nghia) for (var i = 0; i < w.nghia.length; i++) if (w.nghia[i].dung) return w.nghia[i].vi || "";
    return (w && w.vi) || "";
  }
  // Nhãn các sao (noi_sao) ở một bậc: chuỗi "STAR" (mỗi ký tự một sao) hoặc danh sách
  function nhanSao(tt, bac) {
    var n = theoBac(tt.nhan_diem, bac);
    if (n === undefined || n === null) return null;
    return typeof n === "string" ? n.split("") : n.map(function (x) { return String(x); });
  }
  M.nhanSao = nhanSao;

  // ---------- Từ tiếng Anh một minigame dùng (bien-dich và bot kiểm có trong danh sách từ của truyện) ----------
  // cung: từ bắt buộc phải có; mem: từ ghép từ nhãn sao (thiếu chỉ cảnh báo)
  M.tuCua = function (tt) {
    var cung = [], mem = [];
    function them(ds, w) { w = String(w || "").toUpperCase(); if (w && ds.indexOf(w) < 0) ds.push(w); }
    (typeof tt.tu === "string" ? [tt.tu] : Array.isArray(tt.tu) ? tt.tu : []).forEach(function (w) { them(cung, w); });
    if (tt.kieu === "lat_the") (tt.cap || []).forEach(function (p) {
      [p.a, p.b].forEach(function (v) { var f = mat(v); if (v !== undefined && f.loai === "chu") them(cung, f.chu); });
    });
    if (tt.kieu === "sap_xep" || tt.kieu === "phan_loai") (tt.the || []).forEach(function (t) { if (t.tu) them(cung, t.tu); });
    if (tt.kieu === "noi_sao" && !tt.tu) ["de", "vua", "kho"].forEach(function (b) {
      var n = nhanSao(tt, b);
      if (n && n.length > 1 && tatCa(n, function (x) { return /^[A-Za-z]$/.test(x); })) them(mem, n.join(""));
    });
    return { cung: cung, mem: mem.filter(function (w) { return cung.indexOf(w) < 0; }) };
  };

  var MG = {};   // từng kiểu: { tao, lam, dung (bước đúng), bua (bước ngẫu nhiên), giup (tùy) }

  // ---------- 1. ghep_hinh: ghép hình bị xáo trộn ----------
  // Trạng thái: o[ô] = mảnh đang nằm ở ô (mảnh i đúng chỗ khi nằm ở ô i); quay[mảnh] = 0..3 (×90°).
  // Kiểu "truot": ô trống là o[i] = -1 (mảnh cuối bị bỏ); vet = các vị trí ô trống đã đi qua kể từ hình gốc,
  // đi ngược vet là lời giải (gợi ý, giúp, bot đều dùng).
  function keO(m, i) {
    var c = i % m.cot, h = Math.floor(i / m.cot), ra = [];
    if (h > 0) ra.push(i - m.cot);
    if (h < m.hang - 1) ra.push(i + m.cot);
    if (c > 0) ra.push(i - 1);
    if (c < m.cot - 1) ra.push(i + 1);
    return ra;
  }
  function truotO(m, j) {
    m.o[m.trong] = m.o[j]; m.o[j] = -1;
    if (m.vet.length >= 2 && m.vet[m.vet.length - 2] === j) m.vet.pop(); else m.vet.push(j);
    m.trong = j;
  }
  function ghepXong(m) {
    for (var i = 0; i < m.n; i++) {
      if (m.cach === "truot") { if (i < m.n - 1 ? m.o[i] !== i : m.o[i] !== -1) return false; }
      else if (m.o[i] !== i || m.quay[i] !== 0) return false;
    }
    return true;
  }
  function ghepKhoa(m, i) { return m.cach !== "truot" && m.o[i] === i && m.quay[i] === 0; }
  M.ghepKhoa = ghepKhoa;
  MG.ghep_hinh = {
    tao: function (data, tt, bac, r) {
      var lu = theoBac(tt.luoi, bac, { de: [2, 2], vua: [3, 3], kho: [4, 3] });
      if (typeof lu === "number") lu = [lu, lu];
      var cot = kep(lu[0] | 0, 2, 6), hang = kep((lu[1] || lu[0]) | 0, 2, 6), n = cot * hang;
      // "truot" và "xoay" ghi một giá trị thì chỉ áp ở bậc Khó (thiết kế: chỉ nên dùng ở Khó); ghi {de, vua, kho} thì theo đúng bậc
      var cach = laTheoBac(tt.cach) ? theoBac(tt.cach, bac) : (tt.cach === "truot" && bac === "kho" ? "truot" : "doi_cho");
      if (cach !== "truot") cach = "doi_cho";
      var xoay = laTheoBac(tt.xoay) ? !!theoBac(tt.xoay, bac) : (!!tt.xoay && bac === "kho");
      if (cach === "truot") xoay = false;
      var m = { cot: cot, hang: hang, n: n, cach: cach, xoay: xoay, vien: !!theoBac(tt.goi_y_vien, bac, { de: true, vua: false, kho: false }),
        o: [], quay: [], sai: 0, xong: false };
      for (var i = 0; i < n; i++) { m.o.push(i); m.quay.push(0); }
      if (cach === "truot") {
        m.trong = n - 1; m.o[n - 1] = -1; m.vet = [n - 1];
        var truoc = -1, k = 0;
        while ((k < 14 + n * 4 || m.vet.length < 6) && k < 500) {
          var ke = keO(m, m.trong).filter(function (x) { return x !== truoc; });
          truoc = m.trong; truotO(m, chonR(ke, r)); k++;
        }
      } else {
        var lan = 0;
        do { tron(m.o, r); lan++; } while (lan < 200 && m.o.filter(function (p, i) { return p === i; }).length > Math.floor(n / 4));
        if (xoay) {
          var co = false;
          for (var p = 0; p < n; p++) if (r() < 0.5) { m.quay[p] = 1 + Math.floor(r() * 3); co = true; }
          if (!co) m.quay[m.o[0]] = 2;
        }
      }
      m.xong = ghepXong(m);
      return m;
    },
    lam: function (m, hd) {
      if (m.cach === "truot") {
        if (hd.k !== "truot" || keO(m, m.trong).indexOf(hd.i) < 0) return { bo_qua: true };
        var dai = m.vet.length, trong = m.trong;
        truotO(m, hd.i);
        var tot = m.vet.length < dai;
        if (!tot) m.sai++;
        m.xong = ghepXong(m);
        return { dung: tot, tu: hd.i, den: trong };
      }
      if (hd.k === "xoay") {
        if (ghepKhoa(m, hd.i)) return { bo_qua: true };
        var p = m.o[hd.i];
        m.quay[p] = (m.quay[p] + 1) % 4;
        m.xong = ghepXong(m);
        return { dung: true, xoay: true, khoa: ghepKhoa(m, hd.i) ? [hd.i] : [] };
      }
      var a = hd.a, b = hd.b;
      if (hd.k !== "doi" || a === b || a < 0 || b < 0 || a >= m.n || b >= m.n || ghepKhoa(m, a) || ghepKhoa(m, b)) return { bo_qua: true };
      var t = m.o[a]; m.o[a] = m.o[b]; m.o[b] = t;
      var dung = m.o[a] === a || m.o[b] === b;
      if (!dung) m.sai++;
      m.xong = ghepXong(m);
      return { dung: dung, doi: true, khoa: [a, b].filter(function (i) { return ghepKhoa(m, i); }) };
    },
    dung: function (m) {
      if (m.cach === "truot") return { k: "truot", i: m.vet[m.vet.length - 2] };
      for (var i = 0; i < m.n; i++) if (m.o[i] === i && m.quay[i] !== 0) return { k: "xoay", i: i };
      for (i = 0; i < m.n; i++) if (m.o[i] !== i) return { k: "doi", a: i, b: m.o.indexOf(i) };
      return null;
    },
    bua: function (m, r) {
      if (m.cach === "truot") return { k: "truot", i: chonR(keO(m, m.trong), r) };
      var mo = []; for (var i = 0; i < m.n; i++) if (!ghepKhoa(m, i)) mo.push(i);
      if (m.xoay && (mo.length < 2 || r() < 0.3)) return { k: "xoay", i: chonR(mo, r) };
      tron(mo, r);
      return { k: "doi", a: mo[0], b: mo[1] };
    }
  };

  // ---------- 2. lat_the: lật thẻ tìm cặp ----------
  // the[i] = { cap, mat, tu, xong }; mo = các thẻ đang ngửa chưa thành cặp (tối đa 2)
  MG.lat_the = {
    tao: function (data, tt, bac, r, opt) {
      var cap = (tt.cap || []).slice();
      var so = kep(theoBac(tt.so_cap, bac, { de: 3, vua: 5, kho: 6 }) | 0, 1, Math.max(1, cap.length));
      // kieu_the (kiểu thẻ; trường "kieu" đã là kiểu thử thách): hinh_hinh, tu_hinh, tu_nghia
      var kieu = theoBac(tt.kieu_the, bac, { de: "hinh_hinh", vua: "tu_hinh", kho: "tu_nghia" });
      if (["hinh_hinh", "tu_hinh", "tu_nghia"].indexOf(kieu) < 0) kieu = "tu_hinh";
      if (kieu === "tu_nghia" && opt.chiEn) kieu = "tu_hinh";      // thoại chỉ tiếng Anh: không hiện nghĩa tiếng Việt
      tron(cap, r); cap = cap.slice(0, so);
      var the = [];
      cap.forEach(function (p, k) {
        var a = mat(p.a), b = mat(p.b !== undefined ? p.b : p.a);
        var tu = a.loai === "chu" ? a.chu : b.loai === "chu" ? b.chu : "";
        var m1 = a, m2 = b;
        if (kieu === "hinh_hinh") { m1 = m2 = (b.loai !== "chu" ? b : a); }
        else if (kieu === "tu_nghia") { var vi = nghiaViet(data, tu, p); if (vi) m2 = { loai: "nghia", chu: vi }; }
        the.push({ cap: k, mat: m1, tu: tu, xong: false }, { cap: k, mat: m2, tu: tu, xong: false });
      });
      tron(the, r);
      return { cach: kieu, the: the, mo: [], so: cap.length, sai: 0, xong: !the.length, xem_truoc: bac === "de" ? 2000 : 0 };
    },
    lam: function (m, hd) {
      if (hd.k === "up") { var u = m.mo; m.mo = []; return { up: u }; }
      var i = hd.i, t = m.the[i];
      if (hd.k !== "lat" || !t || t.xong || m.mo.indexOf(i) >= 0) return { bo_qua: true };
      if (m.mo.length >= 2) m.mo = [];
      m.mo.push(i);
      if (m.mo.length < 2) return { dung: true, mo: true };
      var a = m.the[m.mo[0]], cap = m.mo.slice();
      if (a.cap === t.cap) {
        a.xong = t.xong = true; m.mo = [];
        m.xong = tatCa(m.the, function (x) { return x.xong; });
        return { dung: true, cap: cap, tu: t.tu };
      }
      m.sai++;
      return { dung: false, cap: cap };
    },
    dung: function (m) {
      if (m.mo.length >= 2) return { k: "up" };
      var i;
      if (m.mo.length === 1) {
        var c = m.the[m.mo[0]].cap;
        for (i = 0; i < m.the.length; i++) if (i !== m.mo[0] && !m.the[i].xong && m.the[i].cap === c) return { k: "lat", i: i };
      }
      for (i = 0; i < m.the.length; i++) if (!m.the[i].xong) return { k: "lat", i: i };
      return null;
    },
    bua: function (m, r) {
      if (m.mo.length >= 2) return { k: "up" };
      var ds = []; m.the.forEach(function (t, i) { if (!t.xong && m.mo.indexOf(i) < 0) ds.push(i); });
      return { k: "lat", i: chonR(ds, r) };
    },
    // Giúp: lật luôn một cặp đúng
    giup: function (m) {
      if (m.mo.length >= 2) m.mo = [];
      var kq = null;
      for (var lan = 0; lan < 2 && !m.xong; lan++) kq = M.lam(m, MG.lat_the.dung(m));
      return kq;
    }
  };
  // Một cặp chưa lật được (để nháy gợi ý)
  M.capGoiY = function (m) {
    for (var i = 0; i < m.the.length; i++) if (!m.the[i].xong)
      for (var j = i + 1; j < m.the.length; j++) if (m.the[j].cap === m.the[i].cap) return [i, j];
    return [];
  };

  // ---------- 3. nho_chuoi: nhớ chuỗi đèn, tiếng ----------
  // vong[k] = chuỗi id của vòng k (vòng sau dài hơn một bước); v: vòng đang chơi; vt: số bước bé đã bấm đúng trong vòng
  MG.nho_chuoi = {
    tao: function (data, tt, bac, r) {
      var nut = (tt.nut || []).slice(0, 6), ids = nut.map(function (x) { return String(x.id); });
      var soVong = kep(theoBac(tt.so_vong, bac, 1) | 0, 1, 3), vong = [], k;
      var dd = theoBac(tt.do_dai, bac, { de: 3, vua: 4, kho: 6 }) | 0;
      if (tt.chuoi && tt.chuoi.length) {
        // chuỗi cố định theo truyện; do_dai (nếu có) cắt bớt ở bậc thấp, vòng trước ngắn hơn vòng sau một bước
        var ch = tt.chuoi.map(String), dai = tt.do_dai !== undefined ? kep(dd, 1, ch.length) : ch.length;
        for (k = 0; k < soVong; k++) vong.push(ch.slice(0, Math.max(1, dai - (soVong - 1 - k))));
      } else {
        dd = Math.max(2, dd);
        var ds = [];
        while (ds.length < dd + soVong - 1) {
          var x = chonR(ids, r);
          if (ids.length > 1 && ds.length >= 2 && x === ds[ds.length - 1] && x === ds[ds.length - 2]) continue;   // tránh ba lần liền một nút
          ds.push(x);
        }
        for (k = 0; k < soVong; k++) vong.push(ds.slice(0, dd + k));
      }
      return { nut: nut, vong: vong, v: 0, vt: 0, sai: 0, sai_vong: 0, xong: !ids.length };
    },
    lam: function (m, hd) {
      var cv = m.vong[m.v];
      if (hd.k !== "bam" || !cv) return { bo_qua: true };
      if (String(hd.id) === cv[m.vt]) {
        m.vt++;
        if (m.vt < cv.length) return { dung: true };
        m.v++; m.vt = 0; m.sai_vong = 0;
        m.xong = m.v >= m.vong.length;
        return { dung: true, het_vong: true };
      }
      m.sai++; m.sai_vong++; m.vt = 0;          // sai: vòng phát lại chậm hơn, bé bấm lại từ đầu vòng
      return { dung: false };
    },
    dung: function (m) { return m.xong ? null : { k: "bam", id: m.vong[m.v][m.vt] }; },
    bua: function (m, r) { return { k: "bam", id: String(chonR(m.nut, r).id) }; }
  };

  // ---------- 4. noi_sao: nối sao thành chòm ----------
  // duong: các cạnh [a, b] cần nối; con[k]: cạnh k chưa nối; hien: sao đang đứng (-1: chưa chọn)
  function canhGiua(m, a, b) {
    for (var k = 0; k < m.duong.length; k++) if (m.con[k]) {
      var d = m.duong[k];
      if ((d[0] === a && d[1] === b) || (d[0] === b && d[1] === a)) return k;
    }
    return -1;
  }
  function coCanh(m, i) {
    for (var k = 0; k < m.duong.length; k++) if (m.con[k] && (m.duong[k][0] === i || m.duong[k][1] === i)) return true;
    return false;
  }
  MG.noi_sao = {
    tao: function (data, tt) {
      var diem = tt.diem || [], n = diem.length, duong = [];
      if (tt.duong && tt.duong.length) duong = tt.duong.map(function (p) { return [p[0] | 0, p[1] | 0]; });
      else for (var i = 0; i + 1 < n; i++) duong.push([i, i + 1]);
      return { diem: diem, duong: duong, con: duong.map(function () { return true; }), so_con: duong.length, hien: -1, da: [], sai: 0, xong: !duong.length };
    },
    lam: function (m, hd) {
      var i = hd.i;
      if (hd.k !== "cham" || !(i >= 0 && i < m.diem.length) || i === m.hien) return { bo_qua: true };
      if (m.hien >= 0) {
        var k = canhGiua(m, m.hien, i);
        if (k >= 0) {
          var a = m.hien;
          m.con[k] = false; m.so_con--; m.da.push(k); m.hien = i;
          m.xong = m.so_con === 0;
          return { dung: true, noi: [a, i] };
        }
      }
      if ((m.hien < 0 || !coCanh(m, m.hien)) && coCanh(m, i)) { m.hien = i; return { dung: true, chon: true }; }
      if (hd.nhe) return { bo_qua: true };          // kéo lướt qua sao khác: không tính sai
      m.sai++;
      return { dung: false };
    },
    dung: function (m) {
      var k;
      if (m.hien >= 0) for (k = 0; k < m.duong.length; k++) if (m.con[k]) {
        if (m.duong[k][0] === m.hien) return { k: "cham", i: m.duong[k][1] };
        if (m.duong[k][1] === m.hien) return { k: "cham", i: m.duong[k][0] };
      }
      for (k = 0; k < m.duong.length; k++) if (m.con[k]) return { k: "cham", i: m.duong[k][0] };
      return null;
    },
    bua: function (m, r) { return { k: "cham", i: Math.floor(r() * m.diem.length) }; }
  };

  // ---------- 5. sap_xep: xếp đúng thứ tự ----------
  // o[ô] = id thẻ đang đặt; khoa[ô]: đã đúng, khóa lại; khay: thẻ chưa đặt.
  // Bậc Dễ: đặt thẻ nào kiểm thẻ đó. Bậc Vừa, Khó: đặt đủ hàng rồi mới kiểm; thẻ sai về khay.
  function timThe(ds, id) { for (var i = 0; i < (ds || []).length; i++) if (String(ds[i].id) === String(id)) return ds[i]; return null; }
  M.timThe = timThe;
  MG.sap_xep = {
    tao: function (data, tt, bac, r) {
      var bo = bac === "de" ? (tt.bo_o_de || []).map(String) : [];
      var dung = (tt.dung || (tt.the || []).map(function (t) { return t.id; })).map(String)
        .filter(function (id) { return bo.indexOf(id) < 0 && timThe(tt.the, id); });
      var khay = dung.slice(), lan = 0;
      do { tron(khay, r); lan++; } while (khay.length > 1 && giongNhau(khay, dung) && lan < 50);
      return { dung_tt: dung, o: dung.map(function () { return null; }), khoa: dung.map(function () { return false; }), khay: khay,
        kiem_ngay: bac === "de", sai: 0, xong: !dung.length };
    },
    lam: function (m, hd) {
      var j;
      if (hd.k === "go") {
        j = hd.o;
        if (m.khoa[j] || m.o[j] === null || m.o[j] === undefined) return { bo_qua: true };
        m.khay.push(m.o[j]); m.o[j] = null;
        return { go: true };
      }
      if (hd.k !== "dat") return { bo_qua: true };
      var id = String(hd.id), i = hd.o;
      if (i === undefined || i === null || i < 0) i = m.o.indexOf(null);
      if (i < 0 || i >= m.o.length || m.khoa[i]) return { bo_qua: true };
      var tuO = m.o.indexOf(id), tuKhay = m.khay.indexOf(id);
      if (tuO === i) return { bo_qua: true };
      if (tuO < 0 && tuKhay < 0) return { bo_qua: true };
      if (tuO >= 0 && m.khoa[tuO]) return { bo_qua: true };
      if (tuKhay >= 0) m.khay.splice(tuKhay, 1); else m.o[tuO] = null;
      if (m.o[i] !== null) { if (tuO >= 0) m.o[tuO] = m.o[i]; else m.khay.push(m.o[i]); }    // đổi chỗ với thẻ đang nằm ở ô
      m.o[i] = id;
      if (m.kiem_ngay) {
        if (m.dung_tt[i] === id) { m.khoa[i] = true; m.xong = tatCa(m.khoa, function (x) { return x; }); return { dung: true, khoa: [i] }; }
        m.o[i] = null; m.khay.push(id); m.sai++;
        return { dung: false, tra: [id] };
      }
      if (m.o.indexOf(null) >= 0) return { dung: true, dat: true };
      var tra = [], khoa = [];
      for (j = 0; j < m.o.length; j++) if (!m.khoa[j]) {
        if (m.o[j] === m.dung_tt[j]) { m.khoa[j] = true; khoa.push(j); }
        else { tra.push(m.o[j]); m.khay.push(m.o[j]); m.o[j] = null; }
      }
      if (tra.length) m.sai++;
      m.xong = !tra.length;
      return { dung: !tra.length, kiem: true, khoa: khoa, tra: tra };
    },
    dung: function (m) {
      for (var i = 0; i < m.o.length; i++) if (!m.khoa[i] && m.o[i] !== m.dung_tt[i]) return { k: "dat", id: m.dung_tt[i], o: i };
      return null;
    },
    bua: function (m, r) {
      var mo = []; m.khoa.forEach(function (k, i) { if (!k) mo.push(i); });
      if (!m.khay.length) return { k: "go", o: chonR(mo, r) };
      return { k: "dat", id: chonR(m.khay, r), o: chonR(mo, r) };
    },
    // Giúp: đặt đúng một thẻ và khóa luôn
    giup: function (m) {
      for (var i = 0; i < m.o.length; i++) if (!m.khoa[i]) {
        var id = m.dung_tt[i], tuO = m.o.indexOf(id), tuKhay = m.khay.indexOf(id);
        if (tuKhay >= 0) m.khay.splice(tuKhay, 1); else if (tuO >= 0) m.o[tuO] = null;
        if (m.o[i] !== null && m.o[i] !== id) m.khay.push(m.o[i]);
        m.o[i] = id; m.khoa[i] = true;
        m.xong = tatCa(m.khoa, function (x) { return x; });
        return { dung: true, khoa: [i], giup: true };
      }
      return null;
    }
  };

  // ---------- 6. phan_loai: chia vào giỏ ----------
  function dsGio(t) { return (t.gio instanceof Array ? t.gio : [t.gio]).map(String); }
  MG.phan_loai = {
    tao: function (data, tt, bac, r) {
      var bo = bac === "de" ? (tt.bo_o_de || []).map(String) : [];
      var gio = (tt.gio || []).filter(function (g) { return bo.indexOf(String(g.id)) < 0; });
      var idGio = gio.map(function (g) { return String(g.id); });
      var the = (tt.the || []).filter(function (t) { return bo.indexOf(String(t.id)) < 0; }).map(function (t) {
        return { id: String(t.id), gio: dsGio(t).filter(function (g) { return idGio.indexOf(g) >= 0; }), d: t, xong: false, sai: 0 };
      }).filter(function (t) { return t.gio.length; });
      tron(the, r);
      return { gio: gio, the: the, chi_chu: bac === "kho", sai: 0, xong: !the.length };
    },
    lam: function (m, hd) {
      var t = null;
      for (var i = 0; i < m.the.length; i++) if (m.the[i].id === String(hd.id)) t = m.the[i];
      if (hd.k !== "bo" || !t || t.xong) return { bo_qua: true };
      if (t.gio.indexOf(String(hd.gio)) >= 0) {
        t.xong = true;
        m.xong = tatCa(m.the, function (x) { return x.xong; });
        return { dung: true, the: t };
      }
      t.sai++; m.sai++;
      return { dung: false, the: t };
    },
    dung: function (m) {
      for (var i = 0; i < m.the.length; i++) if (!m.the[i].xong) return { k: "bo", id: m.the[i].id, gio: m.the[i].gio[0] };
      return null;
    },
    bua: function (m, r) {
      var con = m.the.filter(function (t) { return !t.xong; });
      return { k: "bo", id: chonR(con, r).id, gio: String(chonR(m.gio, r).id) };
    }
  };

  // ---------- 7. me_cung: dẫn đường qua mê cung ----------
  // g: lưới ký tự ("#" tường, "S" đầu, "E" đích, "." lối, chữ cái khác hoặc chữ thường a–z: mảnh chữ).
  // Mê cung tự sinh: co = [số phòng ngang, số phòng dọc] → lưới (2w+1)×(2h+1), mỗi bước đi qua một phòng (buoc = 2).
  var HUONG = { len: [-1, 0], xuong: [1, 0], trai: [0, -1], phai: [0, 1] };
  M.HUONG = HUONG;
  function sinhMeCung(w, h, r) {
    var g = [], y, x;
    for (y = 0; y < 2 * h + 1; y++) { var hang = []; for (x = 0; x < 2 * w + 1; x++) hang.push("#"); g.push(hang); }
    var tham = {}, ngan = [[0, 0]];
    tham["0,0"] = true; g[1][1] = ".";
    while (ngan.length) {
      var cur = ngan[ngan.length - 1], ke = [];
      [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(function (d) {
        var ny = cur[0] + d[0], nx = cur[1] + d[1];
        if (ny >= 0 && ny < h && nx >= 0 && nx < w && !tham[ny + "," + nx]) ke.push([ny, nx]);
      });
      if (!ke.length) { ngan.pop(); continue; }
      var nx2 = chonR(ke, r);
      g[cur[0] + nx2[0] + 1][cur[1] + nx2[1] + 1] = ".";          // phá tường giữa hai phòng
      g[2 * nx2[0] + 1][2 * nx2[1] + 1] = ".";
      tham[nx2[0] + "," + nx2[1]] = true;
      ngan.push(nx2);
    }
    g[1][1] = "S"; g[2 * h - 1][2 * w - 1] = "E";
    return g;
  }
  M.sinhMeCung = sinhMeCung;
  function oQua(m, r, c) { var h = m.g[r]; return !!h && c >= 0 && c < h.length && h[c] !== "#" && h[c] !== undefined && h[c] !== " "; }
  function thuDi(m, vt, h) {
    var d = HUONG[h];
    for (var s = 1; s <= m.buoc; s++) if (!oQua(m, vt[0] + d[0] * s, vt[1] + d[1] * s)) return null;
    return [vt[0] + d[0] * m.buoc, vt[1] + d[1] * m.buoc];
  }
  M.thuDi = thuDi;
  // Đường ngắn nhất (BFS) từ vị trí hiện tại tới mảnh chữ gần nhất chưa nhặt, hết chữ thì tới đích
  function timDuong(m, tu) {
    var dich = {}, con = m.chu.filter(function (x) { return !x.nhat; });
    (con.length ? con : [{ r: m.dich[0], c: m.dich[1] }]).forEach(function (x) { dich[x.r + "," + x.c] = true; });
    var bd = tu || m.vt, k0 = bd[0] + "," + bd[1], truoc = {}, hang = [bd], dau = 0;
    truoc[k0] = null;
    while (dau < hang.length) {
      var p = hang[dau++], kp = p[0] + "," + p[1];
      if (dich[kp]) { var ds = []; while (truoc[kp]) { ds.unshift(truoc[kp].h); kp = truoc[kp].tu; } return ds; }
      for (var h in HUONG) {
        var q = thuDi(m, p, h);
        if (!q) continue;
        var kq = q[0] + "," + q[1];
        if (!(kq in truoc)) { truoc[kq] = { tu: kp, h: h }; hang.push(q); }
      }
    }
    return null;
  }
  M.timDuong = timDuong;
  MG.me_cung = {
    tao: function (data, tt, bac, r, opt) {
      var g, sinh = false;
      if (tt.luoi && tt.luoi.length) g = tt.luoi.map(function (s) { return String(s).split(""); });
      else {
        var co = theoBac(tt.co, bac, { de: [5, 5], vua: [7, 7], kho: [9, 9] });
        if (typeof co === "number") co = [co, co];
        // hạt cố định theo mã điểm chạm (và bậc): mỗi lần chơi, mỗi lần bot chạy đều ra cùng một mê cung
        var hat = tt.hat !== undefined ? tt.hat : (opt.hat || "me-cung");
        g = sinhMeCung(kep(co[0] | 0, 2, 15), kep((co[1] || co[0]) | 0, 2, 15), taoRng(bam(hat + "|" + bac)));
        sinh = true;
      }
      var m = { g: g, sinh: sinh, buoc: sinh ? 2 : 1, vt: null, dich: null, chu: [], tu: "", sai: 0, xong: false };
      var y, x, ch;
      for (y = 0; y < g.length; y++) for (x = 0; x < g[y].length; x++) {
        ch = g[y][x];
        if (ch === "S") m.vt = [y, x];
        else if (ch === "E") m.dich = [y, x];
        else if (/^[A-Za-z]$/.test(ch)) m.chu.push({ r: y, c: x, ch: ch.toUpperCase(), nhat: false });
      }
      if (!m.vt) m.vt = [0, 0];
      if (!m.dich) m.dich = m.vt.slice();
      var tu = String(tt.tu || "").toUpperCase().replace(/[^A-Z]/g, "");
      // mê cung tự sinh: rải chữ của "tu" vào các phòng (bậc Khó, hoặc nhat_chu: true ở mọi bậc)
      if (sinh && tu && (bac === "kho" || tt.nhat_chu)) {
        var phong = [];
        for (y = 1; y < g.length; y += 2) for (x = 1; x < g[y].length; x += 2) if (g[y][x] === ".") phong.push([y, x]);
        tron(phong, taoRng(bam((tt.hat !== undefined ? tt.hat : opt.hat || "") + "|chu|" + bac)));
        tu.split("").forEach(function (c, i) { if (phong[i]) m.chu.push({ r: phong[i][0], c: phong[i][1], ch: c, nhat: false }); });
      }
      // gán mỗi mảnh một vị trí trong từ (để hiện ô chữ); từ không ghi thì lấy chữ theo thứ tự đọc của lưới
      if (!tu) tu = m.chu.map(function (x) { return x.ch; }).join("");
      var daGan = {};
      m.chu.forEach(function (x) {
        for (var i = 0; i < tu.length; i++) if (!daGan[i] && tu.charAt(i) === x.ch) { daGan[i] = true; x.idx = i; return; }
        x.idx = -1;
      });
      m.tu = tu;
      return m;
    },
    lam: function (m, hd) {
      if (hd.k !== "di" || !HUONG[hd.h]) return { bo_qua: true };
      var q = thuDi(m, m.vt, hd.h);
      if (!q) { if (!hd.nhe) m.sai++; return { dung: false, cham_tuong: true }; }
      m.vt = q;
      var kq = { dung: true, di: true };
      m.chu.forEach(function (x) { if (!x.nhat && x.r === q[0] && x.c === q[1]) { x.nhat = true; kq.nhat = x; } });
      if (q[0] === m.dich[0] && q[1] === m.dich[1]) {
        if (tatCa(m.chu, function (x) { return x.nhat; })) { m.xong = true; kq.xong = true; }
        else kq.thieu = m.chu.filter(function (x) { return !x.nhat; }).map(function (x) { return x.ch; });
      }
      return kq;
    },
    dung: function (m) { var d = timDuong(m); return d && d.length ? { k: "di", h: d[0] } : null; },
    bua: function (m, r) { return { k: "di", h: chonR(["len", "xuong", "trai", "phai"], r) }; }
  };

  // ---------- API chung ----------
  // opt: { hat: chuỗi hạt (mã cảnh/mã điểm chạm), rng: hàm ngẫu nhiên (mặc định theo hạt), chiEn: thoại chỉ tiếng Anh }
  M.tao = function (data, tt, bac, opt) {
    opt = opt || {};
    bac = ["de", "vua", "kho"].indexOf(bac) >= 0 ? bac : "vua";
    var r = opt.rng || taoRng(bam((opt.hat || "") + "|" + bac));
    var m = MG[tt.kieu].tao(data || {}, tt, bac, r, opt);
    m.kieu = tt.kieu; m.bac = bac;
    return m;
  };
  M.lam = function (m, hd) { return hd ? MG[m.kieu].lam(m, hd) : { bo_qua: true }; };
  M.buocDung = function (m) { return m.xong ? null : MG[m.kieu].dung(m); };
  M.buocBua = function (m, r) { return m.xong ? null : MG[m.kieu].bua(m, r); };
  // Giúp một bước (Sổ hay Voy làm hộ): mặc định làm đúng bước kế tiếp
  M.giup = function (m) {
    if (m.xong) return null;
    if (MG[m.kieu].giup) return MG[m.kieu].giup(m);
    var hd = M.buocDung(m);
    return hd ? M.lam(m, hd) : null;
  };
  // Bot giải: đi bước đúng; bua (0–1) là tỉ lệ bước bừa xen vào (thử luật "không có thua"); hay bấm "giúp" khi sai nhiều
  M.giai = function (data, tt, bac, opt) {
    opt = opt || {};
    var r = opt.rng || taoRng(1), m = M.tao(data, tt, bac, { hat: opt.hat, rng: r, chiEn: opt.chiEn });
    var buoc = 0, giup = 0, gh = opt.gioi_han || 20000;
    while (!m.xong && buoc < gh) {
      buoc++;
      if (opt.bua && r() < opt.bua) { M.lam(m, M.buocBua(m, r)); continue; }
      if (opt.bua && m.sai >= 3 && r() < 0.3) { M.giup(m); giup++; continue; }
      var hd = M.buocDung(m);
      if (!hd) break;
      M.lam(m, hd);
    }
    return { xong: m.xong, buoc: buoc, sai: m.sai, giup: giup, m: m };
  };
  // Kiểm dữ liệu một minigame (bot và bien-dich kiểm cùng các điều này); trả danh sách lỗi
  M.kiem = function (data, tt) {
    var loi = [], k = tt.kieu;
    function L(s) { loi.push(k + ": " + s); }
    if (k === "ghep_hinh" && !tt.tranh) L("cần tranh (mã tranh cảnh hoặc đường dẫn ảnh)");
    if (k === "lat_the") {
      if (!tt.cap || tt.cap.length < 2) L("cần ít nhất 2 cặp trong cap");
      (tt.cap || []).forEach(function (p, i) { if (!p || p.a === undefined) L("cap[" + i + "] thiếu a"); });
      if (tt.kieu_the !== undefined) ["de", "vua", "kho"].forEach(function (b) {
        if (["hinh_hinh", "tu_hinh", "tu_nghia"].indexOf(theoBac(tt.kieu_the, b)) < 0) L("kieu_the phải là hinh_hinh, tu_hinh hoặc tu_nghia");
      });
    }
    if (k === "nho_chuoi") {
      var ids = (tt.nut || []).map(function (x) { return String(x.id); });
      if (ids.length < 2 || ids.length > 6) L("nut cần 2–6 nút (thiết kế: 3–6)");
      ids.forEach(function (id, i) { if (ids.indexOf(id) !== i) L("nút trùng id " + id); });
      (tt.chuoi || []).forEach(function (id) { if (ids.indexOf(String(id)) < 0) L("chuoi có id " + id + " không thuộc nut"); });
    }
    if (k === "noi_sao") {
      var n = (tt.diem || []).length;
      if (n < 2) L("cần ít nhất 2 điểm trong diem");
      (tt.diem || []).forEach(function (p, i) { if (!(p && p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1)) L("diem[" + i + "] phải là [x, y] trong 0–1"); });
      (tt.duong || []).forEach(function (p, i) { if (!(p && p[0] >= 0 && p[0] < n && p[1] >= 0 && p[1] < n && p[0] !== p[1])) L("duong[" + i + "] trỏ sao không có"); });
      ["de", "vua", "kho"].forEach(function (b) { var x = nhanSao(tt, b); if (x && x.length !== n) L("nhan_diem (bậc " + b + ") phải có " + n + " nhãn"); });
    }
    if (k === "sap_xep") {
      if (!tt.the || tt.the.length < 2) L("cần ít nhất 2 thẻ");
      (tt.dung || []).forEach(function (id) { if (!timThe(tt.the, id)) L("dung có id " + id + " không thuộc the"); });
      if (tt.dung && tt.the && tt.dung.length !== tt.the.length) L("dung phải liệt kê đủ " + tt.the.length + " thẻ");
      (tt.bo_o_de || []).forEach(function (id) { if (!timThe(tt.the, id)) L("bo_o_de có id " + id + " không thuộc the"); });
    }
    if (k === "phan_loai") {
      var gs = (tt.gio || []).map(function (g) { return String(g.id); });
      if (gs.length < 2 || gs.length > 4) L("gio cần 2–4 giỏ");
      if (!tt.the || tt.the.length < 2) L("cần ít nhất 2 thẻ");
      (tt.the || []).forEach(function (t) { dsGio(t).forEach(function (g) { if (gs.indexOf(g) < 0) L("thẻ " + t.id + " trỏ giỏ " + g + " không có"); }); });
    }
    if (k === "me_cung" && tt.luoi) {
      var s = tt.luoi.join("\n");
      if (s.indexOf("S") < 0 || s.indexOf("E") < 0) L("luoi cần một ô S (đầu) và một ô E (đích)");
    }
    // giải thử ở mọi bậc
    if (!loi.length) ["de", "vua", "kho"].forEach(function (b) {
      var kq = M.giai(data, tt, b, { hat: "kiem" });
      if (!kq.xong) L("bậc " + b + ": không giải được (" + kq.buoc + " bước)");
    });
    return loi;
  };

  // Minigame riêng của một mùa (Season 3: minigame-s3.js): khai mô hình bằng M.them, giao diện bằng CTP.thuThach.them
  M.them = function (kieu, mg) { if (M.KIEU.indexOf(kieu) < 0) M.KIEU.push(kieu); MG[kieu] = mg; };
  M.tien = { theoBac: theoBac, tron: tron, chonR: chonR, kep: kep, tatCa: tatCa };
  var kiemGoc = M.kiem, tuGoc = M.tuCua;
  M.kiem = function (data, tt) { var l = MG[tt.kieu] && MG[tt.kieu].kiem ? MG[tt.kieu].kiem(data, tt) : []; return l.length ? l : kiemGoc(data, tt); };
  M.tuCua = function (tt) {
    var r = tuGoc(tt);
    if (MG[tt.kieu] && MG[tt.kieu].tuCua) MG[tt.kieu].tuCua(tt).forEach(function (w) { w = String(w).toUpperCase(); if (r.cung.indexOf(w) < 0) r.cung.push(w); });
    return r;
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = M;
    if (require("fs").existsSync(require("path").join(__dirname, "minigame-s3.js"))) require("./minigame-s3.js")(M);
    // Season 4: bat_chu, doc_to (minigame-s4.js) cho bot chạy trong node
    if (require("fs").existsSync(require("path").join(__dirname, "minigame-s4.js"))) require("./minigame-s4.js")(M);
  } else root.CTP.minigame = M;
})(typeof window !== "undefined" ? window : this);

// ==================== Thử thách trên lớp phủ (giao diện) ====================
(function () {
  if (typeof CTP === "undefined" || typeof document === "undefined") return;     // chạy trong node (bot): chỉ dùng phần mô hình
  var T = CTP.thuThach = {};
  var L = CTP.L, U = CTP.ui, el = CTP.el, esc = CTP.esc;

  T.mo = function (data, st, canhId, hsId, xong) {
    var c = data.canh[canhId], h = c ? L.tim(c.diem_cham, hsId) : null, tt = L.thuThachCua(data, st, h);
    if (!tt) { xong(false); return; }
    var hop = el("div", "hop tt-hop");
    var huy = [];               // hàm dọn (hẹn giờ, rAF)
    var daDong = false, dong;
    function donHen() { huy.forEach(function (f) { try { f(); } catch (e) { } }); huy.length = 0; }
    function ketThuc(ok) {
      if (daDong) return;
      daDong = true;
      donHen();
      dong();
      xong(ok);
    }
    var ra = el("button", "nut-tron dong-ra emoji", "✖");
    ra.onclick = function () { CTP.audio.sfx("nut"); ketThuc(false); };
    hop.appendChild(ra);
    hop.appendChild(el("h3", "", esc(U.t(tt.nhan) || U.t(MAC_DINH[tt.kieu] || { vi: "Thử thách" }))));
    var chamTd = el("div", "tt-tien-do");
    hop.appendChild(chamTd);
    var san = el("div", "tt-san");
    hop.appendChild(san);
    var loi = el("div", "tt-loi", "");
    hop.appendChild(loi);
    dong = U.phu(hop, { dong: function () { ketThuc(false); }, sau: function () { if (!daDong) { daDong = true; donHen(); } } });
    var ctx = { data: data, st: st, tt: tt, san: san, loi: loi, chamTd: chamTd, huy: huy, ketThuc: ketThuc, hop: hop, hat: canhId + "/" + hsId };
    if (CTP.minigame && CTP.minigame.KIEU.indexOf(tt.kieu) >= 0) moMinigame(ctx);
    else if (tt.kieu === "vong") vong(ctx);
    else if (tt.kieu === "cho_thoi_co") choThoiCo(ctx);
    else if (tt.kieu === "nghe_chon") ngheChon(ctx);
    else if (tt.kieu === "xep_chu") xepChu(ctx);
    else { ketThuc(true); return; }
    // 11/12 (tester S1, S2): bốn kiểu cũ cũng thu hộp cho vừa màn thấp (640×360), không để thẻ chữ khuất dưới mép phải cuộn
    if (!(CTP.minigame && CTP.minigame.KIEU.indexOf(tt.kieu) >= 0)) vuaManHop(ctx);
  };

  var MAC_DINH = {
    vong: { vi: "Chạm khi vòng sáng vừa khít đích!", en: "Tap when the ring meets the target!" },
    cho_thoi_co: { vi: "Chờ hoa nở rồi chạm nhé!", en: "Wait… tap at the right moment!" },
    nghe_chon: { vi: "Nghe rồi chọn tranh đúng!", en: "Listen and choose!" },
    xep_chu: { vi: "Kéo thẻ chữ vào ô cho đúng!", en: "Drag the cards into the boxes!" },
    ghep_hinh: { vi: "Ghép các mảnh về đúng chỗ!", en: "Put the pieces back together!" },
    lat_the: { vi: "Lật hai thẻ, tìm từng cặp!", en: "Flip two cards. Find the pairs!" },
    nho_chuoi: { vi: "Xem, nghe rồi bấm lại đúng thứ tự!", en: "Watch, listen, then play it back!" },
    noi_sao: { vi: "Nối các ngôi sao theo thứ tự!", en: "Join the stars in order!" },
    sap_xep: { vi: "Xếp các thẻ cho đúng thứ tự!", en: "Put the cards in order!" },
    phan_loai: { vi: "Kéo mỗi thẻ vào đúng giỏ!", en: "Put each card in the right basket!" },
    me_cung: { vi: "Dẫn đường tới đích!", en: "Find the way to the goal!" }
  };

  function tienDo(ctx, xong, tong) {
    ctx.chamTd.innerHTML = "";
    for (var i = 0; i < tong; i++) ctx.chamTd.appendChild(el("span", i < xong ? "co" : "", i < xong ? "✓" : "○"));
  }
  function hen(ctx, ms, f) { var id = setTimeout(f, ms); ctx.huy.push(function () { clearTimeout(id); }); return id; }
  function noTai(e) { var r = e.getBoundingClientRect(); CTP.choi.no(r.left + r.width / 2, r.top + r.height / 2, "#ffd54a", 16); }

  // so_lan có thể là số hoặc {de, vua, kho} (ch.10); trước đây đối tượng làm "duoc >= can" không bao giờ đúng nên thử thách không kết thúc
  function soLanTheoBac(v, mac) {
    var n = CTP.minigame && CTP.minigame.theoBac ? CTP.minigame.theoBac(v, U.bac(), mac) : v;
    n = Number(n);
    return n > 0 ? Math.floor(n) : mac;
  }

  // ---------- Chạm đúng lúc ----------
  function vong(ctx) {
    var tt = ctx.tt, can = soLanTheoBac(tt.so_lan, 3), duoc = 0, truot = 0;
    var thoiGian = 1700 / (tt.toc_do || 1);
    var dich = el("div", "tt-dich emoji", CTP.hinhGoiY(tt.dich_icon || "🎯"));
    var vg = el("div", "tt-vong");
    if (tt.icon) vg.appendChild(el("div", "emoji", CTP.hinhGoiY(tt.icon)));
    ctx.san.appendChild(dich); ctx.san.appendChild(vg);
    tienDo(ctx, 0, can);
    // cỡ vòng tính theo đồng hồ (không theo khung hình) để máy chậm vẫn chấm đúng lúc chạm
    var t0 = Date.now(), raf = 0, dung = false;
    function tile() {
      var t = Date.now() - t0, s = 3 - 2.4 * (t / thoiGian);     // 3 → 1 tại 83% chu kỳ → 0,6 rồi lặp
      if (s < 0.6) { t0 = Date.now(); s = 3; }
      return s;
    }
    function khung() {
      if (!dung) vg.style.transform = "translate(-50%,-50%) scale(" + tile().toFixed(3) + ")";
      raf = requestAnimationFrame(khung);
    }
    raf = requestAnimationFrame(khung);
    ctx.huy.push(function () { cancelAnimationFrame(raf); });
    ctx.san.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      if (dung) return;
      var s = tile();
      var cua = Math.min(0.55, 0.22 + truot * 0.07);
      if (Math.abs(s - 1) <= cua) {
        duoc++; CTP.audio.sfx("dung"); noTai(dich); tienDo(ctx, duoc, can);
        ctx.loi.textContent = U.t({ vi: "Giỏi quá!", en: "Great!" });
        dung = true;
        hen(ctx, 450, function () { dung = false; t0 = Date.now(); if (duoc >= can) ctx.ketThuc(true); });
      } else {
        truot++; CTP.audio.sfx("sai");
        ctx.loi.textContent = U.t(s > 1 ? { vi: "Sớm quá! Chờ vòng thu nhỏ thêm chút nữa.", en: "Too early!" } : { vi: "Hơi muộn! Thử lại nhé.", en: "A bit late!" });
        t0 = Date.now();
      }
    });
  }

  // ---------- Chờ thời cơ ----------
  function choThoiCo(ctx) {
    var tt = ctx.tt, can = soLanTheoBac(tt.so_lan, 1), duoc = 0, truot = 0;
    var nhip = tt.nhip || 3, khoang = tt.khoang || 750;
    var nguy = el("div", "tt-nguy emoji", CTP.hinhGoiY(tt.icon || "🔥"));
    var dem = el("div", "tt-dem", "");
    var an = el("div", "tt-an emoji", CTP.hinhGoiY(tt.dich_icon || "🌸"));
    ctx.san.appendChild(nguy); ctx.san.appendChild(an); ctx.san.appendChild(dem);
    tienDo(ctx, 0, can);
    var dangNghi = false, cho = false;
    function vongMoi() {
      dangNghi = false;
      ctx.san.className = "tt-san";
      an.style.opacity = "0.25";
      var i = 0;
      (function mot() {
        if (i < nhip) {
          i++;
          dem.textContent = String(i);
          nguy.className = "tt-nguy emoji nay";
          CTP.audio.sfx("lat");
          hen(ctx, 260, function () { nguy.className = "tt-nguy emoji"; });
          hen(ctx, khoang, mot);
          return;
        }
        // quãng nghỉ: thời cơ
        dangNghi = true;
        dem.textContent = U.t({ vi: "BÂY GIỜ!", en: "NOW!" });
        ctx.san.className = "tt-san nghi";
        an.style.opacity = "1";
        var nghi = (tt.nghi || 1500) + truot * 400;
        hen(ctx, Math.min(nghi, 4000), function () { if (dangNghi && !cho) vongMoi(); });
      })();
    }
    ctx.san.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      if (cho) return;
      if (dangNghi) {
        duoc++; dangNghi = false; cho = true;
        CTP.audio.sfx("dung"); noTai(an); tienDo(ctx, duoc, can);
        ctx.loi.textContent = U.t({ vi: "Đúng lúc lắm!", en: "Perfect timing!" });
        hen(ctx, 700, function () { cho = false; if (duoc >= can) ctx.ketThuc(true); else vongMoi(); });
      } else {
        truot++;
        CTP.audio.sfx("sai");
        ctx.loi.textContent = U.t({ vi: "Đợi đã! Đếm cùng nhé: một, hai, ba… rồi chạm.", en: "Wait! Count one, two, three… then tap." });
      }
    });
    hen(ctx, 500, vongMoi);
  }

  // ---------- Xếp chữ: kéo thẻ vào ô trống (câu đố DAWN, H_N_Y, câu lệnh nhiều từ) ----------
  // dap_an: "DAWN" (mỗi chữ một ô) hoặc ["THE", "NEEDLE", …] (mỗi thẻ một ô)
  // mau (tùy): "H_N_Y" – chữ có sẵn, "_" là ô trống; the (tùy): các thẻ cho bé (kể cả thẻ nhiễu); doc (tùy): đọc khi xong
  function xepChu(ctx) {
    var tt = ctx.tt;
    var dap = typeof tt.dap_an === "string" ? tt.dap_an.toUpperCase().split("") : (tt.dap_an || []).map(function (x) { return String(x).toUpperCase(); });
    var mau = tt.mau ? (typeof tt.mau === "string" ? tt.mau.toUpperCase().split("") : tt.mau) : dap.map(function () { return "_"; });
    var can = [];                    // chỉ số ô trống
    mau.forEach(function (m, i) { if (m === "_") can.push(i); });
    var the = (tt.the ? tt.the.map(function (x) { return String(x).toUpperCase(); }) : can.map(function (i) { return dap[i]; }));
    if (!tt.the) CTP.shuffle(the);
    var o = mau.map(function (m) { return m === "_" ? null : m; }), sai = 0;
    var hangO = el("div", "tt-xep-o"), khay = el("div", "tt-xep-khay");
    ctx.san.style.height = "auto"; ctx.san.style.minHeight = "200px"; ctx.san.style.padding = "20px 10px";
    ctx.san.appendChild(hangO); ctx.san.appendChild(khay);
    var cac = the.map(function (c, i) { return { id: i, chu: c, o: -1 }; });
    function ve() {
      hangO.innerHTML = ""; khay.innerHTML = "";
      mau.forEach(function (m, i) {
        var x = el("div", "o-dat" + (m !== "_" ? " co-san" : o[i] ? " day" : ""));
        x.setAttribute("data-tha", "xep:" + i);
        if (m !== "_") x.textContent = m;
        else if (o[i]) { x.appendChild(taoThe(o[i])); }
        hangO.appendChild(x);
      });
      cac.forEach(function (t) { if (t.o < 0) khay.appendChild(taoThe(t)); });
    }
    function taoThe(t) {
      var e = el("div", "manh-ghep", esc(t.chu));
      U.keo(e, { ghost: esc(t.chu), du_lieu: t,
        khiCham: function () {
          if (t.o >= 0) { o[t.o] = null; t.o = -1; CTP.audio.sfx("cham"); ve(); return; }
          for (var j = 0; j < can.length; j++) if (!o[can[j]]) { dat(t, can[j]); return; }
        },
        khiTha: function (dich) { var s = dich ? dich.getAttribute("data-tha") : ""; if (s && s.indexOf("xep:") === 0) dat(t, Number(s.slice(4))); } });
      return e;
    }
    function dat(t, i) {
      if (mau[i] !== "_") return;
      CTP.audio.sfx("dat");
      if (t.o >= 0) o[t.o] = null;
      if (o[i]) o[i].o = -1;
      o[i] = t; t.o = i;
      ve(); kiem();
    }
    function kiem() {
      for (var j = 0; j < can.length; j++) if (!o[can[j]]) return;
      var loi = can.filter(function (i) { return o[i].chu !== dap[i]; });
      if (!loi.length) {
        CTP.audio.sfx("dung");
        ctx.loi.textContent = U.t({ vi: "Đúng rồi!", en: "Correct!" });
        var cau = dap.join(typeof tt.dap_an === "string" ? "" : " ");
        CTP.audio.doc(tt.doc || cau);
        hen(ctx, 900, function () { ctx.ketThuc(true); });
        return;
      }
      sai++;
      CTP.audio.sfx("sai");
      CTP.bus.emit("sai", { tu: dap.join("") });
      ctx.loi.textContent = U.t({ vi: "Gần đúng rồi! Thẻ đặt sai đã về chỗ cũ, thử lại nhé.", en: "Almost! Try again." });
      loi.forEach(function (i) { o[i].o = -1; o[i] = null; });
      if (sai >= 2) {           // giúp một thẻ đúng
        for (var j = 0; j < can.length; j++) {
          var i = can[j];
          if (o[i]) continue;
          var t = cac.filter(function (x) { return x.o < 0 && x.chu === dap[i]; })[0];
          if (t) { o[i] = t; t.o = i; break; }
        }
      }
      hen(ctx, 300, ve);
    }
    ve();
  }

  // ---------- Nghe từ rồi chọn ----------
  function ngheChon(ctx) {
    var d = ctx.data, tt = ctx.tt, ds = (tt.tu || []).filter(function (w) { return d.tu[String(w).toUpperCase()]; }).map(function (w) { return String(w).toUpperCase(); });
    var theoPhep = tt.chon === "phep";
    ctx.san.classList.add("tt-nghe");   // 7/12: khung cao theo số thẻ, thẻ thứ ba không bị khuất
    var i = 0;
    tienDo(ctx, 0, ds.length);
    function mot() {
      if (i >= ds.length) { ctx.ketThuc(true); return; }
      var tu = ds[i], w = d.tu[tu], sai = 0, xongTu = false;
      ctx.san.innerHTML = "";
      ctx.loi.textContent = "";
      var loa = el("button", "nut-tron tt-loa emoji", "🔊");
      loa.onclick = function (e) { e.stopPropagation(); CTP.audio.doc(w.en); };
      ctx.san.appendChild(loa);
      var hang = el("div", "tt-hang");
      ctx.san.appendChild(hang);
      var lua = [];
      if (theoPhep && w.phep && d.phep[w.phep]) {
        for (var p in d.phep) lua.push({ phep: p, icon: d.phep[p].icon, t: d.phep[p].en.toUpperCase(), dung: p === w.phep });
      } else {
        w.nghia.forEach(function (n) { lua.push({ icon: n.icon, t: CTP.coViet() ? n.vi : "", dung: !!n.dung }); });
      }
      var the = [];
      lua.forEach(function (o) {
        var c = el("div", "lua-nghia");
        c.appendChild(el("div", "icon emoji", (o.phep && CTP.iconPhepDu && CTP.iconPhepDu(o.phep, 64)) || CTP.hinhNghia(d, tu, o.icon, o.dung)));
        if (o.t) c.appendChild(el("div", "t", esc(o.t)));
        c.onclick = function () {
          if (xongTu) return;            // chạm đúp vào thẻ đúng không nhảy qua từ kế tiếp
          if (o.dung) {
            xongTu = true;
            CTP.audio.sfx("dung"); noTai(c);
            CTP.bus.emit("tu_dung", { tu: tu });
            i++; tienDo(ctx, i, ds.length);
            ctx.loi.textContent = w.en.toUpperCase();
            hen(ctx, 700, mot);
          } else {
            sai++;
            CTP.audio.sfx("sai");
            CTP.bus.emit("sai", { tu: w.en });
            c.className = "lua-nghia sai";
            hen(ctx, 350, function () { CTP.audio.doc(w.en); });
            ctx.loi.textContent = U.t({ vi: "Nghe lại nhé!", en: "Listen again!" });
            if (sai >= 2) the.forEach(function (x, j) { if (lua[j].dung) x.className = "lua-nghia goi"; });
          }
        };
        the.push(c);
        hang.appendChild(c);
      });
      hen(ctx, 250, function () { CTP.audio.doc(w.en); });
    }
    mot();
  }

  // ==================== Phần 2: giao diện bảy minigame (6/12) ====================
  // Mỗi kiểu vẽ trên ctx.san, mọi luật đúng sai đi qua mô hình CTP.minigame (phần 1).
  // Không có thua: sai thì gợi ý dần (chữ hướng dẫn → nháy chỗ đúng → nút "Giúp một bước" khi sai từ 3 lần).
  var MGM = CTP.minigame;
  var SFX_TEN = ["cham", "nut", "nhat", "lat", "dat", "sai", "dung", "sang", "phep", "nhan", "trang", "mo", "chon"];
  var MAU_NUT = ["#ffd27a", "#8fd3ff", "#f4a0c0", "#a8e68a", "#c9b0ff", "#ffb08a"];

  // Vùng chơi tối đa theo màn hình: hộp minigame rộng 96vw (tối đa 980 px), cao 96vh;
  // chừa chỗ tiêu đề, tiến độ, dòng nhắc (màn thấp dùng bản gọn, xem CSS @media max-height 520px)
  function vungChoi() {
    var nho = window.innerHeight <= 520;
    var w = Math.floor(Math.min(930, window.innerWidth * 0.96 - (nho ? 40 : 56)));
    var h = Math.floor(window.innerHeight * 0.96 - (nho ? 122 : 178));
    return { w: Math.max(220, w), h: Math.max(140, h) };
  }
  // Thu cỡ chữ của e (từ lon xuống nho px) tới khi chữ nằm gọn trong khung: không tràn ngang, không cao quá caoToiDa.
  // Chữ không bị ngắt giữa từ (CSS word-break: keep-all); chỉ khi tới cỡ nhỏ nhất vẫn tràn mới cho ngắt (lớp "ngat").
  function vuaChu(e, lon, nho, caoToiDa) {
    var s = Math.floor(lon);
    e.classList.remove("ngat");
    function tran() { return e.scrollWidth > e.clientWidth + 1 || (caoToiDa && e.offsetHeight > caoToiDa); }
    e.style.fontSize = s + "px";
    while (s > nho && tran()) { s--; e.style.fontSize = s + "px"; }
    if (tran()) e.classList.add("ngat");
    return s;
  }
  // Ảnh theo cách engine nạp tranh: đường dẫn tự do ("img/canh/x.webp"), mã cảnh có nen.anh, hoặc mã tranh → img/<thư mục>/<mã>
  function duongTranh(data, tr, loai) {
    tr = String(tr || "");
    if (/[\/.]/.test(tr)) return tr.replace(/^\.?\/?www\//, "");
    var c = data && data.canh && data.canh[tr];
    if (c && c.nen && c.nen.anh) return c.nen.anh;
    return loai === "nv" ? "img/nv/" + tr + ".png" : "img/canh/" + tr + ".webp";
  }
  function moMinigame(ctx) {
    var tt = ctx.tt, m = MGM.tao(ctx.data, tt, U.bac(), { hat: ctx.hat, rng: Math.random, chiEn: !CTP.coViet() });
    ctx.m = m;
    T._dang = { m: m, kieu: tt.kieu, ctx: ctx };            // bài kiểm giao diện đọc trạng thái ở đây
    ctx.san.className = "tt-san mg-san mg-" + tt.kieu;
    ctx.hop.className += " mg-hop";
    // tiêu đề dài: thu cỡ cho vừa một dòng (chừa chỗ nút ✖ bằng padding hai bên); nhỏ quá thì xuống dòng
    var td = ctx.hop.querySelector("h3");
    if (td) {
      var nhoMH = window.innerHeight <= 520;
      td.style.whiteSpace = "nowrap";
      var s = vuaChu(td, nhoMH ? 21 : 26, nhoMH ? 16 : 19);
      td.style.whiteSpace = "";
      td.classList.remove("ngat");
      if (td.scrollWidth > td.clientWidth + 1) td.style.fontSize = s + "px";   // vẫn dài: để xuống dòng
    }
    var g = el("button", "nut mg-giup", "🪄 " + esc(U.t({ vi: "Giúp một bước", en: "Help me" })));
    g.style.display = "none";
    g.onclick = function () { CTP.audio.sfx("nut"); if (ctx.giup && !ctx.daThang) ctx.giup(); };
    ctx.hop.appendChild(g);
    ctx.nutGiup = g;
    VE[tt.kieu](ctx, m);
    vuaManHop(ctx);
  }
  // 10/12 (tester): điện thoại ngang thấp (360–375 px), hộp minigame cao hơn màn nên thẻ trôi dưới mép, phải cuộn mà bé
  // không biết. Đo chiều cao thật của hộp; cao hơn màn thì thu cả hộp bằng transform (chạm, kéo thả vẫn đúng vì đích thả
  // dò bằng elementFromPoint, bóng kéo nằm ngoài hộp). Thu bao nhiêu thì cho hộp rộng ra bấy nhiêu: thẻ dàn trên ít hàng
  // hơn, hộp thấp đi, chữ đỡ nhỏ. Đo lại mỗi khi sân chơi đổi cỡ (đặt thẻ, xuống dòng), qua hẹn giờ để khỏi vòng lặp.
  function vuaManHop(ctx) {
    var hop = ctx.hop, hen = 0, ro = null;
    function do_() {
      hen = 0;
      if (!hop.parentNode) { if (ro) ro.disconnect(); return; }
      var W = window.innerWidth, H = window.innerHeight - 8, k = 1;
      hop.style.transform = ""; hop.style.maxHeight = "none"; hop.style.overflowY = "visible"; hop.style.width = ""; hop.style.maxWidth = ""; hop.style.flexShrink = "";
      if (H / Math.max(1, hop.offsetHeight) >= 0.995) return;          // vừa màn: để nguyên
      // Tìm mức thu k lớn nhất (0,5–1) mà hộp rộng 0,96W/k vẫn đủ thấp (cao × k ≤ H): chia đôi 7 lần
      hop.style.maxWidth = "none"; hop.style.flexShrink = "0";             // hộp nằm trong .phu (flex): không cho co lại
      var lo = 0.5, hi = 1; k = 0.5;
      for (var lan = 0; lan < 7; lan++) {
        var m = (lo + hi) / 2;
        hop.style.width = Math.floor(W * 0.96 / m) + "px";
        if (hop.offsetHeight * m <= H) { k = m; lo = m; } else hi = m;
      }
      hop.style.width = Math.floor(W * 0.96 / k) + "px";
      if (hop.offsetHeight * k > H + 1) { hop.style.maxHeight = Math.floor(H / k) + "px"; hop.style.overflowY = "auto"; }
      if (k < 0.995) { hop.style.transformOrigin = "50% 50%"; hop.style.transform = "scale(" + k.toFixed(3) + ")"; }
    }
    do_();
    if (window.ResizeObserver) { ro = new ResizeObserver(function () { if (!hen) hen = setTimeout(do_, 30); }); ro.observe(ctx.san); }
    else setTimeout(do_, 300);
    // nút "Giúp một bước" nằm ngoài sân chơi: hiện ra làm hộp cao thêm, phải đo lại để hộp không trượt khỏi mép dưới màn
    ctx.vuaLai = function () { if (!hen) hen = setTimeout(do_, 30); };
  }
  // Sai từ 3 lần: hiện nút giúp (Sổ, Voy làm hộ một bước)
  function kiemGiup(ctx) { if (!ctx.daThang && ctx.m.sai >= 3 && ctx.giup) { ctx.nutGiup.style.display = ""; if (ctx.vuaLai) ctx.vuaLai(); } }
  // Thắng: lóe sáng, tiếng "sang", đọc to doc, rồi đóng và chạy thanh_cong
  function thang(ctx, chu, docMacDinh) {
    if (ctx.daThang) return;
    ctx.daThang = true;
    ctx.nutGiup.style.display = "none";
    ctx.san.className += " mg-thang";
    ctx.san.appendChild(el("div", "mg-loe"));
    CTP.audio.sfx("sang");
    noTai(ctx.san);
    ctx.loi.textContent = chu || U.t({ vi: "Tuyệt vời!", en: "Wonderful!" });
    var d = ctx.tt.doc || docMacDinh;
    if (d && typeof d === "object") d = d.en || "";
    if (d) hen(ctx, 450, function () { CTP.audio.doc(d); });
    hen(ctx, d ? 2000 : 1300, function () { ctx.ketThuc(true); });
  }
  function loe(e) { if (!e) return; e.classList.remove("mg-nhay"); void e.offsetWidth; e.classList.add("mg-nhay"); }
  function lac(e) { if (!e) return; e.classList.remove("lac"); void e.offsetWidth; e.classList.add("lac"); }
  // Mặt thẻ: chữ tiếng Anh, nghĩa tiếng Việt, emoji, hoặc tranh
  function hinhMat(ctx, f) {
    if (f.loai === "tranh") return '<img src="' + esc(duongTranh(ctx.data, f.tranh, "nv")) + '" alt="" draggable="false">';
    if (f.loai === "icon") return '<span class="emoji mg-icon">' + CTP.hinhGoiY(f.icon) + "</span>";
    return '<span class="' + (f.loai === "nghia" ? "mg-nghia" : "mg-chu") + '">' + esc(f.chu) + "</span>";
  }
  // Chữ trên thẻ sap_xep, phan_loai: tiếng Anh, kèm tiếng Việt nhỏ nếu người chơi còn xem tiếng Việt
  function chuThe(t) {
    var en = t.en || "", vi = t.vi || "";
    if (!en) return '<div class="mg-the-en">' + esc(vi) + "</div>";
    return '<div class="mg-the-en">' + esc(en) + "</div>" + (vi && CTP.coViet() ? '<div class="mg-the-vi">' + esc(vi) + "</div>" : "");
  }
  // Chữ trên thẻ sap_xep, phan_loai (và giỏ): thu cỡ cho mỗi từ nằm trọn một dòng; cỡ gốc lấy theo CSS lúc vẽ lần đầu
  function vuaThe(goc) {
    var ds = goc.querySelectorAll(".mg-the-en, .mg-the-vi");
    for (var i = 0; i < ds.length; i++) {
      var x = ds[i];
      if (!x.getAttribute("data-co")) { x.style.fontSize = ""; x.setAttribute("data-co", String(parseFloat(window.getComputedStyle(x).fontSize) || 18)); }
      vuaChu(x, Number(x.getAttribute("data-co")), 11);
    }
  }
  // Tiếng của nút nho_chuoi: tên hiệu ứng có sẵn, tên nốt ("C5", "D#4", "do", "sol"), số MIDI hay tần số;
  // tên khác (ví dụ "nhay_ngan", "nhay_dai", "tat") thì dùng nốt mặc định theo thứ tự nút.
  var NOT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, SOLFA = { "do": "C", re: "D", mi: "E", fa: "F", sol: "G", la: "A", si: "B" };
  function tanSo(am, i) {
    if (typeof am === "number") return am > 127 ? am : 440 * Math.pow(2, (am - 69) / 12);
    var s = String(am || ""), k = /^([A-Ga-g])(#|b)?(\d)?$/.exec(s);
    if (!k && SOLFA[s.toLowerCase()]) k = [s, SOLFA[s.toLowerCase()], "", "5"];
    if (!k) { var md = [72, 76, 79, 84, 74, 81]; return 440 * Math.pow(2, (md[i % md.length] - 69) / 12) * (/tat|off/i.test(s) ? 0.5 : 1); }
    var midi = 12 * ((k[3] ? Number(k[3]) : 5) + 1) + NOT[k[1].toUpperCase()] + (k[2] === "#" ? 1 : k[2] === "b" ? -1 : 0);
    return 440 * Math.pow(2, (midi - 69) / 12);
  }
  // Độ dài một nhịp theo tên tiếng: "...dai", "long" dài gấp rưỡi; "...ngan", "short" ngắn lại
  function heSoAm(am) { var s = String(am || ""); return /dai|long/i.test(s) ? 1.7 : /ngan|short/i.test(s) ? 0.7 : 1; }
  function phatAm(am, i, giay) {
    if (typeof am === "string" && SFX_TEN.indexOf(am) >= 0) { CTP.audio.sfx(am); return; }
    if (CTP.audio.tiengNot && CTP.audio.tiengNot(am)) return;      // Season 3: nốt của trò nhớ chuỗi do nhac-s3.js chơi
    var ac = CTP.audio.mo && CTP.audio.mo();
    if (!ac) return;
    var cd = (CTP.hoSo && CTP.hoSo().cai_dat) || {}, vol = cd.hieu_ung === undefined ? 0.8 : Number(cd.hieu_ung);
    if (!(vol > 0)) return;
    try {
      var t = ac.currentTime + 0.01, o = ac.createOscillator(), g = ac.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(tanSo(am, i), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.2 * vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + giay);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + giay + 0.05);
    } catch (e) { }
  }

  var VE = {};
  // Bộ đồ nghề cho minigame riêng của từng mùa
  T.them = function (kieu, ve, macDinh) { VE[kieu] = ve; if (macDinh) MAC_DINH[kieu] = macDinh; };
  T.do_nghe = { vungChoi: vungChoi, vuaChu: vuaChu, tienDo: tienDo, thang: thang, loe: loe, lac: lac, kiemGiup: kiemGiup,
    duongTranh: duongTranh, hen: hen, noTai: noTai };

  // ---------- ghep_hinh ----------
  VE.ghep_hinh = function (ctx, m) {
    var tt = ctx.tt, src = duongTranh(ctx.data, tt.tranh, "canh"), vc = vungChoi();
    var bang = el("div", "mg-ghep"), chon = -1, anhOk = false, tl = 4 / 3, W = 0, H = 0, cw = 0, ch = 0, daVe = false, vienThem = false;
    ctx.san.appendChild(bang);
    ctx.loi.textContent = U.t(m.cach === "truot" ? { vi: "Chạm mảnh cạnh ô trống để trượt mảnh.", en: "Tap a piece next to the gap to slide it." }
      : m.xoay ? { vi: "Kéo mảnh để đổi chỗ. Mảnh bị xoay thì chạm để xoay lại.", en: "Drag to swap. Tap a turned piece to turn it back." }
        : { vi: "Chạm hai mảnh để đổi chỗ, hoặc kéo mảnh.", en: "Tap two pieces to swap them, or drag." });
    function batDau(ok, ti) {
      if (daVe) return;
      daVe = true; anhOk = ok;
      if (ti) tl = ti;
      W = vc.w; H = W / tl;
      if (H > vc.h) { H = vc.h; W = H * tl; }
      W = Math.round(W); H = Math.round(H); cw = W / m.cot; ch = H / m.hang;
      bang.style.width = W + "px"; bang.style.height = H + "px";
      ve();
    }
    var thu = new Image();
    thu.onload = function () { batDau(true, thu.naturalWidth && thu.naturalHeight ? thu.naturalWidth / thu.naturalHeight : 0); };
    thu.onerror = function () { batDau(false); };       // chưa có ảnh: mảnh màu đánh số, vẫn chơi được
    thu.src = src;
    hen(ctx, 2500, function () { batDau(false); });
    function nenManh(e, p) {
      if (anhOk) {
        e.style.backgroundImage = 'url("' + src + '")';
        e.style.backgroundSize = (m.cot * 100) + "% " + (m.hang * 100) + "%";
        e.style.backgroundPosition = (m.cot > 1 ? (p % m.cot) / (m.cot - 1) * 100 : 0) + "% " + (m.hang > 1 ? Math.floor(p / m.cot) / (m.hang - 1) * 100 : 0) + "%";
      } else {
        var mau = Math.round(p * 360 / m.n);
        e.style.background = "linear-gradient(135deg, hsl(" + mau + ",62%,64%), hsl(" + (mau + 28) + ",55%,42%))";
        e.innerHTML = "<b>" + (p + 1) + "</b>";
      }
    }
    function ve() {
      bang.innerHTML = "";
      if ((m.vien || vienThem) && anhOk) { var v = el("div", "mg-ghep-vien"); v.style.backgroundImage = 'url("' + src + '")'; bang.appendChild(v); }
      var goi = m.sai >= 2 && chon >= 0 && m.cach !== "truot" ? m.o[chon] : -1;     // gợi ý: ô đúng của mảnh đang chọn
      var goiTruot = m.cach === "truot" && m.sai >= 4 && !m.xong ? MGM.buocDung(m).i : -1;
      for (var i = 0; i < m.n; i++) (function (i) {
        var p = m.o[i];
        if (p < 0 && m.xong) p = m.n - 1;                  // trượt xong: lấp mảnh cuối vào ô trống
        var khoa = MGM.ghepKhoa(m, i) || m.xong;
        var e = el("div", "mg-manh" + (p < 0 ? " trong" : "") + (khoa ? " khoa" : "") + (i === chon ? " chon" : "") + (i === goi || i === goiTruot ? " goi" : ""));
        e.setAttribute("data-tha", "gh:" + i); e.setAttribute("data-o", String(i));
        e.style.left = (i % m.cot) * cw + "px"; e.style.top = Math.floor(i / m.cot) * ch + "px";
        e.style.width = cw + "px"; e.style.height = ch + "px";
        if (p >= 0) {
          var h = el("div", "mg-hinh");
          nenManh(h, p);
          if (m.quay[p]) h.style.transform = "rotate(" + (90 * m.quay[p]) + "deg)";
          e.appendChild(h);
          if (!khoa && !ctx.daThang) U.keo(e, { ghost: "🧩", du_lieu: i, khiCham: function () { cham(i); }, khiTha: function (d) { tha(i, d); } });
        }
        bang.appendChild(e);
      })(i);
    }
    function cham(i) {
      if (m.cach === "truot") { lam({ k: "truot", i: i }); return; }
      if (m.xoay && m.quay[m.o[i]]) { lam({ k: "xoay", i: i }); return; }
      if (chon < 0) { chon = i; CTP.audio.sfx("cham"); ve(); return; }
      if (chon === i) { chon = -1; ve(); return; }
      lam({ k: "doi", a: chon, b: i });
    }
    function tha(i, d) {
      var s = d ? d.getAttribute("data-tha") : "";
      if (!s || s.indexOf("gh:") !== 0) return;
      var j = Number(s.slice(3));
      if (m.cach === "truot") { lam({ k: "truot", i: i }); return; }       // kéo mảnh về phía ô trống = trượt
      if (j !== i) lam({ k: "doi", a: i, b: j });
    }
    function lam(hd) {
      if (ctx.daThang || !hd) return;
      var kq = MGM.lam(m, hd);
      chon = -1;
      if (kq.bo_qua) { ve(); return; }
      CTP.audio.sfx(kq.khoa && kq.khoa.length ? "dung" : "dat");
      if (m.sai >= 2 && !vienThem && anhOk && m.cach !== "truot") {
        vienThem = true;                                    // gợi ý dần: hiện hình mờ làm nền
        ctx.loi.textContent = U.t({ vi: "Nhìn hình mờ phía sau để ghép nhé.", en: "Look at the faint picture behind." });
      }
      ve();
      (kq.khoa || []).forEach(function (i) { loe(bang.querySelector('[data-o="' + i + '"]')); });
      if (m.xong) { thang(ctx); return; }
      kiemGiup(ctx);
    }
    ctx.giup = function () {
      if (m.cach !== "truot") { lam(MGM.buocDung(m)); return; }
      var k = 0;
      (function mot() { if (m.xong || ctx.daThang || k++ >= 4) return; lam(MGM.buocDung(m)); hen(ctx, 180, mot); })();
    };
  };

  // ---------- lat_the ----------
  VE.lat_the = function (ctx, m) {
    var vc = vungChoi(), n = m.the.length, cot = 2, co = 0;
    // có từ dài (từ 7 chữ cái): thẻ nằm ngang cho chữ rộng chỗ; chỉ hình: thẻ đứng
    var dai = 0;
    m.the.forEach(function (t) { String(t.mat.chu || "").split(/\s+/).forEach(function (x) { dai = Math.max(dai, x.length); }); });
    var ti = dai >= 7 ? 0.78 : dai >= 5 ? 1 : 1.2;                    // cao / rộng của thẻ
    for (var c = 2; c <= Math.min(n, 8); c++) {
      var s = Math.min(vc.w / c - 10, (vc.h / Math.ceil(n / c) - 10) / ti);
      if (s > co) { co = s; cot = c; }
    }
    co = Math.floor(Math.max(48, Math.min(dai >= 7 ? 170 : 130, co)));
    var cao = Math.round(co * ti), coChu = {};                        // coChu: cỡ chữ đã đo cho từng thẻ
    var luoi = el("div", "mg-lat"), ban = false, xem = m.xem_truoc > 0, goi = [], nguaCu = {};
    luoi.style.width = cot * (co + 10) + "px";
    ctx.san.appendChild(luoi);
    function soCap() { return m.the.filter(function (t) { return t.xong; }).length / 2; }
    tienDo(ctx, 0, m.so);
    function ve() {
      luoi.innerHTML = "";
      m.the.forEach(function (t, i) {
        var ngua = xem || t.xong || m.mo.indexOf(i) >= 0;
        var e = el("div", "mg-the-lat" + (ngua ? " ngua" : "") + (t.xong ? " xong" : "") + (goi.indexOf(i) >= 0 ? " goi" : "") + (!!nguaCu[i] !== ngua ? " lat" : ""));
        nguaCu[i] = ngua;                                 // chỉ thẻ vừa đổi mặt mới chạy hiệu ứng lật
        e.setAttribute("data-i", String(i));
        e.style.width = co + "px"; e.style.height = cao + "px";
        if (ngua) {
          e.innerHTML = hinhMat(ctx, t.mat);
          if (t.mat.loai === "icon") e.style.fontSize = Math.round(Math.min(co, cao) * 0.6) + "px";
        } else e.innerHTML = '<span class="mg-lung">✦</span>';
        e.onclick = function () { bam(i); };
        luoi.appendChild(e);
        // chữ, nghĩa: đo trong trang rồi thu cỡ cho cả từ nằm trọn một dòng (cụm nhiều từ thì xuống dòng giữa các từ)
        if (ngua && (t.mat.loai === "chu" || t.mat.loai === "nghia")) {
          var sp = e.firstChild;
          if (coChu[i]) sp.style.fontSize = coChu[i] + "px";
          else coChu[i] = vuaChu(sp, Math.min(t.mat.loai === "chu" ? 34 : 24, cao * 0.34), 9, cao - 8);
        }
      });
    }
    function bam(i) {
      if (ban || ctx.daThang) return;
      var t = m.the[i];
      if (t.xong) { if (t.tu) CTP.audio.doc(t.tu); return; }
      var kq = MGM.lam(m, { k: "lat", i: i });
      if (kq.bo_qua) return;
      CTP.audio.sfx("lat");
      if (t.mat.loai === "chu") CTP.audio.doc(t.mat.chu);
      ve();
      if (kq.cap && kq.dung) { daCap(kq); return; }
      if (kq.dung === false) {
        ban = true;
        ctx.loi.textContent = U.t({ vi: "Chưa khớp. Nhớ chỗ hai thẻ rồi thử lại!", en: "Not a pair. Remember where they are!" });
        hen(ctx, 1000, function () {
          MGM.lam(m, { k: "up" }); ban = false;
          if (m.sai >= 3 && m.sai % 3 === 0) nhayCap();      // sai nhiều: nháy cho xem một cặp
          ve(); kiemGiup(ctx);
        });
      }
    }
    function daCap(kq) {
      CTP.audio.sfx("dung");
      if (kq.tu) { ctx.loi.textContent = kq.tu; hen(ctx, 350, function () { CTP.audio.doc(kq.tu); }); }
      tienDo(ctx, soCap(), m.so);
      (kq.cap || []).forEach(function (i) { loe(luoi.querySelector('[data-i="' + i + '"]')); });
      if (m.xong) hen(ctx, 600, function () { thang(ctx); });
    }
    function nhayCap() { goi = MGM.capGoiY(m); ve(); hen(ctx, 1300, function () { goi = []; ve(); }); }
    ctx.giup = function () { if (ban) return; var kq = MGM.giup(m); ve(); if (kq && kq.cap) daCap(kq); };
    ve();
    if (xem) {                                      // bậc Dễ: cho xem hết một lúc rồi úp
      ban = true;
      ctx.loi.textContent = U.t({ vi: "Nhìn kỹ nhé…", en: "Look carefully…" });
      hen(ctx, m.xem_truoc, function () { xem = false; ban = false; ve(); ctx.loi.textContent = U.t({ vi: "Lật hai thẻ cùng cặp!", en: "Flip two cards that match!" }); });
    }
  };

  // ---------- nho_chuoi ----------
  VE.nho_chuoi = function (ctx, m) {
    var vc = vungChoi(), n = m.nut.length, co = Math.floor(Math.max(56, Math.min(96, vc.w / n - 16, vc.h - 80)));
    var hang = el("div", "mg-nho"), nutEl = {}, ban = true;
    m.nut.forEach(function (x, i) {
      var mau = x.mau || MAU_NUT[i % MAU_NUT.length];
      var b = el("button", "mg-nho-nut emoji", CTP.hinhGoiY(x.icon || "●"));
      b.setAttribute("data-id", String(x.id));
      b.style.width = co + "px"; b.style.height = co + "px"; b.style.fontSize = Math.round(co * 0.48) + "px";
      b.style.background = "radial-gradient(circle at 35% 30%, rgba(255,255,255,.55), " + mau + " 60%)";
      b.style.color = mau;
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); bam(String(x.id)); });
      nutEl[String(x.id)] = { e: b, d: x, i: i };
      hang.appendChild(b);
    });
    var nghe = el("button", "nut mg-nghe-lai", "🔁 " + esc(U.t({ vi: "Xem lại", en: "Again" })));
    nghe.onclick = function () { if (!ban && !ctx.daThang) { CTP.audio.sfx("nut"); phat(); } };
    ctx.san.appendChild(hang); ctx.san.appendChild(nghe);
    function chop(id, ms) {
      var x = nutEl[id]; if (!x) return;
      x.e.classList.add("sang");
      phatAm(x.d.am, x.i, Math.max(0.15, ms / 1000));
      hen(ctx, ms, function () { x.e.classList.remove("sang"); });
    }
    function xoaGoi() { for (var k in nutEl) nutEl[k].e.classList.remove("goi"); }
    function goiY() { var hd = MGM.buocDung(m); if (hd && nutEl[hd.id]) nutEl[hd.id].e.classList.add("goi"); }
    function phat() {
      ban = true; xoaGoi();
      var ds = m.vong[m.v], ms = Math.round(640 * (1 + 0.35 * Math.min(m.sai_vong, 3))), t = 450;   // sai thì phát chậm dần
      ctx.loi.textContent = U.t({ vi: "Xem và nghe…", en: "Watch and listen…" }) + (m.vong.length > 1 ? "  (" + (m.v + 1) + "/" + m.vong.length + ")" : "");
      tienDo(ctx, 0, ds.length);
      ds.forEach(function (id) {
        var hs = heSoAm(nutEl[id] && nutEl[id].d.am);
        (function (t0, dai) { hen(ctx, t0, function () { chop(id, dai); }); })(t, Math.round(ms * 0.62 * hs));
        t += Math.round(ms * hs);
      });
      hen(ctx, t, function () { ban = false; ctx.loi.textContent = U.t({ vi: "Đến lượt bé!", en: "Your turn!" }); if (m.sai_vong >= 2) goiY(); });
    }
    function bam(id) {
      if (ban || ctx.daThang) return;
      chop(id, Math.round(260 * heSoAm(nutEl[id] && nutEl[id].d.am)));
      var dai = m.vong[m.v].length, kq = MGM.lam(m, { k: "bam", id: id });
      if (kq.bo_qua) return;
      xoaGoi();
      if (kq.dung && kq.het_vong) {
        ban = true; tienDo(ctx, dai, dai);
        hen(ctx, 300, function () { CTP.audio.sfx("dung"); });
        if (m.xong) { hen(ctx, 500, function () { thang(ctx); }); return; }
        ctx.loi.textContent = U.t({ vi: "Giỏi! Vòng sau dài hơn một chút.", en: "Great! The next one is a bit longer." });
        hen(ctx, 1500, phat);
      } else if (kq.dung) {
        tienDo(ctx, m.vt, dai);
        if (m.sai_vong >= 2) goiY();
      } else {
        ban = true;
        hen(ctx, 200, function () { CTP.audio.sfx("sai"); });
        ctx.loi.textContent = U.t({ vi: "Chưa đúng. Xem lại chậm hơn nhé!", en: "Not quite. Watch again, slower!" });
        kiemGiup(ctx);
        hen(ctx, 1100, phat);
      }
    }
    ctx.giup = function () { if (ban) return; var hd = MGM.buocDung(m); if (hd) bam(hd.id); };
    hen(ctx, 350, phat);
  };

  // ---------- noi_sao ----------
  VE.noi_sao = function (ctx, m) {
    var tt = ctx.tt, vc = vungChoi(), W = vc.w, H = Math.min(vc.h, Math.round(W * 0.62)), pad = 28;
    if (H < W * 0.45) W = Math.round(Math.max(H / 0.45, 220));
    var troi = el("div", "mg-troi"), NS = "http://www.w3.org/2000/svg";
    troi.style.width = W + "px"; troi.style.height = H + "px";
    for (var k = 0; k < 30; k++) {
      var nho = el("span", "mg-sao-nho");
      nho.style.left = (Math.random() * 100).toFixed(1) + "%"; nho.style.top = (Math.random() * 100).toFixed(1) + "%";
      nho.style.animationDelay = (-Math.random() * 3).toFixed(2) + "s";
      troi.appendChild(nho);
    }
    var hinh = null;
    if (tt.hinh) { hinh = el("img", "mg-sao-hinh"); hinh.src = duongTranh(ctx.data, tt.hinh, "canh"); hinh.alt = ""; troi.appendChild(hinh); }
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "mg-sao-net"); svg.setAttribute("width", W); svg.setAttribute("height", H);
    troi.appendChild(svg);
    ctx.san.appendChild(troi);
    var nhan = MGM.nhanSao(tt, m.bac), laChuCai = !!nhan && nhan.every(function (x) { return /^[A-Za-z]$/.test(x); });
    function td(i) { var p = m.diem[i]; return [pad + p[0] * (W - 2 * pad), pad + p[1] * (H - 2 * pad)]; }
    // Nhãn sao: không ghi nhãn thì đánh số; nhãn chữ cái thì kèm số nhỏ ở bậc Dễ, Vừa (Khó: chỉ chữ)
    function nhanCua(i) {
      var so = String(i + 1);
      if (!nhan) return esc(so);
      var x = nhan[i] || "";
      if (laChuCai && m.bac !== "kho") return esc(x.toUpperCase()) + "<sub>" + so + "</sub>";
      return esc(laChuCai ? x.toUpperCase() : x);
    }
    var saoEl = m.diem.map(function (p, i) {
      var e = el("div", "mg-sao"), x = td(i);
      e.setAttribute("data-i", String(i));
      e.style.left = x[0] + "px"; e.style.top = x[1] + "px";
      e.innerHTML = '<span class="mg-sao-chm">★</span><span class="mg-sao-nhan">' + nhanCua(i) + "</span>";
      troi.appendChild(e);
      return e;
    });
    var day = null, keo = false, pid = null, cuoi = -1;
    function net(a, b, cls) {
      var l = document.createElementNS(NS, "line");
      l.setAttribute("x1", a[0]); l.setAttribute("y1", a[1]); l.setAttribute("x2", b[0]); l.setAttribute("y2", b[1]);
      l.setAttribute("class", cls);
      return l;
    }
    function daNoi(i) { for (var k = 0; k < m.da.length; k++) { var d = m.duong[m.da[k]]; if (d[0] === i || d[1] === i) return true; } return false; }
    function ve() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      m.da.forEach(function (k) { var d = m.duong[k]; svg.appendChild(net(td(d[0]), td(d[1]), "mg-net")); });
      if (day) svg.appendChild(day);
      var dich = m.sai >= 2 && !m.xong ? (MGM.buocDung(m) || {}).i : -1;
      saoEl.forEach(function (e, i) { e.className = "mg-sao" + (i === m.hien ? " hien" : "") + (daNoi(i) ? " da" : "") + (i === dich ? " goi" : ""); });
      tienDo(ctx, m.da.length, m.duong.length);
    }
    function veDay(p) {
      if (day && day.parentNode) day.parentNode.removeChild(day);
      day = null;
      if (p && keo && m.hien >= 0 && !m.xong) { day = net(td(m.hien), p, "mg-net-keo"); svg.appendChild(day); }
    }
    function viTri(e) { var r = troi.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function saoGan(p, bk) {
      var tot = -1, kc = bk * bk;
      m.diem.forEach(function (q, i) { var x = td(i), dx = x[0] - p[0], dy = x[1] - p[1], d = dx * dx + dy * dy; if (d <= kc) { kc = d; tot = i; } });
      return tot;
    }
    function boNghe() { window.removeEventListener("pointermove", di); window.removeEventListener("pointerup", tha); window.removeEventListener("pointercancel", tha); }
    function di(e) {
      if (e.pointerId !== pid) return;
      var p = viTri(e), i = saoGan(p, 26);
      if (i >= 0 && i !== cuoi) { cuoi = i; cham(i, true); }     // kéo lướt: chỉ nhận đường đúng, không tính sai
      veDay(p);
    }
    function tha(e) { if (e.pointerId !== pid) return; keo = false; boNghe(); veDay(null); }
    ctx.huy.push(boNghe);
    troi.addEventListener("pointerdown", function (e) {
      if (ctx.daThang || (e.button !== undefined && e.button !== 0)) return;
      e.preventDefault();
      var p = viTri(e), i = saoGan(p, 34);
      keo = true; pid = e.pointerId; cuoi = i;
      boNghe();
      window.addEventListener("pointermove", di); window.addEventListener("pointerup", tha); window.addEventListener("pointercancel", tha);
      if (i >= 0) cham(i, false);
    });
    function cham(i, nhe) {
      if (ctx.daThang) return;
      var kq = MGM.lam(m, { k: "cham", i: i, nhe: nhe });
      if (kq.bo_qua) return;
      if (kq.dung) { CTP.audio.sfx(kq.noi ? "dat" : "cham"); if (kq.noi) loe(saoEl[i]); }
      else {
        CTP.audio.sfx("sai"); lac(saoEl[i]);
        var hd = MGM.buocDung(m), nh = hd ? (nhan ? (nhan[hd.i] || "") : String(hd.i + 1)) : "";
        ctx.loi.textContent = U.t(m.sai >= 2 && nh ? { vi: "Thử ngôi sao " + nh + " đang nhấp nháy nhé!", en: "Try the twinkling star " + nh + "!" }
          : { vi: "Chưa phải sao đó. Đi tiếp từ ngôi sao vừa nối nhé!", en: "Not that one. Go on from the last star!" });
        kiemGiup(ctx);
      }
      ve();
      if (m.xong) xong();
    }
    function xong() {
      keo = false; boNghe(); veDay(null);
      troi.className += " xong";
      if (hinh) hinh.className += " hien";
      var tu = laChuCai ? nhan.join("").toUpperCase() : "";
      thang(ctx, tu || null, tu || null);
    }
    ctx.giup = function () { MGM.giup(m); CTP.audio.sfx("dat"); ve(); if (m.xong) xong(); };
    ve();
  };

  // ---------- sap_xep ----------
  VE.sap_xep = function (ctx, m) {
    var tt = ctx.tt, vc = vungChoi(), n = m.o.length;
    // ô rộng hơn thẻ 12 px, cách nhau 8 px: cả hàng (tối đa 5 ô) vừa khít bề ngang
    var rong = Math.floor(Math.max(90, Math.min(190, (vc.w - 10) / Math.min(Math.max(n, 1), 5) - 24)));
    if (tt.hoi) ctx.san.appendChild(el("div", "mg-hoi", esc(U.t(tt.hoi))));
    var hangO = el("div", "mg-sx-o"), khay = el("div", "mg-sx-khay");
    khay.setAttribute("data-tha", "sx:khay");
    ctx.san.appendChild(hangO); ctx.san.appendChild(khay);
    function the(id) { return MGM.timThe(tt.the, id) || { id: id }; }
    var docMd = m.dung_tt.map(function (id) { return the(id).en; }).filter(Boolean).join(", ");
    ctx.loi.textContent = U.t({ vi: "Chạm thẻ để đặt vào ô trống, hoặc kéo thẻ vào ô.", en: "Tap a card to place it, or drag it to a box." });
    function taoThe(id, i) {
      var t = the(id), khoa = i >= 0 && m.khoa[i];
      var e = el("div", "mg-the" + (khoa ? " khoa" : ""));
      e.setAttribute("data-id", id);
      e.style.width = rong + "px";
      e.innerHTML = (t.icon ? '<div class="mg-the-icon emoji">' + CTP.hinhGoiY(t.icon) + "</div>" : "") + chuThe(t);
      if (!khoa && !ctx.daThang) U.keo(e, {
        ghost: t.icon ? CTP.hinhGoiY(t.icon) : esc(String(t.en || t.vi || id).slice(0, 3)),
        khiCham: function () { if (i >= 0) lam({ k: "go", o: i }); else lam({ k: "dat", id: id }); },
        khiTha: function (d) {
          var s = d ? d.getAttribute("data-tha") : "";
          if (s === "sx:khay") { if (i >= 0) lam({ k: "go", o: i }); }
          else if (s && s.indexOf("sx:") === 0) lam({ k: "dat", id: id, o: Number(s.slice(3)) });
        }
      });
      return e;
    }
    function ve() {
      hangO.innerHTML = ""; khay.innerHTML = "";
      var goi = m.sai >= 2 && !m.xong ? (MGM.buocDung(m) || {}) : {};      // sai nhiều: nháy ô và thẻ đúng kế tiếp
      m.o.forEach(function (id, i) {
        var o = el("div", "mg-o" + (m.khoa[i] ? " khoa" : id ? " day" : "") + (goi.o === i ? " goi" : ""));
        o.setAttribute("data-tha", "sx:" + i); o.setAttribute("data-o", String(i));
        o.style.width = (rong + 12) + "px";
        o.appendChild(el("span", "mg-o-so", String(i + 1)));
        if (id) o.appendChild(taoThe(id, i));
        hangO.appendChild(o);
      });
      m.khay.forEach(function (id) { var e = taoThe(id, -1); if (goi.id === id) e.className += " goi"; khay.appendChild(e); });
      vuaThe(ctx.san);
    }
    function lam(hd) {
      if (ctx.daThang) return;
      var kq = MGM.lam(m, hd);
      if (kq.bo_qua) return;
      if (kq.go) CTP.audio.sfx("cham");
      else if (kq.dung === false) {
        CTP.audio.sfx("sai");
        ctx.loi.textContent = U.t(kq.kiem ? { vi: "Có thẻ chưa đúng chỗ, thẻ ấy đã về khay. Thử lại nhé!", en: "Some cards were out of place. Try again!" }
          : { vi: "Chưa đúng chỗ. Thử ô khác nhé!", en: "Not there. Try another box!" });
      } else if (kq.khoa && kq.khoa.length) CTP.audio.sfx("dung");
      else CTP.audio.sfx("dat");
      if (hd.k === "dat" && kq.dung !== false && the(hd.id).tu) CTP.audio.doc(the(hd.id).tu);
      ve();
      (kq.khoa || []).forEach(function (i) { loe(hangO.querySelector('[data-o="' + i + '"]')); });
      if (m.xong) { thang(ctx, null, docMd); return; }
      kiemGiup(ctx);
    }
    ctx.giup = function () {
      var kq = MGM.giup(m); if (!kq) return;
      CTP.audio.sfx("dung"); ve();
      (kq.khoa || []).forEach(function (i) { loe(hangO.querySelector('[data-o="' + i + '"]')); });
      if (m.xong) thang(ctx, null, docMd);
    };
    ve();
  };

  // ---------- phan_loai ----------
  VE.phan_loai = function (ctx, m) {
    var vc = vungChoi(), hangGio = el("div", "mg-gio-hang"), khay = el("div", "mg-pl-khay"), chon = null, gioEl = {};
    var rongGio = Math.floor(Math.max(120, Math.min(260, vc.w / Math.max(1, m.gio.length) - 16)));
    var rong = Math.floor(Math.max(100, Math.min(180, vc.w / Math.min(4, Math.max(2, m.the.length)) - 16)));
    ctx.san.appendChild(hangGio); ctx.san.appendChild(khay);
    ctx.loi.textContent = U.t({ vi: "Kéo thẻ vào giỏ, hoặc chạm thẻ rồi chạm giỏ.", en: "Drag a card to a basket, or tap the card then the basket." });
    m.gio.forEach(function (g) {
      var e = el("div", "mg-gio");
      e.setAttribute("data-tha", "pl:" + g.id); e.setAttribute("data-gio", String(g.id));
      e.style.width = rongGio + "px";
      e.innerHTML = '<div class="mg-gio-icon emoji">' + CTP.hinhGoiY(g.icon || "🧺") + "</div>" + chuThe(g);
      var trong = el("div", "mg-gio-trong");
      e.appendChild(trong);
      e.onclick = function () { if (chon) bo(chon, String(g.id)); };
      gioEl[String(g.id)] = { e: e, trong: trong };
      hangGio.appendChild(e);
    });
    function ve() {
      khay.innerHTML = "";
      var tc = null;
      for (var k in gioEl) { gioEl[k].trong.innerHTML = ""; gioEl[k].e.classList.remove("goi"); }
      m.the.forEach(function (t) {
        if (t.id === chon) tc = t;
        if (t.xong) {
          var g = gioEl[t.vao || t.gio[0]];
          if (g) g.trong.appendChild(el("span", "mg-gio-mon emoji", t.d.icon && !m.chi_chu ? CTP.hinhGoiY(t.d.icon) : "✔"));
          return;
        }
        var e = el("div", "mg-the" + (chon === t.id ? " chon" : ""));
        e.setAttribute("data-id", t.id); e.style.width = rong + "px";
        e.innerHTML = (t.d.icon && !m.chi_chu ? '<div class="mg-the-icon emoji">' + CTP.hinhGoiY(t.d.icon) + "</div>" : "") + chuThe(t.d);
        if (!ctx.daThang) U.keo(e, {
          ghost: t.d.icon && !m.chi_chu ? CTP.hinhGoiY(t.d.icon) : "🃏",
          khiCham: function () { chon = chon === t.id ? null : t.id; CTP.audio.sfx("cham"); if (chon && t.d.en) CTP.audio.doc(t.d.en); ve(); },
          khiTha: function (d) { var s = d ? d.getAttribute("data-tha") : ""; if (s && s.indexOf("pl:") === 0) bo(t.id, s.slice(3)); }
        });
        khay.appendChild(e);
      });
      if (tc && tc.sai >= 2 && gioEl[tc.gio[0]]) gioEl[tc.gio[0]].e.classList.add("goi");    // sai hai lần một thẻ: nháy giỏ đúng
      vuaThe(ctx.san);
      tienDo(ctx, m.the.filter(function (t) { return t.xong; }).length, m.the.length);
    }
    function bo(id, gio) {
      if (ctx.daThang) return;
      var kq = MGM.lam(m, { k: "bo", id: id, gio: gio });
      if (kq.bo_qua) return;
      if (kq.dung) {
        kq.the.vao = gio; chon = null;
        CTP.audio.sfx("dung"); loe(gioEl[gio] && gioEl[gio].e);
        if (kq.the.d.tu) CTP.audio.doc(kq.the.d.tu);
      } else {
        chon = id;
        CTP.audio.sfx("sai"); lac(gioEl[gio] && gioEl[gio].e);
        ctx.loi.textContent = U.t({ vi: "Chưa đúng giỏ. Thử giỏ khác nhé!", en: "Not this basket. Try another one!" });
        kiemGiup(ctx);
      }
      ve();
      if (m.xong) thang(ctx);
    }
    ctx.giup = function () { var hd = MGM.buocDung(m); if (hd) bo(hd.id, hd.gio); };
    ve();
  };

  // ---------- me_cung ----------
  VE.me_cung = function (ctx, m) {
    var tt = ctx.tt, vc = vungChoi(), R = m.g.length, C = 0;
    m.g.forEach(function (h) { C = Math.max(C, h.length); });
    var coChu = m.chu.length > 0, Hm = Math.max(vc.h - (coChu ? 44 : 0), 200), Wm = vc.w;
    var benCanh = window.innerWidth > window.innerHeight * 1.25 && vc.w > 420;      // màn ngang: bàn phím hướng đặt bên cạnh
    if (benCanh) Wm = vc.w - 190; else Hm = Math.max(Hm - 150, 180);
    var o, t;
    if (m.sinh) { var w = (C - 1) / 2, h = (R - 1) / 2; o = Math.min(Wm / (w + 0.22 * (w + 1)), Hm / (h + 0.22 * (h + 1)), 60); t = o * 0.22; }
    else { o = Math.min(Wm / C, Hm / R, 52); t = o; }
    // mê cung tự sinh: cột, hàng chẵn là tường mỏng; lẻ là phòng
    function x0(c) { return m.sinh ? Math.floor(c / 2) * (o + t) + (c % 2 ? t : 0) : c * o; }
    function rw(c) { return m.sinh ? (c % 2 ? o : t) : o; }
    var W = m.sinh ? (C - 1) / 2 * (o + t) + t : C * o, H = m.sinh ? (R - 1) / 2 * (o + t) + t : R * o;
    var khung = el("div", "mg-me-khung" + (benCanh ? " ben-canh" : ""));
    var oTu = null;
    if (coChu) { oTu = el("div", "mg-me-tu"); ctx.san.appendChild(oTu); }
    var bang = el("div", "mg-me");
    bang.style.width = Math.round(W) + "px"; bang.style.height = Math.round(H) + "px";
    khung.appendChild(bang);
    ctx.san.appendChild(khung);
    var r, c;
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) if (!m.g[r][c] || m.g[r][c] === "#" || m.g[r][c] === " ") {
      var tg = el("div", "mg-tuong");
      tg.style.left = x0(c) + "px"; tg.style.top = x0(r) + "px";
      tg.style.width = (rw(c) + 0.5) + "px"; tg.style.height = (rw(r) + 0.5) + "px";
      bang.appendChild(tg);
    }
    function datO(e, rr, cc, ti) {
      var s = o * (ti || 1);
      e.style.width = s + "px"; e.style.height = s + "px"; e.style.fontSize = Math.round(s * 0.7) + "px"; e.style.lineHeight = s + "px";
      e.style.left = (x0(cc) + rw(cc) / 2 - s / 2) + "px"; e.style.top = (x0(rr) + rw(rr) / 2 - s / 2) + "px";
    }
    var dich = el("div", "mg-dich emoji", CTP.hinhGoiY(tt.dich_icon || "🏁"));
    datO(dich, m.dich[0], m.dich[1], 0.9); bang.appendChild(dich);
    var chuEl = m.chu.map(function (x) { var e = el("div", "mg-me-chu", esc(x.ch)); datO(e, x.r, x.c, 0.8); e.style.fontSize = Math.round(o * 0.5) + "px"; bang.appendChild(e); return e; });
    var lopGoi = el("div", "mg-me-goi"); bang.appendChild(lopGoi);
    var xe = el("div", "mg-xe emoji", CTP.hinhGoiY(tt.icon || "🤖"));
    bang.appendChild(xe);
    function datXe() { datO(xe, m.vt[0], m.vt[1], 0.86); }
    datXe();
    var hienDuong = false;
    function veChu() {
      chuEl.forEach(function (e, i) { e.style.display = m.chu[i].nhat ? "none" : ""; });
      if (!oTu) return;
      oTu.innerHTML = "";
      for (var i = 0; i < m.tu.length; i++) {
        var co = m.chu.some(function (x) { return x.idx === i && x.nhat; });
        oTu.appendChild(el("span", "mg-me-o" + (co ? " co" : ""), co ? esc(m.tu.charAt(i)) : "&nbsp;"));
      }
    }
    function veGoi() {
      lopGoi.innerHTML = "";
      if (!hienDuong || m.xong) return;
      var ds = MGM.timDuong(m) || [], p = m.vt.slice();
      ds.slice(0, 4).forEach(function (h) {
        var d = MGM.HUONG[h];
        p = [p[0] + d[0] * m.buoc, p[1] + d[1] * m.buoc];
        var e = el("div", "mg-me-dau"); datO(e, p[0], p[1], 0.3); lopGoi.appendChild(e);
      });
    }
    veChu();
    ctx.loi.textContent = U.t(coChu ? { vi: "Nhặt đủ chữ rồi tới đích nhé! Kéo trên bảng hoặc bấm mũi tên.", en: "Collect the letters, then reach the goal! Drag or use the arrows." }
      : { vi: "Kéo trên bảng hoặc bấm mũi tên để đi.", en: "Drag on the board or use the arrows." });
    function buoc(h, nhe) {
      if (ctx.daThang) return false;
      var kq = MGM.lam(m, { k: "di", h: h, nhe: nhe });
      if (kq.bo_qua) return false;
      if (!kq.dung) {
        if (!nhe) {
          CTP.audio.sfx("sai"); lac(xe);
          ctx.loi.textContent = U.t({ vi: "Ối, tường rồi! Thử lối khác nhé.", en: "Oops, a wall! Try another way." });
          if (m.sai >= 3) { hienDuong = true; veGoi(); }      // va nhiều: hiện chấm chỉ đường
          kiemGiup(ctx);
        }
        return false;
      }
      datXe();
      if (kq.nhat) { CTP.audio.sfx("nhat"); veChu(); loe(oTu); }
      else CTP.audio.sfx("cham");
      if (kq.thieu) ctx.loi.textContent = U.t({ vi: "Còn thiếu chữ: ", en: "Letters left: " }) + kq.thieu.join(" ");
      veGoi();
      if (kq.xong) thang(ctx, m.tu || null, m.tu || null);
      return true;
    }
    // bàn phím hướng (nút to, ≥ 52 px)
    var phim = el("div", "mg-me-phim");
    [["len", "▲"], ["trai", "◀"], ["phai", "▶"], ["xuong", "▼"]].forEach(function (x) {
      var b = el("button", "mg-phim mg-phim-" + x[0], x[1]);
      b.setAttribute("data-h", x[0]);
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); buoc(x[0], false); });
      phim.appendChild(b);
    });
    khung.appendChild(phim);
    function phimBam(e) {
      var h = { ArrowUp: "len", ArrowDown: "xuong", ArrowLeft: "trai", ArrowRight: "phai" }[e.key];
      if (h && !ctx.daThang) { e.preventDefault(); buoc(h, false); }
    }
    window.addEventListener("keydown", phimBam);
    ctx.huy.push(function () { window.removeEventListener("keydown", phimBam); });
    // kéo trên bảng: nhân vật đi dần về phía ngón tay; trong một lần kéo chỉ lần va tường đầu tiên được tính
    var pid = null, daVa = false;
    function oTai(px, py) {
      if (!m.sinh) return [Math.floor(py / o), Math.floor(px / o)];
      var cc = Math.floor((px - t / 2) / (o + t)), rr = Math.floor((py - t / 2) / (o + t));
      cc = Math.max(0, Math.min((C - 1) / 2 - 1, cc)); rr = Math.max(0, Math.min((R - 1) / 2 - 1, rr));
      return [2 * rr + 1, 2 * cc + 1];
    }
    function huongToi(dich2) {
      var dr = dich2[0] - m.vt[0], dc = dich2[1] - m.vt[1], ds = [];
      var doc = dr > 0 ? "xuong" : "len", ngang = dc > 0 ? "phai" : "trai";
      if (Math.abs(dr) >= Math.abs(dc)) { if (dr) ds.push(doc); if (dc) ds.push(ngang); }
      else { if (dc) ds.push(ngang); if (dr) ds.push(doc); }
      return ds;
    }
    function keoToi(e) {
      var rc = bang.getBoundingClientRect(), dich2 = oTai(e.clientX - rc.left, e.clientY - rc.top);
      for (var lan = 0; lan < 8; lan++) {
        var ds = huongToi(dich2);
        if (!ds.length) return;
        var di2 = false;
        for (var k = 0; k < ds.length && !di2; k++) if (MGM.thuDi(m, m.vt, ds[k])) di2 = buoc(ds[k], true);
        if (!di2) { if (!daVa) { daVa = true; buoc(ds[0], false); } return; }
        if (ctx.daThang) return;
      }
    }
    function boNghe() { window.removeEventListener("pointermove", diKeo); window.removeEventListener("pointerup", thaKeo); window.removeEventListener("pointercancel", thaKeo); }
    function diKeo(e) { if (e.pointerId === pid) keoToi(e); }
    function thaKeo(e) { if (e.pointerId === pid) { pid = null; boNghe(); } }
    ctx.huy.push(boNghe);
    bang.addEventListener("pointerdown", function (e) {
      if (ctx.daThang || (e.button !== undefined && e.button !== 0)) return;
      e.preventDefault();
      pid = e.pointerId; daVa = false;
      boNghe();
      window.addEventListener("pointermove", diKeo); window.addEventListener("pointerup", thaKeo); window.addEventListener("pointercancel", thaKeo);
      keoToi(e);
    });
    ctx.giup = function () {
      hienDuong = true;
      var k = 0;
      (function mot() { if (m.xong || ctx.daThang || k++ >= 3) { veGoi(); return; } var hd = MGM.buocDung(m); if (hd) buoc(hd.h, true); hen(ctx, 200, mot); })();
    };
  };
})();
