// English & Adventures 3 · minigame-s3d.js
// Minigame của chương 10–12: Gương Đồng (guong_dong), Dệt Hoa Văn (det_lua), Chiếc Cân Trước Tòa (giao_keo), Một Nghìn Lẻ Một Ngọn Đèn (nghin_den).
// Nạp SAU minigame-s3c.js. Trong node, minigame-s3.js tự gọi tệp này. Luật chung như minigame-s3.js: không có thua, sai lần 2 gợi ý, sai lần 3 giúp hẳn.

// ==================== Phần 1: mô hình ====================
(function (cai) {
  if (typeof module !== "undefined" && module.exports) module.exports = cai;
  else cai(window.CTP.minigame);
})(function (M) {
  "use strict";
  var T = M.tien, theoBac = T.theoBac, BAC = ["de", "vua", "kho"];

  // ---------- G2. guong_dong (Gương Đồng) ----------
  // { kieu: "guong_dong", nguoi: "<mã người đọc>", muc: { de: {
  //     guong: [ [{tu: "GATE", hinh: "cong"}, {tu: "GONG", hinh: "cong_chieng"}], … ] (gương gần nguồn sáng nhất đứng đầu; mỗi gương: cửa trái, cửa phải),
  //     luot: [ {en: "Gong.", vi: "cái cồng", dung: "GONG"} ] }, vua: {…}, kho: {…} } }
  //   Nấc gương: 0 straight (cho tia sáng đi thẳng), 1 left, 2 right. hinh (tùy): cong, cong_chieng, rong, chay.
  M.NAC_GUONG = ["straight", "left", "right"];
  function cuaSang(m) {                           // tia sáng đang chiếu vào cửa nào: {g: gương, b: 0 trái | 1 phải} hoặc null
    for (var i = 0; i < m.nac.length; i++) if (m.nac[i]) return { g: i, b: m.nac[i] - 1 };
    return null;
  }
  M.cuaSangGuong = cuaSang;
  function dichGuong(m) {
    var d = m.ds[m.nhip].dung;
    for (var i = 0; i < m.guong.length; i++) for (var b = 0; b < 2; b++) if (m.guong[i][b].tu === d) return { g: i, b: b };
    return null;
  }
  M.dichGuong = dichGuong;
  function quayLung(m) {                          // đầu lượt các gương quay lung tung, không được trúng sẵn
    var d = dichGuong(m), s, n = 0;
    do { m.nac = m.guong.map(function () { return Math.floor(m.r() * 3); }); s = cuaSang(m); n++; } while (s && s.g === d.g && s.b === d.b && n < 50);
    if (s && s.g === d.g && s.b === d.b) m.nac[0] = (m.nac[0] + 1) % 3;
  }
  M.them("guong_dong", {
    tao: function (data, tt, bac, r) {
      var d = theoBac(tt.muc, bac), m = { guong: d.guong, ds: d.luot, nac: [], nhip: 0, sai: 0, saiNhip: 0, xong: false, r: r, bac: bac };
      quayLung(m);
      return m;
    },
    // hd: {k:"xoay", i} xoay gương i một nấc · {k:"mo"} mở cánh cửa đang được chiếu sáng
    lam: function (m, hd) {
      if (m.xong) return { bo_qua: true };
      if (hd.k === "xoay") { if (m.nac[hd.i] === undefined) return { bo_qua: true }; m.nac[hd.i] = (m.nac[hd.i] + 1) % 3; return { nac: m.nac[hd.i] }; }
      if (hd.k !== "mo") return { bo_qua: true };
      var s = cuaSang(m), d = dichGuong(m);
      if (!s) return { bo_qua: true };
      if (s.g !== d.g || s.b !== d.b) { m.sai++; m.saiNhip++; return { dung: false, cua: s }; }
      m.nhip++; m.saiNhip = 0; m.xong = m.nhip >= m.ds.length;
      if (!m.xong) quayLung(m);
      return { dung: true, cua: s };
    },
    dung: function (m) {
      if (m.xong) return null;
      var d = dichGuong(m);
      for (var i = 0; i < d.g; i++) if (m.nac[i]) return { k: "xoay", i: i };
      return m.nac[d.g] === d.b + 1 ? { k: "mo" } : { k: "xoay", i: d.g };
    },
    bua: function (m, r) { return r() < 0.3 ? { k: "mo" } : { k: "xoay", i: Math.floor(r() * m.guong.length) }; },
    kiem: function (data, tt) {
      var l = [];
      if (!tt.muc) return ["cần muc: {de, vua, kho}"];
      BAC.forEach(function (b) {
        var d = theoBac(tt.muc, b), co = {};
        if (!d || !d.guong || !d.guong.length || !d.luot || !d.luot.length) { l.push("bậc " + b + " thiếu guong hoặc luot"); return; }
        d.guong.forEach(function (g, i) {
          if (g.length !== 2 || !g[0].tu || !g[1].tu) l.push("bậc " + b + " gương " + (i + 1) + ": cần đúng hai cửa có tu");
          g.forEach(function (c) { if (co[c.tu]) l.push("bậc " + b + ": từ " + c.tu + " có ở hai cửa"); co[c.tu] = 1; });
        });
        d.luot.forEach(function (x, i) { if (!x.en || !x.vi || !co[x.dung]) l.push("bậc " + b + " lượt " + (i + 1) + " thiếu en, vi hoặc không có cửa " + x.dung); });
      });
      return l;
    }
  });

  // ---------- F2. det_lua (Dệt Hoa Văn) ----------
  // { kieu: "det_lua", nguoi: "<mã người đọc>", loi_giup: {en, vi} (tùy), muc: { de: { hang: [ {en, vi, dung: "BRRB"} ], goi_dau: true (chấm mẫu ở ô đầu hàng) }, vua: {…}, kho: {…} } }
  //   Màu: B blue, R red, G gold, J jade green. Đặt từ trái sang phải.
  M.MAU_SOI = { B: { en: "blue", vi: "xanh lam" }, R: { en: "red", vi: "đỏ" }, G: { en: "gold", vi: "vàng" }, J: { en: "green", vi: "xanh ngọc" } };
  M.them("det_lua", {
    tao: function (data, tt, bac) {
      var d = theoBac(tt.muc, bac), mau = [];
      "BRGJ".split("").forEach(function (x) { if (d.hang.some(function (h) { return h.dung.indexOf(x) >= 0; })) mau.push(x); });
      return { ds: d.hang, goi_dau: !!d.goi_dau, mau: mau, nhip: 0, vt: 0, sai: 0, saiNhip: 0, xong: false, bac: bac };
    },
    // hd: {k:"soi", mau:"B"} đặt một sợi vào ô kế tiếp của hàng đang sáng
    lam: function (m, hd) {
      if (m.xong || hd.k !== "soi" || m.mau.indexOf(hd.mau) < 0) return { bo_qua: true };
      var h = m.ds[m.nhip].dung, i = m.vt, hang = m.nhip;
      if (h.charAt(i) !== hd.mau) { m.sai++; m.saiNhip++; return { dung: false, hang: hang, i: i }; }
      m.vt++;
      if (m.vt < h.length) return { dung: true, hang: hang, i: i };
      m.vt = 0; m.nhip++; m.saiNhip = 0; m.xong = m.nhip >= m.ds.length;
      return { dung: true, hang: hang, i: i, het: true };
    },
    dung: function (m) { return m.xong ? null : { k: "soi", mau: m.ds[m.nhip].dung.charAt(m.vt) }; },
    bua: function (m, r) { return { k: "soi", mau: m.mau[Math.floor(r() * m.mau.length)] }; },
    kiem: function (data, tt) {
      var l = [];
      if (!tt.muc) return ["cần muc: {de, vua, kho}"];
      BAC.forEach(function (b) {
        var d = theoBac(tt.muc, b);
        if (!d || !d.hang || !d.hang.length) { l.push("bậc " + b + " thiếu hang"); return; }
        d.hang.forEach(function (h, i) {
          if (!h.en || !h.vi || !/^[BRGJ]+$/.test(h.dung || "") || h.dung.length !== d.hang[0].dung.length) l.push("bậc " + b + " hàng " + (i + 1) + ": thiếu en, vi hoặc dung sai mã màu, sai số cột");
        });
      });
      return l;
    }
  });

  // ---------- C2. giao_keo (Chiếc Cân Trước Tòa) ----------
  // { kieu: "giao_keo", nguoi: "<mã người xử>", cap: [ { so: 4, hinh: "chim", den: {en, vi}, loi: {en, vi} (lời Người Đổi Đèn), giau: {en, vi} (điều bị giấu),
  //       nguoi: "<mã người khai>", khai: {en, vi}, dau: ["shaped like a bird", "little bird lamp"] (cụm chữ nhắc tới đèn ở hai bên, sai lần 2 thì tô sáng) } ],
  //   thua: { nguoi, khai: {en, vi}, loi_sai: {en, vi} } (người khai không khớp tờ nào), bac: { de: [4, 31], vua: [4, 31, 12], kho: [4, 31, 12, 27] } }
  //   hinh: chim, thuy_tinh, sat, duong, thiec.
  M.them("giao_keo", {
    tao: function (data, tt, bac, r) {
      var so = theoBac(tt.bac, bac), ds = so.map(function (n) { return tt.cap.filter(function (c) { return c.so === n; })[0]; });
      var ng = ds.map(function (c) { return { nguoi: c.nguoi, khai: c.khai, so: c.so, xong: false }; });
      if (tt.thua) ng.push({ nguoi: tt.thua.nguoi, khai: tt.thua.khai, so: 0, loi_sai: tt.thua.loi_sai, xong: false });
      return { ds: ds, ng: T.tron(ng, r), chon: -1, nhip: 0, sai: 0, saiNhip: 0, xong: false };
    },
    // hd: {k:"nghe", i} gọi người thứ i lên khai · {k:"dat"} đặt lời khai đang nghe lên đĩa cân
    lam: function (m, hd) {
      if (m.xong) return { bo_qua: true };
      if (hd.k === "nghe") { if (!m.ng[hd.i] || m.ng[hd.i].xong) return { bo_qua: true }; m.chon = hd.i; return { nghe: true }; }
      if (hd.k !== "dat" || m.chon < 0) return { bo_qua: true };
      var n = m.ng[m.chon];
      if (n.so !== m.ds[m.nhip].so) { m.sai++; m.saiNhip++; m.chon = -1; return { dung: false, ng: n }; }
      n.xong = true; m.chon = -1; m.nhip++; m.saiNhip = 0; m.xong = m.nhip >= m.ds.length;
      return { dung: true, ng: n };
    },
    dung: function (m) {
      if (m.xong) return null;
      for (var i = 0; i < m.ng.length; i++) if (m.ng[i].so === m.ds[m.nhip].so) return m.chon === i ? { k: "dat" } : { k: "nghe", i: i };
      return null;
    },
    bua: function (m, r) { return r() < 0.4 ? { k: "dat" } : { k: "nghe", i: Math.floor(r() * m.ng.length) }; },
    kiem: function (data, tt) {
      var l = [], co = {};
      if (!tt.cap || !tt.bac) return ["cần cap và bac: {de, vua, kho}"];
      tt.cap.forEach(function (c) {
        co[c.so] = 1;
        ["den", "loi", "giau", "khai"].forEach(function (k) { if (!c[k] || !c[k].en || !c[k].vi) l.push("giao kèo số " + c.so + " thiếu " + k + " {en, vi}"); });
        if (!c.nguoi) l.push("giao kèo số " + c.so + " thiếu nguoi");
        if (c.dau && (String((c.den || {}).en).indexOf(c.dau[0]) < 0 || String((c.khai || {}).en).indexOf(c.dau[1]) < 0)) l.push("giao kèo số " + c.so + ": dau không có trong den.en hoặc khai.en");
      });
      if (tt.thua && (!tt.thua.nguoi || !tt.thua.khai || !tt.thua.loi_sai)) l.push("thua cần nguoi, khai, loi_sai");
      BAC.forEach(function (b) { var d = theoBac(tt.bac, b) || []; if (!d.length) l.push("bậc " + b + " chưa có tờ nào"); d.forEach(function (n) { if (!co[n]) l.push("bậc " + b + ": không có giao kèo số " + n); }); });
      return l;
    }
  });

  // ---------- H. nghin_den (Một Nghìn Lẻ Một Ngọn Đèn) ----------
  // { kieu: "nghin_den", o: [ {nguoi: "<mã>", tu: "BAKER", nghia: ["thợ làm bánh", "thợ may", "thợ gốm"] (nghĩa đúng đứng đầu, trong game tự xáo), chao: {en, vi}} … ], so: {de: 8, vua: 12, kho: 16} }
  //   Lưới bốn cột. Ô đầu tự sáng làm mẫu. Bé chọn ô kề ô đang sáng (trái, phải, trên, dưới). Các ô ngoài số của bậc tự sáng ở cuối trò.
  function ke(m, i) {
    var c = i % 4, ds = [];
    if (c > 0) ds.push(i - 1);
    if (c < 3) ds.push(i + 1);
    ds.push(i - 4, i + 4);
    return ds.some(function (j) { return m.o[j] && m.o[j].sang; });
  }
  M.keDen = ke;
  M.them("nghin_den", {
    tao: function (data, tt, bac, r) {
      var n = theoBac(tt.so, bac), o = tt.o.map(function (x) { return { nguoi: x.nguoi, tu: x.tu, chao: x.chao, dung: x.nghia[0], nghia: T.tron(x.nghia.map(function (v) { return { vi: v, bo: false }; }), r), sang: false }; });
      var m = { o: o.slice(0, n), con: o.slice(n), chon: -1, nhip: 1, sai: 0, saiNhip: 0, xong: false };
      m.o[0].sang = true;
      return m;
    },
    // hd: {k:"chon", i} chọn ô cửa cạnh ô đang sáng · {k:"nghia", j} chọn nghĩa cho ô đang chọn
    lam: function (m, hd) {
      if (m.xong) return { bo_qua: true };
      if (hd.k === "chon") {
        if (!m.o[hd.i] || m.o[hd.i].sang || hd.i === m.chon) return { bo_qua: true };
        if (!ke(m, hd.i)) return { xa: true };
        m.chon = hd.i; m.saiNhip = 0; return { chon: true };
      }
      var x = m.o[m.chon], t = x && hd.k === "nghia" && x.nghia[hd.j];
      if (!t || t.bo) return { bo_qua: true };
      if (t.vi !== x.dung) {
        m.sai++; m.saiNhip++;
        if (m.saiNhip === 2) t.bo = true;
        if (m.saiNhip >= 3) x.nghia.forEach(function (y) { if (y.vi !== x.dung) y.bo = true; });
        return { dung: false };
      }
      x.sang = true; m.chon = -1; m.nhip++; m.saiNhip = 0; m.xong = m.nhip >= m.o.length;
      return { dung: true };
    },
    dung: function (m) {
      var i;
      if (m.xong) return null;
      if (m.chon >= 0) { for (i = 0; i < 3; i++) if (m.o[m.chon].nghia[i].vi === m.o[m.chon].dung) return { k: "nghia", j: i }; }
      for (i = 0; i < m.o.length; i++) if (!m.o[i].sang && ke(m, i)) return { k: "chon", i: i };
      return null;
    },
    bua: function (m, r) { return m.chon < 0 || r() < 0.2 ? { k: "chon", i: Math.floor(r() * m.o.length) } : { k: "nghia", j: Math.floor(r() * 3) }; },
    kiem: function (data, tt) {
      var l = [];
      if (!tt.o || !tt.so) return ["cần o và so: {de, vua, kho}"];
      tt.o.forEach(function (x, i) {
        if (!x.nguoi || !x.tu || !x.chao || !x.chao.en || !x.chao.vi) l.push("ô " + (i + 1) + " thiếu nguoi, tu hoặc chao {en, vi}");
        if (!x.nghia || x.nghia.length !== 3 || x.nghia[0] === x.nghia[1] || x.nghia[0] === x.nghia[2] || x.nghia[1] === x.nghia[2]) l.push("ô " + (i + 1) + ": cần ba nghĩa khác nhau");
      });
      BAC.forEach(function (b) { var n = theoBac(tt.so, b); if (!(n >= 2 && n <= tt.o.length) || n % 4) l.push("bậc " + b + ": số ô phải chia hết cho 4 và không quá " + tt.o.length); });
      return l;
    }
  });
});

// ==================== Phần 2: giao diện ====================
(function () {
  "use strict";
  if (typeof window === "undefined" || !window.CTP || !window.CTP.thuThach) return;
  var CTP = window.CTP, T = CTP.thuThach, K = T.do_nghe, MGM = CTP.minigame, U = CTP.ui, el = CTP.el, esc = CTP.esc;
  function thap() { return window.innerHeight <= 520; }
  var NGHE = { en: "Listen carefully!", vi: "Nghe kỹ nhé! Chạm vào loa để nghe lại." };
  function nguoiHinh(ctx, ma) {
    var nv = (ctx.data.nhan_vat || {})[ma] || {};
    return nv.tranh ? '<img src="img/nv/' + esc(nv.tranh) + '.png" alt="" draggable="false">' : '<span class="emoji">' + CTP.hinhGoiY(nv.icon || "🙂") + "</span>";
  }
  function tenNguoi(ctx, ma) { var nv = (ctx.data.nhan_vat || {})[ma]; return nv && nv.ten ? U.t(nv.ten) : ""; }

  // ---------- Gương Đồng ----------
  // Tia sáng đi từ ngọn đèn ở dưới lên, nên cửa bên trái màn hình đúng là "left", bên phải đúng là "right".
  var HINH_CUA = {
    cong: '<path d="M8 56V26A22 22 0 0 1 52 26V56z" fill="#c98b3e" stroke="#4a2a0c" stroke-width="3"/><path d="M18 56V22M30 56V8M42 56V22M9 34H51" stroke="#4a2a0c" stroke-width="3"/>',
    cong_chieng: '<path d="M8 56V8H52V56" fill="none" stroke="#7a3c1c" stroke-width="5" stroke-linecap="round"/><path d="M22 8v10M38 8v10" stroke="#4a2a0c" stroke-width="2.4"/><circle cx="30" cy="32" r="17" fill="#f2c04a" stroke="#7a5010" stroke-width="3"/><circle cx="30" cy="32" r="6" fill="#ffe9a6" stroke="#b9802a" stroke-width="2"/>',
    rong: '<path d="M8 26L30 16L52 26L30 37z" fill="#4a2a18" stroke="#4a2a0c" stroke-width="3" stroke-linejoin="round"/><path d="M8 26V46L30 57V37zM52 26V46L30 57V37z" fill="#d9a866" stroke="#4a2a0c" stroke-width="3" stroke-linejoin="round"/>',
    chay: '<path d="M8 14H52V30Q52 37 47 37Q43 37 43 45Q43 50 39 50Q35 50 35 42Q35 35 30 35Q25 35 25 46Q25 54 20 54Q15 54 15 44Q15 35 11 35Q8 35 8 30z" fill="#f29a3a" stroke="#7a3c10" stroke-width="3" stroke-linejoin="round"/><path d="M15 21H38" stroke="#ffe0a0" stroke-width="4" stroke-linecap="round"/>'
  };
  T.them("guong_dong", function (ctx, m) {
    var tt = ctx.tt, noi = T.nguoiNoi(ctx), khoa = false, v = K.vungChoi(), n = m.guong.length, i, b;
    ctx.san.classList.add("kt-gon");
    var cao = Math.max(thap() ? 150 : 250, Math.min(430, v.h - (thap() ? 66 : 140))), chan = thap() ? 30 : 46, hang = Math.floor((cao - chan) / n), rong = Math.min(v.w - 24, thap() ? 560 : 680);
    var ban = el("div", "gd-ban"), tia = el("div", "gd-tia"), guong = [], cua = [];
    ban.style.width = rong + "px"; ban.style.height = cao + "px";
    ban.appendChild(tia);
    function yGuong(g) { return cao - chan - hang * (g + 0.5); }
    for (i = 0; i < n; i++) {
      cua[i] = [];
      for (b = 0; b < 2; b++) (function (i, b) {
        var c = m.guong[i][b], e = el("button", "gd-cua " + (b ? "gd-phai" : "gd-trai"), (c.hinh && HINH_CUA[c.hinh] ? '<svg viewBox="0 0 60 62" aria-hidden="true">' + HINH_CUA[c.hinh] + "</svg>" : "") + "<b>" + esc(c.tu) + "</b>");
        e.style.height = (hang - (thap() ? 4 : 10)) + "px"; e.style.top = (yGuong(i) - (hang - (thap() ? 4 : 10)) / 2) + "px"; e.style.width = Math.floor(rong * 0.31) + "px";
        e.onclick = function () { var s = MGM.cuaSangGuong(m); if (s && s.g === i && s.b === b) mo(); else if (!khoa) noi({ en: "Turn the mirrors to light that door first.", vi: "Xoay gương cho tia sáng chiếu vào cửa ấy đã." }, "vui", true); };
        ban.appendChild(e); cua[i][b] = e;
      })(i, b);
      (function (i) {
        var co = Math.min(hang - 2, 84), g = el("button", "gd-guong", "<u><i></i>" + (hang >= 44 ? "<span></span>" : "") + "</u>"), rg = Math.floor(rong * 0.3);
        g.style.width = rg + "px"; g.style.height = hang + "px"; g.style.left = (rong / 2 - rg / 2) + "px"; g.style.top = (yGuong(i) - hang / 2) + "px";      // vùng chạm rộng hơn hình gương để ngón tay dễ trúng
        var u = g.querySelector("u"); u.style.width = u.style.height = co + "px"; u.style.margin = (-co / 2) + "px 0 0 " + (-co / 2) + "px";
        g.setAttribute("aria-label", "Mirror " + (i + 1));
        g.onclick = function () { xoay(i); };
        ban.appendChild(g); guong.push(g);
      })(i);
    }
    var den = el("div", "gd-den", '<svg viewBox="0 0 80 46" aria-hidden="true"><path d="M8 24Q22 44 44 40Q62 38 70 22Q56 28 46 20H18Q10 18 8 24z" fill="#b5673a" stroke="#4a2212" stroke-width="3" stroke-linejoin="round"/><path d="M40 18Q32 8 40 0Q48 8 40 18z" fill="#ffe27a" stroke="#e07a1a" stroke-width="2"/></svg>');
    ban.appendChild(den);
    var nut = el("button", "ts-xong gd-mo", esc(U.t({ vi: "Mở cửa này!", en: "Open this door!" })));
    nut.onclick = function () { mo(); };
    ban.appendChild(nut); ctx.san.appendChild(ban);
    ctx.loi.textContent = U.t(tt.huong_dan || { vi: "Nghe từ. Xoay gương để tia sáng chiếu vào cánh cửa có từ ấy, rồi bấm “Mở cửa này!”.", en: "Listen. Turn the mirrors until the light reaches the door with that word. Then open it." });
    function doan(x, y, w, h) { return '<i style="left:' + x + "px;top:" + y + "px;width:" + w + "px;height:" + h + 'px"></i>'; }
    function ve() {
      var s = MGM.cuaSangGuong(m), xg = rong / 2, day = cao - chan, dinh = s ? yGuong(s.g) : 0, h = doan(xg - 4, dinh - (s ? 4 : 0), 8, day - dinh + 4), cx = rong * 0.31;
      if (s) h += s.b ? doan(xg, dinh - 4, rong - cx - xg, 8) : doan(cx, dinh - 4, xg - cx, 8);
      tia.innerHTML = h;
      guong.forEach(function (g, i) {
        g.querySelector("i").style.transform = "rotate(" + [0, -45, 45][m.nac[i]] + "deg)";
        var t = g.querySelector("span"); if (t) t.textContent = MGM.NAC_GUONG[m.nac[i]];
        g.classList.toggle("gd-toi", !!s && i > s.g);                  // tia sáng chưa tới gương này
      });
      cua.forEach(function (c, i) { c.forEach(function (e, b) { e.classList.toggle("gd-sang", !!s && s.g === i && s.b === b); }); });
      nut.disabled = !s;
    }
    function boRung() { cua.forEach(function (c) { c.forEach(function (e) { e.classList.remove("kt-rung"); }); }); }
    function cau(lop, hien) {
      var d = m.ds[m.nhip], nghe = m.bac === "vua" && !hien;
      noi(nghe ? { en: NGHE.en, vi: NGHE.vi, doc: d.en } : { en: d.en, vi: d.vi, an_vi: m.bac === "kho" && !hien }, lop);
    }
    function xoay(i) {
      if (khoa || m.xong) return;
      var kq = MGM.lam(m, { k: "xoay", i: i });
      if (kq.bo_qua) return;
      CTP.audio.sfx("cham"); CTP.audio.doc(MGM.NAC_GUONG[kq.nac]); ve();
    }
    function mo() {
      if (khoa || m.xong) return;
      var d = m.ds[m.nhip], truoc = m.nac.slice(), kq = MGM.lam(m, { k: "mo" });
      if (kq.bo_qua) return;
      var e = cua[kq.cua.g][kq.cua.b];
      khoa = true;
      if (kq.dung) {
        var sau = m.nac; m.nac = truoc; ve(); m.nac = sau;             // giữ nguyên đường sáng trong lúc khen, rồi gương mới quay sang lượt sau
        boRung(); CTP.audio.sfx("dung"); K.noTai(e); e.classList.add("gd-mo-ra"); K.tienDo(ctx, m.nhip, m.ds.length);
        noi({ en: d.dung, vi: d.vi, doc: d.dung.toLowerCase() });
        K.hen(ctx, 1900, function () {
          e.classList.remove("gd-mo-ra");
          if (m.xong) { K.thang(ctx, "", tt.doc || d.en); return; }
          khoa = false; ve(); cau();
        });
        return;
      }
      CTP.audio.sfx("sai"); K.lac(e);
      K.hen(ctx, 800, function () {
        khoa = false; cau("vui", true);
        var t = MGM.dichGuong(m);
        if (m.saiNhip >= 2) cua[t.g][t.b].classList.add("kt-rung");
        if (m.saiNhip >= 3) { var g = 0; m.nac[0] = t.g === 0 ? t.b + 1 : 0; K.noTai(guong[g]); ve(); }
      });
    }
    ctx.giup = function () { var h = MGM.buocDung(m); if (!h) return; if (h.k === "mo") mo(); else { var dich = MGM.dichGuong(m); m.nac[h.i] = h.i === dich.g ? dich.b + 1 : 0; K.noTai(guong[h.i]); ve(); } };
    ve(); K.tienDo(ctx, 0, m.ds.length); cau();
  }, { vi: "Chiếu sáng đúng cánh cửa!", en: "Light the right door!" });

  // ---------- Dệt Hoa Văn ----------
  var SOI = { B: ["#3f7fd0", "#24508c"], R: ["#d23a4c", "#8a1a30"], G: ["#f2bd3e", "#a86c12"], J: ["#3fb08a", "#1c6b52"] };
  var CHUON = '<svg viewBox="0 0 240 160" aria-hidden="true"><g class="dl-canh"><path d="M118 58Q60 10 14 34Q8 62 118 66zM122 58Q180 10 226 34Q232 62 122 66z"/><path d="M118 70Q58 74 28 106Q44 128 118 78zM122 70Q182 74 212 106Q196 128 122 78z"/></g><path d="M120 44V148" stroke="#8a1a30" stroke-width="11" stroke-linecap="round"/><path d="M120 46V146" stroke="#ffd36a" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 9"/><circle cx="111" cy="36" r="10" fill="#3fb08a" stroke="#0f4a38" stroke-width="3"/><circle cx="129" cy="36" r="10" fill="#3fb08a" stroke="#0f4a38" stroke-width="3"/></svg>';
  T.them("det_lua", function (ctx, m) {
    var tt = ctx.tt, noi = T.nguoiNoi(ctx), khoa = false, v = K.vungChoi(), cot = m.ds[0].dung.length, sh = m.ds.length, o = [], nut = {}, i, j;
    ctx.san.classList.add("kt-gon");
    var caoO = Math.floor(Math.min(62, (v.h - (thap() ? 76 : 160)) / sh - 4)), rongO = Math.floor(Math.min(thap() ? 66 : 92, (v.w * 0.62) / cot - 4));
    var khung = el("div", "dl-hang"), vai = el("div", "dl-vai"), ben = el("div", "dl-ben");
    for (i = 0; i < sh; i++) {
      var h = el("div", "dl-dong"); o[i] = [];
      for (j = 0; j < cot; j++) { var e = el("div", "dl-o"); e.style.width = rongO + "px"; e.style.height = caoO + "px"; h.appendChild(e); o[i].push(e); }
      vai.appendChild(h);
    }
    m.mau.forEach(function (x) {
      var t = MGM.MAU_SOI[x], b = el("button", "dl-soi", '<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="12" y="5" width="36" height="8" rx="3" fill="#8a5a2c"/><rect x="12" y="47" width="36" height="8" rx="3" fill="#8a5a2c"/><rect x="16" y="12" width="28" height="36" rx="5" fill="' + SOI[x][0] + '" stroke="' + SOI[x][1] + '" stroke-width="2.5"/><path d="M17 20l26-4M17 28l26-4M17 36l26-4M17 44l26-4" stroke="' + SOI[x][1] + '" stroke-width="2"/></svg><b>' + esc(t.en) + "</b>" + (CTP.coViet() ? "<span>" + esc(t.vi) + "</span>" : ""));
      b.setAttribute("data-mau", x);
      b.onclick = function () { dat(x); };
      nut[x] = b; ben.appendChild(b);
    });
    khung.appendChild(vai); khung.appendChild(ben); ctx.san.appendChild(khung);
    ctx.loi.textContent = U.t(tt.huong_dan || { vi: "Nghe lời bà. Đặt sợi đúng màu, đúng thứ tự vào hàng đang sáng.", en: "Listen. Put the right colors, in order, into the glowing row." });
    function to(e, x) { e.style.background = "repeating-linear-gradient(90deg, " + SOI[x][0] + " 0 6px, " + SOI[x][1] + " 6px 7px)"; e.classList.add("dl-da"); }
    function ve() {
      o.forEach(function (h, i) { h[0].parentNode.classList.toggle("dl-dang", !m.xong && i === m.nhip); h.forEach(function (e, j) { e.classList.toggle("dl-ke", !m.xong && i === m.nhip && j === m.vt); }); });
      if (m.goi_dau && !m.xong && !m.vt) o[m.nhip][0].innerHTML = '<i style="background:' + SOI[m.ds[m.nhip].dung.charAt(0)][0] + '"></i>';
    }
    function boRung() { m.mau.forEach(function (x) { nut[x].classList.remove("kt-rung"); }); }
    function cau(lop, hien) { var d = m.ds[m.nhip]; noi({ en: d.en, vi: d.vi, an_vi: m.bac === "kho" && !hien }, lop); }
    function dat(x, giup) {
      if (khoa || m.xong) return;
      var kq = MGM.lam(m, { k: "soi", mau: x });
      if (kq.bo_qua) return;
      var e = o[kq.hang][kq.i];
      if (!kq.dung) {
        CTP.audio.sfx("sai"); K.lac(nut[x]); khoa = true;
        K.hen(ctx, 600, function () {
          khoa = false;
          if (m.saiNhip >= 3) { noi(tt.loi_giup || { en: "Let me help you with one.", vi: "Để bà giúp một sợi nhé." }, "vui"); dat(MGM.buocDung(m).mau, true); m.saiNhip = 1; return; }
          cau("vui", true);
          if (m.saiNhip === 2) nut[MGM.buocDung(m).mau].classList.add("kt-rung");
        });
        return;
      }
      boRung(); e.innerHTML = ""; to(e, x); CTP.audio.sfx("dat"); if (!giup) CTP.audio.doc(MGM.MAU_SOI[x].en);
      ve();
      if (!kq.het) return;
      khoa = true; K.tienDo(ctx, m.nhip, sh);
      K.hen(ctx, 500, function () { CTP.audio.sfx("dung"); });
      K.hen(ctx, 1300, function () {
        if (!m.xong) { khoa = false; cau(); return; }
        var c = el("div", "dl-chuon", CHUON); vai.appendChild(c); CTP.audio.sfx("sang"); K.noTai(vai);
        noi(tt.xong || { en: "Look! A dragonfly!", vi: "Nhìn kìa! Một con chuồn chuồn!" });
        K.hen(ctx, 2600, function () { K.thang(ctx, "", tt.doc || m.ds.map(function (d) { return d.en; }).join(" ")); });
      });
    }
    ctx.giup = function () { var h = MGM.buocDung(m); if (h) dat(h.mau, true); };
    ve(); K.tienDo(ctx, 0, sh); cau();
  }, { vi: "Dệt theo lời bà!", en: "Weave the pattern!" });

  // ---------- Chiếc Cân Trước Tòa ----------
  var DEN = {
    chim: '<path d="M16 46Q10 28 30 26Q36 12 50 16Q60 20 56 32L68 30Q76 46 58 58H32Q20 58 16 46z" fill="#c97a46" stroke="#4a2212" stroke-width="3" stroke-linejoin="round"/><circle cx="46" cy="25" r="2.6" fill="#2a0f08"/><path d="M57 23l10 3-10 4z" fill="#f2bd3e" stroke="#4a2212" stroke-width="2"/><path d="M26 42q12-10 24 0q-10 10-24 0z" fill="#a85a2c"/><path d="M14 40Q4 34 8 24Q18 26 18 38" fill="#c97a46" stroke="#4a2212" stroke-width="3"/>',
    thuy_tinh: '<path d="M28 22H54L60 56H22z" fill="#58b98a" stroke="#17543a" stroke-width="3" stroke-linejoin="round" opacity=".92"/><path d="M41 52Q33 42 41 32Q49 42 41 52z" fill="#ffe27a"/><path d="M26 22Q41 8 56 22z" fill="#2f7a58" stroke="#17543a" stroke-width="3"/><path d="M41 12V4" stroke="#17543a" stroke-width="3"/><path d="M53 22l-7 8 10 4" fill="#e8f7ee" stroke="#17543a" stroke-width="2"/><rect x="20" y="56" width="42" height="7" rx="2" fill="#2f7a58" stroke="#17543a" stroke-width="3"/>',
    sat: '<path d="M14 36Q20 58 44 56Q64 54 72 32Q58 40 50 30H22Q14 28 14 36z" fill="#3c3a42" stroke="#15141a" stroke-width="3" stroke-linejoin="round"/><path d="M14 34Q2 34 6 46Q10 52 20 48" fill="none" stroke="#15141a" stroke-width="4"/><path d="M28 30Q36 18 46 30" fill="#55525e" stroke="#15141a" stroke-width="3"/><path d="M30 58H52V64H30z" fill="#3c3a42" stroke="#15141a" stroke-width="3"/><path d="M60 20q-6-6 0-12M68 22q-6-7 0-14" stroke="#15141a" stroke-width="3" fill="none" opacity=".6"/>',
    duong: '<path d="M12 64L46 22" stroke="#7a4a1c" stroke-width="6" stroke-linecap="round"/><path d="M46 22h10v6" fill="none" stroke="#4a2a0c" stroke-width="3"/><path d="M46 30H68L72 54H42z" fill="#ffe08a" stroke="#4a2a0c" stroke-width="3" stroke-linejoin="round"/><path d="M44 30Q57 18 70 30z" fill="#c98b3e" stroke="#4a2a0c" stroke-width="3"/><path d="M57 30V54" stroke="#4a2a0c" stroke-width="2.4"/><rect x="40" y="54" width="34" height="6" fill="#c98b3e" stroke="#4a2a0c" stroke-width="2.6"/>',
    thiec: '<path d="M20 30H52V58H20z" fill="#b9c2cc" stroke="#48525e" stroke-width="3" stroke-linejoin="round"/><path d="M52 50Q66 50 62 38Q58 28 72 24" fill="none" stroke="#48525e" stroke-width="7"/><path d="M52 50Q66 50 62 38Q58 28 72 24" fill="none" stroke="#b9c2cc" stroke-width="3"/><path d="M18 30Q36 14 54 30z" fill="#9aa5b1" stroke="#48525e" stroke-width="3"/><path d="M20 38Q6 40 12 50Q16 54 20 50" fill="none" stroke="#48525e" stroke-width="3.4"/>'
  };
  T.them("giao_keo", function (ctx, m) {
    var tt = ctx.tt, khoa = false;
    var hang = el("div", "gk-hang"), to = el("div", "gk-to"), can = el("div", "gk-can"), khai = el("div", "gk-to gk-khai"), ds = el("div", "gk-nguoi"), nut = el("button", "ts-xong gk-dat", esc(U.t({ vi: "Đặt lên cân", en: "Weigh it" })));
    can.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 14V104M38 108H82" stroke="#c98a2c" stroke-width="8" stroke-linecap="round"/><g class="gk-don"><path d="M14 26H106" stroke="#f2c25a" stroke-width="7" stroke-linecap="round"/><path d="M14 26L4 62M14 26L26 62M106 26L94 62M106 26L118 62" stroke="#d8a24a" stroke-width="2.2"/><path d="M0 62H30Q26 76 15 76Q4 76 0 62zM90 62H120Q116 76 105 76Q94 76 90 62z" fill="#e8a93a" stroke="#7d4c18" stroke-width="2"/></g><circle cx="60" cy="24" r="9" fill="#ffe09a" stroke="#8a5518" stroke-width="3"/></svg>';
    hang.appendChild(to); hang.appendChild(can); hang.appendChild(khai);
    ctx.san.appendChild(hang); ctx.san.appendChild(ds);
    var don = can.querySelector(".gk-don"), o = m.ng.map(function (n, i) {
      var b = el("button", "gk-ai", nguoiHinh(ctx, n.nguoi) + "<b>" + esc(tenNguoi(ctx, n.nguoi)) + "</b>");
      b.onclick = function () { nghe(i); };
      ds.appendChild(b); return b;
    });
    ds.appendChild(nut);
    ctx.loi.textContent = U.t(tt.huong_dan || { vi: "Ai đã đổi ngọn đèn trong giao kèo? Chạm vào từng người để nghe, rồi đặt lời khai đúng lên cân.", en: "Who traded the lamp on the paper? Tap each person to listen. Then weigh the right words." });
    function danh(s, cum) { s = esc(s); cum = cum && esc(cum); return cum && s.indexOf(cum) >= 0 ? s.replace(cum, "<mark>" + cum + "</mark>") : s; }
    function hai(c, cum) { return '<div class="kt-en">' + danh(c.en, cum) + "</div>" + (CTP.coViet() && c.vi ? '<div class="kt-vi">' + esc(c.vi) + "</div>" : ""); }
    function loa(cha, c, ai) { var b = el("button", "nut-tron kt-loa emoji", "🔊"); b.onclick = function () { CTP.audio.doc(c.en, ai); }; cha.appendChild(b); }
    function veTo(giau) {
      var c = m.ds[giau ? m.nhip - 1 : m.nhip], soi = m.saiNhip >= 2 && c.dau;
      to.innerHTML = '<div class="gk-dau"><svg viewBox="0 0 80 68" aria-hidden="true">' + (DEN[c.hinh] || DEN.sat) + '</svg><div><b class="gk-so">No. ' + c.so + "</b>" + hai(c.den, soi && c.dau[0]) + "</div></div>" +
        '<div class="gk-muc">' + esc(U.t({ vi: "Ông ta đã nói", en: "He said" })) + '</div>' + hai(c.loi) +
        '<div class="gk-giau' + (giau ? " gk-hien" : "") + '"><div class="gk-muc">' + esc(U.t({ vi: "Điều ông ta bỏ trắng", en: "What he left blank" })) + "</div>" + (giau ? hai(c.giau) : '<div class="gk-trong"></div>') + "</div>";
      loa(to, c.loi, "doi_den");
    }
    function veKhai() {
      var n = m.ng[m.chon], c = m.ds[m.nhip];
      khai.classList.toggle("gk-cho", !n);
      if (n) { khai.innerHTML = '<div class="gk-muc">' + esc(tenNguoi(ctx, n.nguoi)) + "</div>" + hai(n.khai, m.saiNhip >= 2 && c.dau && n.so === c.so && c.dau[1]); loa(khai, n.khai, n.nguoi); }
      else khai.innerHTML = '<div class="gk-hoi">' + esc(U.t({ vi: "Ai đã đổi ngọn đèn này? Chạm vào một người để nghe lời khai.", en: "Who traded this lamp? Tap a person to listen." })) + "</div>";
      nut.disabled = !n; o.forEach(function (b, i) { b.classList.toggle("gk-chon", i === m.chon); b.classList.toggle("gk-roi", m.ng[i].xong); });
      nghieng(-11);
    }
    function nghieng(d) { don.setAttribute("transform", "rotate(" + d + " 60 24)"); can.classList.toggle("gk-bang", !d); }
    function nghe(i) { if (khoa || m.xong) return; var kq = MGM.lam(m, { k: "nghe", i: i }); if (kq.bo_qua) return; CTP.audio.sfx("cham"); o.forEach(function (b) { b.classList.remove("kt-rung"); }); veKhai(); CTP.audio.doc(m.ng[i].khai.en, m.ng[i].nguoi); }
    function dat() {
      if (khoa || m.xong) return;
      var kq = MGM.lam(m, { k: "dat" });
      if (kq.bo_qua) return;
      khoa = true; nut.disabled = true;
      if (kq.dung) {
        nghieng(0); CTP.audio.sfxHoac("chuong", "dung"); K.noTai(can); K.tienDo(ctx, m.nhip, m.ds.length); veTo(true);
        K.hen(ctx, 500, function () { CTP.audio.doc(m.ds[m.nhip - 1].giau.en, tt.nguoi); });
        K.hen(ctx, 3200, function () { if (m.xong) { K.thang(ctx, "", tt.doc || m.ds[m.nhip - 1].giau.en); return; } khoa = false; veTo(); veKhai(); CTP.audio.doc(m.ds[m.nhip].den.en, tt.nguoi); });
        return;
      }
      CTP.audio.sfx("sai"); nghieng(16); K.lac(khai);
      var l = kq.ng.loi_sai || tt.loi_sai || { en: "That was a different lamp. Look at the paper again.", vi: "Đó là ngọn đèn khác. Nhìn lại tờ giao kèo nhé." };
      khai.innerHTML = '<div class="gk-hoi">' + hai(l) + "</div>"; CTP.audio.doc(l.en, kq.ng.loi_sai ? kq.ng.nguoi : tt.nguoi);
      K.hen(ctx, 2600, function () {
        khoa = false; veTo(); veKhai();
        if (m.saiNhip < 2) return;
        var h = MGM.buocDung(m);
        if (m.saiNhip === 2) o[h.i].classList.add("kt-rung"); else { nghe(h.i); khoa = true; K.hen(ctx, 2200, function () { khoa = false; dat(); }); }
      });
    }
    nut.onclick = dat;
    ctx.giup = function () { var h = MGM.buocDung(m); if (!h) return; if (h.k === "nghe") nghe(h.i); else dat(); };
    veTo(); veKhai(); K.tienDo(ctx, 0, m.ds.length); CTP.audio.doc(m.ds[0].den.en, tt.nguoi);
  }, { vi: "Ai đã đổi ngọn đèn này?", en: "Who traded this lamp?" });

  // ---------- Một Nghìn Lẻ Một Ngọn Đèn ----------
  T.them("nghin_den", function (ctx, m) {
    var tt = ctx.tt, khoa = false, v = K.vungChoi(), sh = m.o.length / 4, tong = 1, i;
    var hang = el("div", "nd-hang"), luoi = el("div", "nd-luoi"), ben = el("div", "nd-ben"), dem = el("div", "nd-dem"), the = el("div", "nd-the");
    var caoTong = v.h - (thap() ? 6 : 24), co = Math.floor(Math.min(caoTong / sh - 6, (v.w * 0.54) / 4 / 1.12 - 6, 150)), o = [];
    luoi.style.width = (Math.floor(co * 1.12) + 6) * 4 + 2 + "px";
    for (i = 0; i < m.o.length; i++) (function (i) {
      var x = m.o[i], n = "", e;
      for (var k = 0; k < 6; k++) n += "<i></i>";                        // xóm nhỏ quanh ô cửa: sáu ô đèn con
      e = el("button", "nd-o", '<span class="nd-xom">' + n + '</span><span class="nd-cua">' + nguoiHinh(ctx, x.nguoi) + "</span>");
      e.style.width = Math.floor(co * 1.12) + "px"; e.style.height = co + "px"; e.setAttribute("data-i", String(i));
      e.setAttribute("aria-label", tenNguoi(ctx, x.nguoi));
      e.onclick = function () { chon(i); };
      luoi.appendChild(e); o.push(e);
    })(i);
    ben.appendChild(dem); ben.appendChild(the); hang.appendChild(luoi); hang.appendChild(ben); ctx.san.appendChild(hang);
    ctx.loi.textContent = U.t(tt.huong_dan || { vi: "Chọn một ô cửa cạnh ngọn đèn đang sáng. Chọn đúng nghĩa của từ để thắp đèn cho bạn ấy.", en: "Pick a window next to a lit one. Choose the right meaning to light its lamp." });
    function soDen(n) { return Math.round(1 + (n / tt.o.length) * 1000); }
    function chay(toi) {                                                 // con số chạy dần tới số đèn mới
      var tu = tong, b = 0; tong = toi;
      (function buoc() { b++; dem.innerHTML = "<b>" + Math.round(tu + (toi - tu) * Math.min(1, b / 14)) + "</b> / 1001"; if (b < 14) K.hen(ctx, 45, buoc); })();
    }
    function ve() {
      o.forEach(function (e, i) { e.classList.toggle("nd-sang", m.o[i].sang); e.classList.toggle("nd-ke", !m.xong && !m.o[i].sang && MGM.keDen(m, i)); e.classList.toggle("nd-chon", i === m.chon); });
    }
    function chao(x, im) {
      the.innerHTML = '<div class="nd-chao"><div class="nd-mat">' + nguoiHinh(ctx, x.nguoi) + '</div><div><div class="kt-en">' + esc(x.chao.en) + "</div>" + (CTP.coViet() ? '<div class="kt-vi">' + esc(x.chao.vi) + "</div>" : "") + "</div></div>";
      if (!im) CTP.audio.doc(x.chao.en, x.nguoi);
    }
    function hoi() {
      var x = m.o[m.chon];
      the.innerHTML = "";
      var t = el("div", "nd-tu", "<b>" + esc(x.tu) + "</b>"), l = el("button", "nut-tron kt-loa emoji", "🔊");
      l.onclick = function () { CTP.audio.doc(x.tu.toLowerCase()); };
      t.appendChild(l); the.appendChild(t);
      x.nghia.forEach(function (y, j) {
        var b = el("button", "nd-nghia" + (y.bo ? " nd-bo" : ""), esc(y.vi));
        b.setAttribute("data-j", String(j));
        b.onclick = function () { nghia(j); };
        the.appendChild(b);
      });
    }
    function chon(i) {
      if (khoa || m.xong) return;
      var kq = MGM.lam(m, { k: "chon", i: i });
      if (kq.bo_qua) return;
      if (kq.xa) { CTP.audio.sfx("cham"); K.lac(o[i]); o.forEach(function (e) { if (e.classList.contains("nd-ke")) K.noTai(e); }); return; }
      CTP.audio.sfx("cham"); ve(); hoi(); CTP.audio.doc(m.o[i].tu.toLowerCase());
    }
    function nghia(j) {
      if (khoa || m.xong) return;
      var i = m.chon, kq = MGM.lam(m, { k: "nghia", j: j });
      if (kq.bo_qua) return;
      if (!kq.dung) {
        CTP.audio.sfx("sai"); K.lac(the.querySelector('[data-j="' + j + '"]')); khoa = true;
        K.hen(ctx, 600, function () { khoa = false; hoi(); CTP.audio.doc(m.o[i].tu.toLowerCase()); });
        return;
      }
      CTP.audio.sfx("dung"); ve(); K.noTai(o[i]); K.tienDo(ctx, m.nhip - 1, m.o.length - 1); chay(soDen(m.nhip)); chao(m.o[i]);
      if (m.xong) { khoa = true; K.hen(ctx, 2600, lanHet); }
    }
    function lanHet() {                                                  // ánh sáng tự lan tới những bạn còn lại, rồi cả thành phố
      var k = 0;
      luoi.classList.add("nd-het");
      (function tiep() {
        if (k < m.con.length) { chao(m.con[k], true); CTP.audio.sfx("sang"); k++; chay(soDen(m.nhip + k)); K.hen(ctx, 900, tiep); return; }
        chay(1001); the.innerHTML = '<div class="nd-1001">1001</div>'; CTP.audio.sfx("sang"); K.noTai(hang);
        K.hen(ctx, 1800, function () { K.thang(ctx, U.t({ vi: "Cả một nghìn lẻ một ngọn đèn đều sáng!", en: "All one thousand and one lamps are lit!" }), tt.doc || "One thousand and one lamps!"); });
      })();
    }
    ctx.giup = function () { var h = MGM.buocDung(m); if (!h) return; if (h.k === "chon") chon(h.i); else nghia(h.j); };
    ve(); K.tienDo(ctx, 0, m.o.length - 1); dem.innerHTML = "<b>1</b> / 1001"; chay(soDen(1)); chao(m.o[0]);
  }, { vi: "Thắp sáng một nghìn lẻ một ngọn đèn!", en: "Light one thousand and one lamps!" });
})();
