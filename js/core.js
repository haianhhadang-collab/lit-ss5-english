// Journey of the Dreams · core.js
// Không gian tên chung window.CTP, bus sự kiện, lưu trữ, tiện ích.
// Script thường (không ES module). Cú pháp chạy được trên Chrome 83 (WebView cũ):
// KHÔNG dùng ?. ?? ??= ||= class field, Array.prototype.at, replaceAll, structuredClone.
"use strict";
var CTP = window.CTP = window.CTP || {};

CTP.PHIEN_BAN = (CTP.CAU_HINH && CTP.CAU_HINH.phien_ban) || "0.9.19";

// ---------- Bus sự kiện ----------
// CTP.bus.on(ten, fn) · CTP.bus.emit(ten, duLieu). Danh sách sự kiện: CONTRACT.md mục 4.
CTP.bus = {
  _h: {},
  on: function (name, fn) { (this._h[name] = this._h[name] || []).push(fn); },
  off: function (name, fn) { var a = this._h[name]; if (a) { var i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } },
  emit: function (name, data) {
    var a = this._h[name]; if (!a) return;
    for (var i = 0; i < a.length; i++) { try { a[i](data); } catch (e) { console.error("bus " + name, e); } }
  }
};

// ---------- Lưu trữ (localStorage, bọc try/catch vì WebView / chế độ riêng tư có thể chặn) ----------
// Tiền tố khóa localStorage: Season 1 "ctp.", game khác đặt CTP.CAU_HINH.khoa_luu để không đọc bản lưu của nhau
CTP.KHOA_LUU = (CTP.CAU_HINH && CTP.CAU_HINH.khoa_luu) || "ctp.";
CTP.store = {
  get: function (k, def) { try { var v = localStorage.getItem(CTP.KHOA_LUU + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
  set: function (k, v) { try { localStorage.setItem(CTP.KHOA_LUU + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del: function (k) { try { localStorage.removeItem(CTP.KHOA_LUU + k); } catch (e) { } }
};

// ---------- Tiện ích ----------
CTP.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
CTP.copy = function (o) { return JSON.parse(JSON.stringify(o)); };
CTP.el = function (tag, cls, html) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined && html !== null) e.innerHTML = html;
  return e;
};
CTP.esc = function (s) {
  return String(s === undefined || s === null ? "" : s).replace(/[&<>"]/g, function (c) {
    return c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;";
  });
};
// Tên tệp giọng đọc: chữ thường, ký tự ngoài a–z 0–9 thành "-" (tools/make-voice.ps1 dùng cùng quy tắc)
CTP.slug = function (s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
};
CTP.rng = function (seed) {
  var s = (seed >>> 0) || 1;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
CTP.shuffle = function (arr, r) {
  r = r || Math.random;
  for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
  return arr;
};
CTP.after = function (ms, fn) { return setTimeout(fn, ms); };

// Đọc JSON (XHR để chạy được cả trong WebView cũ)
// Chữ báo lỗi nạp theo ngôn ngữ menu (CTP.ui nạp sau core.js; chưa có thì dùng tiếng Việt)
CTP._chuNap = function (vi, en) { try { return CTP.ui && CTP.ui.tt ? CTP.ui.tt(vi, en) : vi; } catch (e) { return vi; } };
CTP.loadJSON = function (url, ok, fail) {
  try {
    var x = new XMLHttpRequest();
    x.open("GET", url, true);
    x.onreadystatechange = function () {
      if (x.readyState !== 4) return;
      if (x.status === 200 || (x.status === 0 && x.responseText)) {
        var d = null;
        try { d = JSON.parse(x.responseText); } catch (e) { if (fail) fail(CTP._chuNap("JSON lỗi: ", "JSON error: ") + url + " – " + e.message); return; }
        ok(d);
      } else if (fail) fail(CTP._chuNap("Không đọc được ", "Could not load ") + url + " (" + x.status + ")");
    };
    x.send();
  } catch (e) { if (fail) fail(String(e)); }
};

// ---------- Hồ sơ lâu dài (dùng chung mọi truyện) ----------
CTP.HO_SO_MAC_DINH = {
  cai_dat: { bac: "", nhac: 0.5, hieu_ung: 0.8, giong: 1.0 },  // bac rỗng = theo bậc mặc định của truyện
  cuoi: null,                     // mã truyện chơi gần nhất (nút Chơi tiếp)
  ket: {},                        // ket[maTruyen][idKet] = ngày gặp
  ky_vat: {},                     // ky_vat[maTruyen][MA] = true (Bộ sưu tập)
  tu: {},                         // tu[EN] = số lần đã học (mọi truyện)
  xuyen: { co: {}, tra: {} }      // cờ "qua" do kết để lại (cờ → "mã truyện:id kết"); tra[maTruyen][MA] vật đã trả về chủ
};
// Trạng thái xuyên truyện đưa vào ván mới (logic.js đọc qua st.xuyen)
CTP.xuyen = function () {
  var h = CTP.hoSo(), x = h.xuyen || { co: {}, tra: {} };
  return CTP.copy({ co: x.co || {}, ket: h.ket || {}, tra: x.tra || {}, nho: x.nho || {}, mang: x.mang || {} });
};
// Chế độ kiểm thử (D54): bật trong Tùy chọn; mở mọi bản đồ, có sẵn mọi vật phẩm, bảng công cụ trong menu tạm dừng
CTP.tester = function () { return false; };
CTP.hoSo = function () {
  if (!CTP._hoSo) {
    var h = CTP.store.get("ho-so", null);
    var m = CTP.copy(CTP.HO_SO_MAC_DINH);
    if (h) {
      for (var k in m) if (h[k] === undefined) h[k] = m[k];
      for (k in m.cai_dat) if (h.cai_dat[k] === undefined) h.cai_dat[k] = m.cai_dat[k];
    }
    CTP._hoSo = h || m;
  }
  return CTP._hoSo;
};
CTP.luuHoSo = function () { CTP.store.set("ho-so", CTP.hoSo()); };

// Bậc ngôn ngữ đang dùng: tùy chọn của phụ huynh, nếu trống thì theo truyện
CTP.BAC = ["de", "vua", "kho"];
CTP.TEN_BAC = { de: { vi: "Dễ", en: "Easy" }, vua: { vi: "Vừa", en: "Medium" }, kho: { vi: "Khó", en: "Hard" } };
