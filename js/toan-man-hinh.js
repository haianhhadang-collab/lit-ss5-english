// toan-man-hinh.js · Chế độ toàn màn hình cho các bản web E/CA LIT (nạp SAU manhinh.js và angela.js).
// - Màn chính: nút tròn ở góc trên bên phải.  - Tùy chọn: dòng "Toàn màn hình" Bật/Tắt, đặt đầu bảng.
// - Điện thoại Android: vào toàn màn hình thì thử khóa xoay ngang (trình duyệt không cho thì thôi, không báo lỗi).
// - Trình duyệt không hỗ trợ (Safari trên iPhone) hoặc đang chạy trong app Android: không hiện gì.
(function () {
  "use strict";
  var U = window.CTP && CTP.ui; if (!U) return;
  var d = document, goc = d.documentElement;
  var vao = goc.requestFullscreen || goc.webkitRequestFullscreen;
  var ra = d.exitFullscreen || d.webkitExitFullscreen;
  if (!vao || !ra || window.AndroidApp) return;
  function dangTMH() { return !!(d.fullscreenElement || d.webkitFullscreenElement); }
  // chữ theo ngôn ngữ menu: "vi" là tiếng Việt, còn lại là tiếng của bản (Anh hoặc Trung)
  function tx(vi, en, zh) { var m = (CTP.nn && CTP.nn().menu) || "vi"; return m === "vi" ? vi : (CTP.ZH ? zh : en); }
  function bat() {
    var p = vao.call(goc, { navigationUI: "hide" });
    if (p && p.then) p.then(xoay, function () {}); else xoay();
  }
  function xoay() {
    try { if (screen.orientation && screen.orientation.lock && /Android|Mobi/i.test(navigator.userAgent)) screen.orientation.lock("landscape").catch(function () {}); } catch (e) {}
  }
  function doi() { if (CTP.audio && CTP.audio.sfx) CTP.audio.sfx("nut"); if (dangTMH()) ra.call(d); else bat(); }

  var css = d.createElement("style");
  css.textContent =
    ".nut-tmh{position:fixed;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));z-index:60;width:48px;height:48px;border-radius:50%;" +
    "border:2px solid rgba(255,255,255,.75);background:rgba(30,24,52,.55);color:#fff;display:grid;place-items:center;cursor:pointer;padding:0;" +
    "box-shadow:0 3px 10px rgba(0,0,0,.3);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);transition:transform .12s,background .12s}" +
    ".nut-tmh:hover{background:rgba(30,24,52,.75);transform:scale(1.06)}.nut-tmh:active{transform:scale(.94)}" +
    ".nut-tmh:focus-visible{outline:3px solid #ffc95c;outline-offset:3px}.nut-tmh svg{width:24px;height:24px}" +
    "@media (max-height:420px){.nut-tmh{width:40px;height:40px}.nut-tmh svg{width:20px;height:20px}}";
  d.head.appendChild(css);

  var VAO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
  var RA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>';
  var nut = null;
  function veNut() {
    if (!nut) return;
    var on = dangTMH();
    nut.innerHTML = on ? RA : VAO;
    var ten = on ? tx("Thoát toàn màn hình", "Exit full screen", "退出全屏") : tx("Toàn màn hình", "Full screen", "全屏");
    nut.title = ten; nut.setAttribute("aria-label", ten);
  }

  // Màn chính: thêm nút ở góc trên bên phải
  var manCu = U.manChinh;
  U.manChinh = function () {
    var kq = manCu.apply(this, arguments);
    var m = d.querySelector(".mo-dau");
    if (m && !m.querySelector(".nut-tmh")) {
      nut = d.createElement("button"); nut.type = "button"; nut.className = "nut-tmh";
      nut.onclick = function (e) { e.stopPropagation(); doi(); };
      m.appendChild(nut); veNut();
    }
    return kq;
  };

  // Tùy chọn: thêm dòng Bật/Tắt ở đầu bảng
  var tcCu = U.tuyChon;
  U.tuyChon = function () {
    var kq = tcCu.apply(this, arguments);
    var t = d.querySelector(".bang-tc");
    if (t && !t.querySelector(".dong-tmh")) {
      var dong = d.createElement("div"); dong.className = "dong-chon dong-tmh";
      var ten = d.createElement("div"); ten.className = "ten"; ten.textContent = tx("Toàn màn hình", "Full screen", "全屏");
      var b = d.createElement("button"); b.type = "button";
      var ghi = d.createElement("small");
      ghi.innerHTML = "&nbsp; "; ghi.appendChild(d.createTextNode(tx("Game phủ kín màn hình, ẩn thanh địa chỉ. Bấm lại, hoặc phím Esc, để thoát.", "The game fills the screen and hides the address bar. Tap again, or press Esc, to leave.", "游戏铺满整个屏幕，隐藏地址栏。再点一次或按 Esc 退出。")));
      var veB = function () { var on = dangTMH(); b.textContent = on ? tx("Bật", "On", "开") : tx("Tắt", "Off", "关"); b.className = "nut nho" + (on ? " dang" : ""); };
      b.onclick = function () { doi(); };
      dong.appendChild(ten); dong.appendChild(b); dong.appendChild(ghi);
      t.insertBefore(dong, t.firstChild); veB();
      d.addEventListener("fullscreenchange", veB); d.addEventListener("webkitfullscreenchange", veB);
    }
    return kq;
  };

  d.addEventListener("fullscreenchange", veNut); d.addEventListener("webkitfullscreenchange", veNut);
})();
