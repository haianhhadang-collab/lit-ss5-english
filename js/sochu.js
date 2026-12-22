// Journey of the Dreams · sochu.js
// Từ Điển: trang Chữ (từ của truyện, mảnh đã có), bàn ghép (kéo mảnh vào đúng thứ tự → đọc to → chọn nghĩa),
// trang Phép (đủ từ lõi thì sáng), Kỷ vật (Bộ sưu tập), Album kỷ niệm. Sai thì gợi ý, không phạt.
"use strict";
(function () {
  var S = CTP.soChu = {};
  var L = CTP.L, U = CTP.ui, el = CTP.el, esc = CTP.esc;
  var dongSo = null, giay = null, tabDang = "chu";

  function D() { return CTP.choi.data(); }
  function ST() { return CTP.choi.st(); }

  var cheXem = false;     // mở từ sảnh: chỉ xem, ghép thì vào chơi
  var khoa = null;        // 30/11: hướng dẫn bắt buộc (Truyện 1): { tu, xong } — sổ không đóng được tới khi ghép xong, chọn đúng nghĩa
  S.mo = function (tab, o) {
    if (dongSo) dongSo();
    if (o) cheXem = !!o.xem; else if (!tab) cheXem = false;
    // bậc có thể vừa đổi trong Tùy chọn: cập nhật luật từ bắt buộc; hạ xuống Dễ thì trang phép đủ từ sáng ngay
    if (!cheXem && !khoa && ST() && D()) { var evBac = L.datBac(D(), ST(), U.bac()); if (evBac.length) { CTP.choi.xuLy(evBac); return; } }
    tabDang =tab || (L.tuChoGhep(D(), ST()).length ? "chu" : tabDang || "chu");
    var w = el("div", "so-chu" + (khoa ? " khoa" : ""));
    w.appendChild(el("div", "td-so", CTP.svg("so", 40) + esc(U.t({ vi: "Từ Điển", en: "Dictionary" }))));
    var t = el("div", "tab-loc");
    if (khoa) t.style.display = "none";
    [["chu", "Chữ", "Words"], ["phep", "Phép thuật", "Spells"], ["ky", "Kỷ vật", "Keepsakes"], ["ket", "Album", "Album"]].forEach(function (x) {
      var b = el("span", "tab" + (tabDang === x[0] ? " dang" : ""), esc(U.tt(x[1], x[2])));
      b.onclick = function () { CTP.audio.sfx("trang"); tabDang = x[0]; S.mo(x[0]); };
      t.appendChild(b);
    });
    w.appendChild(t);
    var ra = el("button", "nut-tron dong-ra", CTP.svg("dong", 30));
    ra.onclick = function () { CTP.audio.sfx("nut"); dong(); };
    if (!khoa) w.appendChild(ra);
    giay = el("div", "giay-so");
    w.appendChild(giay);
    var dongPhu = U.phu(w, khoa ? { khongDong: true } : { dong: function () { dong(); } });
    function dong() { dongPhu(); dongSo = null; CTP.choi.ve(); }
    dongSo = dong;
    if (tabDang === "chu") trangChu();
    else if (tabDang === "phep") trangPhep();
    else if (tabDang === "ky") giay.appendChild(U.noiSuuTap(D()));
    else giay.appendChild(U.noiSoKet(D()));
  };

  // ---------- Trang Chữ ----------
  function trangChu() {
    var d = D(), st = ST();
    var cho = L.tuChoGhep(d, st);
    if (cho.length) giay.appendChild(el("div", "dong", "<b>" + esc(U.t({ vi: "Chạm vào từ đang nhấp nháy để ghép!", en: "Tap a shining word to spell it!" })) + "</b>"));
    // thứ tự: chờ ghép, đã sáng, đang tìm (đã có ít nhất một mảnh)
    var ds = [];
    for (var tu in d.tu) {
      var co = L.manhCo(d, st, tu), so = 0;
      for (var i = 0; i < co.length; i++) if (co[i]) so++;
      var tt = st.tu[tu] ? 1 : cho.indexOf(tu) >= 0 ? 0 : so ? 2 : 3;
      if (tt === 3 && !d.tu[tu].loi) continue;     // từ phụ chưa thấy mảnh nào thì giấu
      ds.push({ tu: tu, tt: tt, co: co });
    }
    ds.sort(function (a, b) { return a.tt - b.tt; });
    ds.forEach(function (x) {
      var w = d.tu[x.tu], c = el("div", "the-tu" + (x.tt === 1 ? " sang" : x.tt === 0 ? " san nhay" : ""));
      c.appendChild(el("div", "icon emoji", x.tt === 1 ? CTP.hinhNghia(d, x.tu, w.icon || "⭐", true, w.vi) : "❔"));
      var chu = "";
      for (var i = 0; i < w.manh.length; i++) chu += x.co[i] || x.tt === 1 ? esc(w.manh[i]) : '<span class="thieu">' + "_".repeat(w.manh[i].length) + "</span>";
      c.appendChild(el("div", "chu", chu));
      if (x.tt === 1) c.appendChild(el("div", "nghia", CTP.coViet() ? esc(w.vi) : ""));
      else if (x.tt === 0) c.appendChild(el("div", "nghia", "<b>" + esc(U.tt("Ghép ngay!", "Spell it now!")) + "</b>"));
      else c.appendChild(el("div", "nghia", esc(w.loi ? U.tt("từ phép thuật", "magic word") : U.tt("từ thêm", "bonus word"))));
      if (laTuThuong(d, st, x.tu)) c.appendChild(saoThem());
      c.onclick = function () {
        CTP.audio.sfx("nut");
        if (x.tt === 1) chiTiet(x.tu);
        else if (x.tt === 0) { if (cheXem) U.bao({ vi: "Bấm nút Chơi để vào truyện rồi hẵng ghép nhé.", en: "Press PLAY, then spell it." }); else banGhep(x.tu); }
        else U.bao({ vi: "Còn thiếu mảnh chữ. Tìm thêm trong tranh nhé!", en: "Find more letter pieces!" });
      };
      giay.appendChild(c);
    });
    if (!ds.length) giay.appendChild(el("div", "dong", esc(U.tt("Chưa có mảnh chữ nào. Đi tìm trong tranh nhé!", "No letter pieces yet. Look for them in the pictures!"))));
  }

  // ---------- Trang một từ đã sáng (3/12: trước chỉ phát tiếng, bấm vào trông như không ăn) ----------
  // Tranh lớn, chữ, nút loa, nghĩa, các mảnh chữ đã ghép, thuộc phép thuật nào, câu đố của truyện; đọc to khi mở.
  function chiTiet(tu) {
    var d = D(), w = d.tu[tu], kho = !CTP.coViet();
    giay.innerHTML = "";
    var x = el("div", "chi-tiet-tu");
    x.appendChild(el("div", "icon emoji", CTP.hinhNghia(d, tu, w.icon || "⭐", true, w.vi)));
    var to = el("div", "dong-to", esc(w.en.toUpperCase()) + " ");
    var loa = el("button", "nut-tron emoji", "🔊");
    loa.title = U.t({ vi: "Nghe đọc", en: "Listen" });
    loa.onclick = function (e) { e.stopPropagation(); CTP.audio.doc(w.en); };
    to.appendChild(loa);
    x.appendChild(to);
    if (!kho && w.vi) x.appendChild(el("div", "nghia-to", esc(w.vi)));
    var hang = el("div", "manh-hang");
    w.manh.forEach(function (m) { hang.appendChild(el("span", "manh-ghep", esc(m))); });
    x.appendChild(hang);
    var ph = null;
    for (var p in d.phep) if ((d.phep[p].tu_loi || []).indexOf(tu) >= 0) { ph = d.phep[p]; break; }
    if (ph) x.appendChild(el("div", "dong", esc(U.t({ vi: "Từ phép thuật của " + ph.en.toUpperCase(), en: "A magic word of " + ph.en.toUpperCase() }))));
    if (!kho && w.goi_y) x.appendChild(el("div", "goi-y", esc(w.goi_y)));
    var duoi = el("div", "dong-nut");
    duoi.appendChild(U.nut("🔙 " + U.t({ vi: "Từ Điển", en: "Dictionary" }), "nho", function () { CTP.audio.sfx("trang"); S.mo("chu"); }));
    x.appendChild(duoi);
    giay.appendChild(x);
    CTP.audio.doc(w.en);
  }

  // ---------- Bàn ghép ----------
  // Từ chỉ có 1–2 mảnh thì thêm 1 mảnh nhiễu (D37). Không phạt khi sai: mảnh sai bật về, sai 2 lần thì tự đặt 1 mảnh đúng.
  function banGhep(tu) {
    var d = D(), st = ST(), w = d.tu[tu];
    giay.innerHTML = "";
    var ban = el("div", "ban-ghep");
    ban.appendChild(el("div", "dong", "<b>" + esc(U.t({ vi: "Kéo các mảnh vào ô theo đúng thứ tự", en: "Put the pieces in order" })) + "</b>"));
    var hangO = el("div", ""), khay = el("div", "khay"), duoi = el("div", "dong-nut");
    ban.appendChild(hangO); ban.appendChild(khay); ban.appendChild(duoi);
    giay.appendChild(ban);
    var o = [], manh = w.manh.slice(), soSai = 0;
    if (manh.length <= 2) manh.push(nhieu(w));
    CTP.shuffle(manh);
    // tránh xếp sẵn đúng thứ tự
    if (manh.slice(0, w.manh.length).join("") === w.manh.join("")) manh.reverse();
    for (var i = 0; i < w.manh.length; i++) {
      var oi = el("div", "o-dat");
      oi.setAttribute("data-tha", "dat:" + i);
      (function (i) { oi.onclick = function () { if (o[i]) traVe(i); }; })(i);
      hangO.appendChild(oi);
      o.push(null);
    }
    var cacManh = manh.map(function (m, k) { return { id: k, chu: m, el: null, o: -1 }; });
    function veManh(m) {
      var e = el("div", "manh-ghep", esc(m.chu));
      m.el = e;
      U.keo(e, {
        ghost: esc(m.chu), du_lieu: m,
        khiCham: function () {
          if (m.o >= 0) { traVe(m.o); return; }
          for (var i = 0; i < o.length; i++) if (!o[i]) { dat(m, i); return; }
        },
        khiTha: function (dich) {
          var t = dich ? dich.getAttribute("data-tha") : "";
          if (t && t.indexOf("dat:") === 0) dat(m, Number(t.slice(4)));
        }
      });
      return e;
    }
    function veLai() {
      for (var i = 0; i < o.length; i++) {
        var oi = hangO.children[i];
        oi.innerHTML = ""; oi.className = "o-dat" + (o[i] ? " day" : "");
        if (o[i]) oi.appendChild(veManh(o[i]));
      }
      khay.innerHTML = "";
      cacManh.forEach(function (m) { if (m.o < 0) khay.appendChild(veManh(m)); });
    }
    function dat(m, i) {
      CTP.audio.sfx("dat");
      if (m.o >= 0) o[m.o] = null;
      if (o[i]) { o[i].o = -1; }
      o[i] = m; m.o = i;
      veLai();
      kiem();
    }
    function traVe(i) { if (!o[i]) return; o[i].o = -1; o[i] = null; CTP.audio.sfx("cham"); veLai(); }
    function kiem() {
      for (var i = 0; i < o.length; i++) if (!o[i]) return;
      var kq = L.ghep(d, st, tu, o.map(function (m) { return m.chu; }));
      if (kq.dung) { CTP.choi.xuLy(kq.ev.filter(function (e) { return e.k !== "doc"; })); thanhCong(); return; }
      CTP.choi.xuLy(kq.ev);
      soSai++;
      CTP.audio.sfx("sai");
      kq.sai.forEach(function (i) { var oi = hangO.children[i]; oi.className += " sai"; });
      setTimeout(function () {
        kq.sai.forEach(function (i) { if (o[i]) { o[i].o = -1; o[i] = null; } });
        if (soSai >= 2) datMotManhDung();
        veLai();
        U.bao(soSai >= 2 ? { vi: "Từ Điển xếp giúp một mảnh rồi đó!", en: "Here is a hint!" } : { vi: "Gần đúng rồi! Thử đổi chỗ các mảnh xem.", en: "Almost! Try again." });
      }, 450);
    }
    function datMotManhDung() {
      for (var i = 0; i < o.length; i++) {
        if (o[i]) continue;
        for (var k = 0; k < cacManh.length; k++) {
          var m = cacManh[k];
          if (m.o < 0 && m.chu.toUpperCase() === w.manh[i].toUpperCase()) { o[i] = m; m.o = i; return true; }
        }
      }
      return false;
    }
    // vật gợi ý ghép (bánh mì…)
    for (var ma in d.vat_pham) {
      var v = d.vat_pham[ma];
      if (L.tacDung(d, st, v, "goi_y_ghep") && st.tui[ma] > 0) (function (ma, v) {
        var bb = U.nut(v.icon + " " + v.en + " ×" + st.tui[ma], "nho", function () {
          // bỏ một mảnh sai đang đặt (nếu có) rồi đặt một mảnh đúng
          for (var i = 0; i < o.length; i++) if (o[i] && o[i].chu.toUpperCase() !== w.manh[i].toUpperCase()) { o[i].o = -1; o[i] = null; }
          if (!datMotManhDung()) return;
          CTP.choi.xuLy(L.dungVatSoChu(d, st, ma));
          veLai(); kiem();
          bb.disabled = true;
        });
        bb.innerHTML = CTP.hinhVat(d, ma) + " " + esc(v.en) + " ×" + st.tui[ma];
        duoi.appendChild(bb);
      })(ma, v);
    }
    if (!khoa) duoi.appendChild(U.nut("🔙 " + U.tt("Từ Điển", "Dictionary"), "nho", function () { S.mo("chu"); }));
    veLai();

    function thanhCong() {
      CTP.audio.sfx("dung");
      giay.innerHTML = "";
      var x = el("div", "ban-ghep");
      var to = el("div", "dong-to", esc(w.en.toUpperCase()) + " ");
      var loa = el("button", "nut-tron emoji", "🔊");
      loa.onclick = function () { CTP.audio.doc(w.en); };
      to.appendChild(loa);
      x.appendChild(to);
      x.appendChild(el("div", "dong", "<b>" + esc(U.t({ vi: "Từ này nghĩa là gì? Chọn tranh đúng nhé.", en: "What does it mean? Pick a picture." })) + "</b>"));
      var hang = el("div", "");
      x.appendChild(hang);
      var sai2 = 0, dsNghia = [];
      w.nghia.forEach(function (n, i) {
        var c = el("div", "lua-nghia");
        c.appendChild(el("div", "icon emoji", CTP.hinhNghia(d, tu, n.icon, n.dung, n.vi)));
        if (CTP.coViet()) c.appendChild(el("div", "t", esc(n.vi)));
        c.onclick = function () {
          var kq = L.chonNghia(d, st, tu, i);
          if (kq.dung) {
            CTP.audio.sfx("sang");
            var r = c.getBoundingClientRect(); CTP.choi.no(r.left + r.width / 2, r.top + r.height / 2, "#ffd54a", 20);
            CTP.audio.doc(w.en);
            // từ vừa sáng có đoạn gắn kèm (khi_tu_sang), hoặc trang phép sáng: gập sổ để bé xem cảnh
            var coCanh = kq.ev.some(function (x) { return x.k === "thoai" || x.k === "phep_sang" || x.k === "hop_san" || x.k === "di" || x.k === "lua_chon" || x.k === "ket"; });
            if (khoa) {                                  // hướng dẫn bắt buộc: ghép xong thì gập sổ, chơi tiếp
              var k = khoa; khoa = null;
              setTimeout(function () { if (dongSo) dongSo(); CTP.choi.xuLy(kq.ev); if (k.xong) k.xong(); }, 900);
              return;
            }
            setTimeout(function () { if (coCanh && dongSo) dongSo(); else S.mo("chu"); CTP.choi.xuLy(kq.ev); }, 700);
            return;
          }
          CTP.choi.xuLy(kq.ev);
          CTP.audio.sfx("sai");
          sai2++;
          c.className = "lua-nghia sai";
          U.bao(w.goi_y ? { vi: "Gợi ý: " + w.goi_y, en: "Listen again: " + w.en } : { vi: "Nghe lại và thử tranh khác nhé.", en: "Listen and try again." }, 3500);
          if (sai2 >= 2) dsNghia.forEach(function (o2, j) { if (w.nghia[j].dung) o2.className = "lua-nghia goi"; });
          CTP.audio.doc(w.en);
        };
        dsNghia.push(c);
        hang.appendChild(c);
      });
      // vật bỏ nghĩa nhiễu (hạt sáng…)
      var duoi2 = el("div", "dong-nut");
      for (var ma in d.vat_pham) {
        var v = d.vat_pham[ma];
        if (L.tacDung(d, st, v, "bo_nhieu") && st.tui[ma] > 0) (function (ma, v) {
          var bb = U.nut(v.icon + " " + v.en, "nho", function () {
            for (var j = 0; j < w.nghia.length; j++) if (!w.nghia[j].dung && dsNghia[j].style.visibility !== "hidden") { dsNghia[j].style.visibility = "hidden"; break; }
            CTP.choi.xuLy(L.dungVatSoChu(d, st, ma));
            bb.disabled = true;
          });
          bb.innerHTML = CTP.hinhVat(d, ma) + " " + esc(v.en);
          duoi2.appendChild(bb);
        })(ma, v);
      }
      x.appendChild(duoi2);
      giay.appendChild(x);
      CTP.audio.doc(w.en);
    }
  }
  // Mảnh nhiễu: lấy một mảnh của từ khác cùng độ dài, không trùng mảnh của từ này
  function nhieu(w) {
    var d = D(), ung = [];
    for (var t in d.tu) d.tu[t].manh.forEach(function (m) {
      if (w.manh.indexOf(m) < 0 && Math.abs(m.length - w.manh[0].length) <= 1) ung.push(m);
    });
    if (!ung.length) ung = "BDKLMPSTZ".split("").filter(function (c) { return w.manh.indexOf(c) < 0; });
    return ung[Math.floor(Math.random() * ung.length)];
  }
  S.banGhep = function (tu) { S.mo("chu"); banGhep(tu); };
  // Hướng dẫn bắt buộc: mở thẳng bàn ghép từ tu, không đóng được tới khi ghép và chọn đúng nghĩa; xong thì gọi xong()
  S.batBuoc = function (tu, xong) { khoa = { tu: tu, xong: xong }; cheXem = false; S.mo("chu"); banGhep(tu); };
  S.dangKhoa = function () { return !!khoa; };

  // ---------- Từ thưởng (Season 2, bậc Dễ): từ muc 3 trong tu_loi, nhặt được nhưng không chặn trang phép ----------
  // Một từ là từ thưởng khi nó nằm trong tu_loi của ít nhất một phép và không bắt buộc ở phép nào chứa nó.
  function laTuThuong(d, st, tu) {
    var co = false;
    for (var p in d.phep) {
      if ((d.phep[p].tu_loi || []).indexOf(tu) < 0) continue;
      if (L.tuBatBuoc(d, st, p).indexOf(tu) >= 0) return false;
      co = true;
    }
    return co;
  }
  // Dấu nhẹ "thêm sao" cạnh từ thưởng
  function saoThem() {
    var s = el("span", "sao-them", "+★");
    s.title = U.t({ vi: "Từ thưởng: thêm sao, không bắt buộc", en: "Bonus word: an extra star, not required" });
    return s;
  }

  // ---------- Trang Phép ----------
  function trangPhep() {
    var d = D(), st = ST(), n = 0;
    for (var p in d.phep) {
      n++;
      var ph = d.phep[p], muon = ph.muon && !st.phep[p];
      var c = el("div", "trang-phep" + (st.phep[p] ? " sang" : "") + (muon ? " muon" : ""));
      var icP = CTP.iconPhep && CTP.iconPhep(p, 56);                 // 30/11: icon minh họa tám hệ phép
      c.appendChild(el("div", "icon" + (icP ? "" : " emoji"), icP || esc(ph.icon)));
      c.appendChild(el("div", "dong-to", esc(ph.en.toUpperCase())));
      if (CTP.coViet()) c.appendChild(el("div", "dong", esc(ph.vi)));
      // Season 2: phép mượn của Bông và Bịch, chưa sáng thì chữ phai, kèm dòng nguồn gốc
      if (ph.hop) c.appendChild(el("div", "cong-thuc", ph.hop.map(function (g) {      // Season 3: công thức của trang hợp thành
        return '<span class="' + (st.phep[g] ? "co" : "") + '">' + ((CTP.iconPhep && CTP.iconPhep(g, 30)) || esc((d.phep[g] || {}).icon || "✨")) + "</span>";
      }).join("<b>+</b>")));
      if (muon) c.appendChild(el("div", "dong muon-tu", esc(U.t({ vi: "Mượn từ Sổ của Bông và Bịch", en: "Borrowed from Bông and Bịch's book" }))));
      var can = L.tuBatBuoc(d, st, p), ds = el("div", "ds");
      ph.tu_loi.forEach(function (tu) {
        var w = d.tu[tu], thuong = can.indexOf(tu) < 0;
        var sp = el("span", (st.tu[tu] ? "co" : "") + (thuong ? " thuong" : ""), st.tu[tu] ? esc(w.en.toUpperCase()) : "?".repeat(w.en.length));
        if (thuong) sp.appendChild(saoThem());
        ds.appendChild(sp);
      });
      c.appendChild(ds);
      var co = can.filter(function (tu) { return st.tu[tu]; }).length;
      var soThuong = ph.tu_loi.length - can.length;
      c.appendChild(el("div", "dong", st.phep[p]
        ? esc(U.t({ vi: "Đã sáng! Kéo trang phép thuật vào vầng sáng trong cảnh.", en: "Ready! Drag it to the glowing ring." }))
        : esc(U.t({ vi: "Đã có " + co + "/" + can.length + " từ phép thuật" + (soThuong ? " (thêm " + soThuong + " từ thưởng)" : ""),
          en: co + "/" + can.length + " magic words" + (soThuong ? " (+" + soThuong + " bonus)" : "") }))));
      if (st.phep[p] && ph.lenh) (function (ph) { c.onclick = function () { if (ph.lenh.g && CTP.audio.docThoai) CTP.audio.docThoai(ph.lenh, ph.lenh.en, ph.lenh.ai || "leo"); else CTP.audio.doc(ph.lenh.en); U.bao(ph.lenh.en); }; })(ph);
      giay.appendChild(c);
    }
    if (!n) giay.appendChild(el("div", "dong", esc(U.tt("Truyện này chưa có trang phép thuật.", "This story has no magic pages yet."))));
  }
})();
