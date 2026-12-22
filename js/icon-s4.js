// English & Adventures 4 · icon-s4.js
// Bộ icon riêng Season 4 (Vương Quốc Trên Lề) thay biểu tượng cảm xúc trong dữ liệu: điểm chạm, nhân vật phụ chưa có chân dung,
// điểm trên bản đồ, thẻ nghĩa của từ. Bảng biểu tượng → ảnh nằm ở CTP.ICON_S4.emoji (js/icon-s4-bang.js, do tools/icon-s4.py sinh;
// chỉ gồm icon đã vẽ, nên biểu tượng chưa có ảnh vẫn đi đường cũ của engine).
// Atlas tám nút menu: khi đã ghép (CTP.ICON_S4.atlas) thì gắn lớp "co-atlas-s4" lên <html>, css/s4.css đổi ảnh nền.
// Nạp SAU vatpham-hinhanh.js và vat-cu.js. Không sửa dữ liệu truyện hay bản lưu.
"use strict";
(function () {
  var B = CTP.ICON_S4 || {}, bang = B.emoji || {}, ds = Object.keys(bang);
  if (B.atlas) document.documentElement.classList.add("co-atlas-s4");
  // 10/12: tranh nghĩa của từ tra theo nghĩa tiếng Việt (B.nghia), vì một emoji dùng ở nhiều chỗ (🌀 vừa là quạt vừa là lò xo)
  var nghia = B.nghia || {}, gocNghia = CTP.hinhNghia;
  if (gocNghia && Object.keys(nghia).length) CTP.hinhNghia = function (d, tu, icon, dung, vi) {
    var s = vi && nghia[String(vi).trim()];
    return s ? anh(s) : gocNghia.apply(this, arguments);
  };
  if (!ds.length) return;
  // khớp chuỗi dài trước, chấp nhận dấu biến thể U+FE0F theo sau
  ds.sort(function (a, b) { return b.length - a.length; });
  var re = new RegExp("(?:" + ds.map(function (e) { return e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")️?", "g");
  function tim(e) { return bang[e] || bang[String(e).replace(/️/g, "")]; }
  function anh(src) {
    return '<img class="dream-item-image ctp-art ctp-emoji vat-rieng icon-s4" src="' + CTP.esc(src) + '" alt="" draggable="false" ' +
      'style="display:inline-block;width:1em;height:1em;pointer-events:none;object-fit:contain;vertical-align:middle">';
  }
  var gocHinh = CTP.hinhEmoji, gocCo = CTP.coAnhEmoji, gocHtml = CTP.htmlEmoji, gocCanvas = CTP.veEmojiCanvas;
  CTP.hinhEmoji = function (e) { var s = tim(e); return s ? anh(s) : gocHinh(e); };
  CTP.coAnhEmoji = function (e) { return !!tim(e) || gocCo(e); };
  // Thay trong các nút chữ của phần HTML mới tạo (bỏ qua script, style, textarea, option, svg), rồi để engine thay nốt bằng ảnh cũ.
  CTP.htmlEmoji = function (html) {
    if (typeof html !== "string") return html;
    re.lastIndex = 0;
    if (!re.test(html)) return gocHtml(html);
    var box = document.createElement("div"); box.innerHTML = html;
    var w = document.createTreeWalker(box, 4, null, false), n, list = [];
    while ((n = w.nextNode())) {
      var p = n.parentNode, bo = false;
      while (p && p !== box) { if (/^(SCRIPT|STYLE|TEXTAREA|OPTION|SVG)$/i.test(p.nodeName)) { bo = true; break; } p = p.parentNode; }
      re.lastIndex = 0;
      if (!bo && re.test(n.nodeValue)) list.push(n);
    }
    list.forEach(function (t) {
      var s = t.nodeValue, out = "", i = 0, m;
      re.lastIndex = 0;
      while ((m = re.exec(s))) { out += CTP.esc(s.slice(i, m.index)) + anh(tim(m[0])); i = m.index + m[0].length; }
      out += CTP.esc(s.slice(i));
      var tam = document.createElement("span"), frag = document.createDocumentFragment();
      tam.innerHTML = out;
      while (tam.firstChild) frag.appendChild(tam.firstChild);
      t.parentNode.replaceChild(frag, t);
    });
    return gocHtml(box.innerHTML);
  };
  // Bản đồ vẽ trên canvas
  var nap = {};
  CTP.veEmojiCanvas = function (g, e, x, y, co) {
    var s = tim(e); if (!s) return gocCanvas ? gocCanvas(g, e, x, y, co) : false;
    var a = nap[s], cv = g.canvas;
    if (!a) {
      a = nap[s] = { image: new Image(), cho: [], hong: false };
      a.image.onload = function () { var c = a.cho; a.cho = []; c.forEach(function (k) { if (k._moTa) CTP.ve.nen(k, k._moTa, k.width, k.height); }); };
      a.image.onerror = function () { a.hong = true; a.cho = []; };
      a.image.src = s;
    }
    if (a.hong) return gocCanvas ? gocCanvas(g, e, x, y, co) : false;
    if (a.image.complete && a.image.naturalWidth) g.drawImage(a.image, x - co / 2, y - co / 2, co, co);
    else if (a.cho.indexOf(cv) < 0) a.cho.push(cv);
    return true;
  };
})();
