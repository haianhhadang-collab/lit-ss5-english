// English & Adventures 4 · minigame-s4.js
// Minigame riêng của Season 4 "Vương Quốc Trên Lề", theo luật Mực Mơ (KHUNG.md mục 2):
//   bat_chu – Bắt Mảnh Chữ Bay: Bịch bắt các mảnh chữ bay như bướm trên trang giấy, đúng thứ tự, để Bông ghép thành từ.
//   doc_to  – Đọc To Trước Khi Mực Khô: chữ vừa viết bằng mực tím còn ướt; đọc to đúng âm trước khi mực khô
//             thì thành phép thuật. Không có micro thì "nghe và chọn". Đọc sai, chọn sai, hết giờ: phép thuật lệch
//             thành chuyện buồn cười (BRIDGE thành FRIDGE) rồi viết lại, không bao giờ thua hẳn.
// Mỗi trò hai phần như minigame-s3.js: mô hình thuần (bot chạy trong node) và giao diện.
// Nạp SAU thuthach.js và minigame-s3*.js. Trong node: require("./minigame-s4.js")(M) với M = require("./thuthach.js").

// ==================== Phần 1: mô hình ====================
(function (cai) {
  if (typeof module !== "undefined" && module.exports) module.exports = cai;
  else cai(window.CTP.minigame);
})(function (M) {
  "use strict";
  var T = M.tien, theoBac = T.theoBac;

  // ---------- tiện ích chung của hai trò ----------
  // "tu": một từ ("BRIDGE") hoặc danh sách từ (["DIVE", "DESK"]); bien-dich.py cũng đọc trường này để kiểm từ có trong TU-VUNG
  function dsTu(tt) {
    var t = tt.tu;
    return (typeof t === "string" ? [t] : (t instanceof Array ? t : [])).map(function (w) { return String(w).toUpperCase(); });
  }
  // Trường khai riêng cho từng từ: { "BRIDGE": … } ; khai một từ thì được viết thẳng (không bọc theo từ)
  function rieng(v, w, laMot) {
    if (v === undefined || v === null) return undefined;
    if (typeof v === "object" && !(v instanceof Array) && v[w] !== undefined) return v[w];
    if (laMot && laMot(v)) return v;
    return undefined;
  }
  // Nghĩa tiếng Việt và hình của từ: tt.nghia[W] trước, rồi tới danh sách từ của chương (data.tu)
  function nghiaCua(data, tt, w) {
    var n = rieng(tt.nghia, w, function (x) { return !!x.vi; }) || {}, d = (data && data.tu && data.tu[w]) || {};
    return { vi: n.vi || d.vi || "", icon: n.icon || d.icon || "" };
  }
  // Cắt mảnh mặc định (khi chương chưa khai "manh"): mỗi mảnh 2–3 chữ cái, chia đều
  function catManh(w) {
    if (w.length <= 2) return [w];
    var n = Math.max(2, Math.ceil(w.length / 3)), r = [], i = 0;
    for (var k = 0; k < n; k++) { var dai = Math.round((w.length - i) / (n - k)); r.push(w.slice(i, i + dai)); i += dai; }
    return r;
  }
  function manhCua(data, tt, w) {
    var m = rieng(tt.manh, w, function (x) { return x instanceof Array; }) || (data && data.tu && data.tu[w] && data.tu[w].manh) || catManh(w);
    return m.map(function (x) { return String(x).toUpperCase(); });
  }
  // Chữ cái dễ lẫn (nhìn hoặc nghe): dùng để sinh mảnh nhiễu giống chữ (FR/BR) và thẻ lệch (BRIDGE/FRIDGE)
  var LAN = { B: "FDP", F: "BV", D: "BT", P: "BQ", V: "FW", M: "NW", N: "MH", I: "EY", E: "IA", A: "EO", O: "AU", U: "OV", S: "ZC",
    C: "KS", K: "CG", T: "DF", G: "JC", L: "RI", R: "LB", W: "VM", H: "NK", Y: "IV", J: "GI", Z: "SX", Q: "OP", X: "KZ" };
  function bienThe(s) {                        // mọi chuỗi khác s đúng một chữ cái dễ lẫn, chữ đầu trước
    var r = [];
    for (var i = 0; i < s.length; i++) (LAN[s.charAt(i)] || "").split("").forEach(function (c) { r.push(s.slice(0, i) + c + s.slice(i + 1)); });
    return r;
  }
  M.s4 = { dsTu: dsTu, catManh: catManh, bienThe: bienThe };

  // ---------- A. bat_chu (Bắt Mảnh Chữ Bay) ----------
  // { kieu: "bat_chu", nguoi: "bich", tu: "BRIDGE" hoặc ["DIVE", "DESK"],
  //   manh:  { "DIVE": ["DI", "VE"] }                 (tùy; mặc định lấy manh của từ trong chương, rồi tự cắt 2–3 chữ)
  //   nghia: { "DIVE": { vi: "lặn", icon: "🤿" } }      (tùy; mặc định lấy ở danh sách từ của chương)
  //   nhieu: { de: ["MO"], vua: […], kho: ["FR", …] }  mảnh nhiễu dùng chung; hoặc theo từ { "BRIDGE": { de, vua, kho } }
  //   so_nhieu: { de: 1, vua: 3, kho: 4 }   thiếu mảnh nhiễu thì tự sinh mảnh giống chữ (đổi một chữ cái dễ lẫn)
  //   so_tu: { de: 1, vua: 2, kho: 2 }      (tùy) số từ phải ghép, mặc định tất cả
  //   toc_do: { de: 1, vua: 1, kho: 1 }     (tùy) hệ số tốc độ bay; gốc: dễ 38, vừa 60, khó 92 điểm ảnh mỗi giây
  //   doc: "Dive!" (tùy), thanh_cong: [ … ] }
  // Luật: chạm đúng mảnh kế tiếp thì mảnh bay vào ô; chạm mảnh của từ nhưng chưa tới lượt thì mảnh lắc (tính một lần sai);
  // chạm mảnh nhiễu thì mảnh bị tẩy xoẹt đi (tính một lần sai). Sai ba lần: hiện nút giúp, mảnh đúng sáng lên.
  function nhieuCua(tt, w, bac, manh, r) {
    var n = theoBac(tt.so_nhieu, bac, { de: 1, vua: 3, kho: 4 }) | 0, v = tt.nhieu, ds;
    if (M.laTheoBac(v) || v instanceof Array) ds = theoBac(v, bac);
    else if (v && v[w]) ds = theoBac(v[w], bac);
    ds = (ds || []).map(function (x) { return String(x).toUpperCase(); });
    var them = [];
    manh.forEach(function (p) { bienThe(p).forEach(function (x) { them.push(x); }); });
    T.tron(them, r);
    // bậc dễ: nhiễu khác hẳn (không giống chữ đích) cho bé 6 tuổi; bậc vừa, khó: nhiễu giống chữ
    if (bac === "de") them = ["MO", "TA", "LU", "PI", "GO", "SA", "KE"].filter(function (x) { return manh.indexOf(x) < 0 && w.indexOf(x) < 0; });
    var r2 = [];
    ds.concat(them).forEach(function (x) { if (x && manh.indexOf(x) < 0 && r2.indexOf(x) < 0) r2.push(x); });
    return r2.slice(0, Math.max(0, n));
  }
  function napBat(m) {
    var w = m.ds[m.nhip], c = m.ct[w];
    m.tu = w; m.manh = c.manh; m.vi = c.vi; m.icon = c.icon; m.da = 0; m.saiNhip = 0; m.cho = false;
    var bay = c.manh.map(function (p, i) { return { chu: p, la: i, bat: false, tay: false }; })
      .concat(nhieuCua(m.tt, w, m.bac, c.manh, m.r).map(function (p) { return { chu: p, la: -1, bat: false, tay: false }; }));
    m.bay = T.tron(bay, m.r);
  }
  M.them("bat_chu", {
    tao: function (data, tt, bac, r) {
      var ds = dsTu(tt), n = theoBac(tt.so_tu, bac, ds.length) | 0, ct = {};
      ds = ds.slice(0, Math.max(1, Math.min(n || ds.length, ds.length)));
      ds.forEach(function (w) { var g = nghiaCua(data, tt, w); ct[w] = { manh: manhCua(data, tt, w), vi: g.vi, icon: g.icon }; });
      var m = { ds: ds, ct: ct, nhip: 0, sai: 0, saiNhip: 0, xong: false, tt: tt, bac: bac, r: r,
        toc: (theoBac(tt.toc_do, bac, 1) || 1) * ({ de: 38, vua: 60, kho: 92 })[bac],
        bong: bac === "de",                                   // bậc dễ: chữ mờ trong ô làm mẫu
        sang_sau: ({ de: 0, vua: 1, kho: 2 })[bac] };         // mảnh đúng sáng lên sau từng này lần sai ở từ đang ghép
      napBat(m);
      return m;
    },
    // hd: {k:"bat", i} chạm mảnh thứ i đang bay ; {k:"tiep"} sang từ sau (giao diện gọi sau khi khoe từ vừa ghép)
    lam: function (m, hd) {
      if (m.xong) return { bo_qua: true };
      if (m.cho) {
        if (hd.k !== "tiep") return { bo_qua: true };
        m.nhip++; napBat(m); return { sang: true };
      }
      var p = hd.k === "bat" ? m.bay[hd.i] : null;
      if (!p || p.bat || p.tay) return { bo_qua: true };
      if (p.chu === m.manh[m.da]) {
        p.bat = true; p.o = m.da; m.da++; m.saiNhip = 0;
        if (m.da < m.manh.length) return { dung: true, o: p.o };
        if (m.nhip + 1 >= m.ds.length) { m.xong = true; } else m.cho = true;
        return { dung: true, o: p.o, het_tu: true, tu: m.tu };
      }
      m.sai++; m.saiNhip++;
      if (p.la >= 0) return { dung: false, som: true };       // mảnh của từ nhưng chưa tới lượt: giữ lại
      p.tay = true;
      return { dung: false, tay: true };
    },
    dung: function (m) {
      if (m.cho) return { k: "tiep" };
      for (var i = 0; i < m.bay.length; i++) { var p = m.bay[i]; if (!p.bat && !p.tay && p.chu === m.manh[m.da]) return { k: "bat", i: i }; }
      return null;
    },
    bua: function (m, r) {
      if (m.cho) return { k: "tiep" };
      var con = [];
      m.bay.forEach(function (p, i) { if (!p.bat && !p.tay) con.push(i); });
      return { k: "bat", i: con[Math.floor(r() * con.length)] };
    },
    tuCua: function (tt) { return dsTu(tt); },
    kiem: function (data, tt) {
      var l = [], ds = dsTu(tt);
      if (!ds.length) return ["bat_chu: cần tu (một từ hoặc danh sách từ)"];
      ds.forEach(function (w) {
        if (!/^[A-Z]+$/.test(w)) l.push("bat_chu: từ " + w + " chỉ được có chữ cái A–Z");
        var mh = manhCua(data, tt, w);
        if (mh.join("") !== w) l.push("bat_chu: mảnh của " + w + " ghép lại thành " + mh.join("") + ", không khớp từ");
        if (mh.length < 2) l.push("bat_chu: " + w + " cần ít nhất 2 mảnh");
        mh.forEach(function (p) { if (p.length > 4) l.push("bat_chu: mảnh " + p + " của " + w + " dài quá 4 chữ cái"); });
        if (!nghiaCua(data, tt, w).vi) l.push("bat_chu: thiếu nghĩa tiếng Việt của " + w + " (khai nghia hoặc có trong danh sách từ)");
      });
      ["de", "vua", "kho"].forEach(function (b) { if (!(theoBac(tt.so_nhieu, b, { de: 1, vua: 3, kho: 4 }) >= 0)) l.push("bat_chu: so_nhieu bậc " + b + " phải là số"); });
      return l;
    }
  });

  // ---------- B. doc_to (Đọc To Trước Khi Mực Khô) ----------
  // { kieu: "doc_to", nguoi: "bich", tu: "BRIDGE" hoặc ["DIVE", "DESK"],
  //   nghia: { "BRIDGE": { vi: "cây cầu", icon: "🌉" } }                    (tùy, như bat_chu)
  //   lech:  { en: "FRIDGE", vi: "cái tủ lạnh", icon: "🧊", cau: { en, vi } }   một từ thì khai thẳng; nhiều từ thì { "DIVE": {…}, … }
  //   the_sai: { "BRIDGE": ["BRIGHT"] } hoặc ["BRIGHT"] (tùy) thẻ lạc thêm cho chế độ nghe và chọn; thiếu thì tự sinh
  //   nghe_duoc: { "DESK": ["desks", "disk"] }  (tùy) những cách máy nhận giọng hay nghe ra mà vẫn tính đúng
  //   giay: { de: 14, vua: 11, kho: 8 }        thời gian mực khô (giây)
  //   lech_truoc: true (tùy)                   lần đọc đầu dựng sẵn thành lệch theo kịch bản (không tính sai), rồi bé đọc lại
  //   doc: "Bridge!" (tùy), thanh_cong: [ … ] }
  // Hai chế độ cùng một mô hình: "noi" (bấm micro đọc to) và "chon" (máy đọc, bé chọn 1 trong 3 thẻ). Giao diện tự chọn chế độ.
  // Hành động: {k:"noi", nghe:[các câu máy nghe được]} ; {k:"chon", i} ; {k:"het_gio"} ; {k:"lai"} viết lại sau khi lệch ; {k:"tiep"} sang từ sau
  function chu(s) { return String(s || "").toLowerCase().replace(/[^a-z' ]+/g, " ").replace(/'/g, "").replace(/\s+/g, " ").trim(); }
  function lev(a, b) {
    var i, j, prev, cur = [];
    for (j = 0; j <= b.length; j++) cur[j] = j;
    for (i = 1; i <= a.length; i++) {
      prev = cur.slice(); cur[0] = i;
      for (j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
    }
    return cur[b.length];
  }
  // So khớp mềm lời máy nghe được với từ đích. nghe: các câu (mọi phương án máy đưa); lech: các từ lệch (FRIDGE…);
  // them: cách nghe khác vẫn tính đúng. Trả { kq: "dung" | "lech" | "khong_ro", lech: từ lệch nghe ra, nghe: câu đã xét }
  function khopGiong(nghe, tu, lech, them) {
    var w = chu(tu), L = (lech || []).map(chu), ok = [w, w + "s", w + "es"].concat((them || []).map(chu));
    var toTuLech = null, gan = null, cau = "";
    (nghe || []).forEach(function (c) {
      var s = chu(c), tk = s.split(" ").filter(Boolean), dinh = s.replace(/ /g, "");
      if (!s) return;
      cau = cau || s;
      if (gan === "dung") return;
      if (tk.some(function (x) { return ok.indexOf(x) >= 0; }) || (w.length >= 4 && dinh === w)) { gan = "dung"; cau = s; return; }
      for (var i = 0; i < L.length; i++) if (tk.indexOf(L[i]) >= 0 || dinh === L[i]) { toTuLech = toTuLech || lech[i]; cau = s; }
      // gần đúng: sai một chữ (từ dài từ 6 chữ: hai chữ), và gần từ đích hơn mọi từ lệch
      var cho = w.length >= 6 ? 2 : w.length >= 4 ? 1 : 0;
      tk.forEach(function (x) {
        var d = lev(x, w);
        if (d > cho || x.length < 3) return;
        if (L.some(function (y) { return lev(x, y) < d; })) return;          // hòa thì nghiêng về từ đích
        gan = "dung"; cau = s;
      });
    });
    if (gan === "dung") return { kq: "dung", nghe: cau };
    if (toTuLech) return { kq: "lech", lech: toTuLech, nghe: cau };
    return { kq: "khong_ro", nghe: cau };
  }
  M.khopGiong = khopGiong;
  function lechCua(tt, w, mot) {
    var x = rieng(tt.lech, w, function (v) { return !!v.en; });
    if (!x && mot && tt.lech && tt.lech.en) x = tt.lech;
    return x ? { en: String(x.en).toUpperCase(), vi: x.vi || "", icon: x.icon || "", cau: x.cau || null } : null;
  }
  function napDoc(m) {
    var w = m.ds[m.nhip], c = m.ct[w], the = [{ en: w, vi: c.vi, icon: c.icon, dung: true }], co = [w];
    if (c.lech) { the.push({ en: c.lech.en, vi: c.lech.vi, icon: c.lech.icon, cau: c.lech.cau, la_lech: true }); co.push(c.lech.en); }
    c.the_sai.concat(T.tron(bienThe(w), m.r)).forEach(function (x) {
      var o = typeof x === "string" ? { en: x } : x, e = String(o.en || "").toUpperCase();
      if (the.length >= m.so_the || !e || co.indexOf(e) >= 0) return;
      co.push(e); the.push({ en: e, vi: o.vi || "", icon: o.icon || "", cau: o.cau || null });
    });
    m.tu = w; m.vi = c.vi; m.icon = c.icon; m.lech = c.lech; m.nghe_duoc = c.nghe_duoc;
    m.the = T.tron(the, m.r); m.lan = 0; m.saiNhip = 0; m.cho = false; m.cho_lai = false;
  }
  M.them("doc_to", {
    tao: function (data, tt, bac, r, opt) {
      var ds = dsTu(tt), ct = {}, mot = ds.length === 1;
      ds.forEach(function (w) {
        var g = nghiaCua(data, tt, w), ts = rieng(tt.the_sai, w, function (v) { return v instanceof Array; });
        if (!ts && mot && tt.the_sai instanceof Array) ts = tt.the_sai;
        var nd = rieng(tt.nghe_duoc, w, function (v) { return v instanceof Array; });
        if (!nd && mot && tt.nghe_duoc instanceof Array) nd = tt.nghe_duoc;
        ct[w] = { vi: g.vi, icon: g.icon, lech: lechCua(tt, w, mot), the_sai: ts || [], nghe_duoc: nd || [] };
      });
      var m = { ds: ds, ct: ct, nhip: 0, sai: 0, saiNhip: 0, xong: false, r: r, bac: bac,
        che: (opt && opt.che) || "noi",
        giay: Number(theoBac(tt.giay, bac, { de: 14, vua: 11, kho: 8 })) || 10,
        so_the: theoBac(tt.so_the, bac, 3) | 0 || 3 };
      napDoc(m);
      return m;
    },
    lam: function (m, hd) {
      if (m.xong || !hd) return { bo_qua: true };
      if (m.cho_lai) {
        if (hd.k !== "lai") return { bo_qua: true };
        m.cho_lai = false; m.lan++; return { lai: true };
      }
      if (m.cho) {
        if (hd.k !== "tiep") return { bo_qua: true };
        m.nhip++; napDoc(m); return { sang: true };
      }
      var lech = null;
      if (hd.k === "noi") {
        var k = khopGiong(hd.nghe, m.tu, m.the.filter(function (x) { return !x.dung; }).map(function (x) { return x.en; }), m.nghe_duoc);
        if (k.kq === "khong_ro") return { khong_ro: true, nghe: k.nghe };
        if (k.kq === "lech") lech = m.the.filter(function (x) { return x.en === String(k.lech).toUpperCase(); })[0] || { en: String(k.lech).toUpperCase() };
      } else if (hd.k === "chon") {
        var t = m.the[hd.i];
        if (!t) return { bo_qua: true };
        if (!t.dung) lech = t;
      } else if (hd.k === "het_gio") {
        m.sai++; m.saiNhip++; m.cho_lai = true;
        return { dung: false, het_gio: true, lech: m.lech ? m.the.filter(function (x) { return x.la_lech; })[0] : null };
      } else return { bo_qua: true };
      if (lech) { m.sai++; m.saiNhip++; m.cho_lai = true; return { dung: false, lech: lech }; }
      var w = m.tu;
      if (m.nhip + 1 >= m.ds.length) m.xong = true; else m.cho = true;
      return { dung: true, het_tu: true, tu: w };
    },
    dung: function (m) {
      if (m.cho_lai) return { k: "lai" };
      if (m.cho) return { k: "tiep" };
      if (m.che === "noi") return { k: "noi", nghe: [m.tu.toLowerCase()] };
      for (var i = 0; i < m.the.length; i++) if (m.the[i].dung) return { k: "chon", i: i };
      return null;
    },
    bua: function (m, r) {
      if (m.cho_lai) return { k: "lai" };
      if (m.cho) return { k: "tiep" };
      var x = r();
      if (x < 0.25) return { k: "het_gio" };
      if (x < 0.5) return { k: "noi", nghe: [T.chonR(m.the, r).en.toLowerCase()] };
      if (x < 0.6) return { k: "noi", nghe: ["hello"] };
      return { k: "chon", i: Math.floor(r() * m.the.length) };
    },
    tuCua: function (tt) { return dsTu(tt); },
    kiem: function (data, tt) {
      var l = [], ds = dsTu(tt), mot = ds.length === 1;
      if (!ds.length) return ["doc_to: cần tu (một từ hoặc danh sách từ)"];
      ds.forEach(function (w) {
        if (!/^[A-Z]+$/.test(w)) l.push("doc_to: từ " + w + " chỉ được có chữ cái A–Z");
        if (!nghiaCua(data, tt, w).vi) l.push("doc_to: thiếu nghĩa tiếng Việt của " + w);
        var lc = lechCua(tt, w, mot);
        if (lc && (!lc.vi || lc.en === w)) l.push("doc_to: lech của " + w + " cần en khác từ đích và có vi");
      });
      ["de", "vua", "kho"].forEach(function (b) {
        var g = Number(theoBac(tt.giay, b, { de: 14, vua: 11, kho: 8 }));
        if (!(g >= 4 && g <= 30)) l.push("doc_to: giay bậc " + b + " phải từ 4 tới 30 giây");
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

  // ---------- kiểu dáng (gói trong tệp này để không phải sửa tệp css chung) ----------
  var CSS = [
    // trang giấy kẻ dòng, mực tím
    ".s4-giay{position:relative;border-radius:14px;background:#fbf6e8 repeating-linear-gradient(0deg,transparent 0 33px,#d9e4f2 33px 35px);box-shadow:inset 0 0 0 2px #e3d6b4,inset 0 0 26px rgba(160,130,70,.18);overflow:hidden;touch-action:none}",
    ".s4-giay:before{content:'';position:absolute;left:46px;top:0;bottom:0;width:2px;background:#f2b6b6;opacity:.8}",
    ".s4-dau{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;margin:0 0 8px}.s4-dau>*{margin:0 5px}",
    ".s4-mat .emoji{margin-right:8px}.s4-mat{display:flex;align-items:center;padding:6px 14px;border-radius:14px;background:rgba(255,255,255,.1);color:#fff6dc;font-size:22px;font-weight:700}",
    ".s4-mat .emoji{font-size:32px;line-height:1}",
    ".s4-loa{width:52px;height:52px;font-size:24px}",
    // bat_chu: ô mảnh, mảnh bay
    ".bc-o-hang{display:flex;justify-content:center;flex-wrap:wrap}",
    ".bc-o{margin:0 4px;min-width:64px;height:58px;padding:0 10px;box-sizing:border-box;border-radius:12px;border:3px dashed #c9b6ff;background:rgba(255,255,255,.08);color:rgba(220,205,255,.45);font:800 30px/52px 'Nunito',system-ui,sans-serif;letter-spacing:2px;text-align:center}",
    ".bc-o.ke{border-color:#ffd36a;box-shadow:0 0 12px rgba(255,211,106,.6)}",
    ".bc-o.co{border:3px solid #8a5cf0;background:#fbf6e8;color:#5b2aa8;text-shadow:0 1px 0 #fff}",
    ".bc-o.xong{background:#fff3c2;border-color:#ffd36a;color:#4b1f96;animation:kt-sang .5s}",
    ".bc-san{margin:10px auto 0}",
    ".bc-manh{position:absolute;left:0;top:0;min-width:72px;height:60px;padding:0 14px;box-sizing:border-box;border:none;border-radius:18px 22px 16px 24px;cursor:pointer;",
    "background:radial-gradient(circle at 30% 25%,#fff,#efe3ff 60%,#d9c6ff);box-shadow:0 4px 0 #9a7fd8,0 6px 14px rgba(60,30,120,.28);color:#4b1f96;font:800 30px/60px 'Nunito',system-ui,sans-serif;letter-spacing:2px;will-change:transform;touch-action:none;user-select:none;-webkit-user-select:none}",
    ".bc-manh:after{content:'';position:absolute;left:-10px;top:14px;width:16px;height:26px;border-radius:50%;background:rgba(200,180,255,.55);transform:rotate(-20deg)}",
    ".bc-manh.goi-y{box-shadow:0 0 0 4px #ffd36a,0 0 22px 6px rgba(255,211,106,.85);background:radial-gradient(circle at 30% 25%,#fff,#fff3c2 70%,#ffe08a)}",
    ".bc-manh.lac{animation:lac .4s}",
    ".bc-manh.tay{pointer-events:none;animation:bc-tay .75s forwards}",
    "@keyframes bc-tay{0%{clip-path:inset(0 0 0 0)}20%{transform:var(--vt) rotate(-6deg)}100%{clip-path:inset(0 0 0 100%);opacity:.2;transform:var(--vt) rotate(4deg) scale(.9)}}",
    ".bc-tay-vun{position:absolute;width:44px;height:22px;border-radius:6px;background:linear-gradient(90deg,#f7a1b5 0 60%,#7ec2e8 60%);box-shadow:0 2px 0 #b06078;pointer-events:none;animation:bc-quet .75s forwards}",
    "@keyframes bc-quet{0%{transform:translate(-10px,0) rotate(-12deg);opacity:1}100%{transform:translate(70px,6px) rotate(10deg);opacity:0}}",
    ".bc-manh.bay-ve{transition:transform .45s ease-in,opacity .45s;opacity:0;pointer-events:none}",
    // doc_to: chữ mực, thanh mực khô, micro, thẻ
    ".dt-giay{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px 16px 12px 58px}",
    ".dt-chu{font:900 76px/1.1 'Nunito',system-ui,sans-serif;letter-spacing:6px;color:#6a2bd1;text-shadow:0 2px 0 rgba(255,255,255,.8),0 0 14px rgba(140,80,240,.45);transition:color .3s,opacity .3s,filter .3s;white-space:nowrap}",
    ".dt-chu.uot{animation:dt-bong 1.6s ease-in-out infinite}",
    "@keyframes dt-bong{0%,100%{text-shadow:0 2px 0 rgba(255,255,255,.8),0 0 10px rgba(140,80,240,.35)}50%{text-shadow:0 2px 0 rgba(255,255,255,.9),0 0 22px rgba(160,100,255,.75)}}",
    ".dt-chu.nhoe{filter:blur(7px)}",
    ".dt-chu.thanh{color:#c98a00;text-shadow:0 0 20px rgba(255,211,106,.95);animation:kt-sang .5s}",
    ".dt-nghia{position:relative;z-index:1;margin-top:2px;font-size:20px;font-weight:700;color:#6b4b2a;text-align:center}",
    ".dt-giot{position:absolute;width:8px;border-radius:0 0 6px 6px;background:linear-gradient(#7a3be0,#a77cf0);opacity:.75;animation:dt-roi 2.4s ease-in infinite}",
    "@keyframes dt-roi{0%{height:0;opacity:.8}70%{height:26px;opacity:.7}100%{height:30px;opacity:0}}",
    ".dt-thanh{position:relative;height:30px;margin:10px auto 4px;border-radius:15px;background:#2b2236;box-shadow:inset 0 0 0 2px #5b4a72;overflow:hidden}",
    ".dt-muc{position:absolute;left:0;top:0;bottom:0;border-radius:15px;background:linear-gradient(90deg,#8a4cf0,#c07cff);transition:background .3s}",
    ".dt-thanh.gap .dt-muc{background:linear-gradient(90deg,#d0463c,#ff9a6a);animation:nhay .5s infinite}",
    ".dt-dem{position:absolute;left:0;right:0;top:0;line-height:30px;text-align:center;color:#fff;font-weight:800;font-size:17px;text-shadow:0 1px 2px #000}",
    ".dt-duoi{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;margin-top:8px}.dt-duoi>*{margin:0 7px}",
    ".dt-mic{min-width:96px;height:96px;border-radius:48px;font-size:44px;line-height:1;padding:0 22px;display:flex;align-items:center}.dt-mic .nhan{margin-left:10px}",
    ".dt-mic .nhan{font-size:18px;font-weight:800;text-align:left;line-height:1.2}",
    ".dt-mic.dang{background:#d0463c;color:#fff;animation:nhay .8s infinite}",
    ".dt-the-hang{display:flex;justify-content:center;flex-wrap:wrap}",
    ".dt-the{margin:4px 6px;min-width:150px;min-height:84px;padding:8px 16px;border-radius:16px;font:800 28px/1.15 'Nunito',system-ui,sans-serif;letter-spacing:2px;display:flex;flex-direction:column;align-items:center;justify-content:center}",
    ".dt-the .emoji{font-size:30px;line-height:1}",
    ".dt-the.goi-y{box-shadow:0 0 0 4px #ffd36a,0 0 20px rgba(255,211,106,.9)}",
    ".dt-lech{display:flex;flex-direction:column;align-items:center;justify-content:center;animation:dt-lac .7s ease-in-out 2;text-align:center}",
    ".dt-giay.dang-lech .dt-chu,.dt-giay.dang-lech>.dt-nghia,.dt-giay.dang-lech .dt-giot{display:none}",
    ".dt-lech>*{margin:2px 0}.dt-lech .emoji{font-size:60px;line-height:1}",
    ".dt-lech .tu{font:900 44px/1 'Nunito',system-ui,sans-serif;letter-spacing:4px;color:#b0306a}",
    ".dt-lech .tu s{color:#8a7aa0;font-size:28px;margin-right:12px}",
    ".dt-lech .cau{font-size:19px;font-weight:700;color:#5a3a1c;max-width:640px}",
    "@keyframes dt-lac{0%,100%{transform:none}25%{transform:rotate(-2deg) scale(1.02)}75%{transform:rotate(2deg) scale(1.02)}}",
    ".s4-noi{display:flex;align-items:center;justify-content:center;margin-bottom:6px}",
    ".s4-noi .hinh{margin-right:10px;width:64px;height:72px;flex:none;font-size:46px;line-height:72px;text-align:center}",
    ".s4-noi .hinh img{width:100%;height:100%;object-fit:contain;object-position:50% 100%}",
    ".s4-noi .bong{flex:1 1 auto;max-width:640px;padding:8px 14px;border-radius:16px;background:#f4e3bf;color:#3a2410;text-align:left}",
    ".s4-noi .bong.vui{background:#ffe2c8}",
    ".s4-noi .en{font-size:20px;font-weight:700;line-height:1.25}.s4-noi .vi{font-size:16px;color:#7a3c2a;margin-top:2px}",
    "@media (max-height:520px){",
    ".bc-o{min-width:52px;height:46px;font-size:24px;line-height:40px}.bc-manh{min-width:64px;height:52px;font-size:25px;line-height:52px}.s4-mat{font-size:17px;padding:2px 10px}.s4-mat .emoji{font-size:24px}",
    ".s4-loa{width:44px;height:44px;font-size:20px}.s4-dau{margin-bottom:4px}.bc-san{margin-top:6px}",
    ".dt-chu{font-size:40px;letter-spacing:4px}.dt-nghia{font-size:15px}.dt-giay{padding:4px 10px 6px 54px}.dt-thanh{height:24px;margin:5px auto 2px}.dt-dem{line-height:24px;font-size:14px}",
    ".dt-mic{min-width:72px;height:68px;font-size:32px;padding:0 14px}.dt-mic .nhan{font-size:14px}.dt-duoi{margin-top:4px}",
    ".dt-the{min-width:118px;min-height:62px;font-size:22px;padding:4px 10px}.dt-the .emoji{font-size:22px}",
    ".dt-lech{flex-direction:row;flex-wrap:wrap}.dt-lech>*{margin:0 6px}.dt-lech .emoji{font-size:34px}.dt-lech .tu{font-size:28px}.dt-lech .tu s{font-size:20px}",
    ".s4-noi{margin-bottom:3px}.s4-noi .hinh{width:44px;height:48px;font-size:32px;line-height:48px}.s4-noi .bong{padding:4px 10px}.s4-noi .en{font-size:16px}.s4-noi .vi{font-size:13px}",
    "}"
  ].join("\n");
  function napCss() {
    if (document.getElementById("css-minigame-s4")) return;
    var s = document.createElement("style"); s.id = "css-minigame-s4"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  // Người nói gọn (hình nhỏ + bong bóng hai thứ tiếng), để màn hình điện thoại nằm ngang còn chỗ chơi
  function nguoiNoi(ctx, cha) {
    var hang = el("div", "s4-noi"), hinh = el("div", "hinh"), bong = el("div", "bong"), hienTai = null;
    var nv = (ctx.data.nhan_vat || {})[ctx.tt.nguoi] || {};
    hinh.innerHTML = nv.tranh ? '<img src="' + esc(K.duongTranh(ctx.data, nv.tranh, "nv")) + '" alt="" draggable="false">' : '<span class="emoji">' + CTP.hinhGoiY(nv.icon || "🧒") + "</span>";
    hang.appendChild(hinh); hang.appendChild(bong);
    (cha || ctx.san).appendChild(hang);
    return function noi(c, lop, im) {
      if (!c) return;
      hienTai = c;
      bong.className = "bong" + (lop ? " " + lop : "");
      bong.innerHTML = '<div class="en">' + esc(c.en || c.vi || "") + "</div>" + (c.en && c.vi && CTP.coViet() ? '<div class="vi">' + esc(c.vi) + "</div>" : "");
      if (!im && c.en) CTP.audio.doc(c.en, ctx.tt.nguoi);
    };
  }
  function nhoMH() { return window.innerHeight <= 520; }

  // ==================== A. Bắt Mảnh Chữ Bay ====================
  T.them("bat_chu", function (ctx, m) {
    napCss();
    var tt = ctx.tt, khoa = false, dau = el("div", "s4-dau"), oHang = el("div", "bc-o-hang"), giay = el("div", "s4-giay bc-san");
    var manh = [], raf = 0, truoc = 0, W = 0, H = 0;
    ctx.san.appendChild(dau); ctx.san.appendChild(giay);
    if (nhoMH()) dau.appendChild(oHang); else ctx.san.insertBefore(oHang, giay);       // màn thấp: nghĩa và ô mảnh chung một hàng
    ctx.san.classList.add("kt-gon");
    var v = K.vungChoi();
    W = Math.min(v.w - 16, 900);
    H = Math.max(120, Math.min(380, v.h - (nhoMH() ? 66 : 150)));
    giay.style.width = W + "px"; giay.style.height = H + "px";

    function huongDan() {
      ctx.loi.textContent = U.t({ vi: "Chạm các mảnh chữ theo đúng thứ tự, mảnh đầu trước, để ghép thành từ “" + (m.vi || "?") + "”. Mảnh lạ sẽ bị tẩy.",
        en: "Tap the flying pieces in order, first piece first, to build the word. Wrong pieces get rubbed out." });
    }
    function veDau() {
      [].slice.call(dau.childNodes).forEach(function (x) { if (x !== oHang) dau.removeChild(x); });
      var mat = el("div", "s4-mat", (m.icon ? '<span class="emoji">' + CTP.hinhGoiY(m.icon) + "</span>" : "") + "<span>" + esc(CTP.coViet() && m.vi ? m.vi : "? ? ?") + "</span>");
      var loa = el("button", "nut-tron s4-loa emoji", "🔊");
      loa.onclick = function () { CTP.audio.sfx("nut"); CTP.audio.doc(m.tu.toLowerCase()); };
      dau.insertBefore(loa, dau.firstChild); dau.insertBefore(mat, loa);
    }
    function veO() {
      oHang.innerHTML = "";
      m.manh.forEach(function (p, i) {
        var o = el("div", "bc-o" + (i < m.da ? " co" : "") + (i === m.da ? " ke" : ""), i < m.da || m.bong ? esc(p) : "");
        o.style.minWidth = (nhoMH() ? 26 : 32) * p.length + 24 + "px";
        o.setAttribute("data-o", String(i));
        oHang.appendChild(o);
      });
      K.tienDo(ctx, m.nhip + (m.cho || m.xong ? 1 : 0), m.ds.length);
    }
    function goiY() {
      var h = MGM.buocDung(m);
      manh.forEach(function (x) { x.e.classList.remove("goi-y"); });
      if (h && h.k === "bat" && m.saiNhip >= m.sang_sau && manh[h.i]) manh[h.i].e.classList.add("goi-y");
    }
    // dựng các mảnh bay: đặt rải khắp trang, mỗi mảnh một hướng chéo
    function veManh() {
      giay.innerHTML = ""; manh = [];
      var n = m.bay.length, cot = Math.ceil(Math.sqrt(n * W / H)), hang = Math.ceil(n / cot), cho = [];
      for (var i = 0; i < cot * hang; i++) cho.push(i);
      cho.sort(function () { return Math.random() - 0.5; });
      m.bay.forEach(function (p, i) {
        var e = el("button", "bc-manh", esc(p.chu));
        e.setAttribute("data-i", String(i));
        e.addEventListener("pointerdown", function (ev) { ev.preventDefault(); bat(i); });
        giay.appendChild(e);
        var w = e.offsetWidth || 80, h = e.offsetHeight || 60, o = cho[i], gx = (o % cot + 0.5) * W / cot, gy = (Math.floor(o / cot) + 0.5) * H / hang;
        var goc = (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.7) + (Math.random() < 0.5 ? 0 : Math.PI);
        manh.push({ e: e, w: w, h: h, x: Math.max(0, Math.min(W - w, gx - w / 2)), y: Math.max(0, Math.min(H - h, gy - h / 2)),
          vx: Math.cos(goc) * m.toc, vy: Math.sin(goc) * m.toc, pha: Math.random() * 6, song: true });
      });
      dat(0);
      goiY();
    }
    function dat(t) {
      manh.forEach(function (q) {
        if (!q.song) return;
        var vt = "translate(" + q.x.toFixed(1) + "px," + q.y.toFixed(1) + "px) rotate(" + (Math.sin(t / 700 + q.pha) * 5).toFixed(1) + "deg)";
        q.e.style.transform = vt; q.e.style.setProperty("--vt", "translate(" + q.x.toFixed(1) + "px," + q.y.toFixed(1) + "px)");
      });
    }
    function buoc(t) {
      raf = requestAnimationFrame(buoc);
      var dt = Math.min(0.05, truoc ? (t - truoc) / 1000 : 0); truoc = t;
      var song = manh.filter(function (q) { return q.song; });
      song.forEach(function (q) {
        q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.x < 0) { q.x = 0; q.vx = Math.abs(q.vx); } if (q.x > W - q.w) { q.x = W - q.w; q.vx = -Math.abs(q.vx); }
        if (q.y < 0) { q.y = 0; q.vy = Math.abs(q.vy); } if (q.y > H - q.h) { q.y = H - q.h; q.vy = -Math.abs(q.vy); }
      });
      // hai mảnh chạm nhau thì nảy ra, để mảnh không che nhau lâu
      for (var a = 0; a < song.length; a++) for (var b = a + 1; b < song.length; b++) {
        var p = song[a], q = song[b], dx = (p.x + p.w / 2) - (q.x + q.w / 2), dy = (p.y + p.h / 2) - (q.y + q.h / 2);
        var ox = (p.w + q.w) / 2 - Math.abs(dx), oy = (p.h + q.h) / 2 - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        if (ox < oy) { var sx = dx < 0 ? -1 : 1; p.x += sx * ox / 2; q.x -= sx * ox / 2; if ((p.vx - q.vx) * sx < 0) { var t1 = p.vx; p.vx = q.vx; q.vx = t1; } }
        else { var sy = dy < 0 ? -1 : 1; p.y += sy * oy / 2; q.y -= sy * oy / 2; if ((p.vy - q.vy) * sy < 0) { var t2 = p.vy; p.vy = q.vy; q.vy = t2; } }
      }
      dat(t);
    }
    raf = requestAnimationFrame(buoc);
    ctx.huy.push(function () { cancelAnimationFrame(raf); });

    function tay(q) {                              // mảnh lạ bị cục tẩy quét xoẹt đi
      q.song = false;
      q.e.classList.add("tay");
      var vun = el("div", "bc-tay-vun");
      vun.style.left = q.x - 6 + "px"; vun.style.top = q.y + q.h / 2 - 11 + "px";
      giay.appendChild(vun);
      K.hen(ctx, 800, function () { if (q.e.parentNode) q.e.parentNode.removeChild(q.e); if (vun.parentNode) vun.parentNode.removeChild(vun); });
    }
    function bayVaoO(q, o) {                       // mảnh đúng bay về ô của nó
      q.song = false;
      var r1 = q.e.getBoundingClientRect(), oe = oHang.querySelector('[data-o="' + o + '"]'), r2 = oe ? oe.getBoundingClientRect() : r1;
      q.e.classList.add("bay-ve");
      q.e.style.transform = "translate(" + (q.x + (r2.left + r2.width / 2) - (r1.left + r1.width / 2)).toFixed(0) + "px," + (q.y + (r2.top + r2.height / 2) - (r1.top + r1.height / 2)).toFixed(0) + "px) scale(.8)";
    }
    function bat(i, giup) {
      if (khoa || m.xong || m.cho || ctx.daThang) return;
      var q = manh[i], kq = MGM.lam(m, { k: "bat", i: i });
      if (kq.bo_qua) return;
      if (kq.dung) {
        CTP.audio.sfx("nhat");
        bayVaoO(q, kq.o);
        CTP.audio.doc(m.manh[kq.o].toLowerCase());
        K.hen(ctx, 420, function () { veO(); });
        if (!kq.het_tu) { ctx.loi.textContent = U.t(giup ? { vi: "Sổ bắt giúp một mảnh. Tìm mảnh tiếp theo nhé!", en: "The book caught one for you. Find the next piece!" } : { vi: "Đúng rồi! Giờ tìm mảnh tiếp theo.", en: "Yes! Now find the next piece." }); goiY(); return; }
        // ghép xong một từ: khoe từ, đọc to, rồi sang từ sau hoặc thắng
        khoa = true;
        K.hen(ctx, 520, function () {
          CTP.audio.sfxHoac("trang", "dung");
          oHang.innerHTML = '<div class="bc-o xong" style="min-width:' + (m.tu.length * (nhoMH() ? 26 : 32) + 30) + 'px">' + esc(kq.tu) + "</div>";
          ctx.loi.textContent = kq.tu + (CTP.coViet() && m.vi ? " = " + m.vi : "");
          CTP.audio.doc(kq.tu.toLowerCase());
          K.noTai(oHang);
          K.tienDo(ctx, m.nhip + 1, m.ds.length);
        });
        K.hen(ctx, 2300, function () {
          khoa = false;
          if (m.xong) { K.thang(ctx, U.t({ vi: "Bắt đủ mảnh rồi! Bông viết chữ bằng Mực Mơ.", en: "All the pieces! Bong writes it in Dream Ink." }), m.ds.join(". ").toLowerCase()); return; }
          MGM.lam(m, { k: "tiep" });
          moTu();
        });
        return;
      }
      CTP.audio.sfx("sai");
      if (kq.tay) {
        tay(q);
        ctx.loi.textContent = U.t({ vi: "Xoẹt! Mảnh “" + q.e.textContent + "” không thuộc từ này, cục tẩy quét đi rồi. Thử mảnh khác nhé.", en: "Swish! That piece is not in the word. The eraser rubbed it out." });
      } else {
        K.lac(q.e);
        ctx.loi.textContent = U.t({ vi: "Mảnh này có trong từ, nhưng chưa tới lượt. Bắt mảnh đứng trước nó đã.", en: "That piece is in the word, but not yet. Catch the piece before it first." });
      }
      goiY();
      K.kiemGiup(ctx);
    }
    function moTu() { veDau(); veO(); veManh(); huongDan(); CTP.audio.doc(m.tu.toLowerCase()); }
    ctx.giup = function () { var h = MGM.buocDung(m); if (h && h.k === "bat") bat(h.i, true); };
    moTu();
  }, { vi: "Bắt mảnh chữ bay!", en: "Catch the flying letters!" });

  // ==================== B. Đọc To Trước Khi Mực Khô ====================
  // Nhận giọng nói: Web Speech API (webkitSpeechRecognition, en-US). Không có, bị từ chối quyền micro, hay đang chạy trong
  // APK, Electron (có hàm nhưng không nghe được) thì dùng chế độ "nghe và chọn". Bài kiểm có thể ép dùng micro bằng
  // window.CTP_S4_THU_MIC = true (kèm bộ nhận giọng giả), hoặc ép tắt bằng window.CTP_S4_KHONG_MIC = true.
  var Giong = { hong: false };
  Giong.coThe = function () {
    if (window.CTP_S4_KHONG_MIC || Giong.hong) return false;
    var R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) return false;
    if (window.CTP_S4_THU_MIC) return true;
    var ua = navigator.userAgent || "";
    if (/Electron/i.test(ua) || /; wv\)/.test(ua) || window.cordova || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return false;
    if (location.protocol !== "https:" && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return false;   // micro chỉ mở trên https hoặc máy nhà
    return true;
  };
  // Nghe một lần. bao(list, xong) nhận các câu máy nghe được; loi(ma) khi hỏng; het() khi máy thôi nghe. Trả hàm dừng.
  Giong.nghe = function (bao, loi, het) {
    var R = window.SpeechRecognition || window.webkitSpeechRecognition, rec, xong = false;
    try {
      rec = new R();
      rec.lang = "en-US"; rec.continuous = false; rec.interimResults = true; rec.maxAlternatives = 5;
    } catch (e) { loi("khong_tao"); return function () { }; }
    rec.onresult = function (e) {
      var list = [], fin = false;
      for (var i = e.resultIndex || 0; i < e.results.length; i++) {
        var r = e.results[i];
        for (var j = 0; j < r.length; j++) list.push(r[j].transcript);
        if (r.isFinal) fin = true;
      }
      bao(list, fin);
    };
    rec.onerror = function (e) { loi((e && e.error) || "loi"); };
    rec.onend = function () { if (!xong) { xong = true; het(); } };
    try { rec.start(); } catch (e2) { loi("khong_mo"); }
    return function () { try { rec.abort(); } catch (e3) { } };
  };
  T.s4Giong = Giong;                                             // bài kiểm đặt lại trạng thái micro giữa các ván
  var LOI_NANG = ["not-allowed", "service-not-allowed", "audio-capture", "network", "language-not-supported", "khong_tao", "khong_mo"];

  // Tiếng còi của Bông ở ba giây cuối (tổng hợp bằng WebAudio, theo âm lượng hiệu ứng)
  function coi() {
    var ac = CTP.audio.mo && CTP.audio.mo();
    if (!ac) return;
    var cd = (CTP.hoSo && CTP.hoSo().cai_dat) || {}, vol = cd.hieu_ung === undefined ? 0.8 : Number(cd.hieu_ung);
    if (!(vol > 0)) return;
    try {
      var t = ac.currentTime + 0.01, o = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(2300, t);
      lfo.frequency.setValueAtTime(32, t); lg.gain.setValueAtTime(90, t); lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 * vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      o.connect(g); g.connect(ac.destination);
      o.start(t); lfo.start(t); o.stop(t + 0.36); lfo.stop(t + 0.36);
    } catch (e) { }
  }

  T.them("doc_to", function (ctx, m) {
    napCss();
    var tt = ctx.tt, noi = nguoiNoi(ctx), khoa = true, dungNghe = null, dangNghe = false;
    var giay = el("div", "s4-giay dt-giay"), chuE = el("div", "dt-chu uot"), nghiaE = el("div", "dt-nghia");
    var thanh = el("div", "dt-thanh"), muc = el("div", "dt-muc"), dem = el("div", "dt-dem"), duoi = el("div", "dt-duoi");
    giay.appendChild(chuE); giay.appendChild(nghiaE);
    thanh.appendChild(muc); thanh.appendChild(dem);
    ctx.san.appendChild(giay); ctx.san.appendChild(thanh); ctx.san.appendChild(duoi);
    ctx.san.classList.add("kt-gon");
    var v = K.vungChoi(), rong = Math.min(v.w - 16, 760);
    giay.style.width = rong + "px"; giay.style.margin = "0 auto"; giay.style.boxSizing = "border-box";
    thanh.style.width = Math.min(rong, 560) + "px";
    m.che = Giong.coThe() ? "noi" : "chon";
    var con = 0, tong = 0, moc = 0, coiCuoi = -1, gio = 0, giuChoNghe = 0;

    function docTu() { CTP.audio.doc(m.tu.toLowerCase()); }
    // Chữ mực theo thời gian còn lại: tím ướt → xám khô, mờ dần
    function veMuc() {
      var p = tong ? Math.max(0, con / tong) : 1;
      muc.style.width = (p * 100).toFixed(1) + "%";
      var s = Math.ceil(con / 1000);
      dem.textContent = U.t({ vi: "Mực khô sau " + s + " giây", en: "Ink dries in " + s + "s" });
      thanh.classList.toggle("gap", s <= 3);
      var k = 1 - p;
      chuE.style.color = "rgb(" + Math.round(106 + (150 - 106) * k) + "," + Math.round(43 + (140 - 43) * k) + "," + Math.round(209 + (160 - 209) * k) + ")";
      chuE.style.opacity = (1 - 0.55 * k).toFixed(2);
    }
    function dungGio() { if (gio) { clearInterval(gio); gio = 0; } }
    ctx.huy.push(dungGio);
    ctx.huy.push(function () { if (dungNghe) dungNghe(); });
    function chayGio() {
      dungGio();
      moc = Date.now(); var batDau = con;
      gio = setInterval(function () {
        if (khoa) { moc = Date.now(); batDau = con; return; }
        con = Math.max(0, batDau - (Date.now() - moc));
        var s = Math.ceil(con / 1000);
        if (s <= 3 && s >= 1 && s !== coiCuoi) { coiCuoi = s; coi(); }
        if (con <= 0) {
          if (dangNghe && giuChoNghe < 2500) { giuChoNghe += 100; return; }      // đang nghe dở: chờ máy nghe xong
          ketQua(MGM.lam(m, { k: "het_gio" }));
          return;
        }
        veMuc();
      }, 100);
    }
    function giot() {                              // vài giọt mực ướt rỉ dưới chữ
      [].slice.call(giay.querySelectorAll(".dt-giot")).forEach(function (g) { g.parentNode.removeChild(g); });
      for (var i = 0; i < 3; i++) {
        var g = el("div", "dt-giot");
        g.style.left = (30 + Math.random() * 40) + "%"; g.style.top = chuE.offsetTop + chuE.offsetHeight - 8 + "px"; g.style.animationDelay = (i * 0.7).toFixed(1) + "s";
        giay.appendChild(g);
      }
    }
    function huongDan() {
      ctx.loi.textContent = U.t(m.che === "noi"
        ? { vi: "Bấm micro, đọc to chữ màu tím trước khi mực khô.", en: "Tap the mic and read the purple word before the ink dries." }
        : { vi: "Nghe máy đọc, rồi chạm thẻ ghi đúng từ ấy trước khi mực khô.", en: "Listen, then tap the card with that word before the ink dries." });
    }
    // Viết (lại) chữ bằng mực ướt, đặt lại đồng hồ
    function vietChu() {
      khoa = false; dangNghe = false; giuChoNghe = 0; coiCuoi = -1;
      var cu = giay.querySelector(".dt-lech"); if (cu) cu.parentNode.removeChild(cu);
      giay.classList.remove("dang-lech");
      chuE.textContent = m.tu;
      chuE.className = "dt-chu uot" + (m.che === "chon" && m.bac !== "de" ? " nhoe" : "");
      K.vuaChu(chuE, nhoMH() ? 40 : 76, 22);
      nghiaE.innerHTML = (m.icon && !(m.che === "chon" && m.bac === "kho") ? '<span class="emoji">' + CTP.hinhGoiY(m.icon) + "</span> " : "") +
        (CTP.coViet() && m.vi && !(m.che === "chon" && m.bac === "kho") ? esc(m.vi) : "");
      giot();
      // viết lại sau khi lệch ở bậc dễ, vừa: mực lâu khô hơn một chút
      tong = con = (m.giay + (m.bac === "kho" ? 0 : Math.min(2, m.lan) * 3)) * 1000;
      veMuc(); veDuoi(); huongDan();
      K.tienDo(ctx, m.nhip, m.ds.length);
      chayGio();
    }
    function veDuoi() {
      duoi.innerHTML = "";
      var loa = el("button", "nut-tron s4-loa emoji dt-loa", "🔊");
      loa.onclick = function () { CTP.audio.sfx("nut"); docTu(); };
      if (m.che === "noi") {
        if (m.bac !== "kho" || m.lan > 0) duoi.appendChild(loa);       // bậc khó: chỉ cho nghe mẫu sau lần lệch đầu
        var mic = el("button", "nut dt-mic", '<span class="emoji">🎤</span><span class="nhan">' + esc(U.t({ vi: "Bấm rồi\nđọc to", en: "Tap and\nread aloud" })).replace("\n", "<br>") + "</span>");
        mic.onclick = function () { batMic(mic); };
        duoi.appendChild(mic);
        return;
      }
      duoi.appendChild(loa);
      var hang = el("div", "dt-the-hang");
      m.the.forEach(function (x, i) {
        var b = el("button", "nut dt-the", (m.bac === "de" && x.icon ? '<span class="emoji">' + CTP.hinhGoiY(x.icon) + "</span>" : "") + "<span>" + esc(x.en) + "</span>");
        b.setAttribute("data-i", String(i));
        b.onclick = function () { chon(i); };
        hang.appendChild(b);
      });
      duoi.appendChild(hang);
      if (m.saiNhip >= 2) { var h = MGM.buocDung(m); var g = h && h.k === "chon" && hang.querySelector('[data-i="' + h.i + '"]'); if (g) g.classList.add("goi-y"); }
    }
    function chon(i) {
      if (khoa || m.che !== "chon") return;
      ketQua(MGM.lam(m, { k: "chon", i: i }));
    }
    function veMicNghi(mic) { if (!mic) return; mic.classList.remove("dang"); }
    function batMic(mic) {
      if (khoa || dangNghe) return;
      CTP.audio.ngungDoc && CTP.audio.ngungDoc();
      dangNghe = true; giuChoNghe = 0;
      mic.classList.add("dang");
      ctx.loi.textContent = U.t({ vi: "Đang nghe… đọc to nào!", en: "Listening… read it out loud!" });
      var daXong = false;
      dungNghe = Giong.nghe(function (list, fin) {
        if (daXong || khoa) return;
        var kq = MGM.lam(m, { k: "noi", nghe: list });
        if (kq.khong_ro && !fin) return;                     // còn đang nghe dở: chờ câu sau
        daXong = true; dangNghe = false; veMicNghi(mic);
        if (dungNghe) { dungNghe(); dungNghe = null; }
        if (kq.khong_ro) { noi({ en: "Hmm, I didn't catch that. Tap and read it again!", vi: "Ơ, chưa nghe rõ. Bấm micro rồi đọc lại nhé!" }, "vui", true); huongDan(); return; }
        ketQua(kq);
      }, function (ma) {
        if (daXong) return;
        daXong = true; dangNghe = false; veMicNghi(mic); dungNghe = null;
        if (LOI_NANG.indexOf(ma) >= 0) {                     // không dùng được micro: chuyển hẳn sang nghe và chọn
          Giong.hong = true; m.che = "chon";
          noi({ en: "The microphone isn't working. Let's listen and choose instead!", vi: "Micro chưa dùng được. Mình chuyển sang nghe rồi chọn thẻ nhé!" }, "vui", true);
          vietChuGiuGio();
          docTu();
          return;
        }
        noi({ en: "I didn't hear anything. Tap the microphone and read it again!", vi: "Chưa nghe thấy gì. Bấm micro rồi đọc lại nhé!" }, "vui", true);
        huongDan();
      }, function () {
        if (daXong) return;
        daXong = true; dangNghe = false; veMicNghi(mic); dungNghe = null;
        noi({ en: "Tap the microphone and read it again!", vi: "Bấm micro rồi đọc lại nhé!" }, "vui", true);
      });
    }
    // Đổi chế độ giữa chừng mà không đặt lại đồng hồ
    function vietChuGiuGio() {
      chuE.className = "dt-chu uot" + (m.bac !== "de" ? " nhoe" : "");
      veDuoi(); huongDan();
    }
    // Kết quả một lượt: đúng thì thành phép thuật; lệch (đọc sai, chọn sai, hết giờ) thì hoạt cảnh buồn cười rồi viết lại
    function ketQua(kq) {
      if (kq.bo_qua) return;
      khoa = true; dungGio(); dangNghe = false;
      if (dungNghe) { dungNghe(); dungNghe = null; }
      if (kq.dung) {
        CTP.audio.sfxHoac("trang", "dung");                   // tiếng "tách" như lật trang
        chuE.className = "dt-chu thanh"; chuE.style.color = ""; chuE.style.opacity = "";
        [].slice.call(giay.querySelectorAll(".dt-giot")).forEach(function (g) { g.parentNode.removeChild(g); });
        nghiaE.innerHTML = (m.icon ? '<span class="emoji">' + CTP.hinhGoiY(m.icon) + "</span> " : "") + (CTP.coViet() && m.vi ? esc(m.vi) : "");
        K.noTai(giay);
        noi({ en: "Magic " + kq.tu + "! It worked!", vi: "Phép thuật " + kq.tu + " thành rồi!" });
        K.tienDo(ctx, m.xong ? m.ds.length : m.nhip + 1, m.ds.length);
        duoi.innerHTML = "";
        K.hen(ctx, 2300, function () {
          if (m.xong) { K.thang(ctx, U.t({ vi: "Mực Mơ đã thành phép thuật!", en: "The Dream Ink came alive!" }), m.ds.join(". ").toLowerCase()); return; }
          MGM.lam(m, { k: "tiep" });
          noi(tt.dan || { en: "Next word! Quick, before the ink dries!", vi: "Từ tiếp theo! Nhanh lên kẻo mực khô!" });
          vietChu();
        });
        return;
      }
      CTP.audio.sfx("sai");
      hoatCanhLech(kq);
      K.kiemGiup(ctx);
    }
    function hoatCanhLech(kq) {
      var l = kq.lech, khung = el("div", "dt-lech"), cau;
      if (l) {
        var co = l.cau || { en: "Oops! The magic went wobbly. " + m.tu + " became " + l.en + "!", vi: "Ối! Phép thuật lệch mất rồi: " + m.tu + " thành " + l.en + (l.vi ? " (" + l.vi + ")" : "") + "!" };
        cau = kq.het_gio ? { en: "Too slow! The ink dried. " + co.en, vi: "Chậm mất rồi, mực khô. " + co.vi }
          : kq.truoc ? { en: "Bich read it too fast! " + co.en, vi: "Bịch đọc vội quá! " + co.vi } : co;
        khung.innerHTML = (l.icon ? '<span class="emoji">' + CTP.hinhGoiY(l.icon) + "</span>" : '<span class="emoji">🌀</span>') +
          '<div class="tu"><s>' + esc(m.tu) + "</s>" + esc(l.en) + "</div>" + (CTP.coViet() && l.vi ? '<div class="dt-nghia">' + esc(l.vi) + "</div>" : "");
        CTP.audio.sfxHoac("phep", "sai");
      } else {
        cau = { en: "The ink dried and the word faded. Let's write it again!", vi: "Mực khô mất rồi, chữ mờ đi. Mình viết lại nhé!" };
        khung.innerHTML = '<span class="emoji">💧</span><div class="tu"><s>' + esc(m.tu) + "</s></div>";
      }
      giay.classList.add("dang-lech");
      ctx.loi.textContent = U.t({ vi: "Phép thuật lệch rồi! Chờ Bông viết lại nhé.", en: "The magic went wobbly! Wait for Bong to write it again." });
      giay.appendChild(khung);
      dem.textContent = U.t({ vi: "Bông đang viết lại…", en: "Bong is writing it again…" });
      noi(cau, "vui");
      duoi.innerHTML = "";
      K.hen(ctx, 3600, function () {
        MGM.lam(m, { k: "lai" });
        noi(m.che === "noi" ? { en: "Bong writes it again. Read it out loud!", vi: "Bông viết lại rồi. Đọc to lên nào!" } : { en: "Bong writes it again. Listen and choose!", vi: "Bông viết lại rồi. Nghe rồi chọn nhé!" });
        vietChu();
        if (m.che === "chon" || m.saiNhip >= 2) K.hen(ctx, 900, docTu);       // sai nhiều: máy đọc mẫu cho bé
      });
    }
    ctx.giup = function () {
      if (khoa) return;
      var h = MGM.buocDung(m);
      if (!h) return;
      if (h.k === "noi") { docTu(); ketQua(MGM.lam(m, h)); }     // Sổ đọc hộ một lần
      else if (h.k === "chon") chon(h.i);
    };
    T._s4 = { giong: Giong, ctx: ctx };                             // bài kiểm đọc trạng thái ở đây
    noi(tt.dan || { en: "Bong wrote the word. Wake it up before the ink dries!", vi: "Chị Bông viết chữ rồi. Đọc cho chữ thức dậy trước khi mực khô!" });
    vietChu();
    // lech_truoc: true → lần đọc đầu được dựng sẵn thành lệch theo kịch bản (ch.3: Bịch đọc vội BRIDGE thành FRIDGE), không tính sai
    var lt = tt.lech_truoc && m.the.filter(function (x) { return x.la_lech; })[0];
    if (lt) { khoa = true; K.hen(ctx, 1800, function () { dungGio(); hoatCanhLech({ lech: lt, truoc: true }); }); }
    else if (m.che === "chon") K.hen(ctx, 1300, docTu);
  }, { vi: "Đọc to trước khi mực khô!", en: "Read it before the ink dries!" });
})();
