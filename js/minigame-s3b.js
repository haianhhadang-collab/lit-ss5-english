// English & Adventures 3 · minigame-s3b.js
// Minigame của chương 4–6: Vại Nhuộm (vai_nhuom), Chốt Bay (chot_bay), Gạch Hoa Soi Gương (gach_hoa).
// Nạp SAU minigame-s3.js. Trong node, minigame-s3.js tự gọi tệp này. Luật chung như minigame-s3.js.

// ==================== Phần 1: mô hình ====================
(function (cai) {
  if (typeof module !== "undefined" && module.exports) module.exports = cai;
  else cai(window.CTP.minigame);
})(function (M) {
  "use strict";
  var T = M.tien, theoBac = T.theoBac, BAC = ["de", "vua", "kho"];

  // ---------- D. vai_nhuom (Vại Nhuộm) ----------
  // { kieu: "vai_nhuom", nguoi: "<mã người giữ vại>",
  //   don: { de: [ {en, vi, nguoi: "<mã khách>" (tùy), dap: ["yellow","blue"], vai: ["yellow","blue"]} ], vua: […], kho: […] } }
  //   dap: thứ tự vại đúng (màu sáng trước, màu sẫm sau; vại sau lặp lại hai lần là màu đậm). vai: các vại bày ra, theo thứ tự trái sang phải.
  var BAC_MAU = { yellow: 0, red: 1, blue: 2 };
  var PHA = { "yellow+red": "orange", "yellow+blue": "green", "red+blue": "purple" };
  // Màu vải sau các lần nhúng: { mau, dam }. Nhúng màu sẫm rồi mới tới màu sáng, hoặc đủ cả ba màu, thì ra nâu.
  M.mauVai = function (ds) {
    var khac = [], i;
    for (i = 0; i < ds.length; i++) {
      if (i && BAC_MAU[ds[i]] < BAC_MAU[ds[i - 1]]) return { mau: "brown", dam: false };
      if (khac.indexOf(ds[i]) < 0) khac.push(ds[i]);
    }
    if (!khac.length) return { mau: "white", dam: false };
    if (khac.length === 1) return { mau: khac[0], dam: false };
    if (khac.length > 2) return { mau: "brown", dam: false };
    return { mau: PHA[khac.join("+")], dam: ds.length > 2 && ds[ds.length - 1] === ds[ds.length - 2] };
  };
  M.them("vai_nhuom", {
    tao: function (data, tt, bac) { return { ds: theoBac(tt.don, bac), nhip: 0, sai: 0, saiNhip: 0, xong: false, nhung: [], bac: bac }; },
    // hd: {k:"nhung", v:"yellow"}. Đủ số lần nhúng của đơn thì chấm; sai thì lấy tấm vải trắng khác.
    lam: function (m, hd) {
      var d = m.ds[m.nhip];
      if (m.xong || hd.k !== "nhung" || d.vai.indexOf(hd.v) < 0) return { bo_qua: true };
      m.nhung.push(hd.v);
      var kq = { mau: M.mauVai(m.nhung), nhung: m.nhung.slice() };
      if (m.nhung.length < d.dap.length) return kq;
      kq.dung = m.nhung.join() === d.dap.join();
      m.nhung = [];
      if (kq.dung) { m.nhip++; m.saiNhip = 0; m.xong = m.nhip >= m.ds.length; } else { m.sai++; m.saiNhip++; }
      return kq;
    },
    dung: function (m) { return m.xong ? null : { k: "nhung", v: m.ds[m.nhip].dap[m.nhung.length] }; },
    bua: function (m, r) { var v = m.ds[m.nhip].vai; return { k: "nhung", v: v[Math.floor(r() * v.length)] }; },
    kiem: function (data, tt) {
      var l = [];
      if (!tt.don) return ["cần don: {de, vua, kho}"];
      BAC.forEach(function (b) {
        var ds = theoBac(tt.don, b) || [];
        if (!ds.length) l.push("bậc " + b + " chưa có đơn nào");
        ds.forEach(function (d, i) {
          var ten = "bậc " + b + " đơn " + (i + 1), q = M.mauVai(d.dap || []);
          if (!d.en || !d.vi) l.push(ten + " thiếu en hoặc vi");
          if (!d.dap || d.dap.length < 2 || q.mau === "brown" || !M.TEN_MAU[q.mau]) l.push(ten + ": dap không ra màu pha nào");
          (d.dap || []).forEach(function (v) { if ((d.vai || []).indexOf(v) < 0) l.push(ten + ": vại " + v + " không được bày ra"); });
        });
      });
      return l;
    }
  });
  M.TEN_MAU = { yellow: "vàng", red: "đỏ", blue: "xanh lam", orange: "cam", green: "xanh lá", purple: "tím", brown: "nâu", white: "trắng" };
  // Công thức đọc to sau mỗi đơn: "First yellow, then blue. It's green!"
  M.congThucVai = function (dap) {
    var q = M.mauVai(dap), t = M.TEN_MAU;
    return { en: "First " + dap[0] + ", then " + dap[1] + (dap.length > 2 ? ", and " + dap[2] + " again" : "") + ". It's " + (q.dam ? "dark " : "") + q.mau + "!",
      vi: t[dap[0]].charAt(0).toUpperCase() + t[dap[0]].slice(1) + " trước, " + t[dap[1]] + " sau" + (dap.length > 2 ? ", rồi " + t[dap[2]] + " lần nữa" : "") + ". Ra màu " + t[q.mau] + (q.dam ? " đậm" : "") + "!" };
  };

  // ---------- E1. chot_bay (Chốt Bay) ----------
  // { kieu: "chot_bay", nguoi: "<mã người gọi lệnh>", ngua: "<mã nhân vật bay>", goi_dau: true (tùy: lệnh đầu có sẵn chấm gợi ý),
  //   lenh: { de: [ {en, vi, chot: "len"|"xuong"|"giua", vat: "tuong"|"cau"|"cong"|"bach"|"dieu"|"dai_bang"|"vong_may"|"song"|"canh_cay"|"thap"|"doi"} ], … } }
  var CHOT = ["len", "giua", "xuong"];
  M.them("chot_bay", {
    tao: function (data, tt, bac) { return { ds: theoBac(tt.lenh, bac), nhip: 0, sai: 0, saiNhip: 0, xong: false, mui_ten: bac === "de", chi_nghe: bac === "kho" }; },
    lam: function (m, hd) {
      if (m.xong || hd.k !== "chot" || CHOT.indexOf(hd.h) < 0) return { bo_qua: true };
      if (hd.h !== m.ds[m.nhip].chot) { m.sai++; m.saiNhip++; return { dung: false }; }
      m.nhip++; m.saiNhip = 0; m.xong = m.nhip >= m.ds.length;
      return { dung: true };
    },
    dung: function (m) { return m.xong ? null : { k: "chot", h: m.ds[m.nhip].chot }; },
    bua: function (m, r) { return { k: "chot", h: CHOT[Math.floor(r() * 3)] }; },
    kiem: function (data, tt) {
      var l = [];
      if (!tt.lenh) return ["cần lenh: {de, vua, kho}"];
      BAC.forEach(function (b) {
        var ds = theoBac(tt.lenh, b) || [];
        if (!ds.length) l.push("bậc " + b + " chưa có lệnh nào");
        ds.forEach(function (d, i) { if (!d.en || !d.vi || CHOT.indexOf(d.chot) < 0) l.push("bậc " + b + " lệnh " + (i + 1) + " thiếu en, vi hoặc chot sai"); });
      });
      return l;
    }
  });

  // ---------- F1. gach_hoa (Gạch Hoa Soi Gương) ----------
  // { kieu: "gach_hoa", nguoi: "<mã>", muc: { de: { luoi: [ ["tron:blue","chim:phai","chim:trai*","tron:blue*"], … ], lua: ["nen"], truc: 1 }, … } }
  //   viên gạch: "<hình>:<màu hoặc hướng>"; dấu * ở cuối là ô bé phải đặt. Hình: tron, vuong, sao (kèm màu); chim, la (kèm hướng trai, phai, len, xuong); nen (gạch trơn).
  //   lua: viên đánh lừa thêm vào khay. truc: 1 (gương dọc) hoặc 2 (gương dọc và ngang).
  function tachGach(s) { s = String(s); var dat = s.slice(-1) === "*", p = (dat ? s.slice(0, -1) : s).split(":"); return { ma: dat ? s.slice(0, -1) : s, hinh: p[0], kieu: p[1] || "", dat: dat }; }
  var HUONG = { trai: ["left", "trái"], phai: ["right", "phải"], len: ["up", "lên"], xuong: ["down", "xuống"] };
  var MAU_GACH = { blue: "xanh lam", red: "đỏ", golden: "vàng kim", silver: "bạc", pink: "hồng", scarlet: "đỏ tươi", turquoise: "xanh ngọc" };
  M.tachGach = tachGach;
  M.tenGach = function (ma) {
    var g = tachGach(ma), h = HUONG[g.kieu];
    if (g.hinh === "nen") return { en: "plain tile", vi: "gạch trơn" };
    if (g.hinh === "chim") return { en: "bird looking " + h[0], vi: "con chim nhìn sang " + h[1] };
    if (g.hinh === "la") return { en: "leaf pointing " + h[0], vi: "chiếc lá chỉ " + (g.kieu === "trai" || g.kieu === "phai" ? "sang " : "") + h[1] };
    return { en: g.kieu + " " + { tron: "circle", vuong: "square", sao: "star" }[g.hinh], vi: { tron: "hình tròn", vuong: "hình vuông", sao: "ngôi sao" }[g.hinh] + " " + MAU_GACH[g.kieu] };
  };
  // ô soi gương với (h, c): qua trục dọc; lưới hai trục mà ô ấy cũng trống thì qua trục ngang
  M.oGuong = function (m, h, c) {
    var C = m.o[0].length, a = { h: h, c: C - 1 - c };
    if (!m.o[a.h][a.c].can) return a;
    return { h: m.o.length - 1 - h, c: c };
  };
  var DAO = { trai: "phai", phai: "trai" }, DAO_N = { len: "xuong", xuong: "len" };
  function soi(ma, ngang) { var g = tachGach(ma), k = (ngang ? DAO_N : DAO)[g.kieu]; return k && (g.hinh === "chim" ? !ngang : true) ? g.hinh + ":" + k : g.ma; }
  M.them("gach_hoa", {
    tao: function (data, tt, bac, r) {
      var d = theoBac(tt.muc, bac), khay = [];
      var m = { nhip: 0, sai: 0, saiNhip: 0, xong: false, truc: d.truc || 1, tong: 0 };
      m.o = d.luoi.map(function (h) { return h.map(function (s) { var g = tachGach(s); if (g.dat) { khay.push(g.ma); m.tong++; } return { ma: g.ma, can: g.dat, co: !g.dat }; }); });
      m.khay = T.tron(khay.concat(d.lua || []).map(function (ma) { return { ma: ma, dat: false }; }), r);
      return m;
    },
    // hd: {k:"dat", i: thẻ trong khay, h: hàng, c: cột}
    lam: function (m, hd) {
      var t = m.khay[hd.i], o = m.o[hd.h] && m.o[hd.h][hd.c];
      if (m.xong || hd.k !== "dat" || !t || t.dat || !o || o.co) return { bo_qua: true };
      if (t.ma !== o.ma) { m.sai++; m.saiNhip++; return { dung: false }; }
      t.dat = o.co = true; m.nhip++; m.saiNhip = 0; m.xong = m.nhip >= m.tong;
      return { dung: true, ma: t.ma };
    },
    dung: function (m) {
      for (var h = 0; h < m.o.length; h++) for (var c = 0; c < m.o[h].length; c++) if (!m.o[h][c].co)
        for (var i = 0; i < m.khay.length; i++) if (!m.khay[i].dat && m.khay[i].ma === m.o[h][c].ma) return { k: "dat", i: i, h: h, c: c };
      return null;
    },
    bua: function (m, r) {
      var tr = []; m.o.forEach(function (H, h) { H.forEach(function (o, c) { if (!o.co) tr.push([h, c]); }); });
      var x = tr[Math.floor(r() * tr.length)] || [0, 0];
      return { k: "dat", i: Math.floor(r() * m.khay.length), h: x[0], c: x[1] };
    },
    kiem: function (data, tt) {
      var l = [];
      if (!tt.muc) return ["cần muc: {de, vua, kho}"];
      BAC.forEach(function (b) {
        var d = theoBac(tt.muc, b), n = 0;
        if (!d || !d.luoi || !d.luoi.length) { l.push("bậc " + b + " thiếu luoi"); return; }
        var C = d.luoi[0].length, R = d.luoi.length;
        d.luoi.forEach(function (H, h) {
          if (H.length !== C) l.push("bậc " + b + " hàng " + (h + 1) + " lệch số cột");
          H.forEach(function (s, c) {
            var g = tachGach(s), cho = "bậc " + b + " ô " + (h + 1) + "," + (c + 1);
            if (g.dat) n++;
            if (["tron", "vuong", "sao", "chim", "la", "nen"].indexOf(g.hinh) < 0 || (g.hinh !== "nen" && !HUONG[g.kieu] && !MAU_GACH[g.kieu])) { l.push(cho + ": không hiểu viên " + s); return; }
            if (tachGach(H[C - 1 - c]).ma !== soi(s)) l.push(cho + ": không đối xứng qua gương dọc");
            if (d.truc === 2 && tachGach(d.luoi[R - 1 - h][c]).ma !== soi(s, true)) l.push(cho + ": không đối xứng qua gương ngang");
          });
        });
        if (!n) l.push("bậc " + b + " không có ô nào phải đặt");
      });
      return l;
    }
  });
});

// ==================== Phần 2: giao diện ====================
(function () {
  "use strict";
  if (typeof CTP === "undefined" || typeof document === "undefined" || !CTP.thuThach) return;
  var T = CTP.thuThach, K = T.do_nghe, MGM = CTP.minigame, U = CTP.ui, el = CTP.el, esc = CTP.esc;
  function thap() { return window.innerHeight <= 520; }

  // ---------- Vại Nhuộm ----------
  var SON = { white: "#f6efe0", yellow: "#f3c73a", red: "#cf3a3f", blue: "#2f62b8", orange: "#ee8a2e", green: "#4da354", purple: "#8050a8", brown: "#80583a" };
  var SON_DAM = { orange: "#c2571a", green: "#22683a", purple: "#4a2a78" };
  function sonVai(q) { return q.dam ? SON_DAM[q.mau] || SON[q.mau] : SON[q.mau]; }
  function vaiSVG(mau) {            // tấm vải vắt trên sào tre
    return '<svg viewBox="0 0 200 120" aria-hidden="true"><path d="M6 14h188" stroke="#7d4c18" stroke-width="9" stroke-linecap="round"/><path d="M6 11h188" stroke="#d8a24a" stroke-width="3" stroke-linecap="round"/>' +
      '<path class="vn-mau" d="M34 12h132v84q-12 12-24 2-11-9-22 2-11 11-22 0-11-10-22 1-12 11-22-1-10-8-20-2z" fill="' + mau + '" stroke="#3d1020" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M60 20v66M92 20v72M126 20v66" stroke="#3d1020" stroke-opacity=".22" stroke-width="4" stroke-linecap="round"/><path d="M42 30h116" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/></svg>';
  }
  function vaiNuocSVG(v) {          // vại đất đầy nước nhuộm
    var m = SON[v];
    return '<svg viewBox="0 0 130 120" aria-hidden="true"><path d="M18 30Q2 62 24 108q41 12 82 0 22-46 6-78z" fill="#b8713f" stroke="#4a2212" stroke-width="3.5"/><path d="M16 58q49 14 98 0" stroke="#e9b878" stroke-width="5" fill="none" stroke-dasharray="12 7"/>' +
      '<path d="M30 46Q22 70 34 98" stroke="#e0a068" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/><ellipse cx="65" cy="28" rx="52" ry="15" fill="#8a4a24" stroke="#4a2212" stroke-width="3.5"/><ellipse cx="65" cy="30" rx="43" ry="10" fill="' + m + '"/>' +
      '<path d="M34 28q14-6 28-2M72 34q12 3 22-2" stroke="#fff" stroke-opacity=".6" stroke-width="2.6" fill="none" stroke-linecap="round"/><g class="vn-bot" fill="' + m + '" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"><circle cx="44" cy="20" r="7"/><circle cx="66" cy="14" r="9"/><circle cx="87" cy="20" r="6"/></g></svg>';
  }
  T.them("vai_nhuom", function (ctx, m) {
    var tt = ctx.tt, noi = T.nguoiNoi(ctx), khoa = false, nau = tt.nau_tu || 36;
    ctx.san.classList.add("kt-gon");
    var ban = el("div", "vn-ban"), vai = el("div", "vn-vai"), cho = el("div", "vn-o"), luat = el("div", "vn-luat"), hang = el("div", "vn-hang");
    vai.appendChild(el("div", "vn-tam", vaiSVG(SON.white)));
    ban.appendChild(vai); ban.appendChild(cho);
    ctx.san.appendChild(ban); ctx.san.appendChild(hang); ctx.san.appendChild(luat);
    ctx.loi.textContent = U.t(tt.huong_dan || { vi: "Khách muốn màu này. Nhúng vải vào vại nào trước, vại nào sau để ra đúng màu?", en: "The customer wants this color. Which pot comes first, and which comes next?" });
    luat.textContent = U.t({ vi: "Luật của phường thợ: màu sáng nhúng trước, màu sẫm nhúng sau." + (m.bac === "kho" ? " Màu nhạt thì nhúng vại sau một lần, màu đậm thì nhúng vại sau hai lần." : ""),
      en: "The dyers' rule: light colors first, dark colors next." + (m.bac === "kho" ? " For a light color, dip once in the second pot. For a dark color, dip twice." : "") });
    function to(q) { var p = vai.querySelector(".vn-mau"); if (p) p.setAttribute("fill", sonVai(q)); }
    function veO(ds) {
      var d = m.ds[m.nhip]; if (!d) return;
      cho.innerHTML = d.dap.map(function (x, i) { return '<i' + (ds[i] ? ' class="co" style="background:' + SON[ds[i]] + '"' : "") + ">" + (ds[i] ? "" : i + 1) + "</i>"; }).join("<b>→</b>");
    }
    function don() {
      var d = m.ds[m.nhip];
      K.tienDo(ctx, m.nhip, m.ds.length); to({ mau: "white" }); veO([]);
      hang.innerHTML = "";
      d.vai.forEach(function (v) {
        var b = el("button", "vn-vai-nuoc", vaiNuocSVG(v) + '<div class="vn-ten">' + esc(v) + (CTP.coViet() ? "<span>" + esc(MGM.TEN_MAU[v]) + "</span>" : "") + "</div>");
        b.setAttribute("data-v", v); b.setAttribute("data-tha", "vn:" + v);
        b.onclick = function () { nhung(v); };
        hang.appendChild(b);
      });
      noi(d);
    }
    U.keo(vai, { ghost: '<div class="vn-bay">' + vaiSVG("#fff6e0") + "</div>", khiCham: function () { noi(m.ds[m.nhip] || m.ds[0]); },
      khiTha: function (x) { var s = x ? x.getAttribute("data-tha") : ""; if (s && s.indexOf("vn:") === 0) nhung(s.slice(3)); } });
    function nut(v) { return hang.querySelector('[data-v="' + v + '"]'); }
    function nhung(v) {
      if (khoa || m.xong) return;
      var d = m.ds[m.nhip], kq = MGM.lam(m, { k: "nhung", v: v }), b = nut(v);
      if (kq.bo_qua) return;
      khoa = true;
      CTP.audio.sfxHoac("nuoc", "dat"); CTP.audio.doc(v);
      if (b) { b.classList.remove("kt-rung"); b.classList.add("vn-nhung"); }
      vai.classList.add("vn-xuong");
      K.hen(ctx, 420, function () { to(kq.mau); veO2(d, kq.nhung); });
      K.hen(ctx, 820, function () {
        vai.classList.remove("vn-xuong"); if (b) b.classList.remove("vn-nhung");
        if (kq.dung === undefined) { khoa = false; return; }
        if (kq.dung) {
          var c = MGM.congThucVai(d.dap);
          CTP.audio.sfx("dung"); K.noTai(vai); noi(c);
          K.tienDo(ctx, m.nhip, m.ds.length);
          K.hen(ctx, 3000, function () { khoa = false; if (m.xong) K.thang(ctx, "", tt.doc || c.en); else don(); });
          return;
        }
        CTP.audio.sfx("sai"); K.lac(vai);
        var can = MGM.mauVai(d.dap), t = MGM.TEN_MAU;
        if (kq.mau.mau === "brown") { noi({ en: "Brown Number " + nau + "! Next time, light colors first.", vi: "Nâu số " + nau + "! Lần sau nhúng màu sáng trước nhé." }, "vui"); nau++; }
        else if (kq.mau.mau === can.mau) noi({ en: "That's " + (kq.mau.dam ? "too dark" : "too light") + ". Try again!", vi: "Thế này thì " + (kq.mau.dam ? "đậm" : "nhạt") + " quá. Nhúng lại nhé!" }, "vui");
        else noi({ en: "That's " + kq.mau.mau + ". I wanted " + can.mau + ".", vi: "Đây là màu " + t[kq.mau.mau] + ". Tôi muốn màu " + t[can.mau] + " cơ." }, "vui");
        K.hen(ctx, 2600, function () {
          khoa = false; to({ mau: "white" }); veO([]); noi(d);
          if (m.saiNhip >= 2) { var g = nut(d.dap[0]); if (g) g.classList.add("vn-soi"); }
          if (m.saiNhip >= 3) K.hen(ctx, 700, function () { nhung(d.dap[0]); });
        });
      });
    }
    function veO2(d, ds) { cho.innerHTML = d.dap.map(function (x, i) { return '<i' + (ds[i] ? ' class="co" style="background:' + SON[ds[i]] + '"' : "") + ">" + (ds[i] ? "" : i + 1) + "</i>"; }).join("<b>→</b>"); }
    ctx.giup = function () { var h = MGM.buocDung(m); if (h) nhung(h.v); };
    don();
  }, { vi: "Nhuộm đúng màu khách đặt!", en: "Dye it the right color!" });

  // ---------- Chốt Bay ----------
  // Chướng ngại vẽ trong khung 220 × 300 (đáy là mặt đất), chừa khoảng trống đúng phía phải bay.
  var G = 'stroke="#3d2412" stroke-width="3.5" stroke-linejoin="round"';
  var VAT = {
    tuong: '<path d="M20 300V168h18v-16h22v16h20v-16h22v16h20v-16h22v16h20v-16h22v16h14v132z" fill="#d8a766" ' + G + '/><path d="M24 200h176M24 232h176M24 264h176M60 168v32M120 168v32M170 168v32M90 200v32M150 200v32M50 232v32M120 232v32M180 232v32" stroke="#a87438" stroke-width="3"/>',
    cau: '<path d="M0 92h220v42H0z" fill="#c99358" ' + G + '/><path d="M0 134h34v166H0zM186 134h34v166h-34z" fill="#b57d44" ' + G + '/><path d="M34 182q0-48 76-48t76 48v-48H34z" fill="#b57d44" ' + G + '/><path d="M0 78h220v14H0z" fill="#e6bd80" ' + G + '/>',
    cau_thap: '<path d="M0 300v-96q110-50 220 0v96h-46v-34q-64-44-128 0v34z" fill="#c99358" ' + G + '/><path d="M0 204q110-50 220 0" stroke="#e6bd80" stroke-width="12" fill="none"/><path d="M60 300q14-14 28 0t28 0 28 0" stroke="#3f8fc4" stroke-width="7" fill="none"/>',
    cong: '<path d="M14 300V60Q14 8 110 8t96 52v240h-44V128q0-44-52-44t-52 44v172z" fill="#3aa39c" ' + G + '/><path d="M58 128q0-44 52-44t52 44" stroke="#ffe09a" stroke-width="7" fill="none"/><path d="M36 78v200M184 78v200" stroke="#ffe09a" stroke-width="7" stroke-dasharray="4 16" stroke-linecap="round"/><path d="M58 226v74h104v-74q-52 14-104 0z" fill="#d8a766" ' + G + "/>",
    bach: [34, 88, 142, 190].map(function (x, i) { var t = 146 + (i % 2) * 18; return '<path d="M' + x + " " + t + "q30 70 20 130h-40q-10-60 20-130z" + '" fill="' + (i % 2 ? "#2f6b4a" : "#3c8058") + '" ' + G + '/><path d="M' + x + ' 276v24" stroke="#5a3418" stroke-width="8"/>'; }).join(""),
    dieu: '<path d="M110 20l52 62-52 84-52-84z" fill="#d8433f" ' + G + '/><path d="M110 20v146M58 82h104" stroke="#ffe09a" stroke-width="5"/><path d="M110 166q-26 14 0 26t0 24" stroke="#3d2412" stroke-width="3" fill="none"/><path d="M98 190l-16-9v18zM122 206l16-9v18z" fill="#e8a93a" ' + G + "/>",
    dai_bang: '<path d="M110 74q-44-44-104-34 34 10 44 28-18 0-28 8 40 22 78 24l-8 26 18-10 18 10-8-26q38-2 78-24-10-8-28-8 10-18 44-28-60-10-104 34z" fill="#8a5a2c" ' + G + '/><circle cx="110" cy="70" r="15" fill="#f4e3bf" ' + G + '/><path d="M106 74h10l-5 12z" fill="#e8a93a" ' + G + '/><circle cx="105" cy="68" r="2.6"/><circle cx="116" cy="68" r="2.6"/>',
    vong_may: '<path fill-rule="evenodd" d="M110 34c40-16 84 8 82 46 30 22 26 76-4 92-6 40-50 56-80 38-34 16-76-6-78-42-30-20-28-70 4-90 0-34 42-58 76-44zM110 84a56 56 0 1 0 .1 0z" fill="#eef3ff" stroke="#8fa3d8" stroke-width="4"/>',
    song: '<path d="M0 238q30-16 55 0t55 0 55 0 55 0v62H0z" fill="#3f8fc4" stroke="#1f5a8a" stroke-width="3.5"/><path d="M10 264q20-10 40 0t40 0M110 280q20-10 40 0t40 0" stroke="#cfe9ff" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M64 222h84l-16 22H80z" fill="#a8602c" ' + G + '/><path d="M106 222v-66q40 24 44 58z" fill="#f4e3bf" ' + G + "/>",
    canh_cay: '<path d="M220 178q-90-26-196 10" stroke="#5a3418" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M120 168q-20 40-12 74" stroke="#5a3418" stroke-width="9" fill="none" stroke-linecap="round"/>' + [[30, 190], [64, 206], [98, 236], [128, 222], [150, 198], [186, 206], [84, 176]].map(function (p) { return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="24" ry="16" fill="#4f9a4a" ' + G + "/>"; }).join(""),
    thap: '<path d="M60 130V52q50-46 100 0v78z" fill="#e0b070" ' + G + '/><path d="M50 52q60-74 120 0z" fill="#1f8f8c" ' + G + '/><path d="M96 130V92q14-20 28 0v38z" fill="#4a1228"/><path d="M0 130h220v34H0z" fill="#c99358" ' + G + '/><path d="M0 164h30v136H0zM190 164h30v136h-30z" fill="#b57d44" ' + G + '/><path d="M30 206q0-42 80-42t80 42v-42H30z" fill="#b57d44" ' + G + "/>",
    doi: '<path d="M0 300V238q50-84 110-84t110 84v62z" fill="#6f9a58" ' + G + '/><path d="M60 226q16-16 32 0M122 206q16-16 32 0M96 262q16-16 32 0" stroke="#3f6a38" stroke-width="5" fill="none" stroke-linecap="round"/>'
  };
  var CAO = { len: 14, giua: 44, xuong: 72 };      // % chiều cao trời, chỗ con ngựa bay tới
  T.them("chot_bay", function (ctx, m) {
    var tt = ctx.tt, noi = T.nguoiNoi(ctx), khoa = true, vuaKeo = 0, ngua = (ctx.data.nhan_vat || {})[tt.ngua || "nhap"] || {};
    ctx.san.classList.add("kt-gon");
    var khung = el("div", "cb-khung"), troi = el("div", "cb-troi"), v = K.vungChoi();
    var can = el("div", "cb-can", '<div class="cb-ranh"></div><div class="cb-chot"></div>');
    troi.style.height = Math.max(120, Math.min(330, v.h - (thap() ? 76 : 124))) + "px"; can.style.height = troi.style.height;
    troi.innerHTML = '<div class="cb-may m1"></div><div class="cb-may m2"></div><div class="cb-may m3"></div><div class="cb-dat"></div><div class="cb-vat"></div>' +
      ["len", "giua", "xuong"].map(function (h) { return '<div class="cb-dich" data-h="' + h + '" style="top:' + CAO[h] + '%"></div>'; }).join("") +
      '<div class="cb-ngua">' + (ngua.tranh ? '<img src="img/nv/' + esc(ngua.tranh) + '.png" alt="" draggable="false">' : '<span class="emoji">🐎</span>') + "</div>";
    [["len", "▲"], ["giua", "●"], ["xuong", "▼"]].forEach(function (x) {
      var b = el("button", "cb-nac", x[1]); b.setAttribute("data-h", x[0]); b.setAttribute("data-tha", "cb:" + x[0]);
      b.onclick = function () { if (Date.now() - vuaKeo > 300) day(x[0]); };
      can.appendChild(b);
    });
    khung.appendChild(troi); khung.appendChild(can); ctx.san.appendChild(khung);
    var con = troi.querySelector(".cb-ngua"), vat = troi.querySelector(".cb-vat"), chot = can.querySelector(".cb-chot");
    U.keo(chot, { ghost: '<div class="cb-chot bay"></div>', khiCham: function () { day("giua"); },
      khiTha: function (d) { var s = d ? d.getAttribute("data-tha") : ""; vuaKeo = Date.now(); if (s && s.indexOf("cb:") === 0) day(s.slice(3)); } });
    ctx.loi.textContent = U.t(tt.huong_dan || { vi: "Nghe lệnh rồi đẩy chốt. Muốn bay lên hay qua trên thì đẩy lên, bay xuống hay chui dưới thì đẩy xuống, bay xuyên qua thì để chốt ở giữa.",
      en: "Listen and move the peg. Up for \"up\" and \"over,\" down for \"down\" and \"under,\" and the middle for \"through.\"" });
    function datChot(h) { chot.style.top = { len: 16.6, giua: 50, xuong: 83.3 }[h] + "%"; }
    function goiY(h) { var e = troi.querySelector('.cb-dich[data-h="' + h + '"]'), b = can.querySelector('.cb-nac[data-h="' + h + '"]'); if (e) e.classList.add("sang"); if (b) b.classList.add("kt-rung"); }
    function boGoiY() { Array.prototype.forEach.call(khung.querySelectorAll(".sang, .kt-rung"), function (e) { e.classList.remove("sang"); e.classList.remove("kt-rung"); }); vat.classList.remove("soi"); }
    function loiLenh(d, hien) {
      var mui = m.mui_ten ? { len: " ⬆", xuong: " ⬇", giua: " ➡" }[d.chot] : "";
      return m.chi_nghe && !hien ? { en: d.en, vi: d.vi, an: true } : { en: d.en, vi: d.vi, mui: mui };
    }
    function lenh() {
      var d = m.ds[m.nhip], c = loiLenh(d);
      boGoiY(); K.tienDo(ctx, m.nhip, m.ds.length); datChot("giua");
      con.style.top = CAO.giua + "%"; con.style.left = "6%";
      vat.className = "cb-vat"; vat.innerHTML = VAT[d.vat] ? '<svg viewBox="0 0 220 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' + VAT[d.vat] + "</svg>" : "";
      void vat.offsetWidth; vat.className = "cb-vat cb-toi";
      khoa = true;
      K.hen(ctx, 700, function () { khoa = false; noiLenh(c); if (tt.goi_dau && m.nhip === 0) goiY(d.chot); });
    }
    // bậc Khó chỉ nghe: bong bóng hiện dấu loa, chữ hiện ra sau khi bay đúng hoặc sai hai lần
    function noiLenh(c, lop) {
      if (c.an) { noi({ en: "♪ ♪ ♪", vi: "Nghe kỹ nhé! Chạm vào loa để nghe lại.", doc: c.en }, lop); return; }
      noi({ en: c.en + (c.mui || ""), vi: c.vi, doc: c.en }, lop);
    }
    function day(h, giup) {
      if (khoa || m.xong) return;
      var d = m.ds[m.nhip], kq = MGM.lam(m, { k: "chot", h: h });
      if (kq.bo_qua) return;
      khoa = true; datChot(h); CTP.audio.sfx("dat");
      if (!kq.dung) {
        CTP.audio.sfx("sai"); K.lac(con);
        K.hen(ctx, 700, function () {
          datChot("giua"); khoa = false;
          noiLenh(loiLenh(d, m.saiNhip >= 2), "vui");
          if (m.saiNhip >= 2) { vat.classList.add("soi"); goiY(d.chot); }
          if (m.saiNhip >= 3) K.hen(ctx, 1500, function () { day(d.chot, true); });
        });
        return;
      }
      boGoiY();
      con.style.top = CAO[h] + "%";
      K.hen(ctx, 480, function () { CTP.audio.sfxHoac("gio", "dung"); con.style.left = "70%"; vat.classList.add("qua"); noiLenh(loiLenh(d, true)); K.tienDo(ctx, m.nhip, m.ds.length); });
      K.hen(ctx, 2500, function () {
        if (m.xong) { con.style.top = "20%"; K.thang(ctx, "", tt.doc || "We can fly!"); return; }
        con.classList.add("nhanh"); con.style.left = "-30%";
        K.hen(ctx, 60, function () { con.classList.remove("nhanh"); lenh(); });
      });
    }
    ctx.giup = function () { var h = MGM.buocDung(m); if (h) day(h.h, true); };
    lenh();
  }, { vi: "Nghe lệnh, đẩy chốt bay!", en: "Listen and fly!" });

  // ---------- Gạch Hoa Soi Gương ----------
  var SON_GACH = { blue: "#2f62b8", red: "#b8344a", golden: "#eeb12e", silver: "#d5dde8", pink: "#ec8fae", scarlet: "#e0402c", turquoise: "#23aaa2" };
  T.gachSVG = function (ma) {
    var g = MGM.tachGach(ma), m = SON_GACH[g.kieu] || "#e8a93a", V = 'stroke="#2a1420" stroke-width="3" stroke-linejoin="round"', nen = g.hinh === "nen" ? "#23aaa2" : g.kieu === "turquoise" || g.kieu === "silver" ? "#4a1228" : "#f6ead0", s;
    s = '<rect x="2" y="2" width="96" height="96" rx="5" fill="' + nen + '" stroke="#1d5c66" stroke-width="4"/>';
    s += [[2, 2, 0], [98, 2, 90], [98, 98, 180], [2, 98, 270]].map(function (p) { return '<path transform="translate(' + p[0] + " " + p[1] + ") rotate(" + p[2] + ')" d="M2 2h20q-2 18-20 20z" fill="#e8a93a" stroke="#7a4a0c" stroke-width="1.6"/>'; }).join("");
    if (g.hinh === "nen") s += '<path d="M14 50q18-30 36 0t36 0M50 14q-30 18 0 36t0 36" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>';
    if (g.hinh === "tron") s += '<circle cx="50" cy="50" r="28" fill="' + m + '" ' + V + '/><circle cx="50" cy="50" r="13" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="4"/>';
    if (g.hinh === "vuong") s += '<rect x="25" y="25" width="50" height="50" fill="' + m + '" ' + V + '/><rect x="38" y="38" width="24" height="24" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="4"/>';
    if (g.hinh === "sao") { for (var i = 0, p = []; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 15 : 34; p.push((50 + r * Math.cos(a)).toFixed(1) + "," + (52 + r * Math.sin(a)).toFixed(1)); } s += '<polygon points="' + p.join(" ") + '" fill="' + m + '" ' + V + "/>"; }
    var lat = { trai: "translate(100 0) scale(-1 1)", phai: "", len: "rotate(-90 50 50)", xuong: "rotate(90 50 50)" }[g.kieu] || "";
    if (g.hinh === "chim") s += '<g transform="' + lat + '"><path d="M12 64l20-10q2-24 26-26 18-1 22 12l12 5-12 5q-2 26-30 26-18 0-20-12z" fill="#2f8fc4" ' + V + '/><path d="M36 56q14-12 26 2-8 16-26-2z" fill="#f6c84a" ' + V + '/><circle cx="70" cy="40" r="3.4" fill="#1a0c14"/><path d="M48 76v10M58 75v10" stroke="#2a1420" stroke-width="3"/></g>';
    if (g.hinh === "la") s += '<g transform="' + lat + '"><path d="M24 50q2-30 28-28 22 4 42 28-20 24-42 28-26 2-28-28z" fill="#4da354" ' + V + '/><path d="M26 50h54M36 50l12-15M36 50l12 15M54 50l11-11M54 50l11 11" stroke="#f6ead0" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M25 50H7" stroke="#7a4a1c" stroke-width="7" stroke-linecap="round"/></g>';
    return '<svg viewBox="0 0 100 100" aria-hidden="true">' + s + "</svg>";
  };
  T.them("gach_hoa", function (ctx, m) {
    var tt = ctx.tt, noi = T.nguoiNoi(ctx), khoa = false, chon = -1, C = m.o[0].length, R = m.o.length, v = K.vungChoi();
    ctx.san.classList.add("kt-gon");
    var ban = el("div", "gh-ban"), tuong = el("div", "gh-tuong"), khay = el("div", "gh-khay"), cao = v.h - (thap() ? 78 : 158), cotK = m.khay.length > 9 ? 4 : 3;
    var co = Math.floor(Math.min(112, cao / R - 3, v.w * 0.54 / C)), coK = Math.max(thap() ? 40 : 44, Math.min(co, Math.floor(Math.min(84, (v.w * 0.38) / cotK - 10, cao / Math.ceil(m.khay.length / cotK) - 10))));
    tuong.style.width = co * C + 10 + "px"; tuong.style.height = co * R + 10 + "px";
    khay.style.width = (coK + 10) * cotK + 8 + "px";
    ban.appendChild(tuong); ban.appendChild(khay); ctx.san.appendChild(ban);
    ctx.loi.textContent = U.t(tt.huong_dan || { vi: "Bên này có viên gì thì bên kia đặt viên ấy, như soi gương. Hình nào có hướng thì lật ngược lại: chim bên này nhìn sang phải thì chim bên kia nhìn sang trái.",
      en: "Match the tiles like a mirror. If a bird on one side looks right, the bird on the other side looks left." });
    function ve() {
      K.tienDo(ctx, m.nhip, m.tong);
      tuong.innerHTML = "";
      m.o.forEach(function (H, h) {
        H.forEach(function (o, c) {
          var e = el("div", "gh-o" + (o.co ? "" : " trong"), o.co ? T.gachSVG(o.ma) : "");
          e.style.width = e.style.height = co + "px"; e.style.left = 5 + c * co + "px"; e.style.top = 5 + h * co + "px";
          e.setAttribute("data-o", h + "," + c);
          if (!o.co) { e.setAttribute("data-tha", "gh:" + h + "," + c); e.onclick = function () { if (chon >= 0) dat(chon, h, c); }; }
          tuong.appendChild(e);
        });
      });
      var g = el("div", "gh-guong doc"); g.style.left = 5 + co * C / 2 + "px"; tuong.appendChild(g);
      if (m.truc === 2) { g = el("div", "gh-guong ngang"); g.style.top = 5 + co * R / 2 + "px"; tuong.appendChild(g); }
      khay.innerHTML = "";
      m.khay.forEach(function (t, i) {
        var e = el("div", "gh-the" + (t.dat ? " da" : "") + (chon === i ? " chon" : ""), t.dat ? "" : T.gachSVG(t.ma));
        e.style.width = e.style.height = coK + "px"; e.setAttribute("data-i", String(i));
        if (!t.dat) U.keo(e, { ghost: '<div style="width:' + co + "px;height:" + co + 'px">' + T.gachSVG(t.ma) + "</div>",
          khiCham: function () { if (khoa) return; chon = chon === i ? -1 : i; CTP.audio.sfx("cham"); CTP.audio.doc(MGM.tenGach(t.ma).en); ve(); },
          khiTha: function (d) { var s = d ? d.getAttribute("data-tha") : ""; if (s && s.indexOf("gh:") === 0) { var p = s.slice(3).split(","); dat(i, Number(p[0]), Number(p[1])); } } });
        khay.appendChild(e);
      });
    }
    function o(h, c) { return tuong.querySelector('[data-o="' + h + "," + c + '"]'); }
    function ten(c) { return c.charAt(0).toUpperCase() + c.slice(1); }
    function dat(i, h, c, giup) {
      if (khoa || m.xong) return;
      var kq = MGM.lam(m, { k: "dat", i: i, h: h, c: c });
      if (kq.bo_qua) return;
      chon = -1; ve();
      var e = o(h, c), g = MGM.oGuong(m, h, c), eg = o(g.h, g.c);
      if (kq.dung) {
        CTP.audio.sfx("dung"); if (e) { e.classList.add("moi"); K.noTai(e); } if (eg) eg.classList.add("moi");
        tuong.classList.remove("soi");
        var t = MGM.tenGach(kq.ma), x = MGM.tachGach(kq.ma);
        if (x.hinh === "chim") noi({ en: "This bird looks right. That bird looks left.", vi: "Con này nhìn sang phải. Con kia nhìn sang trái." });
        else if (x.hinh === "la") noi({ en: "Yes! A " + t.en + ".", vi: "Đúng rồi! " + ten(t.vi) + "." });
        else noi({ en: ten(t.en) + " here, " + t.en + " there.", vi: "Bên này " + t.vi + ", bên kia cũng " + t.vi + "." });
        if (m.xong) { khoa = true; K.hen(ctx, 2400, function () { tuong.classList.add("soi"); K.thang(ctx, "", tt.doc || "Left and right match!"); }); }
        return;
      }
      CTP.audio.sfx("sai"); if (e) K.lac(e);
      noi({ en: "Look in the mirror. What is on the other side?", vi: "Nhìn vào gương xem. Phía bên kia là viên gì nhỉ?" }, "vui");
      tuong.classList.add("soi");                                   // lần 1: trục gương sáng; lần 2: ô soi gương nháy; lần 3: Sổ đặt giúp
      if (m.saiNhip >= 2) { if (eg) eg.classList.add("nhay"); if (e) e.classList.add("nhay"); }
      if (m.saiNhip >= 3) { khoa = true; K.hen(ctx, 1700, function () { khoa = false; ctx.giup(); }); }
    }
    ctx.giup = function () { var b = MGM.buocDung(m); if (b) dat(b.i, b.h, b.c, true); };
    ve();
    noi(tt.mo_dau || { en: "Can you finish the other side?", vi: "Bạn làm nốt bên kia giúp tớ nhé?" });
  }, { vi: "Ghép gạch như soi gương!", en: "Match it like a mirror!" });
})();
