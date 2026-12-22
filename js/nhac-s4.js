// English & Adventures 4 · nhac-s4.js
// Nhạc nền và hiệu ứng riêng của Season 4 "Vương Quốc Trên Lề", tổng hợp bằng Web Audio, không dùng tệp nào. Nạp SAU audio.js (thay nhac-s3.js).
// Âm hưởng: nhạc thiếu nhi kiểu hoạt hình Nhật thập niên 80–90, vui tươi, trong sáng.
//   · giọng trưởng, giai điệu thiên về ngũ cung (ít dùng bậc 4 và bậc 7), đệm hợp âm I–IV–V–vi
//   · nhịp nhảy chân sáo: nửa phách lẻ đánh muộn một chút (swing); chương 5 là nhịp ba, như điệu valse của tiệm bánh
//   · nhạc cụ tự dựng: glockenspiel, xylophone, kèn đồ chơi, ukulele (Karplus–Strong), piano đồ chơi, bass nảy, huýt sáo, trống nhẹ, lục lạc, mõ gỗ
//   · mỗi chương một giai điệu và một tông riêng; bản "-nhanh" nhanh hơn khoảng 30%, trống dày, bass chạy, vẫn vui
//   · hiệu ứng có cao độ thì chơi theo tông của bài đang phát; âm sắc đồ chơi, giấy, bút chì, cục tẩy
// Giai điệu tự soạn, không chép hay mô phỏng bài nào có sẵn. Cú pháp chạy được trên Chrome 83. Thu ra tệp để nghe, đo: tools/thu-nhac.js
"use strict";
(function () {
  if (!window.CTP || !CTP.audio || !CTP.audio.dangKy) return;

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // ---------- Thang trưởng: bậc → số nửa cung so với gốc (bậc âm hay quá 7 thì xuống, lên quãng tám) ----------
  var TRUONG = [0, 2, 4, 5, 7, 9, 11];
  function bac(b) { var q = Math.floor(b / 7); return TRUONG[((b % 7) + 7) % 7] + 12 * q; }
  // Bài đang phát: hiệu ứng lấy gốc (tông) ở đây
  var HT = { ten: "", goc: 48, thang: null };
  // 10/12: bản "bí ẩn" chơi cùng giai điệu ở giọng thứ (thang riêng); hiệu ứng có cao độ chơi theo thang đang phát
  function bacT(th, b) { var q = Math.floor(b / 7); return th[((b % 7) + 7) % 7] + 12 * q; }
  function nb(b) { return HT.goc + 12 + (HT.thang ? bacT(HT.thang, b) : bac(b)); }

  // ---------- Mẫu tự dựng (dựng một lần, giữ lại) ----------
  var kho = {}, SR = 0;
  function kiem(ctx) { if (SR !== ctx.sampleRate) { kho = {}; SR = ctx.sampleRate; } }
  function rng(h) { var s = h >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 2147483648 - 1; }; }
  function nhieuBuf(ctx) {
    kiem(ctx);
    if (kho.nhieu) return kho.nhieu;
    var n = SR * 2, b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0), r = rng(4242), i;
    for (i = 0; i < n; i++) d[i] = r();
    kho.nhieu = b;
    return b;
  }
  // Dây gảy (ukulele): Karplus–Strong, cân theo độ to 0,15 giây đầu để nốt cao nốt thấp nghe bằng nhau; mu.rate bù phần lẻ của chu kỳ
  function mauUku(ctx, m) {
    kiem(ctx);
    var k = "u" + m;
    if (kho[k]) return kho[k];
    var f = mtof(m), N = Math.max(2, Math.round(SR / f)), n = Math.floor(1.2 * SR), b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0), r = rng(31 * m + 7), i, y = 0, nl = 0, n1 = Math.floor(0.15 * SR), rho = Math.pow(10, -3 / (f * 0.75));
    for (i = 0; i < N; i++) { y += (r() - y) * 0.5; d[i] = y; }
    for (i = N; i < n; i++) d[i] = rho * 0.5 * (d[i - N] + (i > N ? d[i - N - 1] : 0));
    // thùng đàn: lọc bớt tiếng chói
    var h = 1 - Math.exp(-2 * Math.PI * 3200 / SR), y1 = 0, y2 = 0;
    for (i = 0; i < n; i++) { y1 += (d[i] - y1) * h; y2 += (y1 - y2) * h; d[i] = y2; }
    for (i = 0; i < n1; i++) nl += d[i] * d[i];
    var ga = 0.22 / (Math.sqrt(nl / n1) || 1);
    for (i = 0; i < n; i++) d[i] = d[i] * ga * Math.min(1, (n - i) / (0.03 * SR));
    kho[k] = { b: b, rate: f * (N + 0.5) / SR };
    return kho[k];
  }

  // ---------- Vang: một căn phòng nhỏ, dùng chung cho mỗi đường tiếng ----------
  function duong(ctx, bus) {
    if (bus._s4 && bus._s4.ctx === ctx) return bus._s4;
    kiem(ctx);
    var o = { ctx: ctx, vang: ctx.createGain() }, n = Math.floor(SR * 0.9), ir = kho.vang || ctx.createBuffer(2, n, SR), c, i, t;
    if (!kho.vang) for (c = 0; c < 2; c++) {
      var d = ir.getChannelData(c), r = rng(211 + c * 57), y = 0;
      for (i = 0; i < n; i++) { t = i / n; y += (r() - y) * (0.7 - 0.4 * t); d[i] = y * Math.pow(1 - t, 3) * Math.min(1, i / (SR * 0.006)); }
    }
    kho.vang = ir;
    var cv = ctx.createConvolver(); cv.buffer = ir;
    o.vang.connect(cv); cv.connect(bus);
    bus._s4 = o;
    return o;
  }
  // Nối một nguồn vào đường khô và đường vang; lech = trái phải (−1…1)
  function noi(ctx, bus, g, vang, lech) {
    var dg = duong(ctx, bus), ra = g;
    if (lech && ctx.createStereoPanner) { ra = ctx.createStereoPanner(); ra.pan.value = lech; g.connect(ra); }
    ra.connect(bus);
    if (vang) { var v = ctx.createGain(); v.gain.value = vang; ra.connect(v); v.connect(dg.vang); }
  }
  // Tiếng nhiễu lọc, có thân rõ ràng: dùng cho trống, giấy, bút chì, tẩy
  function nhieuLoc(api, bus, t, dai, to, loai, f1, f2, Q, vang, lech) {
    var ctx = api.ctx(), s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = nhieuBuf(ctx); s.loop = true;
    bp.type = loai || "bandpass"; bp.frequency.setValueAtTime(f1, t);
    if (f2) bp.frequency.exponentialRampToValueAtTime(f2, t + dai);
    bp.Q.value = Q || 1;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(to, t + Math.min(0.004, dai * 0.25)); g.gain.exponentialRampToValueAtTime(0.0001, t + dai);
    s.connect(bp); bp.connect(g); noi(ctx, bus, g, vang || 0, lech || 0);
    s.start(t, (api.ngauNhien() + 1) % 1 * 1.5); s.stop(t + dai + 0.02);
  }
  // Một chuỗi các sóng hình sin chồng nhau, mỗi sóng một độ to và một thời gian tắt: p = [tỉ lệ tần số, độ to, giây tắt]
  function chum(api, bus, t, f, P, to, vang, lech, kieu) {
    var ctx = api.ctx(), g = ctx.createGain(), cuoi = 0;
    P.forEach(function (p) {
      if (f * p[0] > 12000) return;
      var os = ctx.createOscillator(), gp = ctx.createGain();
      os.type = p[3] || kieu || "sine"; os.frequency.value = f * p[0];
      gp.gain.setValueAtTime(0.0001, t); gp.gain.linearRampToValueAtTime(to * p[1], t + 0.003); gp.gain.exponentialRampToValueAtTime(0.0001, t + 0.003 + p[2]);
      os.connect(gp); gp.connect(g); os.start(t); os.stop(t + p[2] + 0.05);
      cuoi = Math.max(cuoi, p[2]);
    });
    noi(ctx, bus, g, vang === undefined ? 0.25 : vang, lech || 0);
  }
  function phatMau(api, bus, t, mu, to, vang, lech, dai) {
    var ctx = api.ctx(), s = ctx.createBufferSource(), g = ctx.createGain(), het = Math.min(mu.b.duration / mu.rate, dai || 99);
    s.buffer = mu.b; s.playbackRate.value = mu.rate;
    g.gain.setValueAtTime(to, t);
    if (dai) { g.gain.setValueAtTime(to, t + het * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + het); }
    s.connect(g); noi(ctx, bus, g, vang, lech);
    s.start(t); s.stop(t + het + 0.02);
  }
  var songK = {};
  function songCua(ctx, ten, h) {
    var k = songK[ten]; if (k && k.ctx === ctx) return k.w;
    var re = new Float32Array(h.length + 1), im = new Float32Array(h.length + 1), i;
    for (i = 0; i < h.length; i++) im[i + 1] = h[i];
    songK[ten] = { ctx: ctx, w: ctx.createPeriodicWave(re, im) };
    return songK[ten].w;
  }

  // ---------- Nhạc cụ ----------
  // glockenspiel: chuông gõ, tiếng thanh kim loại nhỏ
  function glo(api, b, t, m, to, vang) {
    var f = mtof(m), tat = Math.max(0.35, 1.5 - f / 1500);
    chum(api, b, t, f, [[1, 1, tat], [2.76, 0.3, tat * 0.35], [5.4, 0.14, tat * 0.18]], to * 0.8, vang === undefined ? 0.3 : vang, 0.2);
  }
  // xylophone: thanh gỗ, tắt nhanh, thêm tiếng "cốc" của dùi
  function xylo(api, b, t, m, to, vang) {
    var f = mtof(m), tat = Math.max(0.14, 0.46 - f / 3500);
    chum(api, b, t, f, [[1, 1, tat], [3, 0.4, tat * 0.4], [6.1, 0.1, tat * 0.15]], to, vang === undefined ? 0.2 : vang, 0.15);
    nhieuLoc(api, b, t, 0.02, to * 0.12, "bandpass", Math.min(f * 3, 6000), null, 1.2);
  }
  // piano đồ chơi: tam giác cộng sóng thanh, có một nốt "ting" lạc điệu nhẹ
  function pia(api, b, t, m, to, vang, dai) {
    var f = mtof(m), tat = Math.min(1, 0.32 + Math.max(0, 600 - f) / 900);
    chum(api, b, t, f, [[1, 1, tat, "triangle"], [1.004, 0.5, tat * 0.9, "triangle"], [2, 0.4, tat * 0.5], [3, 0.16, tat * 0.3], [4.1, 0.1, tat * 0.12]], to * 0.8, vang === undefined ? 0.22 : vang, -0.12);
  }
  // ukulele, guitar gảy
  function gay(api, b, t, m, to, o) {
    var ctx = api.ctx(); if (!ctx || !b) return;
    o = o || {};
    phatMau(api, b, t, mauUku(ctx, Math.round(m)), to, o.vang === undefined ? 0.18 : o.vang, o.lech === undefined ? -0.2 : o.lech, o.dai);
  }
  // quạt hợp âm: các nốt cách nhau vài phần nghìn giây; xuoi = quạt xuống, ngược lại quạt lên
  function rai(api, b, t, ds, to, xuoi) {
    var n = ds.length, k;
    for (k = 0; k < n; k++) gay(api, b, t + k * (xuoi ? 0.012 : 0.009), xuoi ? ds[k] : ds[n - 1 - k], to * (0.72 + 0.28 * (k + 1) / n), { dai: 0.55 });
  }
  // bass nảy: nốt đầu hơi thấp rồi bật lên, tắt nhanh; thêm sóng răng cưa lọc để loa nhỏ vẫn nghe được
  function bas(api, b, t, m, dai, to) {
    var ctx = api.ctx(), f = mtof(m), o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), g2 = ctx.createGain(), d = Math.max(0.16, dai);
    o1.type = "triangle"; o2.type = "sawtooth"; g2.gain.value = 0.32;
    o1.frequency.setValueAtTime(f * 0.92, t); o1.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    o2.frequency.setValueAtTime(f * 0.92, t); o2.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    lp.type = "lowpass"; lp.frequency.value = 650; lp.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(to, t + 0.007); g.gain.exponentialRampToValueAtTime(to * 0.3, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o1.connect(g); o2.connect(g2); g2.connect(lp); lp.connect(g); noi(ctx, b, g, 0.04, 0);
    o1.start(t); o2.start(t); o1.stop(t + d + 0.03); o2.stop(t + d + 0.03);
  }
  // kèn đồ chơi: sóng nhiều họa âm, lọc mở ra khi vào nốt ("wah"), vê nhẹ ở nốt dài
  function ken(api, b, t, m, dai, to, o) {
    var ctx = api.ctx(), f = mtof(m), osc = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), het = Math.max(0.1, dai), lu = o && o.luyen !== undefined ? o.luyen : -1;
    osc.setPeriodicWave(songCua(ctx, "ken", [1, 0.6, 0.45, 0.32, 0.22, 0.14, 0.09, 0.05]));
    osc.frequency.setValueAtTime(f * Math.pow(2, lu / 12), t); osc.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    lp.type = "lowpass"; lp.Q.value = 1.1; lp.frequency.setValueAtTime(Math.min(f * 2, 3000), t); lp.frequency.exponentialRampToValueAtTime(Math.min(f * 5, 4600), t + 0.09);
    if (dai > 0.45) {
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.22); lg.gain.linearRampToValueAtTime(f * 0.008, t + 0.55);
      lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t); lfo.stop(t + het + 0.3);
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(to, t + 0.025); g.gain.linearRampToValueAtTime(to * 0.82, t + het); g.gain.setTargetAtTime(0.0001, t + het, 0.03);
    osc.connect(lp); lp.connect(g); noi(ctx, b, g, 0.2, 0.1);
    osc.start(t); osc.stop(t + het + 0.3);
  }
  // huýt sáo: sóng sin trong, vào nốt từ dưới lên, vê chậm, có hơi thở
  function huit(api, b, t, m, dai, to, o) {
    var ctx = api.ctx(), f = mtof(m), osc = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain(), g = ctx.createGain(), het = Math.max(0.1, dai), lu = o && o.luyen !== undefined ? o.luyen : -0.9;
    osc.type = "sine"; o2.type = "sine"; g2.gain.value = 0.1;
    osc.frequency.setValueAtTime(f * Math.pow(2, lu / 12), t); osc.frequency.exponentialRampToValueAtTime(f, t + 0.07);
    o2.frequency.setValueAtTime(f * 2, t);
    if (dai > 0.3) {
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 5.8; lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.18); lg.gain.linearRampToValueAtTime(f * 0.007, t + 0.5);
      lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t); lfo.stop(t + het + 0.2);
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(to, t + 0.04); g.gain.linearRampToValueAtTime(to * 0.85, t + het); g.gain.setTargetAtTime(0.0001, t + het, 0.04);
    osc.connect(g); o2.connect(g2); g2.connect(g); noi(ctx, b, g, 0.3, 0.05);
    osc.start(t); o2.start(t); osc.stop(t + het + 0.25); o2.stop(t + het + 0.25);
    nhieuLoc(api, b, t, Math.min(0.25, het), to * 0.12, "bandpass", Math.min(f * 2, 6000), null, 2);
  }
  // nền ngân nhẹ cho các bài hoài niệm, vắng lặng
  function nen(api, b, t, ds, dai, to) {
    var ctx = api.ctx();
    ds.forEach(function (m) {
      var os = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      os.type = "triangle"; os.frequency.value = mtof(m); lp.type = "lowpass"; lp.frequency.value = 800;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(to, t + 0.3); g.gain.linearRampToValueAtTime(to * 0.8, t + dai); g.gain.setTargetAtTime(0.0001, t + dai, 0.25);
      os.connect(lp); lp.connect(g); noi(ctx, b, g, 0.2, 0);
      os.start(t); os.stop(t + dai + 1.5);
    });
  }
  // chuông kim loại nhỏ (chiêng đồ chơi, chuông cửa): họa âm không tròn
  function chuongKL(api, b, t, f, to, tat) { chum(api, b, t, f, [[1, 1, tat], [2.32, 0.5, tat * 0.7], [4.25, 0.3, tat * 0.45], [6.63, 0.15, tat * 0.3]], to, 0.3, 0.1); }

  // ---------- Trống và đồ gõ nhẹ ----------
  // K đùm+chập chả, k đùm, S tắc+chập chả, s tắc, h chập chả, H chập chả mở, r gõ vành, m mõ gỗ, t lục lạc, x đùm+lục lạc
  function dum(api, b, t, to) {
    var ctx = api.ctx(), o = ctx.createOscillator(), g = ctx.createGain(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.1);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(to, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o2.type = "triangle"; o2.frequency.setValueAtTime(380, t); o2.frequency.exponentialRampToValueAtTime(120, t + 0.05);
    g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(to * 0.45, t + 0.002); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g); o2.connect(g2); noi(ctx, b, g, 0.04, 0); noi(ctx, b, g2, 0.04, 0);
    o.start(t); o.stop(t + 0.28); o2.start(t); o2.stop(t + 0.1);
  }
  function tac(api, b, t, to) {
    var ctx = api.ctx(), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(175, t + 0.08);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(to * 0.55, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(g); noi(ctx, b, g, 0.12, 0.08); o.start(t); o.stop(t + 0.13);
    nhieuLoc(api, b, t, 0.15, to * 0.7, "bandpass", 2300, null, 0.8, 0.12, 0.08);
  }
  function go(api, b, t, k, to) {
    var ctx = api.ctx(); if (!ctx || !b) return;
    if (k === "K" || k === "k" || k === "x") dum(api, b, t, to * 0.9);
    if (k === "S" || k === "s") tac(api, b, t, to);
    if (k === "K" || k === "S" || k === "h") nhieuLoc(api, b, t, 0.04, to * 0.2, "highpass", 7000, null, 0.7, 0, 0.3);
    if (k === "H") nhieuLoc(api, b, t, 0.16, to * 0.2, "highpass", 6500, null, 0.7, 0, 0.3);
    if (k === "r") { chum(api, b, t, 880, [[1, 0.7, 0.04], [1.5, 0.4, 0.03]], to * 0.8, 0.08, 0.2); nhieuLoc(api, b, t, 0.02, to * 0.4, "bandpass", 3200, null, 1.5); }
    if (k === "m") chum(api, b, t, 1180, [[1, 1, 0.07], [1.52, 0.5, 0.05], [2.4, 0.2, 0.03]], to, 0.1, 0.15, "triangle");
    if (k === "t" || k === "x") { var j; for (j = 0; j < 3; j++) nhieuLoc(api, b, t + j * 0.018, 0.07 + (j === 2 ? 0.06 : 0), to * 0.25, "highpass", 5200 + j * 600, null, 0.8, 0.1, 0.4); }
  }
  function cym(api, b, t, to) { nhieuLoc(api, b, t, 0.9, to * 0.2, "highpass", 5500, null, 0.6, 0.15, 0); }

  // ---------- Hiệu ứng đồ chơi, giấy, bút ----------
  // sột soạt bút chì: nhiều nét ngắn, mỗi nét một dải tần
  function soat(api, b, t, n, cach, to) {
    var k, r;
    for (k = 0; k < n; k++) { r = (api.ngauNhien() + 1) % 1; nhieuLoc(api, b, t + k * cach, cach * 0.9, to * (0.6 + 0.4 * r), "bandpass", k % 2 ? 4800 + r * 1800 : 3000 + r * 1500, k % 2 ? 3200 : 5200, 1.8, 0.05, k % 2 ? 0.25 : -0.25); }
  }
  // giấy: sột soạt và lách tách
  function giay(api, b, t, dai, to) {
    nhieuLoc(api, b, t, dai, to, "bandpass", 3000, 1100, 0.5, 0.1);
    var k; for (k = 0; k < 3; k++) nhieuLoc(api, b, t + dai * (0.15 + 0.27 * k), 0.03, to * 0.7, "highpass", 4500, null, 0.7, 0.05);
  }
  // "bụp" mở túi
  function bup(api, b, t, to) {
    var ctx = api.ctx(), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.09);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(to, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g); noi(ctx, b, g, 0.1, 0); o.start(t); o.stop(t + 0.17);
    nhieuLoc(api, b, t, 0.05, to * 0.5, "lowpass", 1600, null, 0.7);
  }
  // tẩy "xoẹt": hai nét nhiễu lướt xuống
  function xoet(api, b, t, to) {
    nhieuLoc(api, b, t, 0.15, to, "bandpass", 5200, 1500, 0.8, 0.05, -0.2);
    nhieuLoc(api, b, t + 0.12, 0.13, to * 0.8, "bandpass", 4200, 1200, 0.8, 0.05, 0.2);
  }
  // 10/12: tiếng máy lướt cao độ (bảo bối: đèn phóng to, thu nhỏ, chong chóng, súng hơi): f1 → f2 Hz trong dai giây
  function luot(api, b, t, f1, f2, dai, to, kieu, loc) {
    var ctx = api.ctx(), o = ctx.createOscillator(), g = ctx.createGain(), ra = g;
    o.type = kieu || "sine"; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dai);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(to, t + Math.min(0.05, dai / 4)); g.gain.setValueAtTime(to, t + dai * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dai);
    o.connect(g);
    if (loc) { var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = loc; g.connect(lp); ra = lp; }
    noi(ctx, b, ra, 0.15, 0); o.start(t); o.stop(t + dai + 0.05);
  }
  // bong bóng, giọt nước: tiếng sin vút lên rồi tắt
  function bong(api, b, t, m, to) {
    var ctx = api.ctx(), o = ctx.createOscillator(), g = ctx.createGain(), f = mtof(m);
    o.frequency.setValueAtTime(f * 0.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(to, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); noi(ctx, b, g, 0.45, 0); o.start(t); o.stop(t + 0.24);
  }
  // nhạc cụ dùng cho hiệu ứng, cùng chữ ký: (api, bus, t, m, to, dai)
  var NOTE = {
    glo: function (api, b, t, m, to) { glo(api, b, t, m, to); },
    xylo: function (api, b, t, m, to) { xylo(api, b, t, m, to); },
    pia: function (api, b, t, m, to) { pia(api, b, t, m, to); },
    uku: function (api, b, t, m, to) { gay(api, b, t, m, to * 1.4, { dai: 0.5 }); },
    ken: function (api, b, t, m, to, dai, o) { ken(api, b, t, m, dai || 0.2, to * 0.22, o); },
    huit: function (api, b, t, m, to, dai, o) { huit(api, b, t, m, dai || 0.3, to * 0.3, o); }
  };
  // Các nốt rời: ds = [bậc, lúc nào, to]
  function cau(api, b, t, nc, ds, to, quang) { ds.forEach(function (x) { NOTE[nc](api, b, t + x[1], nb(x[0]) + (quang || 0), to * (x[2] || 1), x[3]); }); }
  // Vuốt thang: từ bậc tu đến bậc den, cach giây mỗi nốt
  function vuot(api, b, t, nc, tu, den, cach, to, quang) { var k, n = Math.abs(den - tu), d = den > tu ? 1 : -1; for (k = 0; k <= n; k++) NOTE[nc](api, b, t + k * cach, nb(tu + d * k) + (quang || 0), to * (0.6 + 0.4 * k / n)); }
  // Chuỗi trống, mỗi ký tự cách nhau cach giây
  function chuoi(api, b, t, s, cach, to) { for (var i = 0; i < s.length; i++) if (s.charAt(i) !== ".") go(api, b, t + i * cach, s.charAt(i), to); }

  // ---------- Nhạc cụ giữ giai điệu: c là bước hiện tại, m cao độ, dai giây, to âm lượng ----------
  // Nốt dài của đàn gõ thì gõ lại nhẹ (vê), như người chơi thật
  function ve(c, fn, m, dai, to, cach, tu) { var k, n = Math.floor((dai - tu) / cach); for (k = 0; k < n; k++) fn(c.api, c.bus, c.t + tu + k * cach, m, to * (0.28 + 0.1 * Math.min(2, k) / 2)); }
  var TO = { glo: 0.34, xylo: 0.42, pia: 0.3, uku: 0.7, ken: 0.1, huit: 0.15 };
  var HAT = {
    glo: function (c, m, dai, to) { glo(c.api, c.bus, c.t, m, TO.glo * to); if (dai > c.nhip * 1.4) ve(c, function (a, b, t, mm, tt) { glo(a, b, t, mm, TO.glo * tt); }, m, dai, to, c.nhip, c.nhip); },
    xylo: function (c, m, dai, to) { xylo(c.api, c.bus, c.t, m, TO.xylo * to); if (dai > c.nhip * 1.4) ve(c, function (a, b, t, mm, tt) { xylo(a, b, t, mm, TO.xylo * tt); }, m, dai, to, c.nhip / 4, c.nhip * 0.6); },
    pia: function (c, m, dai, to) { pia(c.api, c.bus, c.t, m, TO.pia * to); if (dai > c.nhip * 1.4) ve(c, function (a, b, t, mm, tt) { pia(a, b, t, mm, TO.pia * tt); }, m, dai, to, c.nhip, c.nhip); },
    uku: function (c, m, dai, to) { gay(c.api, c.bus, c.t, m, TO.uku * to, { vang: 0.2 }); if (dai > c.nhip * 1.4) ve(c, function (a, b, t, mm, tt) { gay(a, b, t, mm, TO.uku * tt); }, m, dai, to, c.nhip, c.nhip); },
    ken: function (c, m, dai, to, o) { ken(c.api, c.bus, c.t, m, dai * 0.92, TO.ken * to, o ? { luyen: o.luyen } : undefined); },
    huit: function (c, m, dai, to, o) { huit(c.api, c.bus, c.t, m, dai * 0.94, TO.huit * to, o ? { luyen: o.luyen } : undefined); }
  };

  // ---------- Khung bài ----------
  // Giai điệu viết bằng chuỗi, mỗi ô là một nửa phách: số = bậc của thang trưởng (0 là chủ âm, 7 là chủ âm quãng tám trên, -1 là bậc dưới chủ âm);
  // "3,4" = hai nốt móc kép; "5/" = luyến từ dưới lên; "-" = ngân tiếp; "." = nghỉ; "|" chỉ để dễ đọc
  function docGiai(s) {
    var ds = s.replace(/\|/g, " ").split(/\s+/).filter(function (x) { return x; }), out = [], cuoi = null;
    ds.forEach(function (x) {
      if (x === "-") { if (cuoi) cuoi.dai++; out.push(null); return; }
      if (x === ".") { cuoi = null; out.push(null); return; }
      cuoi = { b: x.split(",").map(function (y) { return parseInt(y, 10); }), luyen: /\//.test(x), dai: 1 };
      out.push(cuoi);
    });
    return out;
  }
  // Hợp âm tam cốt của bậc d trong thang trưởng: r gốc, t quãng ba, f quãng năm (số nửa cung so với chủ âm)
  function hoa(d) { return { r: bac(d), t: bac(d + 2), f: bac(d + 4) }; }
  // cfg: bpm, goc (chủ âm, MIDI), o (số nửa phách mỗi ô nhịp: 8 là 4/4, 6 là nhịp ba), A, B (giai điệu bốn ô nhịp), hA, hB (bậc gốc của hợp âm mỗi ô nhịp), gocB (chủ âm khúc B, nếu chuyển tông),
  //      bass (mỗi ký tự một nửa phách: b gốc, f quãng năm, o quãng tám, B gốc ngân), acc (đệm hợp âm: c quạt xuống, C quạt lên, p piano đồ chơi, a e g u nốt rời của hợp âm),
  //      trong (xem go), toTrong, nhay (độ muộn của nửa phách lẻ, phần của một phách), pad (nền ngân), cym (chập chã ở đầu khúc B), them(c)
  //      khuc: thứ tự các khúc, "I:glo" mở đầu hai ô nhịp · "A:ken" · "A:ken+xylo" (cùng đi một giai điệu) · "B:ken|pia" (đối đáp từng ô nhịp) · "T" (chỉ trống và đệm) · chữ thường là khúc không có trống
  function bai(ten, cfg) {
    var BAC = cfg.thang ? function (b) { return bacT(cfg.thang, b); } : bac;
    function hoaB(d) { return { r: BAC(d), t: BAC(d + 2), f: BAC(d + 4) }; }
    var so = cfg.o || 8, G = { A: docGiai(cfg.A), B: docGiai(cfg.B) }, KH = [], tong = 0;
    G.I = G.A.slice(0, so * 2);
    cfg.khuc.split(/\s+/).forEach(function (x) {
      var p = x.split(":"), k = p[0].toUpperCase(), giai = G[k] || null, n = k === "I" ? so * 2 : k === "T" ? so * 4 : giai ? giai.length : so * 4, hop = k === "B" ? cfg.hB : cfg.hA;
      if (n % so && window.console) console.warn("nhac-s4: " + ten + " khúc " + k + " dài " + n + " ô, không chia hết cho " + so);
      if (giai && k !== "I" && n !== hop.length * so && window.console) console.warn("nhac-s4: " + ten + " khúc " + k + " có " + n + " ô nhưng " + hop.length + " hợp âm");
      KH.push({ tu: tong, n: n, giai: giai, k: k, hop: hop, trong: k !== "I" && p[0] === k, nhe: k === "I", goc: k === "B" && cfg.gocB ? cfg.gocB : cfg.goc,
        doi: p[1] ? p[1].split("|").map(function (y) { return y.split("+"); }) : [] });
      tong += n;
    });
    return {
      bpm: cfg.bpm, tong: tong,
      buoc: function (api, o, t, nhip) {
        var i = o % tong, q = 0;
        while (q < KH.length - 1 && i >= KH[q + 1].tu) q++;
        var kh = KH[q], x = i - kh.tu, ob = x % so, oNhip = Math.floor(x / so), bus = busNhac(api), goc = kh.goc, d = kh.hop[oNhip % kh.hop.length], ch = hoaB(d), hs = kh.nhe ? 0.6 : 1, idx = oNhip * so + ob;
        HT.ten = ten; HT.goc = goc; HT.thang = cfg.thang || null;
        // người chơi thật không đánh đều như máy: xê dịch vài phần nghìn giây, to nhỏ khác nhau
        function lech() { return ((api.ngauNhien() + 1) % 1) * 0.012; }
        function ngau() { return (api.ngauNhien() + 1) % 1; }
        t += ob % 2 ? nhip * (cfg.nhay === undefined ? 0.11 : cfg.nhay) : 0;
        // bass: gốc và quãng năm của hợp âm, quanh nốt Mi2–Mi3
        var bm = goc + ch.r; while (bm < 38) bm += 12; while (bm >= 50) bm -= 12;
        var zb = cfg.bass.charAt(idx % cfg.bass.length);
        if (zb !== "." && !kh.nhe) {
          var mb = zb === "f" ? bm + ch.f - ch.r : zb === "o" ? bm + 12 : bm;
          bas(api, bus, t + lech(), mb, zb === "B" ? nhip * 1.8 : nhip * 0.8, (zb === "b" || zb === "B" ? 0.5 : 0.4) * (cfg.toBass || 1) * hs * (0.9 + ngau() * 0.2));
        }
        // đệm hợp âm: gốc ở khoảng Sol3–Sol4
        var cm = goc + ch.r; while (cm < 55) cm += 12; while (cm >= 67) cm -= 12;
        var ds = [cm, cm + ch.t - ch.r, cm + ch.f - ch.r], za = cfg.acc.charAt(idx % cfg.acc.length);
        if (za !== ".") {
          var ta = t + lech(), ga = 0.5 * (cfg.toDay || 1) * hs;
          if (za === "c") rai(api, bus, ta, ds, ga, true);
          else if (za === "C") rai(api, bus, ta, ds, ga * 0.8, false);
          else if (za === "p") ds.forEach(function (m, j) { pia(api, bus, ta + j * 0.006, m + 12, 0.07 * (cfg.toDay || 1) * hs, 0.2); });
          else { var mj = za === "a" ? ds[0] : za === "e" ? ds[1] : za === "g" ? ds[2] : ds[0] + 12; gay(api, bus, ta, mj, 0.6 * (cfg.toDay || 1) * hs * (0.9 + ngau() * 0.2), { dai: 0.8 }); }
        }
        if (cfg.pad && ob === 0 && !kh.nhe) nen(api, bus, t, ds.map(function (m) { return m - 12; }), so * nhip / 2, 0.02);
        if (kh.trong) {
          var tr = cfg.trong, z = tr.charAt(idx % tr.length);
          if (kh.k === "T" && oNhip % 4 === 3 && ob >= so - 3 && z === ".") z = "s";
          if (z !== ".") go(api, bus, t + lech(), z, 0.3 * (cfg.toTrong || 1) * (kh.k === "T" ? 1.1 : 1) * (0.85 + ngau() * 0.3));
          if (cfg.cym && kh.k === "B" && x === 0) cym(api, bus, t, 0.3);
        }
        if (cfg.them) cfg.them({ api: api, bus: bus, t: t, nhip: nhip, i: x, ob: ob, oNhip: oNhip, goc: goc, k: kh.k, o: so, ngau: ngau });
        var n = kh.giai && kh.giai[x]; if (!n || !kh.doi.length) return;
        var nhom = kh.doi[oNhip % kh.doi.length];
        nhom.forEach(function (nc, j) {
          var lop = nhom.length > 1 ? (j ? 0.7 : 0.9) : 1, d1 = n.dai * nhip / 2, tt = t + lech() + j * 0.01;
          function choi(khi, b, dai, to, o2) { HAT[nc]({ api: api, bus: bus, t: khi, nhip: nhip }, goc + 12 + (cfg.oct || 0) + BAC(b), dai, to * (0.88 + ngau() * 0.24), o2); }
          if (n.b.length > 1) { choi(tt, n.b[0], nhip / 4, lop * 0.9); choi(tt + nhip / 4, n.b[1], d1 - nhip / 4, lop * 0.8); return; }
          choi(tt, n.b[0], d1, lop * (ob === 0 ? 1.05 : 0.95), n.luyen ? { luyen: -1.3 } : undefined);
        });
      }
    };
  }
  // Nhạc nền đi qua một nấc tăng, để đủ to trên loa điện thoại (cùng với do_to của từng bài)
  function busNhac(api) {
    var g = api.nhac();
    if (!g._s4n) { g._s4n = api.ctx().createGain(); g._s4n.gain.value = 2.4; g._s4n.connect(g); }
    return g._s4n;
  }
  // Bản "nhanh": nhanh hơn 30%, trống dày, bass chạy từng nửa phách, đệm quạt đều. Giai điệu giữ nguyên
  function nhanhCua(cfg) {
    var c2 = {}, k, o6 = cfg.o === 6;
    for (k in cfg) c2[k] = cfg[k];
    c2.bpm = Math.round(cfg.bpm * 1.3);
    c2.trong = o6 ? "KhhShhKhhSht" : "KhShKhShKhShKKSt";
    c2.bass = o6 ? "bfobfo" : "bfobfobf";
    c2.acc = o6 ? ".c.c.c" : ".c.c.c.c";
    c2.toTrong = (cfg.toTrong || 1) * 1.25;
    c2.toBass = 1.1;
    c2.nhay = o6 ? 0 : 0.08;
    c2.pad = false;
    return c2;
  }

  // 10/12: hai bản nữa của mỗi chương, cảnh đổi bản theo trường "nhac" của cảnh kịch bản (s4lib.py):
  //   "-bi-an" (cảnh bí ẩn): cùng giai điệu chuyển sang giọng thứ tự nhiên, chậm hơn, đệm rải như hộp nhạc, trống rất thưa
  //   "-em" (cảnh ấm áp, lắng): giọng trưởng, chậm hơn, không trống, nền ngân, huýt sáo và chuông thay kèn
  var THU = [0, 2, 3, 5, 7, 8, 10];
  function doiNhacCu(khuc, bang) { return khuc.replace(/[a-z]+/g, function (x) { return bang[x] || x; }); }
  function biAnCua(cfg) {
    var c2 = {}, k, o6 = cfg.o === 6;
    for (k in cfg) c2[k] = cfg[k];
    c2.bpm = Math.round(cfg.bpm * 0.82);
    c2.thang = THU;
    c2.trong = o6 ? "k....." : "k.......h.......";
    c2.toTrong = 0.5;
    c2.bass = o6 ? "b....." : "b.......";
    c2.acc = o6 ? "a.e.g." : "a.e.g.e.";
    c2.toDay = 0.9;
    c2.pad = true;
    c2.nhay = 0.04;
    c2.cym = false;
    c2.gocB = null;
    c2.khuc = doiNhacCu(cfg.khuc, { ken: "glo", xylo: "pia", uku: "glo" });
    return c2;
  }
  function emCua(cfg) {
    var c2 = {}, k, o6 = cfg.o === 6;
    for (k in cfg) c2[k] = cfg[k];
    c2.bpm = Math.round(cfg.bpm * 0.84);
    c2.trong = o6 ? "k....." : "k.......";
    c2.toTrong = 0.4;
    c2.bass = o6 ? "b....." : "b.......";
    c2.acc = o6 ? "a.e.g." : "a.e.g.e.";
    c2.toDay = 0.85;
    c2.pad = true;
    c2.nhay = 0.06;
    c2.cym = false;
    c2.khuc = doiNhacCu(cfg.khuc, { ken: "huit", xylo: "glo", pia: "glo" });
    return c2;
  }

  // ---------- Hiệu ứng đi kèm từng bài (tiếng nền nhỏ) ----------
  // tiếng ve buổi trưa hè và chuông gió thưa thớt
  function themNha(c) {
    if (c.i === 0 && c.k === "A") nhieuLoc(c.api, c.bus, c.t, c.nhip * 8, 0.02, "bandpass", 5200, 4800, 6, 0.1, 0.4);
    if (c.ob === 4 && c.oNhip % 2 === 1 && c.ngau() < 0.5) glo(c.api, c.bus, c.t + 0.02, c.goc + 12 + bac([7, 9, 11, 4][Math.floor(c.ngau() * 4)]) + 12, 0.1, 0.5);
  }
  function themPho(c) { if (c.ob === 6 && c.oNhip === 3 && c.k === "B") { var t = c.t; chuongKL(c.api, c.bus, t, 2350, 0.05, 0.25); chuongKL(c.api, c.bus, t + 0.09, 2350, 0.05, 0.25); } }
  function themBut(c) { if (c.ob === 0 && c.oNhip % 2 === 1 && c.k !== "I") soat(c.api, c.bus, c.t + c.nhip * 0.1, 3, 0.05, 0.03); }
  function themBong(c) { if (c.k !== "I" && c.ngau() < 0.16) bong(c.api, c.bus, c.t + 0.03, c.goc + 24 + bac([0, 2, 4, 5][Math.floor(c.ngau() * 4)]), 0.06); }
  function themBanh(c) { if (c.ob === 4 && c.oNhip === 3 && c.k === "A") chuongKL(c.api, c.bus, c.t, mtof(c.goc + 48), 0.05, 0.9); }
  function themLua(c) {
    if (c.ngau() < 0.45) nhieuLoc(c.api, c.bus, c.t + c.ngau() * 0.2, 0.025 + c.ngau() * 0.03, 0.03, "bandpass", 1800 + c.ngau() * 2500, null, 3, 0.05, c.ngau() - 0.5);
    if (c.ob === 0 && c.oNhip % 2 === 0) nhieuLoc(c.api, c.bus, c.t, c.nhip * 4, 0.016, "lowpass", 500, 350, 0.7, 0, 0);
  }
  function themTay(c) { if (c.ob === 6 && c.oNhip === 3 && c.k !== "I") xoet(c.api, c.bus, c.t, 0.03); }
  function themDongHo(c) { if (c.k !== "I") { go(c.api, c.bus, c.t, "m", c.ob % 4 === 0 ? 0.08 : 0.04); } if (c.ob === 0 && c.oNhip === 0 && c.k === "B") chuongKL(c.api, c.bus, c.t, 440, 0.04, 0.8); }

  // ---------- Các bài ----------
  var CD = {
    // Ch.1 Nhà quê buổi trưa hè và căn phòng nhỏ: chậm rãi, huýt sáo, ukulele, tiếng ve
    "s4-1": { bpm: 104, goc: 48, o: 8, hA: [0, 5, 3, 0], hB: [3, 0, 4, 0], bass: "b...f...", acc: "..c...cC", trong: "k.t.s.t.", toTrong: 0.8, them: themNha,
      A: "2 - 4 - 5 4 2 - | 4 - 2 - 0 1 2 - | 5 - 5 4 5 - 7 - | 4 - 2 1 0 - - .", B: "5 - 7 - 9 - 7 5 | 4 - 2 - 4 5 4 - | 1 - 2 - 4 - 6 5 | 7 - 4 2 0 - - .",
      khuc: "I:glo A:huit A:huit+glo B:xylo T B:huit+glo A:pia|huit" },
    // Ch.2 Khu phố, ống cống, bãi đất trống: nảy, xylophone và kèn, tiếng chuông xe đạp
    "s4-2": { bpm: 120, goc: 55, o: 8, hA: [0, 3, 4, 0], hB: [5, 3, 4, 0], bass: "b.f.b.f.", acc: ".p.p.p.p", trong: "K.hsK.hs", toTrong: 0.85, them: themPho,
      A: "0 . 0 2 4 . 4 2 | 5 . 5 4 3 . 3 - | 4 . 4 2 1 . 2 1 | 0 - 2 4 7 - - .", B: "7 . 9 7 5 . 5 7 | 7 5 3 . 3 . 5 - | 4 . 6 . 7 - 6 4 | 0,2 4 7 - 4 2 0 -",
      khuc: "I:xylo A:xylo A:ken+xylo B:pia T B:ken A:xylo+pia B:ken+xylo" },
    // Ch.3 Làng người que trên giấy kẻ dòng: bước đều như nét bút, mõ gỗ, ngũ cung
    "s4-3": { bpm: 112, goc: 53, o: 8, hA: [0, 0, 3, 4], hB: [5, 3, 0, 4], bass: "b...f...", acc: "a.e.g.e.", trong: "k.m.s.m.", toTrong: 0.85, them: themBut,
      A: "0 . 1 . 2 . 4 . | 5 . 4 . 2 . 1 . | 5 - 7 - 5 . 4 2 | 4 . 2 . 1 - 0 .", B: "5 - 7 - 9 - 7 - | 7 - 5 - 7 8 7 - | 9 - 7 - 4 - 2 - | 1 . 2 . 4 - 4 .",
      khuc: "I:glo A:xylo A:xylo+huit B:pia T B:xylo+glo A:huit|xylo" },
    // Ch.4 Thung lũng bong bóng thoại, có người hát: kèn đồ chơi vang, nốt dài luyến, bong bóng nổ lách tách
    "s4-4": { bpm: 100, goc: 50, o: 8, nhay: 0.16, hA: [0, 0, 3, 0], hB: [3, 4, 0, 4], bass: "b.f.b.f.", acc: "..c...c.", trong: "K...S...K.k.S...", toTrong: 0.9, them: themBong,
      A: "4/ - - - 2 - 4 - | 5 - - 4 2 - - . | 5/ - - - 7 - 5 - | 4 - 2 - 0 - - .", B: "7 - - 5 - 7 - . | 6 - - 4 - 6 - . | 7/ - - - 9 - 7 5 | 4 - 2 - 1 - - .",
      khuc: "I:ken A:ken A:ken+pia B:ken T B:ken+huit A:ken|pia B:ken+xylo" },
    // Ch.5 Thị trấn chính tả, tiệm bánh: điệu valse nhỏ, xylophone như chuông cửa tiệm
    "s4-5": { bpm: 108, goc: 58, o: 6, nhay: 0, hA: [0, 5, 3, 4], hB: [3, 0, 4, 0], bass: "b.....", acc: "..c.c.", trong: "K.h.h.", toTrong: 0.8, them: themBanh,
      A: "4 - 4 2 - 4 | 5 - 5 4 - 2 | 5 - 7 5 - 3 | 4 - 2 - 1 -", B: "7 - 5 - 3 - | 4 - 2 4 - 5 | 6 - 4 - 1 - | 7 - 4 2 - 0",
      khuc: "I:glo A:xylo A:huit+glo B:pia T B:xylo+glo A:ken|huit" },
    // Ch.6 Lề trắng hoang vắng, đống lửa: thưa, chậm, chuông gõ và huýt sáo trên nền ngân, lửa tí tách
    "s4-6": { bpm: 84, goc: 51, o: 8, hA: [0, 5, 3, 4], hB: [0, 3, 4, 0], bass: "b.......", acc: "a.e.g.e.", trong: "k...r...", toTrong: 0.7, toDay: 0.85, pad: true, them: themLua,
      A: "4 - - - 2 - - - | 5 - - - 4 - - - | 5 - 7 - 5 - 4 - | 4 - - 2 1 - - .", B: "7 - - 5 - 4 - 2 | 3 - - 5 - 7 - - | 6 - - 4 - 6 - 5 | 7 - - - 4 - 0 -",
      khuc: "I:glo A:glo A:huit B:glo+huit T B:huit A:glo+uku" },
    // Ch.7 Doanh trại tẩy, kế hoạch tí hon: bước nhón chân, nốt ngắt, hành khúc nhỏ
    "s4-7": { bpm: 116, goc: 57, o: 8, nhay: 0.12, hA: [0, 3, 0, 4], hB: [5, 3, 4, 0], bass: "b.f.b.f.", acc: ".c.c.c.c", trong: "K.s.K.ss", toTrong: 0.85, them: themTay,
      A: "0 . 2 . 4 . 2 . | 3 . 5 . 7 . 5 . | 4 4 . 2 2 . 0 . | 1 . 2 . 4 . . .", B: "5 5 . 7 . 5 . 4 | 3 3 . 5 . 3 . 2 | 4 4 . 6 . 4 . 2 | 0 . 2 . 4 . 7 -",
      khuc: "I:xylo A:ken A:ken+xylo B:pia T B:ken A:xylo+ken B:ken+pia" },
    // Ch.8 Ký ức của bố lúc chín tuổi: hộp nhạc và guitar, hơi hoài niệm (vi nhiều), chậm
    "s4-8": { bpm: 88, goc: 56, o: 8, hA: [0, 5, 3, 4], hB: [5, 3, 0, 4], bass: "b...f...", acc: "a.e.g.e.", trong: "k...s.h.", toTrong: 0.7, pad: true,
      A: "2 - 4 - 5 - - 4 | 5 - 7 - 5 - - . | 3 - 5 - 7 - 5 4 | 4 - - 2 1 - - .", B: "9 - 7 - 5 - 7 - | 8 - 7 - 5 - 3 - | 4 - 5 - 7 - 9 - | 8 - 6 - 4 - 1 -",
      khuc: "I:glo A:glo A:glo+huit B:huit T B:glo+pia A:huit+glo" },
    // Ch.9 Sảnh Trắng, căng thẳng: nốt lặp, đồng hồ tích tắc, hợp âm lửng ở cuối câu; vẫn là giọng trưởng
    "s4-9": { bpm: 108, goc: 52, o: 8, nhay: 0.05, hA: [0, 0, 5, 4], hB: [3, 4, 5, 4], bass: "b.b.b.b.", acc: "..p...p.", trong: "k.rhk.rh", toTrong: 0.8, them: themDongHo,
      A: "4 4 . 4 5 . 4 . | 4 4 . 4 5 . 6 . | 5 5 . 5 7 . 6 . | 4 . 6 . 4 . 2 .", B: "7 - 7 . 5 . 3 . | 6 - 6 . 4 . 6 . | 5 5 7 . 9 . 7 . | 8 . 6 . 4 . . .",
      khuc: "I:pia A:ken A:pia+xylo B:ken T B:xylo+pia A:ken B:pia+ken" },
    // Ch.10 Trận cuối và kết ấm áp: hùng tráng mà vui, khúc B lên một cung rưỡi cho sáng thêm
    "s4-10": { bpm: 120, goc: 48, gocB: 50, o: 8, hA: [0, 5, 3, 4], hB: [0, 3, 4, 0], bass: "b.f.b.f.", acc: ".c.c.c.c", trong: "KhSKKhSt", toTrong: 0.9, cym: true,
      A: "0 . 2 4 7 - 4 - | 5 . 7 9 7 - 5 - | 3 . 5 7 5 - 3 - | 4 - 6 - 8 - - .", B: "7 - 9 - 7 - 4 - | 5 - 7 - 9 - 7 - | 8 - 6 - 4 - 6 8 | 7 - - - 7 - - .",
      khuc: "I:ken A:ken A:ken+glo B:ken+xylo T B:ken+huit+glo A:ken+pia B:ken+glo+xylo" },
    // Màn mở đầu, bản đồ: hành khúc phiêu lưu nhỏ
    "s4-mo-dau": { bpm: 112, goc: 53, o: 8, hA: [0, 3, 0, 4], hB: [5, 3, 4, 0], bass: "b.f.b.f.", acc: ".c.c.c.c", trong: "K.s.K.st", toTrong: 0.85, cym: true,
      A: "0 . 0 2 4 - 2 - | 3 . 3 5 7 - 5 - | 4 . 4 2 4 5 4 2 | 1 - 2 - 4 - - .", B: "5 - 7 - 9 - 7 5 | 3 - 5 - 7 - 5 3 | 4 - 6 - 8 - 6 4 | 7 - 4 - 0 - - .",
      khuc: "I:ken A:ken A:ken+glo B:xylo T B:ken+huit A:ken+xylo B:ken+glo" },
    // Màn kết: ấm áp, thưa, chậm
    "s4-ket": { bpm: 76, goc: 55, o: 8, hA: [0, 5, 3, 4], hB: [3, 0, 4, 0], bass: "b.......", acc: "a.e.g.e.", trong: "k...h...", toTrong: 0.6, toDay: 0.9, pad: true,
      A: "4 - - 5 4 - 2 - | 5 - - 4 2 - - . | 3 - - 5 7 - 5 - | 4 - 2 - 1 - - .", B: "7 - - 5 - 3 - . | 4 - - 2 - 4 - 5 | 6 - - 4 - 2 1 - | 0 - - - - - - .",
      khuc: "I:glo A:huit A:glo+huit B:huit+glo T B:glo A:huit+glo" },
    // Trò chơi nhỏ: nhẹ, nhanh vừa, lặp được
    "s4-minigame": { bpm: 126, goc: 53, o: 8, hA: [0, 3, 0, 4], hB: [0, 5, 3, 4], bass: "b.f.b.f.", acc: "..c...c.", trong: "K.h.s.h.", toTrong: 0.7,
      A: "0 2 4 2 0 2 4 - | 3 5 7 5 3 5 7 - | 4 2 0 2 4 5 4 - | 1 2 1 0 -1 0 1 .", B: "7 - 4 - 7 - 9 - | 9 - 7 - 5 - 7 - | 5 - 3 - 5 - 7 - | 4 2 1 2 4 - - .",
      khuc: "I:xylo A:xylo A:xylo+glo B:pia B:xylo+ken" }
  };
  var CHU_DE = {}, TEN_CD = Object.keys(CD);
  TEN_CD.forEach(function (k) {
    CHU_DE[k] = bai(k, CD[k]);
    if (/^s4-\d+$/.test(k)) {
      CHU_DE[k + "-nhanh"] = bai(k + "-nhanh", nhanhCua(CD[k]));
      CHU_DE[k + "-bi-an"] = bai(k + "-bi-an", biAnCua(CD[k]));
      CHU_DE[k + "-em"] = bai(k + "-em", emCua(CD[k]));
    }
  });

  // ---------- Hiệu ứng: cùng tên với nhac-s3.js, đổi sang âm sắc đồ chơi, giấy, bút ----------
  var SFX = {
    // ---- giao diện ----
    cham: function (t, api) { var b = api.sfx(); go(api, b, t, "r", 1); xylo(api, b, t, nb(7) + 12, 0.8); },
    nut: function (t, api) { var b = api.sfx(); go(api, b, t, "m", 0.8); pia(api, b, t + 0.01, nb(0) + 12, 0.7); },
    dat: function (t, api) { var b = api.sfx(); go(api, b, t, "k", 0.7); go(api, b, t + 0.05, "m", 0.5); },
    lat: function (t, api) { var b = api.sfx(); giay(api, b, t, 0.2, 0.3); glo(api, b, t + 0.1, nb(4) + 12, 0.4); },
    trang: function (t, api) { var b = api.sfx(); giay(api, b, t, 0.3, 0.28); cau(api, b, t, "glo", [[4, 0.1], [7, 0.18]], 0.4, 12); },
    mo: function (t, api) { var b = api.sfx(); bup(api, b, t, 0.5); cau(api, b, t, "glo", [[0, 0.08], [4, 0.17], [7, 0.26]], 0.5, 12); },
    chon: function (t, api) { var b = api.sfx(); go(api, b, t, "t", 0.5); cau(api, b, t, "xylo", [[4, 0], [7, 0.08]], 0.55, 12); },
    // sai: tẩy xoẹt, kèn đồ chơi tụt chromatic nhẹ nhàng
    sai: function (t, api) { var b = api.sfx(); xoet(api, b, t, 0.5); ken(api, b, t + 0.04, nb(4), 0.12, 0.2, { luyen: 0 }); ken(api, b, t + 0.17, nb(4) - 1, 0.12, 0.2, { luyen: 0 }); ken(api, b, t + 0.3, nb(4) - 2, 0.3, 0.2, { luyen: 0 }); },
    // đúng: chuông nhỏ ghép đúng
    dung: function (t, api) { var b = api.sfx(); cau(api, b, t, "glo", [[4, 0], [7, 0.07], [9, 0.14], [11, 0.23, 1.2]], 0.7, 12); chuongKL(api, b, t + 0.23, mtof(nb(11) + 12), 0.1, 0.6); go(api, b, t, "t", 0.4); },
    sang: function (t, api) { var b = api.sfx(); vuot(api, b, t, "glo", 0, 9, 0.04, 0.6, 12); chuongKL(api, b, t + 0.36, mtof(nb(9) + 12), 0.1, 0.8); go(api, b, t + 0.36, "t", 0.35); },
    nhat: function (t, api) { var b = api.sfx(); cau(api, b, t, "xylo", [[7, 0], [9, 0.07], [11, 0.14]], 0.6, 12); bup(api, b, t, 0.3); },
    nhan: function (t, api) { var b = api.sfx(); chuoi(api, b, t, "K.s.sK", 0.07, 0.4); cau(api, b, t, "ken", [[0, 0, 1, 0.1], [4, 0.14, 1, 0.1], [7, 0.35, 1.3, 0.3]], 1, 12); go(api, b, t + 0.35, "t", 0.4); },
    // hết chương: cả dàn đồ chơi cùng chạy câu kết, rồi một tiếng chốt
    ket: function (t, api) {
      var b = api.sfx(), c = [[4, 0], [5, 0.16], [4, 0.32], [7, 0.48], [6, 0.8], [5, 0.96], [4, 1.12], [3, 1.28], [2, 1.44], [1, 1.6], [0, 1.84, 1.3]];
      cau(api, b, t, "ken", c.map(function (x) { return [x[0], x[1], x[2], 0.14]; }), 1, 12); cau(api, b, t, "xylo", c, 0.8, 12); cau(api, b, t, "glo", [[0, 1.84], [4, 1.86], [7, 1.88]], 0.7, 12);
      chuoi(api, b, t, "K.s.s.K.s.hhK.ssKhhsk", 0.084, 0.4); go(api, b, t + 1.84, "t", 0.5); cym(api, b, t + 1.84, 0.4);
    },
    // ---- trong truyện ----
    phep_sang: function (t, api) { var b = api.sfx(); vuot(api, b, t, "glo", 0, 10, 0.05, 0.7, 12); NOTE.huit(api, b, t + 0.45, nb(7) + 12, 1, 0.6); chuongKL(api, b, t + 0.5, mtof(nb(7) + 12), 0.1, 0.9); go(api, b, t + 0.5, "t", 0.35); },
    den_sang: function (t, api) { var b = api.sfx(); bup(api, b, t, 0.4); cau(api, b, t, "pia", [[4, 0.12], [7, 0.22]], 0.7, 12); NOTE.huit(api, b, t + 0.2, nb(4) + 12, 0.7, 0.6); },
    den_lanh: function (t, api) { var b = api.sfx(); glo(api, b, t, nb(14), 0.6, 0.5); glo(api, b, t + 0.015, nb(11) + 12, 0.4, 0.5); nhieuLoc(api, b, t, 0.12, 0.05, "highpass", 7500); },
    tat: function (t, api) { var b = api.sfx(); nhieuLoc(api, b, t, 0.32, 0.8, "bandpass", 1800, 400, 0.8); NOTE.huit(api, b, t + 0.04, nb(4) + 12, 1, 0.28, { luyen: 0 }); },
    cat_roi: function (t, api) { var b = api.sfx(), i; nhieuLoc(api, b, t, 1.2, 0.14, "highpass", 5200, null, 0.7); for (i = 0; i < 9; i++) go(api, b, t + 0.05 + i * 0.11 + (i % 3) * 0.02, i % 2 ? "m" : "r", 0.25); go(api, b, t + 1.1, "k", 0.45); },
    bong_tan: function (t, api) { var b = api.sfx(); NOTE.huit(api, b, t, nb(7) + 12, 0.7, 0.7, { luyen: 0 }); nhieuLoc(api, b, t, 0.9, 0.12, "bandpass", 1600, 400, 0.8); cau(api, b, t, "glo", [[4, 0.5], [7, 0.62], [9, 0.74], [11, 0.86]], 0.6, 12); },
    gio_giay: function (t, api) { var b = api.sfx(), i; for (i = 0; i < 5; i++) giay(api, b, t + i * 0.09, 0.09, 0.2); cau(api, b, t, "xylo", [[7, 0.1], [8, 0.2], [9, 0.3]], 0.5, 12); },
    trong_to: function (t, api) { var b = api.sfx(); go(api, b, t, "K", 1.1); go(api, b, t + 0.01, "k", 0.6); },
    trong_nho: function (t, api) { var b = api.sfx(); go(api, b, t, "s", 2.4); go(api, b, t + 0.004, "r", 1.2); },
    cong: function (t, api) { chuongKL(api, api.sfx(), t, 250, 0.7, 1.8); },
    chuong: function (t, api) { var b = api.sfx(); chuongKL(api, b, t, mtof(nb(7) + 12), 0.4, 0.7); chuongKL(api, b, t + 0.22, mtof(nb(7) + 12), 0.3, 0.7); },
    nuoc: function (t, api) { var b = api.sfx(); [7, 9, 8, 11].forEach(function (x, i) { bong(api, b, t + i * 0.08, nb(x) + 12, 0.45); }); },
    gio: function (t, api) { var b = api.sfx(); nhieuLoc(api, b, t, 0.9, 0.6, "bandpass", 500, 1500, 1.2, 0.2); NOTE.huit(api, b, t + 0.1, nb(4) + 12, 1, 0.5, { luyen: -3 }); },
    // ---- phép thuật: mỗi trang một tiếng ----
    phep: function (t, api) { var b = api.sfx(); nhieuLoc(api, b, t, 0.6, 0.2, "bandpass", 500, 4500, 1.2, 0.15); vuot(api, b, t + 0.12, "glo", 4, 11, 0.045, 0.6, 12); go(api, b, t + 0.45, "t", 0.35); },
    phep_FIRE: function (t, api) { var b = api.sfx(), i; nhieuLoc(api, b, t, 0.8, 0.3, "bandpass", 300, 1500, 1, 0.1); for (i = 0; i < 7; i++) nhieuLoc(api, b, t + 0.1 + i * 0.07, 0.03, 0.2, "bandpass", 2000 + (i % 3) * 900, null, 3); vuot(api, b, t + 0.15, "pia", 0, 7, 0.05, 0.9, 12); go(api, b, t, "K", 0.5); },
    phep_ICE: function (t, api) { var b = api.sfx(); cau(api, b, t, "glo", [[14, 0], [11, 0.07], [9, 0.14], [12, 0.21], [7, 0.28], [14, 0.4]], 0.7); go(api, b, t + 0.1, "r", 0.3); chuongKL(api, b, t + 0.4, mtof(nb(14)), 0.08, 0.6); },
    phep_WATER: function (t, api) { var b = api.sfx(); SFX.nuoc(t, api); nhieuLoc(api, b, t, 0.9, 0.18, "bandpass", 900, 300, 1, 0.2); vuot(api, b, t + 0.2, "xylo", 9, 2, 0.05, 0.6, 12); },
    phep_PLANT: function (t, api) { var b = api.sfx(); cau(api, b, t, "xylo", [[0, 0], [2, 0.1], [4, 0.2], [5, 0.3], [7, 0.4]], 0.7, 12); NOTE.huit(api, b, t + 0.35, nb(7) + 12, 0.7, 0.6, { luyen: -3 }); },
    phep_LIGHT: function (t, api) { var b = api.sfx(); vuot(api, b, t, "glo", 2, 14, 0.032, 0.6); nen(api, b, t + 0.3, [nb(7), nb(11)], 0.6, 0.04); go(api, b, t + 0.4, "t", 0.3); },
    phep_WIND: function (t, api) { SFX.gio(t, api); vuot(api, api.sfx(), t + 0.35, "glo", 4, 9, 0.05, 0.5, 12); },
    phep_EARTH: function (t, api) { var b = api.sfx(); chuoi(api, b, t, "K.kkK.kK", 0.09, 0.6); bas(api, b, t + 0.63, HT.goc - 12 + 12, 0.5, 0.6); nhieuLoc(api, b, t, 0.8, 0.15, "lowpass", 400, 150, 0.7); },
    phep_THUNDER: function (t, api) { var b = api.sfx(), i; for (i = 0; i < 12; i++) go(api, b, t + i * 0.05, i % 3 ? "s" : "K", 0.2 + i * 0.04); go(api, b, t + 0.62, "K", 0.8); cym(api, b, t + 0.62, 0.5); nhieuLoc(api, b, t + 0.6, 1, 0.2, "lowpass", 600, 150, 0.7); },
    phep_MUSIC: function (t, api) { var b = api.sfx(), c = [[4, 0], [5, 0.12], [4, 0.24], [3, 0.36], [2, 0.48], [4, 0.72, 1.2]]; cau(api, b, t, "ken", c.map(function (x) { return [x[0], x[1], x[2], 0.11]; }), 1, 12); cau(api, b, t + 0.01, "xylo", c, 0.6, 12); chuoi(api, b, t, "K.s.K.s", 0.12, 0.4); },
    phep_COLOR: function (t, api) { var b = api.sfx(); ["glo", "xylo", "pia", "uku"].forEach(function (nc, i) { NOTE[nc](api, b, t + i * 0.13, nb([0, 4, 7, 9][i]) + 12, 0.8); }); go(api, b, t + 0.4, "t", 0.3); },
    phep_LAMP: function (t, api) { SFX.den_sang(t, api); vuot(api, api.sfx(), t + 0.35, "glo", 4, 11, 0.045, 0.6, 12); },
    phep_PAPER: function (t, api) { SFX.gio_giay(t, api); vuot(api, api.sfx(), t + 0.3, "glo", 4, 11, 0.045, 0.6, 12); },
    phep_BRASS: function (t, api) { SFX.cong(t, api); cau(api, api.sfx(), t, "glo", [[0, 0.2], [4, 0.32], [7, 0.44]], 0.6, 12); },
    phep_SILK: function (t, api) { var b = api.sfx(); [0, 2, 4, 7, 9].forEach(function (x, i) { gay(api, b, t + i * 0.1, nb(x) + 12, 1.1); }); nhieuLoc(api, b, t, 0.7, 0.07, "bandpass", 2600, 4600, 1, 0.2); },
    phep_SAIL: function (t, api) { var b = api.sfx(); nhieuLoc(api, b, t, 1, 0.22, "bandpass", 300, 1100, 1, 0.15); chuoi(api, b, t, "K..K..s.", 0.1, 0.5); vuot(api, b, t + 0.3, "uku", 0, 4, 0.1, 0.9, 12); },
    phep_MACHINE: function (t, api) { var b = api.sfx(), i; for (i = 0; i < 8; i++) { go(api, b, t + i * 0.08, i % 2 ? "r" : "s", 0.4); xylo(api, b, t + i * 0.08, nb(i % 2 ? 4 : 0) + 12, 0.35, 0.1); } chuongKL(api, b, t + 0.68, mtof(nb(7) + 12), 0.15, 0.5); },
    phep_MOSAIC: function (t, api) { var b = api.sfx(); [0, 4, 2, 5, 4, 7, 6, 9].forEach(function (x, i) { go(api, b, t + i * 0.075, "m", 0.3); xylo(api, b, t + i * 0.075, nb(x) + 12, 0.45); }); },
    phep_MIRAGE: function (t, api) { var b = api.sfx(); NOTE.huit(api, b, t, nb(4) + 12, 1, 0.6, { luyen: -2 }); NOTE.huit(api, b, t + 0.12, nb(4) + 12.3, 1, 0.5, { luyen: 2 }); vuot(api, b, t + 0.3, "glo", 9, 2, 0.07, 0.45, 12); },
    phep_DOOR: function (t, api) { var b = api.sfx(); ken(api, b, t, nb(0) - 12, 0.5, 0.2, { luyen: -3 }); go(api, b, t + 0.5, "K", 0.6); go(api, b, t + 0.5, "r", 0.4); cau(api, b, t, "xylo", [[0, 0.55], [4, 0.63], [7, 0.71]], 0.8, 12); go(api, b, t + 0.71, "t", 0.3); },
    phep_BALANCE: function (t, api) { var b = api.sfx(); cau(api, b, t, "xylo", [[0, 0], [4, 0.16], [1, 0.32], [3, 0.46], [2, 0.58]], 0.8, 12); glo(api, b, t + 0.74, nb(0) + 12, 0.7); glo(api, b, t + 0.74, nb(4) + 12, 0.5); },
    phep_STORY: function (t, api) { var b = api.sfx(); [[4, 0, 0.42], [5, 0.45, 0.13], [4, 0.6, 0.13], [3, 0.75, 0.28], [4, 1.05, 0.9]].forEach(function (x) { NOTE.huit(api, b, t + x[1], nb(x[0]) + 12, 0.7, x[2]); }); gay(api, b, t, nb(0) - 12, 1.4); gay(api, b, t + 1.05, nb(0), 1.3); go(api, b, t + 1.05, "t", 0.25); },
    // ---- riêng của Season 4: giấy, bút chì, cục tẩy, túi bảo bối ----
    phep_PENCIL: function (t, api) { var b = api.sfx(); soat(api, b, t, 6, 0.045, 0.3); cau(api, b, t + 0.28, "xylo", [[4, 0], [7, 0.08], [9, 0.16]], 0.6, 12); },
    phep_ERASER: function (t, api) { var b = api.sfx(); xoet(api, b, t, 0.45); xoet(api, b, t + 0.28, 0.35); cau(api, b, t + 0.5, "glo", [[7, 0], [4, 0.08]], 0.5, 12); },
    phep_BUBBLE: function (t, api) { var b = api.sfx(); [0, 2, 4, 7, 9, 11].forEach(function (x, i) { bong(api, b, t + i * 0.07, nb(x) + 12, 0.45); }); },
    phep_INK: function (t, api) { var b = api.sfx(); nhieuLoc(api, b, t, 0.4, 0.5, "bandpass", 1200, 300, 1, 0.2); bong(api, b, t + 0.1, nb(0), 0.5); bong(api, b, t + 0.25, nb(2), 0.4); },
    phep_FOLD: function (t, api) { var b = api.sfx(); giay(api, b, t, 0.18, 0.7); giay(api, b, t + 0.22, 0.14, 0.6); go(api, b, t + 0.4, "r", 0.7); },
    phep_GLUE: function (t, api) { var b = api.sfx(); nhieuLoc(api, b, t, 0.3, 0.14, "bandpass", 700, 300, 1.5, 0.1); bup(api, b, t + 0.25, 0.3); cau(api, b, t + 0.3, "pia", [[4, 0], [7, 0.1]], 0.6, 12); },
    but_chi: function (t, api) { soat(api, api.sfx(), t, 5, 0.045, 1.2); },
    bup: function (t, api) { bup(api, api.sfx(), t, 1.2); },
    tay_sai: function (t, api) { xoet(api, api.sfx(), t, 1.5); },
    // ---- 10/12: bảo bối và đồ dùng (choi.js phát "vat_<mã>" khi dùng món đó, thiếu thì "nhan") ----
    vat_ANYWHERE_DOOR: function (t, api) { var b = api.sfx(); go(api, b, t, "r", 0.9); ken(api, b, t + 0.08, nb(0) - 12, 0.45, 0.16, { luyen: -2 }); luot(api, b, t + 0.45, 500, 1900, 0.5, 0.05, "sine"); vuot(api, b, t + 0.5, "glo", 0, 11, 0.035, 0.6, 12); chuongKL(api, b, t + 0.9, mtof(nb(7) + 12), 0.1, 0.9); },
    vat_BAMBOO_COPTER: function (t, api) { var b = api.sfx(), i; for (i = 0; i < 16; i++) nhieuLoc(api, b, t + i * (0.07 - i * 0.0025), 0.035, 0.4 + i * 0.03, "bandpass", 700 + i * 60, null, 2.2, 0.05, (i % 2) - 0.5); luot(api, b, t + 0.25, 300, 1500, 0.7, 0.1, "triangle"); NOTE.huit(api, b, t + 0.75, nb(7) + 12, 1.2, 0.5); },
    vat_BIG_LIGHT: function (t, api) { var b = api.sfx(); go(api, b, t, "r", 0.6); luot(api, b, t + 0.05, 180, 1400, 0.6, 0.08, "square", 2400); luot(api, b, t + 0.05, 182, 1410, 0.6, 0.05, "sine"); bup(api, b, t + 0.62, 0.7); cau(api, b, t + 0.62, "xylo", [[4, 0], [7, 0.07], [11, 0.14]], 0.6, 12); },
    vat_SMALL_LIGHT: function (t, api) { var b = api.sfx(); go(api, b, t, "r", 0.6); luot(api, b, t + 0.05, 1500, 160, 0.55, 0.1, "square", 2400); luot(api, b, t + 0.05, 1510, 162, 0.55, 0.08, "sine"); glo(api, b, t + 0.6, nb(7) + 24, 0.5); glo(api, b, t + 0.66, nb(4) + 24, 0.4); },
    vat_AIR_CANNON: function (t, api) { var b = api.sfx(); nhieuLoc(api, b, t, 0.12, 0.25, "bandpass", 800, 2400, 1, 0.05); go(api, b, t + 0.1, "K", 1.1); luot(api, b, t + 0.1, 160, 45, 0.35, 0.36, "sine"); nhieuLoc(api, b, t + 0.1, 0.6, 0.5, "lowpass", 1400, 220, 0.7, 0.2); },
    vat_TIME_CLOTH: function (t, api) { var b = api.sfx(), i; vuot(api, b, t, "glo", 11, 0, 0.05, 0.5, 12); for (i = 0; i < 6; i++) go(api, b, t + 0.1 + i * 0.16, i % 2 ? "m" : "r", 0.35); nen(api, b, t + 0.2, [nb(0), nb(4) + 12], 0.9, 0.03); },
    vat_MEMORY_BREAD: function (t, api) { var b = api.sfx(), i; for (i = 0; i < 4; i++) nhieuLoc(api, b, t + i * 0.13, 0.07, 0.35, "bandpass", 1500 + i * 120, 700, 1.4, 0.03); cau(api, b, t + 0.55, "glo", [[0, 0], [4, 0.09], [7, 0.18], [11, 0.27]], 0.55, 12); },
    vat_SPARE_POCKET: function (t, api) { var b = api.sfx(), i; giay(api, b, t, 0.3, 0.3); for (i = 0; i < 6; i++) go(api, b, t + 0.05 + i * 0.07, i % 3 === 2 ? "m" : "r", 0.35 + (i % 2) * 0.1); bup(api, b, t + 0.5, 0.8); cau(api, b, t + 0.55, "ken", [[0, 0, 1, 0.1], [4, 0.12, 1, 0.1], [7, 0.24, 1.3, 0.45]], 1, 12); go(api, b, t + 0.79, "t", 0.4); },
    vat_SCISSORS: function (t, api) { var b = api.sfx(); [0, 0.2].forEach(function (d) { nhieuLoc(api, b, t + d, 0.05, 0.9, "highpass", 4200, null, 1.2, 0.02); go(api, b, t + d + 0.04, "m", 0.4); }); },
    vat_WHISTLE: function (t, api) { var b = api.sfx(); NOTE.huit(api, b, t, nb(7) + 24, 1.3, 0.5, { luyen: -1 }); NOTE.huit(api, b, t + 0.52, nb(9) + 24, 1.1, 0.25); },
    vat_DORAYAKI: function (t, api) { var b = api.sfx(), i; for (i = 0; i < 3; i++) nhieuLoc(api, b, t + i * 0.15, 0.08, 0.7, "bandpass", 1300, 600, 1.4, 0.03); bong(api, b, t + 0.5, nb(4) + 12, 0.6); },
    vat_GOLD_STAR: function (t, api) { var b = api.sfx(); vuot(api, b, t, "glo", 4, 14, 0.035, 0.55, 12); chuongKL(api, b, t + 0.38, mtof(nb(14) + 12), 0.08, 1); },
    vat_PEN: function (t, api) { var b = api.sfx(); soat(api, b, t, 5, 0.05, 0.6); bong(api, b, t + 0.28, nb(4) + 12, 0.35); cau(api, b, t + 0.3, "glo", [[4, 0], [7, 0.08]], 0.5, 12); },
    vat_GREY_PENCIL: function (t, api) { var b = api.sfx(); soat(api, b, t, 6, 0.045, 1.2); cau(api, b, t + 0.3, "xylo", [[4, 0], [7, 0.08]], 0.5, 12); },
    vat_PASS_PEN: function (t, api) { SFX.vat_GREY_PENCIL(t, api); },
    vat_BREAD: function (t, api) { SFX.vat_DORAYAKI(t, api); },
    vat_HALF_BREAD: function (t, api) { SFX.vat_DORAYAKI(t, api); },
    vat_LAST_BREAD: function (t, api) { SFX.vat_DORAYAKI(t, api); },
    chuong_nho: function (t, api) { var b = api.sfx(); glo(api, b, t, nb(7) + 12, 1.3); chuongKL(api, b, t, mtof(nb(7) + 24), 0.12, 0.5); }
  };

  // ---------- Nốt của trò nhớ chuỗi ----------
  // thuthach.js hỏi qua móc tiengNot: C D E G A thành các bậc của thang trưởng, tiếng theo cảnh (bong bóng ở thung lũng, mõ gỗ ở làng người que...)
  var BAC_NOT = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  function motNot(t, api, am) {
    var b = api.sfx(), k = /^([A-G])(\d)$/.exec(am), m;
    if (!k) { var dai = am === "nhay_dai"; go(api, b, t, "t", dai ? 0.8 : 0.6); xylo(api, b, t, nb(dai ? 7 : 11) + 12, 0.9); if (dai) glo(api, b, t + 0.1, nb(11) + 12, 0.4); return; }
    m = nb(BAC_NOT[k[1]] + 7 * (Number(k[2]) - 4)) + 12;
    if (HT.ten.indexOf("s4-4") === 0) bong(api, b, t, m, 0.35);
    else if (HT.ten.indexOf("s4-3") === 0) { go(api, b, t, "m", 0.4); xylo(api, b, t, m, 0.45); }
    else if (HT.ten.indexOf("s4-1") === 0) gay(api, b, t, m - 12, 1.4);
    else xylo(api, b, t, m, 0.8);
  }
  ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5", "D5", "E5", "F5", "G5", "A5", "B5", "C6", "nhay_ngan", "nhay_dai"].forEach(function (am) { SFX["not_" + am] = function (t, api) { motNot(t, api, am); }; });
  CTP.audio.tiengNot = function (am) {
    var k = SFX[am] ? am : "not_" + am;
    if (!SFX[k]) return false;
    CTP.audio.sfx(k);
    return true;
  };

  CTP.audio.dangKy({
    chu_de: CHU_DE, sfx: SFX,
    thay: { menu: "s4-mo-dau", ket: "s4-ket" },
    // hệ số độ to từng chủ đề (audio.js, DO_TO): đo bằng thu-nhac.js và ffmpeg (highpass 250 Hz, volumedetect), đích -32,5 dB, bằng nhạc Season 3 sau khi nhân do_to của nó
    do_to: {"s4-1": 0.95, "s4-1-bi-an": 1.1, "s4-1-em": 1.05, "s4-1-nhanh": 0.65, "s4-10": 0.85, "s4-10-bi-an": 1.15, "s4-10-em": 1.01, "s4-10-nhanh": 0.67, "s4-2": 1.38, "s4-2-bi-an": 1.24, "s4-2-em": 1.06, "s4-2-nhanh": 0.68, "s4-3": 1.04, "s4-3-bi-an": 1.29, "s4-3-em": 1.15, "s4-3-nhanh": 0.68, "s4-4": 1.2, "s4-4-bi-an": 1.32, "s4-4-em": 0.95, "s4-4-nhanh": 0.79, "s4-5": 0.99, "s4-5-bi-an": 1.17, "s4-5-em": 1.1, "s4-5-nhanh": 0.7, "s4-6": 1.12, "s4-6-bi-an": 1.16, "s4-6-em": 1.14, "s4-6-nhanh": 0.78, "s4-7": 0.97, "s4-7-bi-an": 1.24, "s4-7-em": 1.15, "s4-7-nhanh": 0.75, "s4-8": 1.02, "s4-8-bi-an": 1.14, "s4-8-em": 1.11, "s4-8-nhanh": 0.72, "s4-9": 1.7, "s4-9-bi-an": 1.23, "s4-9-em": 1.1, "s4-9-nhanh": 0.69, "s4-ket": 1.08, "s4-minigame": 0.92, "s4-mo-dau": 0.87},
    bo_chu_de_cu: true,
    theo_so: { 1: "s4-1", 2: "s4-2", 3: "s4-3", 4: "s4-4", 5: "s4-5", 6: "s4-6", 7: "s4-7", 8: "s4-8", 9: "s4-9", 10: "s4-10" }
  });
})();
