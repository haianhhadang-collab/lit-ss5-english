// English & Adventures 3 · hop-thanh.js
// Bàn hợp thành: bé kéo một trang phép thuật gốc chồng lên trang kia (hoặc chạm trang này rồi chạm trang kia) để ra trang mới.
// choi.js mở bàn khi có sự kiện hop_san; luật nằm ở logic.js (L.hopThanh). Bàn không đóng được giữa chừng để trang không bị bỏ quên.
"use strict";
(function () {
  var H = CTP.hopThanh = {}, el = CTP.el, esc = CTP.esc;

  function icon(d, p, kc) { return (CTP.iconPhep && CTP.iconPhep(p, kc)) || '<span class="emoji" style="font-size:' + Math.round(kc * 0.8) + 'px">' + esc((d.phep[p] || {}).icon || "✨") + "</span>"; }

  H.mo = function (data, st, ma, xong) {
    var U = CTP.ui, ph = data.phep[ma], chong = ph.hop.map(function (p) { return [p]; }), chon = -1, daXong = false, dong;
    var hop = el("div", "hop ht-hop");
    hop.appendChild(el("h3", "", esc(U.t({ vi: "Hợp thành phép thuật", en: "Make a new power" }))));
    hop.appendChild(el("div", "ht-nhac", esc(U.t({ vi: "Kéo trang này chồng lên trang kia để ra phép thuật mới.", en: "Drag one page onto the other to make a new power." }))));
    var ban = el("div", "ht-ban"), vongTu = el("div", "ht-tu");
    hop.appendChild(ban);
    // các từ riêng của trang mới đã ghép, xếp thành hàng dưới bàn
    (ph.tu_loi || []).forEach(function (t) { if (st.tu[t]) vongTu.appendChild(el("span", "", esc(data.tu[t].en.toUpperCase()))); });
    hop.appendChild(vongTu);

    function trang(nhom, i) {
      var e = el("div", "ht-trang" + (chon === i ? " chon" : "") + (nhom.length > 1 ? " chong" : ""));
      e.setAttribute("data-tha", "ht:" + i);
      var p0 = data.phep[nhom[0]] || {};
      e.innerHTML = '<div class="ht-hinh">' + nhom.map(function (p) { return icon(data, p, nhom.length > 1 ? 62 : 92); }).join("") + "</div>" +
        '<div class="ht-ten">' + nhom.map(function (p) { return esc(((data.phep[p] || {}).en || p).toUpperCase()); }).join(" + ") + "</div>" +
        (CTP.coViet() && nhom.length === 1 ? '<div class="ht-vi">' + esc(p0.vi || "") + "</div>" : "");
      CTP.ui.keo(e, {
        ghost: '<div class="ht-bay">' + icon(data, nhom[0], 84) + "</div>",
        khiCham: function () {
          if (daXong) return;
          CTP.audio.sfx("cham");
          if (chon >= 0 && chon !== i) { gop(chon, i); return; }
          chon = chon === i ? -1 : i;
          CTP.audio.doc(p0.en || nhom[0]);
          ve();
        },
        khiTha: function (dich) {
          var s = dich ? dich.getAttribute("data-tha") : "";
          if (s && s.indexOf("ht:") === 0 && Number(s.slice(3)) !== i) gop(i, Number(s.slice(3)));
        }
      });
      return e;
    }
    function ve() {
      ban.innerHTML = "";
      chong.forEach(function (n, i) {
        if (i) ban.appendChild(el("div", "ht-cong", "+"));
        ban.appendChild(trang(n, i));
      });
      if (!daXong && chong.length > 1) ban.appendChild(el("div", "ht-tay emoji", "👆"));
    }
    function gop(a, b) {
      if (daXong || a === b || !chong[a] || !chong[b]) return;
      chong[b] = chong[b].concat(chong[a]);
      chong.splice(a, 1);
      chon = -1;
      CTP.audio.sfx("dat");
      if (chong.length > 1) { ve(); return; }
      daXong = true;
      ban.innerHTML = "";
      var moi = el("div", "ht-trang moi", '<div class="ht-hinh">' + icon(data, ma, 130) + '</div><div class="ht-ten">' + esc((ph.en || ma).toUpperCase()) + "</div>" +
        (CTP.coViet() ? '<div class="ht-vi">' + esc(ph.vi || "") + "</div>" : ""));
      ban.appendChild(moi);
      hop.className += " ht-xong";
      CTP.audio.sfxHoac("den_sang", "sang");
      var r = moi.getBoundingClientRect();
      CTP.choi.no(r.left + r.width / 2, r.top + r.height / 2, ph.mau || "#e8a93a", 34);
      setTimeout(function () { dong(); xong(); }, 1500);
    }
    H._dang = { gop: gop, so: function () { return chong.length; } };     // bài kiểm giao diện dùng
    dong = U.phu(hop, { khongDong: true });
    CTP.audio.sfxHoac("gio_giay", "mo");
    ve();
  };
})();
