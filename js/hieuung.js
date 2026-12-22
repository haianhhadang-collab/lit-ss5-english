// Journey of the Dreams · hieuung.js
// Hiệu ứng động chồng lên tranh nền (30/11): hạt (mưa, tuyết, lá, cánh hoa, đom đóm, bong bóng, bụi sáng, gió),
// lửa bập bùng (quầng sáng thở, tàn lửa bay lên) và mặt nước lấp lánh, gợn sóng.
// 9/12: thêm sao lấp lánh (tự tìm vùng trời tối trong tranh), mây trôi, sấm chớp dịu, sóng biển lăn tăn.
// Dữ liệu: data/hieu-ung.json { "<tên tranh>": { hat, them: ["sao", "may"…], sam: 1 | [x, y, w, h],
//   lua: [[x, y, cỡ]], nuoc: [[x, y, w, h]], bien: [[x, y, w, h]] } } (tools/hieu-ung.py).
// Sấm chớp giữ an toàn cho mắt: sáng nhẹ (tối đa khoảng 30%), hai nhịp trong một phần tư giây, rồi nghỉ 7–13 giây.
// Một canvas phủ đúng khung cảnh, không nhận chạm; tắt được trong Tùy chọn (cai_dat.hieu_ung_canh = false).
"use strict";
(function () {
  var H = CTP.hu = {};
  var bang = {}, cv = null, g = null, W = 0, Ht = 0, SC = 1, khoa = "", cfg = null, lop = [], lua = [], nuoc = [], bien = [], tan = [], chay = false, tCu = 0;
  var TOI = {}, sam = null, spMay = null;     // TOI: điểm trời tối của từng tranh (để đặt sao); sam: tia chớp đang chạy
  H.nap = function () { CTP.loadJSON("data/hieu-ung.json", function (d) { bang = d || {}; }, function () { }); };

  function ngauNhien(a, b) { return a + Math.random() * (b - a); }
  function ten(anh) { var m = /([^\/]+)\.(webp|png|jpg)$/.exec(anh || ""); return m ? m[1] : ""; }
  function bat() { var cd = CTP.hoSo().cai_dat; return cd.hieu_ung_canh !== false; }

  // gắn vào khung cảnh: san (phần tử chứa canvas nền), anh: đường dẫn tranh nền đang hiện
  H.dat = function (san, anh) {
    var t = ten(anh), c = bat() ? bang[t] : null;
    if (!c) { H.tat(); return; }
    if (!cv || cv.parentNode !== san) {
      if (cv && cv.parentNode) cv.parentNode.removeChild(cv);
      cv = document.createElement("canvas"); cv.className = "hu-canh";
      var nen = san.querySelector("canvas.nen");
      if (nen && nen.nextSibling) san.insertBefore(cv, nen.nextSibling); else san.appendChild(cv);
      g = cv.getContext("2d");
      khoa = "";
    }
    var r = san.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (t === khoa && w === W && h === Ht) return;
    khoa = t; W = w; Ht = h; cv.width = W; cv.height = Ht;
    cfg = c; dung();
    if (coSao(c) && !TOI[t]) timTroiToi(anh, t);
    if (!chay) { chay = true; tCu = 0; requestAnimationFrame(vong); }
  };
  H.tat = function () { cfg = null; khoa = ""; lop = []; lua = []; nuoc = []; bien = []; tan = []; sam = null; if (cv && g) g.clearRect(0, 0, cv.width, cv.height); };

  // ---------- dựng hạt ----------
  var KIEU = {
    "mua":      { n: 110, tao: function () { return { x: ngauNhien(-0.1, 1.1) * W, y: ngauNhien(-1, 1) * Ht, v: ngauNhien(0.9, 1.4) * Ht, l: ngauNhien(10, 22) * SC, a: ngauNhien(0.18, 0.4) }; } },
    "tuyet":    { n: 70,  tao: function () { return { x: ngauNhien(0, 1) * W, y: ngauNhien(-1, 1) * Ht, v: ngauNhien(0.04, 0.1) * Ht, r: ngauNhien(1.2, 3.2) * SC, p: ngauNhien(0, 6.28), a: ngauNhien(0.5, 0.9) }; } },
    "la":       { n: 12,  tao: function () { return { x: ngauNhien(-0.1, 1) * W, y: ngauNhien(-1, 1) * Ht, v: ngauNhien(0.05, 0.1) * Ht, r: ngauNhien(5, 9) * SC, p: ngauNhien(0, 6.28), q: ngauNhien(-2, 2), m: ["#d9542b", "#e8862f", "#c23b22", "#f0a93a"][Math.floor(Math.random() * 4)] }; } },
    "hoa":      { n: 16,  tao: function () { return { x: ngauNhien(-0.1, 1) * W, y: ngauNhien(-1, 1) * Ht, v: ngauNhien(0.04, 0.08) * Ht, r: ngauNhien(3, 6) * SC, p: ngauNhien(0, 6.28), q: ngauNhien(-2, 2), m: ["#ffc6d9", "#ffb3cc", "#fff0f5"][Math.floor(Math.random() * 3)] }; } },
    "dom-dom":  { n: 16,  tao: function () { return { x: ngauNhien(0.05, 0.95) * W, y: ngauNhien(0.3, 0.95) * Ht, vx: ngauNhien(-12, 12), vy: ngauNhien(-8, 8), r: ngauNhien(1.6, 3) * SC, p: ngauNhien(0, 6.28) }; } },
    "bong-bong":{ n: 18,  tao: function () { return { x: ngauNhien(0, 1) * W, y: ngauNhien(0.3, 1.3) * Ht, v: ngauNhien(0.04, 0.1) * Ht, r: ngauNhien(2, 7) * SC, p: ngauNhien(0, 6.28) }; } },
    "bui-sang": { n: 24,  tao: function () { return { x: ngauNhien(0, 1) * W, y: ngauNhien(0, 1) * Ht, v: ngauNhien(0.01, 0.03) * Ht, r: ngauNhien(0.8, 2) * SC, p: ngauNhien(0, 6.28) }; } },
    "gio":      { n: 6,   tao: function () { return { x: ngauNhien(-0.6, 0.2) * W, y: ngauNhien(0.1, 0.8) * Ht, v: ngauNhien(0.25, 0.45) * W, l: ngauNhien(0.12, 0.25) * W, p: ngauNhien(0, 6.28), a: ngauNhien(0.12, 0.25) }; } },
    // 9/12: sao lấp lánh trên vùng trời tối; mây trôi chậm qua nửa trên khung
    "sao":      { n: 36,  tao: function () { var d = diemSao(); return { x: d[0] * W, y: d[1] * Ht, r: ngauNhien(0.7, 1.6) * SC, p: ngauNhien(0, 6.28), v: ngauNhien(0.5, 1.4), lon: Math.random() < 0.22 }; } },
    "may":      { n: 5,   tao: function () { var w = ngauNhien(0.22, 0.42) * W; return { x: ngauNhien(-0.3, 1) * W, y: ngauNhien(0.02, 0.4) * Ht, w: w, v: ngauNhien(5, 13) * SC, a: ngauNhien(0.08, 0.16) }; } }
  };
  function coSao(c) { return c && (c.hat === "sao" || (c.them || []).indexOf("sao") >= 0); }
  // Đọc tranh thu nhỏ, giữ các ô tối ở nửa trên làm chỗ đặt sao. Ảnh không đọc được (canvas bị khóa) thì đặt ngẫu nhiên ở phần trên.
  function timTroiToi(anh, t) {
    var im = new Image();
    im.onload = function () {
      var ds = [];
      try {
        var c = document.createElement("canvas"), x = c.getContext("2d"), cw = 96, ch = 54;
        c.width = cw; c.height = ch; x.drawImage(im, 0, 0, cw, ch);
        var px = x.getImageData(0, 0, cw, ch).data;
        for (var j = 0; j < Math.round(ch * 0.62); j++) for (var i = 0; i < cw; i++) {
          var k = (j * cw + i) * 4, l = 0.3 * px[k] + 0.59 * px[k + 1] + 0.11 * px[k + 2];
          if (l < 78) ds.push([(i + Math.random()) / cw, (j + Math.random()) / ch]);
        }
      } catch (e) { ds = null; }
      TOI[t] = ds && ds.length >= 25 ? ds : "ngau";
      if (khoa === t && cfg) lop.forEach(function (L) { if (L.kieu === "sao") L.ds = L.ds.map(function () { return KIEU.sao.tao(); }); });
    };
    im.onerror = function () { TOI[t] = "ngau"; };
    im.src = anh;
  }
  function diemSao() {
    var d = TOI[khoa];
    if (d && d !== "ngau") return d[Math.floor(Math.random() * d.length)];
    return [Math.random(), ngauNhien(0.02, 0.38)];
  }
  // Một cụm mây mềm vẽ sẵn (nhiều quầng tròn trắng mờ chồng nhau), dùng lại cho mọi đám mây
  function mayMau() {
    if (spMay) return spMay;
    spMay = document.createElement("canvas"); spMay.width = 256; spMay.height = 96;
    var x = spMay.getContext("2d");
    [[60, 58, 34], [100, 46, 42], [146, 50, 40], [190, 60, 32], [124, 66, 36], [80, 68, 28], [170, 70, 26]].forEach(function (q) {
      var gr = x.createRadialGradient(q[0], q[1], 0, q[0], q[1], q[2]);
      gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.6, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = gr; x.beginPath(); x.arc(q[0], q[1], q[2], 0, 6.283); x.fill();
    });
    return spMay;
  }
  function dung() {
    lop = []; lua = []; nuoc = []; bien = []; tan = []; sam = null;
    SC = Math.max(1, W / 900);                 // cỡ hạt theo bề ngang khung cảnh
    var nho = W < 700 ? 0.6 : 1;
    [cfg.hat].concat(cfg.them || []).forEach(function (kieu) {     // 9/12: nhiều lớp hạt chồng nhau (ví dụ sao + mây)
      var k = KIEU[kieu];
      if (!k) return;
      var ds = [];
      for (var i = 0; i < Math.max(3, Math.round(k.n * nho)); i++) ds.push(k.tao());
      lop.push({ kieu: kieu, ds: ds });
    });
    (cfg.bien || []).forEach(function (q) {
      var v = { x: q[0] * W, y: q[1] * Ht, w: q[2] * W, h: q[3] * Ht, hang: [] };
      var n = Math.max(3, Math.min(7, Math.round(v.h / (14 * SC))));
      for (var i = 0; i < n; i++) v.hang.push({ y: (i + 0.5) / n, p: ngauNhien(0, 6.28), v: ngauNhien(8, 18) * SC * (0.6 + i / n), cach: (26 + 40 * i / n) * SC });
      bien.push(v);
    });
    if (cfg.sam) sam = { hen: ngauNhien(2, 5), t: -1, vung: cfg.sam.length === 4 ? cfg.sam : [0.05, 0, 0.9, 0.55] };
    (cfg.lua || []).forEach(function (f) { lua.push({ x: f[0] * W, y: f[1] * Ht, r: Math.max(8, (f[2] || 0.03) * W), p: ngauNhien(0, 6.28) }); });
    (cfg.nuoc || []).forEach(function (q) {
      var v = { x: q[0] * W, y: q[1] * Ht, w: q[2] * W, h: q[3] * Ht, lap: [] };
      var n = Math.min(26, Math.max(6, Math.round(v.w * v.h / 2600)));
      for (var i = 0; i < n; i++) v.lap.push({ x: ngauNhien(0, 1), y: ngauNhien(0, 1), p: ngauNhien(0, 6.28), s: ngauNhien(0.6, 1.6), l: ngauNhien(6, 18) * SC });
      nuoc.push(v);
    });
  }

  // ---------- vẽ ----------
  function vong(t) {
    if (!cfg || !cv || !document.body.contains(cv)) { chay = false; return; }
    requestAnimationFrame(vong);
    if (document.hidden) return;
    var dt = tCu ? Math.min(0.05, (t - tCu) / 1000) : 0.016;
    if (t - tCu < 30) return;            // ~30 khung hình/giây là đủ, đỡ tốn pin
    tCu = t;
    g.clearRect(0, 0, W, Ht);
    var s = t / 1000;
    nuoc.forEach(function (v) { veNuoc(v, s); });
    bien.forEach(function (v) { veBien(v, s); });
    lua.forEach(function (f) { veLua(f, s, dt); });
    veTan(dt);
    lop.forEach(function (L) { veHat(L.kieu, s, dt, L.ds); });
    if (sam) veSam(dt);
  }
  // Sấm chớp: quầng sáng nhẹ cả khung, đốm sáng to quanh chỗ chớp, đôi khi một tia chớp gấp khúc. Hai nhịp rồi tắt dần.
  function veSam(dt) {
    if (sam.t < 0) {
      sam.hen -= dt;
      if (sam.hen > 0) return;
      var v = sam.vung, x0 = (v[0] + Math.random() * v[2]) * W, y0 = v[1] * Ht, y1 = (v[1] + v[3] * ngauNhien(0.6, 1)) * Ht, d = [[x0, y0]];
      for (var y = y0, x = x0; y < y1;) { y += ngauNhien(0.018, 0.045) * Ht; x += ngauNhien(-0.022, 0.022) * W; d.push([x, Math.min(y, y1)]); }
      var nhanh = [], q0 = d[Math.floor(d.length * ngauNhien(0.3, 0.6))], hx = Math.random() < 0.5 ? -1 : 1;     // một nhánh rẽ ngang ngắn
      if (q0) { nhanh.push(q0); for (var j = 0, nx = q0[0], ny = q0[1]; j < 4; j++) { nx += hx * ngauNhien(0.01, 0.03) * W; ny += ngauNhien(0.012, 0.03) * Ht; nhanh.push([nx, ny]); } }
      sam.t = 0; sam.x = x0; sam.y = (y0 + y1) / 2; sam.duong = v[2] * v[3] >= 0.08 && Math.random() < 0.7 ? [d, nhanh] : null;   // giông ở xa (vùng nhỏ, như trên quả địa cầu) chỉ lóe sáng, không vẽ tia
    }
    sam.t += dt;
    var t = sam.t, a = t < 0.07 ? t / 0.07 : t < 0.14 ? 1 - (t - 0.07) / 0.07 * 0.7 : t < 0.22 ? 0.3 + (t - 0.14) / 0.08 * 0.55 : 0.85 * (1 - (t - 0.22) / 0.45);
    if (a <= 0) { sam.t = -1; sam.hen = ngauNhien(7, 13); return; }
    g.fillStyle = "rgba(205,218,255," + (0.12 * a * Math.min(1, sam.vung[2] * sam.vung[3] * 4)) + ")"; g.fillRect(0, 0, W, Ht);
    var R = W * Math.min(0.4, Math.max(0.12, Math.sqrt(sam.vung[2] * sam.vung[3]) * 0.6)), gr = g.createRadialGradient(sam.x, sam.y, 0, sam.x, sam.y, R);
    gr.addColorStop(0, "rgba(235,240,255," + (0.3 * a) + ")"); gr.addColorStop(1, "rgba(200,210,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(sam.x, sam.y, R, 0, 6.283); g.fill();
    if (sam.duong && t < 0.3) {
      g.save(); g.lineJoin = "round"; g.lineCap = "round";
      [[10, "rgba(190,160,255," + (0.22 * a) + ")"], [4, "rgba(215,205,255," + (0.45 * a) + ")"], [1.8, "rgba(255,255,255," + (0.95 * a) + ")"]].forEach(function (n) {
        g.lineWidth = n[0] * SC; g.strokeStyle = n[1];
        sam.duong.forEach(function (duong, m) {
          g.lineWidth = n[0] * SC * (m ? 0.6 : 1); g.beginPath();
          duong.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); });
          g.stroke();
        });
      });
      g.restore();
    }
  }
  // Mặt biển: các hàng gợn sáng trôi ngang (hàng gần thì thưa, dài, trôi nhanh hơn) và lấp lánh như mặt nước
  function veBien(v, s) {
    g.save(); g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
    g.lineCap = "round";
    for (var i = 0; i < v.hang.length; i++) {
      var h = v.hang[i], y = v.y + h.y * v.h, dai = h.cach * 0.6, lech = (s * h.v) % h.cach;
      for (var x = v.x - h.cach + lech, k = 0; x < v.x + v.w; x += h.cach, k++) {
        var a = 0.04 + 0.17 * Math.max(0, Math.sin(s * 1.3 + k * 1.7 + h.p));
        var yy = y + Math.sin(x / 40 + s * 1.6 + h.p) * 1.8 * SC;
        g.strokeStyle = "rgba(235,245,255," + a.toFixed(3) + ")"; g.lineWidth = (0.7 + h.y) * SC;
        g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + dai / 2, yy - 2.5 * SC, x + dai, yy); g.stroke();
      }
    }
    g.restore();
  }
  function veHat(kieu, s, dt, hat) {
    var i, p;
    if (kieu === "mua") {
      g.strokeStyle = "rgba(210,228,255,0.35)"; g.lineWidth = 1.2 * SC; g.beginPath();
      for (i = 0; i < hat.length; i++) {
        p = hat[i]; p.y += p.v * dt; p.x += p.v * 0.18 * dt;
        if (p.y > Ht) { p.y = -20; p.x = ngauNhien(-0.1, 1.1) * W; }
        g.moveTo(p.x, p.y); g.lineTo(p.x - p.l * 0.18, p.y - p.l);
      }
      g.stroke(); return;
    }
    if (kieu === "may") {
      var sp = mayMau();
      for (i = 0; i < hat.length; i++) {
        p = hat[i]; p.x += p.v * dt;
        if (p.x > W + 10) { p.x = -p.w - ngauNhien(0, 0.2) * W; p.y = ngauNhien(0.02, 0.4) * Ht; }
        g.globalAlpha = p.a * (0.85 + 0.15 * Math.sin(s * 0.3 + p.y)); g.drawImage(sp, p.x, p.y, p.w, p.w * 0.26);
      }
      g.globalAlpha = 1; return;
    }
    if (kieu === "sao") {
      for (i = 0; i < hat.length; i++) {
        p = hat[i];
        var b = Math.max(0, Math.sin(s * p.v * 1.6 + p.p)); b = b * b * b;
        if (b < 0.03) continue;
        g.fillStyle = "rgba(255,250,225," + (0.95 * b).toFixed(3) + ")"; g.beginPath(); g.arc(p.x, p.y, p.r * (0.6 + 0.6 * b), 0, 6.283); g.fill();
        if (p.lon) {
          var l = p.r * 7 * b;
          g.strokeStyle = "rgba(255,250,230," + (0.7 * b).toFixed(3) + ")"; g.lineWidth = 0.9 * SC;
          g.beginPath(); g.moveTo(p.x - l, p.y); g.lineTo(p.x + l, p.y); g.moveTo(p.x, p.y - l); g.lineTo(p.x, p.y + l); g.stroke();
        }
      }
      return;
    }
    for (i = 0; i < hat.length; i++) {
      p = hat[i];
      if (kieu === "tuyet") {
        p.y += p.v * dt; p.x += Math.sin(s + p.p) * 12 * dt;
        if (p.y > Ht + 5) { p.y = -5; p.x = ngauNhien(0, 1) * W; }
        g.fillStyle = "rgba(255,255,255," + p.a + ")"; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill();
      } else if (kieu === "la" || kieu === "hoa") {
        p.y += p.v * dt; p.x += (Math.sin(s * 0.9 + p.p) * 30 + 18) * dt;
        if (p.y > Ht + 10 || p.x > W + 10) { p.y = -10; p.x = ngauNhien(-0.1, 0.9) * W; }
        g.save(); g.translate(p.x, p.y); g.rotate(s * p.q + p.p); g.scale(1, Math.abs(Math.sin(s * 2 + p.p)) * 0.7 + 0.3);
        g.fillStyle = p.m; g.globalAlpha = 0.85; g.beginPath(); g.ellipse ? g.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, 6.283) : g.arc(0, 0, p.r * 0.7, 0, 6.283); g.fill();
        g.restore();
      } else if (kieu === "dom-dom") {
        p.x += (p.vx + Math.sin(s + p.p) * 10) * dt; p.y += (p.vy + Math.cos(s * 0.8 + p.p) * 8) * dt;
        if (p.x < 0 || p.x > W) p.vx = -p.vx; if (p.y < Ht * 0.2 || p.y > Ht) p.vy = -p.vy;
        var a = 0.35 + 0.55 * Math.max(0, Math.sin(s * 2.2 + p.p));
        var gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        gr.addColorStop(0, "rgba(255,250,170," + a + ")"); gr.addColorStop(1, "rgba(200,255,120,0)");
        g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r * 5, 0, 6.283); g.fill();
      } else if (kieu === "bong-bong") {
        p.y -= p.v * dt; p.x += Math.sin(s * 1.5 + p.p) * 14 * dt;
        if (p.y < -10) { p.y = Ht + 10; p.x = ngauNhien(0, 1) * W; }
        g.strokeStyle = "rgba(220,250,255,0.55)"; g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.stroke();
        g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.25, 0, 6.283); g.fill();
      } else if (kieu === "bui-sang") {
        p.y -= p.v * dt; p.x += Math.sin(s * 0.5 + p.p) * 6 * dt;
        if (p.y < -4) { p.y = Ht + 4; p.x = ngauNhien(0, 1) * W; }
        g.fillStyle = "rgba(255,240,180," + (0.25 + 0.5 * Math.max(0, Math.sin(s * 1.7 + p.p))) + ")";
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill();
      } else if (kieu === "gio") {
        p.x += p.v * dt;
        if (p.x > W * 1.2) { p.x = ngauNhien(-0.6, -0.2) * W; p.y = ngauNhien(0.1, 0.8) * Ht; }
        g.strokeStyle = "rgba(255,255,255," + p.a + ")"; g.lineWidth = 2 * SC; g.lineCap = "round"; g.beginPath();
        for (var k = 0; k <= 12; k++) { var xx = p.x - p.l + p.l * k / 12, yy = p.y + Math.sin(k / 12 * 6.283 + s * 3 + p.p) * 6; if (k) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
        g.stroke();
      }
    }
  }
  function veLua(f, s, dt) {
    var nhip = 0.82 + 0.12 * Math.sin(s * 9 + f.p) + 0.08 * Math.sin(s * 23 + f.p * 2);
    var R = f.r * 1.8 * nhip;
    var gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
    gr.addColorStop(0, "rgba(255,220,130,0.45)"); gr.addColorStop(0.45, "rgba(255,140,40,0.22)"); gr.addColorStop(1, "rgba(255,100,20,0)");
    g.globalCompositeOperation = "lighter";
    g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, R, 0, 6.283); g.fill();
    g.globalCompositeOperation = "source-over";
    if (Math.random() < 6 * dt * Math.min(3, f.r / 10)) tan.push({ x: f.x + ngauNhien(-0.4, 0.4) * f.r, y: f.y - f.r * 0.3, vx: ngauNhien(-10, 10), vy: -ngauNhien(25, 55), t: 0, T: ngauNhien(0.8, 1.6), r: ngauNhien(1, 2.2) * SC });
  }
  function veTan(dt) {
    for (var i = tan.length - 1; i >= 0; i--) {
      var e = tan[i]; e.t += dt;
      if (e.t > e.T) { tan.splice(i, 1); continue; }
      e.x += e.vx * dt; e.y += e.vy * dt; e.vx += ngauNhien(-20, 20) * dt;
      var a = 1 - e.t / e.T;
      g.fillStyle = "rgba(255," + Math.round(150 + 80 * a) + ",60," + a + ")";
      g.beginPath(); g.arc(e.x, e.y, e.r, 0, 6.283); g.fill();
    }
  }
  function veNuoc(v, s) {
    // vệt sáng lấp lánh nhấp nháy + đường gợn sóng mờ trôi ngang
    g.save(); g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
    for (var i = 0; i < v.lap.length; i++) {
      var p = v.lap[i], a = Math.max(0, Math.sin(s * p.s * 2 + p.p));
      if (a < 0.05) continue;
      var x = v.x + p.x * v.w + Math.sin(s * 0.6 + p.p) * 6, y = v.y + p.y * v.h;
      g.strokeStyle = "rgba(255,255,255," + (0.5 * a) + ")"; g.lineWidth = 1.6 * SC; g.lineCap = "round";
      g.beginPath(); g.moveTo(x - p.l / 2, y); g.lineTo(x + p.l / 2, y); g.stroke();
    }
    g.strokeStyle = "rgba(255,255,255,0.08)"; g.lineWidth = 1;
    for (var k = 1; k < 5; k++) {
      var yy = v.y + v.h * k / 5;
      g.beginPath();
      for (var x2 = 0; x2 <= v.w; x2 += 12) { var y2 = yy + Math.sin(x2 / 30 + s * 1.4 + k) * 2.2; if (x2) g.lineTo(v.x + x2, y2); else g.moveTo(v.x, y2); }
      g.stroke();
    }
    g.restore();
  }
})();
