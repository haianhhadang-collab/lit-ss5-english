// Journey of the Dreams · ve.js
// Vẽ tranh nền cảnh và bản đồ vùng lên canvas từ mô tả trong dữ liệu (DINH-DANG-KICH-BAN.md mục 4).
// Có tranh thật ("anh") thì vẽ tranh; chưa có thì vẽ tạm bằng lớp hình đơn giản theo kiểu màu nước.
// Không dùng ctx.shadowBlur, ctx.filter (máy yếu). API: CTP.ve.nen(canvas, moTa, w, h)
"use strict";
(function () {
  var V = CTP.ve = {};
  var anhBo = {};

  function rgba(hex, a) {
    var h = String(hex || "#888").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + (a === undefined ? 1 : a) + ")";
  }
  V.rgba = rgba;

  // Lớp vẽ, mọi tọa độ theo tỉ lệ 0–1 của khung tranh
  var LOP = {
    troi: function (g, l, W, H) {
      var m = l.mau || ["#bfe3ff", "#fff8e8"], gr = g.createLinearGradient(0, 0, 0, H);
      for (var i = 0; i < m.length; i++) gr.addColorStop(i / Math.max(1, m.length - 1), m[i]);
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    },
    mat_troi: function (g, l, W, H) {
      var x = l.x * W, y = l.y * H, r = (l.r || 0.07) * H;
      for (var i = 4; i >= 1; i--) { g.fillStyle = rgba(l.mau || "#ffd36b", 0.08 * (5 - i)); g.beginPath(); g.arc(x, y, r * (1 + i * 0.5), 0, 7); g.fill(); }
      g.fillStyle = rgba(l.mau || "#ffd36b", 0.95); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    },
    may: function (g, l, W, H) {
      var x = l.x * W, y = l.y * H, s = (l.co || 0.08) * W;
      g.fillStyle = rgba(l.mau || "#ffffff", l.a || 0.85);
      [[0, 0, 1], [0.7, 0.1, 0.8], [-0.7, 0.12, 0.75], [0.3, -0.35, 0.8]].forEach(function (c) {
        g.beginPath(); g.ellipse(x + c[0] * s, y + c[1] * s, s * 0.7 * c[2], s * 0.45 * c[2], 0, 0, 7); g.fill();
      });
    },
    doi: function (g, l, W, H) {
      var day = H, cao = (l.cao || 0.3) * H, song = l.song || 2, lech = l.lech || 0, bien = (l.bien || 0.25) * cao;
      g.fillStyle = rgba(l.mau || "#9ccf8a", l.a === undefined ? 1 : l.a);
      g.beginPath(); g.moveTo(0, day);
      for (var x = 0; x <= W; x += W / 60) {
        var t = x / W;
        g.lineTo(x, day - cao + Math.sin((t * song + lech) * Math.PI * 2) * bien + Math.sin((t * song * 2.3 + lech) * 7) * bien * 0.15);
      }
      g.lineTo(W, day); g.closePath(); g.fill();
      if (l.vien) { g.strokeStyle = rgba(l.vien, 0.5); g.lineWidth = Math.max(1, H / 300); g.stroke(); }
    },
    mat_dat: function (g, l, W, H) {
      var cao = (l.cao || 0.2) * H;
      var gr = g.createLinearGradient(0, H - cao, 0, H);
      gr.addColorStop(0, rgba(l.mau || "#c9a66b", 1)); gr.addColorStop(1, rgba(l.mau2 || l.mau || "#a8844a", 1));
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(0, H - cao);
      g.quadraticCurveTo(W * 0.5, H - cao - H * 0.03, W, H - cao);
      g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    },
    nuoc: function (g, l, W, H) {
      var y = l.y * H, cao = (l.cao || 0.15) * H;
      var gr = g.createLinearGradient(0, y, 0, y + cao);
      gr.addColorStop(0, rgba(l.mau || "#6fb6e0", 0.95)); gr.addColorStop(1, rgba(l.mau2 || "#3c86b8", 0.95));
      g.fillStyle = gr; g.fillRect((l.x || 0) * W, y, (l.w || 1) * W, cao);
      g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = Math.max(1, H / 260);
      var r = CTP.rng(l.hat || 3);
      for (var i = 0; i < 18; i++) {
        var xx = ((l.x || 0) + r() * (l.w || 1)) * W, yy = y + r() * cao, d = W * (0.02 + r() * 0.04);
        g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + d / 2, yy - H * 0.006, xx + d, yy); g.stroke();
      }
    },
    bang: function (g, l, W, H) {   // mảng băng phủ (trên sông, trên cầu)
      var x = l.x * W, y = l.y * H, w = l.w * W, h = l.h * H;
      g.fillStyle = rgba(l.mau || "#dff4ff", 0.92);
      g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + w * 0.1, y); g.lineTo(x + w * 0.35, y + h * 0.2); g.lineTo(x + w * 0.55, y - h * 0.15);
      g.lineTo(x + w * 0.8, y + h * 0.15); g.lineTo(x + w, y + h); g.closePath(); g.fill();
      g.strokeStyle = "rgba(120,180,220,0.8)"; g.lineWidth = Math.max(1, H / 300); g.stroke();
      g.strokeStyle = "rgba(255,255,255,0.9)";
      g.beginPath(); g.moveTo(x + w * 0.2, y + h * 0.5); g.lineTo(x + w * 0.3, y + h * 0.25); g.stroke();
    },
    hang: function (g, l, W, H) {
      var x = l.x * W, y = l.y * H, w = (l.w || 0.16) * W, h = (l.h || 0.24) * H;
      g.fillStyle = rgba(l.vien || "#8a8f99", 1);
      g.beginPath(); g.ellipse(x, y, w * 0.62, h * 0.62, 0, Math.PI, 0); g.lineTo(x + w * 0.62, y + h * 0.4); g.lineTo(x - w * 0.62, y + h * 0.4); g.closePath(); g.fill();
      g.fillStyle = rgba(l.mau || "#20242c", 1);
      g.beginPath(); g.ellipse(x, y + h * 0.05, w * 0.45, h * 0.5, 0, Math.PI, 0); g.lineTo(x + w * 0.45, y + h * 0.4); g.lineTo(x - w * 0.45, y + h * 0.4); g.closePath(); g.fill();
    },
    cay: function (g, l, W, H) {
      var x = l.x * W, y = l.y * H, s = (l.co || 0.2) * H;
      if (l.loai === "tron") {
        g.fillStyle = rgba(l.than || "#7a5232", 1); g.fillRect(x - s * 0.06, y - s * 0.45, s * 0.12, s * 0.45);
        g.fillStyle = rgba(l.mau || "#5fae5a", 0.95);
        [[0, -0.7, 0.36], [-0.22, -0.55, 0.26], [0.22, -0.55, 0.26]].forEach(function (c) { g.beginPath(); g.arc(x + c[0] * s, y + c[1] * s, c[2] * s, 0, 7); g.fill(); });
      } else if (l.loai === "co_thu") {
        g.fillStyle = rgba(l.than || "#6b4a2e", 1);
        g.beginPath(); g.moveTo(x - s * 0.22, y); g.lineTo(x - s * 0.12, y - s * 0.6); g.lineTo(x + s * 0.12, y - s * 0.6); g.lineTo(x + s * 0.22, y); g.closePath(); g.fill();
        g.fillStyle = rgba(l.mau || "#4f8f4a", 0.95);
        [[0, -0.85, 0.42], [-0.35, -0.7, 0.3], [0.35, -0.7, 0.3], [0, -1.1, 0.3]].forEach(function (c) { g.beginPath(); g.arc(x + c[0] * s, y + c[1] * s, c[2] * s, 0, 7); g.fill(); });
        if (l.hoc) { g.fillStyle = "#2a1d12"; g.beginPath(); g.ellipse(x, y - s * 0.25, s * 0.08, s * 0.13, 0, 0, 7); g.fill(); }
      } else {        // cây thông
        g.fillStyle = rgba(l.than || "#6d4c33", 1); g.fillRect(x - s * 0.05, y - s * 0.18, s * 0.1, s * 0.18);
        for (var i = 0; i < 3; i++) {
          var yy = y - s * 0.15 - i * s * 0.25, ww = s * (0.36 - i * 0.08);
          g.fillStyle = rgba(l.mau || "#3f7a5a", 0.95);
          g.beginPath(); g.moveTo(x - ww, yy); g.lineTo(x, yy - s * 0.38); g.lineTo(x + ww, yy); g.closePath(); g.fill();
          if (l.tuyet) { g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.moveTo(x - ww * 0.45, yy - s * 0.2); g.lineTo(x, yy - s * 0.38); g.lineTo(x + ww * 0.45, yy - s * 0.2); g.closePath(); g.fill(); }
        }
      }
    },
    nha: function (g, l, W, H) {
      var x = l.x * W, y = l.y * H, s = (l.co || 0.16) * H;
      g.fillStyle = rgba(l.mau || "#c98b5a", 1); g.fillRect(x - s * 0.5, y - s * 0.6, s, s * 0.6);
      g.fillStyle = rgba(l.mai || "#a3483a", 1); g.beginPath(); g.moveTo(x - s * 0.62, y - s * 0.58); g.lineTo(x, y - s * 1.05); g.lineTo(x + s * 0.62, y - s * 0.58); g.closePath(); g.fill();
      g.fillStyle = "#ffe9a8"; g.fillRect(x - s * 0.32, y - s * 0.42, s * 0.2, s * 0.18);
      g.fillStyle = "#6b4226"; g.fillRect(x + s * 0.08, y - s * 0.38, s * 0.22, s * 0.38);
    },
    cau: function (g, l, W, H) {
      var x1 = l.x1 * W, x2 = l.x2 * W, y = l.y * H, d = (l.day || 0.03) * H;
      g.fillStyle = rgba(l.mau || "#9b6b43", 1);
      g.beginPath(); g.moveTo(x1, y); g.quadraticCurveTo((x1 + x2) / 2, y - H * 0.08, x2, y); g.lineTo(x2, y + d); g.quadraticCurveTo((x1 + x2) / 2, y - H * 0.08 + d, x1, y + d); g.closePath(); g.fill();
      g.strokeStyle = rgba(l.mau || "#7a5232", 1); g.lineWidth = Math.max(2, H / 200);
      for (var i = 0; i <= 8; i++) {
        var t = i / 8, xx = x1 + (x2 - x1) * t, yy = y + (1 - Math.pow(2 * t - 1, 2)) * -H * 0.04;
        g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy - H * 0.05); g.stroke();
      }
    },
    vet: function (g, l, W, H) {
      g.fillStyle = rgba(l.mau || "#ffffff", l.a === undefined ? 0.6 : l.a);
      g.beginPath(); g.ellipse(l.x * W, l.y * H, (l.w || 0.1) * W / 2, (l.h || 0.05) * H / 2, l.goc || 0, 0, 7); g.fill();
    },
    tuyet: function (g, l, W, H) {
      var r = CTP.rng(l.hat || 11), n = l.n || 80;
      g.fillStyle = "rgba(255,255,255,0.85)";
      for (var i = 0; i < n; i++) { g.beginPath(); g.arc(r() * W, r() * H, (0.5 + r() * 1.6) * H / 360, 0, 7); g.fill(); }
    },
    icon: function (g, l, W, H) {
      var s = (l.co || 0.1) * H;
      g.font = Math.round(s) + "px 'Segoe UI Emoji','Noto Color Emoji','Apple Color Emoji',sans-serif";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.globalAlpha = l.a === undefined ? 1 : l.a;
      if (!CTP.veEmojiCanvas || !CTP.veEmojiCanvas(g, l.ky || "⭐", l.x * W, l.y * H, s))
        g.fillText(l.ky || "⭐", l.x * W, l.y * H);
      g.globalAlpha = 1;
    },
    chu: function (g, l, W, H) {
      g.font = "bold " + Math.round((l.co || 0.05) * H) + "px 'Baloo 2','Nunito',sans-serif";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = rgba(l.mau || "#5a4630", l.a === undefined ? 0.8 : l.a);
      g.fillText(l.text || "", l.x * W, l.y * H);
    }
  };

  // vân giấy màu nước: lốm đốm nhạt + viền tối nhẹ
  function giay(g, W, H) {
    var r = CTP.rng(99);
    for (var i = 0; i < 26; i++) {
      g.fillStyle = "rgba(255,250,235," + (0.04 + r() * 0.05) + ")";
      g.beginPath(); g.ellipse(r() * W, r() * H, W * (0.05 + r() * 0.12), H * (0.04 + r() * 0.1), r() * 3, 0, 7); g.fill();
    }
    var gr = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.75);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(60,40,20,0.18)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }

  // Vẽ mô tả nền lên canvas có kích thước W×H (px thật)
  // 11/12: tải trước tranh nền (các cảnh của truyện) vào cùng bộ nhớ ảnh, để vào cảnh là vẽ được ngay
  V.taiTruoc = function (src) {
    if (!src || anhBo[src]) return;
    var a = new Image(); a.src = src; anhBo[src] = a;
  };
  // 11/12: tải trước tranh nền (các cảnh của truyện) vào cùng bộ nhớ ảnh, để vào cảnh là vẽ được ngay
  V.taiTruoc = function (src) {
    if (!src || anhBo[src]) return;
    var a = new Image(); a.src = src; anhBo[src] = a;
  };
  V.nen = function (cv, moTa, W, H, xong) {
    var g = cv.getContext("2d");
    moTa = moTa || {};
    cv._moTa = moTa;      // tranh tải xong muộn mà cảnh đã đổi thì không vẽ đè
    function veLop() {
      g.clearRect(0, 0, W, H);
      var ds = moTa.lop || [];
      if (!ds.length || ds[0].kieu !== "troi") LOP.troi(g, { mau: moTa.troi || ["#cfe8f7", "#fbf6e9"] }, W, H);
      for (var i = 0; i < ds.length; i++) { var f = LOP[ds[i].kieu]; if (f) { try { f(g, ds[i], W, H); } catch (e) { } } }
      giay(g, W, H);
    }
    if (moTa.anh) {
      var a = anhBo[moTa.anh];
      if (!a) { a = new Image(); a.src = moTa.anh; anhBo[moTa.anh] = a; }
      if (a.complete && a.naturalWidth) { veAnh(g, a, W, H, moTa.phu); if (xong) xong(); return; }
      veLop();
      if (!a._cho) a._cho = [];
      a._cho.push(function () { if (cv._moTa !== moTa || cv.width !== W) return; veAnh(g, a, W, H, moTa.phu); if (xong) xong(); });
      a.onload = function () { var ds = a._cho; a._cho = []; for (var i = 0; i < ds.length; i++) ds[i](); };
      return;
    }
    veLop();
    if (xong) xong();
  };
  function veAnh(g, a, W, H, phu) {
    var s = Math.max(W / a.naturalWidth, H / a.naturalHeight), w = a.naturalWidth * s, h = a.naturalHeight * s;
    g.clearRect(0, 0, W, H);
    g.drawImage(a, (W - w) / 2, (H - h) / 2, w, h);
    // lớp vẽ chồng lên tranh thật (nen_khac.them → "phu"): băng phủ, ánh nến, hoa nở…
    for (var i = 0; phu && i < phu.length; i++) { var f = LOP[phu[i].kieu]; if (f) { try { f(g, phu[i], W, H); } catch (e) { } } }
  }

  // Đường chấm nối các điểm trên bản đồ
  V.duong = function (cv, diem, duong, W, H) {
    var g = cv.getContext("2d"), tim = {};
    diem.forEach(function (d) { tim[d.id] = d; });
    g.setLineDash([H / 70, H / 90]);
    g.lineCap = "round";
    (duong || []).forEach(function (p) {
      var a = tim[p[0]], b = tim[p[1]];
      if (!a || !b) return;
      g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = H / 110;
      g.beginPath(); g.moveTo(a.x * W, a.y * H);
      g.quadraticCurveTo((a.x + b.x) / 2 * W, ((a.y + b.y) / 2 - 0.06) * H, b.x * W, b.y * H); g.stroke();
      g.strokeStyle = "rgba(120,80,40,0.55)"; g.lineWidth = H / 220;
      g.stroke();
    });
    g.setLineDash([]);
  };
})();
