// English & Adventures 3 · minigame-s3.js
// Minigame riêng của Season 3. Mỗi trò có hai phần như thuthach.js: mô hình thuần (bot chạy trong node) và giao diện.
// Nạp SAU thuthach.js. Luật chung: không thua; sai thì gợi ý dần; sai ba lần thì Sổ làm giúp một bước.

// ==================== Phần 1: mô hình ====================
(function (cai) {
  if (typeof module !== "undefined" && module.exports) module.exports = cai;
  else cai(window.CTP.minigame);
})(function (M) {
  "use strict";
  var T = M.tien, theoBac = T.theoBac;

  // ---------- A. ke_tiep (Kể Tiếp) ----------
  // { kieu: "ke_tiep", nguoi: "<mã nhân vật kể>",
  //   dien: { tu: "FIREFLY", mau: {de: "FIREFL_", …}, the: {de: ["Y","M"], …}, sai: { "MAN": {en, vi} } }   (tùy)
  //   so_nhip: {de: 2, vua: 3, kho: 4}, so_the: {de: 2, vua: 3, kho: 3},
  //   cau: [ { dan: {en, vi}, dung: {en, vi, icon}, lac: [ {en, vi, icon, loi: {en, vi}}, … ] }, … ] }
  function oTrong(mau) { var r = []; mau.split("").forEach(function (c, i) { if (c === "_") r.push(i); }); return r; }
  M.them("ke_tiep", {
    tao: function (data, tt, bac, r) {
      var d = tt.dien, m = { pha: d ? "chu" : "the", sai: 0, saiNhip: 0, nhip: 0, xong: false, chi_chu: bac === "kho" };
      if (d) {
        m.tu = String(d.tu).toUpperCase();
        m.mau = String(theoBac(d.mau, bac)).toUpperCase();
        m.trong = oTrong(m.mau);
        m.o = m.trong.map(function () { return -1; });               // ô trống → chỉ số thẻ chữ
        m.the = T.tron(theoBac(d.the, bac).map(function (c) { return { chu: String(c).toUpperCase(), o: -1 }; }), r);
      }
      var n = Math.min(theoBac(tt.so_nhip, bac, { de: 2, vua: 3, kho: 4 }), tt.cau.length), st = theoBac(tt.so_the, bac, { de: 2, vua: 3, kho: 3 });
      m.cau = tt.cau.slice(0, n).map(function (c) {
        var ds = [{ dung: true, d: c.dung }].concat((c.lac || []).slice(0, st - 1).map(function (x) { return { dung: false, d: x }; }));
        return { dan: c.dan, the: T.tron(ds, r) };
      });
      return m;
    },
    // hd: {k:"dat", the, o} đặt thẻ chữ vào ô trống thứ o; {k:"lay", the} lấy lại; {k:"chon", i} chọn thẻ kể tiếp
    lam: function (m, hd) {
      if (m.xong) return { bo_qua: true };
      if (m.pha === "chu") {
        var t = m.the[hd.the];
        if (!t) return { bo_qua: true };
        if (hd.k === "lay") { if (t.o < 0) return { bo_qua: true }; m.o[t.o] = -1; t.o = -1; return { lay: true }; }
        if (hd.k !== "dat" || !(hd.o >= 0 && hd.o < m.o.length)) return { bo_qua: true };
        if (t.o >= 0) m.o[t.o] = -1;
        if (m.o[hd.o] >= 0) m.the[m.o[hd.o]].o = -1;
        m.o[hd.o] = hd.the; t.o = hd.o;
        if (m.o.indexOf(-1) >= 0) return { dat: true };
        var da = m.o.map(function (i) { return m.the[i].chu; }).join("");
        var sai = m.o.filter(function (i, j) { return m.the[i].chu !== m.tu.charAt(m.trong[j]); });
        if (!sai.length) { m.pha = "the"; m.saiNhip = 0; return { dung: true, het_chu: true }; }
        sai.forEach(function (i) { m.o[m.the[i].o] = -1; m.the[i].o = -1; });
        m.sai++; m.saiNhip++;
        return { dung: false, da: da };
      }
      if (hd.k !== "chon") return { bo_qua: true };
      var c = m.cau[m.nhip], x = c && c.the[hd.i];
      if (!x || x.da) return { bo_qua: true };
      if (x.dung) {
        m.nhip++; m.saiNhip = 0;
        m.xong = m.nhip >= m.cau.length;
        return { dung: true, the: x };
      }
      m.sai++; m.saiNhip++;
      return { dung: false, the: x };
    },
    dung: function (m) {
      if (m.pha === "chu") {
        for (var j = 0; j < m.o.length; j++) {
          var can = m.tu.charAt(m.trong[j]);
          if (m.o[j] >= 0 && m.the[m.o[j]].chu === can) continue;
          if (m.o[j] >= 0) return { k: "lay", the: m.o[j] };          // ô này đang có chữ sai: lấy ra trước
          for (var i = 0; i < m.the.length; i++) if (m.the[i].chu === can && m.the[i].o < 0) return { k: "dat", the: i, o: j };
          for (i = 0; i < m.the.length; i++) if (m.the[i].chu === can && m.the[i].chu !== m.tu.charAt(m.trong[m.the[i].o])) return { k: "lay", the: i };
        }
        return null;
      }
      var t = m.cau[m.nhip].the;
      for (var k = 0; k < t.length; k++) if (t[k].dung) return { k: "chon", i: k };
      return null;
    },
    bua: function (m, r) {
      if (m.pha === "chu") return { k: "dat", the: Math.floor(r() * m.the.length), o: Math.floor(r() * m.o.length) };
      return { k: "chon", i: Math.floor(r() * m.cau[m.nhip].the.length) };
    },
    tuCua: function (tt) { return tt.dien ? [tt.dien.tu] : []; },
    kiem: function (data, tt) {
      var l = [];
      if (!tt.cau || !tt.cau.length) return ["cần cau: ít nhất một nhịp"];
      ["de", "vua", "kho"].forEach(function (b) {
        var st = theoBac(tt.so_the, b, { de: 2, vua: 3, kho: 3 }), n = theoBac(tt.so_nhip, b, { de: 2, vua: 3, kho: 4 });
        if (tt.cau.length < n) l.push("bậc " + b + " cần " + n + " nhịp, mới có " + tt.cau.length);
        tt.cau.slice(0, n).forEach(function (c, i) {
          if (!c.dan || !c.dan.en || !c.dan.vi || !c.dung || !c.dung.en) l.push("nhịp " + (i + 1) + " thiếu câu dẫn hoặc thẻ đúng");
          if ((c.lac || []).length < st - 1) l.push("nhịp " + (i + 1) + " thiếu thẻ lạc cho bậc " + b);
          (c.lac || []).forEach(function (x) { if (!x.loi || !x.loi.en) l.push("nhịp " + (i + 1) + ": thẻ lạc thiếu lời đáp vui"); });
        });
        if (tt.dien) {
          var mau = String(theoBac(tt.dien.mau, b) || "").toUpperCase(), tu = String(tt.dien.tu).toUpperCase(), co = (theoBac(tt.dien.the, b) || []).map(function (c) { return String(c).toUpperCase(); });
          if (mau.length !== tu.length) l.push("bậc " + b + ": mau khác độ dài từ");
          mau.split("").forEach(function (c, i) {
            if (c !== "_") { if (c !== tu.charAt(i)) l.push("bậc " + b + ": mau sai chữ thứ " + (i + 1)); return; }
            var k = co.indexOf(tu.charAt(i));
            if (k < 0) l.push("bậc " + b + ": thiếu thẻ chữ " + tu.charAt(i)); else co.splice(k, 1);
          });
        }
      });
      return l;
    }
  });

  // ---------- B1. phan_cua (Đúng Nhà Nào?) ----------
  // { kieu: "phan_cua", nguoi: "<mã người tả>", muc: { de: {cua, dung, cau}, vua: {…}, kho: {…} }, loi_sai: {en, vi} }
  //   cua:  [ { mau: "xanh_la", kinh: "tron", them: 2, treo: "gio_banh", dinh: "cong", qua: "luu", nam: "vang" }, … ]   chỉ ghi thuộc tính cần tả
  //   dung: số thứ tự cửa đúng (từ 0); game tự xáo vị trí
  //   cau:  [ { en, vi, thuoc: "mau", la: "xanh_la" } hoặc { …, khong: "xanh_duong" } hoặc { …, khong: ["nho", "sung"] } ]
  function trong(x, ds) { return (ds instanceof Array ? ds : [ds]).indexOf(x) >= 0; }
  function hopTa(cua, c) { return c.khong !== undefined ? !trong(cua[c.thuoc], c.khong) : trong(cua[c.thuoc], c.la); }
  M.them("phan_cua", {
    tao: function (data, tt, bac, r) {
      var d = theoBac(tt.muc, bac);
      var ds = d.cua.map(function (c, i) { return { c: c, dung: i === d.dung, tat: false }; });
      return { cua: T.tron(ds, r), cau: d.cau, nhip: 0, sai: 0, saiNhip: 0, xong: false };
    },
    // hd: {k:"tat", i}
    lam: function (m, hd) {
      var x = m.cua[hd.i];
      if (m.xong || hd.k !== "tat" || !x || x.tat) return { bo_qua: true };
      var c = m.cau[m.nhip];
      if (hopTa(x.c, c)) { m.sai++; m.saiNhip++; return { dung: false }; }
      x.tat = true;
      if (m.cua.some(function (y) { return !y.tat && !hopTa(y.c, c); })) return { dung: true };
      m.nhip++; m.saiNhip = 0;
      m.xong = m.nhip >= m.cau.length;
      return { dung: true, het_cau: true };
    },
    dung: function (m) {
      for (var i = 0; i < m.cua.length; i++) if (!m.cua[i].tat && !hopTa(m.cua[i].c, m.cau[m.nhip])) return { k: "tat", i: i };
      return null;
    },
    bua: function (m, r) { return { k: "tat", i: Math.floor(r() * m.cua.length) }; },
    kiem: function (data, tt) {
      var l = [];
      if (!tt.muc) return ["cần muc: {de, vua, kho}"];
      ["de", "vua", "kho"].forEach(function (b) {
        var d = theoBac(tt.muc, b), con;
        if (!d || !d.cua || !d.cau || !d.cua[d.dung]) { l.push("bậc " + b + " thiếu cua, cau hoặc dung"); return; }
        con = d.cua.slice();
        d.cau.forEach(function (c, i) {
          if (!c.en || !c.vi || !c.thuoc || (c.la === undefined && c.khong === undefined)) l.push("bậc " + b + " câu " + (i + 1) + " thiếu en, vi, thuoc hoặc la/khong");
          var sau = con.filter(function (x) { return hopTa(x, c); });
          if (sau.length === con.length) l.push("bậc " + b + " câu " + (i + 1) + " không loại được cửa nào");
          con = sau;
        });
        if (con.length !== 1 || con[0] !== d.cua[d.dung]) l.push("bậc " + b + ": nghe hết câu còn " + con.length + " cửa, phải còn đúng cửa số " + (d.dung + 1));
      });
      return l;
    }
  });

  // ---------- C1. can_hang (Cân Gia Vị) ----------
  // { kieu: "can_hang", nguoi: "<mã>", luot: { de: [ … ], vua: [ … ], kho: [ … ] } }
  //   một lượt: { trai: [ {so: 3, hinh: "gung"} ], phai: [ {so: 9} ] (tùy), tui: [1, 2, 4] }
  //   hinh: gung, tieu (hoặc icon: "<emoji>"); vat: "<MÃ VẬT>" thay cho hinh nếu món ấy là vật phẩm. Lượt có món chưa biết cân nặng:
  //   { trai: [ {so: 17, vat: "C3_TURTLE_LAMP", an: true}, {so: 3} ], phai: [ {so: 20} ], doan: [15, 17, 19], tui: [8, 9, 6, 10] }
  //   bước a chọn số của món ẩn; đúng thì các túi khác được dỡ xuống, bước b cân riêng món ấy.
  var SO = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty").split(" ");
  M.chuSo = function (n) { return SO[n] || String(n); };
  function tong(ds) { return ds.reduce(function (s, x) { return s + x.so; }, 0); }
  function napLuot(m) {
    var d = m.ds[m.nhip];
    m.trai = d.trai.map(function (x) { return { so: x.so, icon: x.icon, hinh: x.hinh, vat: x.vat, an: !!x.an }; });
    m.phai = (d.phai || []).map(function (x) { return { so: x.so, icon: x.icon, hinh: x.hinh }; });
    m.tui = T.tron(d.tui.map(function (n) { return { so: n, dat: false }; }), m.r);
    m.doan = d.doan ? d.doan.slice() : null;
    m.saiNhip = 0;
  }
  // Tập túi đặt thêm cho vừa đủ, giống cách bé đang đặt nhất
  function loiGiai(tui, can) {
    var tot = null, diem = -99;
    for (var b = 0; b < (1 << tui.length); b++) {
      var s = 0, d = 0;
      for (var i = 0; i < tui.length; i++) { var co = !!(b & (1 << i)); if (co) s += tui[i].so; if (co === !!tui[i].dat) d++; }
      if (s === can && d > diem) { tot = b; diem = d; }
    }
    return tot;
  }
  M.them("can_hang", {
    tao: function (data, tt, bac, r) {
      var m = { ds: theoBac(tt.luot, bac), nhip: 0, sai: 0, saiNhip: 0, xong: false, r: r };
      napLuot(m);
      return m;
    },
    canNang: function (m) { return { trai: tong(m.trai), phai: tong(m.phai) + tong(m.tui.filter(function (t) { return t.dat; })) }; },
    // hd: {k:"doan", so} ; {k:"dat", i} đặt túi lên đĩa phải ; {k:"lay", i} lấy xuống ; {k:"tiep"} sang lượt sau
    lam: function (m, hd) {
      if (m.xong) return { bo_qua: true };
      if (m.cho) {
        if (hd.k !== "tiep") return { bo_qua: true };
        m.cho = false; m.nhip++; napLuot(m); return { sang: true };
      }
      if (m.doan) {
        if (hd.k !== "doan" || m.doan.indexOf(hd.so) < 0) return { bo_qua: true };
        var an = m.trai.filter(function (x) { return x.an; })[0];
        if (hd.so !== an.so) { m.sai++; m.saiNhip++; return { dung: false, doan: true }; }
        an.an = false; m.trai = [an]; m.phai = []; m.doan = null; m.saiNhip = 0;
        return { dung: true, doan: true };
      }
      var t = m.tui[hd.i];
      if (!t || (hd.k === "dat") === t.dat || (hd.k !== "dat" && hd.k !== "lay")) return { bo_qua: true };
      t.dat = hd.k === "dat";
      var c = this.canNang(m);
      if (c.trai === c.phai) {
        if (m.nhip + 1 >= m.ds.length) { m.xong = true; m.nhip++; } else m.cho = true;
        return { dung: true, bang: true };
      }
      if (c.phai > c.trai && hd.k === "dat") { m.sai++; m.saiNhip++; return { dung: false, nang: "phai" }; }
      return { dat: true, nang: c.phai > c.trai ? "phai" : "trai" };
    },
    dung: function (m) {
      if (m.cho) return { k: "tiep" };
      if (m.doan) return { k: "doan", so: m.trai.filter(function (x) { return x.an; })[0].so };
      var b = loiGiai(m.tui, tong(m.trai) - tong(m.phai));
      for (var i = 0; i < m.tui.length; i++) if (m.tui[i].dat && !(b & (1 << i))) return { k: "lay", i: i };
      for (i = 0; i < m.tui.length; i++) if (!m.tui[i].dat && (b & (1 << i))) return { k: "dat", i: i };
      return null;
    },
    bua: function (m, r) {
      if (m.cho) return { k: "tiep" };
      if (m.doan) return { k: "doan", so: m.doan[Math.floor(r() * m.doan.length)] };
      var i = Math.floor(r() * m.tui.length);
      return { k: m.tui[i].dat ? "lay" : "dat", i: i };
    },
    kiem: function (data, tt) {
      var l = [];
      if (!tt.luot) return ["cần luot: {de, vua, kho}"];
      ["de", "vua", "kho"].forEach(function (b) {
        (theoBac(tt.luot, b) || []).forEach(function (d, i) {
          var ten = "bậc " + b + " lượt " + (i + 1), an = (d.trai || []).filter(function (x) { return x.an; });
          if (!d.trai || !d.trai.length || !d.tui) { l.push(ten + " thiếu trai hoặc tui"); return; }
          if (d.doan) {
            if (an.length !== 1 || d.doan.indexOf(an[0].so) < 0) l.push(ten + ": doan phải có đúng một món ẩn và chứa số của nó");
            else if (tong(d.trai) !== tong(d.phai || [])) l.push(ten + ": lúc đoán hai đĩa phải đang thăng bằng");
          } else if (an.length) l.push(ten + ": có món ẩn mà không có doan");
          var can = d.doan ? (an[0] || {}).so : tong(d.trai) - tong(d.phai || []);
          if (loiGiai(d.tui.map(function (n) { return { so: n }; }), can) === null) l.push(ten + " không có cách đặt cho thăng bằng");
        });
        if (!(theoBac(tt.luot, b) || []).length) l.push("bậc " + b + " chưa có lượt nào");
      });
      return l;
    }
  });
  if (typeof module !== "undefined" && module.exports) { require("./minigame-s3b.js")(M); require("./minigame-s3c.js")(M); require("./minigame-s3d.js")(M); }      // chương 4–6, 7–9, 10–12
});

// ==================== Phần 2: giao diện ====================
(function () {
  "use strict";
  if (typeof CTP === "undefined" || typeof document === "undefined" || !CTP.thuThach) return;
  var T = CTP.thuThach, K = T.do_nghe, MGM = CTP.minigame, U = CTP.ui, el = CTP.el, esc = CTP.esc;

  // Câu hai thứ tiếng: tiếng Anh trước, tiếng Việt nhỏ ở dưới (theo cài đặt ngôn ngữ của người chơi)
  function haiTieng(c, chiEn) {
    return '<div class="kt-en">' + esc(c.en || c.vi || "") + "</div>" + (c.en && c.vi && !chiEn && CTP.coViet() ? '<div class="kt-vi">' + esc(c.vi) + "</div>" : "");
  }

  T.them("ke_tiep", function (ctx, m) {
    var tt = ctx.tt, nv = (ctx.data.nhan_vat || {})[tt.nguoi] || {}, khoa = false;
    var tren = el("div", "kt-tren"), hinh = el("div", "kt-nguoi"), loiNoi = el("div", "kt-noi"), duoi = el("div", "kt-duoi");
    hinh.innerHTML = nv.tranh ? '<img src="img/nv/' + esc(nv.tranh) + '.png" alt="" draggable="false">' : '<span class="emoji">' + CTP.hinhGoiY(nv.icon || "📖") + "</span>";
    tren.appendChild(hinh); tren.appendChild(loiNoi);
    ctx.san.appendChild(tren); ctx.san.appendChild(duoi);
    var tong = m.cau.length + (m.tu ? 1 : 0);
    function buoc() { K.tienDo(ctx, m.nhip + (m.tu && m.pha === "the" ? 1 : 0), tong); }
    function doc(c) { if (c && c.en) CTP.audio.doc(c.en, tt.nguoi); }
    function noi(c, lop) {
      loiNoi.className = "kt-noi" + (lop ? " " + lop : "");
      loiNoi.innerHTML = haiTieng(c);
      var loa = el("button", "nut-tron kt-loa emoji", "🔊");
      loa.onclick = function () { doc(c); };
      loiNoi.appendChild(loa);
    }

    // Bước 1: điền chữ còn thiếu vào từ viết dở
    function veChu() {
      buoc();
      ctx.loi.textContent = U.t(tt.dien.nhan || { vi: "Đèn đang soi một từ viết dở. Kéo chữ còn thiếu vào ô trống.", en: "The lamp shows an unfinished word. Drag the missing letters into the boxes." });
      duoi.innerHTML = "";
      var hangO = el("div", "kt-tu"), khay = el("div", "kt-khay"), j = -1;
      m.mau.split("").forEach(function (c) {
        if (c !== "_") { hangO.appendChild(el("div", "kt-o co-san", esc(c))); return; }
        j++;
        var o = el("div", "kt-o trong"); o.setAttribute("data-tha", "kt:" + j);
        if (m.o[j] >= 0) o.appendChild(theChu(m.o[j]));
        hangO.appendChild(o);
      });
      m.the.forEach(function (t, i) { if (t.o < 0) khay.appendChild(theChu(i)); });
      duoi.appendChild(hangO); duoi.appendChild(khay);
      if (m.saiNhip >= 2) { var hd = MGM.buocDung(m); if (hd && hd.k === "dat") { var g = duoi.querySelector('[data-chu="' + hd.the + '"]'); if (g) g.classList.add("kt-rung"); } }
    }
    function theChu(i) {
      var t = m.the[i], e = el("div", "manh-ghep kt-chu", esc(t.chu));
      e.setAttribute("data-chu", String(i));
      U.keo(e, { ghost: esc(t.chu),
        khiCham: function () { if (t.o >= 0) lamChu({ k: "lay", the: i }); else lamChu({ k: "dat", the: i, o: m.o.indexOf(-1) }); },
        khiTha: function (d) { var s = d ? d.getAttribute("data-tha") : ""; if (s && s.indexOf("kt:") === 0) lamChu({ k: "dat", the: i, o: Number(s.slice(3)) }); } });
      return e;
    }
    function lamChu(hd) {
      if (khoa || m.pha !== "chu") return;
      var kq = MGM.lam(m, hd);
      if (kq.bo_qua) return;
      if (kq.dung === undefined) { CTP.audio.sfx(kq.lay ? "cham" : "dat"); veChu(); return; }
      if (kq.dung) {
        khoa = true;
        CTP.audio.sfxHoac("den_sang", "dung");
        duoi.innerHTML = '<div class="kt-tu">' + m.tu.split("").map(function (c) { return '<div class="kt-o sang">' + esc(c) + "</div>"; }).join("") + "</div>";
        CTP.audio.doc(m.tu.toLowerCase());
        buoc();
        K.hen(ctx, 1500, function () { khoa = false; veNhip(); });
        return;
      }
      CTP.audio.sfx("sai");
      var l = (tt.dien.sai || {})[kq.da];
      noi(l || tt.dien.loi_sai || { en: "Not yet. Listen again!", vi: "Chưa đúng rồi. Nghe lại nhé!" }, "vui");
      if (l) doc(l); else CTP.audio.doc(m.tu.toLowerCase());
      if (m.saiNhip >= 3) giupChu(); else veChu();
    }
    // Sổ đặt giúp một chữ
    function giupChu() {
      var hd = MGM.buocDung(m);
      if (hd && hd.k === "lay") { MGM.lam(m, hd); hd = MGM.buocDung(m); }
      if (hd) lamChu(hd);
    }

    // Bước 2: chọn thẻ kể chuyện xảy ra tiếp theo
    function veNhip() {
      var c = m.cau[m.nhip];
      buoc();
      ctx.loi.textContent = U.t({ vi: "Câu chuyện đang dừng ở đây. Chạm vào tấm thẻ kể chuyện xảy ra tiếp theo.", en: "The story stops here. Tap the card that tells what happens next." });
      noi(c.dan); doc(c.dan);
      duoi.innerHTML = "";
      var hang = el("div", "kt-the-hang");
      c.the.forEach(function (x, i) {
        var e = el("button", "kt-the" + (m.chi_chu ? " chi-chu" : ""));
        e.setAttribute("data-i", String(i));
        e.innerHTML = (!m.chi_chu && x.d.icon ? '<div class="kt-hinh emoji">' + CTP.hinhGoiY(x.d.icon) + "</div>" : "") + haiTieng(x.d, m.chi_chu);
        e.onclick = function () { chon(i); };
        hang.appendChild(e);
      });
      duoi.appendChild(hang);
    }
    function chon(i, giup) {
      if (khoa || m.pha !== "the" || m.xong) return;
      var e = duoi.querySelector('[data-i="' + i + '"]'), kq = MGM.lam(m, { k: "chon", i: i });
      if (kq.bo_qua) return;
      if (kq.dung) {
        khoa = true;
        CTP.audio.sfx("dung");
        if (e) { e.classList.add("dung"); K.noTai(e); }
        doc(kq.the.d);
        if (giup) noi({ en: "The book helps you. Read it out loud: " + kq.the.d.en, vi: "Sổ giúp một tay. Cùng đọc to nào: " + (kq.the.d.vi || "") });
        buoc();
        K.hen(ctx, giup ? 2600 : 1900, function () { khoa = false; if (m.xong) K.thang(ctx, "", tt.doc || "And then?"); else veNhip(); });
        return;
      }
      CTP.audio.sfx("sai");
      if (e) { e.classList.add("lac-roi"); K.lac(e); }
      noi(kq.the.d.loi, "vui"); doc(kq.the.d.loi);
      var hd = MGM.buocDung(m);
      if (m.saiNhip === 2) { var g = duoi.querySelector('[data-i="' + hd.i + '"]'); if (g) g.classList.add("kt-rung"); }
      if (m.saiNhip >= 3) K.hen(ctx, 1700, function () { chon(hd.i, true); });
    }
    ctx.giup = function () { if (m.pha === "chu") giupChu(); else { var hd = MGM.buocDung(m); if (hd) chon(hd.i, true); } };
    if (m.pha === "chu") {
      noi(tt.dien.dan || { en: "My word is not finished…", vi: "Từ của tớ viết còn dở…" });
      CTP.audio.doc(m.tu.toLowerCase());
      veChu();
    } else veNhip();
  }, { vi: "Kể tiếp câu chuyện!", en: "What happens next?" });
})();

// ==================== Giao diện: Đúng Nhà Nào?, Cân Gia Vị ====================
(function () {
  "use strict";
  if (typeof CTP === "undefined" || typeof document === "undefined" || !CTP.thuThach) return;
  var T = CTP.thuThach, K = T.do_nghe, MGM = CTP.minigame, U = CTP.ui, el = CTP.el, esc = CTP.esc;

  // Người nói và bong bóng lời (dùng chung kiểu dáng với Kể Tiếp). Trả hàm noi(câu, lớp, có đọc không)
  function nguoiNoi(ctx) {
    var tren = el("div", "kt-tren"), hinh = el("div", "kt-nguoi"), loi = el("div", "kt-noi"), hienTai = null, dang = null;
    function veNguoi(ma) {                       // câu có trường nguoi thì đổi sang hình người ấy
      var nv = (ctx.data.nhan_vat || {})[ma] || (ctx.data.nhan_vat || {})[ctx.tt.nguoi] || {};
      if ((ma || ctx.tt.nguoi) === "so" && !nv.tranh) nv = { tranh: "so-chu" };      // bác Sổ Râu giữ hình quyển sổ của Season 1
      if (dang === ma) return;
      dang = ma;
      hinh.innerHTML = nv.tranh ? '<img src="img/nv/' + esc(nv.tranh) + '.png" alt="" draggable="false">' : '<span class="emoji">' + CTP.hinhGoiY(nv.icon || "📖") + "</span>";
    }
    veNguoi(ctx.tt.nguoi);
    tren.appendChild(hinh); tren.appendChild(loi);
    ctx.san.appendChild(tren);
    return function noi(c, lop, im) {
      hienTai = c; veNguoi(c.nguoi || ctx.tt.nguoi);
      loi.className = "kt-noi" + (lop ? " " + lop : "");
      loi.innerHTML = '<div class="kt-en">' + esc(c.en || "") + "</div>" + (CTP.coViet() && c.vi && !c.an_vi ? '<div class="kt-vi">' + esc(c.vi) + "</div>" : "");
      var loa = el("button", "nut-tron kt-loa emoji", "🔊");
      loa.onclick = function () { CTP.audio.doc(hienTai.doc || hienTai.en, hienTai.nguoi || ctx.tt.nguoi); };
      loi.appendChild(loa);
      if (!im && c.en) CTP.audio.doc(c.doc || c.en, c.nguoi || ctx.tt.nguoi);
    };
  }
  T.nguoiNoi = nguoiNoi;

  // ---------- cánh cửa vẽ bằng SVG theo thuộc tính ----------
  var MAU = { xanh_la: ["#4f9a4a", "#2f6b33"], xanh_duong: ["#3f7fc4", "#275488"], nau: ["#a06a3c", "#6b4222"], do: ["#b8344a", "#7a1c30"], vang: ["#e0a53a", "#a06c18"], trang: ["#efe6d2", "#b8a888"] };
  function quaSVG(q, x, y) {
    if (q === "luu") return '<circle cx="' + x + '" cy="' + y + '" r="6.4" fill="#d0303f" stroke="#5a1020" stroke-width="1.4"/><path d="M' + (x - 3) + " " + (y - 5.5) + "l1.5-4 1.5 2.4 1.5-2.4 1.5 4z" + '" fill="#e8a93a" stroke="#5a1020" stroke-width=".8"/>';
    if (q === "nho") return [[-3.6, -2], [3.6, -2], [0, -2.6], [-1.9, 2.4], [1.9, 2.4], [0, 6]].map(function (p) { return '<circle cx="' + (x + p[0]) + '" cy="' + (y + p[1]) + '" r="3.1" fill="#7d4fb0" stroke="#3a1f5c" stroke-width=".9"/>'; }).join("");
    if (q === "sung") return '<path d="M' + x + " " + (y - 8) + "q7 6 6 11a6 6 0 0 1-12 0q-1-5 6-11z" + '" fill="#4c6b3a" stroke="#22361a" stroke-width="1.4"/><path d="M' + (x - 2) + " " + (y - 1) + 'q2 5 1 8" stroke="#8fae6c" fill="none"/>';
    return "";
  }
  function treoSVG(t) {
    var moc = '<path d="M134 62v14" stroke="#5a3a1c" stroke-width="3" fill="none"/><circle cx="134" cy="60" r="4" fill="#d89a34" stroke="#5a3a1c" stroke-width="1.5"/>';
    if (t === "noi") return moc + '<path d="M120 80q14-12 28 0" stroke="#4a2a18" stroke-width="2.6" fill="none"/><path d="M117 82h34q2 26-17 27q-19-1-17-27z" fill="#b5673a" stroke="#4a2212" stroke-width="2.4"/><path d="M116 82h36" stroke="#7a3c1c" stroke-width="5" stroke-linecap="round"/>';
    if (t === "gio_banh") return moc + '<path d="M118 92q16-28 32 0" stroke="#7a4c1c" stroke-width="3" fill="none"/><circle cx="126" cy="89" r="7.5" fill="#f0b457" stroke="#7a4514" stroke-width="1.6"/><circle cx="142" cy="89" r="7.5" fill="#f0b457" stroke="#7a4514" stroke-width="1.6"/><circle cx="134" cy="85" r="8" fill="#f7c873" stroke="#7a4514" stroke-width="1.6"/><path d="M116 92h36l-5 20h-26z" fill="#c98b3e" stroke="#5f3a12" stroke-width="2.2"/><path d="M119 99h30M121 106h26M126 92l2 20M142 92l-2 20" stroke="#7a4c1c" stroke-width="1.5"/>';
    if (t === "chuong") return moc + '<path d="M134 76c-11 0-10 16-16 25h32c-6-9-5-25-16-25z" fill="#f2c04a" stroke="#7a5010" stroke-width="2.4"/><circle cx="134" cy="105" r="4.6" fill="#b9802a" stroke="#7a5010" stroke-width="1.6"/>';
    return "";
  }
  T.cuaSVG = function (c) {
    var m = MAU[c.mau] || MAU.nau, nhon = c.dinh === "nhon", n = Number(c.them || 1), day = 158 - n * 8, i, s = "";
    var than = nhon ? "M26 " + day + "V72Q30 44 62 18Q94 44 98 72V" + day + "z" : "M26 " + day + "V62A36 36 0 0 1 98 62V" + day + "z";
    for (i = 0; i < n; i++) s += '<rect x="' + (20 - i * 6) + '" y="' + (day + i * 8) + '" width="' + (84 + i * 12) + '" height="8" rx="1.5" fill="' + (i % 2 ? "#cdb28a" : "#e3cda6") + '" stroke="#6b4a2a" stroke-width="1.6"/>';
    s += '<path d="' + than + '" fill="' + m[0] + '" stroke="#e9d3a4" stroke-width="13" stroke-linejoin="round"/><path d="' + than + '" fill="' + m[0] + '" stroke="#5a3418" stroke-width="2.6"/>';
    s += '<path d="M44 ' + (nhon ? 42 : 34) + "V" + day + "M62 " + (nhon ? 22 : 28) + "V" + day + "M80 " + (nhon ? 42 : 34) + "V" + day + '" stroke="' + m[1] + '" stroke-width="2"/><path d="M28 120H96" stroke="' + m[1] + '" stroke-width="6"/>';
    if (c.kinh === "tron") s += '<circle cx="62" cy="72" r="17" fill="#ffe08a" stroke="#5a3418" stroke-width="3.4"/><path d="M62 55v34M45 72h34" stroke="#5a3418" stroke-width="2.4"/>';
    if (c.kinh === "vuong") s += '<rect x="46" y="56" width="32" height="32" fill="#ffe08a" stroke="#5a3418" stroke-width="3.4"/><path d="M62 56v32M46 72h32" stroke="#5a3418" stroke-width="2.4"/>';
    if (c.qua) (nhon ? [[22, 130], [22, 98], [27, 66], [42, 38], [62, 17], [82, 38], [97, 66], [102, 98], [102, 130]] : [[22, 130], [22, 98], [23, 64], [38, 34], [62, 23], [86, 34], [101, 64], [102, 98], [102, 130]]).forEach(function (p) { s += quaSVG(c.qua, p[0], p[1]); });
    s += '<circle cx="86" cy="106" r="' + (c.nam ? 8 : 4.6) + '" fill="' + (c.nam === "bac" ? "#dfe6ee" : "#ffc93a") + '" stroke="' + (c.nam === "bac" ? "#55606e" : "#7a4a0c") + '" stroke-width="2.4"/>' + (c.nam ? '<circle cx="84" cy="103" r="2.4" fill="#fff"/>' : "");
    s += treoSVG(c.treo);
    // ngọn đèn cạnh cửa: sáng khi cửa còn được xét
    s += '<g class="pc-den"><circle class="pc-quang" cx="10" cy="44" r="20" fill="#ffd36a" opacity=".45"/><path d="M10 22v8" stroke="#5a3418" stroke-width="2.4"/><path class="pc-chup" d="M2 32h16l3 20H-1z" fill="#ffe27a" stroke="#5a3418" stroke-width="2.2"/><path d="M-1 54h22" stroke="#5a3418" stroke-width="3.4" stroke-linecap="round"/></g>';
    return '<svg viewBox="-12 4 172 160" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' + s + "</svg>";
  };

  T.them("phan_cua", function (ctx, m) {
    var tt = ctx.tt, noi = nguoiNoi(ctx), luoi = el("div", "pc-luoi"), o = [], khoa = false;
    ctx.san.appendChild(luoi);
    // chọn số cột để cửa to nhất trong chỗ còn lại
    var v = K.vungChoi(), cao = v.h - (window.innerHeight <= 520 ? 78 : 142), n = m.cua.length, tot = { k: 0, c: n };
    for (var c = 2; c <= n; c++) { var h = Math.ceil(n / c), k = Math.min((v.w - 24) / c / 172, (cao / h - 6) / 160); if (k > tot.k) tot = { k: k, c: c }; }
    var rong = Math.floor(Math.min(tot.k, 1.5) * 172) - 8;
    ctx.san.classList.add("kt-gon");
    luoi.style.width = (rong + 8) * tot.c + 4 + "px";
    m.cua.forEach(function (x, i) {
      var e = el("button", "pc-cua", T.cuaSVG(x.c));
      e.style.width = rong + "px"; e.style.height = Math.floor(rong * 160 / 172) + "px";
      e.setAttribute("data-i", String(i));
      e.onclick = function () { cham(i); };
      o.push(e); luoi.appendChild(e);
    });
    ctx.loi.textContent = U.t(tt.huong_dan || { vi: "Nghe câu tả. Cửa nào không giống lời tả thì chạm vào để tắt đèn. Cửa còn sáng là cửa đúng.", en: "Listen. Tap every door that does not match, and its lamp goes out. The last lit door is the right one." });
    function cau() { K.tienDo(ctx, m.nhip, m.cau.length); luoi.removeAttribute("data-soi"); if (m.nhip < m.cau.length) noi(m.cau[m.nhip]); }
    function boRung() { o.forEach(function (e) { e.classList.remove("kt-rung"); }); }
    function cham(i, giup) {
      if (khoa || m.xong) return;
      var kq = MGM.lam(m, { k: "tat", i: i });
      if (kq.bo_qua) return;
      if (!kq.dung) {
        CTP.audio.sfx("sai"); K.lac(o[i]);
        var c = m.cau[m.nhip];
        noi(tt.loi_sai || { en: "Wait. Listen again.", vi: "Khoan đã, nghe lại xem nào." }, "vui");
        khoa = true;
        K.hen(ctx, 1500, function () {
          khoa = false; noi(c);
          if (m.saiNhip === 2) { var g = MGM.buocDung(m); if (g) o[g.i].classList.add("kt-rung"); }
          if (m.saiNhip >= 3) { var h = MGM.buocDung(m); if (h) cham(h.i, true); }
        });
        return;
      }
      boRung();
      CTP.audio.sfx("cham");
      o[i].classList.add("tat");
      if (!kq.het_cau) return;
      khoa = true;
      CTP.audio.sfx("dung");
      K.tienDo(ctx, m.nhip, m.cau.length);
      K.hen(ctx, 900, function () {
        khoa = false;
        if (!m.xong) { cau(); return; }
        o.forEach(function (e, j) { if (!m.cua[j].tat) { e.classList.add("trung"); K.noTai(e); } });
        K.thang(ctx, U.t({ vi: "Đúng cánh cửa này rồi!", en: "This is the right door!" }), m.cau.map(function (x) { return x.en; }).slice(0, 2).join(" "));
      });
    }
    ctx.giup = function () { var h = MGM.buocDung(m); if (h) cham(h.i, true); };
    cau();
  }, { vi: "Đúng nhà nào?", en: "Which door is it?" });

  // ---------- Cân Gia Vị ----------
  // hinh: "gung" (củ gừng), "tieu" (hạt tiêu): vẽ bằng SVG vì bộ emoji không có
  var GIA_VI = {
    gung: '<svg viewBox="0 0 60 44" width="1.3em" height="1em"><path d="M8 30q-6-10 5-13 4-12 13-5 6-12 15-3 2 5-1 9 12-3 14 6 0 9-11 8-5 9-15 5-13 4-20-7z" fill="#dca75c" stroke="#6b4218" stroke-width="3" stroke-linejoin="round"/><path d="M18 18q4 4 3 9M33 15q-1 6 3 10M14 27l5 2M41 25l5 1" stroke="#96642a" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>',
    tieu: '<svg viewBox="0 0 60 44" width="1.3em" height="1em">' + [[14, 34], [26, 36], [38, 36], [49, 33], [20, 24], [32, 25], [43, 24], [27, 14], [37, 14]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6.6" fill="#4b3a34" stroke="#1d1310" stroke-width="2"/><path d="M' + (p[0] - 3) + " " + (p[1] - 1) + 'q3-4 6 0" stroke="#8d766a" stroke-width="1.6" fill="none"/>'; }).join("") + "</svg>"
  };
  T.them("can_hang", function (ctx, m) {
    var tt = ctx.tt, noi = nguoiNoi(ctx), khoa = false, cham = false;
    var can = el("div", "cg-can"), ke = el("div", "cg-ke");
    can.innerHTML = '<div class="cg-tru"></div><div class="cg-don"></div><div class="cg-dia cg-trai"><div class="cg-day"></div><div class="cg-mon"></div></div><div class="cg-dia cg-phai" data-tha="cg:phai"><div class="cg-day"></div><div class="cg-mon"></div></div>';
    ctx.san.appendChild(can); ctx.san.appendChild(ke);
    ctx.san.classList.add("kt-gon");
    var don = can.querySelector(".cg-don"), dT = can.querySelector(".cg-trai"), dP = can.querySelector(".cg-phai");
    var NANG = { en: "The left side is heavier.", vi: "Bên trái nặng hơn." }, NHE = { en: "The left side is lighter.", vi: "Bên trái nhẹ hơn." }, BANG = { en: "Now they are equal!", vi: "Giờ thì hai bên bằng nhau rồi!" };
    function chamTron(n) { var s = ""; for (var i = 0; i < n; i++) s += "<i></i>"; return '<div class="cg-cham">' + s + "</div>"; }
    function mon(x) {
      var h = x.vat && CTP.hinhVat(ctx.data, x.vat) || GIA_VI[x.hinh] || (x.icon ? CTP.hinhGoiY(x.icon) : "");
      return '<div class="cg-tui' + (x.vat ? " la-vat" : "") + '">' + (h ? '<div class="cg-hinh emoji">' + h + "</div>" : "") + '<div class="cg-so">' + (x.an ? "?" : esc(MGM.chuSo(x.so).toUpperCase())) + "</div>" + (cham && !x.an ? chamTron(x.so) : "") + "</div>";
    }
    function nghieng() {
      var c = canNang(), d = c.phai - c.trai, t = d === 0 ? 0 : (d > 0 ? 1 : -1) * Math.min(1, 0.35 + Math.abs(d) / 12), dy = t * (window.innerHeight <= 520 ? 12 : 26);
      don.style.transform = "rotate(" + (Math.atan(dy / (can.clientWidth * 0.31)) * 57.3).toFixed(2) + "deg)";
      dT.style.transform = "translateY(" + (-dy) + "px)"; dP.style.transform = "translateY(" + dy + "px)";
    }
    function canNang() { var s = 0, p = 0; m.trai.forEach(function (x) { s += x.so; }); m.phai.concat(m.tui.filter(function (t) { return t.dat; })).forEach(function (x) { p += x.so; }); return { trai: s, phai: p }; }
    function tui(i) {
      var t = m.tui[i], e = el("div", "cg-tui keo-duoc", '<div class="cg-so">' + esc(MGM.chuSo(t.so).toUpperCase()) + "</div>" + (cham ? chamTron(t.so) : ""));
      e.setAttribute("data-i", String(i));
      U.keo(e, { ghost: '<div class="cg-tui"><div class="cg-so">' + esc(MGM.chuSo(t.so).toUpperCase()) + "</div></div>",
        khiCham: function () { lam({ k: t.dat ? "lay" : "dat", i: i }); },
        khiTha: function (d) { var s = d ? d.getAttribute("data-tha") : ""; if (!t.dat && s === "cg:phai") lam({ k: "dat", i: i }); else if (t.dat && s !== "cg:phai") lam({ k: "lay", i: i }); } });
      return e;
    }
    function ve() {
      var i;
      K.tienDo(ctx, m.nhip + (m.cho ? 1 : 0), m.ds.length);
      dT.querySelector(".cg-mon").innerHTML = m.trai.map(mon).join("");
      var p = dP.querySelector(".cg-mon"); p.innerHTML = m.phai.map(mon).join("");
      ke.innerHTML = "";
      if (m.doan) m.doan.forEach(function (so) {
        var b = el("button", "nut cg-doan", esc(MGM.chuSo(so).toUpperCase())); b.setAttribute("data-so", String(so));
        b.onclick = function () { lam({ k: "doan", so: so }); };
        ke.appendChild(b);
      });
      else for (i = 0; i < m.tui.length; i++) (m.tui[i].dat ? p : ke).appendChild(tui(i));
      can.classList.toggle("cg-bang", !!(m.cho || m.xong));
      nghieng();
      ctx.loi.textContent = m.doan ? U.t({ vi: "Hai đĩa đang bằng nhau. Món có dấu hỏi nặng bao nhiêu? Chạm vào số đúng.", en: "The two sides are equal. How heavy is the thing with the question mark? Tap the number." })
        : U.t(tt.huong_dan || { vi: "Đặt túi lên đĩa bên phải cho tới khi hai bên nặng bằng nhau. Số trên túi là cân nặng.", en: "Put bags on the right side until both sides are equal. The number on a bag is its weight." });
    }
    function rung() {
      var h = MGM.buocDung(m), e = h && (h.k === "doan" ? ke.querySelector('[data-so="' + h.so + '"]') : can.parentNode.querySelector('.keo-duoc[data-i="' + h.i + '"]'));
      if (e) e.classList.add("kt-rung");
    }
    function giup() { var h = MGM.buocDung(m); if (h) lam(h); }
    function lam(hd) {
      if (khoa || m.xong) return;
      var kq = MGM.lam(m, hd);
      if (kq.bo_qua) return;
      if (hd.k === "dat") CTP.audio.doc(MGM.chuSo(m.tui[hd.i].so));
      CTP.audio.sfx(kq.dung === false ? "sai" : hd.k === "lay" ? "cham" : "dat");
      if (kq.dung === false) cham = true;                    // sai lần đầu: thêm chấm tròn để đếm
      ve();
      if (kq.doan) {
        noi(kq.dung ? tt.doan_dung || { en: "Yes! Now weigh it alone.", vi: "Đúng rồi! Giờ cân riêng nó nhé." } : { en: "Count again. Both sides are equal.", vi: "Cháu đếm lại nhé. Hai bên đang bằng nhau mà." }, kq.dung ? "" : "vui");
      } else if (kq.bang) {
        khoa = true;
        K.hen(ctx, 500, function () { noi(BANG); CTP.audio.sfx("dung"); K.noTai(can); });
        K.hen(ctx, 2300, function () { khoa = false; if (m.xong) { K.thang(ctx, "", tt.doc || BANG.en); return; } MGM.lam(m, { k: "tiep" }); ve(); moLuot(); });
        return;
      } else K.hen(ctx, hd.k === "dat" ? 600 : 100, function () { if (!khoa) noi(kq.nang === "phai" ? NHE : NANG, "", false); });
      if (kq.dung === false && m.saiNhip === 2) rung();
      if (kq.dung === false && m.saiNhip >= 3) { khoa = true; K.hen(ctx, 1500, function () { khoa = false; giup(); }); }
    }
    function moLuot() { noi(m.doan ? { en: "How heavy is this one?", vi: "Món này nặng bao nhiêu nhỉ?" } : m.phai.length ? NANG : tt.mo_luot || { en: "Can you make them equal?", vi: "Cháu làm cho hai bên bằng nhau được không?" }); }
    ctx.giup = giup;
    ve(); moLuot();
    K.hen(ctx, 60, nghieng);
  }, { vi: "Cân cho thăng bằng!", en: "Make it balance!" });
})();
