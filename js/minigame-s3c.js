// English & Adventures 3 · minigame-s3c.js
// Minigame của chương 7–9: Ghép Rối Bóng (roi_bong), Trống To Trống Nhỏ (trong_tieng), Thước Đo Sao (thuoc_sao).
// Nạp SAU minigame-s3b.js. Trong node, minigame-s3.js tự gọi tệp này. Luật chung như minigame-s3.js.

// ==================== Phần 1: mô hình ====================
(function (cai) {
  if (typeof module !== "undefined" && module.exports) module.exports = cai;
  else cai(window.CTP.minigame);
})(function (M) {
  "use strict";
  var T = M.tien, theoBac = T.theoBac, BAC = ["de", "vua", "kho"];

  // ---------- B2. roi_bong (Ghép Rối Bóng) ----------
  // { kieu: "roi_bong", nguoi: "<mã người đọc lời tả>", muc: { de: {
  //     san: ["minh_lua"] (mảnh có sẵn trên màn), vua_dung: true (lạc đà vua đứng sẵn bên cạnh),
  //     cho: [ {en, vi, dung: "dau_lua", khac: ["dau_meo"], phan_ung: {"mu_ngu": {nguoi, en, vi}} (tùy)} ], xong: {en, vi} }, vua: {…}, kho: {…} } }
  //   Mã mảnh: xem bảng MANH ở phần giao diện. Bậc Khó chỉ nghe, chữ hiện ra sau khi ghép đúng hoặc sai hai lần.
  M.MANH_ROI = ["dau_lua", "dau_meo", "duoi_lua", "duoi_cao", "minh_lua", "dau_cong", "dau_bo", "dau_voi", "minh_cong", "minh_ngua", "minh_ran", "duoi_cong", "duoi_khi", "duoi_tho",
    "dau_lac_da", "dau_da_dieu", "dau_ngua", "minh_mot_buou", "minh_hai_buou", "minh_khong_buou", "chan_lac_da", "chan_ngua", "chan_voi", "vuong_mien", "khan_quan", "mu_ngu"];
  M.them("roi_bong", {
    tao: function (data, tt, bac, r) {
      var d = theoBac(tt.muc, bac);
      return { ds: d.cho, san: d.san || [], vua: !!d.vua_dung, ket: d.xong, the: d.cho.map(function (c) { return T.tron([c.dung].concat(c.khac).map(function (ma) { return { ma: ma, bo: false }; }), r); }),
        nhip: 0, sai: 0, saiNhip: 0, xong: false, chi_nghe: bac === "kho" };
    },
    // hd: {k:"manh", ma:"dau_lua"}. Sai lần 2 thì một mảnh sai bị bỏ bớt.
    lam: function (m, hd) {
      var c = m.ds[m.nhip], ds = m.the[m.nhip], the = null;
      if (m.xong || hd.k !== "manh") return { bo_qua: true };
      ds.forEach(function (t) { if (t.ma === hd.ma && !t.bo) the = t; });
      if (!the) return { bo_qua: true };
      if (the.ma === c.dung) { m.nhip++; m.saiNhip = 0; m.xong = m.nhip >= m.ds.length; return { dung: true }; }
      m.sai++; m.saiNhip++;
      if (m.saiNhip === 2 && ds.filter(function (t) { return !t.bo; }).length > 2) the.bo = true;
      return { dung: false, ma: the.ma, bo: the.bo };
    },
    dung: function (m) { return m.xong ? null : { k: "manh", ma: m.ds[m.nhip].dung }; },
    bua: function (m, r) { var t = m.the[m.nhip]; return { k: "manh", ma: t[Math.floor(r() * t.length)].ma }; },
    kiem: function (data, tt) {
      var l = [];
      if (!tt.muc) return ["cần muc: {de, vua, kho}"];
      BAC.forEach(function (b) {
        var d = theoBac(tt.muc, b);
        if (!d || !d.cho || !d.cho.length) { l.push("bậc " + b + " thiếu cho"); return; }
        if (!d.xong || !d.xong.en || !d.xong.vi) l.push("bậc " + b + " thiếu xong {en, vi}");
        (d.san || []).forEach(function (x) { if (M.MANH_ROI.indexOf(x) < 0) l.push("bậc " + b + ": không có mảnh " + x); });
        d.cho.forEach(function (c, i) {
          var ten = "bậc " + b + " câu " + (i + 1);
          if (!c.en || !c.vi) l.push(ten + " thiếu en hoặc vi");
          if (!c.khac || !c.khac.length || c.khac.indexOf(c.dung) >= 0) l.push(ten + ": khac phải có mảnh khác dung");
          [c.dung].concat(c.khac || []).forEach(function (x) { if (M.MANH_ROI.indexOf(x) < 0) l.push(ten + ": không có mảnh " + x); });
        });
      });
      return l;
    }
  });

  // ---------- E2. trong_tieng (Trống To Trống Nhỏ) ----------
  // { kieu: "trong_tieng", nguoi: "<mã người đọc từ>", di: "<mã người leo bậc>", nui: {en, vi} (tùy: câu của núi khi đúng liền hai từ),
  //   tu: { de: [ {tu: "breezy", tieng: ["bree","zy"], manh: 0, vi: "hiu hiu gió"} ], vua: […], kho: […] } }
  //   manh: số thứ tự (từ 0) của tiếng đọc mạnh. Dễ: trống nháy mẫu, tiếng mạnh in to. Vừa: nghe mẫu một lượt. Khó: chỉ nghe.
  M.them("trong_tieng", {
    tao: function (data, tt, bac) { return { ds: theoBac(tt.tu, bac), nhip: 0, vt: 0, sai: 0, saiNhip: 0, lien: 0, xong: false, bac: bac, mau: bac !== "kho" }; },
    // hd: {k:"go", to:true|false}. Gõ lệch một tiếng thì gõ lại từ đầu từ ấy.
    lam: function (m, hd) {
      if (m.xong || hd.k !== "go") return { bo_qua: true };
      var d = m.ds[m.nhip], i = m.vt;
      if (!!hd.to !== (i === d.manh)) { m.vt = 0; m.sai++; m.saiNhip++; m.lien = 0; return { dung: false, i: i }; }
      m.vt++;
      if (m.vt < d.tieng.length) return { dung: true, i: i };
      m.vt = 0; m.nhip++; m.lien += m.saiNhip ? 0 : 1; m.saiNhip = 0; m.xong = m.nhip >= m.ds.length;
      return { dung: true, i: i, het: true };
    },
    dung: function (m) { return m.xong ? null : { k: "go", to: m.vt === m.ds[m.nhip].manh }; },
    bua: function (m, r) { return { k: "go", to: r() < 0.5 }; },
    kiem: function (data, tt) {
      var l = [];
      if (!tt.tu) return ["cần tu: {de, vua, kho}"];
      BAC.forEach(function (b) {
        var ds = theoBac(tt.tu, b) || [];
        if (!ds.length) l.push("bậc " + b + " chưa có từ nào");
        ds.forEach(function (d) {
          if (!d.tu || !d.vi || !d.tieng || d.tieng.length < 2 || d.tieng.join("") !== d.tu) l.push("bậc " + b + " từ " + d.tu + ": tieng ghép lại không ra từ, hoặc thiếu vi");
          else if (!(d.manh >= 0 && d.manh < d.tieng.length)) l.push("bậc " + b + " từ " + d.tu + ": manh sai");
        });
      });
      return l;
    }
  });

  // ---------- G1. thuoc_sao (Thước Đo Sao) ----------
  // { kieu: "thuoc_sao", nguoi: "<mã người đọc giờ>", gio: { de: [ {en, vi, gio: "9:00"} ], vua: […], kho: […] } }
  //   Mỗi nấc xoay: Dễ 60 phút, Vừa 30 phút, Khó 15 phút.
  var NAC = { de: 60, vua: 30, kho: 15 };
  function phut(s) { var p = String(s).split(":"); return (Number(p[0]) % 12) * 60 + Number(p[1]); }
  M.phutGio = phut;
  M.them("thuoc_sao", {
    tao: function (data, tt, bac) { return { ds: theoBac(tt.gio, bac).map(function (d) { return { en: d.en, vi: d.vi, gio: d.gio, p: phut(d.gio) }; }), nac: NAC[bac] || 60, p: 0, nhip: 0, sai: 0, saiNhip: 0, xong: false, bac: bac }; },
    // hd: {k:"xoay", d:1|-1} xoay một nấc · {k:"dat", p} kéo sao tới phút p (tự về nấc gần nhất) · {k:"chot"} báo đã xong
    lam: function (m, hd) {
      if (m.xong) return { bo_qua: true };
      if (hd.k === "xoay") { m.p = (m.p + (hd.d < 0 ? -1 : 1) * m.nac + 720) % 720; return { p: m.p }; }
      if (hd.k === "dat") { var q = (Math.round(hd.p / m.nac) * m.nac % 720 + 720) % 720, doi = q !== m.p; m.p = q; return { p: q, doi: doi }; }
      if (hd.k !== "chot") return { bo_qua: true };
      if (m.p !== m.ds[m.nhip].p) { m.sai++; m.saiNhip++; return { dung: false }; }
      m.nhip++; m.saiNhip = 0; m.xong = m.nhip >= m.ds.length;
      return { dung: true };
    },
    dung: function (m) {
      if (m.xong) return null;
      var l = (m.ds[m.nhip].p - m.p + 720) % 720;
      return l ? { k: "xoay", d: l <= 360 ? 1 : -1 } : { k: "chot" };
    },
    bua: function (m, r) { var x = r(); return x < 0.3 ? { k: "chot" } : { k: "xoay", d: x < 0.65 ? 1 : -1 }; },
    kiem: function (data, tt) {
      var l = [];
      if (!tt.gio) return ["cần gio: {de, vua, kho}"];
      BAC.forEach(function (b) {
        var ds = theoBac(tt.gio, b) || [], truoc = 0;
        if (!ds.length) l.push("bậc " + b + " chưa có câu nào");
        ds.forEach(function (d, i) {
          var ten = "bậc " + b + " câu " + (i + 1), p = phut(d.gio);
          if (!d.en || !d.vi) l.push(ten + " thiếu en hoặc vi");
          if (!(p >= 0) || p % NAC[b]) l.push(ten + ": giờ " + d.gio + " không rơi đúng nấc");
          if (p === truoc) l.push(ten + ": sao đã chỉ sẵn giờ này, bé không phải xoay");
          truoc = p;
        });
      });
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
  var NGHE_KY = "Nghe kỹ nhé! Chạm vào loa để nghe lại.";

  // ---------- Ghép Rối Bóng ----------
  // Mảnh rối vẽ chung một hệ tọa độ 330 × 230 (con vật nhìn sang phải), nên ghép vào là khớp.
  // N: nét thay cho mảng · L: lỗ đục trên da, ánh đèn lọt qua. k: khung của riêng mảnh, dùng khi bày trên thẻ [x, y, rộng, cao].
  function P(d) { return '<path d="' + d + '" fill="currentColor"/>'; }
  function N(d, w) { return '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function O(x, y, r, r2) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + (r2 || r) + '" fill="currentColor"/>'; }
  function L(x, y, r) { return '<circle class="rb-lo" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }
  function LN(d, w) { return '<path class="rb-ln" d="' + d + '" stroke-width="' + (w || 3) + '"/>'; }
  function quat() {                // đuôi công: chín cọng lông xòe quanh gốc
    for (var i = 0, s = ""; i < 9; i++) s += '<g transform="rotate(' + (-112 + i * 17) + ' 146 156)"><path d="M146 156Q126 82 146 34Q166 82 146 156z" fill="currentColor"/>' + L(146, 58, 7) + "</g>";
    return s;
  }
  var MANH = {
    dau_lua: { k: [188, 2, 116, 154], s: P("M196 138L214 88Q218 70 230 62Q212 30 222 8Q242 24 244 56L250 56Q248 22 264 6Q276 30 260 62Q270 70 276 86L296 102Q302 116 288 121L266 117Q250 114 246 108L236 150z") + L(258, 82, 4) + LN("M228 24Q236 38 238 52M264 22Q262 38 256 50M212 112L226 118M206 126L222 132") },
    dau_meo: { k: [188, 28, 104, 126], s: P("M196 138L214 100Q208 72 220 58L222 34L238 49Q248 46 258 49L274 34L277 60Q288 86 270 102Q256 112 244 110L236 150z") + L(238, 74, 4) + L(260, 74, 4) + LN("M244 88l5 5 5-5M226 88l-14-3M226 94l-13 3M272 88l14-3M272 94l13 3", 2.4) },
    duoi_lua: { k: [44, 104, 66, 108], s: N("M106 118Q74 120 70 166", 6) + P("M70 158Q52 184 68 206Q88 186 73 158z") },
    duoi_cao: { k: [10, 86, 100, 98], s: P("M108 112Q64 80 36 108Q8 142 30 180Q38 162 54 156Q86 154 110 132z") + LN("M34 146Q40 122 62 114M46 142Q54 130 74 128") },
    minh_lua: { k: [90, 90, 140, 128], s: P("M98 116Q110 96 160 98Q206 94 228 118Q234 150 220 160L218 214H202L196 168H130L124 214H108L106 160Q92 140 98 116z") + LN("M128 112Q160 106 196 112M134 126l10 10-10 10-10-10zM164 124l10 10-10 10-10-10zM194 124l10 10-10 10-10-10z") },
    dau_cong: { k: [184, 28, 84, 122], s: P("M188 134Q212 110 213 78A15 15 0 0 1 242 70L260 78L242 85Q240 116 222 146z") + N("M225 62L216 42M230 60V38M235 62L245 43", 3) + O(215, 38, 5) + O(230, 33, 5) + O(247, 39, 5) + L(234, 75, 3) + LN("M218 104l12 4M212 118l12 5") },
    dau_bo: { k: [174, 22, 124, 132], s: P("M186 140Q188 100 202 80Q184 76 178 58Q196 58 208 64Q196 44 206 26Q214 46 228 54H246Q260 46 268 26Q278 44 266 64Q278 58 294 58Q290 76 272 80L268 118Q252 138 232 130L224 152z") + L(224, 78, 4) + L(252, 78, 4) + L(236, 112, 3.5) + L(252, 112, 3.5) + LN("M228 98Q244 92 260 98") },
    dau_voi: { k: [160, 44, 162, 142], s: P("M186 142Q158 120 172 84Q190 48 232 52Q270 56 274 96Q276 140 292 160Q300 168 306 156L316 164Q306 188 284 180Q256 160 252 124Q240 140 224 150z") + L(248, 84, 4) + LN("M228 72Q188 70 186 100Q190 128 222 122Q234 96 228 72zM262 132l10-5M270 148l10-7") },
    minh_cong: { k: [112, 104, 120, 124], s: P("M118 152Q130 112 176 112Q222 118 226 150Q214 188 172 190Q128 186 118 152z") + N("M160 186V222M148 222H172M190 184V222M178 222H202", 5) + LN("M140 150q12-14 24 0q12-14 24 0q12-14 20 0M152 166q12-12 22 0q12-12 22 0") },
    minh_ngua: { k: [104, 106, 130, 120], s: P("M112 140Q124 116 170 118Q214 112 226 138Q232 158 222 168L224 222H208L200 176H144L136 222H120L120 170Q106 158 112 140z") + LN("M140 134Q170 126 204 134M146 148h50") },
    minh_ran: { k: [104, 118, 130, 110], s: N("M208 130Q232 168 194 174Q116 178 124 202Q132 218 216 212", 20) + LN("M214 160l-12-10M184 180l-8-12M150 184l-6-12M134 206l10-12M164 218l4-13M192 218l2-13") },
    duoi_cong: { k: [22, 22, 226, 156], s: quat() },
    duoi_khi: { k: [46, 68, 90, 96], s: N("M130 152Q72 164 62 114Q60 76 88 80Q110 88 94 106", 10) },
    duoi_tho: { k: [78, 122, 56, 56], s: O(108, 150, 18) + O(96, 142, 11) + O(94, 156, 11) + O(106, 136, 11) + O(106, 164, 11) + LN("M98 146q8-6 14 0M100 156q8-6 14 0", 2.4) },
    dau_lac_da: { k: [196, 38, 110, 120], s: P("M202 130Q238 140 240 98Q238 68 250 57L251 43L261 53Q278 50 293 66Q303 76 291 83Q275 89 263 83Q267 122 248 145Q230 163 204 153z") + L(268, 64, 3.6) + LN("M244 104l14 2M240 120l14 5M230 132l10 10") },
    dau_da_dieu: { k: [196, 34, 96, 122], s: N("M206 142Q248 144 244 62", 10) + O(248, 54, 14, 13) + P("M258 46L288 56L258 64z") + N("M240 42l-6-8M246 40v-9", 3) + L(252, 51, 3.4) },
    dau_ngua: { k: [192, 42, 98, 114], s: P("M200 136L216 88Q220 68 236 62L238 46L249 60Q264 68 283 92Q291 105 278 111L256 106Q250 122 238 154z") + L(254, 78, 3.8) + LN("M226 74Q218 88 214 106M220 92l-8 22M272 100l8-2") },
    minh_mot_buou: { k: [66, 44, 162, 120], s: P("M92 122Q104 100 124 96Q140 48 160 48Q180 50 194 96Q218 100 224 126Q216 157 160 159Q100 157 92 122z") + N("M94 118Q78 126 76 152", 5) + LN("M134 94Q160 106 186 94M146 76Q160 84 174 76M122 120h76M130 134h60") },
    minh_hai_buou: { k: [66, 48, 162, 116], s: P("M92 122Q98 104 106 98Q114 54 132 54Q148 56 156 96Q164 54 182 54Q200 58 206 98Q222 106 224 126Q216 157 160 159Q100 157 92 122z") + N("M94 118Q78 126 76 152", 5) + LN("M122 78q10 8 20 0M172 78q10 8 20 0M122 120h76M130 134h60") },
    minh_khong_buou: { k: [66, 90, 162, 74], s: P("M92 122Q104 98 160 98Q214 98 224 126Q216 157 160 159Q100 157 92 122z") + N("M94 118Q78 126 76 152", 5) + LN("M122 120h76M130 134h60") },
    chan_lac_da: { k: [92, 140, 138, 84], s: N("M112 146L108 212M134 148L136 212M186 148L184 212M208 144L212 212", 7) + O(110, 215, 14, 5.5) + O(139, 215, 14, 5.5) + O(187, 215, 14, 5.5) + O(216, 215, 14, 5.5) },
    chan_ngua: { k: [92, 140, 138, 84], s: N("M110 146L112 204M138 148L136 204M184 148L186 204M210 144L208 204", 9) + P("M105 204h14l4 16h-22zM129 204h14l4 16h-22zM179 204h14l4 16h-22zM201 204h14l4 16h-22z") + LN("M102 205h20M126 205h20M176 205h20M198 205h20", 2.6) },
    chan_voi: { k: [88, 140, 146, 84], s: P("M94 144h30v76h-30zM128 146h28v74h-28zM166 146h28v74h-28zM198 144h30v76h-30z") + LN("M98 214h22M132 214h20M170 214h20M202 214h22", 3) },
    vuong_mien: { k: [234, 8, 62, 52], s: P("M247 52L240 22L254 35L265 13L276 35L290 22L283 52z") + L(254, 45, 2.8) + L(265, 45, 2.8) + L(276, 45, 2.8) },
    khan_quan: { k: [232, 10, 66, 50], s: P("M240 50Q232 22 264 17Q297 22 290 50Q264 60 240 50z") + LN("M242 40Q262 22 286 28M244 50Q268 34 290 42") },
    mu_ngu: { k: [236, 8, 90, 64], s: P("M243 53Q240 18 268 16Q302 18 314 56Q298 42 287 52Q264 60 243 53z") + O(314, 61, 7) + LN("M246 46Q264 52 284 45") }
  };
  function manhSVG(ma, lop) { var q = MANH[ma]; return q ? '<svg class="' + (lop || "") + '" viewBox="' + q.k.join(" ") + '" aria-hidden="true">' + q.s + "</svg>" : ""; }
  T.manhRoi = MANH;
  var LAC_DA = ["chan_lac_da", "minh_mot_buou", "dau_lac_da", "vuong_mien"];
  T.them("roi_bong", function (ctx, m) {
    var tt = ctx.tt, noi = T.nguoiNoi(ctx), khoa = false, v = K.vungChoi();
    ctx.san.classList.add("kt-gon");
    var khung = el("div", "rb-khung"), man = el("div", "rb-man"), khay = el("div", "rb-khay");
    khung.appendChild(man); khung.appendChild(khay); ctx.san.appendChild(khung);
    man.style.height = Math.max(130, Math.min(340, v.h - (thap() ? 76 : 124))) + "px";
    ctx.loi.textContent = U.t(tt.huong_dan || { vi: "Nghe lời tả. Chọn mảnh giống lời tả để ghép thành con vật.", en: "Listen. Choose the piece that fits the words and build the animal." });
    function ve(moi) {
      var co = m.san.concat(m.ds.slice(0, m.nhip).map(function (c) { return c.dung; })), dang = m.ds[m.nhip], g = function (ma, lop) { return '<g class="' + (lop || "") + '">' + MANH[ma].s + "</g>"; };
      // đuôi công xòe ra sau lưng nên vẽ trước
      co.sort(function (a, b) { return (b === "duoi_cong") - (a === "duoi_cong"); });
      var k = dang && MANH[dang.dung].k, s = m.vua ? '<g class="rb-vua" transform="translate(2 118) scale(.52)">' + LAC_DA.map(function (x) { return MANH[x].s; }).join("") + "</g>" : "";
      s += '<g transform="translate(' + (m.vua ? 152 : 84) + ' 12)">' + co.map(function (x) { return g(x, x === moi ? "rb-moi" : ""); }).join("") +
        (k ? '<ellipse class="rb-trong" cx="' + (k[0] + k[2] / 2) + '" cy="' + (k[1] + k[3] / 2) + '" rx="' + k[2] * 0.42 + '" ry="' + k[3] * 0.42 + '"/><text class="rb-hoi" x="' + (k[0] + k[2] / 2) + '" y="' + (k[1] + k[3] / 2 + 11) + '">?</text>' : "") + "</g>";
      man.innerHTML = '<svg viewBox="0 0 490 250" aria-hidden="true">' + s + "</svg>";
      man.setAttribute("data-tha", "rb");
    }
    function cau(hien) { var c = m.ds[m.nhip]; return m.chi_nghe && !hien ? { en: "♪ ♪ ♪", vi: NGHE_KY, doc: c.en } : c; }
    function veKhay() {
      khay.innerHTML = "";
      if (m.xong) return;
      m.the[m.nhip].forEach(function (t) {
        var b = el("button", "rb-the" + (t.bo ? " bo" : ""), manhSVG(t.ma));
        b.setAttribute("data-ma", t.ma);
        if (!t.bo) U.keo(b, { ghost: '<div class="rb-bay">' + manhSVG(t.ma) + "</div>", khiCham: function () { chon(t.ma); }, khiTha: function (d) { if (d && d.getAttribute("data-tha") === "rb") chon(t.ma); } });
        khay.appendChild(b);
      });
    }
    function luot() { khoa = false; K.tienDo(ctx, m.nhip, m.ds.length); ve(); veKhay(); noi(cau()); }
    function nut(ma) { return khay.querySelector('[data-ma="' + ma + '"]'); }
    function chon(ma) {
      if (khoa || m.xong) return;
      var c = m.ds[m.nhip], kq = MGM.lam(m, { k: "manh", ma: ma });
      if (kq.bo_qua) return;
      khoa = true;
      if (kq.dung) {
        CTP.audio.sfx("dung"); ve(ma); khay.innerHTML = ""; K.tienDo(ctx, m.nhip, m.ds.length); K.noTai(man);
        if (m.chi_nghe) noi(c);
        K.hen(ctx, m.chi_nghe ? 2600 : 1300, function () {
          if (!m.xong) { luot(); return; }
          man.classList.add("rb-het"); noi(m.ket);
          K.hen(ctx, 2200, function () { K.thang(ctx, "", tt.doc || m.ket.en); });
        });
        return;
      }
      CTP.audio.sfx("sai"); K.lac(nut(ma));
      var pu = (c.phan_ung || {})[ma], cho = pu ? 2400 : 700;
      if (pu) noi(pu, "vui");
      K.hen(ctx, cho, function () {
        khoa = false;
        if (kq.bo) veKhay();
        noi(cau(m.saiNhip >= 2), pu ? "" : "vui");
        if (m.saiNhip >= 1) man.classList.add("rb-nhay");
        if (m.saiNhip >= 3) { khoa = true; var d = nut(c.dung); if (d) d.classList.add("kt-rung"); K.hen(ctx, 1500, function () { khoa = false; chon(c.dung); }); }
      });
    }
    ctx.giup = function () { var h = MGM.buocDung(m); if (h) chon(h.ma); };
    luot();
  }, { vi: "Ghép con rối theo lời tả!", en: "Build the shadow puppet!" });

  // ---------- Trống To Trống Nhỏ ----------
  function trongSVG(to) {          // trống naqqara hình cái bát: mặt da căng, dây chằng
    return '<svg viewBox="0 0 160 130" aria-hidden="true"><path d="M14 36Q16 112 80 122Q144 112 146 36z" fill="' + (to ? "#b5652c" : "#d39a3a") + '" stroke="#3d1a0c" stroke-width="4"/><path d="M18 44L40 100L58 48L80 116L102 48L120 100L142 44" fill="none" stroke="#f4dca8" stroke-width="4" stroke-linejoin="round"/>' +
      '<ellipse cx="80" cy="36" rx="68" ry="23" fill="#f6e6c4" stroke="#3d1a0c" stroke-width="4"/><ellipse cx="80" cy="36" rx="30" ry="9" fill="#d9b678" opacity=".7"/><path d="M14 40q66 40 132 0" stroke="#7a1c30" stroke-width="5" fill="none"/></svg>';
  }
  T.them("trong_tieng", function (ctx, m) {
    var tt = ctx.tt, noi = T.nguoiNoi(ctx), khoa = true, v = K.vungChoi(), di = (ctx.data.nhan_vat || {})[tt.di || "bich"] || {};
    ctx.san.classList.add("kt-gon");
    var tong = m.ds.reduce(function (s, d) { return s + d.tieng.length; }, 0), daLeo = 0;
    var chu = el("div", "tr-chu"), hang = el("div", "tr-hang"), thang = el("div", "tr-thang"), doi = el("div", "tr-doi");
    hang.appendChild(thang); hang.appendChild(doi); ctx.san.appendChild(chu); ctx.san.appendChild(hang);
    hang.style.height = Math.max(96, Math.min(230, v.h - (thap() ? 118 : 200))) + "px";
    for (var i = 0, s = ""; i <= tong; i++) s += '<i style="left:' + i / (tong + 1) * 100 + "%;width:" + 101 / (tong + 1) + "%;height:" + (12 + i / tong * 40) + '%"></i>';
    thang.innerHTML = s + '<div class="tr-nguoi">' + (di.tranh ? '<img src="img/nv/' + esc(di.tranh) + '.png" alt="" draggable="false">' : '<span class="emoji">🧒</span>') + "</div>";
    var nguoi = thang.querySelector(".tr-nguoi");
    [true, false].forEach(function (to) {
      var b = el("button", "tr-trong " + (to ? "tr-to" : "tr-nho"), trongSVG(to) + "<span>" + esc(U.t(to ? { vi: "trống to", en: "big drum" } : { vi: "trống nhỏ", en: "little drum" })) + "</span>");
      b.onclick = function () { go(to); };
      doi.appendChild(b);
    });
    ctx.loi.textContent = U.t(tt.huong_dan || { vi: "Nghe từ. Tiếng đọc mạnh thì gõ trống to. Tiếng đọc nhẹ thì gõ trống nhỏ.", en: "Listen to the word. Tap the big drum for the strong beat and the little drum for the soft beats." });
    function nut(to) { return doi.querySelector(to ? ".tr-to" : ".tr-nho"); }
    function rung(to) { var b = nut(to); CTP.audio.sfxHoac(to ? "trong_to" : "trong_nho", "dat"); b.classList.remove("tr-danh"); void b.offsetWidth; b.classList.add("tr-danh"); }
    function leo() { nguoi.style.left = (daLeo + 0.5) / (tong + 1) * 100 + "%"; nguoi.style.bottom = 12 + daLeo / tong * 40 + "%"; }
    // Khó: chỉ hiện chấm tròn cho mỗi tiếng, chữ hiện khi gõ đúng cả từ hoặc sau hai lần sai
    function veChu(hien) {
      var d = m.ds[m.nhip], xem = hien || m.bac !== "kho" || m.saiNhip >= 2;
      chu.innerHTML = d.tieng.map(function (t, i) { return '<b class="' + (i < m.vt ? "tr-qua " : "") + (i === d.manh && (hien || m.bac === "de" || m.saiNhip >= 2) ? "tr-manh" : "") + '">' + (xem ? esc(t) : "●") + "</b>"; }).join('<i>·</i>');
    }
    function loiTu(d) { return m.bac === "kho" && m.saiNhip < 2 ? { en: "♪ ♪ ♪", vi: NGHE_KY, doc: d.tu } : { en: d.tu, vi: d.vi }; }
    function mau(xong) {            // gõ mẫu cả từ
      var d = m.ds[m.nhip];
      d.tieng.forEach(function (t, i) { K.hen(ctx, 1200 + i * 480, function () { var e = chu.querySelectorAll("b")[i]; rung(i === d.manh); if (e) { e.classList.add("tr-sang"); K.hen(ctx, 360, function () { e.classList.remove("tr-sang"); }); } }); });
      K.hen(ctx, 1300 + d.tieng.length * 480, xong);
    }
    function tu() {
      khoa = true; K.tienDo(ctx, m.nhip, m.ds.length); veChu(); noi(loiTu(m.ds[m.nhip]));
      if (m.mau) mau(function () { khoa = false; goiY(); }); else K.hen(ctx, 700, function () { khoa = false; });
    }
    function goiY() {                // Dễ: trống cần gõ nháy sẵn; bậc khác: sau hai lần sai
      [true, false].forEach(function (t) { nut(t).classList.remove("tr-can"); });
      if (!m.xong && (m.bac === "de" && m.nhip === 0 || m.saiNhip >= 2)) nut(m.vt === m.ds[m.nhip].manh).classList.add("tr-can");
    }
    function go(to) {
      if (khoa || m.xong) return;
      var d = m.ds[m.nhip], lien = m.lien, kq = MGM.lam(m, { k: "go", to: to });
      if (kq.bo_qua) return;
      rung(to);
      if (!kq.dung) {
        khoa = true; CTP.audio.sfx("sai"); K.lac(chu); K.hen(ctx, 800, function () {
          veChu(); noi(loiTu(d), "vui");
          mau(function () { khoa = false; goiY(); if (m.saiNhip >= 3) go(d.manh === 0); });
        });
        return;
      }
      if (!kq.het) { veChu(); goiY(); return; }
      khoa = true; [true, false].forEach(function (t) { nut(t).classList.remove("tr-can"); });
      Array.prototype.forEach.call(chu.querySelectorAll("b"), function (e, i) { e.textContent = d.tieng[i]; e.className = "tr-qua" + (i === d.manh ? " tr-manh" : ""); });
      daLeo += d.tieng.length; leo(); CTP.audio.sfx("dung"); K.tienDo(ctx, m.nhip, m.ds.length);
      noi({ en: d.tu, vi: d.vi });
      var nui = tt.nui && m.lien === 2 && lien === 1 && !m.xong;
      if (nui) K.hen(ctx, 1700, function () { noi(tt.nui, "vui"); });
      K.hen(ctx, nui ? 4600 : 1800, function () { if (m.xong) K.thang(ctx, "", tt.doc || d.tu); else tu(); });
    }
    ctx.giup = function () { var h = MGM.buocDung(m); if (h) go(h.to); };
    leo(); tu();
  }, { vi: "Gõ trống theo từng tiếng!", en: "Drum the beats!" });

  // ---------- Thước Đo Sao ----------
  var G = Math.PI / 180;
  function diem(goc, r) { return [(150 + r * Math.sin(goc * G)).toFixed(1), (150 - r * Math.cos(goc * G)).toFixed(1)]; }
  function matSVG(m) {
    var s = '<circle cx="150" cy="150" r="146" fill="#a86a1c" stroke="#4a2a0c" stroke-width="4"/><circle cx="150" cy="150" r="136" fill="#e8b84e" stroke="#7a4a0c" stroke-width="2"/><circle cx="150" cy="150" r="104" fill="#1b1a52" stroke="#7a4a0c" stroke-width="4"/>', i, a, b;
    s += '<path class="ts-vung" d=""/>';
    for (i = 0; i < 720; i += m.nac) { a = diem(i / 2, 104); b = diem(i / 2, i % 60 ? 98 : 92); s += '<path d="M' + a + "L" + b + '" stroke="#ffe09a" stroke-width="' + (i % 60 ? 2 : 4) + '"/>'; }
    for (i = 1; i <= 12; i++) { a = diem(i * 30, 120); s += '<text x="' + a[0] + '" y="' + (Number(a[1]) + 8.5) + '" class="ts-so">' + i + "</text>"; }
    s += '<g fill="none" stroke="#c9963a" stroke-width="3" opacity=".75"><circle cx="150" cy="172" r="44"/><circle cx="150" cy="132" r="30"/><path d="M72 150q78 40 156 0"/></g>';
    s += '<g class="ts-phut"' + (m.nac === 60 ? ' style="display:none"' : "") + '><path d="M150 160V82" stroke="#bff3ee" stroke-width="5" stroke-linecap="round"/><path d="M150 72l7 13h-14z" fill="#bff3ee"/></g>';
    for (var p = [], j = 0; j < 10; j++) { var g = j * 36, r = j % 2 ? 8 : 19; p.push((150 + r * Math.sin(g * G)).toFixed(1) + "," + (84 - r * Math.cos(g * G)).toFixed(1)); }
    s += '<g class="ts-sao"><path d="M150 168V92" stroke="#e8a93a" stroke-width="9" stroke-linecap="round"/><polygon points="' + p.join(" ") + '" fill="#fff3b0" stroke="#b8741c" stroke-width="2.5" stroke-linejoin="round"/></g>';
    s += '<circle cx="150" cy="150" r="10" fill="#e8a93a" stroke="#4a2a0c" stroke-width="3"/>';
    s += '<g class="ts-sang"><path d="M150 2v20" stroke="#ff8f6a" stroke-width="7" stroke-linecap="round"/><circle cx="150" cy="10" r="8" fill="#ffd36a" stroke="#c2571a" stroke-width="2.5"/></g>';
    return '<svg viewBox="-4 -4 308 308" aria-hidden="true">' + s + "</svg>";
  }
  T.them("thuoc_sao", function (ctx, m) {
    var tt = ctx.tt, noi = T.nguoiNoi(ctx), khoa = false, v = K.vungChoi(), vong = 0;       // vong: tổng số phút đã xoay, để kim chạy liền không giật ngược
    ctx.san.classList.add("kt-gon");
    var hang = el("div", "ts-hang"), mat = el("div", "ts-mat", matSVG(m)), co = Math.max(150, Math.min(350, v.h - (thap() ? 70 : 118)));
    mat.style.width = mat.style.height = co + "px";
    var trai = el("button", "ts-nut", "↺"), phai = el("button", "ts-nut", "↻"), xong = el("button", "ts-xong", esc(U.t({ vi: "Đúng giờ rồi!", en: "That's the time!" })));
    var ben = el("div", "ts-ben"), hai = el("div", "ts-hai"); hai.appendChild(trai); hai.appendChild(phai); ben.appendChild(hai); ben.appendChild(xong);
    hang.appendChild(mat); hang.appendChild(ben); ctx.san.appendChild(hang);
    var sao = mat.querySelector(".ts-sao"), kim = mat.querySelector(".ts-phut"), vung = mat.querySelector(".ts-vung"), sang = mat.querySelector(".ts-sang");
    ctx.loi.textContent = U.t(tt.huong_dan || { vi: "Nghe giờ. Xoay vòng cho ngôi sao chỉ đúng giờ ấy rồi bấm “Đúng giờ rồi!”.", en: "Listen to the time. Turn the star to that time, then tap “That's the time!”" });
    function quay(e, do_) { e.style.transform = "rotate(" + do_ + "deg)"; }
    function ve() { quay(sao, vong / 2); quay(kim, vong * 6); }
    function toi(p) { var l = (p - (vong % 720 + 720) % 720 + 720) % 720; vong += l > 360 ? l - 720 : l; ve(); }
    function xoay(d) { if (khoa || m.xong) return; var kq = MGM.lam(m, { k: "xoay", d: d }); if (kq.bo_qua) return; CTP.audio.sfx("cham"); toi(kq.p); }
    trai.onclick = function () { xoay(-1); }; phai.onclick = function () { xoay(1); };
    trai.setAttribute("aria-label", "Turn back"); phai.setAttribute("aria-label", "Turn forward");
    // Kéo trực tiếp trên mặt thước: ngôi sao chạy theo ngón tay, tự về nấc gần nhất
    var dangKeo = false;
    function theo(ev) {
      var r = mat.getBoundingClientRect(), t = ev.touches ? ev.touches[0] : ev, x = t.clientX - r.left - r.width / 2, y = t.clientY - r.top - r.height / 2;
      if (khoa || m.xong || x * x + y * y < 200) return;
      var kq = MGM.lam(m, { k: "dat", p: (Math.atan2(x, -y) / G + 360) % 360 * 2 });
      if (kq.doi) { CTP.audio.sfx("cham"); toi(kq.p); }
    }
    mat.addEventListener("pointerdown", function (e) { dangKeo = true; try { mat.setPointerCapture(e.pointerId); } catch (x) { } theo(e); e.preventDefault(); });
    mat.addEventListener("pointermove", function (e) { if (dangKeo) theo(e); });
    ["pointerup", "pointercancel"].forEach(function (t) { mat.addEventListener(t, function () { dangKeo = false; }); });
    function cau(lop) { noi(m.ds[m.nhip], lop); }
    function soiVung(p) {            // sáng phần vành có đáp án
      if (p === null) { vung.setAttribute("d", ""); return; }
      var a = diem(p / 2 - 28, 136), b = diem(p / 2 + 28, 136), c = diem(p / 2 + 28, 104), d = diem(p / 2 - 28, 104);
      vung.setAttribute("d", "M" + a + "A136 136 0 0 1 " + b + "L" + c + "A104 104 0 0 0 " + d + "z");
    }
    function chot() {
      if (khoa || m.xong) return;
      var d = m.ds[m.nhip], kq = MGM.lam(m, { k: "chot" });
      if (kq.bo_qua) return;
      khoa = true;
      if (kq.dung) {
        soiVung(null); CTP.audio.sfx("dung"); K.noTai(mat); K.tienDo(ctx, m.nhip, m.ds.length); mat.classList.add("dung"); xong.classList.remove("kt-rung");
        K.hen(ctx, 1500, function () {
          mat.classList.remove("dung");
          if (!m.xong) { khoa = false; cau(); return; }
          quay(sang, 262); CTP.audio.sfxHoac("cat_roi", "sang");          // vạch bình minh tự lùi ra
          K.hen(ctx, 1700, function () { K.thang(ctx, "", tt.doc || d.en); });
        });
        return;
      }
      CTP.audio.sfx("sai"); K.lac(mat);
      K.hen(ctx, 700, function () {
        khoa = false; cau("vui");
        if (m.saiNhip >= 2) soiVung(d.p);
        if (m.saiNhip >= 3) { MGM.lam(m, { k: "dat", p: d.p - m.nac }); toi(m.p); phai.classList.add("kt-rung"); K.hen(ctx, 2500, function () { phai.classList.remove("kt-rung"); }); }
      });
    }
    xong.onclick = chot;
    ctx.giup = function () { var h = MGM.buocDung(m); if (!h) return; if (h.k === "chot") chot(); else { MGM.lam(m, { k: "dat", p: m.ds[m.nhip].p }); toi(m.p); xong.classList.add("kt-rung"); } };
    quay(sang, 202); ve(); K.tienDo(ctx, 0, m.ds.length); cau();
  }, { vi: "Xoay sao tới đúng giờ!", en: "Turn the star to the time!" });
})();
