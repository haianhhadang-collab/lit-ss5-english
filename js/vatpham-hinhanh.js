// Lớp hiển thị vật phẩm/emoji. Không sửa dữ liệu truyện, trạng thái hoặc bản lưu.
"use strict";
(function () {
  var K = window.DreamItems;
  if (!K) return;
  var bang = K.data.emoji, cay = {}, gocEl = CTP.el;
  Object.keys(bang).forEach(function (e) {
    var n = cay;
    for (var i = 0; i < e.length; i++) n = n[e[i]] || (n[e[i]] = {});
    n.emoji = e;
  });
  function coChu(s) { for (var i = 0; i < s.length; i++) if (cay[s[i]]) return true; return false; }
  function theoCo(html, cls, d, ma) {
    // Dùng em để giữ đúng cỡ mà CSS cũ/điểm chạm đặt sau khi tạo phần tử.
    return html.replace('class="dream-item-image"', 'class="dream-item-image ctp-art ' + cls + '"' +
      (ma ? ' data-vat="' + CTP.esc(ma) + '" data-truyen="' + CTP.esc(d.ma) + '"' : ''))
      .replace(/ width="\d+" height="\d+"/, '')
      .replace('display:inline-block;', 'display:inline-block;width:1em;height:1em;pointer-events:none;');
  }
  CTP.coAnhEmoji = function (e) { return !!(bang[e] || bang[String(e).replace(/\ufe0f/g, '')]); };
  CTP.hinhEmoji = function (e) { return theoCo(K.emojiHTML(e, 48, { decorative: true }), 'ctp-emoji'); };
  // 6/12: Season 2 khai ảnh vật phẩm riêng ở CTP.CAU_HINH.hinh_vat { MA: đường dẫn }; Season 1 không khai thì như cũ.
  var rieng = (CTP.CAU_HINH && CTP.CAU_HINH.hinh_vat) || {};
  CTP.coHinhRieng = function (ma) { return !!rieng[ma]; };
  CTP.hinhVat = function (d, ma) {
    if (rieng[ma] && d && d.vat_pham && d.vat_pham[ma])
      return '<img class="dream-item-image ctp-art ctp-vat vat-rieng" data-vat="' + CTP.esc(ma) + '" data-truyen="' + CTP.esc(d.ma) + '" src="' + rieng[ma] + '" alt="" draggable="false" style="display:inline-block;width:1em;height:1em;pointer-events:none;object-fit:contain;vertical-align:middle">';
    if (d && d.vat_pham && d.vat_pham[ma] && K.getItem(d.ma, ma))
      return theoCo(K.itemHTML(d.ma, ma, 48, { decorative: true }), 'ctp-vat', d, ma);
    return d && d.vat_pham && d.vat_pham[ma] ? CTP.esc(d.vat_pham[ma].icon || '') : '';
  };
  CTP.hinhNghia = function (d, tu, icon, dung) {
    var v = d && d.vat_pham && d.vat_pham[tu];
    return dung && v && String(v.icon).replace(/\ufe0f/g, '') === String(icon).replace(/\ufe0f/g, '')
      ? CTP.hinhVat(d, tu) : CTP.esc(icon || '');
  };
  // Chỉ thay text node trong phần DOM mới tạo, trước khi gắn listener.
  // Không sửa thuộc tính, tên từ, data-doc, input, SVG hoặc innerHTML của cảnh đang chơi.
  function thayChu(root) {
    var list = [], walker = document.createTreeWalker(root, 4, null, false), node;
    while ((node = walker.nextNode())) {
      var p = node.parentNode, bo = false;
      while (p && p !== root.parentNode) {
        if (/^(SCRIPT|STYLE|TEXTAREA|OPTION|SVG)$/i.test(p.nodeName)) { bo = true; break; }
        p = p.parentNode;
      }
      if (!bo && coChu(node.nodeValue)) list.push(node);
    }
    list.forEach(function (text) {
      var s = text.nodeValue, out = '', plain = '', i = 0, thay = false;
      while (i < s.length) {
        var n = cay, j = i, match = null, end = i;
        while (j < s.length && n[s[j]]) { n = n[s[j++]]; if (n.emoji) { match = n.emoji; end = j; } }
        if (match) { out += CTP.esc(plain) + CTP.hinhEmoji(match); plain = ''; i = end; thay = true; }
        else plain += s[i++];
      }
      if (!thay) return;
      var box = document.createElement('span'), frag = document.createDocumentFragment();
      box.innerHTML = out + CTP.esc(plain);
      while (box.firstChild) frag.appendChild(box.firstChild);
      text.parentNode.replaceChild(frag, text);
    });
    return root;
  }
  CTP.htmlEmoji = function (html) {
    if (typeof html !== 'string' || !coChu(html)) return html;
    var box = document.createElement('div'); box.innerHTML = html; thayChu(box); return box.innerHTML;
  };
  CTP.el = function (tag, cls, html) {
    var e = gocEl(tag, cls, /^(textarea|option|script|style|svg)$/i.test(tag) ? html : CTP.htmlEmoji(html));
    var record = typeof html === 'string' && (bang[html] || bang[html.replace(/\ufe0f/g, '')]);
    if (String(tag).toLowerCase() === 'button' && record) {
      var labels = { '🔊': { vi: 'Nghe đọc', en: 'Listen' }, '👁': { vi: 'Hiện bản dịch', en: 'Show translation' }, '🙈': { vi: 'Ẩn bản dịch', en: 'Hide translation' }, '✖': { vi: 'Đóng', en: 'Close' } };
      var label = labels[html.replace(/\ufe0f/g, '')];
      e.setAttribute('aria-label', label ? (CTP.ui && CTP.ui.t ? CTP.ui.t(label) : label.vi) : record.name);
    }
    return e;
  };

  // Ảnh điểm chạm: chỉ gắn vật phẩm khi nguồn ghi rõ vật được nhận/nhãn/đang sở hữu.
  var vatDiemCham = { 'truyen-6/mo-long/coi': 'WHISTLE', 'truyen-6/mo-long/thoi-nguoc': 'WHISTLE' };
  CTP.hinhVatDiemCham = function (d, h, ve, canh) {
    if (!d || !ve || !ve.icon || ve.tranh || ve.nv) return null;
    var explicit = vatDiemCham[d.ma + '/' + canh + '/' + h.id];
    if (explicit) return CTP.hinhVat(d, explicit);
    var found = {}, icon = ve.icon.replace(/\ufe0f/g, '');
    function nhan(actions) {
      (actions || []).forEach(function (a) {
        if (typeof a.nhan === 'string') found[a.nhan] = true;
      });
    }
    nhan(h.hanh_dong); nhan(h.khi_dung_vat);
    var label = h.nhan && (h.nhan.en || h.nhan.vi || h.nhan);
    if (typeof label === 'string' && d.vat_pham[label]) found[label] = true;
    var re = /\bco:([A-Z0-9_.-]+)/g, m;
    while ((m = re.exec(h.khi || ''))) found[m[1]] = true;
    var keys = Object.keys(found).filter(function (ma) {
      return d.vat_pham[ma] && String(d.vat_pham[ma].icon || '').replace(/\ufe0f/g, '') === icon;
    });
    return keys.length === 1 ? CTP.hinhVat(d, keys[0]) : null;
  };

  var anh = {};
  CTP.veEmojiCanvas = function (g, e, x, y, co) {
    var r = bang[e] || bang[String(e).replace(/\ufe0f/g, '')]; if (!r) return false;
    var url = K.base + r.png, a = anh[url], cv = g.canvas;
    if (!a) {
      a = anh[url] = { image: new Image(), cho: [], hong: false };
      a.image.onload = function () { var ds = a.cho; a.cho = []; ds.forEach(function (c) { if (c._moTa) CTP.ve.nen(c, c._moTa, c.width, c.height); }); };
      a.image.onerror = function () { a.hong = true; a.cho = []; };
      a.image.src = url;
    }
    if (a.hong) return false;
    if (a.image.complete && a.image.naturalWidth) g.drawImage(a.image, x - co / 2, y - co / 2, co, co);
    else if (a.cho.indexOf(cv) < 0) a.cho.push(cv);
    return true;
  };
}());
