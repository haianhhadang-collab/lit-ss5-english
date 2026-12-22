// English & Adventures 3 · nhac-s3.js
// Nhạc nền và hiệu ứng riêng của Season 3, tổng hợp bằng Web Audio, không dùng tệp nào. Nạp SAU audio.js.
// 8/12: viết lại để mọi tiếng trong game đều mang âm hưởng Nghìn lẻ một đêm:
//   · nhạc cụ: oud, qanun, santur (dây gảy, dây gõ, mô phỏng Karplus–Strong), ney (sáo sậy), kamancha (đàn kéo), darbuka, daf, riq, sagat
//   · điệu thức (maqam): hijaz, nahawand, bayati, rast, nikriz, kurd, saba, esfahan; rast, bayati, saba, esfahan có bậc nằm giữa hai phím đàn
//   · nhịp (iqa'): wahda, maqsum, baladi, saidi, ayyub, khaliji, samai 10/8, nhịp 6/8 Ba Tư
//   · không đệm hợp âm kiểu phương Tây: chỉ có nốt nền, quãng năm và các nhạc cụ cùng đi một giai điệu
//   · bài nào cũng mở bằng "câu gọi của người kể chuyện" (MO), mỗi chương đọc câu ấy bằng điệu thức của mình
//   · hiệu ứng có cao độ thì chơi theo điệu thức của bài đang phát, nên không chỏi với nhạc nền
// Giai điệu tự soạn, không chép bài nào có sẵn. Có tệp thật trong www/am-thanh/ds.json thì engine phát tệp ấy.
// Cú pháp chạy được trên Chrome 83. Thu ra tệp để nghe, đo: tools/thu-nhac.js
"use strict";
(function () {
  if (!window.CTP || !CTP.audio || !CTP.audio.dangKy) return;

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // ---------- Điệu thức: nửa cung so với gốc, 3.6 là bậc nằm giữa hai phím ----------
  var THANG = {
    hijaz: [0, 1, 4, 5, 7, 8, 10], nahawand: [0, 2, 3, 5, 7, 8, 10], bayati: [0, 1.5, 3, 5, 7, 8, 10], rast: [0, 2, 3.6, 5, 7, 9, 10.6],
    nikriz: [0, 2, 3, 6, 7, 9, 10], kurd: [0, 1, 3, 5, 7, 8, 10], saba: [0, 1.5, 3, 4, 7, 8, 10], esfahan: [0, 2, 3, 5, 7, 8.5, 11], ngu: [0, 2, 4, 7, 9]
  };
  // Bậc thang → số nửa cung so với gốc (bậc âm thì xuống quãng tám)
  function bac(thang, b) {
    var n = thang.length, q = Math.floor(b / n);
    return thang[((b % n) + n) % n] + 12 * q;
  }
  // Bài đang phát: hiệu ứng lấy gốc và điệu thức ở đây
  var HT = { ten: "", goc: 62, thang: THANG.hijaz };
  function nb(b) { return HT.goc + bac(HT.thang, b); }

  // ---------- Mẫu tiếng tự dựng (dựng một lần, giữ lại) ----------
  var kho = {}, SR = 0;
  function rng(h) { var s = h >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 2147483648 - 1; }; }
  function mau(ctx, ten, giay, ve, deu) {
    if (SR !== ctx.sampleRate) { kho = {}; SR = ctx.sampleRate; }
    if (kho[ten]) return kho[ten];
    var n = Math.floor(giay * SR), b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0), i, max = 0;
    ve(d, n, SR);
    // dây: cân theo độ to của 0,15 giây đầu, để nốt cao nốt thấp nghe bằng nhau; trống: cân theo đỉnh
    if (deu) { var nl = 0, n1 = Math.floor(0.15 * SR); for (i = 0; i < n1; i++) nl += d[i] * d[i]; max = Math.sqrt(nl / n1) / 0.22; }
    else for (i = 0; i < n; i++) max = Math.max(max, Math.abs(d[i]));
    for (i = 0; i < n; i++) d[i] = d[i] / (max || 1) * Math.min(1, (n - i) / (0.02 * SR));
    kho[ten] = b;
    return b;
  }
  // Dây: t60 = số giây tắt ở nốt La 440, am = lọc bớt tiếng chói trên tần số này (Hz), sang = độ sáng của miếng gảy (0–1), cho = chỗ gảy trên dây, day = các dây cùng nốt lệch nhau mấy cent
  var DAY = {
    oud: { t60: 1.7, am: 1700, sang: 0.22, cho: 0.17, day: [0, 5], loc: 0.5, giay: 1.8, than: 0.5 },
    qanun: { t60: 2.6, am: 2600, sang: 0.45, cho: 0.1, day: [0, 4, -4], loc: 0.28, giay: 2.2, than: 0.15 },
    santur: { t60: 3.4, am: 3200, sang: 0.55, cho: 0.07, day: [0, 6, -5, 2], loc: 0.18, giay: 2.6, than: 0.1 },
    tranh: { t60: 2.8, am: 2300, sang: 0.4, cho: 0.22, day: [0], loc: 0.25, giay: 2.4, than: 0.25 }
  };
  function mauDay(ctx, ten, m0) {
    var q = DAY[ten], f0 = mtof(m0);
    return mau(ctx, ten + m0, q.giay, function (d, n, sr) {
      q.day.forEach(function (cent, k) {
        var f = f0 * Math.pow(2, cent * Math.min(1, 330 / f0) / 1200), loc = q.loc * Math.min(1, 500 / f0), N = Math.max(2, Math.floor(sr / f - loc)), v = new Float32Array(N), w = new Float32Array(N), r = rng(977 * m0 + 131 * k + 7), i, y = 0, tb = 0;
        for (i = 0; i < N; i++) { y += (r() - y) * q.sang; v[i] = y; }
        var P = Math.max(1, Math.floor(N * q.cho));
        for (i = 0; i < N; i++) { w[i] = v[i] - v[(i + P) % N]; tb += w[i] / N; }
        // đúng cao độ: một vòng dài N + loc mẫu, phần lẻ bù bằng cách đọc nội suy khi trộn vào d
        var tl = f * (N + loc) / sr, hao = Math.sqrt(1 - 2 * loc * (1 - loc) * (1 - Math.cos(2 * Math.PI * f / sr))), rho = Math.min(0.99998, Math.pow(10, -3 / (f * q.t60 * Math.pow(440 / f, 0.5))) / hao), tre = Math.floor(k * 0.0035 * sr);
        var L = Math.ceil(n * tl) + 2, x = new Float32Array(L), p, a, l;
        for (i = 0; i < L; i++) {
          if (i < N) x[i] = w[i] - tb;
          else x[i] = rho * ((1 - loc) * x[i - N] + loc * (i > N ? x[i - N - 1] : 0));
        }
        for (i = tre; i < n; i++) { p = (i - tre) * tl; a = Math.floor(p); l = p - a; if (a + 1 < L) d[i] += x[a] * (1 - l) + x[a + 1] * l; }
      });
      // thùng đàn: một tiếng cộng trầm ngắn, và tiếng miếng gảy chạm dây
      var r2 = rng(55 + m0), j;
      for (j = 0; j < n && j < sr * 0.12; j++) d[j] += q.than * (Math.sin(2 * Math.PI * 118 * j / sr) * Math.exp(-j / sr * 32) + 0.25 * r2() * Math.exp(-j / sr * 320));
      var h = 1 - Math.exp(-2 * Math.PI * q.am / sr), y1 = 0, y2 = 0;
      for (j = 0; j < n; j++) { y1 += (d[j] - y1) * h; y2 += (y1 - y2) * h; d[j] = y2; }
    }, true);
  }
  // Trống và đồ gõ
  function sinTat(d, sr, f1, f2, k, tat, to) { var ph = 0, i, t; for (i = 0; i < d.length; i++) { t = i / sr; ph += 2 * Math.PI * (f2 + (f1 - f2) * Math.exp(-t * k)) / sr; d[i] += to * Math.sin(ph) * Math.exp(-t * tat); } }
  function nhieuTat(d, sr, tat, to, cao, h) { var r = rng(h || 3), y = 0, i, x; for (i = 0; i < d.length; i++) { x = r(); y += (x - y) * cao; d[i] += to * (x - y) * Math.exp(-i / sr * tat); } }
  function kimLoai(d, sr, ds, tat, to) { ds.forEach(function (f, k) { for (var i = 0; i < d.length; i++) d[i] += to / (1 + k * 0.6) * Math.sin(2 * Math.PI * f * i / sr) * Math.exp(-i / sr * tat * (1 + k * 0.45)); }); }
  var GO = {
    // đùm: giữa mặt darbuka
    D: [0.5, function (d, n, sr) { sinTat(d, sr, 190, 84, 34, 9, 1); sinTat(d, sr, 340, 168, 40, 16, 0.4); nhieuTat(d, sr, 170, 0.22, 0.3, 5); }],
    // tắc: vành trống
    T: [0.22, function (d, n, sr) { sinTat(d, sr, 360, 330, 30, 26, 0.5); sinTat(d, sr, 560, 520, 30, 30, 0.6); sinTat(d, sr, 1010, 980, 30, 42, 0.3); nhieuTat(d, sr, 70, 0.5, 0.3, 9); }],
    // ka: tay trái, nhẹ
    k: [0.14, function (d, n, sr) { sinTat(d, sr, 430, 400, 30, 45, 0.45); sinTat(d, sr, 640, 600, 30, 55, 0.4); nhieuTat(d, sr, 110, 0.45, 0.35, 13); }],
    // daf: trống khung to, có vòng xích rung
    F: [0.9, function (d, n, sr) { sinTat(d, sr, 120, 72, 22, 5.5, 1); sinTat(d, sr, 230, 150, 22, 9, 0.35); nhieuTat(d, sr, 26, 0.16, 0.6, 21); }],
    // riq: chũm nhỏ trên vành
    r: [0.2, function (d, n, sr) { kimLoai(d, sr, [6120, 7480, 8930, 10350], 26, 0.4); nhieuTat(d, sr, 34, 0.55, 0.75, 17); }],
    // sagat: chũm đeo ngón tay
    s: [1.1, function (d, n, sr) { kimLoai(d, sr, [2960, 4410, 6190, 8040], 5.2, 0.6); nhieuTat(d, sr, 260, 0.3, 0.7, 19); }],
    // cồng đồng
    C: [4.5, function (d, n, sr) { kimLoai(d, sr, [98, 147, 233, 311, 452, 608], 0.85, 0.7); nhieuTat(d, sr, 9, 0.05, 0.4, 23); }],
    // chuông lạc đà và chum đất: gốc Đô 523 Hz, đổi cao độ được
    l: [1.2, function (d, n, sr) { kimLoai(d, sr, [523, 1168, 1742, 2610], 5, 0.7); nhieuTat(d, sr, 300, 0.3, 0.5, 29); }],
    v: [0.5, function (d, n, sr) { sinTat(d, sr, 560, 523, 60, 12, 1); sinTat(d, sr, 1500, 1420, 60, 26, 0.3); nhieuTat(d, sr, 190, 0.3, 0.4, 31); }]
  };

  // ---------- Vang: một căn phòng có mái vòm, dùng chung cho mỗi đường tiếng ----------
  function duong(ctx, bus) {
    if (bus._s3 && bus._s3.ctx === ctx) return bus._s3;
    if (SR !== ctx.sampleRate) { kho = {}; SR = ctx.sampleRate; }
    var o = { ctx: ctx, vang: ctx.createGain() }, n = Math.floor(SR * 1.7), ir = kho.vang || ctx.createBuffer(2, n, SR), c, i, t;
    if (!kho.vang) for (c = 0; c < 2; c++) {
      var d = ir.getChannelData(c), r = rng(101 + c * 57), y = 0;
      for (i = 0; i < n; i++) { t = i / n; y += (r() - y) * (0.5 - 0.36 * t); d[i] = y * Math.pow(1 - t, 3.2) * Math.min(1, i / (ctx.sampleRate * 0.012)); }
    }
    kho.vang = ir;
    var cv = ctx.createConvolver(); cv.buffer = ir;
    o.vang.connect(cv); cv.connect(bus);
    bus._s3 = o;
    return o;
  }
  // Nối một nguồn vào đường khô và đường vang; lech = trái phải (−1…1)
  function noi(ctx, bus, g, vang, lech) {
    var dg = duong(ctx, bus), ra = g;
    if (lech && ctx.createStereoPanner) { ra = ctx.createStereoPanner(); ra.pan.value = lech; g.connect(ra); }
    ra.connect(bus);
    if (vang) { var v = ctx.createGain(); v.gain.value = vang; ra.connect(v); v.connect(dg.vang); }
  }
  function phat(api, bus, t, buf, tocDo, to, o) {
    var ctx = api.ctx(), s = ctx.createBufferSource(), g = ctx.createGain(), het = Math.min(buf.duration / tocDo, o.dai || 99);
    s.buffer = buf;
    if (o.luyen) { s.playbackRate.setValueAtTime(tocDo * Math.pow(2, o.luyen / 12), t); s.playbackRate.exponentialRampToValueAtTime(tocDo, t + (o.luyenDai || 0.09)); }
    else s.playbackRate.setValueAtTime(tocDo, t);
    g.gain.setValueAtTime(to, t);
    if (o.dai) { g.gain.setValueAtTime(to, t + het * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + het); }
    s.connect(g); noi(ctx, bus, g, o.vang, o.lech);
    s.start(t); s.stop(t + het + 0.02);
  }
  // Gảy một nốt; mẫu dựng cách nhau ba nửa cung rồi chỉnh tốc độ đọc cho đúng cao độ
  var TO = { oud: 0.36, qanun: 0.26, santur: 0.23, tranh: 0.28 }, LECH = { oud: -0.22, qanun: 0.28, santur: 0.24, tranh: 0.15 };
  function gay(api, bus, t, ten, m, to, o) {
    var ctx = api.ctx(); if (!ctx || !bus) return;
    var m0 = Math.round(m / 3) * 3;
    o = o || {};
    phat(api, bus, t, mauDay(ctx, ten, m0), Math.pow(2, (m - m0) / 12), TO[ten] * to, { vang: o.vang === undefined ? 0.28 : o.vang, lech: LECH[ten], luyen: o.luyen, luyenDai: o.luyenDai, dai: o.dai });
  }
  var HS_GO = { D: 0.87, F: 0.7, T: 1.6, k: 1.8, r: 3, s: 2.6, C: 0.8, l: 1, v: 1 };   // cân các món gõ với nhau
  function go(api, bus, t, k, to, m) {
    var ctx = api.ctx(); if (!ctx || !bus || !GO[k]) return;
    phat(api, bus, t, mau(ctx, "go" + k, GO[k][0], GO[k][1]), m === undefined ? 1 : mtof(m) / 523.25, to * HS_GO[k], { vang: k === "D" || k === "F" ? 0.1 : 0.2, lech: k === "r" || k === "s" ? 0.35 : k === "T" || k === "k" ? 0.12 : 0 });
  }
  // Giọng ngân: ney (sáo sậy, nhiều hơi), kamancha (đàn kéo), nen (tiếng nền)
  var HOA = { ney: [1, 0.2, 0.13, 0.03], kamancha: [1, 0.5, 0.3, 0.2, 0.1, 0.05], nen: [1, 0.3, 0.34, 0.08, 0.1] }, song = {};
  function songCua(ctx, ten) {
    var k = song[ten]; if (k && k.ctx === ctx) return k.w;
    var h = HOA[ten], re = new Float32Array(h.length + 1), im = new Float32Array(h.length + 1), i;
    for (i = 0; i < h.length; i++) im[i + 1] = h[i];
    song[ten] = { ctx: ctx, w: ctx.createPeriodicWave(re, im) };
    return song[ten].w;
  }
  // o.luyen: vào nốt từ chỗ lệch mấy nửa cung (âm là từ dưới lên), o.luyenDai: giây
  function ngan(api, bus, t, ten, m, dai, to, o) {
    var ctx = api.ctx(); if (!ctx || !bus) return;
    o = o || {};
    var f = mtof(m), osc = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), len = o.len || (ten === "nen" ? 1 : ten === "ney" ? 0.12 : 0.09), tat = o.tat || (ten === "nen" ? 1 : 0.16);
    var lu = o.luyen === undefined ? (ten === "nen" ? 0 : -0.35) : o.luyen, het = Math.max(len + 0.02, dai);
    osc.setPeriodicWave(songCua(ctx, ten));
    osc.frequency.setValueAtTime(f * Math.pow(2, lu / 12), t);
    osc.frequency.exponentialRampToValueAtTime(f, t + (o.luyenDai || 0.07));
    if (ten !== "nen" && dai > 0.45) {
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = ten === "ney" ? 4.9 : 5.6;
      lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.25); lg.gain.linearRampToValueAtTime(f * (ten === "ney" ? 0.009 : 0.012), t + 0.65);
      lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t); lfo.stop(het + t + tat * 2.2);
    }
    lp.type = "lowpass"; lp.frequency.value = ten === "nen" ? 700 : ten === "ney" ? Math.min(3200, f * 3) : 1500;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(to, t + len);
    g.gain.linearRampToValueAtTime(to * 0.78, t + het);
    g.gain.setTargetAtTime(0.0001, t + het, tat / 3);
    osc.connect(lp); lp.connect(g); noi(ctx, bus, g, ten === "nen" ? 0.1 : 0.42, ten === "kamancha" ? -0.12 : 0);
    osc.start(t); osc.stop(t + het + tat * 2.2);
    if (ten === "ney") { api.nhieu(t, Math.min(0.3, dai + 0.1), to * 0.5, f * 2.1, f * 2.6, bus); if (dai > 0.5) api.nhieu(t + 0.1, dai, to * 0.2, f * 1.9, f * 2.2, bus); }
  }

  // ---------- Nhạc cụ giữ giai điệu: c là bước hiện tại, m cao độ, dai giây, to âm lượng ----------
  // Dây gảy không ngân dài được, nên nốt dài thì vê (risha) như người chơi thật
  function ve(c, ten, m, dai, to, cach, tu) { var k, n = Math.floor((dai - tu) / cach); for (k = 0; k < n; k++) gay(c.api, c.bus, c.t + tu + k * cach, ten, m, to * (0.3 + 0.14 * Math.min(3, k) / 3) * (k % 2 ? 0.8 : 1)); }
  var HAT = {
    oud: function (c, m, dai, to, o) { gay(c.api, c.bus, c.t, "oud", m - 12, to, o); if (dai > c.nhip * 1.4) ve(c, "oud", m - 12, dai - c.nhip * 0.25, to, c.nhip / 4, c.nhip); },
    qanun: function (c, m, dai, to, o) { gay(c.api, c.bus, c.t, "qanun", m, to, o); gay(c.api, c.bus, c.t + 0.012, "qanun", m - 12, to * 0.5); if (dai > c.nhip * 1.4) ve(c, "qanun", m, dai - c.nhip * 0.25, to, c.nhip / 4, c.nhip * 0.75); },
    santur: function (c, m, dai, to, o) { gay(c.api, c.bus, c.t, "santur", m, to, o); gay(c.api, c.bus, c.t + 0.02, "santur", m + 12, to * 0.4); if (dai > c.nhip * 1.4) ve(c, "santur", m, dai - c.nhip * 0.3, to * 0.8, c.nhip / 4, c.nhip * 0.5); },
    tranh: function (c, m, dai, to, o) { gay(c.api, c.bus, c.t, "tranh", m, to, { luyen: o ? o.luyen : -0.4, luyenDai: 0.07 }); gay(c.api, c.bus, c.t, "tranh", m - 12, to * 0.35); },
    ney: function (c, m, dai, to, o) { ngan(c.api, c.bus, c.t, "ney", m, dai * 0.93, 0.062 * to, o); },
    kamancha: function (c, m, dai, to, o) { ngan(c.api, c.bus, c.t, "kamancha", m, dai * 0.95, 0.07 * to, o); }
  };

  // ---------- Khung bài ----------
  // Giai điệu viết bằng chuỗi, mỗi ô là một nửa phách: số = bậc trong điệu thức; "3,4" = hai nốt móc kép; "5'" = láy nhanh từ bậc trên;
  // "5/" = luyến từ dưới lên; "-" = ngân tiếp; "." = nghỉ; "|" chỉ để dễ đọc
  function docGiai(s) {
    var ds = s.replace(/\|/g, " ").split(/\s+/).filter(function (x) { return x; }), out = [], cuoi = null;
    ds.forEach(function (x) {
      if (x === "-") { if (cuoi) cuoi.dai++; out.push(null); return; }
      if (x === ".") { cuoi = null; out.push(null); return; }
      cuoi = { b: x.split(",").map(function (y) { return parseInt(y, 10); }), lay: /'/.test(x), luyen: /\//.test(x), dai: 1 };
      out.push(cuoi);
    });
    return out;
  }
  // Câu gọi của người kể chuyện: mở đầu mọi bài, và là tiếng của phép thuật STORY
  var MO = "4/ - - - 5 4 3 - | 4 - 3 2 3 - - - | 2 - - 3 2 1 2 - | 1 - 0 - - - - .";
  var TO_GO = { D: 0.4, F: 0.48, T: 0.19, k: 0.09, r: 0.04, s: 0.03, C: 0.12 };
  // cfg: bpm, goc, thang, o (số nửa phách mỗi ô nhịp), A, B (giai điệu), tA, tB (bậc của nốt nền, mỗi ô nhịp một số), thangB, thangMo,
  //      trong (mỗi ký tự một móc kép; D đùm, T tắc, k nhẹ, F daf, r riq, s sagat), riq (như trong, đánh chồng thêm), toTrong, toNen,
  //      day (đệm dây, mỗi ô nửa phách: 0 nốt nền, 4 quãng năm, 7 quãng tám), dayTen, toDay, them(c)
  //      khuc: thứ tự các khúc, "M:ney" · "A:oud" · "A:oud+ney" (cùng đi một giai điệu) · "B:qanun|oud" (đối đáp từng ô nhịp) ·
  //            "T" (chỉ trống và đệm) · chữ thường "a", "b" là khúc không có trống
  function bai(ten, cfg) {
    var G = { M: docGiai(MO), A: docGiai(cfg.A), B: docGiai(cfg.B) }, KH = [], tong = 0;
    cfg.khuc.split(/\s+/).forEach(function (x) {
      var p = x.split(":"), k = p[0].toUpperCase(), giai = G[k] || null, soO = k === "M" ? 8 : cfg.o, n = giai ? giai.length : cfg.o * 4;
      if (n % soO && window.console) console.warn("nhac-s3: " + ten + " khúc " + k + " dài " + n + " ô, không chia hết cho " + soO);
      KH.push({ tu: tong, n: n, giai: giai, k: k, o: soO, trong: k !== "M" && p[0] === k, doi: p[1] ? p[1].split("|").map(function (y) { return y.split("+"); }) : [],
        thang: k === "B" && cfg.thangB ? cfg.thangB : k === "M" && cfg.thangMo ? cfg.thangMo : cfg.thang, tram: k === "B" ? cfg.tB : k === "A" ? cfg.tA : [0] });
      tong += n;
    });
    return {
      bpm: cfg.bpm, tong: tong,
      buoc: function (api, o, t, nhip) {
        var i = o % tong, q = 0;
        while (q < KH.length - 1 && i >= KH[q + 1].tu) q++;
        var kh = KH[q], x = i - kh.tu, ob = x % kh.o, oNhip = Math.floor(x / kh.o), bus = busNhac(api), tr = kh.tram[oNhip % kh.tram.length];
        HT.ten = ten; HT.goc = cfg.goc; HT.thang = kh.thang;
        // người chơi thật không đánh đều như máy: xê dịch vài phần nghìn giây, to nhỏ khác nhau
        function lech() { return api.ngauNhien() * 0.02; }
        t += ob % 2 ? nhip * 0.035 : 0;
        var cao = bac(kh.thang, tr) > 5 ? -24 : -12, nen = cfg.goc + bac(kh.thang, tr) + cao;
        if (ob === 0) {
          var dO = kh.o * nhip / 2;
          ngan(api, bus, t, "nen", nen, dO, 0.032 * (cfg.toNen || 1));
          if (tr === 0) ngan(api, bus, t, "nen", cfg.goc - 5, dO, 0.015 * (cfg.toNen || 1));
        }
        if (cfg.day && kh.k !== "M") {
          var y = cfg.day.charAt(ob % cfg.day.length);
          if (y !== ".") gay(api, bus, t + lech(), cfg.dayTen || "oud", y === "0" ? nen : y === "7" ? nen + 12 : cfg.goc + bac(kh.thang, tr + Number(y) - (kh.thang.length < 7 ? 1 : 0)) + cao, (y === "0" ? 0.62 : 0.4) * (cfg.toDay || 1), { vang: 0.15 });
        }
        if (kh.trong) [cfg.trong, cfg.riq].forEach(function (mauT, lop) {
          if (!mauT) return;
          for (var h = 0; h < 2; h++) {
            var z = mauT.charAt((ob * 2 + h) % mauT.length);
            // khúc trống riêng và cuối câu: thêm vài tiếng gõ lấp
            if (z === "." && !lop && (kh.k === "T" ? api.ngauNhien() < 0.4 : oNhip % 4 === 3 && ob >= kh.o - 2 && api.ngauNhien() < 0.5)) z = "k";
            if (z !== ".") go(api, bus, t + h * nhip / 4 + lech(), z, TO_GO[z] * (cfg.toTrong || 1) * (kh.k === "T" ? 1.15 : 1) * (0.85 + api.ngauNhien() * 0.3));
          }
        });
        if (cfg.them) cfg.them({ api: api, bus: bus, t: t, nhip: nhip, i: x, ob: ob, oNhip: oNhip, goc: cfg.goc });
        var n = kh.giai && kh.giai[x]; if (!n || !kh.doi.length) return;
        var nhom = kh.doi[oNhip % kh.doi.length];
        nhom.forEach(function (nc, j) {
          var lop = nhom.length > 1 ? (nc === "ney" ? 0.95 : j ? 0.72 : 0.85) : 1, d1 = n.dai * nhip / 2, tt = t + lech() + j * 0.012;
          function choi(khi, b, dai, to, o2) { HAT[nc]({ api: api, bus: bus, t: khi, nhip: nhip }, cfg.goc + bac(kh.thang, b), dai, to * (0.82 + api.ngauNhien() * 0.3), o2); }
          if (n.b.length > 1) { choi(tt, n.b[0], nhip / 4, lop); choi(tt + nhip / 4, n.b[1], d1 - nhip / 4, lop * 0.82); return; }
          // láy: nốt trên lướt qua rất nhanh trước nốt chính; nốt ngân dài cũng hay được láy
          if (n.lay || (n.dai >= 3 && j === 0 && !n.luyen && api.ngauNhien() < 0.4)) { choi(tt, n.b[0] + 1, 0.07, lop * 0.5); tt += 0.07; d1 -= 0.07; }
          choi(tt, n.b[0], d1, lop * (ob === 0 ? 1.05 : 0.92), n.luyen ? { luyen: -1, luyenDai: 0.14 } : undefined);
        });
      }
    };
  }
  // Nhạc nền đi qua một nấc tăng: bản cũ quá nhỏ so với lời đọc và hiệu ứng
  function busNhac(api) {
    var g = api.nhac();
    if (!g._s3n) { g._s3n = api.ctx().createGain(); g._s3n.gain.value = 2.2; g._s3n.connect(g); }
    return g._s3n;
  }
  function tiengGio(dai, to, f1, f2) { return function (c) { if (c.i === 0) c.api.nhieu(c.t, c.nhip * dai, to, f1, f2, c.bus); }; }

  var A0 = "4 - - 5 4 - 3 2 | 3 - - 4' 2 - - - | 2 - 3 4 3 - 2 1 | 2 1 0 - - - - .", B0 = "7/ - - 8 7 - 6 5 | 6 - 5 4 5 - - - | 4 - 5 6 5 - 4 3 | 4,3 2 1 - 0 - - .";
  var CD = {
    // Màn chính, màn kết: đêm khuya, người kể chuyện cất tiếng. Hijaz, nhịp wahda thưa
    "s3-ke-chuyen": { bpm: 70, goc: 62, thang: THANG.hijaz, o: 8, A: A0, B: B0, tA: [0, 0, 3, 0], tB: [0, 3, 6, 0],
      trong: "D.....T.....k...", riq: "........r.......", toTrong: 0.85, day: "0..4.7.4",
      khuc: "M:ney a:oud A:ney B:ney+qanun A:oud+ney b:qanun B:ney+oud A:qanun|ney" },
    // Ch.1 Thung lũng tuyết đêm Đông chí: santur lấp lánh như tuyết, ney xa xa. Nahawand, nhịp sáu
    "s3-dong-chi": { bpm: 76, goc: 64, thang: THANG.nahawand, o: 6, tA: [0, 3, -1, 0, 0, 3, -1, 0], tB: [0, 3, 3, 0, 0, 3, -1, 0],
      A: "4 - - 2 - 4 | 5 - 4 3 - - | 3 - - 1 - 3 | 4 - 3 2 - - | 2 - 3 4 - 5 | 7 - 5 4 - - | 3 - 2 1 - 2 | 0 - - - - .",
      B: "7 - - 6 - 7 | 8 - 7 5 - - | 5 - - 4 - 5 | 7 - 5 4 - - | 4 - 3 2 - 3 | 4 - 2 1 - - | 2 - 1 -1 - 1 | 0 - - - - .",
      trong: "F.....k...k.", riq: "r...........", toTrong: 0.65, day: "0.4.7.", dayTen: "qanun", toDay: 0.7, them: tiengGio(12, 0.016, 2400, 3800),
      khuc: "M:ney a:santur A:santur B:ney A:santur+ney b:santur B:ney+santur" },
    // Ch.2 Chợ đêm Baghdad: Hijaz, nhịp maqsum rộn ràng, có chũm ngón tay
    "s3-cho-dem": { bpm: 108, goc: 62, thang: THANG.hijaz, o: 8, tA: [0, 3, 0, 0], tB: [0, 6, 3, 0],
      A: "0 0,1 2 - 3 2 1 2 | 3 3,4 5 - 4 3 2 - | 4 4,5 4 3 2 3 4 - | 3 2 1 2 0 - 0 .", B: "7 - 7,8 7 6 5 6 - | 6 - 6,7 6 5 4 5 - | 5 4 3 4 5 6 5 4 | 3 4,3 2 1 0 - - .",
      trong: "D.T.k.T.D.k.T.kk", riq: "r.r.s.r.r.r.s.r.", day: "0.4.0.7.",
      khuc: "M:ney A:oud A:oud+qanun B:qanun A:oud+ney T B:qanun|oud B:ney+qanun A:oud+qanun" },
    // Ch.3 Ấn Độ Dương: điệu hò của thủy thủ vùng Vịnh, nhịp khaliji, sóng vỗ. Nahawand
    "s3-bien-tho": { bpm: 80, goc: 60, thang: THANG.nahawand, o: 8, tA: [0, 3, 0, 0], tB: [0, 3, 3, 0],
      A: "4 - - 3 4 - 5 - | 4 - 3 2 3 - - - | 2 - - 1 2 - 3 - | 1 - 0 -1 0 - - .", B: "7/ - - 6 7 - 8 - | 7 - 5 4 5 - - - | 4 - 5 4 3 - 2 - | 3 - 1 2 0 - - .",
      trong: "D.....D.....T.k.", toTrong: 0.75, day: "0..47..4", them: function (c) { if (c.ob === 0 && c.oNhip % 2 === 0) c.api.nhieu(c.t, c.nhip * 6, 0.06, 240, 820, c.bus); },
      khuc: "M:ney A:oud A:ney B:ney+oud A:oud|ney T B:oud+qanun A:ney+oud" },
    // Ch.4 Thành phố xanh: xưởng thợ, nhịp saidi đều tay. Bayati
    "s3-xanh": { bpm: 94, goc: 62, thang: THANG.bayati, o: 8, tA: [0, 0, 3, 0], tB: [0, 6, 3, 0],
      A: "0 - 2 3 4 - 3 2 | 3 - 2 1 2 - - . | 3 - 4 5 4 3 2 3 | 2 1 0 1 0 - - .", B: "4 4 5 6 7 - 6 5 | 6 - 5 4 5 - - . | 4 - 3 4 5 4 3 2 | 3,2 1 2 1 0 - - .",
      trong: "D.T...D.D...T.k.", riq: "..r...r...r...r.", toTrong: 0.85, day: "0.4.7.4.",
      khuc: "M:oud A:qanun A:qanun+oud B:ney A:oud T B:qanun+ney A:qanun+oud" },
    // Ch.5 Shiraz mùa xuân, ngựa gỗ mun bay: santur Ba Tư, nhịp 6/8 như vó ngựa. Esfahan
    "s3-ngua-mun": { bpm: 124, goc: 62, thang: THANG.esfahan, o: 6, tA: [0, 0, 3, 4, 0, 0, 4, 0], tB: [0, 0, 3, 3, 0, 3, 4, 0],
      A: "4 - 4 5 4 3 | 4 - - 2 - - | 3 - 3 4 3 2 | 3 - - 1 - - | 2 - 2 3 2 1 | 2 3 4 5 - 4 | 3 2 1 2 - 1 | 0 - - - - .",
      B: "7 - 7 8 7 6 | 7 - - 4 - - | 5 - 5 6 5 4 | 5 - - 3 - - | 4 5 6 7 - 5 | 4 3 4 5 - 3 | 2 3 1 2 - 1 | 0 - - - - .",
      trong: "F...T.k.T.k.", riq: "r...r.r...r.", toTrong: 0.8, day: "0.4747", toDay: 0.8,
      khuc: "M:kamancha A:santur A:santur+ney B:santur A:ney+oud T B:ney+santur A:santur+kamancha" },
    // Ch.6 Hồ cá bốn màu: Nikriz, nhịp samai mười, nhiều khoảng lặng
    "s3-ho-ca": { bpm: 74, goc: 60, thang: THANG.nikriz, o: 10, tA: [0, 0, 0, 0], tB: [0, 4, 4, 0],
      A: "4/ - - 5 4 - 3 - 2 - | 3 - - 4 3 - 2 - - - | 2 - - 3 4 - 6 - 5 - | 4 - 3 2 1 - 0 - - .", B: "7/ - - 6 7 - 8 - 7 - | 6 - - 5 4 - - - . . | 5 - - 4 3 - 4 - 5 - | 4 - 2 1 0 - - - . .",
      trong: "D.....T...D.D.T.....", toTrong: 0.7, day: "0..4...7..", dayTen: "qanun", them: function (c) { if (c.ob === 8 && c.oNhip % 2) giotNuoc(c.api, c.bus, c.t, c.goc + 31, 0.02); },
      khuc: "M:ney a:qanun A:ney B:ney+qanun a:oud B:qanun|ney A:ney+oud" },
    // Ch.7 Vua một ngày: oud nhón chân, nhịp baladi dí dỏm. Nikriz
    "s3-vua-mot-ngay": { bpm: 104, goc: 62, thang: THANG.nikriz, o: 8, tA: [0, 4, 0, 0], tB: [0, 4, 0, 0],
      A: "0 . 0 2 3 . 2 . | 4 . 4 3 2 . . . | 4 . 5 4 3 . 2 . | 3 2 1 2 0 . 0 .", B: "7 . 7 6 5 . 4 . | 5 . 5 4 3 . . . | 3,4 5 3 . 2,3 4 2 . | 1 2 3 1 0 . 0 .",
      trong: "D.D...T.D...T.k.", riq: "......s.......s.", toTrong: 0.85, day: "0...4...",
      khuc: "M:oud A:oud A:oud+qanun B:qanun A:oud|qanun T B:oud+ney A:oud+qanun" },
    // Ch.8 Ngọn núi không được ngoảnh lại: bước chân đoàn lữ hành, nhịp ayyub, kamancha gọi. Kurd
    "s3-nui-goi": { bpm: 86, goc: 57, thang: THANG.kurd, o: 8, tA: [0, 0, 3, 0], tB: [0, 0, 3, 0],
      A: "0 - - 1 2 - 1 0 | 2 - - 3 4 - - - | 5 - 4 3 4 - 3 2 | 1 - 2 1 0 - - .", B: "4/ - - 5 6 - 5 4 | 7 - - - 6 5 4 - | 5 - 4 3 4 - 2 - | 3 - 2 1 0 - - .",
      trong: "F..kF.T.F..kF.T.", toTrong: 0.7, day: "0.4.0.4.", them: tiengGio(12, 0.045, 620, 260),
      khuc: "M:ney A:kamancha A:kamancha+oud B:ney A:oud+kamancha T B:kamancha+ney A:ney" },
    // Ch.9 Nhà Thông Thái: qanun hỏi, oud đáp. Rast, điệu thức đàng hoàng, sáng sủa
    "s3-cau-hoi": { bpm: 90, goc: 60, thang: THANG.rast, o: 8, tA: [0, 1, 0, 0], tB: [0, 3, 4, 0],
      A: "0 1 2 3 4 - 2 - | 4 3 2 3 1 - - - | 2 3 4 5 6 - 4 - | 5 4 2 1 0 - - .", B: "7 6 7 8 7 - 5 - | 7 6 5 4 5 - - - | 4 5 6 5 4 - 3 - | 4 3 2 1 0 - - .",
      trong: "D...T.....T.D.k.", toTrong: 0.7, day: "0.4.7.4.",
      khuc: "M:ney A:qanun|oud A:qanun+ney B:ney|qanun A:oud+qanun B:qanun|oud B:ney+qanun" },
    // Ch.10 Thành Phố Đồng: Saba, điệu thức buồn nhất; cồng xa, kamancha, gió sa mạc
    "s3-dong-thau": { bpm: 60, goc: 57, thang: THANG.saba, o: 8, tA: [0], tB: [0],
      A: "3/ - - - 2 - 3 - | 2 - 1 - 2 - - - | 3 - - 4' 3 - 2 - | 1 - - - 0 - - .", B: "5/ - - - 4 - 5 - | 4 - 3 - 4 - - - | 3 - 2 - 3 - 1 - | 2 - 1 - 0 - - .",
      trong: "F...........k...", toTrong: 0.7, toNen: 1.2, them: function (c) { if (c.ob === 0 && c.oNhip % 4 === 0) go(c.api, c.bus, c.t, "C", 0.13); if (c.i === 8) c.api.nhieu(c.t, c.nhip * 12, 0.04, 900, 360, c.bus); },
      khuc: "M:ney A:kamancha a:oud B:ney A:kamancha+oud B:kamancha|ney" },
    // Ch.11 Thành phố tơ lụa: phố Aladdin qua lời người kể xứ Baghdad. Đàn tranh chơi ngũ cung, oud đáp bằng Hijaz
    "s3-to-lua": { bpm: 88, goc: 62, thang: THANG.ngu, thangB: THANG.hijaz, thangMo: THANG.hijaz, o: 8, tA: [0], tB: [0, 1, 0, 0],
      A: "2 - 3 4 3 - 2 - | 1 - 2 1 0 - - - | 4 - 5 4 3 - 2 3 | 2 1 0 - - - - .", B: "4 - 5 4 3 2 3 - | 2 - 3 2 1 0 1 - | 2 3 4 5 4 - 3 - | 2,1 2 1 - 0 - - .",
      trong: "D.....T.....T...", riq: "....r.......r...", toTrong: 0.8, day: "0..7..0.",
      khuc: "M:oud A:tranh A:tranh+ney B:ney A:tranh T B:oud+ney A:ney+tranh" },
    // Ch.12 Đêm thứ một nghìn lẻ một: giai điệu màn chính đổi từ Hijaz sang Rast, như trời sáng dần; đủ mặt nhạc cụ
    "s3-dem-1001": { bpm: 80, goc: 62, thang: THANG.rast, thangMo: THANG.hijaz, o: 8, A: A0, B: B0, tA: [0, 0, 3, 0], tB: [0, 3, 4, 0],
      trong: "D...T.....T.D.k.", riq: "r...r...r...s...", toTrong: 0.8, day: "0.4.7.4.",
      khuc: "M:ney a:oud A:ney+oud B:kamancha A:santur+ney B:ney+qanun T A:oud+qanun B:ney+santur" }
  };
  var CHU_DE = {};
  Object.keys(CD).forEach(function (k) { CHU_DE[k] = bai(k, CD[k]); });

  // ---------- Hiệu ứng ----------
  function giotNuoc(api, b, t, m, to) {
    var ctx = api.ctx(), o = ctx.createOscillator(), g = ctx.createGain(), f = mtof(m);
    o.frequency.setValueAtTime(f * 0.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(to, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); noi(ctx, b, g, 0.5); o.start(t); o.stop(t + 0.25);
  }
  // Vuốt dây: từ bậc tu đến bậc den, cach giây mỗi nốt
  function vuot(api, b, t, nc, tu, den, cach, to, quang) { var k, n = Math.abs(den - tu), d = den > tu ? 1 : -1; for (k = 0; k <= n; k++) gay(api, b, t + k * cach, nc, nb(tu + d * k) + (quang || 0), to * (0.6 + 0.4 * k / n)); }
  // Các nốt rời: ds = [bậc, lúc nào, to]
  function cau(api, b, t, nc, ds, to, quang) { ds.forEach(function (x) { gay(api, b, t + x[1], nc, nb(x[0]) + (quang || 0), to * (x[2] || 1)); }); }
  // Chuỗi trống, mỗi ký tự cách nhau cach giây
  function chuoi(api, b, t, s, cach, to) { for (var i = 0; i < s.length; i++) if (s.charAt(i) !== ".") go(api, b, t + i * cach, s.charAt(i), to * (/[DF]/.test(s.charAt(i)) ? 1 : 0.5)); }
  // Đuôi chung của phép thuật: santur vuốt lên và chũm ngón tay
  function duoi(api, b, t) { vuot(api, b, t, "santur", 4, 11, 0.045, 0.75); go(api, b, t + 0.38, "s", 0.1); }

  var SFX = {
    // ---- giao diện ----
    cham: function (t, api) { var b = api.sfx(); go(api, b, t, "k", 0.2); gay(api, b, t, "qanun", nb(7), 0.45, { dai: 0.35 }); },
    nut: function (t, api) { var b = api.sfx(); go(api, b, t, "T", 0.16); gay(api, b, t + 0.01, "oud", nb(0), 0.8, { dai: 0.5 }); },
    dat: function (t, api) { var b = api.sfx(); go(api, b, t, "D", 0.26); go(api, b, t + 0.07, "k", 0.14); },
    lat: function (t, api) { var b = api.sfx(); api.nhieu(t, 0.18, 0.2, 900, 2800, b); gay(api, b, t + 0.1, "qanun", nb(4), 0.4, { dai: 0.4 }); },
    trang: function (t, api) { var b = api.sfx(); api.nhieu(t, 0.28, 0.17, 2400, 700, b); cau(api, b, t, "santur", [[4, 0.08], [7, 0.16]], 0.4); },
    mo: function (t, api) { var b = api.sfx(); cau(api, b, t, "oud", [[0, 0], [4, 0.1], [7, 0.2]], 1); go(api, b, t + 0.2, "r", 0.14); },
    chon: function (t, api) { var b = api.sfx(); go(api, b, t, "D", 0.2); cau(api, b, t, "qanun", [[4, 0], [7, 0.09]], 0.9); },
    sai: function (t, api) { var b = api.sfx(); cau(api, b, t, "oud", [[2, 0], [1, 0.14, 0.85]], 1); go(api, b, t + 0.14, "k", 0.12); },
    dung: function (t, api) { var b = api.sfx(); cau(api, b, t, "qanun", [[4, 0], [5, 0.07], [4, 0.14], [7, 0.23, 1.2]], 0.95); go(api, b, t, "D", 0.2); go(api, b, t + 0.23, "T", 0.14); go(api, b, t + 0.23, "s", 0.08); },
    sang: function (t, api) { var b = api.sfx(); vuot(api, b, t, "qanun", 0, 9, 0.04, 0.75, 12); go(api, b, t + 0.36, "s", 0.11); },
    nhat: function (t, api) { var b = api.sfx(); cau(api, b, t, "santur", [[7, 0], [9, 0.07], [11, 0.14]], 0.8); go(api, b, t + 0.14, "r", 0.1); },
    nhan: function (t, api) { var b = api.sfx(); chuoi(api, b, t, "D.T.TD", 0.07, 0.24); cau(api, b, t, "qanun", [[4, 0], [5, 0.14], [7, 0.35, 1.2], [7, 0.43, 0.6], [7, 0.51, 0.5]], 0.9); },
    // hết chương: cả dàn nhạc cùng chạy câu kết, rồi một tiếng chốt
    ket: function (t, api) {
      var b = api.sfx(), c = [[4, 0], [5, 0.16], [4, 0.32], [7, 0.48], [6, 0.8], [5, 0.96], [4, 1.12], [3, 1.28], [2, 1.44], [1, 1.6], [0, 1.84, 1.3]];
      cau(api, b, t, "oud", c, 1.1, -12); cau(api, b, t, "qanun", c, 0.85); cau(api, b, t, "santur", [[0, 1.84], [4, 1.86], [7, 1.88]], 0.7);
      chuoi(api, b, t, "D.T.T.D.T.kkD.TTkkTkk", 0.084, 0.3); ngan(api, b, t + 1.84, "ney", nb(7), 1.1, 0.07); go(api, b, t + 1.84, "s", 0.14); go(api, b, t + 1.84, "F", 0.36);
    },
    // ---- trong truyện ----
    phep_sang: function (t, api) { var b = api.sfx(); vuot(api, b, t, "santur", 0, 10, 0.05, 0.8); ngan(api, b, t + 0.45, "ney", nb(7), 1, 0.09); ngan(api, b, t + 0.45, "nen", nb(0), 0.9, 0.06, { len: 0.1, tat: 0.6 }); go(api, b, t + 0.5, "s", 0.13); go(api, b, t + 0.5, "F", 0.26); },
    // đèn đất bén lửa: phụt ấm, rồi tiếng dây và hơi sáo
    den_sang: function (t, api) { var b = api.sfx(); api.nhieu(t, 0.4, 0.15, 380, 1700, b); cau(api, b, t, "qanun", [[4, 0.12], [7, 0.22]], 0.8); ngan(api, b, t + 0.2, "ney", nb(4), 0.8, 0.07); },
    // đèn mới: ánh sáng lạnh, hai dây cao sát nhau, không có hơi người
    den_lanh: function (t, api) { var b = api.sfx(); gay(api, b, t, "santur", nb(14), 0.8, { vang: 0.5 }); gay(api, b, t + 0.015, "santur", nb(15), 0.7, { vang: 0.5 }); go(api, b, t, "r", 0.1); },
    // thổi tắt đèn
    tat: function (t, api) { var b = api.sfx(); api.nhieu(t, 0.32, 0.2, 1500, 320, b); ngan(api, b, t + 0.04, "ney", nb(0), 0.28, 0.05, { luyen: 2, luyenDai: 0.28 }); },
    cat_roi: function (t, api) { var b = api.sfx(); api.nhieu(t, 1.4, 0.1, 5200, 3000, b); chuoi(api, b, t, "r..r..r..r", 0.12, 0.1); go(api, b, t + 1.2, "F", 0.3); },
    // Bóng Dở Dang thở ra nhẹ nhõm rồi tan
    bong_tan: function (t, api) { var b = api.sfx(); ngan(api, b, t, "ney", nb(2), 0.7, 0.08, { luyen: 2, luyenDai: 0.5 }); api.nhieu(t, 0.9, 0.09, 1400, 300, b); cau(api, b, t, "santur", [[4, 0.5], [7, 0.62], [9, 0.74], [11, 0.86]], 0.6); },
    gio_giay: function (t, api) { var b = api.sfx(), i; for (i = 0; i < 5; i++) api.nhieu(t + i * 0.09, 0.09, 0.1, 3000, 5200, b); cau(api, b, t, "qanun", [[7, 0.1], [8, 0.2], [9, 0.3]], 0.4); },
    // đôi trống naqqara: chiếc to trầm, chiếc nhỏ cao
    trong_to: function (t, api) { var b = api.sfx(); go(api, b, t, "F", 0.75); go(api, b, t, "D", 0.4); },
    trong_nho: function (t, api) { var b = api.sfx(); go(api, b, t, "T", 0.28); go(api, b, t + 0.004, "D", 0.12); },
    cong: function (t, api) { go(api, api.sfx(), t, "C", 0.5); },
    chuong: function (t, api) { var b = api.sfx(); go(api, b, t, "l", 0.3, nb(7)); go(api, b, t + 0.22, "l", 0.2, nb(7)); },
    nuoc: function (t, api) { var b = api.sfx(); [7, 9, 8, 11].forEach(function (x, i) { giotNuoc(api, b, t + i * 0.08, nb(x) + 12, 0.16); }); },
    gio: function (t, api) { var b = api.sfx(); api.nhieu(t, 0.9, 0.2, 500, 1500, b); ngan(api, b, t + 0.1, "ney", nb(4), 0.55, 0.06, { luyen: -3, luyenDai: 0.35 }); },
    // ---- phép thuật: mỗi trang một tiếng ----
    phep: function (t, api) { var b = api.sfx(); api.nhieu(t, 0.6, 0.18, 400, 4200, b); duoi(api, b, t + 0.12); },
    phep_FIRE: function (t, api) { var b = api.sfx(), i; api.nhieu(t, 0.8, 0.26, 300, 1500, b); for (i = 0; i < 7; i++) go(api, b, t + 0.1 + i * 0.07 + (i % 3) * 0.02, "k", 0.12); vuot(api, b, t + 0.15, "oud", 0, 7, 0.05, 1); go(api, b, t, "D", 0.36); },
    phep_ICE: function (t, api) { var b = api.sfx(); cau(api, b, t, "santur", [[14, 0], [11, 0.07], [9, 0.14], [12, 0.21], [7, 0.28], [14, 0.4]], 0.8); go(api, b, t + 0.1, "r", 0.12); go(api, b, t + 0.4, "s", 0.12); },
    phep_WATER: function (t, api) { var b = api.sfx(); SFX.nuoc(t, api); api.nhieu(t, 0.9, 0.16, 300, 900, b); vuot(api, b, t + 0.2, "qanun", 7, 0, 0.05, 0.7); },
    phep_PLANT: function (t, api) { var b = api.sfx(); cau(api, b, t, "oud", [[0, 0], [2, 0.1], [4, 0.2], [5, 0.3], [7, 0.4]], 1); ngan(api, b, t + 0.35, "ney", nb(7), 0.7, 0.08, { luyen: -3, luyenDai: 0.25 }); },
    phep_LIGHT: function (t, api) { var b = api.sfx(); vuot(api, b, t, "qanun", 2, 14, 0.032, 0.75); ngan(api, b, t + 0.3, "nen", nb(7), 0.6, 0.06, { len: 0.2, tat: 0.6 }); go(api, b, t + 0.4, "s", 0.13); },
    phep_WIND: function (t, api) { SFX.gio(t, api); vuot(api, api.sfx(), t + 0.35, "santur", 4, 9, 0.05, 0.5); },
    phep_EARTH: function (t, api) { var b = api.sfx(); chuoi(api, b, t, "F.kkF.kF", 0.09, 0.5); gay(api, b, t + 0.63, "oud", nb(0) - 12, 1.3); api.nhieu(t, 0.8, 0.16, 120, 260, b); },
    phep_THUNDER: function (t, api) { var b = api.sfx(), i; for (i = 0; i < 12; i++) go(api, b, t + i * 0.05, i % 3 ? "T" : "D", 0.1 + i * 0.022); go(api, b, t + 0.62, "F", 0.7); go(api, b, t + 0.62, "C", 0.18); api.nhieu(t + 0.6, 1, 0.2, 260, 90, b); },
    phep_MUSIC: function (t, api) { var b = api.sfx(), c = [[4, 0], [5, 0.12], [4, 0.24], [3, 0.36], [2, 0.48], [4, 0.72, 1.2]]; cau(api, b, t, "oud", c, 1); cau(api, b, t + 0.01, "qanun", c, 0.6); chuoi(api, b, t, "D.T.D.T", 0.12, 0.26); },
    phep_COLOR: function (t, api) { var b = api.sfx(); ["oud", "qanun", "santur", "tranh"].forEach(function (nc, i) { gay(api, b, t + i * 0.13, nc, nb([0, 4, 7, 9][i]), 1); }); go(api, b, t + 0.4, "s", 0.1); },
    phep_LAMP: function (t, api) { SFX.den_sang(t, api); duoi(api, api.sfx(), t + 0.35); },
    phep_PAPER: function (t, api) { SFX.gio_giay(t, api); duoi(api, api.sfx(), t + 0.3); },
    phep_BRASS: function (t, api) { SFX.cong(t, api); cau(api, api.sfx(), t, "santur", [[0, 0.2], [4, 0.32], [7, 0.44]], 0.7); },
    phep_SILK: function (t, api) { var b = api.sfx(); [0, 2, 4, 7, 9].forEach(function (x, i) { gay(api, b, t + i * 0.1, "tranh", nb(x), 0.9, { luyen: -0.7, luyenDai: 0.1 }); }); api.nhieu(t, 0.7, 0.07, 2600, 4600, b); },
    phep_SAIL: function (t, api) { var b = api.sfx(); api.nhieu(t, 1, 0.2, 300, 1100, b); chuoi(api, b, t, "D..D..T.", 0.1, 0.4); vuot(api, b, t + 0.3, "oud", 0, 4, 0.1, 0.9); },
    phep_MACHINE: function (t, api) { var b = api.sfx(), i; for (i = 0; i < 8; i++) { go(api, b, t + i * 0.08, i % 2 ? "k" : "T", 0.18); gay(api, b, t + i * 0.08, "qanun", nb(i % 2 ? 4 : 0) + 12, 0.35, { dai: 0.1 }); } go(api, b, t + 0.68, "l", 0.2, nb(7)); },
    phep_MOSAIC: function (t, api) { var b = api.sfx(); [0, 4, 2, 5, 4, 7, 6, 9].forEach(function (x, i) { go(api, b, t + i * 0.075, "v", 0.12, nb(x) + 12); gay(api, b, t + i * 0.075, "santur", nb(x), 0.45); }); },
    phep_MIRAGE: function (t, api) { var b = api.sfx(); ngan(api, b, t, "ney", nb(4), 1, 0.07, { luyen: -2, luyenDai: 0.6 }); ngan(api, b, t + 0.12, "ney", nb(4) + 0.3, 1, 0.05, { luyen: 2, luyenDai: 0.7 }); vuot(api, b, t + 0.3, "qanun", 9, 2, 0.07, 0.45); },
    // cánh cửa: tiếng bản lề (đàn kéo luyến lên), then cửa bật, rồi quãng năm mở ra
    phep_DOOR: function (t, api) { var b = api.sfx(); ngan(api, b, t, "kamancha", nb(0) - 12, 0.5, 0.14, { luyen: -3, luyenDai: 0.45 }); go(api, b, t + 0.5, "D", 0.5); go(api, b, t + 0.5, "T", 0.2); cau(api, b, t, "oud", [[0, 0.55], [4, 0.63], [7, 0.71]], 1.1); go(api, b, t + 0.71, "s", 0.12); },
    phep_BALANCE: function (t, api) { var b = api.sfx(); cau(api, b, t, "qanun", [[0, 0], [4, 0.16], [1, 0.32], [3, 0.46], [2, 0.58]], 0.9); gay(api, b, t + 0.74, "oud", nb(0), 1.1); gay(api, b, t + 0.74, "qanun", nb(4), 0.9); go(api, b, t + 0.74, "l", 0.14, nb(7)); },
    // câu chuyện: câu gọi của người kể chuyện
    phep_STORY: function (t, api) { var b = api.sfx(); [[4, 0, 0.42], [5, 0.45, 0.13], [4, 0.6, 0.13], [3, 0.75, 0.28], [4, 1.05, 0.9]].forEach(function (x) { ngan(api, b, t + x[1], "ney", nb(x[0]), x[2], 0.11); }); gay(api, b, t, "oud", nb(0) - 12, 1.1); gay(api, b, t + 1.05, "oud", nb(0), 1); go(api, b, t + 1.05, "s", 0.08); }
  };

  // ---------- Nốt của trò nhớ chuỗi ----------
  // thuthach.js hỏi qua móc tiengNot: C D E G A thành các bậc của điệu thức đang phát, tiếng theo cảnh (chum đất ở chợ đêm, ếch ở hồ cá,
  // chuông lạc đà ở sa mạc); tiếng nào có tên trong SFX thì phát tiếng ấy
  var BAC_NOT = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  function ech(api, b, t, m) {
    var ctx = api.ctx(), o = ctx.createOscillator(), g = ctx.createGain(), r = ctx.createOscillator(), rg = ctx.createGain(), v = ctx.createGain(), bp = ctx.createBiquadFilter(), f = mtof(m);
    o.setPeriodicWave(songCua(ctx, "kamancha")); o.frequency.setValueAtTime(f * 0.85, t); o.frequency.linearRampToValueAtTime(f, t + 0.12);
    r.type = "square"; r.frequency.value = 27; rg.gain.value = 0.45; v.gain.value = 0.55; r.connect(rg); rg.connect(v.gain);
    bp.type = "bandpass"; bp.frequency.value = f * 3; bp.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.03); g.gain.setValueAtTime(0.5, t + 0.2); g.gain.linearRampToValueAtTime(0.0001, t + 0.32);
    o.connect(bp); bp.connect(v); v.connect(g); noi(ctx, b, g, 0.3); o.start(t); r.start(t); o.stop(t + 0.35); r.stop(t + 0.35);
  }
  function motNot(t, api, am) {
    var b = api.sfx(), k = /^([A-G])(\d)$/.exec(am), m;
    if (!k) { var dai = am === "nhay_dai"; go(api, b, t, "s", dai ? 0.2 : 0.1); gay(api, b, t, "qanun", nb(dai ? 7 : 11), 1.1, { dai: dai ? 0.9 : 0.22 }); return; }
    m = HT.goc + bac(HT.thang.length < 7 ? THANG.hijaz : HT.thang, BAC_NOT[k[1]] + 7 * (Number(k[2]) - 4));
    if (HT.ten === "s3-ho-ca") ech(api, b, t, m - 12);
    else if (HT.ten === "s3-dong-thau") go(api, b, t, "l", 0.4, m + 12);
    else if (HT.ten === "s3-cho-dem") { go(api, b, t, "v", 0.4, m); gay(api, b, t, "santur", m, 0.4); }
    else gay(api, b, t, "qanun", m, 1.2);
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
    thay: { menu: "s3-ke-chuyen", ket: "s3-ke-chuyen" },
    // 9/12: hệ số độ to từng chủ đề, đo bằng ffmpeg cho nghe ngang nhạc Season 1 trên loa điện thoại (audio.js, DO_TO)
    do_to: {"s3-bien-tho": 1.93, "s3-cau-hoi": 1.88, "s3-cho-dem": 1.66, "s3-dem-1001": 1.88, "s3-dong-chi": 1.72, "s3-dong-thau": 2.04, "s3-ho-ca": 1.88, "s3-ke-chuyen": 1.84, "s3-ngua-mun": 2.19, "s3-nui-goi": 2.21, "s3-to-lua": 2.0, "s3-vua-mot-ngay": 1.88, "s3-xanh": 2.0},
    bo_chu_de_cu: true,
    theo_so: { 1: "s3-dong-chi", 2: "s3-cho-dem", 3: "s3-bien-tho", 4: "s3-xanh", 5: "s3-ngua-mun", 6: "s3-ho-ca",
      7: "s3-vua-mot-ngay", 8: "s3-nui-goi", 9: "s3-cau-hoi", 10: "s3-dong-thau", 11: "s3-to-lua", 12: "s3-dem-1001" }
  });
})();
